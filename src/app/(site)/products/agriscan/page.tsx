import { Leaf, Sprout } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExampleTag, SectionTitle, SiteEyebrow, SiteHeader, SiteSection } from "@/components/site/Site";
import { buttonClasses } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "AgriScan · What's wrong with your crop? · TrueCheck",
  description: "Photograph a sick leaf. Get the likely problems, what you can do today, and a way to ask an expert.",
};

const CROPS = [
  ["Maize and cassava", "Blights, mosaic, streak and rust"],
  ["Tomato and pepper", "Early and late blight, leaf curl, spots"],
  ["Cocoa", "Black pod and swollen shoot"],
  ["Yam", "Leaf spot and anthracnose"],
];

export default function AgriScanProductPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 pt-12 pb-20 md:px-10 lg:grid-cols-[1fr_1fr] lg:pt-20">
          <div className="flex flex-col gap-6">
            <SiteEyebrow>AgriScan</SiteEyebrow>
            <h1 className="text-[44px] leading-[48px] tracking-[-2.2px] text-text-primary md:text-[64px] md:leading-[68px] md:tracking-[-3.2px]">
              Find out what&apos;s wrong with your crop
            </h1>
            <p className="max-w-xl text-base leading-7 text-text-secondary md:text-lg">
              Photograph a sick leaf. Get the most likely problems, what you can do today, and a way to ask an extension officer or agronomist.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/agriscan" className={buttonClasses({ size: "lg" })}>
                <Sprout size={18} aria-hidden /> Scan a leaf
              </Link>
              <Link href="/trust" className={buttonClasses({ variant: "secondary", size: "lg" })}>
                How we keep it honest
              </Link>
            </div>
          </div>
          <div className="grid gap-4 rounded-[32px] bg-gradient-to-br from-[#e5f2c9] to-[#eef1df] p-6 sm:grid-cols-2 md:p-8">
            <div className="flex flex-col gap-3 rounded-[24px] bg-bg-inverse p-4 text-white shadow-elevation-2">
              <p className="text-sm leading-5 font-semibold">Leaf, top side</p>
              <p className="text-xs leading-4 text-white/60">Photo 1 of 3 · Maize</p>
              <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-bg-inverse-2">
                <Leaf aria-hidden className="size-40 rotate-[-30deg] text-[#5da544]" />
                <span aria-hidden className="absolute top-[38%] left-[42%] h-2 w-6 rotate-[-30deg] rounded-full bg-[#c9b35a]" />
                <span aria-hidden className="absolute top-[52%] left-[52%] h-2 w-8 rotate-[-30deg] rounded-full bg-[#c9b35a]" />
              </div>
              <p className="text-center text-xs leading-4 text-white/80">Fill the frame with one leaf. Show the spots clearly.</p>
            </div>
            <div className="flex flex-col gap-3 rounded-[24px] bg-bg-canvas p-4 shadow-elevation-2">
              <div className="flex items-center justify-between">
                <p className="text-sm leading-5 font-semibold text-text-primary">Result</p>
                <ExampleTag />
              </div>
              <div className="flex flex-col gap-1.5 rounded-2xl bg-suspicious-bg p-3.5">
                <span className="w-fit rounded-full bg-bg-surface px-2 py-0.5 text-[11px] leading-4 font-semibold text-suspicious">Most likely</span>
                <p className="font-display text-lg leading-6 tracking-[-0.4px] text-text-primary">Northern corn leaf blight</p>
                <p className="text-xs leading-4 text-text-secondary">A good match, not a confirmed diagnosis.</p>
              </div>
              <p className="text-xs leading-4 font-semibold text-text-primary">What you can do now</p>
              {["Remove badly affected leaves", "Rotate crops next season", "Ask an expert before spraying"].map((t) => (
                <p key={t} className="rounded-xl bg-bg-surface px-3 py-2 text-xs leading-4 text-text-primary">
                  {t}
                </p>
              ))}
              <p className="text-[11px] leading-4 text-text-secondary">Also possible: grey leaf spot, nitrogen deficiency</p>
            </div>
          </div>
        </section>

        <SiteSection tone="subtle">
          <SectionTitle eyebrow="Crops" title="Six crops to start" intro="AgriScan can look at other crops too, but it's most useful for these." />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {CROPS.map(([t, b]) => (
              <div key={t} className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-6 shadow-elevation-1">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-text-brand">
                  <Sprout size={20} aria-hidden />
                </span>
                <h3 className="text-lg leading-6 text-text-primary">{t}</h3>
                <p className="text-sm leading-6 text-text-secondary">{b}</p>
              </div>
            ))}
          </div>
        </SiteSection>

        <SiteSection>
          <SectionTitle eyebrow="Limits" title="Suggestions, never a final diagnosis" />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["Photos can look alike", "Disease, pests and nutrient problems can look similar. We show other possibilities too, and say when nothing fits well."],
              ["Check before you spray", "We suggest asking an expert before buying chemicals, and never name a product to buy."],
              ["No expert network yet", "You can send a request to an expert. We keep it, but no extension service is connected yet, so nobody will reply for now."],
            ].map(([t, b]) => (
              <div key={t} className="flex flex-col gap-3 rounded-[24px] bg-bg-subtle p-6">
                <h3 className="text-lg leading-6 text-text-primary">{t}</h3>
                <p className="text-sm leading-6 text-text-secondary md:text-base">{b}</p>
              </div>
            ))}
          </div>
        </SiteSection>
      </main>
    </>
  );
}
