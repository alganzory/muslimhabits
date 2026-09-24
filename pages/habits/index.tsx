import Head from "next/head";
import { useMemo, useState, useSyncExternalStore } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { ArchivedHabits } from "@/components/habits/ArchivedHabits";
import { HabitRow } from "@/components/habits/HabitRow";
import { LinkButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { withAuth } from "@/lib/auth/guard";
import { cx } from "@/lib/cx";
import { datesFor, isActive, sortForToday } from "@/lib/habits/schedule";
import type { UserHabit } from "@/lib/types";

type Layout = "list" | "grid";

// A per-browser display preference, not account data, so it stays out of
// `profiles`. Storage can be unavailable (private mode, blocked site data);
// the list is then simply the default every time.
const LAYOUT_KEY = "muslimhabits:habits-layout";

function readLayout(): Layout {
  if (chosenLayout) return chosenLayout;
  try {
    return localStorage.getItem(LAYOUT_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

// Kept in memory too, so the choice applies for this visit even when storage
// refuses the write.
let chosenLayout: Layout | null = null;
const layoutListeners = new Set<() => void>();

function writeLayout(layout: Layout) {
  chosenLayout = layout;
  try {
    localStorage.setItem(LAYOUT_KEY, layout);
  } catch {
    // Not remembered across visits.
  }
  layoutListeners.forEach((listener) => listener());
}

function subscribeLayout(listener: () => void) {
  layoutListeners.add(listener);
  return () => void layoutListeners.delete(listener);
}

/** §7.8. Active habits, then archived habits collapsed beneath them. */
export default function HabitsPage() {
  const {
    status,
    error,
    habits,
    today,
    timezone,
    completionDates,
    setArchived,
    refetch,
  } = useAppData();

  const [archiving, setArchiving] = useState<UserHabit | null>(null);
  // Archive and restore are the two actions with no form to report into,
  // so without this a rejected write closed the dialog and said nothing.
  const [actionError, setActionError] = useState<string | null>(null);

  // The server renders "list"; the stored choice takes over after hydration.
  const layout = useSyncExternalStore(
    subscribeLayout,
    readLayout,
    (): Layout => "list",
  );

  const active = useMemo(
    () => sortForToday(habits.filter(isActive)),
    [habits],
  );
  const archived = useMemo(
    () => habits.filter((habit) => !isActive(habit)),
    [habits],
  );

  async function confirmArchive() {
    if (!archiving) return;
    const habit = archiving;
    setArchiving(null);
    await archiveAction(habit, true, "That habit could not be archived.");
  }

  async function archiveAction(
    habit: UserHabit,
    archived: boolean,
    fallback: string,
  ) {
    setActionError(null);
    try {
      await setArchived(habit.id, archived);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : fallback);
    }
  }

  return (
    <>
      <Head>
        <title>Habits · MuslimHabits</title>
      </Head>

      {status === "loading" ? (
        <LoadingState label="Loading habits…" />
      ) : status === "error" ? (
        <ErrorState message={error ?? "Something went wrong."} onRetry={refetch} />
      ) : (
        <>
          <header className="flex items-center justify-between gap-4">
            <h1 className="text-3xl text-cream md:text-4xl">
              Habits
              {active.length > 0 ? (
                <span className="text-muted">
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                  {active.length}
                </span>
              ) : null}
            </h1>
            <div className="flex items-center gap-3">
              {active.length > 0 ? (
                <div
                  role="group"
                  aria-label="Layout"
                  className="flex rounded-control border border-border p-0.5"
                >
                  {(["list", "grid"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={layout === option}
                      onClick={() => writeLayout(option)}
                      className={cx(
                        "h-7 rounded-control px-3 text-[0.8125rem] font-medium transition-colors",
                        layout === option
                          ? "bg-surface-hover text-cream"
                          : "text-muted hover:text-cream",
                      )}
                    >
                      {option === "list" ? "List" : "Grid"}
                    </button>
                  ))}
                </div>
              ) : null}
              <LinkButton href="/habits/new" size="sm" variant="secondary">
                Add habit
              </LinkButton>
            </div>
          </header>

          {actionError ? (
            <p role="alert" className="mt-6 text-sm text-clay-soft">
              {actionError}
            </p>
          ) : null}

          <section className="mt-10">
            {active.length === 0 ? (
              <EmptyState
                message="You have not added any habits yet."
                action={<LinkButton href="/habits/new">Add habit</LinkButton>}
              />
            ) : (
              <ul
                className={cx(
                  "gap-3",
                  layout === "grid"
                    ? "grid sm:grid-cols-2"
                    : "flex flex-col",
                )}
              >
                {active.map((habit) => (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    completedDates={datesFor(completionDates, habit.id)}
                    today={today}
                    timezone={timezone}
                    onArchive={setArchiving}
                    layout={layout}
                  />
                ))}
              </ul>
            )}
          </section>

          <ArchivedHabits
            habits={archived}
            timezone={timezone}
            onRestore={(habit) =>
              void archiveAction(habit, false, "That habit could not be restored.")
            }
          />

          <ConfirmDialog
            open={archiving !== null}
            title={archiving ? `Archive “${archiving.title}”?` : ""}
            // §7.7's confirmation copy, verbatim.
            body="Archive this habit? Its previous completion history will be kept."
            confirmLabel="Archive"
            onConfirm={() => void confirmArchive()}
            onCancel={() => setArchiving(null)}
          />
        </>
      )}
    </>
  );
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
