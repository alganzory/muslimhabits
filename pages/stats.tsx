import Head from "next/head";
import { useMemo } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { DailyBars } from "@/components/stats/DailyBars";
import { HabitStatsCard } from "@/components/stats/HabitStatsCard";
import { StatsOverview } from "@/components/stats/StatsOverview";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { withAuth } from "@/lib/auth/guard";
import { datesFor, isActive, sortForToday } from "@/lib/habits/schedule";

/**
 * §7.10. Current and longest streak for every habit, with its thirty-day rate
 * and calendar. Above them, the same numbers summed across habits and the last
 * two weeks day by day. Archived habits keep their history (§7.7), so they are
 * listed beneath the active ones.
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

          {active.length === 0 ? (
            <section className="mt-10">
              <EmptyState
                message="Add a habit to start building a streak."
                action={<LinkButton href="/habits/new">Add habit</LinkButton>}
              />
            </section>
          ) : (
            <>
              <section className="mt-8" aria-label="Overview">
                <StatsOverview
                  habits={habits}
                  completionDates={completionDates}
                  today={today}
                  timezone={timezone}
                />
              </section>

              <section className="mt-3 rounded-card border border-border-soft bg-surface px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className={LABEL}>Last 14 days</h2>
                  <p aria-hidden="true" className="flex items-center gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-pill bg-sage" />
                      Done
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-pill bg-border-soft" />
                      Due
                    </span>
                  </p>
                </div>
                <div className="mt-4">
                  <DailyBars
                    habits={habits}
                    completionDates={completionDates}
                    today={today}
                    timezone={timezone}
                  />
                </div>
              </section>

              <section className="mt-10">
                <h2 className={LABEL}>Habits</h2>
                <ul className="mt-3 grid gap-3">
                  {active.map((habit) => (
                    <HabitStatsCard
                      key={habit.id}
                      habit={habit}
                      completedDates={datesFor(completionDates, habit.id)}
                      today={today}
                      timezone={timezone}
                    />
                  ))}
                </ul>
              </section>
            </>
          )}

          {archived.length > 0 ? (
            <section className="mt-10">
              <h2 className={LABEL}>Archived</h2>
              <ul className="mt-3 grid gap-3">
                {archived.map((habit) => (
                  <HabitStatsCard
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

/** The small uppercase section label (ui-conventions). */
const LABEL =
  "font-body text-xs font-medium uppercase tracking-[0.08em] text-muted";

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
