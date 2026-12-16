import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Accounts, reports and the business dashboard need Supabase; without it those pages say so. */
export function isSupabaseConfigured(): boolean {
  return !!(url() && publishableKey() && secretKey());
}

/**
 * Client acting as the signed-in person (their session cookie), so Row Level Security applies.
 * In Server Components cookies can't be written; the proxy refreshes the session instead.
 */
export async function userClient(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(url()!, publishableKey()!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy has already refreshed the cookies.
        }
      },
    },
  });
}

let anon: SupabaseClient | null = null;

/** Client with the publishable key and no session: public data only (RLS as `anon`). Safe inside "use cache". */
export function publicClient(): SupabaseClient {
  anon ??= createClient(url()!, publishableKey()!, { auth: { persistSession: false, autoRefreshToken: false } });
  return anon;
}

let admin: SupabaseClient | null = null;

/**
 * Server-only client with the secret key. Bypasses Row Level Security: call it only after the server has
 * checked who is asking (see lib/auth.ts), never with input that decides whose data is touched.
 */
export function adminClient(): SupabaseClient {
  admin ??= createClient(url()!, secretKey()!, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}
