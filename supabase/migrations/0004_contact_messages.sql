-- Messages sent from the website's contact form (/about#contact). Read in /admin.
-- Only the server writes and reads them, with the secret key: no policies for the public roles.

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  contact text not null check (char_length(contact) between 5 and 200),   -- email or phone
  topic text not null check (topic in ('general', 'business', 'report', 'press')),
  message text not null check (char_length(message) between 10 and 2000),
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages (status, created_at desc);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant all on public.contact_messages to service_role;

notify pgrst, 'reload schema';
