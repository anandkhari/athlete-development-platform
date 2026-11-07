import { createBrowserClient } from "@supabase/ssr";

let supabaseClientInstance = null;

/**
 * Returns a singleton instance of the Supabase browser client.
 * Reuses the existing connection across all components.
 */
export function getSupabaseBrowserClient() {
  if (typeof window === "undefined") {
    // Return fresh instance during server render if invoked
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  if (!supabaseClientInstance) {
    supabaseClientInstance = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  return supabaseClientInstance;
}

export const supabase = getSupabaseBrowserClient();
