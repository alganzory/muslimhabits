import { scheduleSummary } from "@/lib/habits/format";
import { PRESETS, type Preset } from "@/lib/presets";

/**
 * §7.5: the preset section displays all presets; selecting one opens the habit
 * form with the preset title in the user's current locale copied into the title
 * field, the default weekdays, and no reminder.
 *
 * §7.11: preset titles and descriptions are translated *here*, read live from
 * the constant. Once a habit exists its title is a stored string and is shown
 * exactly as saved — this is the last point at which locale matters.
 */
export function PresetPicker({
  onSelect,
}: {
  onSelect: (preset: Preset) => void;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {PRESETS.map((preset) => (
        <li key={preset.slug}>
          <button
            type="button"
            onClick={() => onSelect(preset)}
            className="flex h-full w-full flex-col items-start rounded-card border border-border-soft bg-surface px-5 py-4 text-start transition-colors hover:border-clay hover:bg-surface-hover"
          >
            <span className="font-display text-lg text-cream">
              {preset.titleEn}
            </span>
            {preset.descriptionEn ? (
              <span className="mt-1 text-sm text-muted">
                {preset.descriptionEn}
              </span>
            ) : null}
            <span className="mt-3 text-xs uppercase tracking-[0.08em] text-muted">
              {scheduleSummary(preset.daysOfWeek)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
