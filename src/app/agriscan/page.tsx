import { ChevronRight, Sprout, Sun } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Page } from "@/components/layout/AppShell";
import { getSessionUser } from "@/lib/auth";
import { CONFIDENCE_LABEL, scanVerdict, type ScanResult } from "@/lib/domain/agriscan";
import { formatDate } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import { ScanForm } from "./ScanForm";

/* Figma: C-D20 · AgriScan home and crop (69:2814), C-M30, C-M31 */

export const metadata: Metadata = { title: "AgriScan · TrueCheck" };

export default function AgriScanPage() {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <p className="label-mono flex items-center gap-2 text-brand-secondary">
            <Sprout size={14} aria-hidden /> AgriScan
          </p>
          <h1 className="text-[32px] leading-10 tracking-[-1.6px] text-text-primary md:text-[44px] md:leading-[52px] md:tracking-[-2.6px]">What&apos;s wrong with my crop?</h1>
          <p className="text-base leading-6 text-text-secondary">Photograph a sick leaf. We&apos;ll suggest what it might be and what you can do. It&apos;s a guide, not a diagnosis.</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label="New scan" className="rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-7">
            <Suspense fallback={<ScanForm signedIn={false} />}>
              <Form />
            </Suspense>
          </section>
          <aside className="flex flex-col gap-4">
            <Suspense fallback={null}>
              <RecentScans />
            </Suspense>
            <section aria-labelledby="tips" className="flex flex-col gap-3 rounded-3xl bg-gradient-to-br from-[#eef6dc] to-[#e0edcc] p-5">
              <h2 id="tips" className="flex items-center gap-2 text-base leading-6 font-semibold text-text-primary">
                <Sun size={18} aria-hidden /> For the best result
              </h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-5 text-text-primary">
                <li>One leaf, filling most of the photo</li>
                <li>Daylight, out of direct sun</li>
                <li>Both sides of the leaf, plus one of the whole plant</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </Page>
  );
}

async function Form() {
  return <ScanForm signedIn={!!(await getSessionUser())} />;
}

async function RecentScans() {
  const user = await getSessionUser();
  if (!user) return null;
  const { data } = await (await userClient()).from("agriscans").select("id, crop, result, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5);
  const scans = (data ?? []) as { id: string; crop: string; result: ScanResult; created_at: string }[];
  if (!scans.length) return null;
  return (
    <section aria-labelledby="recent" className="flex flex-col gap-2 rounded-3xl bg-bg-surface p-5 shadow-elevation-1">
      <h2 id="recent" className="pb-1 text-base leading-6 font-semibold text-text-primary">
        Your recent scans
      </h2>
      <ul className="flex flex-col gap-1">
        {scans.map((s) => {
          const v = scanVerdict(s.result);
          const line =
            v === "likely" && s.result.likely
              ? `${CONFIDENCE_LABEL[s.result.likely.confidence]}: ${s.result.likely.name}`
              : v === "healthy"
                ? "Looks healthy"
                : v === "photo_problem"
                  ? "Photo couldn't be used"
                  : v === "wrong_crop"
                    ? "Didn't look like this crop"
                    : "No confident match";
          return (
            <li key={s.id}>
              <Link href={`/agriscan/${s.id}`} className="flex items-center gap-3 rounded-2xl p-2.5 hover:bg-bg-subtle">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm leading-5 font-semibold text-text-primary">{s.crop}</span>
                  <span className="truncate text-xs leading-4 text-text-secondary">
                    {line} · {formatDate(s.created_at, { year: false })}
                  </span>
                </span>
                <ChevronRight size={16} aria-hidden className="text-text-tertiary" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
