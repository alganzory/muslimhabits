/**
 * Habit validation — SPECS.md §7.5.
 *
 * Runs in the form so a mistake is caught before a round trip. §7.5: "Each of
 * these is also a database `check` constraint, not client-side validation
 * alone, because clients write habit rows directly." Those constraints are the
 * real authority, and these rules mirror them exactly:
 *
 *   check (char_length(btrim(title)) between 1 and 80)
 *   check (array_length(days_of_week, 1) between 1 and 7)
 *   check (days_of_week <@ array[0,1,2,3,4,5,6]::smallint[])
 */

import type { ClockTime, Weekday } from "@/lib/types";

export const TITLE_MAX_LENGTH = 80;

export type HabitInput = {
  title: string;
  days_of_week: Weekday[];
  /** null means no reminder — there is no separate enabled flag (§10.3). */
  reminder_time: ClockTime | null;
};

export type HabitFieldErrors = Partial<Record<keyof HabitInput, string>>;

export type ValidationResult =
  | { ok: true; value: HabitInput }
  | { ok: false; errors: HabitFieldErrors };

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function isWeekday(value: unknown): value is Weekday {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 6
  );
}

/**
 * Validates and normalizes: the title is trimmed, weekdays are de-duplicated
 * and sorted. Duplicate titles are allowed, as is adding the same preset more
 * than once (§7.5) — neither is checked here.
 */
export function validateHabitInput(input: {
  title?: unknown;
  days_of_week?: unknown;
  reminder_time?: unknown;
}): ValidationResult {
  const errors: HabitFieldErrors = {};

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length === 0) {
    errors.title = "Give the habit a title.";
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Keep the title to ${TITLE_MAX_LENGTH} characters or fewer.`;
  }

  const rawDays = Array.isArray(input.days_of_week) ? input.days_of_week : [];
  const days = Array.from(new Set(rawDays.filter(isWeekday))).sort(
    (a, b) => a - b,
  ) as Weekday[];
  if (days.length !== rawDays.length && rawDays.some((d) => !isWeekday(d))) {
    errors.days_of_week = "Weekdays must be 0 (Sunday) through 6 (Saturday).";
  } else if (days.length === 0) {
    errors.days_of_week = "Choose at least one day.";
  }

  let reminder: ClockTime | null = null;
  if (input.reminder_time !== null && input.reminder_time !== undefined) {
    if (typeof input.reminder_time !== "string" || input.reminder_time === "") {
      errors.reminder_time = "Choose a reminder time.";
    } else if (!CLOCK_TIME.test(input.reminder_time)) {
      errors.reminder_time = "Enter a valid time.";
    } else {
      reminder = input.reminder_time;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: { title, days_of_week: days, reminder_time: reminder },
  };
}
