import Link from "next/link";

import { AuthForm } from "@/components/auth/AuthForm";
import { withoutAuth } from "@/lib/auth/guard";
import { signInWithPassword } from "@/lib/auth/session";
import type { PageWithLayout } from "@/lib/page";

const SignInPage: PageWithLayout = () => (
  <AuthForm
    title="Sign in · MuslimHabits"
    heading="Sign in"
    intro="Your habits and their history are private to your account."
    submitLabel="Sign in"
    passwordAutoComplete="current-password"
    onSubmit={signInWithPassword}
    footer={
      <>
        New here?{" "}
        <Link
          href="/auth/sign-up"
          className="text-clay-soft underline underline-offset-2 transition-colors hover:text-cream"
        >
          Create an account
        </Link>
      </>
    }
  />
);

/** No data provider and no app navigation until there is a session (§7.1). */
SignInPage.getLayout = (page) => page;

export const getServerSideProps = withoutAuth();

export default SignInPage;
