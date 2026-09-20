import type { Database } from "@/lib/supabase/database.types";
import type {
  ClockTime,
  HabitCompletion,
  Locale,
  Profile,
  UserHabit,
  Weekday,
} from "@/lib/types";

/**
 * The boundary between the generated transport types and the domain types in
 * lib/types.ts. They are the same shape apart from three columns:
 *
 *   locale         text + check (en|ar)          → Locale     trusted narrow
 *   days_of_week   smallint[] + check (<@ 0..6)  → Weekday[]  trusted narrow
 *   reminder_time  time, wire format "HH:MM:SS"  → ClockTime  real conversion
 *
 * The first two are narrows the database already guarantees: their `check`
 * constraints run on every write, including ones this client never made.
 *
 * The third is not cosmetic. Postgres serializes `time` with seconds, and
 * `CLOCK_TIME` in lib/habits/validate.ts accepts only `HH:MM` — so a habit
 * with a reminder would fail validation on the edit screen even when the user
 * changed nothing but the title.
 *
 * Spreading the row under a declared return type is deliberate: a column
 * removed from the schema becomes a compile error here, while a column added
 * passes through harmlessly.
 */

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type HabitRow = Database["public"]["Tables"]["user_habits"]["Row"];
type CompletionRow = Database["public"]["Tables"]["habit_completions"]["Row"];

export function toProfile(row: ProfileRow): Profile {
  return { ...row, locale: row.locale as Locale };
}

export function toHabit(row: HabitRow): UserHabit {
  return {
    ...row,
    days_of_week: row.days_of_week as Weekday[],
    reminder_time: toClockTime(row.reminder_time),
  };
}

/** Identical in both models. It exists so the boundary lives in one file. */
export function toCompletion(row: CompletionRow): HabitCompletion {
  return row;
}

/** "07:30:00" → "07:30". Null means the habit has no reminder (§6.6). */
function toClockTime(value: string | null): ClockTime | null {
  return value === null ? null : value.slice(0, 5);
}
