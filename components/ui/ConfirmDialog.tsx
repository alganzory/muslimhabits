import { useEffect, useRef } from "react";

import { Button } from "./Button";

/**
 * A confirmation step for actions that change history — archiving, in practice
 * (§7.7: "The user should be shown a confirmation dialog before archiving").
 *
 * Deliberately not used for completing a habit. That action is irreversible but
 * expected, and a dialog in front of the primary daily gesture would be friction
 * in the wrong place.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    confirmRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/80 p-4 sm:items-center"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-card border border-border bg-surface p-6 shadow-2xl shadow-black/40"
      >
        <h2 id="confirm-title" className="text-xl text-cream">
          {title}
        </h2>
        <p id="confirm-body" className="mt-2 text-sm leading-relaxed text-muted">
          {body}
        </p>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button ref={confirmRef} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
