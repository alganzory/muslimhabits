# Shared UI components — `components/ui`

Import from `@/components/ui/<File>`. If one of these nearly fits, extend it
(a new variant or prop) rather than copying its classes into a screen.

## `Button.tsx`

- **`Button`** — every `<button>`. Props: `variant` (`primary` default,
  `secondary`, `ghost`, `outline`), `size` (`md` default = h-11, `sm` = h-8),
  plus native button props and `ref`. `type` defaults to `"button"`, so pass
  `type="submit"` explicitly in forms.
  - `primary` — solid clay, the one main action on a screen.
  - `secondary` — surface fill with border; header actions like "Add habit".
  - `ghost` — muted text, no fill; cancel, edit, low-emphasis row actions.
  - `outline` — clay outline; the *repeated* action on Today, so a column of
    them doesn't drown out the sage completed state.
- **`LinkButton`** — a Next `Link` styled as a button, same `variant`/`size`.
  Use for navigation; never put a `Link` inside a `Button`.
- **`buttonClass(variant, size, className)`** — the class string, for elements
  that must look like a button but can't be one of the above.

## `Field.tsx`

- **`Field`** — a labelled form row: `label`, optional `hint`, optional
  `error`. `children` is a render function receiving `{ id, aria-invalid,
  aria-describedby }` — spread them onto the control so label, hint and error
  are wired up. Error replaces hint and is announced (`role="alert"`).
- **`TextInput`** — `<input>` with the standard control styling.
- **`CONTROL_CLASS`** — that styling as a string, for `<select>`, time and number
  inputs (`settings.tsx`, `HabitForm.tsx` use it this way).

## `Toggle.tsx`

- **`Toggle`** — a `role="switch"` with `label` and optional `description`;
  `checked` / `onChange(next)`. Only for settings that genuinely toggle.
  **Never for completing a habit** (§7.3 — a reversible-looking control implies
  a reversible action). Known gap: knob uses physical `translate-x-5`, needs an
  `rtl:` counterpart.

## `ConfirmDialog.tsx`

- **`ConfirmDialog`** — modal `alertdialog`: `open`, `title`, `body`,
  `confirmLabel`, `cancelLabel` (default "Cancel"), `onConfirm`, `onCancel`.
  Focuses confirm on open, closes on Escape and backdrop click. For actions
  that change history — archiving (§7.7). **Not** for completing a habit.
  Render it once per page, driven by state holding the target item.

## `ProgressBar.tsx`

- **`ProgressBar`** — `rate` (0–1 or `null`) and an accessible `label`. Always
  shows the numeric percentage beside the bar (§7.10). `null` renders `—` and an
  empty track, never `0%`. Sage fill.

## `ProgressRing.tsx`

- **`ProgressRing`** — circular sibling of `ProgressBar`: `value` (0–1 or
  `null`), accessible `label`, optional `size`/`stroke`, and `children` drawn in
  the centre (put the number there — `—` for `null`, never `0%`). Sage arc that
  fills once on mount and then follows the value. Today's progress card and the
  Stats overview use it.

## `States.tsx`

Every screen waits, fails and is empty the same way:

- **`LoadingState`** — `label` (default "Loading…"), `role="status"`.
- **`ErrorState`** — `message`, `onRetry` (usually `refetch` from `useAppData`).
- **`EmptyState`** — `message`, optional `action` (typically a `LinkButton`).
  An empty screen should offer the action that fills it.

## Outside `components/ui`, also shared

- `components/layout/AppShell.tsx` — sidebar (md+) / bottom nav; applied by `_app`.
- `components/layout/Wordmark.tsx` — the product name; auth screens and shell.
- `components/layout/BrandMark.tsx` — the app mark (crescent tile), always beside
  the `Wordmark`; size it with `h-*`/`w-*`.
- `hooks/useDrawn.ts` — false on first paint, true a frame later; lets a chart
  animate from empty once instead of appearing filled.
- `components/settings/SettingsRow.tsx` — `label`, `description`, `control`; one
  row on `/settings`.
- `lib/cx.ts` — `cx(...)` joins class names, dropping falsy values.
