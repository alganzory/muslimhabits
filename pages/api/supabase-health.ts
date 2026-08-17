// Confirms the Supabase env keys are wired up. Visit /api/supabase-health.
// Safe to delete once you have real queries running.
import type { NextApiRequest, NextApiResponse } from "next";

import { createSupabaseServerClient } from "@/lib/supabase/server";

type Data = { ok: true; session: "signed-in" | "anonymous" } | { error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>,
) {
  try {
    const supabase = createSupabaseServerClient(req, res);
    const { data, error } = await supabase.auth.getClaims();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json({
      ok: true,
      session: data?.claims ? "signed-in" : "anonymous",
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
