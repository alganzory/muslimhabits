import { cx } from "@/lib/cx";

/**
 * A switch, used only for settings that genuinely toggle — the reminder on a
 * habit form, for instance. Never for completing a habit: §7.3 rules that out
 * because a reversible-looking control implies a reversible action.
 */
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-4 text-start"
    >
      <span
        className={cx(
          "mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-pill border p-0.5",
          "transition-colors duration-200",
          checked ? "border-clay bg-clay" : "border-border bg-ink",
        )}
      >
        <span
          className={cx(
            "block h-4.5 w-4.5 rounded-pill bg-cream transition-transform duration-200",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </span>

      <span className="flex flex-col gap-1">
        <span className="text-sm font-medium text-cream">{label}</span>
        {description ? (
          <span className="text-sm text-muted">{description}</span>
        ) : null}
      </span>
    </button>
  );
}
