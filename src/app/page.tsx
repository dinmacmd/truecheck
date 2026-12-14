import Link from "next/link";
import { Page } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { StatusBadge } from "@/components/ui/StatusBadge";

const WAYS: { href: string; icon: IconName; title: string; body: string }[] = [
  { href: "/check", icon: "camera", title: "Take photos", body: "Four guided photos of the pack, compared with the genuine packaging." },
  { href: "/scan", icon: "barcode", title: "Scan the barcode", body: "Find the product first, then check it against its own reference." },
  { href: "/search", icon: "search", title: "Search by name", body: "Type the brand or product name if the barcode won't scan." },
];

export default function Home() {
  return (
    <Page>
      <section className="grid items-center gap-10 py-6 md:grid-cols-[1.1fr_1fr] md:py-14">
        <div>
          <p className="label-mono text-brand-secondary">For shoppers in Nigerian markets</p>
          <h1 className="mt-4 text-4xl leading-[1.05] text-text-primary sm:text-5xl md:text-6xl">
            Check it before you buy it.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-text-secondary">
            Take a few photos of a medicine, cosmetic or food pack. TrueCheck compares them with the manufacturer&apos;s packaging and shows you exactly what matched and what didn&apos;t.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/check" size="lg" variant="primary" icon={<Icon name="camera" size={20} />}>
              Start a check
            </ButtonLink>
            <ButtonLink href="/scan" size="lg" variant="secondary" icon={<Icon name="barcode" size={20} />}>
              Scan barcode
            </ButtonLink>
          </div>
          <p className="mt-6 max-w-md text-sm text-text-tertiary">
            TrueCheck never calls a product fake on its own. Only the manufacturer or NAFDAC can confirm a counterfeit.
          </p>
        </div>

        <div className="rounded-card bg-bg-inverse p-6 text-white shadow-lift md:p-8">
          <p className="label-mono text-brand-accent">Four honest outcomes</p>
          <ul className="mt-5 space-y-4">
            {(
              [
                ["verified", "Matches the genuine packaging on 2+ signs."],
                ["suspicious", "A sign is different, or the batch has been reported."],
                ["unverified", "Nothing on file to compare with."],
                ["inconclusive", "Mixed signs or unclear photos."],
              ] as const
            ).map(([o, text]) => (
              <li key={o} className="flex flex-col gap-2 rounded-card-sm bg-bg-inverse-2 p-4 sm:flex-row sm:items-center sm:gap-4">
                <span className="shrink-0 sm:w-44">
                  <StatusBadge outcome={o} />
                </span>
                <span className="text-sm text-white/80">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="ways" className="mt-6">
        <h2 id="ways" className="text-2xl">Three ways to start</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {WAYS.map((w) => (
            <Link key={w.href} href={w.href} className="group rounded-card bg-bg-surface p-6 shadow-soft transition hover:shadow-lift">
              <span className="grid size-11 place-items-center rounded-full bg-brand-tint text-brand-primary">
                <Icon name={w.icon} size={22} />
              </span>
              <h3 className="mt-5 text-lg">{w.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{w.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-secondary">
                Go <Icon name="arrowRight" size={16} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </Page>
  );
}
