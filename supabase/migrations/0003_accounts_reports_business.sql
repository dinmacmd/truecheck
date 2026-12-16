-- Accounts, reports, alerts, notifications, MedSight alerts, AgriScan and the business dashboard.
--
-- Access model
--   * Data a signed-in person owns (profile, check history, reports, notifications, AgriScan scans and
--     expert requests) is read with that person's own session, so the policies below decide what they see.
--   * Business data is readable by members of the company, through public.is_company_member().
--   * Anything privileged (moderation, company verification, notifying other people, webhooks, API keys)
--     is written by the server with the secret key, after the server has checked who is asking.
--     Column grants stop signed-in users from changing fields such as is_admin or a company's status.

-- Helpers -------------------------------------------------------------------

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  state text check (char_length(state) <= 40),          -- Nigerian state, for local alerts
  language text not null default 'en' check (language in ('en', 'pcm', 'yo', 'ha', 'ig')),
  notify_alerts boolean not null default true,           -- safety alerts for the person's state
  notify_reports boolean not null default true,          -- updates on their own reports
  notify_email boolean not null default false,           -- also send by email (not connected yet)
  save_history boolean not null default true,            -- keep checks in History
  is_admin boolean not null default false,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80), ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Companies (business dashboard) -------------------------------------------

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  -- The company name as NAFDAC lists it in the Greenbook (registrations.holder), used to claim products.
  registered_name text check (char_length(registered_name) <= 160),
  rc_number text check (char_length(rc_number) <= 20),  -- CAC registration number
  website text check (char_length(website) <= 200),
  contact_email text check (char_length(contact_email) <= 200),
  phone text check (char_length(phone) <= 30),
  address text check (char_length(address) <= 300),
  role_in_supply text check (role_in_supply in ('manufacturer', 'importer', 'distributor', 'brand_owner')),
  documents text[] not null default '{}',               -- storage paths in company-documents
  status text not null default 'unverified' check (status in ('unverified', 'pending', 'verified', 'rejected')),
  status_note text,
  submitted_at timestamptz,
  verified_at timestamptz,
  plan text not null default 'starter' check (plan in ('starter', 'growth', 'enterprise')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger companies_touch before update on public.companies for each row execute function public.touch_updated_at();

create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index company_members_user_idx on public.company_members (user_id);

-- security definer so policies on company_members can use it without recursing into themselves.
create or replace function public.is_company_member(cid uuid, roles text[] default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.company_members m
    where m.company_id = cid and m.user_id = auth.uid() and (roles is null or m.role = any (roles))
  );
$$;

create table public.company_invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null check (char_length(email) <= 200),
  role text not null check (role in ('admin', 'member')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index company_invites_email_idx on public.company_invites (lower(email));

-- Products a company has claimed: reference photos and packaging notes for its registrations.
alter table public.products add column company_id uuid references public.companies(id) on delete set null;
alter table public.products add column updated_at timestamptz not null default now();
create index products_company_idx on public.products (company_id);

-- A verified company's confirmation that a batch of its product is counterfeit. Shown to shoppers as
-- "Confirmed counterfeit", from the manufacturer. Never written by the AI.
create table public.counterfeit_confirmations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id text not null,                              -- 'gb-<greenbook id>'
  batch_code text not null,                              -- normalised: upper case, no spaces
  evidence text not null check (char_length(evidence) between 10 and 2000),
  report_id uuid,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index counterfeit_confirmations_active_idx
  on public.counterfeit_confirmations (product_id, batch_code) where revoked_at is null;

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  prefix text not null,                                  -- first characters, shown so people can tell keys apart
  key_hash text not null unique,                         -- sha-256 of the key; the key itself is shown once
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create table public.webhooks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  url text not null check (url ~ '^https://' and char_length(url) <= 500),
  secret text not null,                                  -- signs each delivery (HMAC-SHA256)
  events text[] not null check (events <@ array['report.approved', 'check.suspicious', 'alert.published']::text[]),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  webhook_id uuid not null references public.webhooks(id) on delete cascade,
  event text not null,
  status_code integer,
  ok boolean not null,
  error text,
  created_at timestamptz not null default now()
);
create index webhook_deliveries_webhook_idx on public.webhook_deliveries (webhook_id, created_at desc);

-- Checks --------------------------------------------------------------------

alter table public.checks add column user_id uuid references auth.users(id) on delete set null;
alter table public.checks add column batch_key text;    -- normalised batch, for counting reports
create index checks_user_idx on public.checks (user_id, created_at desc);
create index checks_product_idx on public.checks (product_id, created_at desc);

-- Reports -------------------------------------------------------------------

alter table public.reports add column reference text unique;
alter table public.reports add column user_id uuid references auth.users(id) on delete set null;
alter table public.reports add column kind text not null default 'looks_fake'
  check (kind in ('looks_fake', 'bad_reaction', 'expired', 'tampered', 'not_registered', 'other'));
alter table public.reports add column batch_key text;
alter table public.reports add column nafdac_number text;
alter table public.reports add column store_name text check (char_length(store_name) <= 120);
alter table public.reports add column store_area text check (char_length(store_area) <= 120);
alter table public.reports add column state text check (char_length(state) <= 40);
alter table public.reports add column bought_on date;
alter table public.reports add column photos text[] not null default '{}';  -- storage paths in report-photos
alter table public.reports add column company_id uuid references public.companies(id) on delete set null;
alter table public.reports add column company_status text not null default 'new'
  check (company_status in ('new', 'investigating', 'confirmed_counterfeit', 'genuine', 'closed'));
alter table public.reports add column company_note text check (char_length(company_note) <= 2000);
alter table public.reports add column updated_at timestamptz not null default now();
alter table public.reports alter column description set default '';
alter table public.reports add constraint reports_description_len check (char_length(description) <= 2000);
create trigger reports_touch before update on public.reports for each row execute function public.touch_updated_at();
drop index if exists reports_batch_status_idx;
create index reports_batch_status_idx on public.reports (product_id, batch_key, status);
create index reports_user_idx on public.reports (user_id, created_at desc);
create index reports_company_idx on public.reports (company_id, status, created_at desc);

-- Alerts ----------------------------------------------------------------------
-- community:    3 or more approved reports for the same batch
-- manufacturer: a verified company confirmed a batch as counterfeit
-- nafdac:       NAFDAC public alerts, from a one-time snapshot (scripts/import-nafdac-alerts.ts)

alter table public.alerts drop constraint if exists alerts_source_check;
update public.alerts set source = 'nafdac' where source = 'nafdac_sample';
alter table public.alerts add constraint alerts_source_check check (source in ('community', 'manufacturer', 'nafdac'));
alter table public.alerts drop column if exists is_simulated;
alter table public.alerts add column reference text;                -- e.g. 'Public Alert No. 042/2026'
alter table public.alerts add column kind text not null default 'counterfeit'
  check (kind in ('counterfeit', 'falsified', 'recall', 'substandard', 'watchlist', 'unregistered', 'other'));
alter table public.alerts add column product_names text[] not null default '{}';
alter table public.alerts add column batch_codes text[] not null default '{}';   -- normalised
alter table public.alerts add column nrn_keys text[] not null default '{}';      -- NAFDAC numbers, letters and digits only
alter table public.alerts add column state text;
alter table public.alerts add column company_id uuid references public.companies(id) on delete set null;
alter table public.alerts add column link text;
alter table public.alerts add column published_at timestamptz not null default now();
alter table public.alerts add column snapshot_taken_on date;        -- nafdac: the day the snapshot was taken
alter table public.alerts add column external_id text unique;       -- 'nafdac-<post id>'
create index alerts_published_idx on public.alerts (published_at desc);
create index alerts_nrn_keys_idx on public.alerts using gin (nrn_keys);
create index alerts_batch_codes_idx on public.alerts using gin (batch_codes);

-- Notifications -------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('report', 'alert', 'expert', 'account', 'business')),
  title text not null,
  body text not null default '',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- AgriScan --------------------------------------------------------------------

create table public.agriscans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  crop text not null check (char_length(crop) <= 40),
  photos text[] not null default '{}',                   -- storage paths in agriscan-photos
  result jsonb not null,
  model text not null,
  created_at timestamptz not null default now()
);
create index agriscans_user_idx on public.agriscans (user_id, created_at desc);

create table public.expert_requests (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid references public.agriscans(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  contact text not null check (char_length(contact) between 5 and 200),
  state text check (char_length(state) <= 40),
  message text not null default '' check (char_length(message) <= 1000),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

-- Storage -------------------------------------------------------------------
-- Private buckets. The server uploads with the secret key and hands out short-lived signed URLs.

insert into storage.buckets (id, name, public) values
  ('report-photos', 'report-photos', false),
  ('agriscan-photos', 'agriscan-photos', false),
  ('company-documents', 'company-documents', false)
on conflict (id) do nothing;

-- Row Level Security --------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.company_invites enable row level security;
alter table public.counterfeit_confirmations enable row level security;
alter table public.api_keys enable row level security;
alter table public.webhooks enable row level security;
alter table public.webhook_deliveries enable row level security;
alter table public.notifications enable row level security;
alter table public.agriscans enable row level security;
alter table public.expert_requests enable row level security;

create policy "people read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "people update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "people read their own checks" on public.checks
  for select to authenticated using (user_id = (select auth.uid()));

create policy "people read their own reports" on public.reports
  for select to authenticated using (user_id = (select auth.uid()));
create policy "companies read approved reports about their products" on public.reports
  for select to authenticated using (status = 'approved' and company_id is not null and public.is_company_member(company_id));
create policy "companies update the investigation on their reports" on public.reports
  for update to authenticated
  using (status = 'approved' and company_id is not null and public.is_company_member(company_id))
  with check (status = 'approved' and company_id is not null and public.is_company_member(company_id));

create policy "people read their own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "people mark their own notifications read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "people read their own scans" on public.agriscans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "people read their own expert requests" on public.expert_requests
  for select to authenticated using (user_id = (select auth.uid()));

create policy "members read their company" on public.companies
  for select to authenticated using (public.is_company_member(id));
create policy "owners and admins edit company details" on public.companies
  for update to authenticated using (public.is_company_member(id, array['owner', 'admin']))
  with check (public.is_company_member(id, array['owner', 'admin']));
create policy "members see their team" on public.company_members
  for select to authenticated using (public.is_company_member(company_id));
create policy "owners and admins see invites" on public.company_invites
  for select to authenticated using (public.is_company_member(company_id, array['owner', 'admin']));
create policy "confirmed counterfeits are public" on public.counterfeit_confirmations
  for select to anon, authenticated using (revoked_at is null);
create policy "owners and admins see api keys" on public.api_keys
  for select to authenticated using (public.is_company_member(company_id, array['owner', 'admin']));
create policy "owners and admins see webhooks" on public.webhooks
  for select to authenticated using (public.is_company_member(company_id, array['owner', 'admin']));
create policy "owners and admins see webhook deliveries" on public.webhook_deliveries
  for select to authenticated using (
    exists (select 1 from public.webhooks w where w.id = webhook_id and public.is_company_member(w.company_id, array['owner', 'admin']))
  );

-- Grants --------------------------------------------------------------------
-- Start from nothing for the public roles, then grant exactly what the policies above need.
-- Signed-in people may change only the columns listed here; RLS then limits which rows.

revoke all on public.profiles, public.notifications, public.agriscans, public.expert_requests,
  public.companies, public.company_members, public.company_invites, public.counterfeit_confirmations,
  public.api_keys, public.webhooks, public.webhook_deliveries, public.checks, public.reports
  from anon, authenticated;
revoke insert, update, delete, truncate on public.products, public.reference_images, public.alerts,
  public.registry_snapshots, public.registrations from anon, authenticated;

grant select on public.profiles, public.notifications, public.agriscans, public.expert_requests,
  public.companies, public.company_members, public.company_invites, public.webhook_deliveries,
  public.checks, public.reports to authenticated;
grant select on public.counterfeit_confirmations to anon, authenticated;
grant select (id, company_id, name, prefix, created_by, created_at, last_used_at, revoked_at) on public.api_keys to authenticated;
grant select (id, company_id, url, events, active, created_by, created_at) on public.webhooks to authenticated;

grant update (display_name, state, language, notify_alerts, notify_reports, notify_email, save_history, onboarded_at)
  on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update (company_status, company_note) on public.reports to authenticated;
grant update (name, website, contact_email, phone, address) on public.companies to authenticated;

-- Inserts and deletes have no grant for the public roles: the server writes those with the secret key.
grant all on all tables in schema public to service_role;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_company_member(uuid, text[]) from public, anon;
grant execute on function public.is_company_member(uuid, text[]) to authenticated;

notify pgrst, 'reload schema';
