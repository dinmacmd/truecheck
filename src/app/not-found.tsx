import { Page } from "@/components/layout/AppShell";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <Page narrow>
      <div className="py-16 text-center">
        <p className="label-mono text-text-tertiary">404</p>
        <h1 className="mt-3 text-3xl">We couldn&apos;t find that</h1>
        <p className="mt-2 text-text-secondary">The link may be wrong, or this result no longer exists.</p>
        <div className="mt-6">
          <ButtonLink href="/check">Start a new check</ButtonLink>
        </div>
      </div>
    </Page>
  );
}
