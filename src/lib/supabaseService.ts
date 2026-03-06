import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseUrl, getSupabaseServiceKey } from "@/lib/env";

let serviceClient: SupabaseClient | null = null;

/**
 * Supabase client with service role for server-only use (webhooks, cron, server-side reads without auth).
 * Use createSupabaseServerClient() for request-scoped auth (cookies).
 * Throws if env vars are missing.
 */
export function createSupabaseServiceClient(): SupabaseClient {
  if (serviceClient) return serviceClient;
  const url = getSupabaseUrl();
  const key = getSupabaseServiceKey();
  serviceClient = createClient(url, key, { auth: { persistSession: false } });
  return serviceClient;
}

/**
 * Returns service client when env is configured; otherwise null. Use in pages that optionally need service-role.
 */
export function getSupabaseServiceClientIfAvailable(): SupabaseClient | null {
  try {
    return createSupabaseServiceClient();
  } catch {
    return null;
  }
}
