import { formatShortDate } from "@/lib/habits/format";
import { recentOccurrences, type Schedulable } from "@/lib/habits/schedule";
import { cx } from "@/lib/cx";
import type { IsoDate } from "@/lib/types";

const MARKS = 7;

/**
 * One mark per recent *occurrence* — not per day.
 *
 * This is the schedule model made visible: because occurrences are computed
 * rather than stored (§6.4), a Friday-only habit and a daily habit both show
 * seven marks, spanning seven weeks and seven days respectively. Days the habit
 * was never scheduled on simply do not exist for it, so they leave no gap.
 *
 * The rail is a reading aid for the streak beside it, not a control — nothing
 * here is clickable, because past occurrences can never be completed (§2).
 */
export function OccurrenceRail({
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
  const occurrences = recentOccurrences(habit, today, timezone, MARKS);
  if (occurrences.length === 0) return null;

  const completed = occurrences.filter((date) => completedDates.has(date)).length;

  return (
    <div
      className="flex items-center gap-1.5"
      role="img"
      aria-label={`Completed ${completed} of the last ${occurrences.length} scheduled occurrences.`}
    >
      {occurrences.map((date) => {
        const done = completedDates.has(date);
        const isToday = date === today;

        return (
          <span
            key={date}
            title={formatShortDate(date)}
            className={cx(
              "h-1.5 rounded-pill transition-colors",
              // Today reads as an open slot rather than a miss — it has not
              // elapsed yet, and §7.10 says it cannot break anything until the
              // local date ends.
              isToday && !done
                ? "w-4 bg-transparent ring-1 ring-clay ring-inset"
                : done
                  ? "w-4 bg-sage"
                  : "w-4 bg-border",
            )}
          />
        );
      })}
    </div>
  );
}
