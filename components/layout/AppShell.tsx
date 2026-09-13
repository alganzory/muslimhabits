import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { cx } from "@/lib/cx";

import { isNavItemActive, NAV_ITEMS } from "./nav-items";

/**
 * §8: bottom navigation on narrow screens, a sidebar on wider ones. Responsive,
 * but not pretending to be a native app — no gestures, no install prompt.
 *
 * All spacing here is logical (`ps-`/`pe-`/`ms-`/`me-`/`text-start`) rather than
 * left/right, which is what makes the eventual RTL pass nearly free (§7.11).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useRouter();

  return (
    <div className="min-h-dvh md:flex">
      <SideNav pathname={pathname} />

      <div className="flex min-h-dvh flex-1 flex-col">
        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-14 md:pb-16">
          {children}
        </main>
        <DemoDataStrip />
      </div>

      <BottomNav pathname={pathname} />
    </div>
  );
}

function Wordmark() {
  return (
    <span className="font-display text-lg tracking-[-0.02em] text-cream">
      Muslim<span className="text-clay">Habits</span>
    </span>
  );
}

function SideNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Main"
      className="hidden w-56 shrink-0 border-e border-border-soft bg-ink-raised px-4 py-8 md:block"
    >
      <div className="px-3">
        <Wordmark />
      </div>

      <ul className="mt-10 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(item.href, pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "block rounded-control px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-surface text-cream"
                    : "text-muted hover:bg-surface hover:text-cream",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-soft bg-ink-raised/95 backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(item.href, pathname);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex flex-col items-center gap-1.5 py-3.5 text-xs transition-colors",
                  active ? "text-cream" : "text-muted",
                )}
              >
                <span
                  className={cx(
                    "h-0.5 w-6 rounded-pill transition-colors",
                    active ? "bg-clay" : "bg-transparent",
                  )}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Kept out of Settings on purpose: §8 says Settings contains *exactly* four
 * items. This is scaffolding for the mock data, not a product surface.
 */
function DemoDataStrip() {
  const { resetDemoData } = useAppData();

  return (
    <div className="mx-auto mb-24 w-full max-w-2xl px-5 md:mb-0 md:px-10 md:pb-8">
      <p className="border-t border-border-soft pt-4 text-xs text-muted">
        Running on mock data — no account, no database.{" "}
        <button
          type="button"
          onClick={() => void resetDemoData()}
          className="underline underline-offset-2 transition-colors hover:text-cream"
        >
          Reset demo data
        </button>
      </p>
    </div>
  );
}
