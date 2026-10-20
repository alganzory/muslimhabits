import { useDrawn } from "@/hooks/useDrawn";
import { cx } from "@/lib/cx";
import { formatShortDate, WEEK_ORDER_EN, weekdayName } from "@/lib/habits/format";
import {
  addDays,
  dayState,
  RATE_WINDOW_DAYS,
  weekdayOf,
  type DayState,
  type Schedulable,
} from "@/lib/habits/schedule";
import type { IsoDate } from "@/lib/types";

const CELL: Record<DayState, string> = {
  done: "bg-sage",
  missed: "bg-border",
  // Today reads as an open slot, as on the Today rail — it has not elapsed,
  // so it cannot be a miss yet (§7.10).
  pending: "ring-1 ring-inset ring-clay",
  unscheduled: "bg-ink/60",
  outside: "bg-ink/30",
};

/**
 * The thirty-day window (§7.10) laid out as a small calendar: one row per
 * week, one column per weekday. Every cell is a calendar date, coloured by
 * what it meant for this habit — so a Friday-only habit shows one lit column,
 * which is the schedule model made visible. Padding before the window and
 * dates after today are left blank.
 */
export function MonthGrid({
  habit,
  completedDates,
  today,
  timezone,
}: {
  habit: Schedulable;
  completedDates: ReadonlySet<IsoDate>;
  today: IsoDate;
  timezone: string;
}) {
  const drawn = useDrawn();
  const first = addDays(today, -(RATE_WINDOW_DAYS - 1));
  const lead = WEEK_ORDER_EN.indexOf(weekdayOf(first));
  const gridStart = addDays(first, -lead);
  const cellCount = Math.ceil((lead + RATE_WINDOW_DAYS) / 7) * 7;

  const cells = Array.from({ length: cellCount }, (_, index) => {
    const date = addDays(gridStart, index);
    const inWindow = date >= first && date <= today;
    const state = inWindow
      ? dayState(habit, completedDates, date, today, timezone)
      : null;
    return { date, state };
  });
  const done = cells.filter((cell) => cell.state === "done").length;
  const due = done + cells.filter((cell) => cell.state === "missed").length;

  return (
    <div
      role="img"
      aria-label={`Last 30 days: ${done} of ${due} elapsed scheduled days done.`}
      className="shrink-0"
    >
      <div className="grid grid-cols-7 gap-1">
        {WEEK_ORDER_EN.map((day) => (
          <span
            key={day}
            aria-hidden="true"
            className="w-3.5 text-center text-xs leading-4 text-muted"
          >
            {weekdayName(day, "en", "narrow")}
          </span>
        ))}
        {cells.map(({ date, state }, index) => (
          <span
            key={date}
            title={state ? formatShortDate(date) : undefined}
            className={cx(
              "h-3.5 w-3.5 rounded-sm transition-opacity duration-500 motion-reduce:transition-none",
              state ? CELL[state] : "bg-transparent",
              drawn ? "opacity-100" : "opacity-0",
            )}
            style={{ transitionDelay: `${Math.floor(index / 7) * 70}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
