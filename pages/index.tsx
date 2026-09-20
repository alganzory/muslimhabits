import { withAuth } from "@/lib/auth/guard";

/**
 * §8 lists no `/` route. Today is the main application screen, so the root
 * hands straight over to it — server-side, so there is no flash of an empty
 * page. A visitor without a session never gets that far: `withAuth` sends them
 * to sign in first (§7.1).
 */
export const getServerSideProps = withAuth(async () => ({
  redirect: { destination: "/today", permanent: false },
}));

export default function Index() {
  return null;
}
