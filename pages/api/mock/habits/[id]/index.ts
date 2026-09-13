/**
 * Stands in for a direct client update of `user_habits`.
 *
 * Archiving and restoring are the same code path as any other edit, because in
 * the real schema they are: archiving sets `archived_at`, restoring clears it
 * (§7.7). There is no delete — "Permanent deletion is not included in v1."
 *
 * Editing never touches completion rows. §7.6: "Existing completion records are
 * not changed." Removing today from a schedule hides the habit from Today; a
 * completion already recorded for today stays in history either way.
 */

import type { NextApiRequest, NextApiResponse } from "next";

import { validateHabitInput } from "@/lib/habits/validate";
import {
  badRequest,
  methodNotAllowed,
  notFound,
  readBody,
} from "@/lib/mock/respond";
import { getDb } from "@/lib/mock/store";
import type { ApiError, UserHabit } from "@/lib/types";

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<UserHabit | ApiError>,
) {
  if (req.method !== "PATCH") {
    methodNotAllowed(req, res, ["PATCH"]);
    return;
  }

  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  const db = getDb();
  const index = db.habits.findIndex((habit) => habit.id === id);

  if (index === -1) {
    notFound(res, "Habit not found.");
    return;
  }

  const current = db.habits[index];
  const body = readBody(req.body);
  const next: UserHabit = { ...current };

  const editsFields =
    body.title !== undefined ||
    body.days_of_week !== undefined ||
    body.reminder_time !== undefined;

  if (editsFields) {
    const result = validateHabitInput({
      title: body.title ?? current.title,
      days_of_week: body.days_of_week ?? current.days_of_week,
      reminder_time:
        body.reminder_time === undefined
          ? current.reminder_time
          : body.reminder_time,
    });
    if (!result.ok) {
      badRequest(res, "The habit could not be saved.", result.errors);
      return;
    }

    next.title = result.value.title;
    next.days_of_week = result.value.days_of_week;
    next.reminder_time = result.value.reminder_time;
  }

  if (body.archived !== undefined) {
    if (typeof body.archived !== "boolean") {
      badRequest(res, "`archived` must be true or false.");
      return;
    }
    // Archived spans are not recorded — only the current state (§7.7).
    next.archived_at = body.archived
      ? (current.archived_at ?? new Date().toISOString())
      : null;
  }

  next.updated_at = new Date().toISOString();
  db.habits[index] = next;

  res.status(200).json(next);
}
