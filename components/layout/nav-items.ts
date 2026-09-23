/**
 * §8: "Authenticated application navigation contains: Today, Habits, Stats,
 * Settings." Four items, and no more — `/habits/new` and `/habits/[id]/edit` are pushed
 * screens reached from within Habits and Today, not destinations of their own.
 */
export const NAV_ITEMS = [
  { href: "/today", label: "Today" },
  { href: "/habits", label: "Habits" },
  { href: "/stats", label: "Stats" },
  { href: "/settings", label: "Settings" },
] as const;

/** Habit sub-routes keep the Habits tab lit while you are inside them. */
export function isNavItemActive(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
