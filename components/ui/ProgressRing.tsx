import type { ReactNode } from "react";

import { useDrawn } from "@/hooks/useDrawn";
import { cx } from "@/lib/cx";

/**
 * A circular progress indicator: today's "x of y done", the 30-day rate on
 * Stats. Sage, like `ProgressBar` — one colour means "completed" everywhere.
 *
 * `value` is 0–1, or null when nothing has elapsed: the track stays empty and
 * whatever the caller puts in the middle should read `—`, never `0%` (§7.10).
 * The arc fills once on mount and then follows the value, so marking a habit
 * done moves the ring rather than redrawing it.
 */
export function ProgressRing({
  value,
  label,
  size = 64,
  stroke = 6,
  className,
  children,
}: {
  value: number | null;
  label: string;
  size?: number;
  stroke?: number;
  className?: string;
  children?: ReactNode;
}) {
  const drawn = useDrawn();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = value === null ? 0 : Math.min(1, Math.max(0, value));
  const offset = circumference * (1 - (drawn ? clamped : 0));

  return (
    <div
      className={cx("relative shrink-0", className)}
      style={{ inlineSize: size, blockSize: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value === null ? undefined : Math.round(clamped * 100)}
    >
      {/* Starts at twelve o'clock and runs with the reading direction:
          clockwise in LTR, mirrored in RTL. Tailwind applies scale before
          rotate, hence +90 with the mirror rather than -90. */}
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90 rtl:rotate-90 rtl:-scale-x-100"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-border-soft"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cx(
            "stroke-sage transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none",
            clamped === 0 && "opacity-0",
          )}
        />
      </svg>

      {children ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}
