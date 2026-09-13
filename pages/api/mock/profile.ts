/**
 * Stands in for a direct client update of `profiles` (§11: users may read and
 * update their own profile, and nobody else's).
 *
 * Only locale and timezone are writable — `onboarding_completed` belongs to the
 * onboarding flow, which is not built yet.
 *
 * A timezone change affects future eligibility and reminders only. Existing
 * completion dates and habit start dates are never rewritten (§13, §14).
 */

import type { NextApiRequest, NextApiResponse } from "next";

import { badRequest, methodNotAllowed, readBody } from "@/lib/mock/respond";
import { getDb } from "@/lib/mock/store";
import type { Profile } from "@/lib/types";

function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<Profile>,
) {
  if (req.method !== "PATCH") {
    methodNotAllowed(req, res, ["PATCH"]);
    return;
  }

  const body = readBody(req.body);
  const db = getDb();
  const next: Profile = { ...db.profile };

  if (body.locale !== undefined) {
    // check (locale in ('en', 'ar'))
    if (body.locale !== "en" && body.locale !== "ar") {
      badRequest(res, "Locale must be 'en' or 'ar'.");
      return;
    }
    next.locale = body.locale;
  }

  if (body.timezone !== undefined) {
    // Validated against pg_timezone_names in the real schema (§10.1).
    if (typeof body.timezone !== "string" || !isValidTimezone(body.timezone)) {
      badRequest(res, "Timezone must be a valid IANA identifier.");
      return;
    }
    next.timezone = body.timezone;
  }

  next.updated_at = new Date().toISOString();
  db.profile = next;

  res.status(200).json(next);
}
