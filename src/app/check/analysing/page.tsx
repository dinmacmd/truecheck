import type { Metadata } from "next";
import { Page } from "@/components/layout/AppShell";
import { AnalysingBody } from "./AnalysingBody";

export const metadata: Metadata = { title: "Analysing your photos · TrueCheck" };

export default function AnalysingPage() {
  return (
    <Page>
      <AnalysingBody />
    </Page>
  );
}
