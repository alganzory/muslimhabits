import type {
  GetServerSideProps,
  GetServerSidePropsContext,
  GetServerSidePropsResult,
} from "next";

import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * §7.1: "Unauthenticated users may only access authentication pages."
 *
 * Enforced per page in `getServerSideProps` rather than in middleware, so the
 * redirect happens before any HTML is sent and nothing flashes. Each guarded
 * page is one line: `export const getServerSideProps = withAuth();`
 *
 * The client is built fresh inside the handler and the session is read as the
 * first thing it does — refreshed auth cookies cannot be written once the
 * response has started.
 */

export const SIGN_IN_PATH = "/auth/sign-in";
export const HOME_PATH = "/today";

export type Session = { userId: string };

type AuthedGssp<P extends Record<string, unknown>> = (
  context: GetServerSidePropsContext,
  session: Session,
) => Promise<GetServerSidePropsResult<P>>;

export function withAuth(): GetServerSideProps<Record<string, never>>;
export function withAuth<P extends Record<string, unknown>>(
  gssp: AuthedGssp<P>,
): GetServerSideProps<P>;
export function withAuth<P extends Record<string, unknown>>(
  gssp?: AuthedGssp<P>,
) {
  return async (context: GetServerSidePropsContext) => {
    const supabase = createSupabaseServerClient(context.req, context.res);
    const userId = await signedInUserId(supabase);

    if (!userId) {
      const next = encodeURIComponent(context.resolvedUrl);
      return {
        redirect: { destination: `${SIGN_IN_PATH}?next=${next}`, permanent: false },
      };
    }

    return gssp ? gssp(context, { userId }) : { props: {} };
  };
}

/** The inverse, for the auth screens: someone already signed in goes to Today. */
export function withoutAuth(): GetServerSideProps<Record<string, never>> {
  return async ({ req, res }) => {
    const supabase = createSupabaseServerClient(req, res);

    return (await signedInUserId(supabase))
      ? { redirect: { destination: HOME_PATH, permanent: false } }
      : { props: {} };
  };
}

/**
 * `getClaims` rather than `getUser`: it verifies the JWT signature locally
 * against a cached key set, where `getUser` is unconditionally a round trip to
 * the auth server. With a per-page guard that runs on every client-side
 * navigation, that round trip would land on every tap of the bottom nav.
 *
 * This is not `getSession` — the signature is checked. Its one gap is a token
 * revoked but not yet expired, which at worst renders a shell whose queries
 * then fail: routing is this function's job, and RLS is the real boundary.
 */
async function signedInUserId(
  supabase: ReturnType<typeof createSupabaseServerClient>,
): Promise<string | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;
  return data?.claims?.sub ?? null;
}

/**
 * Where to land after signing in. Anything that is not a same-site path is
 * discarded — an absolute or protocol-relative `next` would make the sign-in
 * screen an open redirect.
 */
export function safeNext(next: string | string[] | undefined): string {
  return typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//")
    ? next
    : HOME_PATH;
}
