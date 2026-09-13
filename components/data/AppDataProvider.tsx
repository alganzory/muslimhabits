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
import { completionDatesByHabit, localDateIn } from "@/lib/habits/schedule";
import type { HabitInput } from "@/lib/habits/validate";
import * as api from "@/lib/mock/api";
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
  resetDemoData: () => Promise<void>;
};

const AppDataContext = createContext<AppData | null>(null);

let optimisticSeq = 0;

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [status, setStatus] = useState<AppData["status"]>("loading");
  const [error, setError] = useState<string | null>(null);
  // Re-derived on every load rather than on every render, so a session left
  // open across local midnight picks up the new date on the next focus refetch.
  const [today, setToday] = useState<IsoDate>("");

  /**
   * State arrives as one whole snapshot, so overlapping loads are harmless —
   * last write wins, and both writes carry the same server truth. Coalescing
   * rapid focus events belongs in the hook that produces them, not here.
   */
  const load = useCallback(() => {
    api.fetchState().then(
      (next) => {
        setState(next);
        setToday(localDateIn(next.profile.timezone));
        setStatus("ready");
        setError(null);
      },
      (cause: unknown) => {
        setStatus("error");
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

  const completionDates = useMemo(
    () => completionDatesByHabit(state?.completions ?? []),
    [state?.completions],
  );

  const completeHabit = useCallback(
    async (habitId: string) => {
      if (!state) return;

      // Optimistic: the card flips immediately, then reconciles (§7.3 — "The
      // dashboard counts update immediately").
      const placeholderId = `optimistic-${(optimisticSeq += 1)}`;
      const optimistic: HabitCompletion = {
        id: placeholderId,
        user_id: state.profile.user_id,
        habit_id: habitId,
        occurrence_date: localDateIn(state.profile.timezone),
        completed_at: new Date().toISOString(),
        timezone_at_completion: state.profile.timezone,
      };

      setState((current) =>
        current
          ? { ...current, completions: [...current.completions, optimistic] }
          : current,
      );

      try {
        const saved = await api.completeHabit(habitId);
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
        throw cause;
      }
    },
    [state],
  );

  const createHabit = useCallback<AppData["createHabit"]>(async (input) => {
    const habit = await api.createHabit(input);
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
      const habit = await api.updateHabit(id, patch);
      replaceHabit(habit);
      return habit;
    },
    [replaceHabit],
  );

  const setArchived = useCallback<AppData["setArchived"]>(
    async (id, archived) => {
      const habit = await api.updateHabit(id, { archived });
      replaceHabit(habit);
      return habit;
    },
    [replaceHabit],
  );

  const updateProfile = useCallback<AppData["updateProfile"]>(async (patch) => {
    const next = await api.patchProfile(patch);
    setState((current) => (current ? { ...current, profile: next } : current));
    // A new timezone can mean a different local date and a different due set.
    setToday(localDateIn(next.timezone));
    return next;
  }, []);

  const resetDemoData = useCallback(async () => {
    const next = await api.resetDemoData();
    setState(next);
    setToday(localDateIn(next.profile.timezone));
    setStatus("ready");
    setError(null);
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
      resetDemoData,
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
      resetDemoData,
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
