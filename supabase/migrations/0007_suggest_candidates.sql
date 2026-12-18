-- Candidates for search-as-you-type, ranked in the app (lib/search/suggest.ts rankSuggestions).
--
-- Returns up to 300 matching registrations with their active ingredient, so the app can put generic-name
-- matches first ("para" → "Marley Paracetamol Injection", whose ingredient is Paracetamol). Matches: NAFDAC
-- number prefix, name prefix, a word in the name starting with the text, or trigram similarity.
-- Additive only: one new read-only function. suggest_registrations (0006) stays as it is.

create or replace function public.suggest_candidates(name_query text, nrn_prefix text, max_results integer default 200)
returns table (greenbook_id integer, product_name text, nrn text, holder text, active_ingredient text)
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
      r.active_ingredient,
      case
        when nrn_prefix is not null and r.nrn_key = nrn_prefix then 5
        when nrn_prefix is not null and r.nrn_key like nrn_prefix || '%' then 4
        when lower(r.product_name) like name_query || '%' then 3
        when lower(r.product_name) like '% ' || name_query || '%'
          or lower(r.product_name) like '%-' || name_query || '%'
          or lower(r.product_name) like '%(' || name_query || '%' then 2
        else 1
      end as tier
    from public.registrations r
    join cur on r.snapshot_id = cur.id
    where r.product_name !~* '\(duplicate\)'
      and length(name_query) >= 2
      and (
        (nrn_prefix is not null and r.nrn_key like nrn_prefix || '%')
        or lower(r.product_name) like name_query || '%'
        or lower(r.product_name) like '% ' || name_query || '%'
        or lower(r.product_name) like '%-' || name_query || '%'
        or lower(r.product_name) like '%(' || name_query || '%'
        or lower(r.product_name) % name_query
      )
  )
  select greenbook_id, product_name, nrn, holder, active_ingredient
  from hits
  order by tier desc, length(product_name), product_name
  limit least(greatest(coalesce(max_results, 200), 1), 300);
$$;

grant execute on function public.suggest_candidates(text, text, integer) to anon, authenticated, service_role;
