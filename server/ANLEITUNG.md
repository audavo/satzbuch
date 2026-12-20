# Konto-Server einrichten

Damit die App Konten anbietet, braucht sie ein Supabase-Projekt. Solange in `js/account.js` Adresse, Schlüssel oder Betreiber fehlen, sieht man in der App nichts davon.

Die Namen der Menüpunkte bei Supabase ändern sich manchmal leicht.

## 1. Projekt anlegen

1. Auf supabase.com ein Konto erstellen und ein neues Projekt anlegen.
2. Eine Region in der EU wählen, zum Beispiel **Frankfurt (eu-central-1)** oder Irland (eu-west-1). Das lässt sich später nicht mehr ändern.
3. Das Datenbank-Passwort im eigenen Passwortspeicher ablegen. Es kommt nirgends in die App.

## 2. Regeln einspielen

Links **SQL Editor** öffnen, den ganzen Inhalt von `schema.sql` einfügen und ausführen. Es muss „Success“ erscheinen.

## 3. Anmeldung einstellen

Unter **Authentication → Sign In / Providers → Email**:

- Email eingeschaltet, neue Registrierungen erlaubt (wer keinen Einladungscode hat, kommt trotzdem nicht rein)
- **Confirm email: aus** (steht weiter oben auf der Seite unter „User Signups“), solange kein eigener Mailversand eingerichtet ist
- Mindestlänge für Passwörter: 8

## 4. In der App eintragen

In `js/account.js` bei `SERVER`:

- `url`: die Adresse des Projekts (`https://….supabase.co`)
- `key`: der **Publishable key** (`sb_publishable_…`). Er ist öffentlich und darf ins Repo.
- `operator`, `address`, `contact`: Betreiber für die Datenschutzseite. Diese Angaben sind danach öffentlich sichtbar.

**Nie** den Secret key (`sb_secret_…` oder `service_role`) eintragen, verschicken oder in einen Chat kopieren. Er umgeht alle Regeln.

## 5. Freunde einladen

Im SQL Editor:

```sql
select * from public.neue_codes(10);
```

Jeder Code gilt für genau ein Konto.

## 6. Passwort vergessen

Ohne eigenen Mailversand setzt der Betreiber das Passwort im SQL Editor:

```sql
select public.passwort_setzen('mail@beispiel.de', 'neues-passwort');
```

Mit eigenem Mailversand geht es in der App von allein:

1. Unter **Authentication → Emails → SMTP Settings** den Maildienst eintragen. Der eingebaute Versand von Supabase reicht nicht, er verschickt nur 2 Mails pro Stunde.
2. In den Vorlagen „Reset password“ und „Confirm signup“ den Code `{{ .Token }}` statt des Links einsetzen. Links öffnen auf dem iPhone Safari statt der App.
3. In `js/account.js` `mail: true` setzen.

## Vor dem ersten Einsatz prüfen

- Registrieren mit falschem und mit bereits benutztem Code muss scheitern.
- Zwei Testkonten anlegen: Keines darf Daten des anderen sehen.
- Konto löschen: Der Nutzer und seine Zeile in `app_state` müssen weg sein.

## Auf dem eigenen Rechner testen

`python3 tools/testserver.py` baut den Server nach. Wie man ihn in der App einschaltet, steht oben in der Datei.
