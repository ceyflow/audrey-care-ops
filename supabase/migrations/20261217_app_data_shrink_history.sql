-- Safety net so a shared list can never be lost for good (owner, 2026-12-17: the attendance sheet lost 215 records; "don't ever let this happen again").
-- The page now refuses to write a list it has not read (index.html: mergeBeforeSave / ensureDeferredKeysLoaded). This is the second, independent layer, in the database:
-- whenever a list stored in app_data (a JSON array) gets SMALLER BY HALF OR MORE in one save, the value it had before is copied into private.app_data_history first.
-- A blind overwrite of any list (attendance, orders, customers, GMP logs ...) can then always be undone by copying old_value back, even if nobody noticed for days.
--   * Only big shrinks are kept (at least 5 records before, half or fewer after), so ordinary one-record deletes cost nothing.
--   * Kept for 90 days; the clean-up runs inside the trigger, about once in 50 saves.
--   * The trigger swallows its own errors: it can never make a save fail.
--   * private schema = no access through the API for anyone; read it with SQL (service role / SQL editor).
create table if not exists private.app_data_history (
  id        bigint generated always as identity primary key,
  key       text        not null,
  saved_at  timestamptz not null default now(),
  old_len   int         not null,
  new_len   int         not null,
  old_value jsonb       not null
);
create index if not exists app_data_history_key_saved_at on private.app_data_history (key, saved_at desc);
alter table private.app_data_history enable row level security;   -- no policies on purpose
revoke all on private.app_data_history from public, anon, authenticated;

create or replace function private.app_data_keep_shrunk_lists()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_n int;
  new_n int;
begin
  begin
    if jsonb_typeof(old.value) = 'array' then
      old_n := jsonb_array_length(old.value);
      new_n := case when tg_op = 'DELETE' then 0
                    when jsonb_typeof(new.value) = 'array' then jsonb_array_length(new.value)
                    else 0 end;
      if old_n >= 5 and new_n * 2 <= old_n then
        insert into private.app_data_history(key, old_len, new_len, old_value) values (old.key, old_n, new_n, old.value);
        if random() < 0.02 then
          delete from private.app_data_history where saved_at < now() - interval '90 days';
        end if;
      end if;
    end if;
  exception when others then
    null;   -- never block a save
  end;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.app_data_keep_shrunk_lists() from public, anon, authenticated;

drop trigger if exists app_data_keep_shrunk_lists_upd on public.app_data;
create trigger app_data_keep_shrunk_lists_upd
  before update on public.app_data
  for each row when (old.value is distinct from new.value)
  execute function private.app_data_keep_shrunk_lists();

drop trigger if exists app_data_keep_shrunk_lists_del on public.app_data;
create trigger app_data_keep_shrunk_lists_del
  before delete on public.app_data
  for each row
  execute function private.app_data_keep_shrunk_lists();

-- To undo a wipe (example, attendance): look at  select id, saved_at, old_len, new_len from private.app_data_history where key = 'tempAttendance' order by saved_at desc;
-- then merge old_value back by record id (never replace the row blindly: people may have saved new records since).
