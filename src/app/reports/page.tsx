import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/layout/AppShell";
import { requireUser } from "@/lib/auth";
import { myReports, ReportsHeader, ReportsList } from "./ReportsList";

/* Figma: C-D27 · My reports and status (71:3827), C-M43 */

export const metadata: Metadata = { title: "My reports · TrueCheck" };

export default function ReportsPage() {
  return (
    <Page>
      <div className="flex flex-col gap-6 pt-6">
        <ReportsHeader />
        <Suspense fallback={<div aria-hidden className="h-72 rounded-3xl bg-bg-subtle" />}>
          <Body />
        </Suspense>
      </div>
    </Page>
  );
}

async function Body() {
  const user = await requireUser("/reports");
  const reports = await myReports(user.id);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
      <ReportsList reports={reports} />
      {reports.length > 0 && (
        <div className="hidden min-h-72 place-items-center rounded-3xl border-2 border-dashed border-border-default p-8 text-center text-sm leading-5 text-text-secondary lg:grid">
          Choose a report to see its status.
        </div>
      )}
    </div>
  );
}
