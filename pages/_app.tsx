import Head from "next/head";
import { Inter, Newsreader } from "next/font/google";

import { AppDataProvider } from "@/components/data/AppDataProvider";
import { AppShell } from "@/components/layout/AppShell";
import type { AppPropsWithLayout } from "@/lib/page";
import "@/styles/globals.css";

/**
 * Newsreader carries headings and habit titles; Inter carries everything
 * functional. Both are the families named in `styles/tokens.css`, loaded here
 * through `next/font` so nothing is fetched from a third-party origin at
 * runtime.
 *
 * The CSS variables land on the wrapper below rather than on `<html>`, which is
 * the Pages Router pattern — `next/font` cannot be called from `_document`.
 */
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-newsreader",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  // Pages get the data provider and the app shell unless they say otherwise.
  // The authentication screens say otherwise — they render before there is a
  // session, so there is no profile to load and no navigation to offer.
  const getLayout =
    Component.getLayout ??
    ((page) => (
      <AppDataProvider>
        <AppShell>{page}</AppShell>
      </AppDataProvider>
    ));

  return (
    <>
      <Head>
        <title>MuslimHabits</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#141414" />
      </Head>

      <div className={`${newsreader.variable} ${inter.variable} font-body`}>
        {getLayout(<Component {...pageProps} />)}
      </div>
    </>
  );
}
