import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteEyebrow, SiteHeader } from "@/components/site/Site";

export const metadata: Metadata = {
  title: "Privacy policy · TrueCheck",
  description: "What TrueCheck collects, why, who processes it, how long it's kept, and how to download or delete your data.",
};

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>
          <strong className="font-semibold text-text-primary">Checks.</strong> The photos you take are sent to be read and compared, then discarded: we don&apos;t store
          check photos. We keep the result (the product, the batch number you typed or we read, the outcome and the evidence) so the result link works.
        </p>
        <p>
          <strong className="font-semibold text-text-primary">Reports and AgriScan.</strong> Photos you attach to a report are stored privately, with the details you type,
          such as where you bought something. Leaf scan photos are stored privately only if you&apos;re signed in, so you can send them to an expert;
          otherwise only the scan&apos;s result is kept.
        </p>
        <p>
          <strong className="font-semibold text-text-primary">Accounts.</strong> If you create one: your email address, the name you give, the state you choose for
          local alerts, and your settings. We never ask for your exact location.
        </p>
        <p>
          <strong className="font-semibold text-text-primary">Businesses.</strong> Company details, verification documents, reference photos and your team&apos;s email
          addresses.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: <p>To run checks, show your history if you&apos;re signed in, publish alerts, send you the notifications you choose, and let moderators review reports.</p>,
  },
  {
    id: "share",
    title: "Who we share it with",
    body: (
      <>
        <p>
          When a moderator approves your report, the business that owns the product sees it, with the photos and the place, never your name or email. We never sell
          your data.
        </p>
        <p>
          Services that process data for us: Supabase (database, file storage and sign-in) and Anthropic (an AI model that reads check and leaf photos to describe
          what it sees). The site is served by our hosting provider.
        </p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: (
      <p>
        Results and reports are kept while they&apos;re useful for alerts and history. When you delete your account, we delete your profile, notifications, leaf
        scans and their photos, and remove your name from checks and reports. Approved reports stay, anonymous, because alerts may depend on them.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <p>
        We use only the cookies sign-in needs, set when you sign in. A check in progress is kept in your browser&apos;s session storage until you close the tab. No
        advertising or tracking cookies.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <p>
        You can see, correct, download or delete your data at any time in{" "}
        <Link href="/account/privacy" className="font-semibold text-brand-secondary underline underline-offset-2">
          Account → Privacy and data
        </Link>
        . For anything else,{" "}
        <Link href="/about#contact" className="font-semibold text-brand-secondary underline underline-offset-2">
          contact us
        </Link>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 pt-14 pb-24 md:px-10 md:pt-24 lg:grid-cols-[260px_1fr]">
        <nav aria-label="On this page" className="flex flex-col gap-3 lg:sticky lg:top-8 lg:self-start">
          <SiteEyebrow>Legal</SiteEyebrow>
          <ul className="flex flex-col gap-2 text-sm leading-5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-text-secondary hover:text-text-primary">
                  {s.title}
                </a>
              </li>
            ))}
            <li>
              <Link href="/trust#responsible-ai" className="text-text-secondary hover:text-text-primary">
                Responsible AI
              </Link>
            </li>
          </ul>
        </nav>
        <article className="flex max-w-3xl flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h1 className="text-[40px] leading-[44px] tracking-[-2px] text-text-primary md:text-[56px] md:leading-[60px] md:tracking-[-2.8px]">Privacy policy</h1>
            <p className="text-sm leading-5 text-text-secondary">
              Last updated 16 Dec 2026. This describes what the app does today. It&apos;s a plain-language draft and hasn&apos;t had a legal review.
            </p>
          </div>
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="flex scroll-mt-8 flex-col gap-3">
              <h2 className="text-xl leading-7 tracking-[-0.4px] text-text-primary">{s.title}</h2>
              <div className="flex flex-col gap-3 text-base leading-7 text-text-secondary">{s.body}</div>
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
