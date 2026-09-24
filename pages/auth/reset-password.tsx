import type { GetServerSideProps } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState, type FormEvent } from "react";

import { AUTH_LINK_CLASS, AuthScreen } from "@/components/auth/AuthScreen";
import { Button, LinkButton } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { HOME_PATH } from "@/lib/auth/guard";
import { updatePassword } from "@/lib/auth/session";
import type { PageWithLayout } from "@/lib/page";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const RESET_PATH = "/auth/reset-password";
const FORGOT_PATH = "/auth/forgot-password";

/** `email` is set only when there is a session to change the password of. */
type Props = { email: string | null };

/**
 * §7.1 password reset, step two: the emailed link lands here with `?code=`.
 *
 * The code is exchanged on the server, where the PKCE verifier cookie set by
 * `requestPasswordReset` is readable, and the page then redirects to itself
 * without the code so a refresh does not replay a spent one. What is left is
 * a signed-in recovery session, which is what `updateUser` needs.
 *
 * Every failure — expired or reused link, a link opened in another browser, no
 * session at all — renders the same "request a new link" state rather than an
 * error page.
 */
export const getServerSideProps: GetServerSideProps<Props> = async ({
  req,
  res,
  query,
}) => {
  const supabase = createSupabaseServerClient(req, res);

  // Supabase puts expired or already-used links' errors in the query string.
  if (query.error || query.error_description) {
    return { props: { email: null } };
  }

  if (typeof query.code === "string") {
    try {
      const { error } = await supabase.auth.exchangeCodeForSession(query.code);
      if (!error) {
        return { redirect: { destination: RESET_PATH, permanent: false } };
      }
    } catch {
      // A missing verifier or a network failure — both mean "ask again".
    }
    return { props: { email: null } };
  }

  return { props: { email: await signedInEmail(supabase) } };
};

/** Same verified-claims read as the auth guard; see `signedInUserId`. */
async function signedInEmail(
  supabase: ReturnType<typeof createSupabaseServerClient>,
): Promise<string | null> {
  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;
    return data.claims.email ?? "";
  } catch {
    return null;
  }
}

const ResetPasswordPage: PageWithLayout<Props> = ({ email }) =>
  email !== null ? <NewPasswordForm email={email} /> : <InvalidLink />;

function NewPasswordForm({ email }: { email: string }) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const result = await updatePassword(password);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      await router.replace(HOME_PATH);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScreen
      title="Choose a new password · MuslimHabits"
      heading="Choose a new password"
      intro="You'll stay signed in on this device once it's saved."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        {/* Lets a password manager file the new password under this account. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />

        <Field label="New password" hint="At least 6 characters.">
          {(fieldProps) => (
            <TextInput
              {...fieldProps}
              type="password"
              value={password}
              autoComplete="new-password"
              required
              onChange={(event) => setPassword(event.target.value)}
              autoFocus
            />
          )}
        </Field>

        {error ? (
          <p role="alert" className="text-sm text-clay-soft">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={busy}>
          {busy ? "Just a moment…" : "Save password"}
        </Button>
      </form>
    </AuthScreen>
  );
}

function InvalidLink() {
  return (
    <AuthScreen
      title="Link expired · MuslimHabits"
      heading="This link has expired"
      intro="Reset links work once, for a limited time, and only in the browser where you asked for them. Request a new one to continue."
      footer={
        <p>
          Remembered it?{" "}
          <Link href="/auth/sign-in" className={AUTH_LINK_CLASS}>
            Sign in
          </Link>
        </p>
      }
    >
      <LinkButton href={FORGOT_PATH}>Send a new link</LinkButton>
    </AuthScreen>
  );
}

ResetPasswordPage.getLayout = (page) => page;

export default ResetPasswordPage;
