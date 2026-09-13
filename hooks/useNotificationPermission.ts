import { useSyncExternalStore } from "react";

import {
  getPermissionState,
  getServerPermissionState,
  subscribeToPermission,
  type PermissionState,
} from "@/lib/notifications";

/**
 * The browser's current notification permission, kept in sync with the browser
 * rather than copied into component state on mount. `getServerPermissionState`
 * gives server rendering a stable answer so hydration does not mismatch.
 */
export function useNotificationPermission(): PermissionState {
  return useSyncExternalStore(
    subscribeToPermission,
    getPermissionState,
    getServerPermissionState,
  );
}
