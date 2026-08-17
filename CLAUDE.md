# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Next.js dev server (Turbopack) on :3000
npm run build    # production build
npm run start    # serve the production build
npm run lint     # eslint (flat config, next core-web-vitals + typescript)
npx tsc --noEmit # typecheck — the build is the only other type gate
```

There is no test runner configured. If tests are added, the spec nominates the
schedule/streak module as the thing that must be tested (SPECS.md §13).

First-run setup: `cp .env.example .env.local`, fill in the Supabase URL and
publishable key, then hit `/api/supabase-health` — it should return
`{"ok":true,"session":"anonymous"}`.

## What this is

MuslimHabits: a bilingual (en/ar, full RTL) habit tracker for Islamic daily and
weekly habits. Next.js **Pages Router** + TypeScript + Tailwind v4 + Supabase
(Postgres, Auth, RLS, database functions).

`SPECS.md` is the authoritative product and implementation specification —
1300 lines covering data model, RLS, flows, edge cases, and acceptance
criteria. **Read the relevant section before implementing a feature**; nearly
every design question has already been decided there (§17 lists the settled
decisions and the three still open).

Current state: the app itself is unbuilt. What exists is the Supabase client
plumbing, design tokens, and a stock create-next-app `pages/index.tsx` that is
placeholder and should be replaced.

## Architecture

### Supabase clients

Two factories, never mixed:

| Context                                   | Import                                                       |
| ----------------------------------------- | ------------------------------------------------------------ |
| Components, hooks, event handlers         | `createSupabaseBrowserClient` from `@/lib/supabase/client`   |
| `getServerSideProps`, API routes          | `createSupabaseServerClient` from `@/lib/supabase/server`    |

The server client must be created **fresh inside each request handler** — never
at module scope, or one visitor's session leaks into another's. Read the session
(`getClaims()`/`getUser()`) early in the handler; refreshed cookies cannot be
written after the response is sent. Session lives in cookies via
`@supabase/ssr`, so it is readable on both sides of the render.

Env vars are read through `lib/supabase/env.ts`, which accepts both the current
(`..._PUBLISHABLE_KEY`) and legacy (`..._ANON_KEY`) names and throws a pointed
error when missing. The publishable key is public by design — **RLS is the
access control**, not key secrecy.

Once tables exist:
`npx supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts`
and pass `Database` as the type argument to both factories.

### Data model (SPECS.md §10)

Three tables only: `profiles`, `user_habits`, `habit_completions`. Presets are a
TypeScript constant, not a table. `push_subscriptions` and
`notification_deliveries` are deferred v2 and must not be created.

Load-bearing invariants:

- **Occurrences are never stored.** Due/missed/scheduled instances are computed
  from schedule + `start_date` + `archived_at` + timezone + completions. Only
  actual completions get rows.
- **Weekdays are `0`=Sunday … `6`=Saturday everywhere** — matches JS `getDay()`
  and Postgres `extract(dow)`, so no translation layer exists. Do not introduce one.
- **`user_habits.start_date` is written once** by a before-insert trigger from
  the profile timezone and never recomputed; it anchors statistics so relocating
  does not rewrite history.
- **Completions are immutable** — no update, no delete, no undo.
  `unique (habit_id, occurrence_date)`.
- Habits are archived (`archived_at`), never hard-deleted.

### Completion path

The frontend **must not insert into `habit_completions`**. RLS grants read only;
writes go exclusively through the `security definer` function
`complete_habit(habit_id)`, which resolves "today" as
`(now() at time zone <profile tz>)::date` — the browser clock is never the
authority — and inserts with `on conflict do nothing` for idempotence under
double-clicks and retries. The UI treats "completion already exists" as success.
Full step list and error cases: SPECS.md §7.4.

Frontend schedule/streak math is for display and optimistic UI only; the
database is authoritative. Keep that math in one shared module rather than
duplicating it per screen.

### Reminders

Entirely client-side, no server component (SPECS.md §12). Timers are set for
habits due today with a future reminder time, rebuilt on load, on window focus,
and on habit change; deduped via a `localStorage` key of habit + local date.
A reminder that did not fire simply did not fire — nothing is reconciled.

### Routes (SPECS.md §8)

`/auth/{sign-in,sign-up,forgot-password,reset-password}`, `/onboarding`,
`/today`, `/habits`, `/habits/new`, `/habits/:id/edit`, `/settings`.
Bottom nav on narrow screens.

## Styling

Tailwind v4 (`@import "tailwindcss"` in `styles/globals.css`, PostCSS plugin —
no `tailwind.config`). Design tokens live in `styles/tokens.css`: dark charcoal
canvas, cream text, a single clay accent (`#BE5B3D`) used sparingly; Newsreader
for headings, Inter for body. **Reference the CSS variables, never literal hex
values.**

`globals.css` still carries the create-next-app light/dark scaffold that
contradicts `tokens.css` — reconcile the two when building real screens
(`tokens.css` is not currently imported anywhere).

## Conventions

- Path alias `@/*` → repo root. TypeScript `strict`.
- Arabic copy for presets and notifications is deliberately unwritten — it is to
  be drafted for review, not guessed at (SPECS.md §17, open item 1).
- `.claude/settings.json` denies reading and editing `.env*`. Respect that; use
  `.env.example` as the reference for what variables exist.
- Note the repo is nearly empty in git — `lib/`, `pages/`, and `styles/globals.css`
  are untracked. SPECS.md §17 open item 3 (a committed `.env`) is stale: history
  was reset and `.env` is not tracked.


- For architectural decisions and project scope, don't invent, refer to specs.md unless we state otherwise or you propose otherwise during working.