import { useState, type FormEvent } from "react";

import { SchedulePicker } from "@/components/habits/SchedulePicker";
import { Button } from "@/components/ui/Button";
import { CONTROL_CLASS, Field, TextInput } from "@/components/ui/Field";
import { Toggle } from "@/components/ui/Toggle";
import {
  TITLE_MAX_LENGTH,
  validateHabitInput,
  type HabitFieldErrors,
  type HabitInput,
} from "@/lib/habits/validate";
import { ApiRequestError } from "@/lib/mock/api";
import {
  getPermissionState,
  REMINDER_LIMITATION,
  requestPermission,
} from "@/lib/notifications";
import type { Weekday } from "@/lib/types";

/**
 * Shared by Add Habit (§7.5) and Edit Habit (§7.6).
 *
 * Validation runs through the same `validateHabitInput` the API route uses, so
 * the form and the constraints behind it can never disagree — §7.5 notes each
 * rule is also a database `check`, because clients write habit rows directly.
 *
 * The reminder toggle is pure UI state. There is no `reminder_enabled` column:
 * a habit has a reminder when `reminder_time` is set, and switching the toggle
 * off simply writes null (§6.6, §10.3).
 *
 * Saving a habit with a reminder is the one moment (besides Settings) that may
 * lead to the browser's permission prompt. §9.5 puts an explanation and an
 * explicit Allow in front of it, so the form stays on screen after a save and
 * calls `onSaved` only once that step is over.
 */
export function HabitForm({
  initial,
  submitLabel,
  onSubmit,
  onSaved,
  onCancel,
  secondaryAction,
}: {
  initial: HabitInput;
  submitLabel: string;
  onSubmit: (input: HabitInput) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
  secondaryAction?: React.ReactNode;
}) {
  const [title, setTitle] = useState(initial.title);
  const [days, setDays] = useState<Weekday[]>(initial.days_of_week);
  const [reminderOn, setReminderOn] = useState(initial.reminder_time !== null);
  const [reminderTime, setReminderTime] = useState(initial.reminder_time ?? "");

  const [errors, setErrors] = useState<HabitFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [askingPermission, setAskingPermission] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const input = {
      title,
      days_of_week: days,
      reminder_time: reminderOn ? reminderTime : null,
    };

    const result = validateHabitInput(input);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);

    try {
      await onSubmit(result.value);
    } catch (cause) {
      if (cause instanceof ApiRequestError && cause.fields) {
        setErrors(cause.fields as HabitFieldErrors);
      }
      setFormError(
        cause instanceof Error ? cause.message : "The habit could not be saved.",
      );
      setSaving(false);
      return;
    }

    // §7.9: permission is requested only when the user saves a habit with a
    // reminder time, or asks for it explicitly in Settings. A denied
    // permission is never re-prompted.
    if (result.value.reminder_time && getPermissionState() === "not-requested") {
      setAskingPermission(true);
      return;
    }

    onSaved();
  }

  async function allowNotifications() {
    try {
      await requestPermission();
    } finally {
      onSaved();
    }
  }

  if (askingPermission) {
    return (
      <section
        aria-labelledby="permission-title"
        className="rounded-card border border-border bg-surface px-5 py-6"
      >
        <h2 id="permission-title" className="font-display text-xl text-cream">
          Saved. Allow notifications for reminders?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Reminders need your browser&apos;s permission, which it will ask for
          next. {REMINDER_LIMITATION}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onSaved}>
            Not now
          </Button>
          <Button onClick={() => void allowNotifications()} autoFocus>
            Allow notifications
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
      <Field
        label="Title"
        error={errors.title}
        hint={`Up to ${TITLE_MAX_LENGTH} characters.`}
      >
        {(fieldProps) => (
          <TextInput
            {...fieldProps}
            value={title}
            maxLength={TITLE_MAX_LENGTH}
            placeholder="What do you want to keep up?"
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
        )}
      </Field>

      <SchedulePicker
        days={days}
        onChange={setDays}
        error={errors.days_of_week}
      />

      <div className="flex flex-col gap-4">
        <Toggle
          checked={reminderOn}
          onChange={(next) => {
            setReminderOn(next);
            if (!next) setReminderTime("");
          }}
          label="Remind me"
          description={REMINDER_LIMITATION}
        />

        {reminderOn ? (
          <Field label="Reminder time" error={errors.reminder_time}>
            {(fieldProps) => (
              <input
                {...fieldProps}
                type="time"
                value={reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                className={`${CONTROL_CLASS} max-w-40 tabular-nums`}
              />
            )}
          </Field>
        ) : null}
      </div>

      {formError ? (
        <p role="alert" className="text-sm text-clay-soft">
          {formError}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t border-border-soft pt-6">
        <div>{secondaryAction}</div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
