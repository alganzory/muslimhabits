import type { NextPage } from "next";
import type { AppProps } from "next/app";
import type { ReactElement, ReactNode } from "react";

/**
 * Per-page layout opt-out.
 *
 * `_app` wraps everything in the data provider and the app shell by default.
 * The authentication screens are the exception — they render before a profile
 * is readable and before there is any navigation the visitor could use — so
 * they set `getLayout` to render themselves bare.
 *
 * A page declaring its own chrome beats `_app` testing `router.pathname`: the
 * declaration moves with the file, and a renamed route cannot silently put the
 * signed-in shell back around a sign-in form.
 */
export type PageWithLayout<P = Record<string, unknown>> = NextPage<P> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

export type AppPropsWithLayout<P = Record<string, unknown>> = AppProps<P> & {
  Component: PageWithLayout<P>;
};
