/**
 * Typed client for the mock API.
 *
 * This is the seam. Every network call the app makes goes through one of the
 * functions below, so replacing the mock with Supabase is a change to these
 * bodies and nothing else:
 *
 *   fetchState      → three selects (profiles, user_habits, habit_completions)
 *   patchProfile    → supabase.from("profiles").update(...)
 *   createHabit     → supabase.from("user_habits").insert(...)
 *   updateHabit     → supabase.from("user_habits").update(...)
 *   completeHabit   → supabase.rpc("complete_habit", { habit_id })
 *
 * Note the asymmetry, which is deliberate and comes from §11: habits are
 * written directly by the client, completions only ever through the RPC.
 */

import type { HabitInput } from "@/lib/habits/validate";
import type {
  AppState,
  HabitCompletion,
  Locale,
  Profile,
  UserHabit,
} from "@/lib/types";

export class ApiRequestError extends Error {
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.fields = fields;
  }
}

type ErrorBody = {
  error?: { code?: string; message?: string; fields?: Record<string, string> };
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });

  if (!response.ok) {
    let body: ErrorBody = {};
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      // A non-JSON failure — fall through to the generic message below.
    }
    throw new ApiRequestError(
      body.error?.code ?? "unknown",
      body.error?.message ?? `Request failed (${response.status}).`,
      body.error?.fields,
    );
  }

  return (await response.json()) as T;
}

export function fetchState(): Promise<AppState> {
  return request<AppState>("/api/mock/state");
}

export function patchProfile(patch: {
  locale?: Locale;
  timezone?: string;
}): Promise<Profile> {
  return request<Profile>("/api/mock/profile", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function createHabit(
  input: HabitInput & { preset_slug?: string | null },
): Promise<UserHabit> {
  return request<UserHabit>("/api/mock/habits", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateHabit(
  id: string,
  patch: Partial<HabitInput> & { archived?: boolean },
): Promise<UserHabit> {
  return request<UserHabit>(`/api/mock/habits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

/** The only write path for completions (§7.4). Idempotent by design. */
export function completeHabit(habitId: string): Promise<HabitCompletion> {
  return request<HabitCompletion>("/api/mock/rpc/complete-habit", {
    method: "POST",
    body: JSON.stringify({ habit_id: habitId }),
  });
}

export function resetDemoData(): Promise<AppState> {
  return request<AppState>("/api/mock/reset", { method: "POST" });
}
