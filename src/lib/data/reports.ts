/** Report kinds and statuses as people see them. Shared by the app, the business dashboard and admin. */

export const REPORT_KINDS = {
  looks_fake: { label: "Packaging looks different", hint: "Print, colours, seal or label don't look right" },
  tampered: { label: "Seal broken or tampered", hint: "Opened, resealed or refilled" },
  expired: { label: "Expired or date changed", hint: "Past its date, or the date looks altered" },
  not_registered: { label: "No NAFDAC number, or it doesn't match", hint: "Missing, or registered to another product" },
  bad_reaction: { label: "It made someone unwell", hint: "A reaction, side effect or illness after using it" },
  other: { label: "Something else", hint: "Tell us in your own words" },
} as const;
export type ReportKind = keyof typeof REPORT_KINDS;
export const isReportKind = (v: unknown): v is ReportKind => typeof v === "string" && v in REPORT_KINDS;

export type ReportStatus = "pending" | "approved" | "rejected" | "withdrawn";
export type CompanyStatus = "new" | "investigating" | "confirmed_counterfeit" | "genuine" | "closed";

export const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
  new: "New",
  investigating: "Investigating",
  confirmed_counterfeit: "Confirmed counterfeit",
  genuine: "Genuine",
  closed: "Closed",
};

export const COMPANY_STATUS_CLASS: Record<CompanyStatus, string> = {
  new: "bg-suspicious-bg text-suspicious",
  investigating: "bg-brand-tint text-text-brand",
  confirmed_counterfeit: "bg-danger-bg text-danger-fg",
  genuine: "bg-verified-bg text-verified",
  closed: "bg-bg-subtle text-text-secondary",
};

export type StatusTone = "info" | "warning" | "danger" | "success" | "neutral";

/** One label for the reporter, combining the moderator's decision and the company's investigation. */
export function reporterStatus(r: { status: ReportStatus; company_status: CompanyStatus; company_id: string | null }): { label: string; tone: StatusTone } {
  if (r.status === "pending") return { label: "Under review", tone: "info" };
  if (r.status === "withdrawn") return { label: "Withdrawn", tone: "neutral" };
  if (r.status === "rejected") return { label: "Not approved", tone: "neutral" };
  switch (r.company_status) {
    case "investigating":
      return { label: "Manufacturer investigating", tone: "warning" };
    case "confirmed_counterfeit":
      return { label: "Confirmed fake", tone: "danger" };
    case "genuine":
      return { label: "Genuine", tone: "success" };
    case "closed":
      return { label: "Closed", tone: "neutral" };
    default:
      return { label: r.company_id ? "Approved, sent to manufacturer" : "Approved", tone: "success" };
  }
}

export const TONE_CLASS: Record<StatusTone, string> = {
  info: "bg-brand-tint text-text-brand",
  warning: "bg-suspicious-bg text-suspicious",
  danger: "bg-danger-bg text-danger-fg",
  success: "bg-verified-bg text-verified",
  neutral: "bg-unverified-bg text-unverified",
};

export type ReportEventKind = "sent" | "info_added" | "approved" | "rejected" | "withdrawn" | "company_status" | "company_note" | "alert_published";

export const EVENT_TITLE: Record<ReportEventKind, string> = {
  sent: "Report sent",
  info_added: "Information added",
  approved: "Approved by a moderator",
  rejected: "Not approved by a moderator",
  withdrawn: "Report withdrawn",
  company_status: "Manufacturer update",
  company_note: "Message from the manufacturer",
  alert_published: "Alert published",
};

/** "TC-R-482913": what people quote when they contact us. */
export function newReportReference(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
  return `TC-R-${100000 + n}`;
}
