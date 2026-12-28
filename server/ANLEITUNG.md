# Konto-Server einrichten

Damit die App Konten anbietet, braucht sie ein Supabase-Projekt. Solange in `js/account.js` Adresse, Schlüssel oder Betreiber fehlen, sieht man in der App nichts davon.

Die Namen der Menüpunkte bei Supabase ändern sich manchmal leicht.

## 1. Projekt anlegen

1. Auf supabase.com ein Konto erstellen und ein neues Projekt anlegen.
2. Eine Region in der EU wählen, zum Beispiel **Frankfurt (eu-central-1)** oder Irland (eu-west-1). Das lässt sich später nicht mehr ändern.
3. Das Datenbank-Passwort im eigenen Passwortspeicher ablegen. Es kommt nirgends in die App.

## 2. Regeln einspielen

Links **SQL Editor** öffnen, den ganzen Inhalt von `schema.sql` einfügen und ausführen. Es muss „Success“ erscheinen.

**Nach einem Update** dieselbe Datei noch einmal ganz ausführen, vorhandene Daten bleiben. Vor Fassung 2.23.0 der App gilt das für `schema.sql` (ältere Stände, Zustimmung) und `schema_foods.sql` (Sperre für gemeldete Produkte). Erst der Server, dann die App: Der Datenschutztext der App beschreibt schon den neuen Server.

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

**Daten verloren?** Der Server hebt pro Konto die letzten fünf Stände auf, höchstens einen pro Tag und dazu einen, wenn auf einmal mehr als die Hälfte fehlt:

```sql
select * from public.alte_staende('mail@beispiel.de');
select public.stand_zurueck('mail@beispiel.de', 123);
```

Die Nummer steht in der Spalte `rev`. Beim nächsten Öffnen lädt die App diesen Stand.

## 7. Gemeinsame Produktliste

Im **SQL Editor** den Inhalt von `schema_foods.sql` ausführen. Danach finden alle Nutzer die Produkte, die andere mit Barcode angelegt haben. Ohne diesen Schritt läuft die App trotzdem, sie teilt dann nur nichts.

Am Ende der Datei stehen Befehle, mit denen du gemeldete Produkte ansiehst, wieder freigibst, selbst sperrst oder löschst. Nach zwei Meldungen von anderen ist ein Produkt gesperrt, und nur du kannst es freigeben.

## 8. Coach (Fragen an Claude in der App)

Der Coach kostet pro Frage Geld. Abgerechnet wird über ein eigenes Konto bei Anthropic, ein Claude-Abo reicht dafür nicht automatisch. Solange `chat: false` in `js/account.js` steht, sieht man in der App nichts davon.

1. Auf **platform.claude.com** anmelden oder ein Konto anlegen. Unter **Billing** Guthaben kaufen und unter **Spend limits** eine monatliche Obergrenze setzen. Bei Claude Max, Ultra und Team gehört monatliches Guthaben dazu, das man auf claude.ai unter **Settings → Billing → API credits** erst mit dem Konto verbinden muss.
2. Unter **platform.claude.com/keys/api-keys** auf **Create key** klicken, bei der Frage nach anderen Wegen auf **Somewhere else**. **Expires:** „Never“, sonst hört alles an dem Tag auf. **Linked account:** der eigene Name. **Scope:** der Standard-Workspace, nicht „Organization“, sonst lehnt Anthropic die Anfragen ab. Der Schlüssel wird nur einmal gezeigt und ist geheim: nur bei Supabase eintragen, nie in die App, ins Repo oder in einen Chat.
3. Bei Supabase unter **Edge Functions → Secrets** eintragen: Name `ANTHROPIC_API_KEY`, Wert der Schlüssel. Wer ein anderes Modell will, trägt zusätzlich `CHAT_MODEL` ein, zum Beispiel `claude-sonnet-5-5` oder `claude-haiku-5-5`. Ohne Eintrag gilt `claude-opus-5-5`.
4. Im **SQL Editor** den Inhalt von `schema_chat.sql` ausführen. Darin stehen auch die Grenzen: 20 Fragen pro Person und 200 für alle zusammen am Tag.
5. Unter **Edge Functions → Deploy a new function → Via Editor** den Namen `chat` vergeben, den Inhalt von `functions/chat/index.ts` einfügen und auf **Deploy function** klicken.
6. Testen, bevor alle es sehen: In der App auf dem eigenen Rechner in `satzbuch.testserver` nur `{"chat": true}` eintragen. Dann spricht sie mit dem echten Server. Meldet die Funktion trotz Anmeldung immer „Bitte melde dich neu an“, in ihren Einstellungen die Prüfung „Verify JWT“ ausschalten. Die Funktion prüft die Anmeldung selbst.
7. In `js/account.js` `chat: true` setzen und veröffentlichen.

Abschalten geht sofort: den Schlüssel bei Anthropic löschen oder die Funktion bei Supabase entfernen.

## 9. Benachrichtigungen aufs Handy

Damit meldet sich das Handy, wenn die Pause vorbei ist, und erinnert auf Wunsch ans Training. Das kostet nichts extra, und es gibt keinen Schlüssel einzutragen: Die Funktion legt ihr Schlüsselpaar beim ersten Aufruf selbst an.

1. Im **SQL Editor** den Inhalt von `schema_push.sql` ausführen. Steht dort eine andere Projektadresse oder ein anderer öffentlicher Schlüssel als in `js/account.js`, vorher anpassen. Meldet Supabase, dass `pg_cron` oder `pg_net` fehlt, beide unter **Database → Extensions** einschalten und noch einmal ausführen.
2. Unter **Edge Functions → Deploy a new function → Via Editor** den Namen `push` vergeben, den Inhalt von `functions/push/index.ts` einfügen und auf **Deploy function** klicken.
3. Eine Minute warten, dann im SQL Editor prüfen: `select k from push.config;` Es müssen vier Zeilen dastehen: `url`, `apikey`, `secret` und `keys` (`tokens` kommt mit der ersten Nachricht dazu). Fehlt `keys`, zeigt `select status_code, content from net._http_response order by id desc limit 5;`, was die Funktion geantwortet hat. „Verify JWT“ kann eingeschaltet bleiben, der öffentliche Schlüssel genügt dafür. Nur wenn dort trotzdem 401 steht, die Prüfung in den Einstellungen der Funktion ausschalten, sie prüft den Aufruf selbst.
4. In `js/account.js` `push: true` setzen und veröffentlichen.
5. Auf einem echten iPhone testen: Satzbuch vom Home-Bildschirm öffnen, im Profil „Mitteilungen aufs Handy“ einschalten, „Probe schicken“ tippen und das Handy sperren.

So läuft es: Alle 10 Sekunden schaut die Datenbank, ob gleich etwas fällig ist. Nur dann ruft sie die Funktion, die bis zur genauen Sekunde wartet und die Nachricht verschlüsselt an Apple, Google oder Mozilla gibt. Kommt lange nichts an, stehen Fehler unter **Edge Functions → push → Logs**. Bei Apple heißt `BadJwtToken`, dass der Ausweis des Servers nicht stimmt, `BadDeviceToken`, dass es die Adresse des Handys nicht gibt.

Abschalten: `select cron.unschedule('satzbuch-push');`. Das Schlüsselpaar in `push.config` nicht löschen, sonst müssen alle ihre Benachrichtigungen neu einschalten (die App macht das beim nächsten Öffnen von allein).

## 10. Nährwerttabelle vom Foto

Findet der Barcode nichts, fotografiert man die Nährwerttabelle, und die Werte stehen im Formular. Das Foto geht dafür über die Funktion `etikett` an ein kleines Modell von Anthropic. Nutzer brauchen dort kein Konto, bezahlt wird über das des Betreibers: rund 0,05 Cent je Foto (Stand Dezember 2026). Solange `label: false` in `js/account.js` steht, sieht man in der App nichts davon.

1. Konto, Guthaben, Obergrenze und Schlüssel wie beim Coach (Abschnitt 8, Punkte 1 bis 3). Ist der Schlüssel `ANTHROPIC_API_KEY` schon eingetragen, gilt er für beides. Ein anderes Modell steht bei Bedarf in `LABEL_MODEL`, ohne Eintrag gilt `claude-haiku-5-5`.
2. Im **SQL Editor** den Inhalt von `schema_etikett.sql` ausführen. Darin stehen auch die Grenzen: 30 Fotos pro Person und 400 für alle zusammen am Tag.
3. Unter **Edge Functions → Deploy a new function → Via Editor** den Namen `etikett` vergeben, den Inhalt von `functions/etikett/index.ts` einfügen und auf **Deploy function** klicken.
4. Testen, bevor alle es sehen: In der App auf dem eigenen Rechner in `satzbuch.testserver` nur `{"label": true}` eintragen. Dann spricht sie mit dem echten Server.
5. In `js/account.js` `label: true` setzen, Version hochzählen und veröffentlichen.

Abschalten geht sofort: die Funktion bei Supabase entfernen. Die Werte trägt man dann wieder von Hand ein.

## Vor dem ersten Einsatz prüfen

- Registrieren mit falschem und mit bereits benutztem Code muss scheitern.
- Zwei Testkonten anlegen: Keines darf Daten des anderen sehen.
- Konto löschen: Der Nutzer und seine Zeilen in `app_state`, `app_state_old` und `consents` müssen weg sein.

## Auf dem eigenen Rechner testen

`python3 tools/testserver.py` baut den Server nach. Wie man ihn in der App einschaltet, steht oben in der Datei.
