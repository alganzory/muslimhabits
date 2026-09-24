import Head from "next/head";
import { useMemo } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { HabitCard } from "@/components/today/HabitCard";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { withAuth } from "@/lib/auth/guard";
import { formatHijriDate, formatLocalDate } from "@/lib/habits/format";
import {
  datesFor,
  isActive,
  isScheduledOn,
  sortForToday,
} from "@/lib/habits/schedule";

/**
 * The main application screen (§7.3).
 *
 * It shows the current localized date, how many habits are done, how many are
 * due, the habits scheduled for the current local date, and an Add Habit
 * action. Ordering is automatic — reminder time, then habits without one, then
 * oldest first — and there is no manual reordering in v1.
 *
 * "Today" is the profile timezone's date, supplied by the provider. This screen
 * never asks the browser what day it is.
 */
export default function TodayPage() {
  const {
    status,
    error,
    habits,
    completions,
    today,
    timezone,
    completionDates,
    completeHabit,
    refetch,
  } = useAppData();

  const active = useMemo(() => habits.filter(isActive), [habits]);

  const dueToday = useMemo(
    () =>
      sortForToday(
        active.filter((habit) => isScheduledOn(habit, today, timezone)),
      ),
    [active, today, timezone],
  );

  const completedToday = useMemo(() => {
    const byHabit = new Map<string, (typeof completions)[number]>();
    for (const completion of completions) {
      if (completion.occurrence_date === today) {
        byHabit.set(completion.habit_id, completion);
      }
    }
    return byHabit;
  }, [completions, today]);

  const hijriDate = useMemo(() => formatHijriDate(today, "en"), [today]);

  const doneCount = dueToday.filter((habit) =>
    completedToday.has(habit.id),
  ).length;

  return (
    <>
      <Head>
        <title>Today · MuslimHabits</title>
      </Head>

      {status === "loading" ? (
        <LoadingState label="Loading today…" />
      ) : status === "error" ? (
        <ErrorState message={error ?? "Something went wrong."} onRetry={refetch} />
      ) : (
        <>
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-muted">
                Today
              </p>
              <h1 className="mt-2 text-2xl text-cream sm:text-3xl md:text-4xl">
                {formatLocalDate(today, "en", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h1>
              {hijriDate && (
                <p className="mt-1 text-sm text-muted">{hijriDate}</p>
              )}
              <p className="mt-3 text-sm text-muted tabular-nums">
                {dueToday.length === 0
                  ? "Nothing due"
                  : `${doneCount} of ${dueToday.length} done`}
              </p>
              {dueToday.length > 0 && doneCount === dueToday.length && (
                <p role="status" className="mt-1 text-sm text-sage-soft">
                  All done for today
                </p>
              )}
            </div>

            <LinkButton href="/habits/new" size="sm" variant="secondary">
              Add habit
            </LinkButton>
          </header>

          <section className="mt-10">
            {active.length === 0 ? (
              <EmptyState
                message="You have not added any habits yet."
                action={<LinkButton href="/habits/new">Add habit</LinkButton>}
              />
            ) : dueToday.length === 0 ? (
              <EmptyState message="No habits are scheduled for today." />
            ) : (
              <ul className="flex flex-col gap-3">
                {dueToday.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    completion={completedToday.get(habit.id)}
                    completedDates={datesFor(completionDates, habit.id)}
                    today={today}
                    timezone={timezone}
                    onComplete={completeHabit}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
