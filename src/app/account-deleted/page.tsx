import { Check } from "lucide-react";
import type { Metadata } from "next";
import { Page } from "@/components/layout/AppShell";
import { SystemState } from "@/components/layout/SystemState";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Account deleted · TrueCheck" };

export default function AccountDeletedPage() {
  return (
    <Page narrow>
      <SystemState
        mark={<Check size={30} aria-hidden />}
        title="Your account is deleted"
        actions={
          <ButtonLink href="/" size="lg">
            Back to TrueCheck
          </ButtonLink>
        }
      >
        We&apos;ve removed your profile, history and private photos. You can still check products without an account.
      </SystemState>
    </Page>
  );
}
