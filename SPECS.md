# MuslimHabits — v1 Product and Implementation Specification

## 1. Overview

MuslimHabits is a bilingual web-based habit tracker for Muslims.

It allows users to create recurring habits such as:

* Reading Qur’an daily
* Reading morning adhkar
* Reading evening adhkar
* Reading Surah Al-Kahf every Friday
* Any custom religious or personal habit

Each scheduled habit has a binary state for its current occurrence:

* Not completed
* Completed

Users authenticate using email and password. Their habits and completion records are stored privately in Supabase.

The product is intentionally scoped as a weekend project rather than a production-grade SaaS.

---

## 2. Core Product Decisions

These decisions define the v1 behavior:

1. Each habit is binary: completed or not completed.
2. A habit can have a recurring weekly schedule consisting of any combination of weekdays.
3. Each habit can have one optional reminder time.
4. A habit can have no more than one occurrence per local calendar day.
5. Users can only complete the current scheduled occurrence.
6. Users cannot complete past or future occurrences.
7. A completion cannot be undone, edited, or deleted.
8. Reminder time does not restrict when a habit can be completed.
9. Presets are templates. When selected, they create a private user-owned habit.
10. Arabic and English are supported throughout the interface.
11. Arabic uses a complete right-to-left layout.
12. Habits are archived rather than permanently deleted.

---

## 3. Goals

### Primary goals

* Let a user quickly see the habits due today.
* Let a user permanently mark a due habit as completed.
* Provide useful Islamic habit presets.
* Let users create custom recurring habits.
* Support flexible daily and weekly schedules.
* Provide browser reminders when permission is granted.
* Show simple streak and completion statistics.
* Store each user’s data securely and privately.
* Provide a complete Arabic and English experience.

### Success criteria

A new user should be able to:

1. Create an account.
2. Select one or more presets.
3. Reach the Today screen.
4. Complete a habit.
5. Create a custom habit.
6. Enable a browser reminder.

This should require no explanation outside the interface.

---

## 4. Non-Goals

The following are explicitly outside v1:

* Social profiles
* Friends or followers
* Sharing progress
* Public habits
* Leaderboards
* Groups or communities
* Comments
* Challenges
* Habit quantities or targets
* Counting pages, minutes, rakaʿat, repetitions, or other units
* Multiple completions for one habit on the same day
* Multiple reminder times for one habit
* Raw cron expression entry
* Monthly or yearly schedules
* “Every N days” schedules
* Prayer-time-based scheduling
* Location-based prayer calculations
* Past-date completion
* Future-date completion
* Undoing completions
* Editing completion history
* Notes or journaling
* Complex charts
* Calendar heatmaps
* Badges, points, or gamification
* Native Android or iOS applications
* Offline-first support
* Email, SMS, or WhatsApp reminders
* Payments or subscriptions
* Admin-facing content management
* AI-generated recommendations
* Automatic habit suggestions
* Data sharing between users

---

## 5. Users and Data Ownership

All user-created data belongs to one authenticated account.

A user may only access:

* Their own profile
* Their own habits
* Their own completions
* Their own browser notification subscriptions
* Their own statistics

Users cannot access another user’s data, even by directly calling the API or changing an identifier in a URL.

Habit presets are global read-only templates. They do not contain user activity.

When a user selects a preset, the application creates a new private habit associated with that user.

---

## 6. Core Concepts

### 6.1 Habit

A user-owned recurring item that can be completed on scheduled days.

A habit contains:

* Display title
* Optional preset reference
* Scheduled weekdays
* Optional reminder time
* Reminder enabled state
* Creation timestamp
* Archive state

### 6.2 Preset

A predefined habit template supplied by MuslimHabits.

Initial preset set:

1. Read Qur’an
2. Morning Adhkar
3. Evening Adhkar
4. Read Surah Al-Kahf

Default schedules:

* Read Qur’an: every day
* Morning Adhkar: every day
* Evening Adhkar: every day
* Read Surah Al-Kahf: Friday

Preset reminder times should be disabled by default. The user may enable and choose a time before adding the habit.

Each preset must contain:

* Stable slug
* English title
* Arabic title
* English description, where needed
* Arabic description, where needed
* Default weekdays
* Display order

### 6.3 Schedule

A schedule is a set of weekdays on which the habit occurs.

Supported interface options:

* Every day
* Weekdays
* Weekends
* Once per week
* Custom days

The Custom option displays seven selectable weekday buttons.

Internally, all of these options produce the same structure: an array of weekdays.

Example:

```json
{
  "daysOfWeek": [1, 2, 3, 4, 5]
}
```

Use one consistent weekday convention across the application. Recommended:

* 0: Sunday
* 1: Monday
* 2: Tuesday
* 3: Wednesday
* 4: Thursday
* 5: Friday
* 6: Saturday

At least one weekday must be selected.

The UI must not expose raw cron syntax.

### 6.4 Occurrence

An occurrence is one scheduled instance of a habit on a local calendar date.

A habit has no more than one occurrence per date.

Occurrences do not need to be stored in the database. They are calculated using:

* Habit schedule
* Habit creation date
* Habit archive date
* User timezone
* Completion records

### 6.5 Completion

A completion is an immutable record showing that a habit was completed for a specific local date.

A completion can only be created when:

* The user owns the habit.
* The habit is active.
* The current local weekday is included in the habit’s schedule.
* No completion already exists for that habit and date.

Once created, a completion cannot be updated or deleted.

### 6.6 Reminder

A reminder belongs to a habit and consists of:

* Enabled or disabled
* One local time, such as `07:30`
* The habit’s existing scheduled weekdays

Reminder time is not a deadline.

For example, a habit with a reminder at 8:00 PM may still be completed at 9:00 AM or 11:30 PM on the same scheduled day.

---

## 7. Feature Behavior

## 7.1 Authentication

Supported authentication methods:

* Email and password registration
* Email and password login
* Logout
* Password reset using Supabase’s standard email flow

Not supported:

* Google login
* Apple login
* Magic links
* Phone login

After registration, the application creates a profile row for the user.

Unauthenticated users may only access authentication pages.

Authenticated users who have not completed onboarding are redirected to onboarding.

---

## 7.2 Onboarding

Onboarding contains three steps.

### Step 1: Language

Options:

* English
* العربية

Changing the language immediately changes interface direction and translations.

### Step 2: Timezone

The application detects the browser’s IANA timezone.

Example:

```text
Asia/Riyadh
```

The detected timezone is selected by default.

The user may change it from a searchable timezone list.

The timezone must be saved to the profile. Habit scheduling must not depend solely on the browser’s current timezone.

### Step 3: Select habits

Display the preset habits as selectable cards.

Each card shows:

* Localized title
* Short localized description, if applicable
* Default schedule

The user may:

* Select one or more presets
* Continue without selecting a preset

Selected presets create user-owned habits.

Notification permission should not be requested during onboarding unless the user explicitly enables a reminder.

---

## 7.3 Today Screen

The Today screen is the main application screen.

It displays:

* Current localized date
* Number completed today
* Number due today
* Habits scheduled for the current local date
* Add Habit action

Habits should be ordered by:

1. Reminder time, earliest first
2. Habits without reminder times
3. User-defined display order where applicable

Each habit card shows:

* Habit title
* Reminder time, when enabled
* Current streak
* Completion state

Incomplete habits display a clear action such as:

* Mark done
* تم الإنجاز

A checkbox should not be used because checkboxes visually imply that the state can be reversed.

After successful completion:

* The card changes to a completed state.
* The completion action becomes disabled.
* The completed timestamp may be shown.
* The dashboard counts update immediately.
* The state synchronizes across signed-in browser sessions.

There is no undo action.

### Empty states

If the user has no active habits:

> You have not added any habits yet.

Show an Add Habit action.

If the user has habits but none are scheduled today:

> No habits are scheduled for today.

The user may still navigate to Habits, Stats, or Settings.

---

## 7.4 Completing a Habit

The frontend calls one database function:

```text
complete_habit(habit_id)
```

The frontend must not directly insert completion rows.

The database function must:

1. Read the authenticated user ID.
2. Verify that the habit belongs to that user.
3. Verify that the habit is not archived.
4. Load the user’s timezone.
5. Calculate the user’s current local date and weekday.
6. Verify that the habit is scheduled today.
7. Insert the completion if one does not already exist.
8. Return the resulting completion.

The function must be idempotent.

Repeated requests caused by double-clicking, retries, or slow network conditions must not create duplicate records.

Possible error results:

* Habit not found
* Habit does not belong to user
* Habit is archived
* Habit is not scheduled today
* Completion already exists

The UI should treat “completion already exists” as a successful completed state.

---

## 7.5 Adding a Habit

The Add Habit screen has two sections:

### Presets

Displays all active presets.

Selecting a preset opens the habit form with:

* Localized preset title
* Default weekdays
* Reminder disabled

The user may modify the title, schedule, and reminder before saving.

### Custom Habit

The custom habit form contains:

* Habit title
* Repeat schedule
* Reminder toggle
* Reminder time, visible when enabled

Validation:

* Title is required.
* Whitespace-only titles are invalid.
* Title is trimmed before saving.
* Maximum title length: 80 characters.
* At least one weekday is required.
* Reminder time is required when reminders are enabled.

Duplicate titles are allowed.

A habit created on a scheduled day appears on Today immediately.

A habit created on a non-scheduled day first appears on its next scheduled day.

---

## 7.6 Editing a Habit

Users may edit:

* Title
* Scheduled weekdays
* Reminder enabled state
* Reminder time

Changes apply immediately.

Existing completion records are not changed.

Examples:

* If today is removed from an incomplete habit’s schedule, it disappears from Today.
* If a habit was already completed today and its schedule is changed, its completion remains in history.
* If today remains scheduled, the completed state remains visible.
* Changing the reminder time updates the next scheduled reminder.

Editing a preset-derived habit does not modify the global preset.

If the title of a preset-derived habit is edited, the custom title is displayed in both language modes. Custom titles are not automatically translated.

---

## 7.7 Archiving a Habit

Users may archive a habit from the Habits screen or edit screen.

Archiving:

* Removes the habit from Today.
* Stops future reminders.
* Excludes it from active habit totals.
* Preserves all completion history.
* Preserves historical streak and completion calculations.

The user should be shown a confirmation dialog before archiving.

Example:

> Archive this habit? Its previous completion history will be kept.

Archived habits appear in a separate Archived section.

Users may restore an archived habit. Restoring makes it active immediately using its existing schedule.

Permanent deletion is not included in v1.

---

## 7.8 Habits Screen

The Habits screen displays:

### Active habits

Each row shows:

* Title
* Schedule summary
* Reminder summary
* Edit action
* Archive action

Schedule examples:

* Every day
* Fridays
* Monday, Wednesday, and Saturday

### Archived habits

Collapsed by default.

Each archived habit displays:

* Title
* Archived date
* Restore action

---

## 7.9 Reminders and Browser Notifications

### Permission flow

The application must not request notification permission immediately after page load.

Permission is requested only when the user:

1. Enables reminders for a habit, or
2. Uses an explicit Enable Browser Notifications action in Settings.

Possible permission states:

* Not requested
* Granted
* Denied
* Unsupported

If permission is denied:

* The application must not repeatedly trigger the browser permission request.
* Settings should explain that permission must be changed from browser settings.
* The habit reminder may remain configured, but the UI must show that browser notifications are blocked.

### Notification behavior

When permission is granted:

* Register a service worker.
* Create a browser push subscription.
* Store the subscription under the authenticated user.
* Send one browser notification per due habit occurrence.
* Do not notify when the habit has already been completed.
* Do not notify more than once for the same habit, date, and browser subscription.
* Clicking the notification opens the Today screen.
* The notification title and body use the user’s selected language.

Example English notification:

```text
Morning Adhkar
Your habit is ready for today.
```

Example Arabic notification:

```text
أذكار الصباح
حان وقت عادتك لهذا اليوم.
```

### In-app reminder

When the application is open at the reminder time, it may also show a lightweight in-app toast or banner.

There is no notification inbox or notification history screen.

### Delivery limitations

Browser notifications are best-effort. Delivery may be affected by:

* Browser support
* Operating-system notification settings
* Battery-saving behavior
* Revoked permission
* Expired push subscriptions
* Network availability

The interface must not promise exact guaranteed delivery.

---

## 7.10 Statistics

The Stats screen should remain simple.

### Overall statistics

Display:

* Completed today
* Due today
* Completion rate over the last 7 calendar days
* Completion rate over the last 30 calendar days

### Per-habit statistics

For every active habit, display:

* Current streak
* Longest streak
* Completions in the last 30 days
* Completion rate in the last 30 days

No charts are required.

A compact progress bar may be used for completion rate, but a numeric percentage must also be displayed.

### Completion-rate calculation

For a selected period:

```text
completed scheduled occurrences
÷
elapsed scheduled occurrences
```

Rules:

* Dates before the habit was created are excluded.
* Dates after the habit was archived are excluded.
* Unscheduled dates are excluded.
* The current day is excluded while the habit remains incomplete.
* If the current scheduled habit is completed, today is included.
* A period with zero elapsed scheduled occurrences displays `—`, not `0%`.

### Current streak

A streak counts consecutive scheduled occurrences completed without missing an elapsed occurrence.

Rules:

* Unscheduled days do not break a streak.
* Today does not break a streak until the local date ends.
* A missed scheduled day resets the current streak.
* A habit scheduled only on Fridays can build a weekly streak.
* A newly created habit begins with a streak of zero until its first completion.

Example:

A habit scheduled Monday, Wednesday, and Friday was completed Monday and Wednesday. On Friday morning, its current streak remains 2. If Friday ends without completion, the streak becomes 0.

### Longest streak

The longest streak is the largest number of consecutive completed scheduled occurrences since the habit was created.

Missed occurrences are calculated from the schedule; they do not require stored “missed” records.

---

## 7.11 Language and RTL Behavior

Supported locales:

* `en`
* `ar`

The selected locale is stored in the user profile.

Arabic mode must include:

* `dir="rtl"` at the application root
* RTL navigation
* RTL form alignment
* Mirrored directional icons
* Correct placement of back buttons and chevrons
* Arabic translations for every system-controlled string
* Localized dates
* Localized time formatting

English mode uses left-to-right layout.

Preset titles and descriptions are translated.

Custom habit titles are displayed exactly as entered and are not automatically translated.

Language can be changed at any time from Settings.

---

## 8. Screens and Routes

Recommended route structure:

```text
/auth/sign-in
/auth/sign-up
/auth/forgot-password
/auth/reset-password

/onboarding

/today
/habits
/habits/new
/habits/:id/edit
/stats
/settings
```

### Main navigation

Authenticated application navigation contains:

* Today
* Habits
* Stats
* Settings

On narrow screens, use a bottom navigation bar.

On wider screens, a sidebar or top navigation may be used.

The application should be responsive but does not need native-app-style gestures or installation prompts.

---

## 9. Primary User Flows

## 9.1 New user flow

1. User opens MuslimHabits.
2. User selects Sign Up.
3. User enters email and password.
4. Account is created.
5. User selects English or Arabic.
6. Application detects timezone.
7. User confirms or changes timezone.
8. User selects presets or skips.
9. Preset habits are created.
10. User reaches Today.

## 9.2 Complete a habit

1. User opens Today.
2. Application loads habits scheduled for the current local date.
3. User presses Mark done.
4. Frontend calls `complete_habit`.
5. Database validates the request.
6. Completion is inserted.
7. Habit card changes to completed.
8. Streak and statistics refresh.

## 9.3 Add a preset

1. User opens Add Habit.
2. User selects Presets.
3. User chooses Surah Al-Kahf.
4. Form opens with Friday selected.
5. User optionally enables a reminder.
6. User saves.
7. A private habit is created.

## 9.4 Add a custom habit

1. User opens Add Habit.
2. User selects Custom Habit.
3. User enters a title.
4. User selects weekdays.
5. User optionally chooses a reminder time.
6. User saves.
7. Habit appears on Today when applicable.

## 9.5 Enable notifications

1. User enables a reminder.
2. Application explains that browser permission is required.
3. User selects Allow Notifications.
4. Browser permission prompt appears.
5. If granted, a push subscription is stored.
6. If denied, the application displays blocked status without repeatedly prompting.

## 9.6 Change language

1. User opens Settings.
2. User selects Arabic.
3. Locale is saved.
4. Interface immediately changes to Arabic and RTL.
5. Preset titles use Arabic translations.
6. User-entered custom titles remain unchanged.

---

## 10. Data Model

## 10.1 `profiles`

```sql
profiles
--------
user_id uuid primary key references auth.users(id)
locale text not null default 'en'
timezone text not null
onboarding_completed boolean not null default false
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

Constraints:

* `locale` must be `en` or `ar`.
* `timezone` must contain a valid IANA timezone identifier.

---

## 10.2 `habit_presets`

```sql
habit_presets
-------------
id uuid primary key
slug text unique not null
title_en text not null
title_ar text not null
description_en text
description_ar text
days_of_week smallint[] not null
sort_order integer not null default 0
is_active boolean not null default true
created_at timestamptz not null default now()
```

Constraints:

* Every weekday value must be between 0 and 6.
* `days_of_week` must contain at least one value.
* Presets are read-only to normal users.

---

## 10.3 `user_habits`

```sql
user_habits
-----------
id uuid primary key default gen_random_uuid()
user_id uuid not null references auth.users(id)
preset_id uuid references habit_presets(id)
custom_title text
days_of_week smallint[] not null
reminder_enabled boolean not null default false
reminder_time time
next_reminder_at timestamptz
display_order integer not null default 0
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
archived_at timestamptz
```

Title behavior:

* A custom habit must have `custom_title`.
* A preset-derived habit may use the preset’s localized title when `custom_title` is null.
* Editing a preset-derived title stores the new value in `custom_title`.

Constraints:

* `custom_title` maximum length: 80 characters.
* `days_of_week` must contain at least one value.
* Weekday values must be between 0 and 6.
* `reminder_time` is required when `reminder_enabled = true`.
* `next_reminder_at` is a denormalized server-calculated value.

---

## 10.4 `habit_completions`

```sql
habit_completions
-----------------
id uuid primary key default gen_random_uuid()
user_id uuid not null references auth.users(id)
habit_id uuid not null references user_habits(id)
occurrence_date date not null
completed_at timestamptz not null default now()
timezone_at_completion text not null
```

Unique constraint:

```sql
unique (habit_id, occurrence_date)
```

Completion rows are immutable.

The `occurrence_date` is the user’s local date at completion time, not the database server’s UTC date.

---

## 10.5 `push_subscriptions`

```sql
push_subscriptions
------------------
id uuid primary key default gen_random_uuid()
user_id uuid not null references auth.users(id)
endpoint text unique not null
p256dh text not null
auth_key text not null
user_agent text
created_at timestamptz not null default now()
last_seen_at timestamptz not null default now()
revoked_at timestamptz
```

A user may have multiple subscriptions for different browsers or devices.

---

## 10.6 `notification_deliveries`

```sql
notification_deliveries
-----------------------
id uuid primary key default gen_random_uuid()
user_id uuid not null references auth.users(id)
habit_id uuid not null references user_habits(id)
subscription_id uuid not null references push_subscriptions(id)
occurrence_date date not null
scheduled_for timestamptz not null
sent_at timestamptz
status text not null
error_message text
created_at timestamptz not null default now()
```

Recommended unique constraint:

```sql
unique (habit_id, subscription_id, occurrence_date)
```

Possible status values:

* `pending`
* `sent`
* `skipped_completed`
* `failed`
* `subscription_expired`

This table is server-facing and does not need a user-visible screen.

---

## 11. Access Rules and RLS

Row Level Security must be enabled for every user-data table.

### Profiles

Users may:

* Read their own profile
* Update their own profile

Users may not read or update another profile.

### Habit presets

Authenticated users may:

* Read active presets

Normal users may not:

* Insert presets
* Update presets
* Delete presets

### User habits

Users may:

* Read their own habits
* Create habits under their own user ID
* Update their own habits
* Archive and restore their own habits

Users may not access another user’s habits.

Hard deletion should be denied to normal clients.

### Habit completions

Users may:

* Read their own completions

Users may not directly:

* Insert completions
* Update completions
* Delete completions

Insertion occurs exclusively through `complete_habit`.

### Push subscriptions

Users may:

* Read their own subscriptions where necessary
* Create their own subscription
* Revoke their own subscription

Users may not access another user’s subscription data.

### Notification deliveries

Client-side access should be denied.

The reminder worker uses a trusted server or service-role context.

---

## 12. Reminder Architecture

Recommended flow:

1. Habit is created or updated.
2. Server calculates `next_reminder_at` using:

   * User timezone
   * Selected weekdays
   * Reminder time
3. A scheduled worker runs every one to five minutes.
4. Worker fetches active habits whose `next_reminder_at` is due.
5. For each habit:

   * Calculate the local occurrence date.
   * Check whether a completion already exists.
   * Skip notification if completed.
   * Fetch active push subscriptions.
   * Send one push notification per subscription.
   * Record delivery result.
   * Calculate and save the following `next_reminder_at`.

The worker may be implemented using:

* Supabase scheduled functions or cron
* A Supabase Edge Function or equivalent serverless function
* Web Push with VAPID credentials

The frontend must never contain private VAPID keys or service-role credentials.

Failed or expired subscriptions should be marked revoked so they are not retried indefinitely.

---

## 13. Technical Constraints

Recommended stack:

* Next.js
* React
* TypeScript
* Tailwind CSS
* Supabase Auth
* Supabase PostgreSQL
* Supabase Row Level Security
* Supabase database functions
* Service worker
* Web Push
* A lightweight internationalization library

### Date and timezone rules

* Store timestamps in UTC.
* Store the user’s timezone as an IANA timezone.
* Calculate scheduled dates using the saved profile timezone.
* Do not assume the server timezone.
* Do not calculate completion eligibility using only the browser clock.
* Store the local `occurrence_date` on completion.
* Store `timezone_at_completion` for auditability.
* A timezone change affects future eligibility and reminders.
* Existing completion dates must not be rewritten after a timezone change.

### Schedule calculations

Schedule and streak logic should exist in one shared, tested module rather than being duplicated across screens.

Server-side validation remains authoritative.

Frontend calculations are only for display and optimistic UI.

### Occurrence storage

Do not create rows for every future habit occurrence.

Only actual completions are stored.

Due, missed, and scheduled occurrences are calculated from the habit schedule.

### Performance expectations

The v1 system should comfortably support:

* Dozens of habits per user
* Several years of completion history
* Multiple browser subscriptions per user

No additional caching layer is required.

---

## 14. Edge Cases

### Double completion request

Two requests arrive simultaneously.

Expected behavior:

* One completion row is created.
* The other request returns the existing completion or an idempotent success.
* No duplicate row exists.

### Completion near midnight

The server determines the user’s local date using the saved timezone at the time the completion is processed.

The browser’s displayed date is not authoritative.

### Habit not scheduled today

The completion function rejects the request.

The frontend refreshes the Today list.

### Habit archived in another session

If a user attempts to complete a habit that was archived elsewhere, the server rejects the request and the frontend removes it from Today.

### Reminder fires after completion

The reminder worker checks for a completion immediately before sending.

If completed, it records `skipped_completed`.

### Reminder worker runs late

The worker may send within a small grace period, such as 15 minutes.

A significantly late reminder should be skipped rather than sent hours afterward.

### Notification permission denied

The habit remains valid.

The reminder configuration remains visible.

The UI displays that browser notifications are blocked.

### Browser subscription expires

The failed subscription is marked expired or revoked.

Other valid subscriptions continue receiving reminders.

### User has two browsers

Each active browser subscription receives the reminder.

Completing the habit in one browser synchronizes the completed state to the other.

### Timezone changed

Future reminder times are recalculated.

Existing completion records retain their original occurrence date and recorded timezone.

### Habit added after its reminder time

The habit may still be completed today if today is scheduled.

No late notification is sent for that date.

The first notification occurs on the next scheduled date.

### Habit schedule edited after completion

The existing completion remains immutable.

Future due dates use the new schedule.

### Current day is incomplete

The current day does not count as missed until the user’s local day has ended.

### No scheduled occurrences in stats period

Display `—` rather than `0%`.

---

## 15. Acceptance Criteria

## Authentication

* A user can register using email and password.
* A user can sign in and sign out.
* A user can reset a forgotten password.
* An unauthenticated user cannot access authenticated routes.
* One user cannot read another user’s data.

## Onboarding

* A new user selects English or Arabic.
* The application saves the selected locale.
* The application detects and saves an IANA timezone.
* A user may select presets or skip.
* Selected presets create private habits.
* Completed onboarding is not shown again unless explicitly reset.

## Habits

* A user can create a custom habit.
* A user can add a preset habit.
* A habit requires a title or preset title.
* A habit requires at least one scheduled weekday.
* A user can edit a habit.
* A user can archive and restore a habit.
* Archived habits do not appear on Today.
* Archived habits do not generate reminders.
* Previous completion history remains after archiving.

## Today

* Today displays only habits scheduled for the user’s current local weekday.
* A due habit can be marked completed.
* A completed habit cannot be completed twice.
* A completion cannot be undone.
* A habit cannot be completed for a past date.
* A habit cannot be completed for a future date.
* A habit not scheduled today cannot be completed.
* The completed state persists after refresh.
* The completed state synchronizes across sessions.

## Statistics

* Current streak is calculated using scheduled occurrences.
* Unscheduled days do not break a streak.
* A missed elapsed occurrence resets the current streak.
* Longest streak is calculated correctly.
* Seven-day completion rate is displayed.
* Thirty-day completion rate is displayed.
* Pre-creation dates are excluded.
* The current incomplete day is excluded until it ends.
* Archived habit history is preserved.

## Notifications

* Notification permission is requested only after a user action.
* A browser subscription is stored only for the authenticated user.
* An incomplete habit generates at most one notification per subscription and occurrence.
* A completed habit does not generate a reminder.
* Clicking a notification opens Today.
* Denied permission is represented clearly in Settings.
* The application does not repeatedly prompt after denial.
* Expired subscriptions are disabled.
* Changing schedule, time, timezone, or archive state recalculates reminders.

## Localization

* Every system-controlled screen is available in English and Arabic.
* Arabic mode uses RTL layout.
* Navigation direction and directional icons are mirrored.
* Preset titles change with the selected locale.
* Custom titles remain exactly as entered.
* Dates and times are localized.

## Security

* RLS is enabled on all user-data tables.
* Direct client inserts into `habit_completions` are denied.
* Completion creation occurs through the database function.
* Direct completion updates and deletes are denied.
* Service-role and private push credentials are never exposed to the browser.

---

## 16. Suggested Test Cases

At minimum, automated tests should cover:

1. Daily habit is due every day.
2. Friday-only habit is due only on Friday.
3. Selected-weekday habit ignores unscheduled days.
4. User cannot complete an unscheduled habit.
5. User cannot complete the same habit twice.
6. Completion date is calculated using the profile timezone.
7. Current incomplete day does not break a streak.
8. Missed scheduled day resets a streak.
9. Unscheduled days do not reset a streak.
10. Habit creation date excludes earlier scheduled dates from statistics.
11. Archived habit stops generating future occurrences.
12. Reminder is skipped after completion.
13. Notification delivery is deduplicated.
14. Arabic locale changes document direction to RTL.
15. One user cannot query another user’s habit or completion.

---

## 17. Open Questions

These do not block the core build, but should be decided before final polish:

1. Should email verification be mandatory before users can access the application?
2. Should restored habits retain their original creation date for statistics, or should the archived period simply be excluded?
3. What exact Arabic wording should be used for preset names and notification messages?
4. Should reminders be sent to every subscribed browser or only the most recently active browser?
5. Should the four listed presets be the complete launch set?
6. Should a user be able to reorder habits manually, or should reminder-time ordering be sufficient for v1?

Recommended v1 defaults:

* Require email verification.
* Exclude archived periods while retaining the original creation date.
* Send notifications to all active subscriptions.
* Launch with only the four defined presets.
* Order habits automatically and omit manual reordering.
