import Head from "next/head";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/layout/BrandMark";
import { Wordmark } from "@/components/layout/Wordmark";

/** One line on what the app is for, under the wordmark. */
const TAGLINE = "Small deeds, done consistently.";

/**
 * The frame every authentication screen shares (§7.1, §8): sign in, sign up,
 * forgot password and reset password.
 *
 * These pages render outside the app shell, so they carry their own centred
 * layout: the brand on top, the form in a card, the links beneath. Spacing is
 * logical (`text-start`, `gap`) rather than left/right, which is what keeps
 * the RTL pass cheap (§7.11).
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

      <main className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-5 py-12">
        {/* A low clay glow behind the mark — the one decorative touch, and
            only on these screens. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-80 w-80 -translate-y-1/3 rounded-pill bg-clay/15 blur-3xl"
        />

        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <BrandMark className="h-14 w-14" />
            <Wordmark size="lg" />
            <p className="text-sm text-muted">{TAGLINE}</p>
          </div>

          <div className="rounded-card border border-border-soft bg-surface/60 px-5 py-6 backdrop-blur sm:px-6">
            <div className="flex flex-col gap-2 text-start">
              <h1 className="font-display text-2xl text-cream">{heading}</h1>
              <p className="text-sm leading-relaxed text-muted">{intro}</p>
            </div>

            <div className="mt-6">{children}</div>
          </div>

          {footer ? (
            <div className="flex flex-col items-center gap-2 text-center text-sm text-muted">
              {footer}
            </div>
          ) : null}
        </div>
      </main>
    </>
  );
}

/** The inline link style used in auth screen footers. */
export const AUTH_LINK_CLASS =
  "text-clay-soft underline underline-offset-2 transition-colors hover:text-cream";
