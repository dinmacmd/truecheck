-- Real NAFDAC Greenbook registrations replace the sample catalogue.
--
-- registrations      one row per Greenbook product, from a one-time snapshot (scripts/import-greenbook.ts).
-- registry_snapshots which snapshot is current, shown in the app as "Source: NAFDAC Greenbook, snapshot <date>".
-- products           now only what the team adds on top of a registration: barcode, packaging notes and
--                    reference photos (reference_images). Most registered products have no row here.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- Registry snapshots -------------------------------------------------------

create table public.registry_snapshots (
  id text primary key,                 -- e.g. 'greenbook-2026-12-14'
  source text not null,                -- 'NAFDAC Greenbook'
  source_url text not null,
  taken_on date not null,
  record_count integer not null,
  imported_at timestamptz not null default now(),
  is_current boolean not null default false
);
create unique index registry_snapshots_one_current on public.registry_snapshots (is_current) where is_current;

create table public.registrations (
  greenbook_id integer primary key,
  snapshot_id text not null references public.registry_snapshots(id) on delete cascade,
  nrn text not null,
  nrn_key text not null,               -- letters and digits only, upper case
  product_name text not null,
  active_ingredient text,
  category text,
  form text,
  route text,
  strength text,
  description text,
  pack_size text,
  holder text,
  approval_date date,
  expiry_date date,
  status text,
  search text generated always as (
    lower(product_name || ' ' || coalesce(active_ingredient, '') || ' ' || coalesce(holder, '') || ' ' || nrn)
  ) stored
);
create index registrations_nrn_key_idx on public.registrations (nrn_key);
create index registrations_search_trgm_idx on public.registrations using gin (search extensions.gin_trgm_ops);
create index registrations_recent_idx on public.registrations (snapshot_id, category, approval_date desc);

-- Retire the sample catalogue ---------------------------------------------

-- Checks, reports and alerts can now be about any registered product, most of which have no products row.
alter table public.checks drop constraint if exists checks_product_id_fkey;
alter table public.reports drop constraint if exists reports_product_id_fkey;
alter table public.alerts drop constraint if exists alerts_product_id_fkey;

drop table if exists public.registry_records;
delete from public.products where is_demo; -- fictional demo products; cascades to their reference_images

alter table public.products drop constraint if exists products_category_check;
alter table public.products drop column if exists is_demo;
alter table public.products alter column name drop not null;
alter table public.products alter column brand drop not null;
alter table public.products alter column category drop not null;
alter table public.products
  add column greenbook_id integer unique references public.registrations(greenbook_id) on delete set null;

alter table public.checks drop column if exists used_sample_data;
alter table public.checks add column registry_source text; -- e.g. 'NAFDAC Greenbook, snapshot 14 Dec 2026'

-- Row Level Security -------------------------------------------------------

alter table public.registry_snapshots enable row level security;
alter table public.registrations enable row level security;

create policy "registry snapshots are public" on public.registry_snapshots for select to anon, authenticated using (true);
create policy "registrations are public" on public.registrations for select to anon, authenticated using (true);

-- Grants -------------------------------------------------------------------
-- Some projects don't expose new tables to the Data API automatically and turn RLS on for every
-- new table. Grant explicitly so the app doesn't depend on those project settings.
-- The server uses the secret (service_role) key, which bypasses RLS: it reads and writes everything.
-- The publishable (anon) key may only read the public tables, and only through the select policies above
-- and in 0001. checks and reports have no anon policies, so RLS keeps them server-only.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.products, public.reference_images, public.alerts,
  public.registry_snapshots, public.registrations to anon, authenticated;
grant all on all tables in schema public to service_role;

notify pgrst, 'reload schema';
