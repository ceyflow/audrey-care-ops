-- Orders are stored in TWO app_data rows: `orders` (live orders) and `ordersArchive` (archived = true). Step 1 of 2: make every database function that reads / writes
-- the orders row work with BOTH rows. Safe to run BEFORE the data move: with no `ordersArchive` row it behaves exactly like before.
-- (owner, 2026-12-08: "Reduce what the app downloads"; the page-side change is in index.html, search "ORDERS = TWO ROWS".)

create or replace function private.all_orders() returns jsonb
language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select value from public.app_data where key = 'orders'), '[]'::jsonb)
      || coalesce((select value from public.app_data where key = 'ordersArchive'), '[]'::jsonb)
$$;
revoke all on function private.all_orders() from public, anon, authenticated;

create or replace function public.order_has_citypak_number(p_number text) returns boolean
language sql stable security definer set search_path to 'public'
as $function$
  select btrim(coalesce(p_number, '')) <> '' and exists (
    select 1 from jsonb_array_elements(private.all_orders()) e
     where e->>'courierService' = 'CityPak'
       and lower(btrim(coalesce(e->>'courierNumber', ''))) = lower(btrim(p_number)));
$function$;

create or replace function private.run_json(p_run_id text) returns jsonb
language sql stable security definer set search_path to 'public', 'private'
as $function$
  select jsonb_build_object(
    'id', r.id, 'status', r.status, 'runDate', r.run_date, 'driverId', r.driver_id, 'driverName', r.driver_name,
    'startedAt', r.started_at, 'endedAt', r.ended_at, 'createdAt', r.created_at,
    'position', case when r.status = 'active' then (select jsonb_build_object('lat', p.lat, 'lng', p.lng, 'accuracy', p.accuracy, 'heading', p.heading, 'updatedAt', p.updated_at)
                   from private.lorry_positions p where p.run_id = r.id) end,
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object(
               'orderId', s.order_id, 'seq', s.seq, 'status', s.status, 'note', s.note, 'at', s.at, 'proofPath', s.proof_path,
               'lat', s.lat, 'lng', s.lng,
               'orderNumber', o.e->>'orderNumber', 'customer', o.e->>'customer', 'phone', o.e->>'phone', 'address', o.e->>'address')
             order by s.seq)
        from private.delivery_stops s
        left join lateral (
          select e from jsonb_array_elements(private.all_orders()) e
           where e->>'id' = s.order_id limit 1) o on true
       where s.run_id = r.id), '[]'::jsonb))
  from private.delivery_runs r where r.id = p_run_id
$function$;

create or replace function public.run_create(p_driver_id uuid, p_order_ids text[]) returns text
language plpgsql security definer set search_path to 'public', 'private'
as $function$
declare
  v_id text; v_driver record; v_orders jsonb; v_oid text; v_e jsonb; v_seq int := 0;
begin
  if not private.is_run_manager() then raise exception 'Not allowed' using errcode = '42501'; end if;
  select p.id, p.staff_name, p.role into v_driver from public.profiles p where p.id = p_driver_id and p.active is not false;
  if not found or v_driver.role <> 'Driver' then raise exception 'Pick an account that has the Driver access level'; end if;
  if coalesce(array_length(p_order_ids, 1), 0) = 0 then raise exception 'Add at least one order to the run'; end if;
  if exists (select 1 from private.delivery_runs where driver_id = p_driver_id and status in ('planned', 'active')) then
    raise exception 'This driver already has an open run: finish or cancel it first';
  end if;
  v_orders := private.all_orders();
  foreach v_oid in array p_order_ids loop
    select e into v_e from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) e where e->>'id' = v_oid limit 1;
    if v_e is null then raise exception 'Order % was not found', v_oid; end if;
    if coalesce(v_e->>'courierService', '') <> 'AC Delivery' then raise exception 'Order % is not an AC Delivery order', coalesce(v_e->>'orderNumber', v_oid); end if;
    if coalesce(v_e->>'stage', '') <> '3' then raise exception 'Order % is not at "Picked Up by Delivery" yet', coalesce(v_e->>'orderNumber', v_oid); end if;
    if coalesce(v_e->>'deliveryOutcome', '') in ('Delivered', 'Returned') then raise exception 'Order % already has an outcome', coalesce(v_e->>'orderNumber', v_oid); end if;
    if exists (select 1 from private.delivery_stops s join private.delivery_runs r on r.id = s.run_id
                where s.order_id = v_oid and r.status in ('planned', 'active') and s.status = 'pending') then
      raise exception 'Order % is already on an open run', coalesce(v_e->>'orderNumber', v_oid);
    end if;
  end loop;
  v_id := 'RUN-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into private.delivery_runs (id, driver_id, driver_name, created_by) values (v_id, v_driver.id, v_driver.staff_name, auth.uid());
  foreach v_oid in array p_order_ids loop
    v_seq := v_seq + 1;
    insert into private.delivery_stops (run_id, order_id, seq) values (v_id, v_oid, v_seq) on conflict do nothing;
  end loop;
  return v_id;
end;
$function$;

create or replace function public.track_order(p_query text) returns jsonb
language plpgsql security definer set search_path to 'public', 'private'
as $function$
declare
  v_raw text := btrim(coalesce(p_query, ''));
  v_norm text := lower(regexp_replace(btrim(coalesce(p_query, '')), '\s+', '', 'g'));
  v_digits text := regexp_replace(coalesce(p_query, ''), '\D', '', 'g');
  v_ip text := private.client_ip();
  v_orders jsonb;
  v_match jsonb;
  v_recent_misses int;
begin
  if v_raw = '' or length(v_raw) > 60 then
    return null;
  end if;
  if not private.hit('track', v_ip, 600, 40) then
    return null;
  end if;
  select coalesce(sum(hits), 0) into v_recent_misses from private.rate_limits
   where bucket = 'track_miss' and ident = v_ip and window_start >= now() - interval '10 minutes';
  if v_recent_misses >= 15 then
    return null;
  end if;

  v_orders := private.all_orders();
  if v_orders = '[]'::jsonb then
    return null;
  end if;

  select elem into v_match
  from jsonb_array_elements(v_orders) elem
  where lower(coalesce(elem->>'id', '')) = v_norm
     or lower(regexp_replace(coalesce(elem->>'orderNumber', ''), '\s+', '', 'g')) = v_norm
     or (length(v_digits) >= 9
         and length(regexp_replace(coalesce(elem->>'phone', ''), '\D', '', 'g')) >= 9
         and right(regexp_replace(coalesce(elem->>'phone', ''), '\D', '', 'g'), 9) = right(v_digits, 9))
  order by (case when lower(coalesce(elem->>'id', '')) = v_norm
                   or lower(regexp_replace(coalesce(elem->>'orderNumber', ''), '\s+', '', 'g')) = v_norm
                 then 0 else 1 end),
           elem->>'createdAt' desc nulls last
  limit 1;

  if v_match is null then
    perform private.hit('track_miss', v_ip, 600, 1000000);
    return null;
  end if;

  return jsonb_build_object(
    'id', v_match->>'id',
    'orderNumber', v_match->>'orderNumber',
    'customer', v_match->>'customer',
    'stage', (v_match->>'stage')::int,
    'courierService', v_match->>'courierService',
    'courierNumber', v_match->>'courierNumber',
    'customerRating', v_match->'customerRating',
    'customerRatingAt', v_match->>'customerRatingAt',
    -- the office's "Delivery status" mark; only Delivered / Returned are shown to a customer (On Hold stays internal)
    'deliveryOutcome', case when v_match->>'deliveryOutcome' in ('Delivered', 'Returned') then v_match->>'deliveryOutcome' else null end
  );
end;
$function$;

-- these two WRITE into the order: they update the row that holds it (live first, then the archive)
create or replace function private.set_order_outcome(p_order_id text, p_outcome text) returns boolean
language plpgsql security definer set search_path to 'public', 'private'
as $function$
declare v_orders jsonb; v_idx int; v_elem jsonb; v_key text;
begin
  foreach v_key in array array['orders', 'ordersArchive'] loop
    select value into v_orders from public.app_data where key = v_key for update;
    continue when v_orders is null;
    v_idx := null; v_elem := null;
    select (ord.idx - 1), ord.elem into v_idx, v_elem
      from jsonb_array_elements(v_orders) with ordinality as ord(elem, idx) where ord.elem->>'id' = p_order_id limit 1;
    if v_idx is null then continue; end if;
    v_elem := v_elem || jsonb_build_object('deliveryOutcome', p_outcome,
                                           'deliveryOutcomeAt', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    update public.app_data set value = jsonb_set(v_orders, array[v_idx::text], v_elem), updated_at = now() where key = v_key;
    return true;
  end loop;
  return false;
end;
$function$;

create or replace function public.submit_order_rating(p_order_id text, p_value integer, p_feedback text default null) returns boolean
language plpgsql security definer set search_path to 'public', 'private'
as $function$
declare
  v_orders jsonb;
  v_idx int;
  v_elem jsonb;
  v_updated jsonb;
  v_key text;
begin
  if p_order_id is null or p_value is null or p_value < 1 or p_value > 5 then
    return false;
  end if;
  if not private.hit('rate', private.client_ip(), 600, 12) then
    return false;
  end if;

  foreach v_key in array array['orders', 'ordersArchive'] loop
    select value into v_orders from public.app_data where key = v_key for update;
    continue when v_orders is null;
    v_idx := null; v_elem := null;
    select (ord.idx - 1), ord.elem into v_idx, v_elem
    from jsonb_array_elements(v_orders) with ordinality as ord(elem, idx)
    where ord.elem->>'id' = p_order_id
    limit 1;
    if v_idx is null then continue; end if;
    if v_elem ? 'customerRating' and jsonb_typeof(v_elem->'customerRating') not in ('null') then
      return false;
    end if;

    v_elem := v_elem || jsonb_build_object(
      'customerRating', p_value,
      'customerRatingAt', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    );
    if p_feedback is not null and p_feedback <> '' then
      v_elem := v_elem || jsonb_build_object('customerRatingFeedback', left(p_feedback, 1000));
    end if;

    v_updated := jsonb_set(v_orders, array[v_idx::text], v_elem);
    update public.app_data set value = v_updated where key = v_key;
    return true;
  end loop;
  return false;
end;
$function$;
