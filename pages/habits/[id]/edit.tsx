import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { HabitForm } from "@/components/habits/HabitForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { withAuth } from "@/lib/auth/guard";
import { formatShortDate } from "@/lib/habits/format";
import { localDateIn } from "@/lib/habits/schedule";
import type { HabitInput } from "@/lib/habits/validate";

/**
 * Edit Habit — §7.6. Title, weekdays, reminder. Changes apply immediately and
 * existing completion records are never touched: removing today from a
 * schedule hides the habit from Today, but a completion already recorded for
 * today stays in history.
 *
 * §7.7 also allows archiving from here, not just from the Habits screen.
 */
export default function EditHabitPage() {
  const router = useRouter();
  const { status, error, habits, timezone, updateHabit, setArchived, refetch } =
    useAppData();

  const [confirmingArchive, setConfirmingArchive] = useState(false);

  const id = Array.isArray(router.query.id) ? router.query.id[0] : router.query.id;
  const habit = habits.find((candidate) => candidate.id === id);

  async function save(input: HabitInput) {
    if (!habit) return;
    await updateHabit(habit.id, input);
  }

  async function archive() {
    if (!habit) return;
    setConfirmingArchive(false);
    await setArchived(habit.id, true);
    await router.push("/habits");
  }

  return (
    <>
      <Head>
        <title>{habit ? `Edit ${habit.title}` : "Edit habit"} · MuslimHabits</title>
      </Head>

      <header>
        <Link
          href="/habits"
          className="text-sm text-muted transition-colors hover:text-cream"
        >
          ← Habits
        </Link>
        <h1 className="mt-4 text-3xl text-cream md:text-4xl">Edit habit</h1>
      </header>

      <section className="mt-10">
        {status === "loading" ? (
          <LoadingState label="Loading habit…" />
        ) : status === "error" ? (
          <ErrorState
            message={error ?? "Something went wrong."}
            onRetry={refetch}
          />
        ) : !habit ? (
          <EmptyState message="That habit no longer exists." />
        ) : (
          <>
            {habit.archived_at ? (
              <p className="mb-6 rounded-control border border-border bg-surface px-4 py-3 text-sm text-muted">
                Archived {formatShortDate(localDateIn(timezone, new Date(habit.archived_at)))}
                . Restore it from the Habits screen to see it on Today again.
              </p>
            ) : null}

            <HabitForm
              initial={{
                title: habit.title,
                days_of_week: habit.days_of_week,
                reminder_time: habit.reminder_time,
              }}
              submitLabel="Save changes"
              onSubmit={save}
              onSaved={() => void router.push("/habits")}
              onCancel={() => void router.push("/habits")}
              secondaryAction={
                habit.archived_at ? null : (
                  <button
                    type="button"
                    onClick={() => setConfirmingArchive(true)}
                    className="text-sm text-muted underline underline-offset-4 transition-colors hover:text-cream"
                  >
                    Archive habit
                  </button>
                )
              }
            />

            <p className="mt-6 text-xs leading-relaxed text-muted">
              Changing the schedule does not change anything already recorded. A
              habit you completed today stays completed even if you remove today
              from its days.
            </p>

            <ConfirmDialog
              open={confirmingArchive}
              title={`Archive “${habit.title}”?`}
              body="Archive this habit? Its previous completion history will be kept."
              confirmLabel="Archive"
              onConfirm={() => void archive()}
              onCancel={() => setConfirmingArchive(false)}
            />
          </>
        )}
      </section>
    </>
  );
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
