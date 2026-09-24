/**
 * Display formatting for schedules, reminders, dates and rates.
 *
 * Every function takes a locale argument even though the interface is
 * English-only today, so switching to Arabic is a caller change rather than a
 * rewrite (SPECS.md §7.11 requires localized dates and times).
 */

import type { ClockTime, IsoDate, Weekday } from "@/lib/types";

/** Week starts Sunday in `en`. Arabic starts Saturday — see §6.3. */
export const WEEK_ORDER_EN: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** §6.3: `en` — Weekdays is Monday to Friday; Weekend is Saturday and Sunday. */
export const WEEKDAYS_EN: Weekday[] = [1, 2, 3, 4, 5];
export const WEEKEND_EN: Weekday[] = [6, 0];
export const EVERY_DAY: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** A reference week of UTC dates, used only to let `Intl` name the weekdays. */
const REFERENCE_SUNDAY = Date.UTC(2024, 0, 7); // 2024-01-07 was a Sunday.

function weekdayDate(day: Weekday): Date {
  return new Date(REFERENCE_SUNDAY + day * 86_400_000);
}

export function weekdayName(
  day: Weekday,
  locale = "en",
  width: "long" | "short" | "narrow" = "long",
): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: width,
    timeZone: "UTC",
  }).format(weekdayDate(day));
}

/** "Fridays", "Mondays" — the plural §7.8 uses for a single-day schedule. */
function weekdayPlural(day: Weekday, locale = "en"): string {
  return `${weekdayName(day, locale)}s`;
}

/**
 * §7.8's three examples verbatim: "Every day", "Fridays",
 * "Monday, Wednesday, and Saturday".
 */
export function scheduleSummary(days: readonly Weekday[], locale = "en"): string {
  if (days.length === 0) return "No days selected";
  if (days.length === 7) return "Every day";

  const ordered = WEEK_ORDER_EN.filter((day) => days.includes(day));
  if (ordered.length === 1) return weekdayPlural(ordered[0], locale);

  return new Intl.ListFormat(locale, {
    style: "long",
    type: "conjunction",
  }).format(ordered.map((day) => weekdayName(day, locale)));
}

/** "6:30 AM". Times are stored as `HH:MM` and rendered per locale. */
export function formatClockTime(time: ClockTime, locale = "en"): string {
  const [hour, minute] = time.split(":").map(Number);
  const at = new Date(Date.UTC(2024, 0, 1, hour, minute));
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(at);
}

/** §7.8's reminder column. A null time means the habit simply has no reminder. */
export function reminderSummary(time: ClockTime | null, locale = "en"): string {
  return time === null ? "No reminder" : formatClockTime(time, locale);
}

/**
 * A calendar date, rendered without ever crossing a timezone. The date string
 * is already local to the user; treating it as UTC here keeps it that way.
 */
export function formatLocalDate(
  date: IsoDate,
  locale = "en",
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  },
): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** "17 Aug 2026" — the compact form used on archived rows. */
export function formatShortDate(date: IsoDate, locale = "en"): string {
  return formatLocalDate(date, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * The wall-clock time an instant landed on in the user's zone — used for the
 * "completed at" stamp, which §7.3 says may be shown on a completed card.
 */
export function formatTimeInZone(
  timestamp: string,
  timezone: string,
  locale = "en",
): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(timestamp));
}

/**
 * §7.10: a period with zero elapsed scheduled occurrences displays `—`, not
 * `0%`. A numeric percentage must always be shown, bar or no bar.
 */
export function formatRate(rate: number | null, locale = "en"): string {
  if (rate === null) return "—";
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(rate);
}

/**
 * The Hijri date for a local calendar date, e.g. "Rabiʻ II 13, 1448 AH", using
 * the Umm al-Qura calendar built into `Intl`. Returns null where the runtime
 * lacks it — `Intl` would otherwise silently fall back to Gregorian.
 */
export function formatHijriDate(date: IsoDate, locale = "en"): string | null {
  const [y, m, d] = date.split("-").map(Number);
  // `today` is empty until the profile loads; there is no date to show yet.
  if (!y || !m || !d) return null;
  const formatter = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  if (!formatter.resolvedOptions().calendar.startsWith("islamic")) return null;
  return formatter.format(new Date(Date.UTC(y, m - 1, d)));
}
