import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareActions } from "@/components/check/ShareActions";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { OUTCOME_STYLE, StatusBadge } from "@/components/ui/StatusBadge";
import { getRepo } from "@/lib/data/repo";
import { OUTCOME_COPY } from "@/lib/domain/copy";
import ResultPage from "../page";

/* Figma: C-D15 · Share result dialog (66:1633, dialog 66:1728). The result page stays visible, dimmed, behind the dialog. */

// Reads request data (headers / database), so it renders per request.
export const instant = false;

const INCLUDED: { label: string; shared: boolean }[] = [
  { label: "Product name and result", shared: true },
  { label: "The evidence and batch code", shared: true },
  { label: "Your photos (we don't keep them)", shared: false },
  { label: "Anything about you", shared: false },
];

export default async function SharePage({ params }: PageProps<"/result/[id]/share">) {
  const { id } = await params;
  const check = await getRepo().getCheck(id);
  if (!check) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const resultHref = `/result/${check.id}`;
  const url = `${proto}://${host}${resultHref}`;
  const copy = OUTCOME_COPY[check.outcome];
  const text = `TrueCheck result for ${check.productName}${check.batchCode ? ` (batch ${check.batchCode})` : ""}: ${copy.label}. ${copy.headline}. This is a photo check, not proof.`;
  const date = new Date(check.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });

  return (
    <>
      <ResultPage params={Promise.resolve({ id })} searchParams={Promise.resolve({})} />

      <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
        <Link href={resultHref} aria-label="Close and go back to the result" className="fixed inset-0 bg-[#0b2620]/40" scroll={false} />
        <section
          role="dialog"
          aria-labelledby="share-title"
          className="relative flex w-full max-w-[520px] flex-col gap-[18px] rounded-[28px] bg-bg-surface p-6 shadow-elevation-3 md:p-7"
        >
          <div className="flex items-center justify-between gap-4">
            <h1 id="share-title" className="text-2xl leading-[30px] tracking-[-0.7px]">
              Share this result
            </h1>
            <Link href={resultHref} aria-label="Close" className="grid size-10 place-items-center rounded-full hover:bg-bg-canvas" scroll={false}>
              <FigmaIcon name="x-22" size={22} />
            </Link>
          </div>

          <div className={`flex items-center gap-4 rounded-[20px] p-4 ${OUTCOME_STYLE[check.outcome].bg}`}>
            <ProductThumb />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <StatusBadge outcome={check.outcome} />
              <p className="text-sm leading-5 font-semibold text-text-primary">{check.productName}</p>
              <p className="text-xs leading-4 text-text-secondary">Checked {date} on TrueCheck</p>
            </div>
          </div>

          <ShareActions
            url={url}
            text={text}
            card={{ outcome: check.outcome, label: copy.label, headline: copy.headline, productName: check.productName, batchCode: check.batchCode ?? undefined, date }}
          />

          <div className="flex flex-col gap-2.5">
            <h2 className="font-sans text-sm leading-5 font-semibold tracking-normal">What&apos;s included</h2>
            <ul className="flex flex-col gap-2.5">
              {INCLUDED.map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-2.5 text-base leading-6 text-text-primary">
                  {row.label}
                  <span className={`text-sm font-medium ${row.shared ? "text-verified" : "text-text-tertiary"}`}>
                    {row.shared ? "Included" : "Never shared"}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs leading-4 text-text-secondary">The link shows the result as it was on {date}. Anyone with it can view it.</p>
        </section>
      </div>
    </>
  );
}

