import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Supabase client for the browser — components, hooks, event handlers.
 *
 * The session lives in cookies, so it is visible to `createSupabaseServerClient`
 * on the next request. Calling this repeatedly is cheap; `createBrowserClient`
 * returns the same underlying client per set of credentials.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(supabaseUrl(), supabasePublishableKey());
}
