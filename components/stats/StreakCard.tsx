import { cx } from "@/lib/cx";
import { scheduleSummary } from "@/lib/habits/format";
import { currentStreak, longestStreak } from "@/lib/habits/schedule";
import type { IsoDate, UserHabit } from "@/lib/types";

/**
 * One habit on the Stats screen (§7.10): its current and longest streak.
 * Both count scheduled occurrences, not calendar days, so a Friday-only habit
 * builds a weekly streak.
 */
export function StreakCard({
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
  const current = currentStreak(habit, completedDates, today, timezone);
  const longest = longestStreak(habit, completedDates, today, timezone);

  return (
    <li
      className={cx(
        "rounded-card border border-border bg-surface px-5 py-4",
        archived && "opacity-70",
      )}
    >
      <p className="font-medium text-cream">{habit.title}</p>
      <p className="mt-0.5 text-sm text-muted">
        {scheduleSummary(habit.days_of_week)}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-4">
        <Stat label="Current streak" value={current} />
        <Stat label="Longest streak" value={longest} />
      </dl>
    </li>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 font-display text-3xl text-cream tabular-nums">
        {value}
      </dd>
    </div>
  );
}
