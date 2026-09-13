import type { GetServerSideProps } from "next";

/**
 * §8 lists no `/` route. Today is the main application screen, so the root
 * hands straight over to it — server-side, so there is no flash of an empty
 * page. Once auth exists this is where the signed-out and
 * onboarding-incomplete branches go (§7.1).
 */
export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: "/today", permanent: false },
});

export default function Index() {
  return null;
}
