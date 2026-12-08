-- Step 2 of 2 (run AFTER step 1 and AFTER the page that understands the two rows is live): move the archived orders out of the `orders` row into `ordersArchive`,
-- and give every role that may read `orders` the same access to `ordersArchive`. Idempotent: running it twice changes nothing the second time.
-- Backup first:  create table private_backup.app_data_orders_20261208 as select key, value, now() as backed_up_at from public.app_data where key in ('orders','ordersArchive');

do $$
declare v_all jsonb; v_live jsonb; v_arch jsonb; v_old_arch jsonb;
begin
  select value into v_all from public.app_data where key = 'orders' for update;
  if v_all is null or jsonb_typeof(v_all) <> 'array' then raise exception 'orders row missing, nothing moved'; end if;
  select value into v_old_arch from public.app_data where key = 'ordersArchive' for update;

  select coalesce(jsonb_agg(e order by ord), '[]'::jsonb) into v_arch from jsonb_array_elements(v_all) with ordinality t(e, ord) where e->>'archived' = 'true';
  select coalesce(jsonb_agg(e order by ord), '[]'::jsonb) into v_live from jsonb_array_elements(v_all) with ordinality t(e, ord) where coalesce(e->>'archived', 'false') <> 'true';

  -- keep anything already in an existing archive row that is not (any more) in the orders row
  if v_old_arch is not null and jsonb_typeof(v_old_arch) = 'array' then
    select v_arch || coalesce(jsonb_agg(e), '[]'::jsonb) into v_arch
      from jsonb_array_elements(v_old_arch) e
     where not exists (select 1 from jsonb_array_elements(v_all) x where x->>'id' = e->>'id');
  end if;

  -- archive row FIRST, then the live row (the same order the page uses)
  insert into public.app_data (key, value, updated_at) values ('ordersArchive', v_arch, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  update public.app_data set value = v_live, updated_at = now() where key = 'orders';
end $$;

-- the same readers / writers as `orders`
insert into public.role_data_access (role, data_key)
  select distinct role, 'ordersArchive' from public.role_data_access where data_key = 'orders'
  on conflict do nothing;
insert into public.user_data_access (user_id, data_key)
  select distinct user_id, 'ordersArchive' from public.user_data_access where data_key = 'orders'
  on conflict do nothing;
