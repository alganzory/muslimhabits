/** Small helpers shared by the mock API routes. */

import type { NextApiRequest, NextApiResponse } from "next";

export function methodNotAllowed(
  req: NextApiRequest,
  res: NextApiResponse,
  allowed: string[],
): void {
  res.setHeader("Allow", allowed);
  res.status(405).json({
    error: {
      code: "method_not_allowed",
      message: `${req.method ?? "Request"} is not supported here.`,
    },
  });
}

export function badRequest(
  res: NextApiResponse,
  message: string,
  fields?: Record<string, string>,
): void {
  res.status(400).json({ error: { code: "invalid", message, fields } });
}

export function notFound(res: NextApiResponse, message: string): void {
  res.status(404).json({ error: { code: "not_found", message } });
}

/** Request bodies arrive parsed by Next, but a raw string is still possible. */
export function readBody(body: unknown): Record<string, unknown> {
  if (typeof body === "string") {
    try {
      const parsed: unknown = JSON.parse(body);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}
