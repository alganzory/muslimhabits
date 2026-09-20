import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { HabitForm } from "@/components/habits/HabitForm";
import { PresetPicker } from "@/components/habits/PresetPicker";
import { withAuth } from "@/lib/auth/guard";
import { EVERY_DAY } from "@/lib/habits/format";
import type { HabitInput } from "@/lib/habits/validate";
import type { Preset } from "@/lib/presets";

/**
 * Add Habit — §7.5. Two sections: presets, and a custom habit.
 *
 * A preset habit is not a live reference to its preset. The title is copied
 * into the form as a plain string and `preset_slug` rides along for provenance
 * only; editing the habit later never touches the preset, and switching
 * language never retranslates the saved title (§7.6, §7.11).
 *
 * Duplicate titles are allowed, as is adding the same preset more than once.
 */
type Choice =
  | { kind: "none" }
  | { kind: "preset"; preset: Preset }
  | { kind: "custom" };

export default function NewHabitPage() {
  const router = useRouter();
  const { createHabit } = useAppData();
  const [choice, setChoice] = useState<Choice>({ kind: "none" });

  const initial: HabitInput =
    choice.kind === "preset"
      ? {
          title: choice.preset.titleEn,
          days_of_week: [...choice.preset.daysOfWeek],
          // Preset reminder times are disabled by default (§6.2).
          reminder_time: null,
        }
      : { title: "", days_of_week: [...EVERY_DAY], reminder_time: null };

  async function save(input: HabitInput) {
    await createHabit({
      ...input,
      preset_slug: choice.kind === "preset" ? choice.preset.slug : null,
    });
  }

  return (
    <>
      <Head>
        <title>Add habit · MuslimHabits</title>
      </Head>

      <header>
        <Link
          href="/habits"
          className="text-sm text-muted transition-colors hover:text-cream"
        >
          ← Habits
        </Link>
        <h1 className="mt-4 text-3xl text-cream md:text-4xl">Add a habit</h1>
      </header>

      {choice.kind === "none" ? (
        <>
          <section className="mt-10">
            <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              Start from a preset
            </h2>
            <div className="mt-4">
              <PresetPicker
                onSelect={(preset) => setChoice({ kind: "preset", preset })}
              />
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              Or write your own
            </h2>
            <button
              type="button"
              onClick={() => setChoice({ kind: "custom" })}
              className="mt-4 w-full rounded-card border border-dashed border-border px-5 py-6 text-start transition-colors hover:border-clay hover:bg-surface"
            >
              <span className="font-display text-lg text-cream">
                Custom habit
              </span>
              <span className="mt-1 block text-sm text-muted">
                Choose your own title, days, and reminder.
              </span>
            </button>
          </section>
        </>
      ) : (
        <section className="mt-10">
          <button
            type="button"
            onClick={() => setChoice({ kind: "none" })}
            className="mb-6 text-sm text-muted transition-colors hover:text-cream"
          >
            ← Choose something else
          </button>

          <HabitForm
            // Remounts when the choice changes so the prefilled values reset.
            key={choice.kind === "preset" ? choice.preset.slug : "custom"}
            initial={initial}
            submitLabel="Add habit"
            onSubmit={save}
            onSaved={() => void router.push("/habits")}
            onCancel={() => void router.push("/habits")}
          />
        </section>
      )}
    </>
  );
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
