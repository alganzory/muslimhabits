/**
 * Demo dataset for the mock API.
 *
 * Everything is generated relative to *today in the seeded timezone*, so the
 * demo never goes stale: streaks stay live, the thirty-day window keeps moving,
 * and there is always something to mark done.
 *
 * The habits below are chosen to cover every rendering path exactly once — a
 * long streak, a broken streak, a weekly streak, a habit with no reminder, a
 * brand-new habit whose rate is still `—`, and an archived habit.
 *
 * Real ids are uuids; the seeded rows use readable ones so a habit is easy to
 * find in a URL while reviewing. Rows created through the API get real uuids.
 */

import { addDays, isScheduledOn, localDateIn } from "@/lib/habits/schedule";
import type {
  AppState,
  HabitCompletion,
  IsoDate,
  Profile,
  UserHabit,
  Weekday,
} from "@/lib/types";

export const MOCK_USER_ID = "00000000-0000-4000-8000-000000000001";

/** §7.2's own example timezone. Changeable from Settings. */
export const MOCK_TIMEZONE = "Asia/Riyadh";

const EVERY_DAY: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

type SeedHabit = {
  id: string;
  preset_slug: string | null;
  title: string;
  days_of_week: Weekday[];
  reminder_time: string | null;
  /** How many days before today the habit was created. */
  startedDaysAgo: number;
  /** How many days before today it was archived, if it was. */
  archivedDaysAgo?: number;
  /** Which of its elapsed occurrences were completed. */
  completions: "all" | "all-but-today" | "skip-3-days-ago" | "miss-latest" | "none";
};

const SEED_HABITS: SeedHabit[] = [
  {
    id: "hab_quran",
    preset_slug: "quran",
    title: "Read Qur'an",
    days_of_week: EVERY_DAY,
    reminder_time: "06:30",
    startedDaysAgo: 40,
    completions: "all-but-today",
  },
  {
    id: "hab_adhkar_morning",
    preset_slug: "adhkar-morning",
    title: "Morning Adhkar",
    days_of_week: EVERY_DAY,
    reminder_time: "07:00",
    startedDaysAgo: 20,
    // Completed today already, with one miss three days back — so the card
    // shows a completed state on first load and the streak has been reset.
    completions: "skip-3-days-ago",
  },
  {
    id: "hab_adhkar_evening",
    preset_slug: "adhkar-evening",
    title: "Evening Adhkar",
    days_of_week: EVERY_DAY,
    reminder_time: null,
    startedDaysAgo: 10,
    completions: "all-but-today",
  },
  {
    id: "hab_kahf",
    preset_slug: "kahf",
    title: "Read Surah Al-Kahf",
    days_of_week: [5],
    reminder_time: "17:00",
    startedDaysAgo: 60,
    // §7.10: "A habit scheduled only on Fridays can build a weekly streak."
    completions: "all-but-today",
  },
  {
    id: "hab_fast_mon_thu",
    preset_slug: "fast-mon-thu",
    title: "Fast Monday & Thursday",
    days_of_week: [1, 4],
    reminder_time: null,
    startedDaysAgo: 30,
    completions: "miss-latest",
  },
  {
    id: "hab_istighfar",
    preset_slug: null,
    title: "Istighfar 100×",
    days_of_week: EVERY_DAY,
    reminder_time: "21:00",
    // Created today: nothing has elapsed yet, so its rate renders `—` (§7.10).
    startedDaysAgo: 0,
    completions: "none",
  },
  {
    id: "hab_parents",
    preset_slug: null,
    title: "Call my parents",
    days_of_week: [3],
    reminder_time: "19:30",
    startedDaysAgo: 15,
    archivedDaysAgo: 3,
    completions: "all",
  },
];

const DAY_MS = 86_400_000;

/** An instant that lands mid-morning on the given local date in the seed zone. */
function instantOn(date: IsoDate, hour = 9): string {
  return new Date(`${date}T${String(hour).padStart(2, "0")}:00:00Z`).toISOString();
}

/** Every date on which the habit has an occurrence, from start through today. */
function occurrencesThrough(
  habit: Pick<UserHabit, "days_of_week" | "start_date" | "archived_at">,
  today: IsoDate,
  timezone: string,
): IsoDate[] {
  const dates: IsoDate[] = [];
  let date = habit.start_date;
  while (date <= today) {
    if (isScheduledOn(habit, date, timezone)) dates.push(date);
    date = addDays(date, 1);
  }
  return dates;
}

function selectCompleted(
  rule: SeedHabit["completions"],
  occurrences: IsoDate[],
  today: IsoDate,
): IsoDate[] {
  switch (rule) {
    case "none":
      return [];
    case "all":
      return occurrences;
    case "all-but-today":
      return occurrences.filter((date) => date !== today);
    case "skip-3-days-ago": {
      const gap = addDays(today, -3);
      return occurrences.filter((date) => date !== gap);
    }
    case "miss-latest": {
      // Drop the most recent *elapsed* occurrence, so the streak reads 0.
      const elapsed = occurrences.filter((date) => date !== today);
      const missed = elapsed[elapsed.length - 1];
      return occurrences.filter((date) => date !== missed && date !== today);
    }
  }
}

export function seedState(now: Date = new Date()): AppState {
  const timezone = MOCK_TIMEZONE;
  const today = localDateIn(timezone, now);

  const profile: Profile = {
    user_id: MOCK_USER_ID,
    locale: "en",
    timezone,
    onboarding_completed: true,
    created_at: new Date(now.getTime() - 60 * DAY_MS).toISOString(),
    updated_at: now.toISOString(),
  };

  const habits: UserHabit[] = [];
  const completions: HabitCompletion[] = [];

  for (const seed of SEED_HABITS) {
    const createdAt = new Date(now.getTime() - seed.startedDaysAgo * DAY_MS);
    const archivedAt =
      seed.archivedDaysAgo === undefined
        ? null
        : new Date(now.getTime() - seed.archivedDaysAgo * DAY_MS).toISOString();

    const habit: UserHabit = {
      id: seed.id,
      user_id: MOCK_USER_ID,
      preset_slug: seed.preset_slug,
      title: seed.title,
      days_of_week: seed.days_of_week,
      reminder_time: seed.reminder_time,
      // Written once from the profile timezone, then never recomputed (§10.3).
      start_date: localDateIn(timezone, createdAt),
      created_at: createdAt.toISOString(),
      updated_at: createdAt.toISOString(),
      archived_at: archivedAt,
    };
    habits.push(habit);

    const occurrences = occurrencesThrough(habit, today, timezone);
    for (const date of selectCompleted(seed.completions, occurrences, today)) {
      completions.push({
        id: `cmp_${seed.id}_${date}`,
        user_id: MOCK_USER_ID,
        habit_id: habit.id,
        occurrence_date: date,
        completed_at: instantOn(date),
        timezone_at_completion: timezone,
      });
    }
  }

  return { profile, habits, completions };
}
