---
name: ui-conventions
description: How UI is built in MuslimHabits — design tokens from styles/tokens.css instead of literal colours, the shared components in components/ui, and logical properties (ps-/pe-/ms-/me-/text-start) instead of left/right so the RTL pass stays cheap. Load this whenever you build, restyle or change a screen, page, or component, or write any Tailwind classes.
---

# UI conventions

Tailwind v4, one dark palette, no light mode. SPECS.md §13 (tokens) and §7.11
(RTL) are the source; this is how the code applies them.

## 1. Tokens, never literal values

`styles/tokens.css` declares colours and radii in `@theme`, so each one is both
a CSS variable and a Tailwind utility. `globals.css` imports it and holds the
base layer.

| Token                          | Utility examples                  | Use for                                   |
| ------------------------------ | --------------------------------- | ----------------------------------------- |
| `ink`                          | `bg-ink`                          | page background, input fill               |
| `ink-raised`                   | `bg-ink-raised`                   | nav bars, sticky headers                  |
| `surface` / `surface-hover`    | `bg-surface hover:bg-surface-hover` | cards, chips, secondary buttons         |
| `border` / `border-soft`       | `border-border`, `border-border-soft` | control/card edges; dividers          |
| `cream`                        | `text-cream`                      | primary text                              |
| `muted`                        | `text-muted`                      | secondary text, labels, placeholders      |
| `clay` / `clay-deep`           | `bg-clay hover:bg-clay-deep`      | **actions only** — buttons, active states |
| `clay-soft`                    | `text-clay-soft`                  | accent text, focus ring, subtle highlight |
| `danger`                       | `text-danger`                     | **error text only**                       |
| `sage` / `sage-soft`           | `bg-sage`                         | **completed** state only                  |
| `radius-control` / `-card` / `-pill` | `rounded-control`, `rounded-card`, `rounded-pill` | inputs & buttons; cards; bars & switches |

Rules:

- Never write hex, `rgb()`, or arbitrary colours (`bg-[#…]`). Opacity modifiers
  on a token are fine: `bg-ink/80`, `border-clay/45`.
- Clay means "you can act on this"; sage means "done". Don't cross them — a
  completed thing is never clay, an action is never sage.
- Fonts: headings (`h1`–`h3`) get the display serif from the base layer
  automatically. For non-heading display text use `font-display`. Don't import
  fonts — `next/font` in `pages/_app.tsx` loads them.
- **Spacing has no custom tokens yet.** Use Tailwind's default scale (`gap-3`,
  `mt-10`, `px-5`) and avoid arbitrary lengths. The one repeated arbitrary
  value is the small uppercase label:
  `text-xs font-medium uppercase tracking-[0.08em] text-muted` — reuse that
  string rather than inventing a new tracking.
- If a colour you need does not exist, add it to `@theme` in `tokens.css` with a
  comment saying what it is for; don't inline it. (Exception: `<meta
  name="theme-color">` in `_app.tsx` must be a literal and mirrors `ink`.)

## 2. Reuse the shared components

Before writing a button, input, dialog, switch, progress bar, or
loading/error/empty block, use what is in `components/ui`. The catalogue — each
component, its props, and when *not* to use it — is in
[components.md](components.md). Read it when you need a control.

Short version: `Button`/`LinkButton` (never nest a link in a button),
`Field` + `TextInput` / `CONTROL_CLASS`, `Toggle`, `ConfirmDialog`,
`ProgressBar`, `LoadingState`/`ErrorState`/`EmptyState`.

Join conditional classes with `cx` from `@/lib/cx`.

## 3. Logical properties, never left/right

The UI is LTR today, but Arabic (`dir="rtl"`) is coming, and §7.11 requires
logical properties from the first line so that pass is nearly free.

| Don't                         | Do                              |
| ----------------------------- | ------------------------------- |
| `pl-` / `pr-`                 | `ps-` / `pe-`                   |
| `ml-` / `mr-`                 | `ms-` / `me-`                   |
| `text-left` / `text-right`    | `text-start` / `text-end`       |
| `border-l` / `border-r`       | `border-s` / `border-e`         |
| `rounded-l-*` / `rounded-r-*` | `rounded-s-*` / `rounded-e-*`   |
| `left-0` / `right-0`          | `start-0` / `end-0`             |
| inline `width` / `left`       | `inlineSize` / `insetInlineStart` |

- Symmetric utilities are fine: `px-`, `mx-auto`, `inset-x-0`. Block-axis
  (`pt-`, `border-b`, `top-0`) is unaffected by direction.
- Anything that moves horizontally — `translate-x-*`, `space-x-*`, directional
  chevrons/arrows — needs an `rtl:` counterpart (`translate-x-5 rtl:-translate-x-5`,
  `rtl:-scale-x-100` on an icon). `Toggle`'s knob currently uses a bare
  `translate-x-5`; don't copy that pattern, and fix it if you touch `Toggle`.
- Prefer flex/grid order and `gap-` over margins on one side.

## 4. Screen structure

- Pages live in `pages/`, get `AppShell` from `_app` automatically (auth pages
  opt out via `getLayout`, see `lib/page.ts`), and export
  `getServerSideProps = withAuth()`.
- Data comes from `useAppData()`; render `LoadingState` / `ErrorState` on
  `status` before the content, and `EmptyState` with an action when a list is
  empty.
- Header pattern: `<header className="flex items-center justify-between gap-4">`
  with `<h1 className="text-3xl text-cream md:text-4xl">` and a small secondary
  `LinkButton`. Sections below start at `mt-10`.
- Inline action errors: `<p role="alert" className="text-sm text-danger">`.

## Before you finish

- `grep -nE '\b(pl|pr|ml|mr|left|right)-|text-(left|right)|border-[lr]\b|#[0-9a-fA-F]{3,8}'`
  over the files you changed — no hits expected.
- `npm run lint` and `npx tsc --noEmit`.
