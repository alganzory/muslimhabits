import type { ReactNode } from "react";

/** One setting: a name, an explanation where it earns its place, and a control. */
export function SettingsRow({
  label,
  description,
  control,
}: {
  label: string;
  description?: ReactNode;
  control: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border-soft py-6 first:pt-0 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="max-w-sm">
        <h2 className="text-sm font-medium text-cream">{label}</h2>
        {description ? (
          <div className="mt-1 text-sm leading-relaxed text-muted">
            {description}
          </div>
        ) : null}
      </div>
      <div className="shrink-0 sm:min-w-56 sm:text-end">{control}</div>
    </div>
  );
}
