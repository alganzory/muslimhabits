import { useState } from "react";

import { cx } from "@/lib/cx";
import {
  EVERY_DAY,
  WEEKDAYS_EN,
  WEEKEND_EN,
  WEEK_ORDER_EN,
  weekdayName,
} from "@/lib/habits/format";
import type { Weekday } from "@/lib/types";

/**
 * §6.3. Four interface options — Every day, Weekdays, Weekend, Custom days —
 * all producing the same structure: an array of weekdays. There is no schedule
 * type stored anywhere, and the UI never exposes raw cron syntax.
 *
 * Weekdays and Weekend are locale-dependent. In `en` the week starts on Sunday,
 * Weekdays is Monday to Friday, and Weekend is Saturday and Sunday. Arabic
 * flips all three, which is why these arrays live in one place.
 */

type Mode = "every-day" | "weekdays" | "weekend" | "custom";

const SHORTCUTS: { mode: Exclude<Mode, "custom">; label: string; days: Weekday[] }[] =
  [
    { mode: "every-day", label: "Every day", days: EVERY_DAY },
    { mode: "weekdays", label: "Weekdays", days: WEEKDAYS_EN },
    { mode: "weekend", label: "Weekend", days: WEEKEND_EN },
  ];

function sameDays(a: readonly Weekday[], b: readonly Weekday[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((day, index) => day === sortedB[index]);
}

function inferMode(days: readonly Weekday[]): Mode {
  const match = SHORTCUTS.find((shortcut) => sameDays(days, shortcut.days));
  return match ? match.mode : "custom";
}

export function SchedulePicker({
  days,
  onChange,
  error,
}: {
  days: Weekday[];
  onChange: (next: Weekday[]) => void;
  error?: string;
}) {
  // Held locally so choosing Custom keeps the day buttons open even when the
  // resulting selection happens to match a shortcut.
  const [mode, setMode] = useState<Mode>(() => inferMode(days));

  function selectMode(next: Mode) {
    setMode(next);
    const shortcut = SHORTCUTS.find((candidate) => candidate.mode === next);
    if (shortcut) onChange([...shortcut.days]);
  }

  function toggleDay(day: Weekday) {
    onChange(
      days.includes(day)
        ? days.filter((existing) => existing !== day)
        : [...days, day].sort((a, b) => a - b),
    );
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-muted">
        Repeats
      </legend>

      <div className="flex flex-wrap gap-2">
        {[...SHORTCUTS, { mode: "custom" as const, label: "Custom days" }].map(
          (option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={mode === option.mode}
              onClick={() => selectMode(option.mode)}
              className={cx(
                "h-9 rounded-pill border px-4 text-sm transition-colors",
                mode === option.mode
                  ? "border-clay bg-clay text-cream"
                  : "border-border bg-ink text-muted hover:border-muted hover:text-cream",
              )}
            >
              {option.label}
            </button>
          ),
        )}
      </div>

      {mode === "custom" ? (
        <div className="mt-1 grid grid-cols-7 gap-1.5">
          {WEEK_ORDER_EN.map((day) => {
            const selected = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                aria-label={weekdayName(day)}
                onClick={() => toggleDay(day)}
                className={cx(
                  "h-11 rounded-control border text-xs transition-colors",
                  selected
                    ? "border-clay bg-clay/15 text-cream"
                    : "border-border bg-ink text-muted hover:border-muted hover:text-cream",
                )}
              >
                {weekdayName(day, "en", "short")}
              </button>
            );
          })}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-clay-soft">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
