import type { PostgrestError } from "@supabase/supabase-js";

import type { HabitFieldErrors, HabitInput } from "@/lib/habits/validate";
import type { CompleteHabitErrorCode } from "@/lib/types";

/**
 * One error type for everything the data layer can fail with, so screens catch
 * a single class and the provider can tell "the server disagrees with what is
 * on screen" (refetch) from "the network is down" (leave it alone).
 */

export type DataErrorCode =
  | CompleteHabitErrorCode // §7.4's enumerated results
  | "unauthenticated" // no session, expired JWT, or RLS refused a write
  | "invalid" // a check constraint rejected the row
  | "offline" // the request never reached PostgREST
  | "unknown";

export class DataError extends Error {
  readonly code: DataErrorCode;
  /** Per-field messages for HabitForm, keyed like HabitInput. */
  readonly fields?: HabitFieldErrors;

  constructor(code: DataErrorCode, message: string, fields?: HabitFieldErrors) {
    super(message);
    this.name = "DataError";
    this.code = code;
    this.fields = fields;
  }
}

/**
 * `complete_habit` reports failure by raising with a fixed message. Its
 * SQLSTATEs collapse — archived, not-scheduled and before-start-date are all
 * `restrict_violation` — so the message is the only thing that tells them
 * apart.
 *
 * These strings are literals in supabase/migrations/*_init_schema.sql. Change
 * one there and it must change here, or that failure degrades to "unknown".
 */
const RAISED: Record<string, DataErrorCode> = {
  "Not authenticated": "unauthenticated",
  "Habit not found": "not_found",
  "Habit does not belong to user": "not_owner",
  "Habit is archived": "archived",
  "Habit is not scheduled today": "not_scheduled_today",
  "Date precedes the habit start date": "before_start_date",
};

/**
 * What the user actually reads. The raised messages above are written for
 * whoever is reading the migration, not for the Today screen.
 */
const COPY: Partial<Record<DataErrorCode, string>> = {
  not_found: "Habit not found.",
  not_owner: "This habit belongs to someone else.",
  archived: "This habit is archived.",
  not_scheduled_today: "This habit is not scheduled today.",
  before_start_date: "This date precedes the habit's start date.",
  unauthenticated: "Your session has expired. Sign in again.",
  offline: "Could not reach the server. Check your connection and try again.",
};

export function fromCompleteHabitError(error: PostgrestError): DataError {
  const code = RAISED[error.message.trim()];
  if (code) return new DataError(code, COPY[code] ?? error.message);
  return fromPostgrestError(error, "Could not mark this done.");
}

/** Check-constraint names, mapped to the form field that produced them (§7.5). */
const CHECK_FIELDS: Record<string, keyof HabitInput> = {
  user_habits_title_check: "title",
  user_habits_days_of_week_length_check: "days_of_week",
  user_habits_days_of_week_range_check: "days_of_week",
};

export function fromPostgrestError(
  error: PostgrestError,
  fallback: string,
): DataError {
  // supabase-js reports a fetch that never landed as an error with no SQLSTATE.
  if (!error.code) return new DataError("offline", COPY.offline!);

  switch (error.code) {
    // PGRST301: the JWT is missing or expired. 42501: RLS refused the write.
    case "PGRST301":
    case "42501":
      return new DataError("unauthenticated", COPY.unauthenticated!);
    // A `.single()` that matched no rows — the row is gone, or RLS hides it.
    // The caller's message is kept: a missing profile is not "Habit not found".
    case "PGRST116":
      return new DataError("not_found", fallback);
    case "23514":
      return checkViolation(error, fallback);
    // A not-null violation means a database default or trigger the client was
    // relying on is no longer there — `user_habits.start_date`, in practice.
    case "23502":
      return new DataError("invalid", fallback);
    default:
      return new DataError("unknown", fallback);
  }
}

/**
 * Reachable only when a write slipped past `validateHabitInput` — a stale tab,
 * or a title that `btrim` collapses to nothing. §7.5 is explicit that each of
 * these rules is a database `check` and not client validation alone, so the
 * form still gets to point at the field that caused it.
 */
function checkViolation(error: PostgrestError, fallback: string): DataError {
  const name = /constraint "([^"]+)"/.exec(
    `${error.message} ${error.details ?? ""}`,
  )?.[1];
  const field = name ? CHECK_FIELDS[name] : undefined;

  return new DataError(
    "invalid",
    fallback,
    field ? { [field]: "That value is not allowed." } : undefined,
  );
}
