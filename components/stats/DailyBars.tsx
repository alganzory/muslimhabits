import { useDrawn } from "@/hooks/useDrawn";
import { cx } from "@/lib/cx";
import { formatShortDate, weekdayName } from "@/lib/habits/format";
import {
  datesBack,
  dayTally,
  weekdayOf,
  type Schedulable,
} from "@/lib/habits/schedule";
import type { IsoDate } from "@/lib/types";

const DAYS = 14;

/**
 * The last two weeks, one bar per local date. A bar's height is how many
 * habits had an occurrence that day (so a Friday with Al-Kahf stands taller
 * than a Tuesday), and its sage fill is how many of those were completed.
 * Today stays an open outline until it is done — it has not elapsed (§7.10).
 */
export function DailyBars({
  habits,
  completionDates,
  today,
  timezone,
}: {
  habits: readonly (Schedulable & { id: string })[];
  completionDates: ReadonlyMap<string, Set<IsoDate>>;
  today: IsoDate;
  timezone: string;
}) {
  const drawn = useDrawn();
  const days = datesBack(today, DAYS)
    .reverse()
    .map((date) => ({
      date,
      ...dayTally(habits, completionDates, date, timezone),
    }));
  const max = Math.max(1, ...days.map((day) => day.scheduled));

  return (
    <div>
      <div
        className="flex h-28 items-end gap-1.5"
        role="img"
        aria-label={`Daily completions for the last ${DAYS} days.`}
      >
        {days.map(({ date, scheduled, completed }, index) => {
          const isToday = date === today;
          const open = isToday && completed < scheduled;
          return (
            <div
              key={date}
              title={`${formatShortDate(date)}: ${completed} of ${scheduled}`}
              className="flex h-full flex-1 justify-center"
            >
              {scheduled === 0 ? (
                <span className="mt-auto h-1.5 w-full max-w-4 rounded-pill bg-border-soft" />
              ) : (
                <div
                  className={cx(
                    "relative mt-auto w-full max-w-4 overflow-hidden rounded-pill",
                    open ? "ring-1 ring-inset ring-clay/70" : "bg-border-soft",
                  )}
                  style={{ blockSize: `${(scheduled / max) * 100}%` }}
                >
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-pill bg-sage transition-[block-size] duration-700 ease-out motion-reduce:transition-none"
                    style={{
                      blockSize: `${drawn ? (completed / scheduled) * 100 : 0}%`,
                      transitionDelay: `${index * 35}ms`,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {days.map(({ date }) => (
          <span
            key={date}
            className={cx(
              "flex-1 text-center text-xs",
              date === today ? "font-medium text-cream" : "text-muted",
            )}
          >
            {weekdayName(weekdayOf(date), "en", "narrow")}
          </span>
        ))}
      </div>
    </div>
  );
}
