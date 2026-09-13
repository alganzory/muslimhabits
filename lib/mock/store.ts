/**
 * In-memory stand-in for the database.
 *
 * The store lives in the Next.js server process, so it survives page reloads
 * and client navigation but resets when the dev server restarts. It is pinned
 * to `globalThis` so Turbopack's hot reload does not silently wipe the demo
 * mid-session — the same trick a shared Prisma client uses.
 *
 * Everything here is replaced by Supabase later; the API routes above it are
 * the seam that keeps that swap local.
 */

import { seedState } from "./seed";
import type { AppState } from "@/lib/types";

const globalRef = globalThis as typeof globalThis & {
  __muslimhabitsMockDb?: AppState;
};

export function getDb(): AppState {
  if (!globalRef.__muslimhabitsMockDb) {
    globalRef.__muslimhabitsMockDb = seedState();
  }
  return globalRef.__muslimhabitsMockDb;
}

export function resetDb(): AppState {
  globalRef.__muslimhabitsMockDb = seedState();
  return globalRef.__muslimhabitsMockDb;
}
