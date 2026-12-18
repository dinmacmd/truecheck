-- Search-as-you-type over the current Greenbook snapshot (/api/search/suggest).
--
-- Names match by prefix (whole name or any word) and by trigram similarity (pg_trgm, already enabled in 0002).
-- NAFDAC numbers match by prefix on nrn_key (letters and digits only, upper case), so "a4 12" finds "A4-1234".
-- The app passes the cleaned inputs: name_query in lower case without LIKE wildcards, nrn_prefix or null.
-- Additive only: two indexes and one read-only function.

create index if not exists registrations_name_trgm_idx
  on public.registrations using gin (lower(product_name) extensions.gin_trgm_ops);
create index if not exists registrations_nrn_key_prefix_idx
  on public.registrations (nrn_key text_pattern_ops);

create or replace function public.suggest_registrations(name_query text, nrn_prefix text, max_results integer default 8)
returns table (greenbook_id integer, product_name text, nrn text, holder text)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with cur as (
    select id from public.registry_snapshots where is_current
  ),
  hits as (
    select
      r.greenbook_id,
      r.product_name,
      r.nrn,
      r.holder,
      case
        when nrn_prefix is not null and r.nrn_key = nrn_prefix then 5
        when nrn_prefix is not null and r.nrn_key like nrn_prefix || '%' then 4
        when lower(r.product_name) like name_query || '%' then 3
        when lower(r.product_name) like '% ' || name_query || '%' then 2
        else 0
      end + similarity(lower(r.product_name), name_query) as score
    from public.registrations r
    join cur on r.snapshot_id = cur.id
    where r.product_name !~* '\(duplicate\)'
      and length(name_query) >= 2
      and (
        (nrn_prefix is not null and r.nrn_key like nrn_prefix || '%')
        or lower(r.product_name) like name_query || '%'
        or lower(r.product_name) like '% ' || name_query || '%'
        or lower(r.product_name) % name_query
      )
  )
  select greenbook_id, product_name, nrn, holder
  from hits
  order by score desc, product_name
  limit least(greatest(coalesce(max_results, 8), 1), 20);
$$;

grant execute on function public.suggest_registrations(text, text, integer) to anon, authenticated, service_role;
