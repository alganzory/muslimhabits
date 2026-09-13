import { useEffect, useRef } from "react";

/** One tab switch can fire both `focus` and `visibilitychange`; collapse them. */
const COALESCE_MS = 200;

/**
 * Re-runs `refetch` whenever the window regains focus or the tab becomes
 * visible again.
 *
 * SPECS.md §7.3: "Today refetches when the window regains focus. That is the
 * whole cross-session synchronization mechanism — no realtime subscription, no
 * polling. Switching to another tab and back is enough to see a completion made
 * elsewhere."
 *
 * `visibilitychange` is listened to alongside `focus` because switching tabs
 * within one window does not always fire `focus`.
 */
export function useWindowFocusRefetch(refetch: () => void): void {
  const lastRun = useRef(0);

  useEffect(() => {
    const run = () => {
      const now = Date.now();
      if (now - lastRun.current < COALESCE_MS) return;
      lastRun.current = now;
      refetch();
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };

    window.addEventListener("focus", run);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("focus", run);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refetch]);
}
