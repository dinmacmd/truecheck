import { Page } from "@/components/layout/AppShell";
import { SystemState } from "@/components/layout/SystemState";
import { ButtonLink } from "@/components/ui/Button";

/* Figma: C-D39 · Page not found (74:4636), C-M62 */

export default function NotFound() {
  return (
    <Page narrow>
      <SystemState
        mark="404"
        title="We can't find that page"
        actions={
          <>
            <ButtonLink href="/app" size="lg">
              Go to home
            </ButtonLink>
            <ButtonLink href="/check" size="lg" variant="secondary">
              Start a check
            </ButtonLink>
          </>
        }
      >
        The link may be old or mistyped, or what it pointed to was removed. Your history and reports are still safe.
      </SystemState>
    </Page>
  );
}
