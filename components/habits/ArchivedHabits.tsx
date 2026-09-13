import { Button } from "@/components/ui/Button";
import { formatShortDate } from "@/lib/habits/format";
import { localDateIn } from "@/lib/habits/schedule";
import type { UserHabit } from "@/lib/types";

/**
 * §7.8: archived habits are collapsed by default, and each shows its title, the
 * date it was archived, and a Restore action.
 *
 * There is no delete. §7.7: "Permanent deletion is not included in v1" — an
 * archived habit keeps its completion history, which is what makes restoring it
 * meaningful.
 */
export function ArchivedHabits({
  habits,
  timezone,
  onRestore,
}: {
  habits: UserHabit[];
  timezone: string;
  onRestore: (habit: UserHabit) => void;
}) {
  if (habits.length === 0) return null;

  return (
    <details className="mt-10 rounded-card border border-border-soft">
      <summary className="cursor-pointer list-none px-5 py-4 text-sm text-muted transition-colors hover:text-cream">
        Archived · {habits.length}
      </summary>

      <ul className="border-t border-border-soft">
        {habits.map((habit) => (
          <li
            key={habit.id}
            className="flex items-center justify-between gap-4 border-b border-border-soft px-5 py-3.5 last:border-b-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm text-cream">{habit.title}</p>
              <p className="mt-0.5 text-xs text-muted">
                Archived{" "}
                {habit.archived_at
                  ? formatShortDate(localDateIn(timezone, new Date(habit.archived_at)))
                  : "—"}
              </p>
            </div>

            <Button size="sm" variant="ghost" onClick={() => onRestore(habit)}>
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
