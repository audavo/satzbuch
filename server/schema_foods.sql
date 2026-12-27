-- Satzbuch: gemeinsame Produktliste. Produkte mit Barcode, die Nutzer selbst angelegt haben, finden alle anderen beim Scannen.
-- Erst schema.sql, dann diese Datei im SQL Editor ausführen. Mehrfach ausführen schadet nicht.
-- Andere sehen nur Barcode, Name, Marke und Nährwerte, nie wer das Produkt angelegt hat.

create table if not exists public.shared_foods (
  ean text primary key check (ean ~ '^[0-9]{8,14}$'),
  name text not null check (char_length(name) between 2 and 80),
  brand text not null default '' check (char_length(brand) <= 60),
  unit text not null default 'g' check (unit in ('g', 'ml')),
  portion numeric check (portion > 0 and portion <= 5000),
  kcal numeric not null check (kcal between 0 and 930),
  protein numeric not null check (protein between 0 and 100),
  carbs numeric not null check (carbs between 0 and 100),
  sugar numeric check (sugar between 0 and 100),
  fat numeric not null check (fat between 0 and 100),
  fiber numeric check (fiber between 0 and 100),
  salt numeric check (salt between 0 and 100),
  added_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  hidden boolean not null default false
);
alter table public.shared_foods add column if not exists locked boolean not null default false; -- mehrmals als falsch gemeldet: Nur der Betreiber gibt es wieder frei
create table if not exists public.shared_food_reports (
  ean text not null references public.shared_foods (ean) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ean, user_id)
);
update public.shared_foods f set locked = true where hidden and not locked and (select count(*) from public.shared_food_reports r where r.ean = f.ean and r.user_id is distinct from f.added_by) >= 2; -- was schon vorher gemeldet war
alter table public.shared_foods enable row level security;
alter table public.shared_food_reports enable row level security;
revoke all on public.shared_foods, public.shared_food_reports from anon, authenticated;
-- Lesen nur angemeldet, nur sichtbare Einträge und ohne added_by
grant select (ean, name, brand, unit, portion, kcal, protein, carbs, sugar, fat, fiber, salt) on public.shared_foods to authenticated;
drop policy if exists shared_foods_read on public.shared_foods;
create policy shared_foods_read on public.shared_foods for select to authenticated using (not hidden);

-- Teilen: neu anlegen oder eigenes Produkt verbessern. Fremde Einträge bleiben, außer ihr Besitzer hat sie zurückgezogen.
-- Antwort: 'ok', 'exists' (gibt es schon von jemand anderem), 'locked' (als falsch gemeldet), 'limit' (zu viele heute) oder 'bad' (Werte passen nicht)
create or replace function public.food_share(p_ean text, p_name text, p_brand text, p_unit text, p_portion numeric,
  p_kcal numeric, p_protein numeric, p_carbs numeric, p_sugar numeric, p_fat numeric, p_fiber numeric, p_salt numeric)
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); cur public.shared_foods; macro numeric; today int;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  p_name := btrim(coalesce(p_name, '')); p_brand := btrim(coalesce(p_brand, ''));
  macro := 4 * coalesce(p_protein, 0) + 4 * coalesce(p_carbs, 0) + 9 * coalesce(p_fat, 0) + 2 * coalesce(p_fiber, 0);
  if p_ean !~ '^[0-9]{8,14}$' or char_length(p_name) not between 2 and 80 or char_length(p_brand) > 60 or p_unit not in ('g', 'ml')
     or p_kcal is null or p_kcal not between 0 and 930 or p_protein is null or p_carbs is null or p_fat is null
     or least(p_protein, p_carbs, p_fat, coalesce(p_sugar, 0), coalesce(p_fiber, 0), coalesce(p_salt, 0)) < 0
     or greatest(p_protein, p_carbs, p_fat, coalesce(p_sugar, 0), coalesce(p_fiber, 0), coalesce(p_salt, 0)) > 100
     or p_protein + p_carbs + p_fat > 105 or coalesce(p_sugar, 0) > p_carbs + 1
     or (p_portion is not null and (p_portion <= 0 or p_portion > 5000))
     or p_kcal > macro * 1.5 + 40 or p_kcal < macro * 0.5 - 40 then
    return 'bad';
  end if;
  select count(*) into today from public.shared_foods where added_by = me and updated_at > now() - interval '1 day';
  if today >= 30 then return 'limit'; end if;
  perform pg_advisory_xact_lock(hashtext('satzbuch_food_' || p_ean));
  select * into cur from public.shared_foods where ean = p_ean;
  if found and cur.locked then return 'locked'; end if;
  if found and cur.added_by is distinct from me and not cur.hidden then return 'exists'; end if;
  if found and cur.hidden then delete from public.shared_food_reports where ean = p_ean and user_id = cur.added_by; end if; -- nur das eigene Zurückziehen, fremde Meldungen bleiben
  insert into public.shared_foods as f (ean, name, brand, unit, portion, kcal, protein, carbs, sugar, fat, fiber, salt, added_by)
  values (p_ean, p_name, p_brand, p_unit, p_portion, p_kcal, p_protein, p_carbs, p_sugar, p_fat, p_fiber, p_salt, me)
  on conflict (ean) do update set name = excluded.name, brand = excluded.brand, unit = excluded.unit, portion = excluded.portion,
    kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, sugar = excluded.sugar, fat = excluded.fat,
    fiber = excluded.fiber, salt = excluded.salt, added_by = me, updated_at = now(), hidden = false;
  return 'ok';
end $$;

-- Melden: Nach zwei Meldungen von anderen verschwindet das Produkt und ist gesperrt. Meldet es der, der es angelegt hat, zieht er es nur zurück.
create or replace function public.food_report(p_ean text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); n int; today int;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if not exists (select 1 from public.shared_foods where ean = p_ean) then return 'gone'; end if;
  select count(*) into today from public.shared_food_reports where user_id = me and created_at > now() - interval '1 day';
  if today >= 20 then return 'limit'; end if;
  insert into public.shared_food_reports (ean, user_id) values (p_ean, me) on conflict do nothing;
  select count(*) into n from public.shared_food_reports r join public.shared_foods f on f.ean = r.ean where r.ean = p_ean and r.user_id is distinct from f.added_by;
  update public.shared_foods set hidden = true, locked = locked or n >= 2 where ean = p_ean and (n >= 2 or added_by = me);
  return 'ok';
end $$;
revoke execute on function public.food_share(text, text, text, text, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric) from public, anon;
revoke execute on function public.food_report(text) from public, anon;
grant execute on function public.food_share(text, text, text, text, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric) to authenticated;
grant execute on function public.food_report(text) to authenticated;

-- Für den Betreiber:
--   Gemeldete und ausgeblendete Produkte:  select ean, name, brand, kcal, protein, carbs, fat, hidden, locked, (select count(*) from public.shared_food_reports r where r.ean = f.ean) meldungen from public.shared_foods f where hidden or exists (select 1 from public.shared_food_reports r where r.ean = f.ean);
--   Wieder freigeben:   delete from public.shared_food_reports where ean = '4000000000000'; update public.shared_foods set hidden = false, locked = false where ean = '4000000000000';
--   Selbst sperren:     update public.shared_foods set hidden = true, locked = true where ean = '4000000000000';
--   Ganz löschen:       delete from public.shared_foods where ean = '4000000000000';
