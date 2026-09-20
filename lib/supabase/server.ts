import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type {
  GetServerSidePropsContext,
  NextApiRequest,
  NextApiResponse,
} from "next";

import type { Database } from "./database.types";
import { supabasePublishableKey, supabaseUrl } from "./env";

type Req = NextApiRequest | GetServerSidePropsContext["req"];
type Res = NextApiResponse | GetServerSidePropsContext["res"];

/**
 * Supabase client for the server — `getServerSideProps` and API routes.
 *
 * Reads the session from the request cookies and writes refreshed tokens back
 * to the response, so a signed-in user stays signed in across renders. Create a
 * fresh client per request: never hoist one to module scope, or one visitor's
 * session leaks into another's.
 *
 * Read the session (`getClaims()` / `getUser()`) early in the handler — once the
 * response has been sent, refreshed cookies can no longer be written.
 */
export function createSupabaseServerClient(req: Req, res: Res) {
  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return parseCookieHeader(req.headers.cookie ?? "");
      },
      setAll(cookiesToSet, headers) {
        const existing = res.getHeader("Set-Cookie");
        const previous = Array.isArray(existing)
          ? existing
          : existing
            ? [String(existing)]
            : [];

        res.setHeader("Set-Cookie", [
          ...previous,
          ...cookiesToSet.map(({ name, value, options }) =>
            serializeCookieHeader(name, value, options),
          ),
        ]);

        // Keeps a response carrying auth cookies out of any shared cache.
        for (const [key, value] of Object.entries(headers)) {
          res.setHeader(key, value);
        }
      },
    },
  });
}
