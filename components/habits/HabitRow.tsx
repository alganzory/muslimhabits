import { LinkButton } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { reminderSummary, scheduleSummary } from "@/lib/habits/format";
import { thirtyDayRate } from "@/lib/habits/schedule";
import type { IsoDate, UserHabit } from "@/lib/types";

/**
 * An active habit on the Habits screen. §7.8 requires the title, a schedule
 * summary, a reminder summary, the thirty-day completion rate, and Edit and
 * Archive actions.
 */
export function HabitRow({
  habit,
  completedDates,
  today,
  timezone,
  onArchive,
}: {
  habit: UserHabit;
  completedDates: ReadonlySet<IsoDate>;
  today: IsoDate;
  timezone: string;
  onArchive: (habit: UserHabit) => void;
}) {
  const rate = thirtyDayRate(habit, completedDates, today, timezone);

  return (
    <li className="rounded-card border border-border-soft bg-surface px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg text-cream">
            {habit.title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {scheduleSummary(habit.days_of_week)} ·{" "}
            {reminderSummary(habit.reminder_time)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <LinkButton
            href={`/habits/${habit.id}/edit`}
            size="sm"
            variant="ghost"
          >
            Edit
          </LinkButton>
          <button
            type="button"
            onClick={() => onArchive(habit)}
            className="h-8 rounded-control px-3 text-[0.8125rem] font-medium text-muted transition-colors hover:bg-surface-hover hover:text-cream"
          >
            Archive
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <ProgressBar
          rate={rate}
          label={`Thirty-day completion rate for ${habit.title}`}
        />
        <span className="text-xs text-muted">last 30 days</span>
      </div>
    </li>
  );
}
