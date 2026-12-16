import { Camera, CircleHelp, Leaf, MessageCircle, Sprout, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BackLink, Page } from "@/components/layout/AppShell";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { CONFIDENCE_LABEL, scanVerdict, type ScanVerdict } from "@/lib/domain/agriscan";
import { formatDateTime } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { loadScan } from "./scan";

/* Figma: C-D21 · AgriScan diagnosis (69:3017), C-M34, C-M35 · No confident match, C-M32 · Leaf too far away */

export const metadata: Metadata = { title: "AgriScan result · TrueCheck" };

export default function AgriScanResultPage({ params }: PageProps<"/agriscan/[id]">) {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <BackLink href="/agriscan">AgriScan</BackLink>
        <Suspense fallback={<div aria-hidden className="h-[520px] rounded-3xl bg-bg-subtle" />}>
          <Result params={params} />
        </Suspense>
      </div>
    </Page>
  );
}

const HERO: Record<ScanVerdict, { tone: string; icon: typeof Leaf }> = {
  likely: { tone: "bg-suspicious-bg", icon: TriangleAlert },
  healthy: { tone: "bg-verified-bg", icon: Leaf },
  no_confident_match: { tone: "bg-bg-subtle", icon: CircleHelp },
  photo_problem: { tone: "bg-inconclusive-bg", icon: Camera },
  wrong_crop: { tone: "bg-inconclusive-bg", icon: CircleHelp },
};

async function Result({ params }: { params: PageProps<"/agriscan/[id]">["params"] }) {
  const { id } = await params;
  const { scan, isOwner } = await loadScan(id);
  const r = scan.result;
  const verdict = scanVerdict(r);
  const photos = isOwner ? await signedUrls("agriscan-photos", scan.photos) : [];
  const hero = HERO[verdict];
  const Icon = hero.icon;

  const headline: Record<ScanVerdict, string> = {
    likely: r.likely ? `${r.likely.confidence === "high" ? "Likely" : "Possibly"} ${r.likely.name.charAt(0).toLowerCase()}${r.likely.name.slice(1)}` : "",
    healthy: "We didn't see signs of a problem",
    no_confident_match: "We can't tell what this is",
    photo_problem: r.photo_problem ?? "We couldn't use these photos",
    wrong_crop: `This doesn't look like ${scan.crop.toLowerCase()}`,
  };
  const summary: Record<ScanVerdict, string> = {
    likely: r.likely?.signs ?? "",
    healthy: "The leaf in the photo looks healthy. If the plant still seems unwell, photograph the part that looks wrong, or ask an expert.",
    no_confident_match:
      "What we can see doesn't fit any problem well enough to suggest one. That doesn't mean the plant is healthy. An expert can look at your photos.",
    photo_problem: r.photo_tip ?? "Try again with one leaf filling most of the photo, in daylight.",
    wrong_crop: "Check you picked the right crop, then scan again.",
  };

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="headline" className={`flex flex-col gap-3 rounded-[28px] p-6 md:p-9 ${hero.tone}`}>
        <p className="flex flex-wrap items-center gap-2 text-sm leading-5 font-semibold text-text-primary">
          <Icon size={18} aria-hidden /> {scan.crop} · {formatDateTime(scan.created_at)}
          <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-xs leading-4 font-semibold text-text-secondary">A guide, not a diagnosis</span>
        </p>
        <h1 id="headline" className="text-[30px] leading-9 tracking-[-1.4px] text-text-primary md:text-[40px] md:leading-[46px] md:tracking-[-2px]">
          {headline[verdict]}
        </h1>
        <p className="max-w-2xl text-base leading-6 text-text-secondary">{summary[verdict]}</p>
        {verdict === "likely" && r.likely && (
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-sm leading-5 font-semibold text-text-primary">
            How sure: {CONFIDENCE_LABEL[r.likely.confidence]}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-2">
          {verdict === "photo_problem" || verdict === "wrong_crop" ? (
            <Link href="/agriscan" className={buttonClasses({ size: "lg" })}>
              <Camera size={16} aria-hidden /> Scan again
            </Link>
          ) : (
            <Link href={`/agriscan/${scan.id}/expert`} className={buttonClasses({ size: "lg" })}>
              <MessageCircle size={16} aria-hidden /> Ask an expert
            </Link>
          )}
          <Link href="/agriscan" className={buttonClasses({ size: "lg", variant: "secondary" })}>
            <Sprout size={16} aria-hidden /> New scan
          </Link>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-5">
          {r.actions.length > 0 && verdict !== "photo_problem" && verdict !== "wrong_crop" && (
            <section aria-labelledby="todo" className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
              <h2 id="todo" className="text-lg leading-6 font-semibold text-text-primary">
                What you can do now
              </h2>
              <ol className="flex flex-col gap-3">
                {r.actions.map((a, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-tint text-xs font-semibold text-text-brand">{i + 1}</span>
                    <span className="flex flex-col">
                      <span className="text-sm leading-5 font-semibold text-text-primary">{a.title}</span>
                      <span className="text-sm leading-5 text-text-secondary">{a.detail}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {(r.other_possibilities.length > 0 || (verdict === "no_confident_match" && r.likely)) && (
            <section aria-labelledby="others" className="flex flex-col gap-3 rounded-3xl bg-bg-surface p-5 shadow-elevation-1 md:p-6">
              <h2 id="others" className="text-lg leading-6 font-semibold text-text-primary">
                {verdict === "likely" ? "Other possibilities" : "Things it could be"}
              </h2>
              <ul className="flex flex-col divide-y divide-border-default">
                {[...(verdict === "no_confident_match" && r.likely ? [{ name: r.likely.name, confidence: r.likely.confidence }] : []), ...r.other_possibilities].map((o) => (
                  <li key={o.name} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-sm leading-5 text-text-primary">{o.name}</span>
                    <span className="text-xs leading-4 font-semibold text-text-secondary">{CONFIDENCE_LABEL[o.confidence]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="flex flex-col gap-4">
          <Notice tone="info" title="Check with an expert before you spray">
            Diseases, pests and nutrient problems can look alike in photos. Chemicals cost money and only help in some cases, so ask an extension officer or
            agronomist first.
          </Notice>
          {photos.length > 0 && (
            <section aria-label="Your photos" className="grid grid-cols-3 gap-2 rounded-3xl bg-bg-surface p-3 shadow-elevation-1">
              {photos.map((u, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                <img key={u} src={u} alt={`Your photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </section>
          )}
          <p className="px-1 text-xs leading-4 text-text-tertiary">Suggested by an AI model from your photos. TrueCheck doesn&apos;t sell or recommend any product.</p>
        </aside>
      </div>
    </div>
  );
}
