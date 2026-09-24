import Head from "next/head";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/layout/Wordmark";

/**
 * The frame every authentication screen shares (§7.1, §8): sign in, sign up,
 * forgot password and reset password.
 *
 * These pages render outside the app shell, so they carry their own centred
 * layout. Spacing is logical (`text-start`, `gap`) rather than left/right,
 * which is what keeps the RTL pass cheap (§7.11).
 */
export function AuthScreen({
  title,
  heading,
  intro,
  footer,
  children,
}: {
  title: string;
  heading: string;
  intro: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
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

        {children}

        {footer ? (
          <div className="flex flex-col gap-2 text-sm text-muted">{footer}</div>
        ) : null}
      </main>
    </>
  );
}

/** The inline link style used in auth screen footers. */
export const AUTH_LINK_CLASS =
  "text-clay-soft underline underline-offset-2 transition-colors hover:text-cream";
