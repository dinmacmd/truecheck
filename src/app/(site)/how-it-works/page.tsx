import { Camera, CircleCheck, Factory, FileSearch, ScanSearch, ShieldCheck, Smartphone, Users } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ExampleTag, SectionTitle, SiteHeader, SiteHero, SiteSection } from "@/components/site/Site";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Outcome } from "@/lib/domain/outcome";

export const metadata: Metadata = {
  title: "How it works · TrueCheck",
  description: "Photos in, evidence out: how TrueCheck compares a product with the maker's packaging, NAFDAC records and moderated reports.",
};

const STEPS = [
  { n: "01", icon: <Camera size={18} />, title: "Photograph it", text: "The front, the batch code, the seal and the barcode. Or search by name or NAFDAC number." },
  { n: "02", icon: <ScanSearch size={18} />, title: "We compare", text: "Print, logo, seal and codes against the maker's reference, plus the NAFDAC register, NAFDAC alerts and moderated reports." },
  { n: "03", icon: <CircleCheck size={18} />, title: "You see why", text: "One of four outcomes, every piece of evidence behind it, and the next step to take." },
];

const OUTCOMES: { outcome: Outcome; text: string; next: string }[] = [
  { outcome: "verified", text: "The evidence supports the product being genuine.", next: "Keep your receipt." },
  { outcome: "suspicious", text: "Real differences from the reference, or credible reports.", next: "Don't use it yet. Report it." },
  { outcome: "unverified", text: "We have nothing reliable to compare it with.", next: "This doesn't mean it's fake." },
  { outcome: "inconclusive", text: "The evidence is unclear or conflicting.", next: "Better photos usually help." },
];

const SOURCES: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <Factory size={18} />, title: "Manufacturer references", text: "Photos of the genuine packaging, added by the maker on TrueCheck for Business." },
  { icon: <FileSearch size={18} />, title: "Official records", text: "NAFDAC Greenbook registrations and NAFDAC public alerts, from dated snapshots shown with every result." },
  { icon: <Users size={18} />, title: "Moderated reports", text: "Reports from other shoppers, checked by a moderator before they count." },
  { icon: <Smartphone size={18} />, title: "Your photos", text: "Checked for blur and light on your phone first, so bad photos are caught before upload." },
];

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero eyebrow="How it works" title="Photos in. Evidence out.">
          TrueCheck compares what you photograph with the manufacturer&apos;s reference, official records and moderated reports. Then it tells you what matched, what
          didn&apos;t, and what to do.
        </SiteHero>

        <section className="mx-auto w-full max-w-[1280px] px-5 pb-20 md:px-10">
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-6 shadow-elevation-1">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-tint text-text-brand">{s.icon}</span>
                <span className="font-mono text-sm text-brand-secondary">{s.n}</span>
                <h2 className="text-xl leading-7 tracking-[-0.4px] text-text-primary">{s.title}</h2>
                <p className="text-sm leading-6 text-text-secondary md:text-base">{s.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-4 grid gap-5 rounded-[28px] bg-gradient-to-br from-brand-accent via-[#dff58f] to-[#eef8d2] p-6 md:grid-cols-3 md:p-10">
            <PhoneFrame title="Back of product" sub="Photo 2 of 4" dark>
              <div className="grid flex-1 place-items-center rounded-2xl bg-bg-inverse-2">
                <div className="grid h-[70%] w-[64%] place-items-center rounded-xl border-2 border-dashed border-brand-accent">
                  <div className="h-[75%] w-[45%] rounded-lg bg-[#f1f1e8]" />
                </div>
              </div>
              <p className="rounded-full bg-suspicious-bg px-3 py-1.5 text-center text-xs leading-4 text-suspicious">A bit dark. Move nearer a window</p>
              <p className="text-center text-xs leading-4 text-white/80">Fit the whole back label inside the frame</p>
            </PhoneFrame>
            <PhoneFrame title="Result" sub="Example">
              <div className="flex flex-col gap-2 rounded-2xl bg-suspicious-bg p-3.5">
                <StatusBadge outcome="suspicious" />
                <p className="font-display text-lg leading-6 tracking-[-0.4px] text-text-primary">Some details don&apos;t match</p>
                <p className="text-xs leading-4 text-text-secondary">The label print and batch code differ from the maker&apos;s reference.</p>
              </div>
              <div className="flex flex-col gap-2 rounded-2xl bg-bg-surface p-3">
                <p className="text-xs leading-4 font-semibold text-text-primary">Why we said this</p>
                {[
                  ["Label print", "Differs"],
                  ["Batch number", "Differs"],
                  ["NAFDAC number", "Registered"],
                ].map(([k, v]) => (
                  <p key={k} className="flex justify-between text-xs leading-4">
                    <span className="text-text-primary">{k}</span>
                    <span className={v === "Registered" ? "text-verified" : "text-suspicious"}>{v}</span>
                  </p>
                ))}
              </div>
              <p className="rounded-xl bg-bg-subtle p-2.5 text-[11px] leading-4 text-text-secondary">Not a final answer. Only the manufacturer or NAFDAC can confirm a fake.</p>
            </PhoneFrame>
            <PhoneFrame title="Label print" sub="Example">
              <div className="grid grid-cols-2 gap-2">
                {["Yours", "Reference"].map((l, i) => (
                  <div key={l} className="flex flex-col gap-1">
                    <div className={`grid aspect-square place-items-center rounded-xl ${i === 0 ? "border-2 border-dashed border-suspicious/50 bg-[#eef1e2]" : "bg-[#eef1e2]"}`}>
                      <div className="flex w-[70%] flex-col gap-1.5">
                        <span className={`rounded bg-bg-inverse ${i === 0 ? "h-3" : "h-2"}`} />
                        <span className={`h-1 w-2/3 rounded bg-text-tertiary ${i === 0 ? "mt-1" : ""}`} />
                      </div>
                    </div>
                    <span className="text-[11px] leading-3 text-text-secondary">{l}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs leading-4 text-text-primary">The name is printed thicker and the line under it sits lower than on the maker&apos;s packaging.</p>
              <p className="text-[11px] leading-4 text-text-secondary">Could be copied packaging, a newer print run, or glare in your photo.</p>
            </PhoneFrame>
          </div>
        </section>

        <section className="relative overflow-hidden bg-bg-inverse text-white">
          <div className="mx-auto w-full max-w-[1280px] px-5 py-20 md:px-10 md:py-24">
            <SectionTitle
              inverse
              eyebrow="Four outcomes"
              title={<>Honest answers, including &ldquo;we don&apos;t know&rdquo;</>}
              intro="A matching barcode proves a record exists, not that your item is genuine. So we never turn a guess into a percentage."
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OUTCOMES.map((o) => (
                <div key={o.outcome} className="flex flex-col gap-4 rounded-[20px] bg-white/[0.06] p-5">
                  <StatusBadge outcome={o.outcome} />
                  <p className="text-sm leading-5 font-medium text-white">{o.text}</p>
                  <p className="text-sm leading-5 text-white/60">{o.next}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm leading-5 text-white/70">
              <ShieldCheck size={16} aria-hidden className="text-brand-accent" />
              A fifth result, &ldquo;Confirmed counterfeit&rdquo;, appears only when the manufacturer or NAFDAC has confirmed that batch.
            </p>
          </div>
        </section>

        <SiteSection>
          <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col gap-8">
              <SectionTitle eyebrow="Where the evidence comes from" title="Sources, shown with every result" />
              <ul className="flex flex-col gap-6">
                {SOURCES.map((s) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-text-brand">{s.icon}</span>
                    <span className="flex flex-col gap-1">
                      <span className="text-base leading-6 text-text-primary">{s.title}</span>
                      <span className="text-sm leading-6 text-text-secondary">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-5 shadow-elevation-2">
              <div className="flex items-center justify-between">
                <p className="text-sm leading-5 font-semibold text-text-primary">Checked against</p>
                <ExampleTag />
              </div>
              {[
                ["Reference packaging", "Added by the maker"],
                ["NAFDAC Greenbook", "Registration snapshot, dated"],
                ["NAFDAC public alerts", "Recalls and fakes, dated"],
                ["Barcode", "GS1 check digit and prefix"],
                ["Reports", "Approved reports for this batch"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between rounded-xl bg-bg-subtle px-4 py-3 text-sm leading-5">
                  <span className="text-text-primary">{k}</span>
                  <span className="text-text-secondary">{v}</span>
                </div>
              ))}
              <p className="text-xs leading-4 text-text-tertiary">Every result lists its sources, the snapshot dates and the AI model that read the photos.</p>
            </div>
          </div>
        </SiteSection>

        <SiteSection className="!pt-0">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["What it can't do", "Photos can't test what's inside a pack. If something makes you unwell, see a pharmacist or doctor."],
              ["Who decides a fake", "Only the manufacturer or NAFDAC confirms a counterfeit. Our AI never does."],
              ["Your privacy", "Check photos are sent for comparison and not stored. Only the result is saved, and only to your history if you're signed in."],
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

function PhoneFrame({ title, sub, dark = false, children }: { title: string; sub: string; dark?: boolean; children: ReactNode }) {
  return (
    <div className={`mx-auto flex aspect-[190/380] w-full max-w-[300px] flex-col gap-3 rounded-[30px] p-4 shadow-elevation-3 ${dark ? "bg-bg-inverse text-white" : "bg-bg-canvas"}`}>
      <div className="flex flex-col">
        <span className={`text-sm leading-5 font-semibold ${dark ? "text-white" : "text-text-primary"}`}>{title}</span>
        <span className={`text-xs leading-4 ${dark ? "text-white/60" : "text-text-secondary"}`}>{sub}</span>
      </div>
      {children}
    </div>
  );
}
