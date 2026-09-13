/**
 * Stands in for a direct client insert into `user_habits` (§11: clients write
 * habit rows themselves; only completions go through an RPC).
 *
 * Because clients write these rows directly, the validation here is the
 * database's `check` constraints, not a convenience layer — §7.5. The form runs
 * the same `validateHabitInput` so the two can never drift.
 */

import { randomUUID } from "node:crypto";

import type { NextApiRequest, NextApiResponse } from "next";

import { localDateIn } from "@/lib/habits/schedule";
import { validateHabitInput } from "@/lib/habits/validate";
import { badRequest, methodNotAllowed, readBody } from "@/lib/mock/respond";
import { getDb } from "@/lib/mock/store";
import type { UserHabit } from "@/lib/types";

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<UserHabit>,
) {
  if (req.method !== "POST") {
    methodNotAllowed(req, res, ["POST"]);
    return;
  }

  const body = readBody(req.body);
  const result = validateHabitInput(body);
  if (!result.ok) {
    badRequest(res, "The habit could not be saved.", result.errors);
    return;
  }

  const db = getDb();
  const now = new Date();

  const habit: UserHabit = {
    id: randomUUID(),
    user_id: db.profile.user_id,
    // Provenance only — it never affects rendering (§10.3).
    preset_slug: typeof body.preset_slug === "string" ? body.preset_slug : null,
    title: result.value.title,
    days_of_week: result.value.days_of_week,
    reminder_time: result.value.reminder_time,
    // The `before insert` trigger's job: the local date at creation, written
    // once from the profile timezone and never recomputed (§10.3).
    start_date: localDateIn(db.profile.timezone, now),
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    archived_at: null,
  };

  db.habits.push(habit);
  res.status(201).json(habit);
}
