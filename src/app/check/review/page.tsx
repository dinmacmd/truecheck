import type { Metadata } from "next";
import { Page } from "@/components/layout/AppShell";
import { ReviewBody } from "./ReviewBody";

export const metadata: Metadata = { title: "Review your photos · TrueCheck" };

export default function ReviewPage() {
  return (
    <Page>
      <ReviewBody />
    </Page>
  );
}
