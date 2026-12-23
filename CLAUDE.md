# Satzbuch

Fitness-App fürs iPhone: Trainingspläne mit Zyklus, Satz-Log mit Gewichtsvorschlägen, Auswertung und Ernährung mit Barcode-Scanner. Sie ist eine reine Web-App (PWA) und läuft vom Home-Bildschirm im Vollbild, auch offline.

- Live: https://audavo.github.io/satzbuch/
- Kein Build, keine npm-Abhängigkeiten. Alle Daten liegen im `localStorage` des Geräts. Dazu kommt ein Konto mit Abgleich über Supabase. Neue Nutzer legen es zuerst an, wer schon Daten auf dem Handy hat, kann ohne weitermachen. Angezeigt wird es nur, wenn in `SERVER` in `js/account.js` auch der Betreiber steht.
- GitHub Pages veröffentlicht `main` ab Root. **Jeder Push auf `main` geht direkt live.**

## Zusammenarbeit

- Der Betreiber ist kein Entwickler. Auf Deutsch antworten, einfach erklären, Ergebnis zuerst, ohne Fachjargon.
- Maßstab ist immer die installierte iPhone-App. Anleitungen also für iPhone und Safari schreiben. Die App begann als Claude-Artifact, diese Fassung wird nicht weiterentwickelt.
- Vorschläge müssen im Studio umsetzbar sein. Rückmeldungen kommen aus dem echten Training und haben Vorrang vor der Theorie.

## Das Wichtigste zuerst

1. **Bei jeder Änderung an ausgelieferten Dateien zwei Werte gemeinsam hochzählen:** `APP_VERSION` in `js/main.js` und `CACHE` in `sw.js` (`satzbuch-vN` → `vN+1`). Bleibt `sw.js` unverändert, bemerken installierte Apps das Update nicht und laufen mit den alten Dateien weiter. Reine Doku-Änderungen wie diese Datei brauchen das nicht.
2. **Neue Datei = zwei Einträge:** `<script>` in `index.html` (Reihenfolge beachten) und `ASSETS` in `sw.js`. Fehlt auch nur eine Datei aus `ASSETS` auf dem Server, schlägt die Installation des Service Workers fehl und alle bleiben auf der alten Version.
3. **Nutzerdaten nie gefährden.** Ohne Konto gibt es keine Kopie auf einem Server. Gespeicherte Felder nicht umbenennen oder umdeuten, ohne alte Daten beim Start zu übernehmen.
4. **Das Repo ist öffentlich.** Keine Namen, E-Mails, Schlüssel oder echten Trainingsdaten in Code, Beispielen oder Commits. Einzige Ausnahme sind die Betreiberangaben und der öffentliche Schlüssel in `SERVER` (`js/account.js`), vom Betreiber so freigegeben. Commits mit der GitHub-noreply-Adresse machen (Einrichtung unter „Arbeiten an mehreren Rechnern“).
5. **Nur nach ausdrücklicher Freigabe pushen**, weil jeder Push sofort live ist.
6. **Ziel ist das iPhone.** Bei 375 bis 390 px Breite testen, hell und dunkel. Alle Texte in der App sind Deutsch, per Du, kurz und ohne Fachjargon.

## Lokal starten und prüfen

```
python -m http.server 8765 --bind 127.0.0.1
node --check js/training.js
```

Dann http://localhost:8765 öffnen. Über `file://` läuft der Service Worker nicht.

- **Alte Dateien in der Vorschau:** Der Service Worker liefert immer aus seinem Cache. Nach Änderungen Service Worker abmelden, Caches löschen und neu laden (in den Entwicklertools unter „Application“).
- **Automatische Tests gibt es nicht.** Änderungen im Browser durchspielen und die Konsole auf Fehler prüfen. Alle Funktionen und `S` sind global, man kann sie dort direkt aufrufen, z. B. `suggestion(curPlan().days[0].exercises[0], curPlan())`.
- **Bei Umbenennen oder Löschen von Dateien** den Umstieg testen: erst die alte Version laden, dann die neue.

## Architektur

Vanilla JavaScript als klassische Scripts (keine ES-Module), die sich **einen globalen Namensraum teilen**. Ein doppelter `const`-Name in zwei Dateien ist deshalb ein Startfehler. Ladereihenfolge:

| Datei | Inhalt |
|---|---|
| `vendor/zxing.min.js` | Barcode-Erkennung (ZXing, Apache-2.0), nicht bearbeiten |
| `guides.js` | Fest eingebaute Übungsanleitungen (`window.SATZ_GUIDES`) |
| `catalog.js` | Übungskatalog (`window.SATZ_CATALOG`): Muskelgruppen, Übungen, Namensregeln |
| `js/core.js` | Hilfsfunktionen, Parser, Zustand `S`, Speichern, Claude-Brücke, Katalogsuche, Gewichtsschritte |
| `js/planrules.js` | Feste Regeln, aus denen das Plan-Gerüst entsteht (`buildSkeleton`) |
| `js/load.js` | Belastung pro Muskel: Erholung, Sätze pro Woche, Trainingspause erkennen |
| `js/training.js` | Pläne, Zyklus, Vorschläge, laufendes Training, Verlauf, Auswertung, Fortschritt |
| `js/nutrition.js` | Ernährung, Scanner, Open Food Facts, Grundlebensmittel aus dem BLS (`blsSearch`), gemeinsame Produktliste (`sharedByEan`, `shareFood`) |
| `js/body.js` | Körpermaße und Gewicht (`bodyPanel`), Ansicht „Körper“ |
| `js/figure.js` | Muskelbild: welche Muskeln ein Tag trifft (`dayMuscles`), gezeichnete Figur (`muscleFigure`) |
| `js/profile.js` | Profilseite (`viewProfile`), Grunddaten (`about`, `setMe`), Trainingsprofil ändern |
| `js/onboard.js` | Einstieg für neue Nutzer (`viewOnboard`), Testmodus, Speichern am Ende (`obCommit`) |
| `js/account.js` | Konto: Anmelden, Abgleich mit dem Server (`syncLoop`), Datenschutzseite. Regeln auf dem Server: `server/schema.sql`, Einrichten: `server/ANLEITUNG.md` |
| `js/chat.js` | Coach: Fragen an Claude über den eigenen Server (`chatAsk`), Zusammenfassung der Daten (`chatContext`), Zustimmung, Verlauf. Sichtbar nur mit `SERVER.chat` |
| `js/begriffe.js` | Fachwörter einfach erklärt (`TERMS`, Blatt `#termsheet`, Seite „Begriffe“), Hilfe im ersten Training, Nachfrage bei leerem Gewicht, Rückmeldung per E-Mail |
| `js/home.js` | Startseite „Heute“ (`viewStart`), Titelzeile (`PAGES`, `renderHead`), Ringe, Kacheln, Zurück-Ziel |
| `js/main.js` | `render()`, Navigation, alle Klicks und Eingaben, Backup, Start (`boot`) |

Dazu `data/bls.json` (Bundeslebensmittelschlüssel, erzeugt mit `tools/make-bls.py`, nicht von Hand ändern), `styles.css`, `index.html` (Grundgerüst, Fehleranzeige mit „App neu laden“), `sw.js` und `tools/make-icons.js` (zeichnet die Icons neu, gehört nicht zur App). `app.js` ist **kein Teil der App**, siehe Entscheidungen.

### Anzeige und Aktionen

- `S` ist der gesamte Zustand. `S.ui` und `S.form` sind flüchtig und werden nicht gespeichert.
- `render()` baut die Ansicht aus `VIEWS[S.view]` als HTML-Text komplett neu. Danach folgen Pausenleiste und Blätter (`#sheet`, `#entrysheet`). `#bridge`, `#datasheet` und `#termsheet` haben eigene Render-Funktionen.
- **Klicks:** `data-act="…"` am Element, dazu ein `case` im großen `switch` in `main.js`. Keine einzelnen Event-Listener.
- **Eingaben:** `data-bind="…"` und `data-f="feld"`, verarbeitet in `onBind()`. Beim Tippen kein `render()`, sonst verliert das Feld den Fokus. Dafür gibt es `saveSoon()`.
- **Immer `esc()`** für Nutzereingaben und fremde Daten (Open Food Facts, Claude-Antworten) im HTML.
- Nach Datenänderungen `save()` und dann `render()` aufrufen.
- **Navigation:** `go(view)` setzt auch den Hash in der Adresse, darüber funktioniert „Zurück“. Unten gibt es vier Bereiche: Start, Training, Ernährung, Fortschritt. Alles andere sind Unterseiten mit Zurück-Knopf.
- **Neue Ansicht = zwei Einträge:** `VIEWS` in `main.js` und `PAGES` in `home.js` (Titel, zugehöriger Bereich `nav`, bei Unterseiten `up`). Der Titel steht in der Titelzeile als `<h1>`, in den Ansichten selbst also nur `<h2>` und `<h3>`. `go()` merkt sich in `S.ui.back`, woher man kam, `backTarget()` führt dorthin zurück.
- **Meldungen nach einer Aktion:** `S.ui.flash = '…'` setzen. `flash()` zeigt sie einmal, aber nur in Ansichten, die `flash()` einbauen.
- **Übungsvorschläge beim Tippen:** `data-ac="ex"` am Eingabefeld genügt, den Rest macht `acShow()`.
- **Bearbeiten** läuft je nach Ansicht anders: Der Plan wird direkt geändert, immer nur ein Tag und eine Übung offen (`S.ui.editDay`, `S.ui.editEx`). Ein gespeichertes Training wird als Entwurf in `S.ui.hed` geändert und erst mit „Speichern“ übernommen.
- Farben nur über die CSS-Variablen in `:root`. Standard ist die dunkle Palette aus dem Farbkonzept: Hintergrund `#11141A`, Flächen `#1A202C`, Kobaltblau `#3B82F6` für Aktives (laufende Übung, Pause, Tabs), Smaragdgrün `#10B981` für Erledigtes, Amber `#F59E0B` (`--signal`) für Pausenende, Grau `#94A3B8` für Nebentext. Blaue Schrift nimmt `--accent-text`, Flächen und Ringe `--accent`. Karten haben den Rand `--card-line` (im dunklen Modus unsichtbar). Auf farbigen Flächen steht Text in `--accent-fg`, `--good-fg`, `--bad-fg` oder `--signal-fg`, nie fest `#fff`, sonst ist er im dunklen Modus kaum lesbar. Alle Paare haben mindestens 4,5:1 Kontrast.
- **Darstellung:** `data-theme` an `<html>` ist `dark` (Standard), `light` oder `auto`. Gesetzt vor dem ersten Zeichnen im Kopf von `index.html`, gewählt unter „Daten & Backup“, gespeichert pro Gerät unter `satzbuch.theme` (nicht im Backup).

### Daten

`localStorage`-Schlüssel `satzbuch.v1`. **Ein neues Feld auf oberster Ebene muss in `S`, `dataPayload()` und `applyData()`** stehen, sonst geht es beim nächsten Laden verloren. Das Backup nutzt dieselben Funktionen. Die Datei hat die Form `{app: 'satzbuch', version: 2, exportedAt, data}`. Laden **ersetzt** alles, es wird nicht zusammengeführt.

| Feld | Inhalt |
|---|---|
| `rev` | Stand der Daten (`DATA_REV`). Einmalige Korrekturen gehören in `migrateData()` und laufen nur, wenn `rev` älter ist, nie bei jedem Start |
| `profile` | Angaben aus der Plan-Erstellung. `did` (nie, etwas, regel), `pause` und `tech` gibt es seit 2.19.0, bei älteren Daten fehlen sie |
| `plans`, `sel` | Pläne und Id des gewählten Plans. `plan.rir` ist Zyklus 1, `plan.cycles = [{from, rir}]` gilt ab dem genannten Zyklus, `plan.cycAck` merkt sich das beantwortete Angebot |
| `workouts` | Gespeicherte Einheiten, neueste zuerst |
| `active` | Laufendes Training oder `null`. `rest` ist die laufende Pause (nur über `setRest()` ändern), `lastAt` der Zeitpunkt des letzten Hakens |
| `nut` | `days` (Einträge, Wasser), `foods` (bekannte Produkte), `goals` |
| `body` | Messungen `{id, at, weight, shoulders, chest, hips, glutes, armL, armR, legL, legR, neck}`, neueste zuerst, alle Werte optional |
| `me` | Grunddaten aus dem Profil `{name, sex, age, height}`, alle optional. Alter, Größe und Geschlecht stehen auch in `nut.goals.body`, `setMe()` hält beide gleich. Der Name geht nie in einen Claude-Prompt |
| `nut.foods` | Bekannte Produkte. `source` ist `off`, `bls`, `shared` oder fehlt (selbst angelegt), `shared: true` heißt „von diesem Nutzer geteilt“ |
| `exinfo`, `exnotes`, `exset` | Pro Übung: geladene Erklärung, eigene Notiz, Gewichtsschritt (`step`) oder eigene Gewichtsliste (`weights`). Schlüssel ist `exSlug(name)` |

Sätze haben im laufenden Training und nach dem Speichern **verschiedene Formen**:

- Laufend, Text aus den Feldern: `{w, r, t, d, rpe, done, drop?}`
- Gespeichert (`savedSet()`), je nach `mode` der Übung:
  - `kraft`: `{weight, reps, rpe, drop?}`
  - `zeit`: `{sec, weight, rpe}`
  - `strecke`: `{dist, sec, rpe}`, `dist` in Metern

Die Intensität wird immer als **RPE** gespeichert. Bei `plan.scale === 'rir'` rechnet nur die Anzeige um: RIR = 10 − RPE („Wiederholungen im Tank“).

### Konto und Abgleich

- **Das Handy ist der Hauptspeicher.** Auf dem Server liegt pro Konto ein Datensatz mit dem Inhalt von `dataPayload()`, ohne `active`. Jede Speicherung läuft über `lsWrite()` und stößt dort mit `accChanged()` den Abgleich an, 4 Sekunden später.
- `satzbuch.konto` enthält Anmeldung, `rev` (letzter bekannter Stand des Servers) und `hash` (Daten beim letzten gemeinsamen Stand). Weicht der Hash ab, gibt es Änderungen auf dem Handy. Der Server nimmt nur an, was auf seinem aktuellen `rev` aufbaut.
- Haben beide Seiten Änderungen, führt `syncMerge()` sie zusammen. Dabei geht nichts verloren, Gelöschtes kann aber wieder auftauchen. **Ein neues Feld auf oberster Ebene braucht dort eine Regel**, sonst gilt der Wert vom Handy.
- **Konto zuerst (`accGate`):** Auf einem Handy ohne Konto und ohne Daten zeigt die App nur Begrüßung (`viewGate`), Anmeldung und Datenschutz, danach folgt der Einstieg. Sobald irgendwelche Daten da sind, sperrt nichts. Das ist nur eine Sperre in der Oberfläche, geschützt werden die Daten auf dem Server.
- Liegen beim ersten Anmelden auf beiden Seiten Daten, entscheidet der Nutzer (`choice`). Nie ohne Frage überschreiben.
- `syncHeld()` verhindert, dass fremde Daten ankommen, während jemand tippt oder ein Formular offen hat. Neue Formulare in `S.ui` dort eintragen.
- Abmelden entfernt die Daten vom Handy und geht deshalb nur, wenn alles gesichert ist.
- In die App gehört nur der öffentliche Schlüssel (`sb_publishable_…`), nie `sb_secret_…` oder `service_role`. Mehr als Anmelden und die Funktionen aus `schema.sql` darf er nicht erlauben.
- Testen ohne echten Server: `tools/testserver.py`. `localhost:8765` und `127.0.0.1:8765` haben getrennten Speicher und verhalten sich wie zwei Handys.

### Coach

- Weg: App → Edge Function `chat` (`server/functions/chat/index.ts`) → Claude. Der API-Schlüssel steht nur bei Supabase. Einrichten: `server/ANLEITUNG.md`, Abschnitt 8.
- Nur mit Konto, ab 18 (`CHAT_AGE`) und nach Zustimmung, weil Gesundheitsdaten an Anthropic gehen. Die Zustimmungsseite zeigt genau den Text, der mitgeht (`chatContext()`). **Kommt dort etwas Neues hinein, muss es auch in `viewPrivacy()` stehen.** Name, E-Mail und Notizen gehen nie mit.
- Der Verlauf liegt nur auf dem Handy (`satzbuch.chat`), nicht im Backup und nicht im Konto. Beim Abmelden wird er gelöscht.
- Grenzen pro Tag stehen in `server/schema_chat.sql`. Regeln für die Antworten stehen im Text `RULES` auf dem Server, dafür braucht es kein App-Update.
- Testen ohne Kosten: `tools/testserver.py` mit `chat:true`.

### Service Worker

Jede Version wird als ein vollständiger Satz Dateien mit `cache: 'reload'` geladen. App-Dateien kommen danach nur aus diesem Cache. Übernimmt eine neue Version, lädt `index.html` die Seite einmal neu. Anfragen an Open Food Facts gehen immer ins Netz.

### iPhone und fremde Dienste

- **Pausenton:** iOS erlaubt Ton erst nach einem Tippen, darum `ensureAudio()` bei einer Tipp-Aktion aufrufen. Während des Trainings hält `requestWake()` den Bildschirm an. iOS gibt die Sperre bei jedem App-Wechsel frei, deshalb wird sie bei der Rückkehr und bei jedem Satz neu angefordert. Vibration gibt es in Safari nicht, deshalb zeigt die Pausenleiste das Ende zusätzlich in Amber (`restT.over`, 8 Sekunden sichtbar).
- **Formulare:** Datumsfelder brauchen in Safari `appearance: none`, sonst ragen sie aus der Spalte. `.field` ist eine Spalte, Beschriftung und Einheit deshalb zusammen in ein `<span>`. Desktop-Browser zeigen den Datumsfehler nicht.
- **Kamera** gibt es nur über HTTPS oder `localhost`. Klappt der Live-Scanner nicht, bleiben Foto und Nummer eintippen.
- **Lebensmittel suchen:** Beim Tippen erscheinen sofort eigene Produkte und Grundlebensmittel aus dem BLS (7.140 Stück, liegt in der App, wird erst bei der ersten Suche geladen). „In der Datenbank suchen“ fragt dann die gemeinsame Produktliste und Open Food Facts. Der BLS nennt manches anders als im Alltag, solche Wörter stehen in `BLS_SYN`. Seine Quelle (Max Rubner-Institut, CC BY 4.0) muss in der App sichtbar bleiben.
- **Gemeinsame Produktliste (`server/schema_foods.sql`):** Kennt Open Food Facts einen Barcode nicht, sucht die App dort. Wer ein Produkt mit Barcode anlegt, teilt es (abwählbar). Der Server prüft die Werte selbst, fremde Einträge lassen sich nicht überschreiben, zwei Meldungen blenden ein Produkt aus. Wer es angelegt hat, sehen andere nie.
- **Open Food Facts:** Barcode über die API v2, Textsuche erst auf der deutschen, dann auf der weltweiten Seite. Die Suche ist oft kurz überlastet (503), deshalb die Wiederholungen in `offSearch()`. Die Daten stehen unter ODbL, der Quellenhinweis in der App muss bleiben.
- **Claude-Antworten** nie direkt mit `JSON.parse` lesen, sondern mit `parseLoose()`. Pläne danach immer durch `normalizePlan()` schicken.

## Fachliche Regeln

Diese Regeln sind mit Nutzern abgestimmt. Nicht nebenbei ändern.

- **Zyklus (`cyclePos`):** Die Woche ergibt sich aus Kalender und Planstart, nicht aus der Zahl der Einheiten. Mit `repeat` beginnt danach Zyklus 2. Nach 10 Tagen ohne Training mit dem Plan fragt die App, ob man die letzte Woche wiederholt, neu startet oder weitermacht (`gapInfo`, `setPlanWeek` verschiebt `startDate`). `plan.rir` enthält einen Wert pro Woche, `"D"` ist Deload. Zyklen dürfen verschieden lang sein, deshalb Länge und Werte immer über `cycleDef(p, zyklus)` und `weekRir()` holen, nie über `plan.weeks`.
- **Intensität der Zyklen (`CYCLE_RIR`, `cycleFor`):** hängt am Level und wird vom ersten bis zum dritten Zyklus härter. `planLevel()` senkt das Level nach über einem Jahr Pause oder bei unsicherer Technik, `COMEBACK` macht die ersten Wochen nach einer Pause leichter. Anfänger gehen nie unter 1 im Tank. Bei einem Bereich wie 0-1 gilt für große Übungen das obere Ende, für kleine (`isSmall`) das untere. Alte Pläne ohne `cycles` ändert die App nie von selbst, `cycleOffer()` bietet es am Ende eines Zyklus an.
- **Vorschläge (`suggestion`):** Grundlage ist die geschätzte Maximalkraft: Gewicht × (1 + (Wdh. + RIR) / 30), im Schnitt über alle Arbeitssätze (`effortOf`), nicht nur der beste. Sätze vor dem schwersten gelten als Aufwärmen, leichtere danach werden umgerechnet. Verglichen wird nur mit Einheiten in einem ähnlichen Wiederholungsbereich. Dropsätze und Deload zählen nicht.
  - **Wiederholungen:** was beim Wochenziel in jedem Satz drin ist, plus eine. War mehr im Tank als geplant, steigt die Zahl um entsprechend mehr.
  - **Ohne Tank-Angabe (`quick`):** Wurde wieder gesteigert und der letzte Satz war so stark wie der erste, nimmt die App eine Wiederholung mehr im Tank an.
  - **Mehr Gewicht:** erst wenn alle Sätze das obere Ende schaffen. Höchstens 10 % oder zwei Schritte, waren es mindestens 3 Wiederholungen zu viel, bis 20 %. Ist der nächste Schritt zu groß (oft bei leichten Kurzhanteln), geht es mit dem alten Gewicht über den Bereich hinaus, höchstens bis 30 Wiederholungen. Der Schritt kommt, sobald mit dem neuen Gewicht höchstens 2 Wiederholungen zum Bereich fehlen (unter 10 Wiederholungen nur 1), ab `OVER_REPS` über dem Bereich dürfen 4 fehlen. Der Text sagt immer, dass das Absicht ist und ab wann der Schritt kommt. Gleich am oberen Ende hochzugehen und mit 5 bis 9 Wiederholungen neu anzufangen, hat der Betreiber am 23.12.2026 abgelehnt.
  - **Weniger Gewicht:** nicht nach einem einzelnen schwachen Tag und nicht direkt nach einer Erhöhung. Läge das leichtere Gewicht schon wieder am oberen Ende des Bereichs (ab eine Wiederholung darunter, gerechnet mit dem besseren der letzten beiden Trainings), bleibt man beim schwereren, solange damit mindestens 3 Wiederholungen drin sind. Wird es leichter, dann mit so vielen Wiederholungen, wie damit wirklich drin sind, nicht pauschal mit dem unteren Ende.
  - **Pause:** ab 3 Wochen ohne die Übung keine Steigerung, ab 6 Wochen 10 % leichter.
- **„Nächstes Mal“ in der Auswertung (`nextPosFor`):** rechnet mit der Woche, in der dieser Tag wieder drankommt: bisheriger Abstand zwischen zwei gleichen Tagen, höchstens und ohne Verlauf 7 Tage. So passen die Werte zu denen im nächsten Training, auch vor einem Deload.
- **Gewichtsschritte (`ladder`):** Hat die Übung eine eigene Liste (`exset.weights`, zum Beispiel Kabelturm 5, 7, 9, 14 …), gibt es nur diese Gewichte. Ist der Sprung zum nächsten groß, sammelt man vorher mehr Wiederholungen, höchstens 30. Sonst `stepFor`: eigene Einstellung der Übung, sonst aus mindestens drei verschiedenen geloggten Gewichten gelernt, sonst Standard je Gerät. Nie ein Gewicht vorschlagen, das es nicht gibt. Trainingsgewichte immer mit `fmt(x, 2)` ausgeben, sonst wird aus 11,25 kg beim Abhaken 11,3.
- **Intensität:** In der Auswahl stehen nur ganze Zahlen, halbe Schritte wollten die Nutzer nicht.
- **Deload:** etwa 10 % leichter, halbe Sätze. Eine Deload-Einheit ist **nie ein Rückschritt**: kein „Schwächer“, kein Volumenvergleich, nicht in der Fortschrittskurve, keine Belastung für die Erholung. Die Auswertung zeigt die Werte für danach (`posAfterDeload`). `deloadNote` zeigt auf Startseite und Trainingsseite einen Hinweis in der Woche davor, in der Woche selbst und zum Start des nächsten Zyklus. Dort nur versprechen, was belegt ist: Ein Deload hilft beim Erholen und kostet keine Muskeln, „kommst stärker zurück“ ist nicht belegt.
- **Dropsatz (`dropOk`):** wird nur angeboten bei Isolationsübungen, höchstens 1 RIR und nach dem letzten Satz. Er zählt als halber Satz.
- **Supersätze:** `ex.ss` bedeutet „mit der nächsten Übung verbunden“. Gruppen und Marken (A1, A2 …) kommen aus `ssInfo()`. Pause erst nach der letzten Übung der Gruppe.
- **Belastung (`load.js`):** Ein Satz zählt voll für den Hauptmuskel, anteilig für Helfer. Erholung läuft linear über 72 Stunden. Die Schwellen `TIRED` und `RECOVERING` sind so eingestellt, dass die Beine am Tag nach einem vollen Beintag noch als müde gelten. Vordere/seitliche und hintere Schulter sind bewusst getrennt, sonst warnt die App nach Push fälschlich vor Pull.
- **Sätze pro Muskel und Woche (`SET_BAND`):** Anfänger 6–12, leicht fortgeschritten 10–16, fortgeschritten 12–20. Ein Push/Pull/Beine-Plan, bei dem jeder Tag nur einmal pro Woche drankommt, liegt oft bei 8–12 und damit unter dem Bereich. Das ist kein Rechenfehler, sondern fehlende Häufigkeit.
- **Übung im Training hinzugefügt:** Sie trägt `added`. Beim Abschließen fragt ein Pop-up, ob sie fest in den Plan soll (`addToPlan`). Ohne Zustimmung ändert ein Training den Plan nicht. Beim Tauschen wählt der Nutzer selbst, ob es auch im Plan gilt. Einzige Ausnahme: Ein im Training gesetzter Supersatz wird im Plan übernommen, wenn die Übungen dort auch aufeinanderfolgen.
- **Rotation und Überspringen (`nextDay`, `skipDay`):** Der nächste Tag folgt auf den zuletzt trainierten oder übersprungenen Tag, je nachdem, was später war. Übersprungen wird nur in `plan.skip = {dayId, at}` vermerkt, es entsteht kein Eintrag in `workouts`. Ein übersprungener Tag zählt deshalb nirgends: kein Rückschritt, keine Wirkung auf Vorschläge, Belastung, Wochenzähler oder Zyklus.
- **Startseite (`viewStart`):** Übersicht, die beim Öffnen erscheint. Läuft ein Training, öffnet die App direkt das Training. Der runde Knopf startet den nächsten Tag sofort. Gibt es vorher etwas zu entscheiden (Trainingspause, müde Muskeln, Zyklus zu Ende, `startHint`), führt er stattdessen ins Training, damit der Hinweis nicht übergangen wird.
- **Wochenleiste (`weekStrip`):** auf der Startseite und oben im Training, Kalenderwoche Montag bis Sonntag über alle Pläne. Tage ohne Training bleiben neutral, nie als verpasst zeigen. „Diese Woche 2/3“ darunter zählt dieselbe Kalenderwoche, aber nur Einheiten des gewählten Plans. Die Zykluswoche beginnt dagegen am Wochentag des Planstarts. Im laufenden Training ist die Leiste ausgeblendet.
- **Symbole (`ICON` in core.js):** Raster 24, feine Linie, runde Enden. `ic-t` = Linie mit zarter Fläche, `ic-a` = nur Fläche, `ic-f` = gefüllter Akzent. Farbe kommt immer über `currentColor`. Die vier Symbole der unteren Leiste stehen zusätzlich in `index.html`, beide Stellen gleich halten.
- **Einstieg (`S.ui.ob`):** Startet nur, wenn noch gar keine Daten da sind (`obBoot`). Alle Antworten bleiben bis zum Schluss im Entwurf, erst `obCommit()` speichert. Im Testmodus (`ob.test`, Profil → Einstellungen) darf nie etwas gespeichert werden. `satzbuch.einstieg` im localStorage merkt sich Entwurf oder `fertig`, nicht im Backup. Beschwerden werden dort bewusst nicht abgefragt, weil die festen Regeln sie nicht einrechnen.
- **Profil (`viewProfile`):** Erreichbar oben rechts auf jeder Seite, dort liegen auch Einstellungen und Backup. Es zeigt vorhandene Daten und fragt nichts doppelt ab. Das Trainingsprofil ist `S.profile`, also dieselben Angaben wie beim Erstellen eines Plans: Änderungen gelten für neue Pläne, `level` auch für die Bereiche bei Sätzen pro Muskel. Gewicht und Umfänge sind Messungen: `bodyProfSave()` legt geänderte Werte als Messung von heute in `S.body` ab.
- **Trainingsseite (`viewTraining`):** Plan mit Zyklus, Tage zum Antippen (`dayChips`, gewählter Tag in `S.ui.trainDay`, flüchtig), Karte des Tages mit Muskelbild und Vorschlägen (`dayCard`). Antippen zeigt einen Tag nur an, gestartet wird mit dem Knopf unten. `dayPreview` muss dieselben Werte liefern wie `buildActiveEx`, sonst widersprechen sich Vorschau und Training. Der grüne Pfeil vergleicht mit `prev` aus `suggestion()`. Sind die Muskeln noch müde, bleibt der Pfeil grau und das Feld „Steigerungen“ fehlt, weil der Hinweis zum Halten rät.
- **Training-Ansicht:** Die erste Übung mit offenen Sätzen ist die aktuelle (bei Supersätzen die ganze Gruppe) und wird blau hervorgehoben. Fertige Übungen klappen zu einer Zeile zusammen und lassen sich wieder öffnen (`S.ui.openDone`). Nach der letzten Wiederholung einer Übung scrollt die Ansicht zur nächsten.
- **Plan erstellen:** „Plan erstellen“ übernimmt das Gerüst aus `planrules.js` sofort (`runRules`, Quelle `regeln`). Claude ist nur noch ein freiwilliger zweiter Schritt, empfohlen, wenn Beschwerden oder weitere Angaben eingetragen sind, denn die rechnen die Regeln nicht ein.
- **Fortschritt:** Diagramme stehen oben (Wunsch der Nutzer), darunter Körper und die Links zu Verlauf, Entwicklung pro Übung, Sätze pro Muskel und Erholung.
- **Kalorien aus Nährwerten:** In allen drei Formularen (Tagesziele, Manuell, eigenes Produkt) rechnet `setMacro` die Kalorien aus: Eiweiß und Kohlenhydrate 4, Fett 9, Ballaststoffe 2 kcal je Gramm. Von Hand eingetragene Kalorien und Werte von der Packung (`own`) werden nicht überschrieben, dann zeigt `kcalHint` den berechneten Wert mit „Übernehmen“.
- **Ernährung:** Die Ringe in der Wochenleiste zeigen den Anteil am Kalorienziel, ab 10 % darüber in Amber. „Barcode scannen“ trägt in die Mahlzeit ein, die zur Uhrzeit passt (`mealNow`), der Name steht auf dem Knopf.
- **Plan-Gerüst (`planrules.js`):** Zyklus 6, 7 oder 8 Wochen je nach Erfahrung, letzte Woche Deload (Bodybuilding, Kraft, Functional). Ausdauer, Hyrox und Beweglichkeit haben keinen festen Deload. Kraft bleibt weiter weg vom Limit als Bodybuilding. Höchstens 11 Sätze pro Muskel und Training (`MUSCLE_MAX`, nicht bei Functional), ohne Geräte höchstens etwa 25 pro Woche (`MUSCLE_WEEK`). Die Übungszahl beginnt bei `COUNT_BY_MIN`, danach passt die App den Tag an die gewählte Zeit an (`planSec` schätzt die Dauer): Zu lang kürzt `fitTime` erst Zusatzsätze und Pausen, dann Sätze, zuletzt Übungen. Zu kurz kommen weitere Übungen aus der Vorlage dazu, höchstens 8. Anfänger bleiben bei etwa 60 bis 75 Minuten, auch wenn sie mehr Zeit haben. Bauch steht ab 45 Minuten an den Tagen aus `CORE_DAYS`, bei 30 Minuten an höchstens einem Tag. Anfänger bekommen nie eine Übung mit `d`. Ohne Geräte gibt es immer Ganzkörper-Tage, weil Zugübungen fehlen. Intervalle und Hyrox kürzt `fitCardio`. Nach Änderungen alle Kombinationen durchrechnen. Gleiche Angaben müssen immer dasselbe Gerüst ergeben, also kein Zufall in dieser Datei.
- **Erstes Gewicht:** Das Feld bleibt beim ersten Mal leer, die App schätzt nichts (Wunsch des Betreibers). Sie erklärt stattdessen, wie man es findet. Wird der erste Satz ohne Gewicht abgehakt, fragt sie einmal nach (`weightMissing`), beim zweiten Tippen geht es auch ohne.
- **Assistierte Übungen (`ASSISTED`):** Gewicht ist dort Hilfe, mehr davon macht es leichter. Vorschläge rechnen deshalb nur mit Wiederholungen. Auswertung und Verlauf behandeln ein trotzdem eingetragenes Gewicht noch wie Widerstand.
- **Eingaben prüfen:** `setProblem()` prüft jeden Satz beim Abhaken, beim Nachtragen und im Verlauf, `nutProblem()` Nährwerte, `bodyProblem()` Gewicht, Größe und Alter. Ist ein Gewicht mehr als doppelt so hoch wie zuletzt, fragt die App einmal nach. Alte gespeicherte Werte werden nicht nachträglich geändert. `num()` liest „1.250“ als 1250, weil `fmt()` so in die Felder schreibt. Für fremde Daten (Open Food Facts) gilt `numApi()`.
- **Training abschließen:** Sätze mit Ergebnis, aber ohne Haken (`openSets`) fragt die App vorher ab. Liegt der letzte Haken mehr als 3 Stunden zurück (`isStale`), endet das Training mit diesem Haken. Dauern über 5 Stunden zeigt `minutesOf()` nicht an.
- **Löschen** im Plan und von abgehakten Sätzen immer mit Nachfrage (`S.ui.confirm`).
- **Geplant leichter:** Ist diese Woche mehr im Tank geplant als beim Vergleichstraining (Start eines Zyklus) und die geschätzte Kraft höchstens 5 % niedriger, heißt es nicht „Schwächer“.
- **Übungen auf Zeit:** steigen um 5 Sekunden bis zum oberen Ende des Ziels, ohne Ziel bis 60 Sekunden, danach nicht weiter.
- **Kalorienziel (`calcGoals`):** nur ab 18, bei BMI unter 18,5 kein Abnehmen, nie unter 1.200 kcal (Frauen) oder 1.500 kcal (Männer). Ab BMI 30 zählt das Gewicht darüber für Eiweiß, Fett und Wasser nur zu einem Viertel. `goalNote()` erklärt dem Nutzer, warum.
- **Mindestalter:** 16 (`AGE_MIN`), mit eigenem Haken beim Konto und im Datenschutz.
- **Tippflächen:** mindestens 44 px, Schrift in Eingabefeldern mindestens 16 px, sonst zoomt das iPhone beim Antippen hinein.
- **Anleitungen:** Jede Übung im Katalog hat eine Anleitung in `guides.js`. Eine neue Übung braucht auch dort einen Eintrag (Kurzform `add(…)`): Aufbau, 3 bis 5 Schritte, je 3 Punkte zum Beachten und Fehler, Atmung. Kurze Sätze, per Du.
- **Begriffe:** Neue Fachwörter in der App brauchen einen Eintrag in `TERMS`, verlinkt mit `termBtn(id, text)`.
- **Neue Übung im Katalog:** `n` Name, `g` Gruppe, `t` Hinweis, `a` andere Namen, `e` Gerät (`lh`, `kh`, `gym`, `kg`, `frei`, `hyrox`), `i` Isolation, `m` Erfassungsart, `d` anspruchsvoll (wird Anfängern nie automatisch in den Plan gesetzt, gibt es nichts Leichteres, kommt die Ersatzgruppe aus `SLOT_FALLBACK`). Suche, Alternativen, Belastung und Gewichtsschritte hängen daran. Eine neue Gruppe braucht auch einen Eintrag in `GROUP_LOAD`.

### Quellen zu den Trainingsregeln

Abgeglichen am 20.12.2026. Nicht alles ist gleich gut belegt, deshalb steht die Sicherheit dabei.

| Regel | Beleg | Sicherheit |
|---|---|---|
| Sätze pro Muskel und Woche, Helfer zählen halb | ACSM 2026 (10.1249/mss.0000000000003897), Pelland 2026 (10.1007/s40279-025-02344-w) | gut |
| Höchstens etwa 11 Sätze pro Muskel und Training | 10.1007/s40279-026-02590-6 | mittel |
| Muskelaufbau nah ans Limit, Kraft nicht nötig | Robinson 2024 (10.1007/s40279-024-02069-2) | mittel |
| Pausen ab 60 s bei Muskelaufbau, für Kraft länger | Singer 2024 (10.3389/fspor.2024.1429789) | mittel |
| Mindestens 4 Sätze pro Muskel und Woche (`obThin`) | Iversen 2021 (10.1007/s40279-021-01490-1) | mittel |
| Deload: weniger Sätze, weniger Gewicht, gleiche Tage und Übungen | Befragung von 246 Sportlern (10.1186/s40798-024-00691-y), Trainer-Konsens (10.1186/s40798-023-00633-0) | Praxis, kaum Versuche |
| Deload statt ganz freier Woche | Coleman 2024 (PeerJ 16777), eine Studie mit 39 Personen | schwach |
| Deload kostet keine Muskeln | 10.1038/s41598-026-40612-5, 19 Anfänger, kein Vorteil gefunden | schwach |
| Mehr Gewicht, sobald 1 bis 2 Wiederholungen über dem Ziel drin sind, 2 bis 10 % | ACSM 2009 (10.1249/mss.0b013e3181915670) | Empfehlung |
| Steigern bringt mehr Muskeln als gleiches Gewicht | 10.1249/mss.0000000000003968, 55 untrainierte Frauen, 8 Wochen | mittel |
| Mehr Wiederholungen statt mehr Gewicht geht auch | 10.7717/peerj.14142, 43 Trainierte, 8 Wochen | mittel |
| Schritt richtet sich nach der letzten Leistung und dem Tank | 10.1016/j.jesf.2025.07.006 (Vorteil), 10.1186/s40798-021-00404-9 (kein klarer Unterschied) | gemischt |
| Wiederholungen im Tank werden meist unterschätzt, im Schnitt um etwa eine | Halperin 2022 (Sports Medicine 52, 377–390), 12 Studien, 414 Personen | mittel |
| Wiederholungen zu Prozent der Maximalkraft | 10.1007/s40279-023-01937-7, große Unterschiede zwischen Personen | Schätzung |
| 1 bis 2 im Tank bringt bei Trainierten ähnlich viel Muskeln wie bis zum Versagen, ermüdet aber weniger | Refalo 2024 (10.1080/02640414.2024.2321021), 18 Personen, 8 Wochen | mittel |
| Nach 10 Wochen Pause ist der alte Stand schnell wieder da | Halonen 2024, PubMed 39364857, 55 Untrainierte | mittel |
| Genaue Werte pro Woche, leichterer erster Zyklus, Wochen nach der Pause, Level tiefer nach einem Jahr | keine direkte Studie | Festlegung |
| 20 % bei klar zu leichtem Gewicht, schwacher Tag zählt nicht, beim schwereren Gewicht bleiben, 3 und 6 Wochen Pause | keine direkte Studie | Festlegung |
| Laufen: keine Einheit über 10 % weiter als die längste der letzten 30 Tage | 10.1136/bjsports-2024-109380, 5205 Läufer | mittel, Beobachtung |
| Dehnen: mehr als etwa 4 Minuten pro Muskel und Training bringt nichts extra | Ingram 2025 (Sports Medicine 55, Heft 3), PubMed 39614059 | gut |
| Mindestens 1.200 und 1.500 kcal ohne ärztliche Begleitung | verbreitete Empfehlung, keine Leitlinie geprüft | Praxis |
| Ein Viertel des Gewichts über BMI 30, Obergrenze beim Halten | keine direkte Studie | Festlegung |

Feste 6, 7 oder 8 Wochen sind eine Festlegung, keine Vorgabe der Forschung. Üblich sind alle 4 bis 8 Wochen.

## Wichtige Entscheidungen

- **Claude läuft über den eigenen Chat des Nutzers** (`AI.json` → Brücke): Text kopieren, in Claude einfügen, Antwort zurückkopieren. Das kostet nichts extra und braucht keinen Schlüssel. Ein API-Schlüssel darf nie in diese App, er wäre öffentlich. Direkte Anfragen gehen nur über einen eigenen Server. Sitzungs-Cookies oder Tokens eines Claude-Abos werden nicht benutzt.
- **Pläne entstehen nach festen Regeln**, Claude prüft nur noch. Vorher kamen bei gleichen Angaben sehr verschiedene Pläne heraus.
- **`app.js` behalten.** Bis Version 1.x war das die ganze App. iPhones mit alter Startseite im Cache laden sie noch. Der Rest darin leert den App-Cache und lädt neu.
- **`cache: 'reload'` im Service Worker behalten.** In 2.0.0 kam eine veraltete `index.html` aus dem HTTP-Cache, und die App startete nicht mehr.
- **Kein Framework und kein Build**, damit sich die App ohne Werkzeuge veröffentlichen lässt.
- **Adresse nicht wechseln**, ohne dass alle vorher ein Backup machen. `localStorage` hängt an der Domain. Bei einer neuen Domain startet die App leer.

## Veröffentlichen

1. `git pull`, Änderung machen, `APP_VERSION` und `CACHE` hochzählen.
2. `node --check` für geänderte Dateien, im Browser in iPhone-Breite testen, Konsole prüfen.
3. Nach persönlichen Daten suchen (`git grep`).
4. Freigabe einholen, committen, pushen. Commit-Titel: `2.5.1: Kurz, was sich für Nutzer ändert`.
5. Warten, bis `js/main.js` und `sw.js` live die neuen Werte zeigen. Das dauert meist ein bis zwei Minuten.
6. Auf dem iPhone die App ganz schließen und neu öffnen. Die Version steht unter „Daten & Backup“.

## Arbeiten an mehreren Rechnern

**Dieses Repo ist die einzige Arbeitskopie.** Gearbeitet wird von zwei PCs aus, abgeglichen nur über `git pull` und `git push`.

- **Vor jeder Arbeit `git pull`**, auch bei kleinen Änderungen.
- Am Ende committen. Was nicht gepusht ist, gibt es auf dem anderen PC nicht. Halbfertige App-Arbeit gehört auf einen eigenen Branch, weil `main` sofort live geht: `git switch -c name`, dann `git push -u origin name`.
- Nichts außerhalb des Repos entwickeln und hineinkopieren.
- Auf jedem PC einmal einrichten, damit keine private E-Mail in den öffentlichen Commits landet:

```
git clone https://github.com/audavo/satzbuch.git
cd satzbuch
git config user.name audavo
git config user.email audavo@users.noreply.github.com
```

- Trainings- und Ernährungsdaten liegen auf dem iPhone, nicht im Repo. Backup-Dateien (`satzbuch-backup-*.json`) sind per `.gitignore` ausgeschlossen. Zum Testen Beispieldaten verwenden.

## Verlauf der Versionen

| Version | Cache | Inhalt |
|---|---|---|
| 1.0, 1.1 | v1, v2 | Erste Fassung, dann Essens-Details, Textsuche, Auswertung nach dem Training |
| 2.0.0, 2.0.1 | v3, v4 | Code in `js/` aufgeteilt, Update-Fehler behoben |
| 2.1.0 | v5 | Feste Plan-Regeln |
| 2.2.0, 2.2.1 | v6, v7 | Erholung, Sätze pro Muskel, Pause erkennen, hintere Schulter getrennt |
| 2.3.0 | v8 | Verlauf bearbeiten, Supersätze im Training, Übungsvorschläge beim Tippen |
| 2.4.0 | v9 | Steigerung nach RIR, Gewichtsschritte, Dropsätze |
| 2.5.0 | v10 | Plan-Bearbeiten einklappbar, neue Übungen in den Plan |
| 2.5.1 | v11 | Deload nicht mehr als Rückschritt |
| 2.6.0 | v12 | Trainingstag überspringen, Körpermaße, Plan ohne Claude, klarere Training-Ansicht, neues Farbkonzept mit Dunkel/Hell |
| 2.6.1 | v13 | Datumsfelder auf dem iPhone, kurze Strecken in km, „Nächstes Mal“ rechnet mit der richtigen Woche |
| 2.7.0 | v14 | Wochenleiste im Training |
| 2.8.0 | v15 | Neue Startseite, vier statt fünf Bereiche unten, aufgeräumte Seiten für Training, Ernährung und Fortschritt |
| 2.9.0 | v16 | Neue Trainingsseite: Tage zum Antippen, Muskelbild, Gewichte für heute vor dem Start |
| 2.10.0 | v18 | Neue Figur im Muskelbild, schmaler Umschalter für die Tage, Kalorien werden aus Eiweiß, Kohlenhydraten und Fett berechnet |
| 2.11.0 | v19 | Profilseite mit Trainings- und Ernährungsprofil, Körperwerten und Einstellungen |
| 2.11.1 | v20 | Körperwerte im Profil direkt änderbar, mit Gewicht und Umfängen |
| 2.12.0 | v21 | Symbole neu gezeichnet, feine Linie mit zarter Fläche |
| 2.13.0 | v22 | Einstieg für neue Nutzer, zum Ansehen auch in den Einstellungen |
| 2.14.0 | v23 | Konto mit E-Mail und Passwort, Einladungscodes, Abgleich zwischen Geräten |
| 2.15.0 | v24 | Neue Nutzer legen zuerst ihr Konto an, danach kommt der Einstieg. Pläne passen besser zur Zeit, mit Bauch und leichteren Übungen für Anfänger. Hinweise zum Deload, Regeln mit Studien abgeglichen |
| 2.16.0 | v25 | Vorschläge für Gewicht und Wiederholungen neu: alle Sätze zählen, größere Schritte bei viel Luft, schwache Tage und Pausen werden beachtet |
| 2.17.0 | v26 | Anleitungen für alle 132 Übungen, Begriffe wie RIR einfach erklärt, Hilfe im ersten Training, Nachfrage bei leerem Gewicht, Rückmeldung per E-Mail |
| 2.18.0 | v27 | Sicheres Kalorienziel, Mindestalter 16, Pausenuhr und Bildschirm bleiben an, Nachfrage bei offenen Sätzen und beim Löschen, Schutz vor Tippfehlern, Warnung bei vollem Speicher, größere Knöpfe |
| 2.19.0 | v28 | Eigene Gewichte pro Gerät, Intensität nach Level und für jeden Zyklus einstellbar, mehr Fragen zur Erfahrung im Einstieg, Coach vorbereitet (noch ausgeschaltet) |
| 2.20.0 | v29 | Über 7.000 Grundlebensmittel aus dem Bundeslebensmittelschlüssel, gemeinsame Produktliste für Barcodes, die Open Food Facts nicht kennt |
| 2.20.1 | v30 | Vorschläge springen nicht mehr auf ein zu leichtes Gewicht zurück und bleiben bei großen Schritten nicht hängen, klarer Text bei mehr Wiederholungen als im Plan, Gewichte mit zwei Nachkommastellen |

## Offene Punkte

### Bekannte Grenzen der Vorschläge

- **Stillstand wird nicht erkannt.** Nach mehreren gleichen Einheiten kommt kein anderer Vorschlag.
- Ohne Tank-Angabe kann die App nur schätzen, wie schwer es war.
- Sehr große Schritte (je nach Bereich ab etwa 40 bis 65 %, z. B. 2 auf 4 kg) kommen nie von selbst, weil `e1rm` höchstens 30 Wiederholungen zählt. Der Text rät dort zu einem Gewicht dazwischen oder zum Ausprobieren.
- Nach Änderungen an `suggestion()` alte und neue Rechnung mit denselben simulierten Verläufen vergleichen, nicht nur Einzelfälle. Dafür die Scripts aus `index.html` in Node mit `vm` laden (`document`, `localStorage` und Uhr nachbauen) und Sportler monatelang machen lassen, was die App sagt: Kraft wächst 0,3 bis 1 % pro Woche, schwankt je Tag um 1,5 bis 3 %, Wiederholungen bis zum Versagen = 26 bis 36 × (Kraft / Gewicht − 1). Zählen, wie oft es zu schwer, viel zu leicht oder ein Hin und Her ist, mit und ohne Tank-Angabe, für leichte und schwere Übungen.

### Technische Schulden

- Keine automatischen Tests. Am meisten lohnen sie sich für `suggestion()`, `cyclePos()`, `savedSet()` und die Parser in `core.js`.
- `genPromptFree()` in `training.js` wird nirgends aufgerufen.
- Verlauf und Vorschläge finden Übungen über den Namen. Wird eine Übung umbenannt, beginnt ihr Verlauf neu.

### Übungsbilder (Entscheidung offen)

Geprüft am 18.12.2026: Die Bilder aus free-exercise-db sind **nicht** frei, die Herkunft ist ungeklärt. wger.de hat Bilder unter CC-BY-SA, passt aber direkt nur zu etwa 23 der 132 Katalog-Übungen, meist ein Bild ohne Start- und Endposition. Für eine kommerzielle App braucht es eine bezahlte Bilddatenbank mit Lizenz oder eigene Zeichnungen. Keine Bilder aus dem Netz einbauen.

### Geplant, zurückgestellt

1. Konten: Das Supabase-Projekt ist eingerichtet (Irland, ohne Bestätigungsmail) und am 20.12.2026 mit zwei Testkonten geprüft. Seit 2.14.0 live, Anmelden auf dem iPhone klappt.
2. Claude direkt in der App: Der Coach ist gebaut, aber mit `SERVER.chat: false` aus. Es fehlen das Konto bei Anthropic und die Einrichtung auf dem Server.
3. Rechtliches vor einer größeren Veröffentlichung: Impressum, Datenschutz, Umgang mit Gesundheitsdaten. Auch die Google-Fonts-Einbindung prüfen, sie überträgt die IP-Adresse an Google.

### Ideen, nicht entschieden

Aufwärmsätze, Scheibenrechner, Kalorienziel aus dem eingetragenen Körpergewicht, Wochenrückblick mit Hinweis auf Stillstand, Sätze pro Muskel im Vergleich zum eigenen Plan statt zu festen Bereichen.
