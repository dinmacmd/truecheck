/**
 * Makes an existing TrueCheck account a moderator (the /admin area), or removes that.
 *
 *   npm run admin:grant -- person@example.com
 *   npm run admin:grant -- person@example.com --revoke
 *
 * The person must have signed up first.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const email = process.argv[2]?.trim().toLowerCase();
const revoke = process.argv.includes("--revoke");
if (!email || !email.includes("@")) {
  console.error("Usage: npm run admin:grant -- person@example.com [--revoke]");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let userId: string | null = null;
for (let page = 1; !userId; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error(`listUsers: ${error.message}`);
  userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
  if (data.users.length < 1000) break;
}
if (!userId) {
  console.error(`No account for ${email}. Sign up in the app first.`);
  process.exit(1);
}
const { error } = await db.from("profiles").update({ is_admin: !revoke }).eq("id", userId);
if (error) throw new Error(`profiles: ${error.message}`);
console.log(revoke ? `${email} is no longer an admin.` : `${email} is now an admin. Open /admin after signing in.`);
