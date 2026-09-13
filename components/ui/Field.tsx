import type { InputHTMLAttributes, ReactNode } from "react";
import { useId } from "react";

import { cx } from "@/lib/cx";

export const CONTROL_CLASS =
  "w-full rounded-control border border-border bg-ink px-3 py-2.5 text-sm text-cream " +
  "placeholder:text-muted transition-colors hover:border-muted focus:border-clay-soft " +
  "focus:outline-none";

/**
 * A labelled form row. Errors are wired to the control with `aria-describedby`
 * and announced politely, so a validation failure is not a purely visual event.
 */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-xs font-medium uppercase tracking-[0.08em] text-muted"
      >
        {label}
      </label>

      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-clay-soft">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(CONTROL_CLASS, className)} {...props} />;
}
