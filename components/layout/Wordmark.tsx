import { cx } from "@/lib/cx";

/** The product name, shared by the app shell and the authentication screens. */
export function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span
      className={cx(
        "font-display tracking-[-0.02em] text-cream",
        size === "lg" ? "text-3xl" : "text-lg",
      )}
    >
      Muslim<span className="text-clay">Habits</span>
    </span>
  );
}
