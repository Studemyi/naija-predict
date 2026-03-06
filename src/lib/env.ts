/**
 * Central env validation. Throws on first use if required vars are missing,
 * so integration failures are caught early with clear messages.
 */

export function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (value == null || value.trim() === "") {
    throw new Error(`Missing required env: ${key}`);
  }
  return value;
}

export function getSupabaseUrl(): string {
  return getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
}

export function getSupabaseServiceKey(): string {
  return getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");
}

/** Paystack secret key (for API calls and optionally webhook verification). */
export function getPaystackSecretKey(): string {
  return getRequiredEnv("PAYSTACK_SECRET_KEY");
}

/** Paystack webhook secret if set; otherwise undefined (webhook can fall back to PAYSTACK_SECRET_KEY). */
export function getPaystackWebhookSecret(): string | undefined {
  return process.env.PAYSTACK_WEBHOOK_SECRET?.trim() || undefined;
}
