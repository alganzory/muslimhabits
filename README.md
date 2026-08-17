Asalamu Alaikum

# MuslimHabits

A web app for Muslims to track daily and weekly Islamic habits.

## Features

- Track daily habits: the five prayers, Qur'an reading, adhkar
- Track weekly habits: Jumu'ah, Monday/Thursday fasting, Surah Al-Kahf
- Streaks and completion history at a glance
- Simple, distraction-free interface

Built as a web app — no install required.

## Supabase

Backend is Supabase (Postgres + Auth), wired through `@supabase/ssr` so the
session lives in cookies and is readable on both sides of the render.

### Setup

1. `cp .env.example .env.local`
2. Fill in the project URL and publishable key from the Supabase dashboard
   (Settings → API).
3. `npm run dev`, then open `/api/supabase-health` — it should report
   `{"ok":true,"session":"anonymous"}`.

### Clients

| Where                                    | Import                                                 |
| ---------------------------------------- | ------------------------------------------------------ |
| Components, hooks, event handlers        | `createSupabaseBrowserClient` from `@/lib/supabase/client` |
| `getServerSideProps`, API routes         | `createSupabaseServerClient` from `@/lib/supabase/server`  |

```ts
// pages/api/example.ts
const supabase = createSupabaseServerClient(req, res);
const { data } = await supabase.from("habits").select("*");
```

Create the server client fresh inside each request handler — never at module
scope, or one visitor's session leaks into another's. Rely on Row Level
Security for access control; the publishable key is public by design.

Once tables exist, generate types with
`npx supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts`
and pass `Database` as the type argument to both client factories.

## Design

Dark, warm, and low-glare — a charcoal canvas with cream text and a single clay
accent. Tokens live in [`styles/tokens.css`](styles/tokens.css).

### Colors

| Token           | Hex       | Use                              |
| --------------- | --------- | -------------------------------- |
| Ink             | `#141414` | Page background                  |
| Surface         | `#2A2A29` | Cards, chips, inputs             |
| Border          | `#474643` | Hairlines, dividers              |
| Cream           | `#F9F8F4` | Primary text, light surfaces     |
| Muted           | `#7B7B74` | Secondary text, placeholders     |
| Clay (accent)   | `#BE5B3D` | Primary buttons, active states   |
| Clay deep       | `#B85E43` | Large fills, illustration        |
| Clay soft       | `#DCAA99` | Hover tints, subtle highlights   |

Clay is the only accent — use it sparingly so a single call to action reads as
primary on any screen.

### Typography

- **Display** — `Newsreader` serif, regular weight, tight tracking (`-0.02em`)
  and leading (`1.05`). Headings only.
- **Body / UI** — `Inter`, regular and medium, leading `1.55`.

Newsreader and Inter stand in for the licensed Tiempos Headline and Styrene B;
both are listed ahead of them in the font stacks if you have licenses.

_Last updated: 2026-07-30 by Ahmad_
