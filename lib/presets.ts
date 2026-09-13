/**
 * Preset habits — SPECS.md §6.2 and §10.2.
 *
 * A TypeScript constant, not a database table: nothing about a preset is user
 * data, so there is no RLS policy, no seed migration, and no is-active state to
 * reconcile against habits already created from it. Presets change by deploy.
 *
 * Slugs are permanent. Renaming or reordering must never change an existing
 * habit — a habit copies the title as a plain string at creation and keeps
 * `preset_slug` for provenance only (§7.6).
 *
 * ── Arabic copy is deliberately blank ──────────────────────────────────────
 * SPECS.md §17 open item 1: "Preset titles, descriptions, and notification copy
 * are not yet written. These will be drafted for review rather than guessed at
 * — the terminology is religious and getting it slightly wrong is worse than
 * shipping late." The fields exist so the shape matches §10.2; nothing renders
 * them while the interface is English-only.
 */

import type { Weekday } from "@/lib/types";

export type Preset = {
  /** Permanent; stored on habits created from it. */
  slug: string;
  titleEn: string;
  titleAr: string;
  descriptionEn?: string;
  descriptionAr?: string;
  daysOfWeek: Weekday[];
};

const EVERY_DAY: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/**
 * The five presets in §6.2. The daily prayers are deliberately absent — five
 * cards a day crowds Today, and tracking them properly implies prayer times,
 * which are a stated non-goal (§17 open item 2).
 *
 * Reminder times are always off by default; the user may add one before saving.
 */
export const PRESETS: readonly Preset[] = [
  {
    slug: "quran",
    titleEn: "Read Qur'an",
    titleAr: "",
    descriptionEn: "A daily portion, however short.",
    daysOfWeek: EVERY_DAY,
  },
  {
    slug: "adhkar-morning",
    titleEn: "Morning Adhkar",
    titleAr: "",
    descriptionEn: "Remembrance after Fajr, before the day starts.",
    daysOfWeek: EVERY_DAY,
  },
  {
    slug: "adhkar-evening",
    titleEn: "Evening Adhkar",
    titleAr: "",
    descriptionEn: "Remembrance between Asr and Maghrib.",
    daysOfWeek: EVERY_DAY,
  },
  {
    slug: "kahf",
    titleEn: "Read Surah Al-Kahf",
    titleAr: "",
    descriptionEn: "The Friday reading.",
    daysOfWeek: [5],
  },
  {
    slug: "fast-mon-thu",
    titleEn: "Fast Monday & Thursday",
    titleAr: "",
    descriptionEn: "The twice-weekly voluntary fast.",
    daysOfWeek: [1, 4],
  },
] as const;

export function findPreset(slug: string): Preset | undefined {
  return PRESETS.find((preset) => preset.slug === slug);
}
