import type { Metadata } from "next";
import { Suspense } from "react";
import { BizCard, BizHeader, Skeleton } from "@/components/business/BizUi";
import { requireCompany } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { siteOrigin } from "@/lib/site-url";
import { adminClient } from "@/lib/supabase/server";
import { WEBHOOK_EVENTS } from "@/lib/webhooks";
import { deleteWebhook, revokeApiKey, toggleWebhook } from "./actions";
import { CreateKeyForm, CreateWebhookForm, TestWebhookButton } from "./forms";

/* Figma: B-D09 · API & integrations (39:660) */

export const metadata: Metadata = { title: "API & integrations · TrueCheck for Business" };

export default function DevelopersPage() {
  return (
    <>
      <BizHeader title="API & integrations">Read your products, reports and alerts from your own systems, and get told when something happens.</BizHeader>
      <Suspense fallback={<Skeleton />}>
        <Developers />
      </Suspense>
    </>
  );
}

async function Developers() {
  const { company } = await requireCompany("/business/developers", { verified: true });
  if (company.role === "member") {
    return (
      <BizCard title="Owners and admins only">
        <p className="text-sm leading-5 text-text-secondary">API keys and webhooks give access to your company&apos;s reports, so only owners and admins can manage them.</p>
      </BizCard>
    );
  }
  const admin = adminClient();
  const [{ data: keys }, { data: hooks }, origin] = await Promise.all([
    admin.from("api_keys").select("id, name, prefix, created_at, last_used_at, revoked_at").eq("company_id", company.id).order("created_at", { ascending: false }),
    admin.from("webhooks").select("id, url, events, active, created_at").eq("company_id", company.id).order("created_at"),
    siteOrigin(),
  ]);
  const hookIds = (hooks ?? []).map((h) => h.id as string);
  const { data: deliveries } = hookIds.length
    ? await admin.from("webhook_deliveries").select("id, webhook_id, event, status_code, ok, error, created_at").in("webhook_id", hookIds).order("created_at", { ascending: false }).limit(50)
    : { data: [] };
  const active = (keys ?? []).filter((k) => !k.revoked_at);
  const revoked = (keys ?? []).filter((k) => k.revoked_at);

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <BizCard title="API keys">
        <CreateKeyForm />
        {active.length === 0 ? (
          <p className="text-sm leading-5 text-text-secondary">No active keys.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-default">
            {active.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm leading-5 font-semibold text-text-primary">{k.name}</span>
                  <span className="text-xs leading-4 text-text-secondary">
                    <span className="font-mono">{k.prefix}…</span> · created {formatDate(k.created_at)} · {k.last_used_at ? `last used ${formatDateTime(k.last_used_at)}` : "never used"}
                  </span>
                </span>
                <form action={revokeApiKey}>
                  <input type="hidden" name="key_id" value={k.id} />
                  <button type="submit" className="h-8 rounded-full px-3 text-xs font-semibold text-danger-fg hover:bg-danger-bg">
                    Revoke
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        {revoked.length > 0 && <p className="text-xs leading-4 text-text-tertiary">{revoked.length} revoked key{revoked.length === 1 ? "" : "s"} no longer work.</p>}
      </BizCard>

      <BizCard title="Webhooks">
        {(hooks ?? []).length > 0 && (
          <ul className="flex flex-col gap-3">
            {(hooks ?? []).map((h) => (
              <li key={h.id} className="flex flex-col gap-2 rounded-2xl border border-border-default p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-mono text-xs leading-5 text-text-primary">{h.url}</span>
                    <span className="text-xs leading-4 text-text-secondary">
                      {(h.events as string[]).join(", ")} · {h.active ? "on" : "paused"}
                    </span>
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <form action={toggleWebhook}>
                      <input type="hidden" name="webhook_id" value={h.id} />
                      <input type="hidden" name="active" value={h.active ? "false" : "true"} />
                      <button type="submit" className="h-8 rounded-full px-3 text-xs font-semibold text-text-brand hover:bg-bg-subtle">
                        {h.active ? "Pause" : "Resume"}
                      </button>
                    </form>
                    <form action={deleteWebhook}>
                      <input type="hidden" name="webhook_id" value={h.id} />
                      <button type="submit" className="h-8 rounded-full px-3 text-xs font-semibold text-danger-fg hover:bg-danger-bg">
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
                <TestWebhookButton webhookId={h.id} />
              </li>
            ))}
          </ul>
        )}
        <CreateWebhookForm events={Object.entries(WEBHOOK_EVENTS)} />
      </BizCard>

      <BizCard title="Recent deliveries" className="xl:col-span-2">
        {(deliveries ?? []).length === 0 ? (
          <p className="text-sm leading-5 text-text-secondary">No deliveries yet. Send a test event to try your endpoint.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm leading-5">
              <thead className="label-mono text-text-secondary">
                <tr className="border-b border-border-default">
                  <th scope="col" className="py-2 pr-3 font-medium">When</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Endpoint</th>
                  <th scope="col" className="py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {(deliveries ?? []).map((d) => (
                  <tr key={d.id} className="border-b border-border-default last:border-b-0">
                    <td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(d.created_at)}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{d.event}</td>
                    <td className="max-w-56 truncate py-2 pr-3 font-mono text-xs">{(hooks ?? []).find((h) => h.id === d.webhook_id)?.url}</td>
                    <td className={`py-2 ${d.ok ? "text-verified" : "text-danger-fg"}`}>{d.ok ? `Delivered (${d.status_code})` : (d.error ?? "Failed")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </BizCard>

      <BizCard title="How to use the API" className="xl:col-span-2">
        <div className="flex flex-col gap-4 text-sm leading-5 text-text-secondary">
          <p>Read-only JSON over HTTPS. Send your key in the Authorization header. Responses are {"{ \"data\": … }"}, errors {"{ \"error\": { code, message } }"}.</p>
          <pre className="overflow-x-auto rounded-2xl bg-bg-inverse p-4 font-mono text-xs leading-5 text-white">{`curl ${origin}/api/v1/reports?status=open \\
  -H "Authorization: Bearer tc_live_…"`}</pre>
          <dl className="grid gap-x-6 gap-y-2 md:grid-cols-[auto_1fr]">
            <dt className="font-mono text-xs text-text-primary">GET /api/v1/products</dt>
            <dd>Your products, reference photos on file, and consumer checks in the last 30 days.</dd>
            <dt className="font-mono text-xs text-text-primary">GET /api/v1/reports</dt>
            <dd>
              Approved reports about your products. <code className="font-mono text-xs">status</code> = open (default), resolved or all;{" "}
              <code className="font-mono text-xs">since</code> = a date; <code className="font-mono text-xs">limit</code> = 1–200. Reporters stay anonymous.
            </dd>
            <dt className="font-mono text-xs text-text-primary">GET /api/v1/alerts</dt>
            <dd>
              Public alerts naming your products, or those naming <code className="font-mono text-xs">nrn</code>=&lt;NAFDAC number&gt;.
            </dd>
          </dl>
          <p className="font-semibold text-text-primary">Verifying webhooks</p>
          <p>
            Each delivery is a POST with a JSON body {"{ id, type, created, data }"} and the header{" "}
            <code className="font-mono text-xs">TrueCheck-Signature: t=&lt;unix time&gt;,v1=&lt;hex&gt;</code>. Compute HMAC-SHA256 of{" "}
            <code className="font-mono text-xs">&lt;t&gt;.&lt;raw body&gt;</code> with your signing secret, compare it with v1, and reject timestamps older than
            5 minutes. Reply with any 2xx status within 10 seconds. Failed deliveries are not retried.
          </p>
        </div>
      </BizCard>
    </div>
  );
}
