import { MonthGrid } from "@/components/stats/MonthGrid";
import { useDrawn } from "@/hooks/useDrawn";
import { cx } from "@/lib/cx";
import { formatRate, scheduleSummary } from "@/lib/habits/format";
import {
  currentStreak,
  longestStreak,
  thirtyDayRate,
} from "@/lib/habits/schedule";
import type { IsoDate, UserHabit } from "@/lib/types";

/**
 * One habit on the Stats screen (§7.10): its current and longest streak, with
 * the thirty-day rate and the calendar behind it. Streaks count scheduled
 * occurrences, not calendar days, so a Friday-only habit builds a weekly
 * streak. The bar under the current streak is that streak measured against
 * the longest one, which by §7.10 it can never exceed.
 */
export function HabitStatsCard({
  habit,
  completedDates,
  today,
  timezone,
  archived = false,
}: {
  habit: UserHabit;
  completedDates: ReadonlySet<IsoDate>;
  today: IsoDate;
  timezone: string;
  archived?: boolean;
}) {
  const drawn = useDrawn();
  const current = currentStreak(habit, completedDates, today, timezone);
  const longest = longestStreak(habit, completedDates, today, timezone);
  const rate = thirtyDayRate(habit, completedDates, today, timezone);
  const best = current > 0 && current === longest;

  return (
    <li
      className={cx(
        "rounded-card border border-border-soft bg-surface px-5 py-4",
        archived && "opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg text-cream">
            {habit.title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {scheduleSummary(habit.days_of_week)}
          </p>
        </div>
        <div className="shrink-0 text-end">
          <p className="font-display text-2xl leading-none text-cream tabular-nums">
            {formatRate(rate)}
          </p>
          <p className="mt-1 text-xs text-muted">30 days</p>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-5">
        <dl className="min-w-0 flex-1">
          <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
            Current streak
          </dt>
          <dd className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-4xl leading-none text-cream tabular-nums">
              {current}
            </span>
            <span className="text-sm text-muted">in a row</span>
          </dd>

          <dd
            aria-hidden="true"
            className="mt-3 h-1.5 overflow-hidden rounded-pill bg-border-soft"
          >
            <div
              className="h-full rounded-pill bg-sage transition-[inline-size] duration-700 ease-out motion-reduce:transition-none"
              style={{
                inlineSize: `${drawn && longest > 0 ? (current / longest) * 100 : 0}%`,
              }}
            />
          </dd>

          <dt className="sr-only">Longest streak</dt>
          <dd className="mt-2 text-xs text-muted tabular-nums">
            {best ? (
              <span className="text-sage-soft">Longest yet · {longest}</span>
            ) : (
              <>
                Longest <span className="text-cream">{longest}</span>
              </>
            )}
          </dd>
        </dl>

        <MonthGrid
          habit={habit}
          completedDates={completedDates}
          today={today}
          timezone={timezone}
        />
      </div>
    </li>
  );
}
