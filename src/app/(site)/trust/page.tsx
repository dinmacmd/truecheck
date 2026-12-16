import { Bot, Eye, Gavel, MessageSquareReply, ShieldCheck, UserX } from "lucide-react";
import type { Metadata } from "next";
import { FeatureCard, SiteHeader, SiteHero } from "@/components/site/Site";

export const metadata: Metadata = {
  title: "Trust and safety · TrueCheck",
  description: "Our rules for AI, reports and alerts, written for the people using TrueCheck and the businesses named in it.",
};

const RULES = [
  { icon: <Bot size={20} />, title: "AI suggests, rules and people decide", text: "An AI model reads the photos and describes what it sees. Fixed rules turn that evidence into an outcome, and only a manufacturer or NAFDAC can confirm a counterfeit." },
  { icon: <ShieldCheck size={20} />, title: "Every report is moderated", text: "A person checks the evidence before a report counts. Three approved reports about the same batch make a community alert." },
  { icon: <UserX size={20} />, title: "Reporters stay anonymous", text: "Businesses see what was reported and roughly where, never who sent it. Moderators see contact details only to follow up." },
  { icon: <MessageSquareReply size={20} />, title: "Businesses can respond", text: "A verified business can investigate reports about its products, confirm a counterfeit batch, or clear it. A named business can ask us to review an alert." },
  { icon: <Eye size={20} />, title: "Results explain themselves", text: "We show what matched, what didn't, the sources and their dates, and which AI model read the photos." },
  { icon: <Gavel size={20} />, title: "False reports are removed", text: "Moderators reject reports without real evidence. Repeated bad-faith reports close accounts." },
];

export default function TrustPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero eyebrow="Trust and safety" title="How we keep results fair">
          Our rules for AI, reports and alerts. Written for the people using TrueCheck, and the businesses named in it.
        </SiteHero>
        <section className="mx-auto w-full max-w-[1280px] px-5 pb-24 md:px-10">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {RULES.map((r) => (
              <FeatureCard key={r.title} icon={r.icon} title={r.title}>
                {r.text}
              </FeatureCard>
            ))}
          </div>
          <div id="responsible-ai" className="mt-12 grid gap-6 rounded-[28px] bg-bg-subtle p-6 md:grid-cols-[1fr_2fr] md:p-10">
            <h2 className="text-[28px] leading-8 tracking-[-1px] text-text-primary">Responsible AI</h2>
            <ul className="flex flex-col gap-3 text-base leading-7 text-text-secondary">
              <li>The AI never gives a percentage or a verdict. It reports, sign by sign, whether your photos match the reference.</li>
              <li>With no reference packaging on file, the result is &ldquo;Unverified&rdquo;, however good the photos look.</li>
              <li>A valid NAFDAC number or barcode is shown as supporting evidence only, because real numbers get copied onto fakes.</li>
              <li>Health and farm results are guidance. MedSight doesn&apos;t give medical advice, and AgriScan suggests possibilities, never a diagnosis.</li>
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
