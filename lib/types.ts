/**
 * TypeScript mirrors of the three tables in SPECS.md §10.
 *
 * Field names are snake_case on purpose: they match the SQL exactly, so the
 * generated `Database` types can replace these later without renaming a single
 * property at the call sites.
 *
 * There are only three tables. `push_subscriptions` and
 * `notification_deliveries` belong to the deferred push work (§10.4).
 */

/** 0 = Sunday … 6 = Saturday. Matches `getDay()` and Postgres `extract(dow)`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** A local calendar date, `YYYY-MM-DD`. Never a `Date` — see lib/habits/schedule.ts. */
export type IsoDate = string;

/** A wall-clock time of day, `HH:MM`. */
export type ClockTime = string;

export type Locale = "en" | "ar";

/** SPECS.md §10.1 */
export type Profile = {
  user_id: string;
  locale: Locale;
  /** IANA identifier. The sole authority on what "today" means (§7.4). */
  timezone: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};

/** SPECS.md §10.3 */
export type UserHabit = {
  id: string;
  user_id: string;
  /** null for custom habits. Provenance only — it never affects rendering. */
  preset_slug: string | null;
  /** Always present. Copied from the preset at creation, then owned by the habit. */
  title: string;
  days_of_week: Weekday[];
  /** null means no reminder. There is no separate `reminder_enabled` column. */
  reminder_time: ClockTime | null;
  /** Local date at creation, written once and never recomputed. */
  start_date: IsoDate;
  created_at: string;
  updated_at: string;
  /** null means active. Habits are archived, never deleted (§7.7). */
  archived_at: string | null;
};

/** SPECS.md §10.4. Immutable — never updated, never deleted. */
export type HabitCompletion = {
  id: string;
  user_id: string;
  habit_id: string;
  /** The user's local date at completion, not the server's UTC date. */
  occurrence_date: IsoDate;
  completed_at: string;
  timezone_at_completion: string;
};

/** What `GET /api/mock/state` returns: one profile read plus two table reads. */
export type AppState = {
  profile: Profile;
  habits: UserHabit[];
  completions: HabitCompletion[];
};

/** The error results `complete_habit` can return (§7.4). */
export type CompleteHabitErrorCode =
  | "not_found"
  | "not_owner"
  | "archived"
  | "not_scheduled_today"
  | "before_start_date";

export type ApiError = {
  error: { code: CompleteHabitErrorCode | "invalid" | "method_not_allowed"; message: string };
};
