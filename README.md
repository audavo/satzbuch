# Satzbuch

Deine Trainings-App fürs iPhone: Trainingsplan mit Zyklus (RIR pro Woche, Deload), Satz-Log mit Gewicht, Wiederholungen und RIR, Gewichtsvorschläge, Ernährung mit Live-Barcode-Scanner (Open Food Facts) und Übungsanleitungen.

Die App ist eine Web-App (PWA). Sie wird kostenlos über GitHub Pages veröffentlicht und auf dem iPhone über Safari zum Home-Bildschirm hinzugefügt. Danach läuft sie im Vollbild und funktioniert auch offline.

Adresse: https://audavo.github.io/satzbuch/

## Dateien

| Pfad | Inhalt |
|---|---|
| `index.html`, `styles.css` | Grundgerüst und Gestaltung |
| `js/core.js` | Hilfsfunktionen, Daten, Speicher, Claude-Brücke, Übungskatalog-Suche |
| `js/planrules.js` | Feste Plan-Regeln: Aufteilung, Länge, Übungszahl, Sätze und Übungsauswahl, damit gleiche Angaben den gleichen Plan ergeben |
| `js/load.js` | Belastung über alle Pläne: Erholung pro Muskel, Sätze pro Woche, Pause erkennen |
| `js/training.js` | Pläne, Zyklus, Training, Übungsblatt (Anleitung, Notiz, Tauschen), Auswertung, Fortschritt |
| `js/nutrition.js` | Ernährung: Tag, Woche, Monat, Scanner, Open Food Facts |
| `js/account.js` | Konto mit E-Mail und Passwort, Abgleich zwischen Geräten, Datenschutzseite |
| `js/main.js` | Anzeige, Tipp-Aktionen, Eingaben, Backup, Start |
| `catalog.js` | Übungskatalog mit Muskelgruppen für Alternativen |
| `guides.js` | Fest eingebaute Übungsanleitungen |
| `sw.js` | Service Worker für den Offline-Modus |
| `vendor/zxing.min.js` | Barcode-Erkennung (ZXing, Apache-2.0) |
| `tools/make-icons.js` | Erzeugt die App-Icons neu: `node tools/make-icons.js` |
| `server/` | Regeln und Anleitung für den Konto-Server (Supabase) |
| `tools/testserver.py` | Nachgebauter Konto-Server zum Testen |
| `CLAUDE.md` | Einstieg für Entwickler: Architektur, Regeln, Entscheidungen, offene Punkte |

## Entwickeln und veröffentlichen

Dieses Repository ist die einzige Arbeitskopie. GitHub Pages veröffentlicht den Branch `main`, jeder Push ist also nach ein bis zwei Minuten live.

1. Vor jeder Arbeit `git pull`.
2. Ändern und lokal testen: `python -m http.server 8765 --bind 127.0.0.1`, dann http://localhost:8765 öffnen.
3. Bei Änderungen an der App `APP_VERSION` in `js/main.js` und `CACHE` in `sw.js` gemeinsam hochzählen.
4. Committen und `git push`.

Die Einzelheiten stehen in der [CLAUDE.md](CLAUDE.md).

Im Code stehen keine persönlichen Daten. Trainings und Ernährungsdaten bleiben auf dem iPhone, mit Konto liegen sie zusätzlich auf dem Konto-Server.

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen.
2. Teilen-Symbol → **Zum Home-Bildschirm** → **Hinzufügen**.
3. Satzbuch über das neue Icon starten.

## Daten aus dem Claude-Artifact übernehmen

1. Das Satzbuch-Artifact auf dem iPhone öffnen und oben auf **Export** tippen. Die Datei z. B. in **Dateien → iCloud Drive** sichern.
2. In der App oben rechts auf das **Profil** → **Einstellungen und Backup** → **Backup-Datei auswählen** → die Datei wählen → **Ersetzen**.

## Claude ohne Zusatzkosten nutzen (Chat-Brücke)

Plan erstellen, Plan einfügen, Etikett lesen und Essen schätzen laufen über deinen normalen Claude-Chat:

1. In der App **Text kopieren und Claude öffnen** antippen.
2. In Claude einfügen und abschicken (beim Etikett vorher das Foto anhängen).
3. Claudes Antwort kopieren, in der App einfügen, **Übernehmen**.

## Updates

Die App holt sich eine neue Version im Hintergrund. Am schnellsten geht es so: App öffnen, ganz schließen, wieder öffnen. Die Version steht unter **Profil → Einstellungen und Backup**.

## Backup

Die Daten liegen nur auf dem iPhone. Im **Profil** unter **Einstellungen und Backup** → **Backup speichern** regelmäßig eine Kopie in iCloud Drive ablegen. Wenn du die App vom Home-Bildschirm löschst, sind die Daten sonst weg.
