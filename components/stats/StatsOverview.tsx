import { ProgressRing } from "@/components/ui/ProgressRing";
import { formatRate } from "@/lib/habits/format";
import {
  datesFor,
  isActive,
  longestStreak,
  periodTally,
  RATE_WINDOW_DAYS,
  rateOf,
  sumTallies,
} from "@/lib/habits/schedule";
import type { IsoDate, UserHabit } from "@/lib/types";

/**
 * Every habit's §7.10 numbers added together: the thirty-day rate as a ring,
 * the last seven days, how many occurrences were completed in the window, and
 * the best streak any habit has reached. Each habit contributes its own
 * completed and elapsed counts under the same rules as its individual rate, so
 * the totals can never disagree with the cards beneath.
 */
export function StatsOverview({
  habits,
  completionDates,
  today,
  timezone,
}: {
  habits: readonly UserHabit[];
  completionDates: ReadonlyMap<string, Set<IsoDate>>;
  today: IsoDate;
  timezone: string;
}) {
  const tally = (days: number) =>
    sumTallies(
      habits.map((habit) =>
        periodTally(
          habit,
          datesFor(completionDates, habit.id),
          today,
          timezone,
          days,
        ),
      ),
    );

  const month = tally(RATE_WINDOW_DAYS);
  const week = tally(7);
  const monthRate = rateOf(month);
  const bestStreak = Math.max(
    0,
    ...habits
      .filter(isActive)
      .map((habit) =>
        longestStreak(habit, datesFor(completionDates, habit.id), today, timezone),
      ),
  );

  return (
    <div className="flex items-center gap-6 rounded-card border border-border-soft bg-surface px-5 py-5">
      <ProgressRing
        value={monthRate}
        label="Completion rate, last 30 days"
        size={116}
        stroke={10}
      >
        <span className="font-display text-3xl leading-none text-cream tabular-nums">
          {formatRate(monthRate)}
        </span>
        <span className="mt-1 text-xs text-muted">30 days</span>
      </ProgressRing>

      <dl className="flex min-w-0 flex-1 flex-col divide-y divide-border-soft">
        <Figure label="Last 7 days" value={formatRate(rateOf(week))} />
        <Figure label="Done in 30 days" value={String(month.completed)} />
        <Figure label="Best streak" value={String(bestStreak)} />
      </dl>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-display text-xl text-cream tabular-nums">{value}</dd>
    </div>
  );
}
