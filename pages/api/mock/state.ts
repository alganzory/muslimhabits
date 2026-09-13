/**
 * Stands in for the three reads a screen needs: the profile row, the user's
 * habits, and their completions. Returned together because the mock history is
 * only ~90 rows; against Supabase this becomes three selects behind RLS, which
 * is why the client never assumes the three arrive atomically.
 */

import type { NextApiRequest, NextApiResponse } from "next";

import { methodNotAllowed } from "@/lib/mock/respond";
import { getDb } from "@/lib/mock/store";
import type { AppState } from "@/lib/types";

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<AppState>,
) {
  if (req.method !== "GET") {
    methodNotAllowed(req, res, ["GET"]);
    return;
  }

  // Never cached: two tabs must be able to see each other's completions on
  // focus refetch (§7.3).
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json(getDb());
}
