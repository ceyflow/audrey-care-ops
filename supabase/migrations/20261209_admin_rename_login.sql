-- Admin renames someone's SIGN-IN name (owner, 2026-12-09: Edit account -> "User login" can be changed).
-- Sign-in finds the login through profiles.staff_name (resolve_login returns that profile's real address),
-- so the login's address never has to change. In ONE transaction this changes:
--   * profiles.staff_name
--   * the account list (app_data 'auth' -> secureAccounts[].name)
--   * the person's own notes and shares (app_data 'personalNotes': ownerName, sharedWith, assignee)
-- Old history (activity log, chat messages, "entered by", login history) keeps the name it was written with.
create or replace function public.admin_rename_login(p_old text, p_new text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old text := btrim(coalesce(p_old, ''));
  v_new text := btrim(coalesce(p_new, ''));
  v_id uuid;
  v_n int;
begin
  if not public.current_user_is_admin() then
    raise exception 'Only an Admin can rename a sign-in name' using errcode = '42501';
  end if;
  if v_new = '' or length(v_new) > 60 then
    raise exception 'The sign-in name must be 1 to 60 characters' using errcode = '22023';
  end if;
  if regexp_replace(lower(v_new), '[^a-z0-9]+', '', 'g') = '' then
    raise exception 'The sign-in name needs at least one letter or number' using errcode = '22023';
  end if;
  select count(*) into v_n from public.profiles where lower(btrim(staff_name)) = lower(v_old);
  if v_n = 0 then raise exception 'No account is named "%"', v_old using errcode = 'P0002'; end if;
  if v_n > 1 then raise exception 'More than one account is named "%": fix that first', v_old using errcode = '23505'; end if;
  select id into v_id from public.profiles where lower(btrim(staff_name)) = lower(v_old);
  -- one person, one name (a change of capitals on the SAME account is fine)
  if exists (select 1 from public.profiles where lower(btrim(staff_name)) = lower(v_new) and id <> v_id) then
    raise exception 'User already registered' using errcode = '23505';
  end if;

  update public.profiles set staff_name = v_new where id = v_id;

  update public.app_data a
     set value = jsonb_set(a.value, '{secureAccounts}', coalesce((
           select jsonb_agg(case when lower(btrim(e->>'name')) = lower(v_old) then jsonb_set(e, '{name}', to_jsonb(v_new)) else e end order by ord)
             from jsonb_array_elements(a.value->'secureAccounts') with ordinality as t(e, ord)), '[]'::jsonb)),
         updated_at = now()
   where a.key = 'auth' and jsonb_typeof(a.value->'secureAccounts') = 'array';

  update public.app_data a
     set value = coalesce((
           select jsonb_agg(
                    (case when lower(btrim(e->>'ownerName')) = lower(v_old) then jsonb_set(e, '{ownerName}', to_jsonb(v_new)) else e end)
                    order by ord)
             from jsonb_array_elements(a.value) with ordinality as t(e, ord)), '[]'::jsonb),
         updated_at = now()
   where a.key = 'personalNotes' and jsonb_typeof(a.value) = 'array';

  -- shares and assignee inside the notes
  update public.app_data a
     set value = coalesce((
           select jsonb_agg(
                    case when jsonb_typeof(e) = 'object' then
                      (case when jsonb_typeof(e->'sharedWith') = 'array'
                            then jsonb_set(e, '{sharedWith}', coalesce((select jsonb_agg(case when lower(btrim(s #>> '{}')) = lower(v_old) then to_jsonb(v_new) else s end order by o2) from jsonb_array_elements(e->'sharedWith') with ordinality as u(s, o2)), '[]'::jsonb))
                            else e end)
                    else e end
                    order by ord)
             from jsonb_array_elements(a.value) with ordinality as t(e, ord)), '[]'::jsonb),
         updated_at = now()
   where a.key = 'personalNotes' and jsonb_typeof(a.value) = 'array';

  update public.app_data a
     set value = coalesce((
           select jsonb_agg(
                    case when jsonb_typeof(e) = 'object' and lower(btrim(coalesce(e->>'assignee', ''))) = lower(v_old)
                         then jsonb_set(e, '{assignee}', to_jsonb(v_new)) else e end
                    order by ord)
             from jsonb_array_elements(a.value) with ordinality as t(e, ord)), '[]'::jsonb),
         updated_at = now()
   where a.key = 'personalNotes' and jsonb_typeof(a.value) = 'array';

  return jsonb_build_object('ok', true, 'id', v_id, 'old', v_old, 'new', v_new);
end;
$$;
revoke all on function public.admin_rename_login(text, text) from public, anon;
grant execute on function public.admin_rename_login(text, text) to authenticated;
