import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps the Supabase session fresh: when the access token is near expiry, the refresh happens here, where
 * the new cookies can still be written to the response. Server Components can't write cookies.
 * This is not an access check; pages and actions verify the user themselves (lib/auth.ts).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // No Supabase, or nobody signed in: nothing to refresh.
  if (!url || !key || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  // Verifies the token and refreshes it if needed (writes cookies through setAll above).
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    // Everything except the public business API (key auth, no cookies), Next internals and static files.
    "/((?!api/v1/|_next/static|_next/image|favicon.ico|zxing/|figma/|references/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|wasm|txt|xml)$).*)",
  ],
};
