import Head from "next/head";
import { useRouter } from "next/router";
import { useState, type FormEvent, type ReactNode } from "react";

import { Wordmark } from "@/components/layout/Wordmark";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { safeNext } from "@/lib/auth/guard";
import type { AuthResult } from "@/lib/auth/session";

/**
 * Shared by sign in (§7.1) and sign up. The two screens differ only in their
 * heading, their submit label, which password autocomplete they ask for, and
 * what they do with the credentials.
 *
 * These pages render outside the app shell, so they carry their own centred
 * layout. Spacing is logical (`text-start`, `gap`) rather than left/right,
 * which is what keeps the RTL pass cheap (§7.11).
 */
export function AuthForm({
  title,
  heading,
  intro,
  submitLabel,
  passwordAutoComplete,
  passwordHint,
  onSubmit,
  footer,
}: {
  title: string;
  heading: string;
  intro: string;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  passwordHint?: string;
  onSubmit: (email: string, password: string) => Promise<AuthResult>;
  footer: ReactNode;
}) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const result = await onSubmit(email.trim(), password);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      // The browser client has already written the session cookie, so the
      // destination's getServerSideProps will see it on this navigation.
      await router.replace(safeNext(router.query.next));
    } finally {
      // An aborted or rejected transition must not leave the button stuck
      // reading "Just a moment…" with no way forward.
      setBusy(false);
    }
  }

  return (
    <>
      <Head>
        <title>{title}</title>
      </Head>

      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-12">
        <div className="flex flex-col gap-3 text-start">
          <Wordmark />
          <h1 className="font-display text-3xl text-cream">{heading}</h1>
          <p className="text-sm leading-relaxed text-muted">{intro}</p>
        </div>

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

          <Field label="Password" hint={passwordHint}>
            {(fieldProps) => (
              <TextInput
                {...fieldProps}
                type="password"
                value={password}
                autoComplete={passwordAutoComplete}
                required
                onChange={(event) => setPassword(event.target.value)}
              />
            )}
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-clay-soft">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={busy}>
            {busy ? "Just a moment…" : submitLabel}
          </Button>
        </form>

        <p className="text-sm text-muted">{footer}</p>
      </main>
    </>
  );
}
