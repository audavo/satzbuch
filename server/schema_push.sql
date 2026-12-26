-- Satzbuch Benachrichtigungen: Geräte, Termine und der Takt.
-- Erst schema.sql, dann diese Datei im SQL Editor ausführen. Mehrfach ausführen schadet nicht.
-- Danach die Funktion "push" anlegen (server/ANLEITUNG.md, Abschnitt "Benachrichtigungen").
-- Alles liegt in einem eigenen Bereich (Schema push), der von außen nicht erreichbar ist. Die App kommt nur über die Funktionen in Teil 3 heran.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create schema if not exists push;
revoke all on schema push from public, anon, authenticated;

-- ---------- 1. Tabellen ----------
create table if not exists push.config (k text primary key, v jsonb not null);
-- Adresse des Projekts und öffentlicher Schlüssel, dieselben wie in js/account.js
insert into push.config (k, v) values
  ('url', '"https://vdxwnwswvbtmbwfofpsd.supabase.co"'),
  ('apikey', '"sb_publishable_kUHykvG9FPb8Dcs8FpR-Kw_cjAkGqFA"')
  on conflict (k) do update set v = excluded.v;
-- Kennwort zwischen Takt und Funktion. Es entsteht hier zufällig, niemand muss es kennen.
insert into push.config (k, v) values ('secret', to_jsonb(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))) on conflict (k) do nothing;

-- Nur Adressen der bekannten Push-Dienste, damit niemand den Server woandershin schicken kann
create or replace function push.host_ok(u text) returns boolean language sql immutable set search_path = '' as $$
  select length(u) < 1000 and u ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/[^[:space:]]+$';
$$;
create table if not exists push.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (push.host_ok(endpoint)),
  dh text not null check (dh ~ '^[A-Za-z0-9_-]{87}$'),
  secret text not null check (secret ~ '^[A-Za-z0-9_-]{22}$'),
  tz text not null default 'Europe/Berlin',
  seen timestamptz not null default now()
);
create index if not exists push_devices_user on push.devices (user_id);
-- Ein Termin pro Gerät und Art. Ohne days ist er einmalig (Pausenende), sonst wiederholt er sich an diesen Wochentagen (1 = Montag).
create table if not exists push.jobs (
  device_id uuid not null references push.devices (id) on delete cascade,
  kind text not null check (kind in ('pause', 'training', 'essen', 'wiegen')),
  due timestamptz not null,
  days smallint[], at time, skip date,
  title text not null, body text not null, view text not null,
  handed timestamptz,
  primary key (device_id, kind)
);
create index if not exists push_jobs_due on push.jobs (due);
alter table push.config enable row level security;
alter table push.devices enable row level security;
alter table push.jobs enable row level security;

-- ---------- 2. Der Takt ----------
-- Nächster Termin nach p_after, in der Zeitzone des Handys. An p_skip ist schon alles erledigt.
create or replace function push.next_due(p_days smallint[], p_at time, p_tz text, p_skip date, p_after timestamptz) returns timestamptz
language sql stable set search_path = '' as $$
  select min(t) from (
    select d, (d + p_at) at time zone p_tz as t from (select (p_after at time zone p_tz)::date + n as d from generate_series(0, 8) n) a
  ) b where t > p_after and extract(isodow from d)::smallint = any (p_days) and (p_skip is null or d <> p_skip);
$$;
-- Läuft alle 10 Sekunden und ruft die Funktion nur, wenn gleich etwas fällig ist. Sie wartet dann selbst bis zur genauen Sekunde.
create or replace function push.tick() returns void language plpgsql security definer set search_path = '' as $$
declare n int; c jsonb;
begin
  -- Für ein Pausenende von vor zwei Minuten braucht es keine Nachricht mehr. Verpasste Erinnerungen rücken auf den nächsten Termin.
  delete from push.jobs where days is null and due < now() - interval '2 minutes';
  update push.jobs j set handed = null, due = push.next_due(j.days, j.at, d.tz, j.skip, now())
    from push.devices d where d.id = j.device_id and j.days is not null and j.due < now() - interval '1 hour';
  update push.jobs set handed = now() where due < now() + interval '20 seconds' and (handed is null or handed < now() - interval '45 seconds');
  get diagnostics n = row_count;
  -- Solange es noch kein Schlüsselpaar gibt, einmal pro Minute anstoßen: Die Funktion legt es an.
  if n = 0 and (exists (select 1 from push.config where k = 'keys') or extract(second from now()) >= 10) then return; end if;
  select jsonb_object_agg(k, v) into c from push.config where k in ('url', 'apikey', 'secret');
  perform net.http_post(url := (c ->> 'url') || '/functions/v1/push', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', c ->> 'apikey', 'x-satzbuch', c ->> 'secret'), timeout_milliseconds := 5000);
end $$;
revoke execute on all functions in schema push from public, anon, authenticated;

-- ---------- 3. Für die App ----------
-- Öffentlicher Schlüssel, mit dem sich ein Handy beim Push-Dienst anmeldet. null = noch nicht eingerichtet
create or replace function public.push_key() returns text language sql stable security definer set search_path = '' as $$
  select v ->> 'pub' from push.config where k = 'keys';
$$;

-- Gerät und Erinnerungen speichern. p_list = [{kind, days, at, title, body, view, skip}], was nicht darin steht, fällt weg.
create or replace function public.push_save(p_endpoint text, p_dh text, p_secret text, p_tz text, p_list jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); dev uuid; j jsonb; zone text := 'Europe/Berlin'; wd smallint[]; t time; sk date; nx timestamptz; keep text[] := '{}';
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if not coalesce(push.host_ok(p_endpoint), false) or coalesce(p_dh, '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_secret, '') !~ '^[A-Za-z0-9_-]{22}$'
    or p_list is null or jsonb_typeof(p_list) <> 'array' or jsonb_array_length(p_list) > 6 then return 'bad'; end if;
  begin perform now() at time zone p_tz; zone := coalesce(p_tz, zone); exception when others then zone := 'Europe/Berlin'; end;
  delete from push.devices where endpoint = p_endpoint and user_id <> me; -- dasselbe Handy, neues Konto
  insert into push.devices (user_id, endpoint, dh, secret, tz) values (me, p_endpoint, p_dh, p_secret, zone)
    on conflict (endpoint) do update set dh = excluded.dh, secret = excluded.secret, tz = excluded.tz, seen = now() returning id into dev;
  delete from push.devices where id in (select id from push.devices where user_id = me order by seen desc offset 8);
  for j in select * from jsonb_array_elements(p_list) loop
    begin
      select array_agg(distinct x::smallint) into wd from jsonb_array_elements_text(j -> 'days') x where x ~ '^[1-7]$';
      t := (j ->> 'at')::time; sk := (j ->> 'skip')::date;
      nx := push.next_due(wd, t, zone, sk, now());
      if nx is null or j ->> 'kind' not in ('training', 'essen', 'wiegen') then continue; end if;
      insert into push.jobs as o (device_id, kind, due, days, at, skip, title, body, view)
        values (dev, j ->> 'kind', nx, wd, t, sk, left(coalesce(j ->> 'title', 'Satzbuch'), 60), left(coalesce(j ->> 'body', ''), 160), left(coalesce(j ->> 'view', 'start'), 20))
        on conflict (device_id, kind) do update set due = excluded.due, days = excluded.days, at = excluded.at, skip = excluded.skip,
          title = excluded.title, body = excluded.body, view = excluded.view, handed = case when o.due = excluded.due then o.handed end;
      keep := keep || (j ->> 'kind');
    exception when data_exception then continue; -- unlesbare Uhrzeit oder Datum
    end;
  end loop;
  delete from push.jobs where device_id = dev and kind <> 'pause' and not (kind = any (keep));
  return 'ok';
end $$;

-- Pausenende in p_sec Sekunden melden, mit 0 zurücknehmen. 'gone' = Gerät unbekannt, dann meldet die App es neu an.
create or replace function public.push_rest(p_endpoint text, p_sec int, p_body text default '', p_title text default 'Pause vorbei') returns text
language plpgsql security definer set search_path = '' as $$
declare dev uuid;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select id into dev from push.devices where endpoint = p_endpoint and user_id = auth.uid();
  if dev is null then return 'gone'; end if;
  if coalesce(p_sec, 0) <= 0 then delete from push.jobs where device_id = dev and kind = 'pause'; return 'ok'; end if;
  insert into push.jobs (device_id, kind, due, title, body, view)
    values (dev, 'pause', now() + make_interval(secs => least(p_sec, 3600)), left(coalesce(p_title, ''), 60), left(coalesce(p_body, ''), 160), 'training')
    on conflict (device_id, kind) do update set due = excluded.due, title = excluded.title, body = excluded.body, handed = null;
  return 'ok';
end $$;

create or replace function public.push_off(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from push.devices where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke execute on function public.push_key(), public.push_save(text, text, text, text, jsonb), public.push_rest(text, int, text, text), public.push_off(text) from public, anon;
grant execute on function public.push_key(), public.push_save(text, text, text, text, jsonb), public.push_rest(text, int, text, text), public.push_off(text) to authenticated;

-- ---------- 4. Nur für die Funktion "push" ----------
create or replace function push.secret_ok(s text) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from push.config where k = 'secret' and v #>> '{}' = s);
$$;
revoke execute on function push.secret_ok(text) from public, anon, authenticated;
-- Was in den nächsten Sekunden fällig ist. wait = Millisekunden bis dahin
create or replace function public.push_due(p_secret text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not push.secret_ok(p_secret) then return null; end if;
  return jsonb_build_object(
    'keys', (select v from push.config where k = 'keys'), 'tokens', (select v from push.config where k = 'tokens'),
    'jobs', coalesce((select jsonb_agg(jsonb_build_object('device', d.id, 'kind', j.kind, 'due', j.due, 'wait', greatest(0, extract(epoch from j.due - now()) * 1000)::int,
      'endpoint', d.endpoint, 'dh', d.dh, 'secret', d.secret, 'title', j.title, 'body', j.body, 'view', j.view))
      from push.jobs j join push.devices d on d.id = j.device_id where j.due < now() + interval '25 seconds'), '[]'::jsonb));
end $$;
-- Kurz vor dem Senden: Gilt der Termin noch? Einmalige verschwinden dabei, Erinnerungen rücken weiter. So geht nichts doppelt raus.
create or replace function public.push_claim(p_secret text, p_device uuid, p_kind text, p_due timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
declare j push.jobs;
begin
  if not push.secret_ok(p_secret) then return false; end if;
  select * into j from push.jobs where device_id = p_device and kind = p_kind and due = p_due for update;
  if not found then return false; end if;
  if j.days is null then delete from push.jobs where device_id = p_device and kind = p_kind;
  else update push.jobs set handed = null, due = push.next_due(j.days, j.at, (select tz from push.devices where id = p_device), j.skip, now()) where device_id = p_device and kind = p_kind; end if;
  return true;
end $$;
-- Rückmeldung: neues Schlüsselpaar (nur das erste zählt), Ausweise für die Push-Dienste, abgemeldete Geräte
create or replace function public.push_report(p_secret text, p_keys jsonb default null, p_tokens jsonb default null, p_gone uuid[] default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not push.secret_ok(p_secret) then return; end if;
  if p_keys is not null then insert into push.config (k, v) values ('keys', p_keys) on conflict (k) do nothing; end if;
  if p_tokens is not null then insert into push.config (k, v) values ('tokens', p_tokens) on conflict (k) do update set v = excluded.v; end if;
  if p_gone is not null then delete from push.devices where id = any (p_gone); end if;
end $$;
revoke execute on function public.push_due(text), public.push_claim(text, uuid, text, timestamptz), public.push_report(text, jsonb, jsonb, uuid[]) from public, anon, authenticated;
grant execute on function public.push_due(text), public.push_claim(text, uuid, text, timestamptz), public.push_report(text, jsonb, jsonb, uuid[]) to service_role;

-- ---------- 5. Einschalten ----------
select cron.schedule('satzbuch-push', '10 seconds', 'select push.tick()');
-- Nachts aufräumen: Protokoll des Takts und Handys, auf denen Satzbuch zwei Monate nicht offen war
select cron.schedule('satzbuch-push-nachts', '17 3 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '1 day'; delete from push.devices where seen < now() - interval '60 days' $$);

-- Ansehen:     select count(*) geraete, count(distinct user_id) personen from push.devices;
-- Abschalten:  select cron.unschedule('satzbuch-push');
