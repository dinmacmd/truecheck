import "server-only";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import type { ScanResult } from "@/lib/domain/agriscan";
import { adminClient } from "@/lib/supabase/server";

export interface Scan {
  id: string;
  user_id: string | null;
  crop: string;
  photos: string[];
  result: ScanResult;
  created_at: string;
}

/**
 * A scan opens for the person who made it. Scans made without an account have no owner and open for anyone
 * with the link (an unguessable id), like a check result.
 */
export async function loadScan(id: string): Promise<{ scan: Scan; isOwner: boolean }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await adminClient().from("agriscans").select("id, user_id, crop, photos, result, created_at").eq("id", id).maybeSingle<Scan>();
  if (!data) notFound();
  const user = await getSessionUser();
  if (data.user_id && data.user_id !== user?.id) notFound();
  return { scan: data, isOwner: !!user && data.user_id === user.id };
}
