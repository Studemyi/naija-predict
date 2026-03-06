import { REDIRECT_AFTER_AUTH } from "@/lib/authRedirects";

type LoginResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Shared helper to perform email/password login via the server-side API route.
 * Keeps error mapping and request shape consistent across login UIs.
 */
export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<LoginResult> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: email.trim(), password }),
    });

    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    if (!res.ok) {
      return {
        ok: false,
        error: data?.error ?? "Login failed. Please try again.",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Login failed. Please check your connection and try again.",
    };
  }
}

export function redirectAfterAuth() {
  // Full page redirect so the server receives the new session cookies
  window.location.href = REDIRECT_AFTER_AUTH;
}

