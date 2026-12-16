import { Lock } from "lucide-react";
import { Page } from "@/components/layout/AppShell";
import { SystemState } from "@/components/layout/SystemState";
import { ButtonLink } from "@/components/ui/Button";

/** Shown by forbidden(): signed in, but this page needs a role the account doesn't have. */
export default function Forbidden() {
  return (
    <Page narrow>
      <SystemState
        mark={<Lock size={30} aria-hidden />}
        title="You don't have access to this page"
        actions={
          <>
            <ButtonLink href="/app" size="lg">
              Go to home
            </ButtonLink>
            <ButtonLink href="/account" size="lg" variant="secondary">
              Your account
            </ButtonLink>
          </>
        }
      >
        It&apos;s for a different role, such as a company owner or a TrueCheck moderator. Ask an owner of your business account if you think you
        should have access.
      </SystemState>
    </Page>
  );
}
