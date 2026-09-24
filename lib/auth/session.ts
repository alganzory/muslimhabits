import {
  isAuthRetryableFetchError,
  type AuthError,
} from "@supabase/supabase-js";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * §7.1: email and password registration, login and logout. No Google, no
 * Apple, no magic links, no phone.
 *
 * The profile row is not created here and cannot be — it is inserted by the
 * `on_auth_user_created` trigger in the same transaction as the user, and
 * `profiles` has no insert policy for clients (§7.1, §11).
 */

export type AuthResult = { ok: true } | { ok: false; message: string };

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<AuthResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  return error ? { ok: false, message: authMessage(error) } : { ok: true };
}

export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<AuthResult> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) return { ok: false, message: authMessage(error) };

  // §7.1 does not require email verification, and this project's Supabase
  // settings have confirmation off, so a session comes back immediately. If
  // that setting is ever turned on, say so rather than redirecting to Today
  // and bouncing straight back to the sign-in screen.
  if (!data.session) {
    return {
      ok: false,
      message: "Check your inbox to confirm this address, then sign in.",
    };
  }

  return { ok: true };
}

/**
 * §7.1: "Password reset using Supabase's standard email flow."
 *
 * The browser client uses PKCE, so the code verifier is stored in a cookie
 * here and the emailed link only completes in this same browser — the
 * exchange happens in `/auth/reset-password`'s getServerSideProps. Supabase
 * answers the same way whether or not the address has an account, which keeps
 * this screen from revealing who is registered.
 */
export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });

  return error ? { ok: false, message: authMessage(error) } : { ok: true };
}

/** Sets a new password for the session the reset link started. */
export async function updatePassword(password: string): Promise<AuthResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.updateUser({ password });

  return error ? { ok: false, message: authMessage(error) } : { ok: true };
}

export async function signOut(): Promise<void> {
  await createSupabaseBrowserClient().auth.signOut();
}

function authMessage(error: AuthError): string {
  // The request never reached Supabase — no network, or NEXT_PUBLIC_SUPABASE_URL
  // points at a project that does not resolve. Either way the browser's raw
  // "Failed to fetch" tells the user nothing they can act on.
  if (isAuthRetryableFetchError(error)) {
    return "Could not reach the server. Check your connection and try again.";
  }

  switch (error.code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Confirm your email address before signing in.";
    case "user_already_exists":
    case "email_exists":
      return "That email already has an account. Sign in instead.";
    // Supabase names the requirement that was missed, which is more useful
    // than anything written here.
    case "weak_password":
      return error.message;
    case "same_password":
      return "Choose a password different from your current one.";
    case "session_not_found":
    case "session_expired":
      return "This reset link has expired. Request a new one.";
    case "validation_failed":
      return "Enter a valid email address.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
    default:
      return error.message;
  }
}
