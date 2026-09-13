/** Reseeds the demo dataset. A development affordance; it has no real counterpart. */

import type { NextApiRequest, NextApiResponse } from "next";

import { methodNotAllowed } from "@/lib/mock/respond";
import { resetDb } from "@/lib/mock/store";
import type { AppState } from "@/lib/types";

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<AppState>,
) {
  if (req.method !== "POST") {
    methodNotAllowed(req, res, ["POST"]);
    return;
  }

  res.status(200).json(resetDb());
}
