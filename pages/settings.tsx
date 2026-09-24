import Head from "next/head";
import { useMemo, useState } from "react";

import { useAppData } from "@/components/data/AppDataProvider";
import { SettingsRow } from "@/components/settings/SettingsRow";
import { Button } from "@/components/ui/Button";
import { CONTROL_CLASS } from "@/components/ui/Field";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { useNotificationPermission } from "@/hooks/useNotificationPermission";
import { SIGN_IN_PATH, withAuth } from "@/lib/auth/guard";
import { signOut } from "@/lib/auth/session";
import {
  REMINDER_LIMITATION,
  requestPermission,
  type PermissionState,
} from "@/lib/notifications";
import type { Locale } from "@/lib/types";
import { version } from "@/package.json";

/**
 * §8: "Settings contains exactly: Language, Timezone, Notification permission
 * state with an Enable Notifications action, Sign out."
 *
 * Exactly those four. The demo-data reset lives in the app shell instead,
 * because it is scaffolding rather than a product setting, and there is no
 * onboarding reset in v1.
 */
export default function SettingsPage() {
  const { status, error, profile, timezone, updateProfile, refetch } =
    useAppData();

  const permission = useNotificationPermission();
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // Both controls are driven off the saved profile, so a rejected write
  // snaps them back to the old value. Saying nothing would look like the
  // choice simply did not take.
  const [saveError, setSaveError] = useState<string | null>(null);

  const timezones = useMemo(() => listTimezones(), []);

  async function change(patch: { locale?: Locale; timezone?: string }) {
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile(patch);
    } catch (cause) {
      // §7.2/§13 make the saved timezone the sole authority on what "today"
      // means, so a silent failure here is the worst one in the app.
      setSaveError(
        cause instanceof Error ? cause.message : "That setting could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      // Navigate even if the revoke call failed — auth-js has already dropped
      // the local session, so a screen that still looks signed in is worse.
      //
      // A full document navigation rather than a router push: it is the only
      // thing that clears everything the session left behind — the provider's
      // module-level write counters, a focus refetch already in flight that
      // would otherwise land as an authorization error, the cached browser
      // client, and, once §12 exists, every scheduled reminder timer (§7.9).
      window.location.assign(SIGN_IN_PATH);
    }
  }

  return (
    <>
      <Head>
        <title>Settings · MuslimHabits</title>
      </Head>

      <header>
        <h1 className="text-3xl text-cream md:text-4xl">Settings</h1>
      </header>

      {status === "loading" ? (
        <LoadingState label="Loading settings…" />
      ) : status === "error" || !profile ? (
        <ErrorState message={error ?? "Something went wrong."} onRetry={refetch} />
      ) : (
        <section className="mt-10">
          {saveError ? (
            <p role="alert" className="mb-6 text-sm text-clay-soft">
              {saveError}
            </p>
          ) : null}

          <SettingsRow
            label="Language"
            description="Arabic is not translated yet, so choosing it saves the preference without changing the interface."
            control={
              <select
                aria-label="Language"
                value={profile.locale}
                disabled={saving}
                onChange={(event) =>
                  void change({ locale: event.target.value as Locale })
                }
                className={CONTROL_CLASS}
              >
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            }
          />

          <SettingsRow
            label="Timezone"
            description="Decides which day a habit counts for. Changing it affects future days only — dates already recorded stay as they were."
            control={
              <select
                aria-label="Timezone"
                value={timezone}
                disabled={saving}
                onChange={(event) =>
                  void change({ timezone: event.target.value })
                }
                className={CONTROL_CLASS}
              >
                {timezones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            }
          />

          <SettingsRow
            label="Notifications"
            description={<NotificationDescription state={permission} />}
            control={
              <NotificationControl
                state={permission}
                onRequest={() => void requestPermission()}
              />
            }
          />

          <SettingsRow
            label="Sign out"
            description="You will need your email and password to sign back in."
            control={
              <Button
                variant="secondary"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </Button>
            }
          />
        </section>
      )}

      <p className="mt-10 text-sm text-muted">Version {version}</p>
    </>
  );
}

function NotificationDescription({ state }: { state: PermissionState }) {
  switch (state) {
    case "unsupported":
      return <>This browser does not support notifications.</>;
    case "granted":
      return <>Allowed. {REMINDER_LIMITATION}</>;
    case "denied":
      // §7.9: explain that permission must be changed from browser settings,
      // and do not prompt again.
      return (
        <>
          Blocked. To turn reminders back on, allow notifications for this site
          in your browser settings.
        </>
      );
    default:
      return <>{REMINDER_LIMITATION}</>;
  }
}

function NotificationControl({
  state,
  onRequest,
}: {
  state: PermissionState;
  onRequest: () => void;
}) {
  if (state === "not-requested") {
    return <Button onClick={onRequest}>Enable notifications</Button>;
  }

  const label =
    state === "granted" ? "Allowed" : state === "denied" ? "Blocked" : "Unavailable";

  return <span className="text-sm text-muted">{label}</span>;
}

/**
 * §7.2 asks for a native `<select>` populated by `Intl.supportedValuesOf`,
 * "which gives type-to-search for free and needs no custom combobox".
 */
function listTimezones(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC", "Asia/Riyadh", "Europe/London", "America/New_York"];
  }
}

/** §7.1: only the authentication pages are public. */
export const getServerSideProps = withAuth();
