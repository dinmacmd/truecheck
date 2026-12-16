import { Eye, Globe, MessageCircle, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import { FeatureCard, SiteEyebrow, SiteHeader, SiteHero, SiteSection } from "@/components/site/Site";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "About and contact · TrueCheck",
  description: "TrueCheck gives buyers in Nigeria a way to check what they buy, and brands a way to respond.",
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero eyebrow="About" title="Built in Nigeria, for the people buying here">
          Fake medicines, cosmetics and farm inputs cost families money and health. TrueCheck gives buyers a way to check, and brands a way to respond.
        </SiteHero>
        <section className="mx-auto w-full max-w-[1280px] px-5 pb-20 md:px-10">
          <div className="grid gap-4 md:grid-cols-3">
            <FeatureCard tone="subtle" icon={<Eye size={20} />} title="Show the evidence">
              Every result explains itself: what matched, what didn&apos;t, and where the data came from. No black-box scores.
            </FeatureCard>
            <FeatureCard tone="subtle" icon={<Users size={20} />} title="Protect people, not accuse them">
              Reports are moderated before they count. Reporters stay anonymous.
            </FeatureCard>
            <FeatureCard tone="subtle" icon={<Globe size={20} />} title="Work on any phone">
              Photos are shrunk on the phone before upload, and checks work in any modern browser. No app to install.
            </FeatureCard>
          </div>
        </section>
        <SiteSection tone="inverse" id="contact">
          <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col gap-6">
              <SiteEyebrow inverse>Contact</SiteEyebrow>
              <h2 className="text-[36px] leading-10 tracking-[-1.8px] md:text-[48px] md:leading-[52px] md:tracking-[-2.4px]">Talk to us</h2>
              <p className="text-base leading-7 text-white/75">Partnerships, press, or a problem with a report or alert. Send a message and the team will reply.</p>
              <ul className="flex flex-col gap-5">
                <li className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-accent">
                    <MessageCircle size={18} aria-hidden />
                  </span>
                  <span className="flex flex-col text-sm leading-5">
                    <span className="font-semibold text-white">Questions and partnerships</span>
                    <span className="text-white/70">Use the form. Choose &ldquo;Business or regulator&rdquo; if you represent a company or agency.</span>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-accent">
                    <ShieldCheck size={18} aria-hidden />
                  </span>
                  <span className="flex flex-col text-sm leading-5">
                    <span className="font-semibold text-white">A problem with an alert?</span>
                    <span className="text-white/70">Named businesses can ask for a review. Tell us which alert, and a moderator will look again.</span>
                  </span>
                </li>
              </ul>
            </div>
            <ContactForm />
          </div>
        </SiteSection>
      </main>
    </>
  );
}
