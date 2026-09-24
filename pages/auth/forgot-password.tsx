import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AUTH_LINK_CLASS, AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { withoutAuth } from "@/lib/auth/guard";
import { requestPasswordReset } from "@/lib/auth/session";
import type { PageWithLayout } from "@/lib/page";

/**
 * §7.1 password reset, step one: ask for the address and let Supabase email
 * the link. The confirmation reads the same whether or not the address has an
 * account.
 */
const ForgotPasswordPage: PageWithLayout = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const address = email.trim();
    if (!address) {
      setError("Enter the email address you signed up with.");
      return;
    }

    setBusy(true);
    try {
      const result = await requestPasswordReset(address);
      if (result.ok) setSentTo(address);
      else setError(result.message);
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <p>
      Remembered it?{" "}
      <Link href="/auth/sign-in" className={AUTH_LINK_CLASS}>
        Sign in
      </Link>
    </p>
  );

  if (sentTo) {
    return (
      <AuthScreen
        title="Check your email · MuslimHabits"
        heading="Check your email"
        intro={
          <>
            If an account exists for{" "}
            <span className="text-cream">{sentTo}</span>, a link to choose a new
            password is on its way. Open it in this browser.
          </>
        }
        footer={footer}
      >
        <Button
          variant="secondary"
          onClick={() => {
            setSentTo(null);
            setEmail("");
          }}
        >
          Use a different email
        </Button>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Forgot password · MuslimHabits"
      heading="Forgot your password?"
      intro="Enter your email and we'll send you a link to choose a new one."
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        <Field label="Email">
          {(fieldProps) => (
            <TextInput
              {...fieldProps}
              type="email"
              value={email}
              autoComplete="email"
              required
              placeholder="you@example.com"
              onChange={(event) => setEmail(event.target.value)}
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
          {busy ? "Just a moment…" : "Send reset link"}
        </Button>
      </form>
    </AuthScreen>
  );
};

ForgotPasswordPage.getLayout = (page) => page;

export const getServerSideProps = withoutAuth();

export default ForgotPasswordPage;
