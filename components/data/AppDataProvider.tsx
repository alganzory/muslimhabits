import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useWindowFocusRefetch } from "@/hooks/useWindowFocusRefetch";
import * as api from "@/lib/data/api";
import { completionDatesByHabit, localDateIn } from "@/lib/habits/schedule";
import type { HabitInput } from "@/lib/habits/validate";
import type {
  AppState,
  HabitCompletion,
  IsoDate,
  Locale,
  Profile,
  UserHabit,
} from "@/lib/types";

/**
 * Loads the whole app state once, keeps it fresh on window focus, and owns
 * every mutation.
 *
 * Two rules from the spec shape this file:
 *
 * - Completions are written only through `completeHabit`, never by pushing into
 *   the array from a component (§7.4, §11). The optimistic row below is a
 *   local placeholder that the server response replaces.
 * - Occurrence and streak math is *not* here. It lives in lib/habits/schedule
 *   so it exists in exactly one place (§13). This provider only supplies the
 *   inputs: the profile timezone, today's local date, and completion dates.
 */

type AppData = {
  status: "loading" | "ready" | "error";
  error: string | null;

  profile: Profile | null;
  habits: UserHabit[];
  completions: HabitCompletion[];

  /** The user's local date, derived from the profile timezone — never the browser's. */
  today: IsoDate;
  timezone: string;
  /** habit id → the set of dates it has been completed on. */
  completionDates: ReadonlyMap<string, Set<IsoDate>>;

  refetch: () => void;
  completeHabit: (habitId: string) => Promise<void>;
  createHabit: (
    input: HabitInput & { preset_slug?: string | null },
  ) => Promise<UserHabit>;
  updateHabit: (id: string, patch: Partial<HabitInput>) => Promise<UserHabit>;
  setArchived: (id: string, archived: boolean) => Promise<UserHabit>;
  updateProfile: (patch: {
    locale?: Locale;
    timezone?: string;
  }) => Promise<Profile>;
};

const AppDataContext = createContext<AppData | null>(null);

let optimisticSeq = 0;

/**
 * Bumped when a write starts and again when it settles. State arrives as one
 * whole snapshot, so overlapping loads are fine with each other — but a load
 * that overlaps a write is not: if its GET lands after the write's response,
 * it would replace the fresh row with a pre-write copy.
 */
let writeSeq = 0;

async function write<T>(run: () => Promise<T>): Promise<T> {
  writeSeq += 1;
  try {
    return await run();
  } finally {
    writeSeq += 1;
  }
}

/**
 * Fetches until a snapshot arrives that no write interleaved with.
 *
 * Capped, because each attempt is three round trips: a user completing habits
 * in quick succession can keep invalidating the in-flight read, and an
 * uncapped loop would never settle and never show them anything. Giving up
 * returns a snapshot that may be one write stale, which the next focus
 * refetch corrects — far better than spinning.
 */
const MAX_SETTLE_ATTEMPTS = 5;

async function fetchSettledState(): Promise<AppState> {
  for (let attempt = 0; ; attempt += 1) {
    const seq = writeSeq;
    const next = await api.fetchState();
    if (writeSeq === seq || attempt >= MAX_SETTLE_ATTEMPTS) return next;
  }
}

/** How often an idle tab checks whether the local date has rolled over. */
const DATE_CHECK_MS = 60_000;

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [status, setStatus] = useState<AppData["status"]>("loading");
  const [error, setError] = useState<string | null>(null);
  // Re-derived on every load, and checked on an interval below, so a session
  // left open across local midnight rolls over to the new date by itself.
  const [today, setToday] = useState<IsoDate>("");

  const load = useCallback(() => {
    fetchSettledState().then(
      (next) => {
        setState(next);
        setToday(localDateIn(next.profile.timezone));
        setStatus("ready");
        setError(null);
      },
      (cause: unknown) => {
        // A failed refetch keeps whatever is already on screen. Only the
        // initial load has nothing better to show than the error.
        setStatus((current) => (current === "ready" ? current : "error"));
        setError(
          cause instanceof Error ? cause.message : "Could not load data.",
        );
      },
    );
  }, []);

  useEffect(load, [load]);

  useWindowFocusRefetch(load);

  const profile = state?.profile ?? null;
  const timezone = profile?.timezone ?? "UTC";

  // The server writes completions against its own clock (§7.4), so a tab left
  // open past midnight must not keep matching them against yesterday.
  useEffect(() => {
    if (status !== "ready") return;
    const id = window.setInterval(
      () => setToday(localDateIn(timezone)),
      DATE_CHECK_MS,
    );
    return () => window.clearInterval(id);
  }, [status, timezone]);

  const completionDates = useMemo(
    () => completionDatesByHabit(state?.completions ?? []),
    [state?.completions],
  );

  const completeHabit = useCallback(
    async (habitId: string) => {
      if (!state) return;

      // Optimistic: the card flips immediately, then reconciles (§7.3 — "The
      // dashboard counts update immediately").
      const occurrenceDate = localDateIn(state.profile.timezone);
      const placeholderId = `optimistic-${(optimisticSeq += 1)}`;
      const optimistic: HabitCompletion = {
        id: placeholderId,
        user_id: state.profile.user_id,
        habit_id: habitId,
        occurrence_date: occurrenceDate,
        completed_at: new Date().toISOString(),
        timezone_at_completion: state.profile.timezone,
      };

      // The row and the screen must agree on the date, even in the minute
      // after midnight before the interval above has ticked.
      setToday(occurrenceDate);
      setState((current) =>
        current
          ? { ...current, completions: [...current.completions, optimistic] }
          : current,
      );

      try {
        const saved = await write(() => api.completeHabit(habitId));
        setState((current) =>
          current
            ? {
                ...current,
                completions: current.completions
                  .filter(
                    (completion) =>
                      completion.id !== placeholderId &&
                      completion.id !== saved.id,
                  )
                  .concat(saved),
              }
            : current,
        );
        // The server decided which local date this counted for; if the request
        // crossed midnight that is not the date computed above (§14).
        setToday(saved.occurrence_date);
        setError(null);
      } catch (cause) {
        setState((current) =>
          current
            ? {
                ...current,
                completions: current.completions.filter(
                  (completion) => completion.id !== placeholderId,
                ),
              }
            : current,
        );
        setError(
          cause instanceof Error ? cause.message : "Could not mark this done.",
        );
        // §14: a rejection means Today disagrees with the server — the habit
        // was archived elsewhere, or is not scheduled on the server's date —
        // so refetch and let the list correct itself.
        if (cause instanceof api.DataError) load();
        throw cause;
      }
    },
    [state, load],
  );

  const createHabit = useCallback<AppData["createHabit"]>(async (input) => {
    const habit = await write(() => api.createHabit(input));
    setState((current) =>
      current ? { ...current, habits: [...current.habits, habit] } : current,
    );
    return habit;
  }, []);

  const replaceHabit = useCallback((habit: UserHabit) => {
    setState((current) =>
      current
        ? {
            ...current,
            habits: current.habits.map((existing) =>
              existing.id === habit.id ? habit : existing,
            ),
          }
        : current,
    );
  }, []);

  const updateHabit = useCallback<AppData["updateHabit"]>(
    async (id, patch) => {
      const habit = await write(() => api.updateHabit(id, patch));
      replaceHabit(habit);
      return habit;
    },
    [replaceHabit],
  );

  const setArchived = useCallback<AppData["setArchived"]>(
    async (id, archived) => {
      const habit = await write(() => api.updateHabit(id, { archived }));
      replaceHabit(habit);
      return habit;
    },
    [replaceHabit],
  );

  const updateProfile = useCallback<AppData["updateProfile"]>(async (patch) => {
    const next = await write(() => api.patchProfile(patch));
    setState((current) => (current ? { ...current, profile: next } : current));
    // A new timezone can mean a different local date and a different due set.
    setToday(localDateIn(next.timezone));
    return next;
  }, []);

  const value = useMemo<AppData>(
    () => ({
      status,
      error,
      profile,
      habits: state?.habits ?? [],
      completions: state?.completions ?? [],
      today,
      timezone,
      completionDates,
      refetch: load,
      completeHabit,
      createHabit,
      updateHabit,
      setArchived,
      updateProfile,
    }),
    [
      status,
      error,
      profile,
      state?.habits,
      state?.completions,
      today,
      timezone,
      completionDates,
      load,
      completeHabit,
      createHabit,
      updateHabit,
      setArchived,
      updateProfile,
    ],
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (!value) {
    throw new Error("useAppData must be used inside <AppDataProvider>.");
  }
  return value;
}
