import { Html, Head, Main, NextScript } from "next/document";

/**
 * `lang` and `dir` are fixed while the interface is English-only. Both become
 * functions of the profile locale when Arabic lands — §7.11 requires
 * `dir="rtl"` at the application root.
 */
export default function Document() {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <body className="antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
