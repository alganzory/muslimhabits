import type { SupabaseClient } from "@supabase/supabase-js";

import type { HabitInput } from "@/lib/habits/validate";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type {
  AppState,
  HabitCompletion,
  Locale,
  Profile,
  UserHabit,
} from "@/lib/types";

import { DataError, fromCompleteHabitError, fromPostgrestError } from "./errors";
import { toCompletion, toHabit, toProfile } from "./rows";

/**
 * Every read and write the app makes, in one module.
 *
 * Two rules from the spec are enforced by the database rather than here, and
 * this file is shaped around that:
 *
 * - Reads need no `user_id` filter. RLS is the `where` clause (§11), so a
 *   select returns exactly the caller's rows and nothing else.
 * - Completions are inserted only by `complete_habit` (§7.4, §11). There is no
 *   insert path into `habit_completions` in this file, and RLS would refuse one.
 */

export { DataError, type DataErrorCode } from "./errors";

type HabitInsert = Database["public"]["Tables"]["user_habits"]["Insert"];
type HabitUpdate = Database["public"]["Tables"]["user_habits"]["Update"];

/** Writes carry an explicit user_id; RLS's `with check` verifies it anyway. */
async function currentUserId(
  supabase: SupabaseClient<Database>,
): Promise<string> {
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    throw new DataError(
      "unauthenticated",
      "Your session has expired. Sign in again.",
    );
  }
  return userId;
}

/**
 * One profile row, every habit, every completion.
 *
 * History is fetched whole on purpose: `currentStreak` walks back until it
 * finds a missed occurrence, so an unbroken multi-year streak genuinely needs
 * the old rows and a windowed fetch would shorten it. §13 sizes v1 at dozens of
 * habits and a few years, which is a few thousand rows.
 *
 * Newest first, though, and that ordering is load-bearing rather than
 * cosmetic. PostgREST can be configured with a `max-rows` cap; without an
 * explicit order a cap truncates an arbitrary subset, and a streak would come
 * back short with no error anywhere. Ordered, a cap drops the oldest rows,
 * which only ever shortens a very long streak.
 */
export async function fetchState(): Promise<AppState> {
  const supabase = createSupabaseBrowserClient();

  const [profile, habits, completions] = await Promise.all([
    supabase.from("profiles").select("*").single(),
    supabase
      .from("user_habits")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("habit_completions")
      .select("*")
      .order("occurrence_date", { ascending: false }),
  ]);

  if (profile.error) {
    throw fromPostgrestError(profile.error, "Could not load your profile.");
  }
  if (habits.error) {
    throw fromPostgrestError(habits.error, "Could not load your habits.");
  }
  if (completions.error) {
    throw fromPostgrestError(completions.error, "Could not load your history.");
  }

  return {
    profile: await adoptBrowserTimezone(toProfile(profile.data)),
    habits: habits.data.map(toHabit),
    completions: completions.data.map(toCompletion),
  };
}

/**
 * A timezone adoption already under way, keyed by the user it belongs to.
 *
 * Keyed, because the module outlives a sign-out that did not reload the
 * document — an expired session redirects client-side, so the next user to
 * sign in from the same page would otherwise inherit a latch saying their
 * timezone had already been dealt with, and sit on UTC forever.
 *
 * A shared promise rather than a boolean, because two loads can overlap: the
 * mount effect and the first window focus. The second must await the first's
 * result instead of returning the pristine profile and clobbering it.
 */
let inFlightAdoption: { userId: string; promise: Promise<Profile> } | null = null;

/**
 * §7.2 captures the timezone during onboarding. Onboarding is not built yet, so
 * a new profile keeps the 'UTC' that its creating trigger defaulted to — and
 * since the database decides what "today" means from that value (§7.4), Today
 * would show the wrong weekday and completions would roll over at the wrong
 * hour for anyone not near UTC.
 *
 * So adopt the browser's zone, exactly once, while the profile is untouched.
 * `updated_at === created_at` is what makes "untouched" precise: the trigger
 * writes both in one transaction, and the first thing the user saves in
 * Settings bumps `updated_at` and retires this for good. Without that check,
 * someone who deliberately chose UTC in Settings would watch it revert on
 * every load.
 *
 * `onboarding_completed` is deliberately left alone. Setting it here would be
 * an easier latch, but it would also permanently suppress the onboarding
 * screen for every account created in this window.
 *
 * It lives in the load rather than in an effect so the profile that reaches
 * the screens already carries the right zone — no second render, and no flash
 * of a UTC date on the Today header.
 *
 * A failure is NOT harmless, which is why it is retried rather than latched
 * off: while the profile still says UTC, `user_habits_set_start_date` anchors
 * any habit created in that window to the UTC date, and §10.3 says start_date
 * is written once and never changes. West of UTC in the evening that is
 * tomorrow's date, which hides the habit from Today until it arrives. The real
 * fix is the onboarding screen; until then, retrying on the next load keeps the
 * window as small as the app can make it.
 */
async function adoptBrowserTimezone(profile: Profile): Promise<Profile> {
  if (profile.onboarding_completed) return profile;
  if (profile.timezone !== "UTC") return profile;
  if (profile.updated_at !== profile.created_at) return profile;

  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!detected || detected === profile.timezone) return profile;

  if (inFlightAdoption?.userId === profile.user_id) {
    return inFlightAdoption.promise;
  }

  const promise = patchProfile({ timezone: detected }).catch(() => {
    // Let the next load try again rather than stranding the user on UTC.
    inFlightAdoption = null;
    return profile;
  });

  inFlightAdoption = { userId: profile.user_id, promise };
  return promise;
}

export async function patchProfile(patch: {
  locale?: Locale;
  timezone?: string;
}): Promise<Profile> {
  const supabase = createSupabaseBrowserClient();
  const userId = await currentUserId(supabase);

  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw fromPostgrestError(error, "That setting could not be saved.");
  return toProfile(data);
}

export async function createHabit(
  input: HabitInput & { preset_slug?: string | null },
): Promise<UserHabit> {
  const supabase = createSupabaseBrowserClient();
  const user_id = await currentUserId(supabase);

  /**
   * `start_date` is deliberately absent. The `user_habits_set_start_date`
   * trigger writes it from the profile timezone and overwrites anything sent
   * (§10.3) — it is what anchors a habit's history to a fixed date. The
   * generated Insert type marks it required only because the column carries no
   * SQL default, and the type generator cannot see triggers; hence the one
   * assertion below.
   */
  const payload = {
    user_id,
    preset_slug: input.preset_slug ?? null,
    title: input.title,
    days_of_week: input.days_of_week,
    reminder_time: input.reminder_time,
  } satisfies Omit<HabitInsert, "start_date">;

  const { data, error } = await supabase
    .from("user_habits")
    .insert(payload as HabitInsert)
    .select()
    .single();

  if (error) throw fromPostgrestError(error, "The habit could not be saved.");
  return toHabit(data);
}

export async function updateHabit(
  id: string,
  patch: Partial<HabitInput> & { archived?: boolean },
): Promise<UserHabit> {
  const supabase = createSupabaseBrowserClient();
  const { archived, ...fields } = patch;

  // start_date, user_id and created_at are forced back by freeze_habit_columns
  // and updated_at is set by its own trigger, so none of them are ever sent.
  const update: HabitUpdate = { ...fields };

  if (archived !== undefined) {
    // §7.7 records only the current state, never the spans between.
    //
    // This says *whether*, not *when*: the `set_archived_at` trigger replaces
    // any non-null value with the server's clock, the way every other
    // timestamp in the schema is written (§13 — never trust the browser's).
    // It also keeps the original timestamp if the habit is already archived.
    update.archived_at = archived ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase
    .from("user_habits")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) throw fromPostgrestError(error, "The habit could not be saved.");
  return toHabit(data);
}

/**
 * The only write path into `habit_completions` (§7.4, §11).
 *
 * Idempotent in the database, not here: the insert carries
 * `on conflict do nothing` and the function returns the existing row, so a
 * double-click is a success and not an error to swallow.
 */
export async function completeHabit(habitId: string): Promise<HabitCompletion> {
  const supabase = createSupabaseBrowserClient();

  const { data, error } = await supabase.rpc("complete_habit", {
    habit_id: habitId,
  });

  if (error) throw fromCompleteHabitError(error);
  if (!data) throw new DataError("unknown", "Could not mark this done.");

  return toCompletion(data);
}
