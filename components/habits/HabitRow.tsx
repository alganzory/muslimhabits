import { LinkButton } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cx } from "@/lib/cx";
import { reminderSummary, scheduleSummary } from "@/lib/habits/format";
import { thirtyDayRate } from "@/lib/habits/schedule";
import type { IsoDate, UserHabit } from "@/lib/types";

/**
 * An active habit on the Habits screen. §7.8 requires the title, a schedule
 * summary, a reminder summary, the thirty-day completion rate, and Edit and
 * Archive actions.
 *
 * `layout="grid"` is the narrow card for the Habits grid view: the actions move
 * beneath the progress bar instead of squeezing the title beside them.
 */
export function HabitRow({
  habit,
  completedDates,
  today,
  timezone,
  onArchive,
  layout = "list",
}: {
  habit: UserHabit;
  completedDates: ReadonlySet<IsoDate>;
  today: IsoDate;
  timezone: string;
  onArchive: (habit: UserHabit) => void;
  layout?: "list" | "grid";
}) {
  const rate = thirtyDayRate(habit, completedDates, today, timezone);
  const grid = layout === "grid";

  const actions = (
    <div
      className={cx(
        "flex shrink-0 items-center gap-1",
        // Pull the first ghost button's padding back so its label lines up
        // with the card text above it.
        grid && "mt-3 -ms-3",
      )}
    >
      <LinkButton href={`/habits/${habit.id}/edit`} size="sm" variant="ghost">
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
  );

  return (
    <li
      className={cx(
        "rounded-card border border-border-soft bg-surface px-5 py-4",
        grid && "flex flex-col",
      )}
    >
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

        {grid ? null : actions}
      </div>

      {/* In a grid, mt-auto keeps the bars level across cards whose summaries
          wrap to different heights. */}
      <div className={cx("flex items-center gap-3", grid ? "mt-auto pt-4" : "mt-4")}>
        <ProgressBar
          rate={rate}
          label={`Thirty-day completion rate for ${habit.title}`}
        />
        <span className="shrink-0 text-xs text-muted">last 30 days</span>
      </div>

      {grid ? actions : null}
    </li>
  );
}
