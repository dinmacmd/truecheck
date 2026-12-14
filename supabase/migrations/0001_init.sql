-- TrueCheck initial schema.
-- Access model: the Next.js server uses the service role key for writes and for
-- reading checks/reports. The anon key can only read the public catalogue and
-- approved alerts. RLS is enabled on every table.

create extension if not exists pgcrypto;

-- Catalogue -----------------------------------------------------------------

create table public.products (
  id text primary key,
  name text not null,
  brand text not null,
  category text not null check (category in ('skincare', 'medicine', 'food', 'agro')),
  barcode text unique,
  packaging_notes text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.reference_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  slot text not null check (slot in ('front', 'batch_code', 'seal', 'barcode')),
  src text not null,
  media_type text not null check (media_type in ('image/jpeg', 'image/png', 'image/webp')),
  unique (product_id, slot)
);

-- Sample stand-in for a NAFDAC registry lookup. Every row is sample data.
create table public.registry_records (
  product_id text primary key references public.products(id) on delete cascade,
  registration_number text not null,
  holder text not null,
  status text not null check (status in ('registered', 'expired', 'suspended')),
  known_batches text[] not null default '{}',
  -- Only a manufacturer or NAFDAC may add to this list, never the AI.
  confirmed_counterfeit_batches text[] not null default '{}',
  is_sample boolean not null default true
);

-- Checks --------------------------------------------------------------------

create table public.checks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  batch_code text,
  outcome text not null check (outcome in ('verified', 'suspicious', 'unverified', 'inconclusive', 'confirmed_counterfeit')),
  reason text not null,
  evidence jsonb not null,
  photo_quality_ok boolean not null,
  photo_quality_note text not null default '',
  approved_reports_for_batch integer not null default 0,
  used_sample_data boolean not null default false,
  model text not null
);

-- Reports & alerts (Phase 2) ------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  check_id uuid references public.checks(id) on delete set null,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  batch_code text,
  where_bought text,
  description text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  reviewer_note text
);
create index reports_batch_status_idx on public.reports (product_id, batch_code, status);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  report_id uuid references public.reports(id) on delete set null,
  product_id text references public.products(id) on delete set null,
  title text not null,
  body text not null,
  severity text not null check (severity in ('info', 'warning', 'danger')),
  source text not null check (source in ('community', 'manufacturer', 'nafdac_sample')),
  is_simulated boolean not null default false
);

-- Row Level Security --------------------------------------------------------

alter table public.products enable row level security;
alter table public.reference_images enable row level security;
alter table public.registry_records enable row level security;
alter table public.checks enable row level security;
alter table public.reports enable row level security;
alter table public.alerts enable row level security;

create policy "catalogue is public" on public.products for select to anon, authenticated using (true);
create policy "reference images are public" on public.reference_images for select to anon, authenticated using (true);
create policy "sample registry is public" on public.registry_records for select to anon, authenticated using (true);
create policy "alerts are public" on public.alerts for select to anon, authenticated using (true);
-- checks and reports: no anon/authenticated policies. Only the server (service role) reads and writes them.

-- Storage bucket for reference photos (public read).
insert into storage.buckets (id, name, public) values ('reference-images', 'reference-images', true)
on conflict (id) do nothing;
