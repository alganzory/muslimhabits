import Head from "next/head";
import { useMemo } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { StreakCard } from "@/components/stats/StreakCard";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { withAuth } from "@/lib/auth/guard";
import { datesFor, isActive, sortForToday } from "@/lib/habits/schedule";

/**
 * §7.10. Current and longest streak for every habit. Archived habits keep
 * their history (§7.7), so they are listed beneath the active ones.
 */
export default function StatsPage() {
  const { status, error, habits, today, timezone, completionDates, refetch } =
    useAppData();

  const active = useMemo(
    () => sortForToday(habits.filter(isActive)),
    [habits],
  );
  const archived = useMemo(
    () => habits.filter((habit) => !isActive(habit)),
    [habits],
  );

  return (
    <>
      <Head>
        <title>Stats · MuslimHabits</title>
      </Head>

      {status === "loading" ? (
        <LoadingState label="Loading stats…" />
      ) : status === "error" ? (
        <ErrorState message={error ?? "Something went wrong."} onRetry={refetch} />
      ) : (
        <>
          <header className="flex items-center justify-between gap-4">
            <h1 className="text-3xl text-cream md:text-4xl">Stats</h1>
          </header>

          <section className="mt-10">
            {active.length === 0 ? (
              <EmptyState
                message="Add a habit to start building a streak."
                action={<LinkButton href="/habits/new">Add habit</LinkButton>}
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {active.map((habit) => (
                  <StreakCard
                    key={habit.id}
                    habit={habit}
                    completedDates={datesFor(completionDates, habit.id)}
                    today={today}
                    timezone={timezone}
                  />
                ))}
              </ul>
            )}
          </section>

          {archived.length > 0 ? (
            <section className="mt-10">
              <h2 className="font-body text-xs font-medium uppercase tracking-[0.08em] text-muted">
                Archived
              </h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {archived.map((habit) => (
                  <StreakCard
                    key={habit.id}
                    habit={habit}
                    completedDates={datesFor(completionDates, habit.id)}
                    today={today}
                    timezone={timezone}
                    archived
                  />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </>
  );
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
