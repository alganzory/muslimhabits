/**
 * Browser notification permission — SPECS.md §7.9.
 *
 * v1 has no server-side push: no service worker, no VAPID keys, no stored
 * subscription, no scheduled worker. A reminder fires only while the
 * application is open in a browser tab, and the interface must be honest about
 * that — "Copy that implies otherwise is a bug."
 *
 * Permission is genuinely external state, so it is exposed as a subscribable
 * store rather than mirrored into component state. That keeps server rendering
 * and the client in agreement and means a grant made in one place updates
 * everywhere it is displayed.
 *
 * This module only reads and requests permission. The `setTimeout` scheduler
 * described in §12 is not built yet.
 *
 * When it is: build it inside the `AppDataProvider` subtree. §7.9 requires that
 * "timers are cleared on sign out", and that subtree is unmounted both by
 * signing out — which does a full document navigation — and by the auth pages,
 * which opt out of the provider entirely. An effect cleanup there satisfies the
 * rule for free; a module-level timer set would not.
 */

export type PermissionState =
  | "unsupported"
  | "not-requested"
  | "granted"
  | "denied";

/** The single sentence every reminder control has to carry. */
export const REMINDER_LIMITATION =
  "Reminders only fire while MuslimHabits is open in a browser tab.";

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function getPermissionState(): PermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  switch (Notification.permission) {
    case "granted":
      return "granted";
    case "denied":
      return "denied";
    default:
      return "not-requested";
  }
}

/** Nothing is known before hydration, so the server always renders the neutral state. */
export function getServerPermissionState(): PermissionState {
  return "unsupported";
}

export function subscribeToPermission(onChange: () => void): () => void {
  listeners.add(onChange);

  // Permissions can also change from browser settings while the page is open.
  let status: PermissionStatus | null = null;
  void navigator.permissions
    ?.query({ name: "notifications" as PermissionName })
    .then((result) => {
      status = result;
      result.addEventListener("change", emit);
    })
    .catch(() => {
      // Not queryable in this browser — the explicit request path still emits.
    });

  return () => {
    listeners.delete(onChange);
    status?.removeEventListener("change", emit);
  };
}

/**
 * Asks the browser once. §7.9: if permission is denied the application must not
 * repeatedly trigger the prompt, so a denied state short-circuits here — it can
 * only be changed from browser settings.
 */
export async function requestPermission(): Promise<PermissionState> {
  if (getPermissionState() !== "not-requested") return getPermissionState();
  await Notification.requestPermission();
  emit();
  return getPermissionState();
}
