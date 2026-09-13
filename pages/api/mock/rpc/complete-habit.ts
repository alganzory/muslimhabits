/**
 * `complete_habit(habit_id)` — SPECS.md §7.4.
 *
 * The frontend must never insert completion rows directly (§11: users may read
 * their own completions but may not insert, update or delete them). This route
 * is the only write path, and it exists to run the nine steps below in order.
 *
 * Steps 4 and 5 are the reason the function exists at all: the profile timezone
 * is the only authority on what "today" means, and the browser clock never is.
 *
 * Idempotence comes from the unique constraint on (habit_id, occurrence_date),
 * not from a prior read. Double-clicks, retries and slow networks must not
 * create duplicate records — a second call returns the existing row.
 */

import { randomUUID } from "node:crypto";

import type { NextApiRequest, NextApiResponse } from "next";

import { localDateIn, weekdayOf } from "@/lib/habits/schedule";
import { methodNotAllowed, readBody } from "@/lib/mock/respond";
import { getDb } from "@/lib/mock/store";
import type { ApiError, CompleteHabitErrorCode, HabitCompletion } from "@/lib/types";

function fail(
  res: NextApiResponse<HabitCompletion | ApiError>,
  status: number,
  code: CompleteHabitErrorCode,
  message: string,
): void {
  res.status(status).json({ error: { code, message } });
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<HabitCompletion | ApiError>,
) {
  if (req.method !== "POST") {
    methodNotAllowed(req, res, ["POST"]);
    return;
  }

  const body = readBody(req.body);
  const habitId = typeof body.habit_id === "string" ? body.habit_id : null;
  const db = getDb();

  // 1. Read the authenticated user ID.
  //    No auth in this pass — the mock profile is the only user. Against
  //    Supabase this is `auth.uid()` inside a `security definer` function.
  const userId = db.profile.user_id;

  // 2. Verify that the habit belongs to that user.
  const habit = db.habits.find((candidate) => candidate.id === habitId);
  if (!habit) {
    fail(res, 404, "not_found", "Habit not found.");
    return;
  }
  if (habit.user_id !== userId) {
    fail(res, 403, "not_owner", "This habit belongs to someone else.");
    return;
  }

  // 3. Verify that the habit is not archived.
  if (habit.archived_at !== null) {
    fail(res, 409, "archived", "This habit is archived.");
    return;
  }

  // 4. Load the user's timezone from the profile.
  const timezone = db.profile.timezone;

  // 5. Calculate the user's current local date and weekday.
  const now = new Date();
  const occurrenceDate = localDateIn(timezone, now);
  const weekday = weekdayOf(occurrenceDate);

  // 6. Verify that the habit is scheduled today.
  if (!habit.days_of_week.includes(weekday)) {
    fail(res, 409, "not_scheduled_today", "This habit is not scheduled today.");
    return;
  }

  // 7. Verify that today is on or after the habit's start date.
  if (occurrenceDate < habit.start_date) {
    fail(res, 409, "before_start_date", "This date precedes the habit's start date.");
    return;
  }

  // 8. Insert the completion if one does not already exist.
  //    `on conflict (habit_id, occurrence_date) do nothing`, which is safe under
  //    genuinely concurrent requests where a read-then-write would not be.
  const existing = db.completions.find(
    (completion) =>
      completion.habit_id === habit.id &&
      completion.occurrence_date === occurrenceDate,
  );

  if (existing) {
    // §7.4: the UI should treat "completion already exists" as a successful
    // completed state, so this is a 200 rather than an error.
    res.status(200).json(existing);
    return;
  }

  const completion: HabitCompletion = {
    id: randomUUID(),
    user_id: userId,
    habit_id: habit.id,
    occurrence_date: occurrenceDate,
    completed_at: now.toISOString(),
    timezone_at_completion: timezone,
  };
  db.completions.push(completion);

  // 9. Return the resulting completion.
  res.status(201).json(completion);
}
