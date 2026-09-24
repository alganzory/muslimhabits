import Link from "next/link";

import { AuthForm } from "@/components/auth/AuthForm";
import { AUTH_LINK_CLASS } from "@/components/auth/AuthScreen";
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
        <p>
          <Link href="/auth/forgot-password" className={AUTH_LINK_CLASS}>
            Forgot password?
          </Link>
        </p>
        <p>
          New here?{" "}
          <Link href="/auth/sign-up" className={AUTH_LINK_CLASS}>
            Create an account
          </Link>
        </p>
      </>
    }
  />
);

/** No data provider and no app navigation until there is a session (§7.1). */
SignInPage.getLayout = (page) => page;

export const getServerSideProps = withoutAuth();

export default SignInPage;
