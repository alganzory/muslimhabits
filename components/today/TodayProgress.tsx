import { ProgressRing } from "@/components/ui/ProgressRing";
import { cx } from "@/lib/cx";

/**
 * The "number completed today / number due today" line §7.3 asks for, drawn
 * as a ring. When the last due habit is marked done the card turns sage, the
 * ring closes on a check and ripples once — an acknowledgement, not a
 * celebration, and nothing keeps moving afterwards.
 *
 * Only rendered when something is due; "nothing scheduled" is Today's empty
 * state, not a 0-of-0 ring.
 */
export function TodayProgress({ done, due }: { done: number; due: number }) {
  const complete = done >= due;
  const left = due - done;

  return (
    <section
      aria-label="Today's progress"
      className={cx(
        "flex items-center gap-5 rounded-card border px-5 py-4 transition-colors duration-500",
        complete ? "border-sage/40 bg-sage/10" : "border-border-soft bg-surface",
      )}
    >
      <div className="relative">
        {complete ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-pill border-2 border-sage animate-ping-once motion-reduce:hidden"
          />
        ) : null}
        <ProgressRing
          value={done / due}
          label={`${done} of ${due} habits done today`}
          size={64}
          stroke={6}
        >
          {complete ? (
            <DrawnCheck />
          ) : (
            <span className="text-sm font-medium text-cream tabular-nums">
              {done}/{due}
            </span>
          )}
        </ProgressRing>
      </div>

      {/* Always mounted, so the change to "All done" is announced. */}
      <div role="status" className="min-w-0">
        {complete ? (
          <>
            <p className="font-display text-xl text-cream">All done for today</p>
            <p className="mt-0.5 text-sm text-sage-soft tabular-nums">
              {due} of {due} done · see you tomorrow
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-xl text-cream tabular-nums">
              {done} of {due} done
            </p>
            <p className="mt-0.5 text-sm text-muted tabular-nums">
              {done === 0 ? `${due} due today` : `${left} left for today`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function DrawnCheck() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-7 w-7"
      fill="none"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M5 12.5 10 17.5 19 7"
        pathLength={1}
        strokeDasharray="1"
        className="stroke-sage-soft animate-draw motion-reduce:animate-none"
      />
    </svg>
  );
}
