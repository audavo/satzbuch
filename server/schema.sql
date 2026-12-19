-- Satzbuch: Konten, Einladungscodes und Datenabgleich (Supabase)
-- Im Supabase-Projekt unter "SQL Editor" ganz einfügen und einmal ausführen.
-- Mehrmals ausführen schadet nicht, vorhandene Daten bleiben erhalten.

-- ---------- 1. Trainingsdaten: ein Datensatz pro Konto ----------
create table if not exists public.app_state (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  rev bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint app_state_size check (octet_length(data::text) < 8000000)
);
alter table public.app_state enable row level security;

-- Lesen nur die eigene Zeile. Schreiben geht ausschließlich über save_state().
drop policy if exists "eigene Daten lesen" on public.app_state;
create policy "eigene Daten lesen" on public.app_state for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.app_state from anon, authenticated;
grant select on public.app_state to authenticated;

-- Speichert nur, wenn das Gerät den letzten Stand kennt (p_base). Sonst kommt null zurück,
-- dann holt die App erst den neueren Stand. So überschreibt kein Gerät ein anderes.
create or replace function public.save_state(p_data jsonb, p_base bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); new_rev bigint;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'bad data' using errcode = '22023'; end if;
  if coalesce(p_base, 0) = 0 then
    insert into public.app_state (user_id, data) values (me, p_data) on conflict (user_id) do nothing returning rev into new_rev;
  else
    update public.app_state set data = p_data, rev = rev + 1, updated_at = now() where user_id = me and rev = p_base returning rev into new_rev;
  end if;
  return new_rev;
end $$;
revoke execute on function public.save_state(jsonb, bigint) from public, anon;
grant execute on function public.save_state(jsonb, bigint) to authenticated;

-- Konto löschen: löscht den Nutzer, seine Daten gehen über "on delete cascade" mit.
create or replace function public.delete_me() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- ---------- 2. Einladungscodes: jeder Code gilt für genau ein Konto ----------
create table if not exists public.invites (
  code text primary key,
  note text,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated; -- von außen weder lesbar noch änderbar

create or replace function public.check_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.invites set used_at = now()
    where code = upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'invite', ''), '[^A-Za-z0-9]', '', 'g')) and used_at is null;
  if not found then raise exception 'invite_invalid' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke execute on function public.check_invite() from public, anon, authenticated;
drop trigger if exists satzbuch_invite on auth.users;
create trigger satzbuch_invite after insert on auth.users for each row execute function public.check_invite();

-- ---------- 3. Werkzeuge für den Betreiber, nur im SQL Editor benutzbar ----------
-- Neue Codes:            select * from public.neue_codes(10);
-- Freie Codes ansehen:   select code, note from public.invites where used_at is null;
create or replace function public.neue_codes(anzahl int, notiz text default null) returns setof text
language sql volatile security invoker set search_path = '' as $$
  insert into public.invites (code, note)
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), notiz from generate_series(1, least(greatest(anzahl, 1), 200))
  returning code;
$$;
revoke execute on function public.neue_codes(int, text) from public, anon, authenticated;

-- Passwort von Hand setzen, solange kein Mailversand eingerichtet ist:
--   select public.passwort_setzen('mail@beispiel.de', 'neues-passwort');
create or replace function public.passwort_setzen(mail text, neu text) returns text
language plpgsql security invoker set search_path = '' as $$
begin
  if length(neu) < 8 then return 'Das Passwort braucht mindestens 8 Zeichen.'; end if;
  update auth.users set encrypted_password = extensions.crypt(neu, extensions.gen_salt('bf')), updated_at = now() where lower(email) = lower(trim(mail));
  if not found then return 'Kein Konto mit dieser E-Mail gefunden.'; end if;
  delete from auth.sessions where user_id = (select id from auth.users where lower(email) = lower(trim(mail)));
  return 'Passwort geändert.';
end $$;
revoke execute on function public.passwort_setzen(text, text) from public, anon, authenticated;
