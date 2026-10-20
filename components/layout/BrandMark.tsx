import { useId } from "react";

import { cx } from "@/lib/cx";

/**
 * The app's mark: a cream crescent on a clay tile, with a small sage dot for a
 * day kept. Shared by the authentication screens and the desktop sidebar,
 * always next to the `Wordmark`, so it is decorative for assistive tech.
 */
export function BrandMark({ className }: { className?: string }) {
  const maskId = useId();

  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cx("shrink-0", className)}
    >
      <rect width="40" height="40" rx="11" className="fill-clay" />
      <mask id={maskId}>
        <rect width="40" height="40" fill="white" />
        <circle cx="24.5" cy="16.5" r="9.5" fill="black" />
      </mask>
      <circle cx="19" cy="21" r="11" mask={`url(#${maskId})`} className="fill-cream" />
      <circle cx="28.5" cy="27" r="2.6" className="fill-sage-soft" />
    </svg>
  );
}
