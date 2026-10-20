/**
 * Schedule, occurrence and streak math — SPECS.md §6.3, §6.4, §7.10, §13.
 *
 * This is the one shared module §13 asks for: "Schedule and streak logic should
 * exist in one shared, tested module rather than being duplicated across
 * screens." Nothing here may be reimplemented inside a component.
 *
 * Two rules shape every function below:
 *
 * 1. **Occurrences are never stored.** Due, missed and scheduled are derived
 *    from `days_of_week` + `start_date` + `archived_at` + the profile timezone
 *    + the completion rows (§6.4). There is no occurrences table and no
 *    "missed" record.
 *
 * 2. **Dates are `YYYY-MM-DD` strings, not `Date` objects.** All arithmetic
 *    runs through UTC so a DST transition in the user's zone cannot shift a
 *    calendar date by one. A `Date` is only ever used at the boundary, to ask
 *    `Intl` what the local date is right now.
 *
 * The frontend copy of this math is display and optimistic UI only. The
 * database stays authoritative (§13).
 */

import type { ClockTime, IsoDate, UserHabit, Weekday } from "@/lib/types";

/** The last 30 local days: today and the 29 preceding dates (§7.10). */
export const RATE_WINDOW_DAYS = 30;

/** Safety net on the backwards walk; the `start_date` floor is the real stop. */
const MAX_WALK_DAYS = 3660;

/** The subset of a habit the schedule math actually needs. */
export type Schedulable = Pick<
  UserHabit,
  "days_of_week" | "start_date" | "archived_at"
>;

/* ------------------------------------------------------------------ dates -- */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parts(date: IsoDate): { y: number; m: number; d: number } {
  const match = ISO_DATE.exec(date);
  if (!match) throw new Error(`Not an ISO date: ${date}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * The user's current local date, `YYYY-MM-DD`.
 *
 * §7.4: `(now() at time zone tz)::date` is the only authority on what "today"
 * means; the browser clock never is. This is the client-side equivalent — it
 * reads the profile timezone, not the host's.
 */
export function localDateIn(timezone: string, at: Date = new Date()): IsoDate {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    formatted.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The user's current local time of day, `HH:MM`. */
export function localTimeIn(timezone: string, at: Date = new Date()): ClockTime {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    formatted.find((part) => part.type === type)?.value ?? "00";

  return `${get("hour")}:${get("minute")}`;
}

/**
 * The weekday of a calendar date, 0 = Sunday … 6 = Saturday.
 *
 * One convention across the whole application, matching `getDay()` and
 * Postgres `extract(dow)`, so no translation layer exists anywhere (§6.3).
 */
export function weekdayOf(date: IsoDate): Weekday {
  const { y, m, d } = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() as Weekday;
}

/** Shift a calendar date by whole days. Negative `n` walks backwards. */
export function addDays(date: IsoDate, n: number): IsoDate {
  const { y, m, d } = parts(date);
  const shifted = new Date(Date.UTC(y, m - 1, d + n));
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
    shifted.getUTCDate(),
  )}`;
}

/** `count` dates ending at `from`, newest first. */
export function datesBack(from: IsoDate, count: number): IsoDate[] {
  const out: IsoDate[] = [];
  for (let i = 0; i < count; i += 1) out.push(addDays(from, -i));
  return out;
}

/** ISO dates sort correctly as plain strings; this just names the intent. */
export function isOnOrBefore(a: IsoDate, b: IsoDate): boolean {
  return a <= b;
}

/* -------------------------------------------------------------- schedule -- */

/** A habit is active until it is archived. It is never deleted (§7.7). */
export function isActive(habit: Pick<UserHabit, "archived_at">): boolean {
  return habit.archived_at === null;
}

/** The local date on which a habit was archived, or null while it is active. */
export function archivedLocalDate(
  habit: Schedulable,
  timezone: string,
): IsoDate | null {
  return habit.archived_at
    ? localDateIn(timezone, new Date(habit.archived_at))
    : null;
}

/**
 * Does this habit have an occurrence on this local date?
 *
 * Three conditions, all from §6.4: the weekday is in the schedule, the date is
 * on or after `start_date`, and the habit was not already archived.
 */
export function isScheduledOn(
  habit: Schedulable,
  date: IsoDate,
  timezone: string,
): boolean {
  if (date < habit.start_date) return false;

  const archivedOn = archivedLocalDate(habit, timezone);
  if (archivedOn !== null && date > archivedOn) return false;

  return habit.days_of_week.includes(weekdayOf(date));
}

/**
 * Today ordering (§7.3): reminder time earliest first, then habits without a
 * reminder time, then creation timestamp oldest first as the final tiebreak.
 *
 * Ordering is fully automatic — there is no `display_order` column and no
 * manual reordering in v1.
 */
export function sortForToday<
  T extends Pick<UserHabit, "reminder_time" | "created_at">,
>(habits: readonly T[]): T[] {
  return [...habits].sort((a, b) => {
    if (a.reminder_time !== null && b.reminder_time !== null) {
      if (a.reminder_time !== b.reminder_time) {
        return a.reminder_time < b.reminder_time ? -1 : 1;
      }
    } else if (a.reminder_time !== null) {
      return -1;
    } else if (b.reminder_time !== null) {
      return 1;
    }

    if (a.created_at === b.created_at) return 0;
    return a.created_at < b.created_at ? -1 : 1;
  });
}

/**
 * The most recent `count` occurrences on or before `today`, oldest first.
 *
 * Computed, never read from a table (§6.4) — which is why a Friday-only habit
 * and a daily habit both return `count` dates, spanning very different amounts
 * of calendar time. Returns fewer only when the habit has not existed long
 * enough to have that many.
 */
export function recentOccurrences(
  habit: Schedulable,
  today: IsoDate,
  timezone: string,
  count: number,
): IsoDate[] {
  const dates: IsoDate[] = [];
  let date = today;

  for (let walked = 0; walked < MAX_WALK_DAYS && dates.length < count; walked += 1) {
    if (date < habit.start_date) break;
    if (isScheduledOn(habit, date, timezone)) dates.push(date);
    date = addDays(date, -1);
  }

  return dates.reverse();
}

/* ----------------------------------------------------------- statistics -- */

/**
 * Current streak: consecutive scheduled occurrences completed without missing
 * an elapsed one (§7.10).
 *
 * - Unscheduled days do not break a streak — the walk simply skips them.
 * - Today does not break a streak until the local date ends, so a scheduled but
 *   still-incomplete today is skipped rather than treated as a miss.
 * - Any *elapsed* scheduled day without a completion resets the streak to what
 *   has been counted so far, which is the run that ended there.
 * - A newly created habit is 0 until its first completion.
 *
 * `longestStreak` below applies the same rules over the whole history, so it
 * is never smaller than this.
 */
export function currentStreak(
  habit: Schedulable,
  completedDates: ReadonlySet<IsoDate>,
  today: IsoDate,
  timezone: string,
): number {
  let streak = 0;
  let date = today;

  for (let walked = 0; walked < MAX_WALK_DAYS; walked += 1) {
    if (date < habit.start_date) break;

    if (isScheduledOn(habit, date, timezone)) {
      if (completedDates.has(date)) {
        streak += 1;
      } else if (date !== today) {
        break;
      }
    }

    date = addDays(date, -1);
  }

  return streak;
}

/**
 * Longest streak: the longest run of consecutive scheduled occurrences ever
 * completed, over the habit's entire history (§7.10). Same rules as
 * `currentStreak` — unscheduled days are skipped and a still-incomplete today
 * is not a miss — so the current run always counts as a candidate.
 *
 * Walks forwards from `start_date` to today, or to the archive date if that is
 * earlier. The archive date is resolved once instead of once per day through
 * `isScheduledOn`, since this is the one full-history walk in the app.
 * Archived-and-restored periods count as misses, as in the rate (§7.7).
 */
export function longestStreak(
  habit: Schedulable,
  completedDates: ReadonlySet<IsoDate>,
  today: IsoDate,
  timezone: string,
): number {
  const archivedOn = archivedLocalDate(habit, timezone);
  const last = archivedOn !== null && archivedOn < today ? archivedOn : today;
  const floor = addDays(today, -MAX_WALK_DAYS);

  let best = 0;
  let run = 0;

  for (
    let date = habit.start_date > floor ? habit.start_date : floor;
    date <= last;
    date = addDays(date, 1)
  ) {
    if (!habit.days_of_week.includes(weekdayOf(date))) continue;

    if (completedDates.has(date)) {
      run += 1;
      if (run > best) best = run;
    } else if (date !== today) {
      run = 0;
    }
  }

  return best;
}

/**
 * Thirty-day completion rate (§7.10):
 *
 *     completed scheduled occurrences ÷ elapsed scheduled occurrences
 *
 * over today and the 29 preceding local dates. Excluded from the denominator:
 * dates before `start_date`, dates after the habit was archived, unscheduled
 * dates, and today while it remains incomplete. Once today is completed it
 * counts on both sides.
 *
 * Returns null when nothing has elapsed — the UI must render `—`, not `0%`.
 *
 * Days during which the habit sat archived and was later restored are *not*
 * excluded, so a restored habit shows a dip. Known and accepted in v1 (§7.7).
 */
export function thirtyDayRate(
  habit: Schedulable,
  completedDates: ReadonlySet<IsoDate>,
  today: IsoDate,
  timezone: string,
): number | null {
  return rateOf(
    periodTally(habit, completedDates, today, timezone, RATE_WINDOW_DAYS),
  );
}

/** The two sides of a completion rate, kept apart so habits can be summed. */
export type Tally = { completed: number; elapsed: number };

/**
 * Completed and elapsed scheduled occurrences over today and the `days - 1`
 * preceding local dates, under exactly the §7.10 rules `thirtyDayRate`
 * documents: dates before `start_date`, after archiving, unscheduled dates,
 * and a still-incomplete today are all left out of `elapsed`.
 */
export function periodTally(
  habit: Schedulable,
  completedDates: ReadonlySet<IsoDate>,
  today: IsoDate,
  timezone: string,
  days: number,
): Tally {
  let completed = 0;
  let elapsed = 0;
  let date = today;

  for (let i = 0; i < days; i += 1) {
    if (date < habit.start_date) break;

    if (isScheduledOn(habit, date, timezone)) {
      const done = completedDates.has(date);
      // The current day is excluded while the habit remains incomplete.
      if (done || date !== today) {
        elapsed += 1;
        if (done) completed += 1;
      }
    }

    date = addDays(date, -1);
  }

  return { completed, elapsed };
}

/** Sum per-habit tallies into one, for the cross-habit overview on Stats. */
export function sumTallies(tallies: readonly Tally[]): Tally {
  return tallies.reduce(
    (sum, tally) => ({
      completed: sum.completed + tally.completed,
      elapsed: sum.elapsed + tally.elapsed,
    }),
    { completed: 0, elapsed: 0 },
  );
}

/** null when nothing has elapsed — the UI must render `—`, not `0%` (§7.10). */
export function rateOf(tally: Tally): number | null {
  return tally.elapsed === 0 ? null : tally.completed / tally.elapsed;
}

/**
 * Across several habits, on one local date: how many had an occurrence and
 * how many of those were completed. Feeds the daily bars on Stats.
 */
export function dayTally(
  habits: readonly (Schedulable & { id: string })[],
  byHabit: ReadonlyMap<string, Set<IsoDate>>,
  date: IsoDate,
  timezone: string,
): { scheduled: number; completed: number } {
  let scheduled = 0;
  let completed = 0;

  for (const habit of habits) {
    if (!isScheduledOn(habit, date, timezone)) continue;
    scheduled += 1;
    if (byHabit.get(habit.id)?.has(date)) completed += 1;
  }

  return { scheduled, completed };
}

/**
 * What one calendar date means for one habit, for the Stats calendar:
 *
 * - `outside` — before `start_date` or after today; the habit had no say.
 * - `unscheduled` — the habit simply has no occurrence that day (§6.4).
 * - `done` — a completion exists.
 * - `pending` — today, scheduled, not done yet. Not a miss until the local
 *   date ends (§7.10).
 * - `missed` — an elapsed scheduled occurrence without a completion.
 */
export type DayState = "outside" | "unscheduled" | "done" | "pending" | "missed";

export function dayState(
  habit: Schedulable,
  completedDates: ReadonlySet<IsoDate>,
  date: IsoDate,
  today: IsoDate,
  timezone: string,
): DayState {
  if (date > today || date < habit.start_date) return "outside";
  if (!isScheduledOn(habit, date, timezone)) return "unscheduled";
  if (completedDates.has(date)) return "done";
  return date === today ? "pending" : "missed";
}

/* --------------------------------------------------------------- lookups -- */

/**
 * Group completions into one date-set per habit. Membership in the set *is*
 * the completion state — there is no boolean stored anywhere.
 */
export function completionDatesByHabit(
  completions: readonly { habit_id: string; occurrence_date: IsoDate }[],
): Map<string, Set<IsoDate>> {
  const byHabit = new Map<string, Set<IsoDate>>();

  for (const completion of completions) {
    let dates = byHabit.get(completion.habit_id);
    if (!dates) {
      dates = new Set<IsoDate>();
      byHabit.set(completion.habit_id, dates);
    }
    dates.add(completion.occurrence_date);
  }

  return byHabit;
}

const EMPTY_DATES: ReadonlySet<IsoDate> = new Set<IsoDate>();

export function datesFor(
  byHabit: ReadonlyMap<string, Set<IsoDate>>,
  habitId: string,
): ReadonlySet<IsoDate> {
  return byHabit.get(habitId) ?? EMPTY_DATES;
}
