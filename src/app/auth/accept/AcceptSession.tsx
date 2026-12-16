"use client";

import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Links sent with the secret key (team invitations, sign-in links to existing users) put the session in the
 * URL hash, which never reaches the server. Store it as the usual session cookies, then continue.
 */
export function AcceptSession({ next }: { next: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Resolves to the next address, or null when the link carried no usable session.
    async function sessionFromHash(): Promise<string | null> {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      const type = hash.get("type");
      history.replaceState(null, "", window.location.pathname + window.location.search); // keep tokens out of history
      if (!access_token || !refresh_token) return null;
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error) return null;
      // Invited people have no password yet: they choose one, then continue.
      return type === "invite" ? `/reset-password?invited=1&next=${encodeURIComponent(next)}` : next;
    }
    sessionFromHash().then((to) => (to ? window.location.replace(to) : setFailed(true)));
  }, [next]);

  if (failed) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary">This link has run out</h1>
        <p className="text-base leading-6 text-text-secondary">Links in our emails work once and only for a while. Sign in, or ask your team for a new invitation.</p>
        <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center rounded-full bg-brand-primary px-6 font-semibold text-white">
          Sign in
        </Link>
      </div>
    );
  }
  return (
    <p role="status" className="text-base leading-6 text-text-secondary">
      Signing you in…
    </p>
  );
}
