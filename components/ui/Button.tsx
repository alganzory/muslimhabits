import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, Ref } from "react";

import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "ghost" | "outline";
type Size = "sm" | "md";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap " +
  "rounded-control font-medium transition-colors duration-150 " +
  "disabled:cursor-not-allowed";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-clay text-cream hover:bg-clay-deep active:bg-clay-deep disabled:bg-surface disabled:text-muted",
  secondary:
    "bg-surface text-cream border border-border hover:bg-surface-hover disabled:text-muted",
  ghost: "text-muted hover:text-cream hover:bg-surface disabled:text-border",
  // Used for the repeated action on Today. A wall of solid clay would drown out
  // the completed state, which is the thing worth noticing on that screen.
  outline:
    "border border-clay/45 text-clay-soft hover:border-clay hover:bg-clay hover:text-cream disabled:border-border disabled:text-muted",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[0.8125rem]",
  md: "h-11 px-5 text-sm",
};

export function buttonClass(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
): string {
  return cx(BASE, VARIANTS[variant], SIZES[size], className);
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** React 19 passes `ref` straight through as a prop — no forwardRef needed. */
  ref?: Ref<HTMLButtonElement>;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      {...props}
    />
  );
}

/**
 * A navigation control that looks like a button. Kept separate from `Button` so
 * a link never ends up nested inside a `<button>` — the two have different
 * keyboard and screen-reader semantics.
 */
export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
