-- Satzbuch Nährwerttabelle vom Foto: zählt die Fotos und begrenzt sie. Erst schema.sql, dann diese Datei im SQL Editor ausführen.
-- Gespeichert wird nur die Zahl der Fotos pro Tag, nie ein Foto und nie die gelesenen Werte.
create table if not exists public.label_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.label_usage enable row level security;
revoke all on public.label_usage from anon, authenticated;

-- Grenzen pro Tag: 30 Fotos je Person, 400 für alle zusammen. Zum Ändern die zwei Zahlen anpassen und neu ausführen.
create or replace function public.label_take() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  per_user constant int := 30;
  per_all constant int := 400;
  me uuid := auth.uid(); used int; total int;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('satzbuch_label'));
  select coalesce(sum(n), 0) into total from public.label_usage where day = current_date;
  select coalesce(max(n), 0) into used from public.label_usage where day = current_date and user_id = me;
  if used >= per_user then return jsonb_build_object('ok', false, 'reason', 'limit_user'); end if;
  if total >= per_all then return jsonb_build_object('ok', false, 'reason', 'limit_all'); end if;
  insert into public.label_usage as u (user_id, day, n) values (me, current_date, 1) on conflict (user_id, day) do update set n = u.n + 1;
  delete from public.label_usage where day < current_date - 60;
  return jsonb_build_object('ok', true, 'left', per_user - used - 1);
end $$;
revoke execute on function public.label_take() from public, anon;
grant execute on function public.label_take() to authenticated;

-- Wie viel wird fotografiert?  select day, count(*) personen, sum(n) fotos from public.label_usage group by day order by day desc;
