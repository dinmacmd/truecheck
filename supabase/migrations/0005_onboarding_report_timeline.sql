-- Onboarding choices, withdrawing a report, and the timeline shown on a report's status page.

-- What the person said they'll check most (onboarding), to order the home screen.
alter table public.profiles add column interests text[] not null default '{}'
  check (interests <@ array['products', 'medicines', 'crops']::text[]);
grant update (interests) on public.profiles to authenticated;

-- People can withdraw a report while it's still waiting for a moderator.
alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports add constraint reports_status_check
  check (status in ('pending', 'approved', 'rejected', 'withdrawn'));

-- One row per step in a report's life: sent, moderator decision, company update, information added.
-- Written only by the server (secret key). The reporter reads their own report's timeline; members of the
-- company read the timeline of approved reports about their products.
create table public.report_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  actor text not null check (actor in ('reporter', 'moderator', 'company', 'system')),
  kind text not null check (kind in ('sent', 'info_added', 'approved', 'rejected', 'withdrawn', 'company_status', 'company_note', 'alert_published')),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);
create index report_events_report_idx on public.report_events (report_id, created_at);

alter table public.report_events enable row level security;
create policy "reporters read their report's timeline" on public.report_events
  for select to authenticated using (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = (select auth.uid()))
  );
create policy "companies read the timeline of their approved reports" on public.report_events
  for select to authenticated using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.status = 'approved' and r.company_id is not null and public.is_company_member(r.company_id)
    )
  );

revoke all on public.report_events from anon, authenticated;
grant select on public.report_events to authenticated;
grant all on public.report_events to service_role;

notify pgrst, 'reload schema';
