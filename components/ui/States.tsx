import type { ReactNode } from "react";

/** Shared placeholders so every screen fails and waits the same way. */

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="py-16 text-center text-sm text-muted" role="status">
      {label}
    </p>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-card border border-border bg-surface px-5 py-6 text-sm"
    >
      <p className="text-cream">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 text-clay-soft underline underline-offset-2 transition-colors hover:text-cream"
      >
        Try again
      </button>
    </div>
  );
}

/** An empty screen is an invitation to act, so the action comes with it. */
export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-border px-5 py-12 text-center">
      <p className="text-cream">{message}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
