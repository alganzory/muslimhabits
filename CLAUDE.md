# CLAUDE.md

## What this is

MuslimHabits: bilingual (en/ar, full RTL) Islamic habit tracker. Next.js
**Pages Router** + TypeScript + Tailwind v4 + Supabase (Postgres, Auth, RLS, db
functions). The main screens (`/today`, `/habits`, `/habits/new`,
`/habits/[id]/edit`, `/settings`) run on the real database, behind email and
password auth, English-only and LTR-only for now. Every read and write goes
through `lib/data/api.ts`, which is the only module that talks to Supabase;
`components/data/AppDataProvider.tsx` is its only consumer. Still unbuilt:
password reset, `/onboarding`, i18n/RTL, and the §12 reminder scheduler.

Because `/onboarding` does not exist, `lib/data/api.ts` adopts the browser's
timezone once on first load, while the profile is still untouched — otherwise a
new profile would keep the `UTC` its trigger defaults to and Today would show
the wrong weekday.

**`SPECS.md` is authoritative for product and architecture. Read the relevant
section before implementing; don't invent decisions.** §17 lists what is settled
and what is still open.

## Commands

```bash
npm run dev      # dev server (Turbopack) on :3000
npm run build    # production build
npm run start    # serve the build
npm run lint     # eslint
npx tsc --noEmit # typecheck
```

No test runner configured; SPECS.md §13/§16 nominate schedule/streak math as the
thing to test first.

First run: `cp .env.example .env.local`, fill in Supabase URL + publishable key,
then hit `/api/supabase-health` → `{"ok":true,"session":"anonymous"}`.

## Rules that aren't in SPECS.md

**Supabase clients** — two factories, never mixed:

| Context                          | Import                                                     |
| -------------------------------- | ---------------------------------------------------------- |
| Components, hooks, handlers      | `createSupabaseBrowserClient` from `@/lib/supabase/client` |
| `getServerSideProps`, API routes | `createSupabaseServerClient` from `@/lib/supabase/server`  |

The server client must be built **fresh inside each request handler** — never at
module scope, or sessions leak between visitors. Read the session
(`getClaims()`/`getUser()`) early; refreshed cookies can't be written after the
response. Env vars go through `lib/supabase/env.ts` (accepts both
`..._PUBLISHABLE_KEY` and legacy `..._ANON_KEY`).

Once tables exist:
`npx supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts`,
then pass `Database` to both factories.

**Frontend schedule/streak math** is display/optimistic only — the database is
authoritative. It lives in `lib/habits/schedule.ts`; add to that module rather
than recomputing occurrences in a screen.

**Styling** — tokens in `styles/tokens.css`, registered in Tailwind v4's
`@theme`, so they are both CSS variables and utilities (`bg-ink`, `text-cream`,
`bg-clay`, `rounded-card`). Use those, never literal hex. `globals.css` imports
tokens and holds the base layer; fonts load via `next/font` in `_app.tsx`.

**Logical properties only** — `ps-`/`pe-`/`ms-`/`me-`/`text-start`, never
`pl-`/`pr-`/`text-left`, even though the UI is LTR today. §7.11 is explicit that
this is what keeps the RTL pass cheap.

**Conventions** — path alias `@/*` → repo root, TypeScript `strict`.
`.claude/settings.json` denies reading/editing `.env*`; use `.env.example`.

## Invariants worth repeating (details in SPECS.md)

- Occurrences are never stored — computed from schedule + `start_date` +
  `archived_at` + timezone + completions (§6, §10.3).
- Weekdays are `0`=Sunday … `6`=Saturday everywhere; no translation layer (§10.3).
- Completions are immutable, no undo; frontend **must not insert** into
  `habit_completions` — writes go through `complete_habit(habit_id)` (§7.4, §11).
- Habits are archived, never deleted (§7.7).
- Three tables only: `profiles`, `user_habits`, `habit_completions`. Presets are
  a TS constant. `push_subscriptions` / `notification_deliveries` are v2 — do not
  create them (§10).
- Reminders are entirely client-side, nothing reconciled (§12).
- Arabic copy for presets/notifications is deliberately unwritten — draft for
  review, don't guess (§17).
