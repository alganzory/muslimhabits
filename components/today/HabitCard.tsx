import { useState } from "react";

import { OccurrenceRail } from "@/components/today/OccurrenceRail";
import { Button } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import { formatClockTime, formatTimeInZone } from "@/lib/habits/format";
import { currentStreak } from "@/lib/habits/schedule";
import type { HabitCompletion, IsoDate, UserHabit } from "@/lib/types";

/**
 * A habit as it appears on Today. §7.3 requires the title, the reminder time
 * when enabled, the current streak, and the completion state.
 *
 * The action is a button, never a checkbox: "A checkbox should not be used
 * because checkboxes visually imply that the state can be reversed." Once
 * complete it stops being a control at all — there is no undo action anywhere
 * in v1, so leaving a disabled button behind would only invite clicking it.
 */
export function HabitCard({
  habit,
  completion,
  completedDates,
  today,
  timezone,
  onComplete,
}: {
  habit: UserHabit;
  completion: HabitCompletion | undefined;
  completedDates: ReadonlySet<IsoDate>;
  today: IsoDate;
  timezone: string;
  onComplete: (habitId: string) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const streak = currentStreak(habit, completedDates, today, timezone);
  const done = completion !== undefined;

  async function markDone() {
    setPending(true);
    setFailure(null);
    try {
      await onComplete(habit.id);
    } catch (cause) {
      setFailure(
        cause instanceof Error ? cause.message : "That did not go through.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <li
      className={cx(
        "rounded-card border bg-surface px-5 py-4 transition-colors duration-500",
        done ? "border-sage/35" : "border-border-soft hover:border-border",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs tracking-[0.08em] text-muted tabular-nums">
            {habit.reminder_time
              ? formatClockTime(habit.reminder_time)
              : "Any time"}
          </p>
          <h2 className="mt-1 truncate font-display text-xl text-cream">
            {habit.title}
          </h2>
        </div>

        {done ? (
          <span className="flex shrink-0 items-center gap-2 pt-0.5 text-sm text-sage-soft">
            <span className="tabular-nums">
              {completion.completed_at
                ? formatTimeInZone(completion.completed_at, timezone)
                : "Done"}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-pill bg-sage text-ink animate-pop motion-reduce:animate-none">
              <CheckMark />
            </span>
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void markDone()}
            disabled={pending}
          >
            {pending ? "Saving…" : "Mark done"}
          </Button>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <OccurrenceRail
          habit={habit}
          completedDates={completedDates}
          today={today}
          timezone={timezone}
        />
        <span
          className={cx(
            "text-xs tabular-nums",
            streak === 0 ? "text-muted" : "text-sage-soft",
          )}
        >
          {streak === 0 ? "No streak yet" : `${streak} in a row`}
        </span>
      </div>

      {failure ? (
        <p role="alert" className="mt-3 text-sm text-clay-soft">
          {failure}
        </p>
      ) : null}
    </li>
  );
}

function CheckMark() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8.5 6.5 12 13 4.5" />
    </svg>
  );
}
