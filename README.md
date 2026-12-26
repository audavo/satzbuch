# Satzbuch

Deine Trainings-App fürs iPhone: Trainingspläne für Kraft, Laufen, Hyrox, Functional und Beweglichkeit mit Zyklus und leichten Wochen, Satz-Log mit Gewichtsvorschlägen, Auswertung, Übungsanleitungen und Ernährung mit Barcode-Scanner (Open Food Facts) und Bundeslebensmittelschlüssel.

Die App ist eine Web-App (PWA). Sie wird kostenlos über GitHub Pages veröffentlicht und auf dem iPhone über Safari zum Home-Bildschirm hinzugefügt. Danach läuft sie im Vollbild und funktioniert auch offline.

Adresse: https://audavo.github.io/satzbuch/

## Dateien

| Pfad | Inhalt |
|---|---|
| `index.html`, `styles.css` | Grundgerüst und Gestaltung |
| `js/core.js` | Hilfsfunktionen, Daten, Speicher, Claude-Brücke, Übungssuche, Gewichtsschritte |
| `js/planrules.js`, `js/fragen.js` | Fragen für einen Plan und die festen Regeln, nach denen er entsteht. Gleiche Angaben ergeben den gleichen Plan |
| `js/training.js` | Pläne, Zyklus, Vorschläge, Training, Verlauf, Auswertung, Fortschritt |
| `js/load.js`, `js/figure.js` | Belastung und Erholung pro Muskel, Muskelbild |
| `js/nutrition.js`, `js/ziele.js` | Ernährung: Tag, Woche, Monat, Suche, Scanner, Gerichte. Tagesziele aus den Körperdaten |
| `js/body.js`, `js/profile.js` | Gewicht und Umfänge, Profil |
| `js/home.js`, `js/onboard.js`, `js/begriffe.js` | Startseite, Einstieg für neue Nutzer, Fachwörter einfach erklärt |
| `js/account.js` | Konto mit E-Mail und Passwort, Abgleich zwischen Geräten, Datenschutzseite |
| `js/push.js` | Benachrichtigungen aufs Handy |
| `js/chat.js` | Coach, vorbereitet und noch ausgeschaltet |
| `js/nav.js`, `js/main.js` | Seitenwechsel, Zurück-Geste, Anzeige, Tipp-Aktionen, Eingaben, Backup, Start |
| `catalog.js`, `guides.js` | Übungskatalog mit Muskelgruppen, fest eingebaute Anleitungen |
| `data/` | Lebensmittel: `bls.json` (Bundeslebensmittelschlüssel, erzeugt mit `tools/make-bls.py`) und `alltag.json` (Alltagsnamen und Portionen) |
| `sw.js` | Service Worker für den Offline-Modus |
| `vendor/zxing.min.js` | Barcode-Erkennung (ZXing, Apache-2.0) |
| `server/` | Regeln, Funktionen und Anleitung für den Konto-Server (Supabase) |
| `tools/` | Icons neu zeichnen (`make-icons.js`), Lebensmittel erzeugen (`make-bls.py`), nachgebauter Konto-Server zum Testen (`testserver.py`) |
| `docs/regeln.md` | Trainings- und Ernährungsregeln mit Quellen |
| `CLAUDE.md` | Einstieg für Entwickler: Architektur, Daten, Entscheidungen, offene Punkte |

## Entwickeln und veröffentlichen

Dieses Repository ist die einzige Arbeitskopie. GitHub Pages veröffentlicht den Branch `main`, jeder Push ist also nach ein bis zwei Minuten live.

1. Vor jeder Arbeit `git pull`.
2. Ändern und lokal testen: `python -m http.server 8765 --bind 127.0.0.1`, dann http://localhost:8765 öffnen.
3. Bei Änderungen an der App `APP_VERSION` in `js/main.js` und `CACHE` in `sw.js` gemeinsam hochzählen.
4. Committen und `git push`.

Die Einzelheiten stehen in der [CLAUDE.md](CLAUDE.md).

Im Code stehen keine Daten von Nutzern. Trainings- und Ernährungsdaten bleiben auf dem iPhone, mit Konto liegen sie zusätzlich auf dem Konto-Server.

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen.
2. Teilen-Symbol → **Zum Home-Bildschirm** → **Hinzufügen**.
3. Satzbuch über das neue Icon starten.

## Daten aus dem Claude-Artifact übernehmen

1. Das Satzbuch-Artifact auf dem iPhone öffnen und oben auf **Export** tippen. Die Datei z. B. in **Dateien → iCloud Drive** sichern.
2. In der App oben rechts auf das **Profil** → **Einstellungen und Backup** → **Backup-Datei auswählen** → die Datei wählen → **Ersetzen**.

## Claude ohne Zusatzkosten nutzen (Chat-Brücke)

Pläne und Ernährung funktionieren ganz ohne Claude. Wer mag, lässt einen Plan prüfen, ein Etikett lesen oder Essen schätzen, über den eigenen Claude-Chat (einschalten unter **Profil → Einstellungen und Backup**):

1. In der App **Text kopieren und Claude öffnen** antippen.
2. In Claude einfügen und abschicken (beim Etikett vorher das Foto anhängen).
3. Claudes Antwort kopieren, in der App einfügen, **Übernehmen**.

## Updates

Die App holt sich eine neue Version im Hintergrund. Am schnellsten geht es so: App öffnen, ganz schließen, wieder öffnen. Die Version steht unter **Profil → Einstellungen und Backup**. Wer Satzbuch auf zwei Geräten mit demselben Konto nutzt, öffnet die App nach einem Update auf beiden.

## Backup

Ohne Konto liegen die Daten nur auf dem iPhone. Dann im **Profil** unter **Einstellungen und Backup** → **Backup speichern** regelmäßig eine Kopie in iCloud Drive ablegen. Wenn du die App vom Home-Bildschirm löschst, sind die Daten sonst weg. Mit Konto liegt zusätzlich eine Kopie auf dem Server.
