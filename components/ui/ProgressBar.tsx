import { formatRate } from "@/lib/habits/format";

/**
 * §7.10: "A compact progress bar may be used for completion rate, but a numeric
 * percentage must also be displayed." A null rate means nothing has elapsed yet
 * — that renders `—`, never `0%`, and the track stays empty.
 */
export function ProgressBar({
  rate,
  label,
}: {
  rate: number | null;
  label: string;
}) {
  const percent = rate === null ? 0 : Math.round(rate * 100);

  return (
    <div className="flex items-center gap-3">
      <div
        className="h-1 w-16 shrink-0 overflow-hidden rounded-pill bg-border-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rate === null ? undefined : percent}
        aria-label={label}
      >
        {/* Sage, matching the occurrence rail — one colour means "completed"
            everywhere, and clay stays reserved for things you can act on. */}
        <div
          className="h-full rounded-pill bg-sage transition-[width] duration-300"
          style={{ inlineSize: `${percent}%` }}
        />
      </div>
      <span className="text-sm text-cream tabular-nums">{formatRate(rate)}</span>
    </div>
  );
}
