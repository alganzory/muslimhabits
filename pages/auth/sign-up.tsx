import Link from "next/link";

import { AuthForm } from "@/components/auth/AuthForm";
import { withoutAuth } from "@/lib/auth/guard";
import { signUpWithPassword } from "@/lib/auth/session";
import type { PageWithLayout } from "@/lib/page";

const SignUpPage: PageWithLayout = () => (
  <AuthForm
    title="Create an account · MuslimHabits"
    heading="Create an account"
    intro="Email and a password is all it takes. Nothing is shared with anyone else."
    submitLabel="Create account"
    passwordAutoComplete="new-password"
    passwordHint="At least 6 characters."
    onSubmit={signUpWithPassword}
    footer={
      <>
        Already have an account?{" "}
        <Link
          href="/auth/sign-in"
          className="text-clay-soft underline underline-offset-2 transition-colors hover:text-cream"
        >
          Sign in
        </Link>
      </>
    }
  />
);

SignUpPage.getLayout = (page) => page;

export const getServerSideProps = withoutAuth();

export default SignUpPage;
