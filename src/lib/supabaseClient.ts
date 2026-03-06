import { createBrowserClient } from "@supabase/ssr";

function getSupabaseClientConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing Supabase env: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) in .env.local"
    );
  }
  return { url, key };
}

/**
 * Creates a Supabase client for use in browser/client components.
 * Uses @supabase/ssr so cookies match the server client and the session
 * is visible on the next request after sign-in/sign-up.
 */
export const createSupabaseBrowserClient = () => {
  const { url, key } = getSupabaseClientConfig();
  return createBrowserClient(url, key);
};

