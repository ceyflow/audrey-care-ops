-- Egress cut, phase 2 (owner, 2026-12-08: "load the archive only when needed").
-- The page used to download the whole ordersArchive row (about 470 KB) before every archive write and upload it again.
-- It now sends only what changed: the archived orders to add or replace (by id) and the ids that left the archive.
-- SECURITY INVOKER on purpose: row level security on app_data decides who may touch the row (the same data grant as before).
-- Returns false when there is no archive row or the caller may not change it (the page then falls back to its old way).
create or replace function public.orders_archive_merge(p_add jsonb, p_remove text[])
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  cur jsonb;
  add_arr jsonb := coalesce(p_add, '[]'::jsonb);
  merged jsonb;
begin
  if jsonb_typeof(add_arr) <> 'array' then return false; end if;
  select value into cur from public.app_data where key = 'ordersArchive' for update;
  if not found or jsonb_typeof(cur) <> 'array' then return false; end if;
  select coalesce(jsonb_agg(t.e order by t.ord), '[]'::jsonb) into merged
  from jsonb_array_elements(cur) with ordinality as t(e, ord)
  where not ((t.e->>'id') = any(coalesce(p_remove, '{}'::text[])))
    and not ((t.e->>'id') in (select x->>'id' from jsonb_array_elements(add_arr) as x));
  merged := merged || add_arr;
  update public.app_data set value = merged, updated_at = now() where key = 'ordersArchive';
  return found;
end;
$$;
revoke all on function public.orders_archive_merge(jsonb, text[]) from public, anon;
grant execute on function public.orders_archive_merge(jsonb, text[]) to authenticated;
