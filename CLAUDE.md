# Satzbuch

Fitness-App fürs iPhone: Trainingspläne mit Zyklus, Satz-Log mit Gewichtsvorschlägen, Auswertung und Ernährung mit Barcode-Scanner. Sie ist eine reine Web-App (PWA) und läuft vom Home-Bildschirm im Vollbild, auch offline.

- Live: https://audavo.github.io/satzbuch/
- Kein Build, keine npm-Abhängigkeiten. Alle Daten liegen im `localStorage` des Geräts. Dazu kommt ein Konto mit Abgleich über Supabase. Neue Nutzer legen es zuerst an, wer schon Daten auf dem Handy hat, kann ohne weitermachen. Angezeigt wird es nur, wenn in `SERVER` in `js/account.js` auch der Betreiber steht.
- GitHub Pages veröffentlicht `main` ab Root. **Jeder Push auf `main` geht direkt live.**
- **Fachliche Regeln und ihre Quellen** (Pläne, Zyklus, Vorschläge, Auswertung, Ernährung) stehen in [docs/regeln.md](docs/regeln.md). Vor jeder Änderung daran den passenden Abschnitt lesen, danach dort nachziehen.

## Zusammenarbeit

- Der Betreiber ist kein Entwickler. Auf Deutsch antworten, einfach erklären, Ergebnis zuerst, ohne Fachjargon.
- Maßstab ist immer die installierte iPhone-App. Anleitungen also für iPhone und Safari schreiben. Die App begann als Claude-Artifact, diese Fassung wird nicht weiterentwickelt.
- Vorschläge müssen im Studio umsetzbar sein. Rückmeldungen kommen aus dem echten Training und haben Vorrang vor der Theorie.

## Das Wichtigste zuerst

1. **Bei jeder Änderung an ausgelieferten Dateien zwei Werte gemeinsam hochzählen:** `APP_VERSION` in `js/main.js` und `CACHE` in `sw.js` (`satzbuch-vN` → `vN+1`). Bleibt `sw.js` unverändert, bemerken installierte Apps das Update nicht und laufen mit den alten Dateien weiter. Reine Doku-Änderungen wie diese Datei brauchen das nicht.
2. **Neue Datei = zwei Einträge:** `<script defer>` in `index.html` (Reihenfolge beachten, ohne `defer` laden die Dateien wegen der Content-Security-Policy einzeln nacheinander) und `ASSETS` in `sw.js`. Fehlt auch nur eine Datei aus `ASSETS` auf dem Server, schlägt die Installation des Service Workers fehl und alle bleiben auf der alten Version.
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

Damit auch die Übungsbilder da sind, eine Ebene höher starten, sodass `satzbuch/` und `satzbuch-bilder/` nebeneinander liegen, und http://localhost:8765/satzbuch/ öffnen. Ohne sie stehen in den Listen einfach Hanteln.

- **Alte Dateien in der Vorschau:** Der Service Worker liefert immer aus seinem Cache. Nach Änderungen Service Worker abmelden, Caches löschen und neu laden (in den Entwicklertools unter „Application“).
- **Automatische Tests gibt es nicht.** Änderungen im Browser durchspielen und die Konsole auf Fehler prüfen. Alle Funktionen und `S` sind global, man kann sie dort direkt aufrufen, z. B. `suggestion(curPlan().days[0].exercises[0], curPlan())`.
- **Bei Umbenennen oder Löschen von Dateien** den Umstieg testen: erst die alte Version laden, dann die neue.
- **Bei Änderungen an gespeicherten Daten** mit einem alten Datenstand testen: Backup aus der letzten Live-Version laden, alle Seiten und ein paar Auswertungen ansehen, ein laufendes Training fortsetzen.
- **Breite prüfen:** 375 und 320 px, dazu die Schriftgrößen „Groß“ und „Sehr groß“ (`setSize`). Nichts darf breiter als der Bildschirm werden (messen an `pageEl.scrollWidth`), und kein kurzes Wort darf mitten im Wort umbrechen.

## Architektur

Vanilla JavaScript als klassische Scripts (keine ES-Module), die sich **einen globalen Namensraum teilen**. Ein doppelter `const`-Name in zwei Dateien ist deshalb ein Startfehler. Ladereihenfolge:

| Datei | Inhalt |
|---|---|
| `js/anfang.js` | Läuft als Erstes im Kopf der Seite: Darstellung setzen, Fehleranzeige mit „App neu laden“, Service Worker anmelden. In alter Schreibweise, damit auch ein Browser, der die App nicht versteht, die Meldung zeigt |
| `vendor/zxing.min.js` | Barcode-Erkennung (ZXing, Apache-2.0), nicht bearbeiten |
| `guides.js` | Fest eingebaute Übungsanleitungen (`window.SATZ_GUIDES`) |
| `catalog.js` | Übungskatalog (`window.SATZ_CATALOG`): Muskelgruppen, Übungen, Namensregeln, deutsche Sätze zu englischen Namen (`words`) |
| `js/core.js` | Hilfsfunktionen, Parser, Zustand `S`, Speichern, Claude-Brücke, Katalogsuche, Gewichtsschritte |
| `js/pruefen.js` | Prüft alles, was von außen kommt (`cleanData`): Backup, Konto, Speicher, zweites Fenster |
| `js/planrules.js` | Feste Regeln, aus denen das Plan-Gerüst entsteht (`buildSkeleton`) |
| `js/load.js` | Belastung pro Muskel: Erholung, Sätze pro Woche, Trainingspause, zu viel oder zu wenig Training |
| `js/figure.js` | Muskelbild: welche Muskeln ein Tag trifft (`dayMuscles`), gezeichnete Figur (`muscleFigure`) |
| `js/bilder.js` | Übungsbilder und Videos: kleine Bilder in Listen (`picThumb`), Video in der Anleitung und im Training (`filmBox`), Farbe der Muskeln |
| `js/training.js` | Pläne, Zyklus, Vorschläge, laufendes Training, Verlauf, Auswertung, Fortschritt |
| `js/ziele.js` | Tagesziele aus den Körperdaten (`calcGoals`), Bewertung der Tage, Hinweise, wenn ein Ziel nicht mehr passt |
| `js/nutrition.js` | Ernährung, Suche, Scanner, Open Food Facts, Grundlebensmittel aus dem BLS, gemeinsame Produktliste (`sharedByEan`, `shareFood`), eigene Gerichte |
| `js/rezepte.js` | Zutaten mit Allergenen und Nährwerten, 80 eigene Rezepte (`EP_DATA`). Die Zeile `const W` erzeugt `tools/make-rezepte.py` aus dem BLS |
| `js/essensplan.js` | Essensplan: Rechnung (`EP`), Fragen, Seite (`viewMealPlan`), Weg ins Tagebuch (`epEat`, `epDue`), Nachziehen bei neuem Ziel (`epFollow`) |
| `js/body.js` | Körpermaße und Gewicht (`bodyPanel`), Ansicht „Körper“ |
| `js/fragen.js` | Die Fragen für einen Plan (`planAsks`), gemeinsam für Einstieg, „Neuer Plan“ und Trainingsprofil |
| `js/profile.js` | Profilseite (`viewProfile`), Grunddaten (`about`, `setMe`), Trainingsprofil ändern |
| `js/onboard.js` | Einstieg für neue Nutzer (`viewOnboard`), Testmodus, Speichern am Ende (`obCommit`), Hilfe zum Home-Bildschirm |
| `js/account.js` | Konto: Anmelden, Abgleich mit dem Server (`syncLoop`), Datenschutzseite. Regeln auf dem Server: `server/schema.sql`, Einrichten: `server/ANLEITUNG.md` |
| `js/chat.js` | Coach: Fragen an Claude über den eigenen Server (`chatAsk`), Zusammenfassung der Daten (`chatContext`), Zustimmung, Verlauf. Sichtbar nur mit `SERVER.chat` |
| `js/begriffe.js` | Fachwörter einfach erklärt (`TERMS`, Blatt `#termsheet`, Seite „Begriffe“), Hilfe im ersten Training, Nachfrage bei leerem Gewicht, Rückmeldung per E-Mail |
| `js/home.js` | Startseite „Heute“ (`viewStart`), Titelzeile (`PAGES`, `renderHead`), Ringe, Kacheln, welcher Plan dran ist (`duePlan`) |
| `js/nav.js` | Scrollen (`pageTo`, `pageSee`), Seitenwechsel und Verlauf für die Zurück-Geste, liegen gelassene Formulare, Weg zurück zur laufenden Übung, Schutz vor doppelten Tipps, Tastatur und Vorlesefunktion |
| `js/push.js` | Benachrichtigungen aufs Handy: Einstellungen, Aufträge an den Server. Sichtbar nur mit `SERVER.push` |
| `js/main.js` | `render()`, Pausenleiste, alle Klicks und Eingaben, Backup, Start (`boot`) |

Dazu `data/bls.json` (Bundeslebensmittelschlüssel, erzeugt mit `tools/make-bls.py`, nicht von Hand ändern), `data/alltag.json` (Alltagsnamen und übliche Portionen, von Hand gepflegt), `styles.css`, `index.html` (Grundgerüst und die Regel, was geladen werden darf), `sw.js` und `tools/make-icons.js` (zeichnet die Icons neu, gehört nicht zur App). `app.js` ist **kein Teil der App**, siehe Entscheidungen.

### Anzeige und Aktionen

- `S` ist der gesamte Zustand. `S.ui` und `S.form` sind flüchtig und werden nicht gespeichert.
- `render()` baut die Ansicht aus `VIEWS[S.view]` als HTML-Text komplett neu. Danach folgen Pausenleiste und Blätter (`#sheet`, `#entrysheet`). `#bridge`, `#datasheet` und `#termsheet` haben eigene Render-Funktionen.
- **Klicks:** `data-act="…"` am Element, dazu ein `case` im großen `switch` in `onTap()` (`main.js`). Namen mit `ob-`, `acc-`, `chat-`, `push-` und `ep-` gehen an `obAct`, `accAct`, `chatAct`, `pushAct` und `epAct`. Keine einzelnen Event-Listener.
- **Eingaben:** `data-bind="…"` und `data-f="feld"`, verarbeitet in `onBind()`. Beim Tippen kein `render()`, sonst verliert das Feld den Fokus. Dafür gibt es `saveSoon()`. Beim Verlassen eines Feldes auch nicht: Der Tipp auf den nächsten Knopf ginge verloren, weil es den Knopf dann nicht mehr gibt.
- **Immer `esc()`** für Nutzereingaben und fremde Daten (Open Food Facts, Claude-Antworten) im HTML.
- **Keine Befehle im HTML:** Die Content-Security-Policy im Kopf von `index.html` lässt nur Dateien aus der App laufen. Ein `onclick=` oder ein `<script>` mit Inhalt tut deshalb nichts. Eine neue fremde Adresse (Server, Schrift, Bild) muss dort eingetragen sein.
- Nach Datenänderungen `save()` und dann `render()` aufrufen.
- **Navigation (`nav.js`):** `go(view)` wechselt die Seite und schreibt einen Eintrag in den Verlauf des Browsers. Der Pfeil oben (`goBack`) und die Wischgeste gehen denselben Weg. Über einem offenen Fenster liegt ein Platzhalter (`g`), damit „Zurück“ zuerst das Fenster schließt. Unten gibt es vier Bereiche: Start, Training, Ernährung, Fortschritt. Alles andere sind Unterseiten mit Zurück-Knopf.
- **Scrollen (`nav.js`):** Es scrollt nur der Kasten `#page`, nie das Dokument. Kopfzeile, Hinweise und untere Leiste liegen daneben. Deshalb nie `window.scrollTo`, sondern `pageTo(y)` oder `pageSee(element)`, und die Stelle steht in `pageEl.scrollTop`. Klebende Teile in den Seiten (`.start-bar`, `.ob-foot`) richten sich nach `#page`, ein Innenabstand am Kasten selbst würde sie verschieben. Ein Tipp auf die Kopfzeile oder auf den aktiven Bereich führt nach oben, weil der Tipp auf die Uhr das bei einem Kasten nicht mehr kann.
- **Neue Ansicht = zwei Einträge:** `VIEWS` in `main.js` und `PAGES` in `home.js` (Titel, zugehöriger Bereich `nav`, bei Unterseiten `up`). Ist sie ohne Anmeldung erreichbar, dazu `GATE_VIEWS` in `account.js`. Der Titel steht in der Titelzeile als `<h1>`, in den Ansichten selbst also nur `<h2>` und `<h3>`. `go()` merkt sich in `S.ui.back`, woher man kam, `backTarget()` führt dorthin zurück.
- **Neues Formular in `S.ui`:** in `FORMS` (`nav.js`) eintragen, dann bleibt es beim kurzen Seitenwechsel liegen und kommt zurück. Dazu in `syncHeld()` (`account.js`), damit der Abgleich wartet, und seine CSS-Klasse in `PANELS` (`nav.js`), damit die Auswahl der Tastatur stimmt.
- **Doppelte Tipps:** Nach einem Wechsel liegt unter dem Finger etwas anderes. `aroundTap` und `lockTaps` lassen einen zweiten schnellen Tipp kurz nicht zählen.
- **Tastatur und Vorlesefunktion:** Weil `render()` alle Knöpfe ersetzt, merkt sich `nav.js`, was angewählt war, und wählt es danach wieder an (`focusMark`, `focusBack`). Neue Knöpfe brauchen einen Text oder ein `aria-label`, Meldungen `role="alert"` oder `role="status"`.
- **Meldungen nach einer Aktion:** `S.ui.flash = '…'` setzen. `flash()` zeigt sie einmal, aber nur in Ansichten, die `flash()` einbauen. Nachfragen („Stimmt das?“) baut `askBox`, Fehler holt `showErr` ins Bild.
- **Übungsvorschläge beim Tippen:** `data-ac="ex"` am Eingabefeld genügt, den Rest macht `acShow()`.
- **Bearbeiten** läuft je nach Ansicht anders: Der Plan wird direkt geändert, immer nur ein Tag und eine Übung offen (`S.ui.editDay`, `S.ui.editEx`). Ein gespeichertes Training wird als Entwurf in `S.ui.hed` geändert und erst mit „Speichern“ übernommen.
- Farben nur über die CSS-Variablen in `:root`. Standard ist die dunkle Palette aus dem Farbkonzept: Hintergrund `#11141A`, Flächen `#1A202C`, Kobaltblau `#3B82F6` für Aktives (laufende Übung, Pause, Tabs), Smaragdgrün `#10B981` für Erledigtes, Amber `#F59E0B` (`--signal`) für Pausenende, Grau `#94A3B8` für Nebentext. Blaue Schrift nimmt `--accent-text`, Flächen und Ringe `--accent`. Karten haben den Rand `--card-line` (im dunklen Modus unsichtbar). Auf farbigen Flächen steht Text in `--accent-fg`, `--good-fg`, `--bad-fg` oder `--signal-fg`, nie fest `#fff`, sonst ist er im dunklen Modus kaum lesbar. Alle Paare haben mindestens 4,5:1 Kontrast.
- **Darstellung:** `data-theme` an `<html>` ist `dark` (Standard), `light` oder `auto`, `data-size` ist leer, `gross` oder `riesig`, `data-muskel` ist leer (Blau) oder `rot`. Alle drei werden vor dem ersten Zeichnen in `js/anfang.js` gesetzt, unter „Einstellungen und Backup“ gewählt und pro Gerät gespeichert (`satzbuch.theme`, `satzbuch.schrift`, `satzbuch.muskel`, nicht im Backup).
- **Größen:** Tippflächen mindestens 44 px, Schrift in Eingabefeldern mindestens 16 px (sonst zoomt das iPhone hinein), kein Text unter 12 px, Rand von Eingabefeldern `--field` mit mindestens 3:1. Eigene Texte der Nutzer (Namen, Notizen, Links) brechen überall um, feste kurze Wörter in schmalen Spalten brauchen `overflow-wrap: normal`. Trennstellen in langen Wörtern mit `\u00ad` vorgeben.
- **Kein `:has()` und keine Lookbehinds** in regulären Ausdrücken, ältere iPhones kennen beides nicht.
- **Symbole (`ICON` in core.js):** Raster 24, feine Linie, runde Enden. `ic-t` = Linie mit zarter Fläche, `ic-a` = nur Fläche, `ic-f` = gefüllter Akzent. Farbe kommt immer über `currentColor`. Die vier Symbole der unteren Leiste stehen zusätzlich in `index.html`, beide Stellen gleich halten.
- **Begriffe:** Neue Fachwörter in der App brauchen einen Eintrag in `TERMS`, verlinkt mit `termBtn(id, text)`.

### Daten

`localStorage`-Schlüssel `satzbuch.v1`. **Ein neues Feld auf oberster Ebene muss in `S`, `dataPayload()` und `applyData()`** stehen, sonst geht es beim nächsten Laden verloren, **und braucht eine Regel im Abgleich** (`SYNC_LISTS`, `SYNC_MAPS`, `SYNC_ONE` in `account.js`). Von `S.nut` gehen nur Tage, Produkte und Ziele ins Konto, kleine Merker deshalb flach in `S.me`. Das Backup nutzt dieselben Funktionen. Die Datei hat die Form `{app: 'satzbuch', version: 2, exportedAt, data}`. Laden **ersetzt** alles, es wird nicht zusammengeführt.

**Alles von außen läuft durch `cleanData()`** (`pruefen.js`, am Anfang von `applyData()`). Echte Daten bleiben dabei Zeichen für Zeichen gleich, Text statt Zahl, kaputte Listen und Zeichen in Kennungen, mit denen sich Befehle einschmuggeln ließen, fallen weg. **Ein neues Feld mit Kennung, Zahl oder Liste braucht dort eine Regel.** Freie Texte bleiben, wie sie sind, die macht `esc()` sicher.

| Feld | Inhalt |
|---|---|
| `rev` | Stand der Daten (`DATA_REV`). Einmalige Korrekturen gehören in `migrateData()` und laufen nur, wenn `rev` älter ist, nie bei jedem Start |
| `profile` | Angaben aus der Plan-Erstellung (`FORM_KEYS` in `fragen.js`), bei älteren Daten fehlen neuere Felder. `exp` = Erfahrung je Sportart |
| `plans`, `sel` | Pläne und Id des gewählten Plans, siehe unten |
| `workouts` | Gespeicherte Einheiten, neueste zuerst, siehe unten |
| `active` | Laufendes Training oder `null`. `rest` ist die laufende Pause (nur über `setRest()` ändern), `lastAt` der Zeitpunkt des letzten Hakens, `away` längere Lücken, `tired` die beim Start müden Muskeln, `scale` die Anzeige des Plans, `free` ohne Plan, `out` heute Ausgelassenes. An der Übung: `hold` = halten statt steigern, `ok` = bestätigte Nachfragen, `ssSet` = im Training verbunden oder gelöst. Am Satz: `pre` = von der App aus dem Satz davor übernommen |
| `nut` | `days` (Einträge, Wasser), `foods` (bekannte Produkte), `goals`. `goals.at` und `goals.was` merken sich, welches Ziel wann galt. `goals.none` = bewusst kein Ziel (Schwangerschaft, Stillen), `goals.body.own` = selbst eingetragene Werte, die App rechnet sie nie neu |
| `nut.foods` | Bekannte Produkte. `source` ist `off`, `bls`, `shared` oder fehlt (selbst angelegt), `shared: true` heißt „von diesem Nutzer geteilt“. `orig` = Werte der Quelle vor eigenen Änderungen, `portions` = übliche Portionen, `parts` und `n` = eigenes Gericht. Kennungen: Barcode, `bls-…`, `atg-…` (Alltag), `m-…` (von Hand), `d…` (Gericht) |
| `meals` | Essensplan `{v, ask, start, week, from, got, goal}` oder `{off}` = gelöscht, Aufbau am Anfang von `essensplan.js`. Gespeichert sind Antworten und Gerichte, nie Mengen: Die rechnet die App jedes Mal aus `goals()`. Was daraus gegessen ist, steht als normaler Eintrag im Tagebuch, mit `plan` = Platz im Tag (`F`, `M`, `A`, `S0`, `S1`) |
| `body` | Messungen `{id, at, weight, waist, shoulders, chest, hips, glutes, armL, armR, legL, legR, neck, note}`, neueste zuerst, alle Werte optional |
| `me` | Grunddaten `{name, sex, age, ageAt, height, target, wish}` und Merker (`lowAt`, `sound`, `intro`, `hide`, `claude`, `preg` = schwanger oder stillend, solange es kein Trainingsprofil gibt), alle optional. `ageAt` = wann das Alter eingetragen wurde, es wächst von allein mit. Alter, Größe und Geschlecht stehen auch in `nut.goals.body`, `setMe()` hält beide gleich. Der Name geht nie in einen Claude-Prompt |
| `exinfo`, `exnotes`, `exset` | Pro Übung: geladene Erklärung, eigene Notiz `{name, text, at}`, Gewichtsschritt (`step`), eigene Gewichtsliste (`weights`), anderes Gerät als die übrigen Kabelübungen (`other`), Frage nach krummen Gewichten beantwortet (`asked`), kein Band als Hilfe (`noHelp`) oder Muskel einer eigenen Übung (`g`). Schlüssel ist `exSlug(name)` |

**Plan:** `{id, source, createdAt, startDate, type, name, summary, progression, weeks, scale, rir, repeat, days}`. `rir` ist Zyklus 1, `cycles = [{from, rir}]` gilt ab dem genannten Zyklus. Wofür er gedacht ist, steht in `PLAN_FACTS`: `goal`, `calm` (ruhige Wochen am Anfang), `place`, `gear`, `eventAt`, `flat` (1 ohne Wochen, 2 auch ohne Steigerung). Dazu Merker: `off` (abgelegt seit), `easy` (ruhige Wochen `{at, until}`), `skip` (`{dayId, at, also}`), `dl` (vorgezogener Deload), `cycAck`, `gapAck`, `gapAt`, `few` (beantwortete Hinweise). Ein Tag hat `{id, name, week, focus, exercises}`, `week` ist `A`, `B` oder leer.

**Training:** `{id, planId, dayId, dayName, startedAt, finishedAt, duration, cycle, week, deload, exercises}`, `planId: null` heißt ohne Plan. Optional: `easy` (ruhige Woche), `again` (Tag kommt noch einmal), `out` (`[[Name, Sätze]]`, ausgelassen), `note`, `editedAt`, `rir` (Anzeige in Tank oder RPE, falls der Plan gelöscht ist). An der Übung: `target`, `aim` (vorgeschlagene Wiederholungen unter dem Bereich), `rec` (Vorschlag der App von damals), `held` (wegen müder Muskeln gehalten).

Sätze haben im laufenden Training und nach dem Speichern **verschiedene Formen**:

- Laufend, Text aus den Feldern: `{w, r, t, d, rpe, done, drop?}`
- Gespeichert (`savedSet()`), je nach `mode` der Übung:
  - `kraft`: `{weight, reps, rpe, drop?}`
  - `zeit`: `{sec, weight, rpe}`
  - `strecke`: `{dist, sec, rpe, weight?}`, `dist` in Metern. `weight` nur bei Übungen mit Last auf Strecke (`isCarry`: Tragen, Schlitten, Ausfallschritte)

Weitere Schlüssel im `localStorage`, alle nur für dieses Gerät und nicht im Backup: `satzbuch.konto` (Anmeldung), `.abgleich` (Verzeichnis des Abgleichs), `.vorher` und `.abgemeldet` (Merker zum Konto), `.einstieg` (Entwurf des Einstiegs), `.homehinweis`, `.push`, `.chat`, `.claude` (offener Auftrag an Claude, 3 Stunden), `.theme`, `.schrift`, `.muskel`, `.defekt` (Daten, die sich nicht lesen ließen, zum Retten), `.testserver` (nur beim Entwickeln).

Die Intensität wird immer als **RPE** gespeichert. Bei `plan.scale === 'rir'` rechnet nur die Anzeige um: RIR = 10 − RPE („Wiederholungen im Tank“).

### Konto und Abgleich

- **Das Handy ist der Hauptspeicher.** Auf dem Server liegt pro Konto ein Datensatz mit dem Inhalt von `dataPayload()`, ohne `active`. Jede Speicherung läuft über `lsWrite()` und stößt dort mit `accChanged()` den Abgleich an, 4 Sekunden später.
- `satzbuch.konto` enthält Anmeldung, `rev` (letzter bekannter Stand des Servers) und `hash` (Daten beim letzten gemeinsamen Stand). Weicht der Hash ab, gibt es Änderungen auf dem Handy. Der Server nimmt nur an, was auf seinem aktuellen `rev` aufbaut.
- **Verzeichnis (`satzbuch.abgleich`, `syncIndex`):** ein Fingerabdruck je Eintrag vom letzten gemeinsamen Stand. Daran erkennt die App, wer etwas geändert oder gelöscht hat. Regel (`syncPick`): nur dort geändert → dort gilt, hier oder auf beiden geändert → dieses Handy gilt, auf einer Seite gelöscht und auf der anderen unverändert → weg. Ohne Verzeichnis bleibt alles stehen. Wasser von beiden Geräten zählt zusammen. Die letzten 42 Tage Ernährung werden je Eintrag verglichen, ältere als ganzer Tag.
- **Essensplan (`meals`):** Eine Fassung vor 2.24.0 kennt ihn nicht und lädt den Stand ohne ihn hoch. Deshalb heißt „fehlt“ nie „gelöscht“: Das Handy mit dem Plan behält ihn und lädt ihn wieder hoch. Gelöscht wird mit `{off: Zeitpunkt}`.
- **Solange ein Gerät noch eine Fassung vor 2.22.0 hat**, kennt es das Verzeichnis nicht: Gelöschtes kann dann wieder auftauchen, und Namen können zurückspringen.
- Das Verzeichnis wird nur geschrieben, wenn die Daten wirklich auf dem Handy stehen (`syncMark`). Sonst sähe es bei vollem Speicher so aus, als hätte jemand alles gelöscht.
- **Ein leerer Start leert nie das Konto.** Ließ sich der Speicher nicht lesen (`lsLost`) oder ist er bei angemeldetem Konto plötzlich leer (`accLost()`), holt die App zuerst den Stand vom Server (`lostBack()`). Bis dahin ist `ACC.lost` gesetzt, und nichts geht hoch.
- Das laufende Training verlässt das Handy nie. Zwei offene Fenster der App führt `core.js` beim Speichern mit derselben Regel zusammen.
- Hat das Konto Daten einer neueren Fassung (`rev` über `DATA_REV`), bittet die App, sie neu zu öffnen, und ändert nichts.
- **Konto zuerst (`accGate`):** Auf einem Handy ohne Konto und ohne Daten zeigt die App nur Begrüßung (`viewGate`), Anmeldung und Datenschutz, danach folgt der Einstieg. Sobald irgendwelche Daten da sind, sperrt nichts. Das ist nur eine Sperre in der Oberfläche, geschützt werden die Daten auf dem Server.
- Liegen beim ersten Anmelden auf beiden Seiten Daten, entscheidet der Nutzer (`choice`). Nie ohne Frage überschreiben.
- `syncHeld()` verhindert, dass fremde Daten ankommen, während jemand tippt oder ein Formular offen hat. Neue Formulare in `S.ui` dort eintragen.
- **Netz auf dem Server:** Die Datenbank hebt von jedem Konto die letzten fünf Stände auf (`app_state_old`, Auslöser `satzbuch_keep`: erstes Speichern am Tag oder wenn auf einmal mehr als die Hälfte fehlt). Zurückholen kann sie nur der Betreiber (`server/ANLEITUNG.md`, „Daten verloren?“).
- **Zustimmung:** Beim Anlegen des Kontos merkt sich der Server Zeit und Fassung des Textes (`consents`). Bei jeder Änderung an Zustimmung oder Datenschutzseite `PRIVACY_V` in `account.js` hochsetzen.
- Abmelden entfernt die Daten vom Handy und geht deshalb nur, wenn alles gesichert ist.
- In die App gehört nur der öffentliche Schlüssel (`sb_publishable_…`), nie `sb_secret_…` oder `service_role`. Mehr als Anmelden und die Funktionen aus `schema.sql` darf er nicht erlauben.
- Testen ohne echten Server: `tools/testserver.py`. `localhost:8765` und `127.0.0.1:8765` haben getrennten Speicher und verhalten sich wie zwei Handys.

### Benachrichtigungen

- Im Hintergrund schläft eine Web-App, deshalb schickt sie der eigene Server: Die App (`push.js`) meldet Gerät und Termine an, eine Aufgabe in der Datenbank sieht alle zehn Sekunden nach, ob etwas fällig ist, und ruft dann die Edge Function `push` auf, und die schickt verschlüsselt an Apple oder Google. Regeln: `server/schema_push.sql`, Funktion: `server/functions/push/index.ts`, Einrichten: `server/ANLEITUNG.md`, Abschnitt 9.
- **An seit 2.22.1.** `SERVER.push: false` blendet sie überall aus. Auf dem Server eingerichtet am 26.12.2026 und dort mit einem Testgerät beim Push-Dienst von Mozilla geprüft: Pausenende und Erinnerung kamen auf die Sekunde und lesbar an, abgemeldete Geräte verschwinden von selbst. Apple nimmt den Ausweis des Servers an (mit erfundener Adresse geprüft). Auf einem echten iPhone fehlt der Test noch.
- Drei Erinnerungen (Training, Wiegen, Essen) mit Tag und Uhrzeit, vorgeschlagen aus dem eigenen Verlauf (`pushGuess`). Heute schon erledigt heißt keine Nachricht. Das Pausenende wird beim Abhaken bestellt und zurückgenommen, wenn die App offen ist.
- Auf dem iPhone geht das ab iOS 16.4 und nur in der App auf dem Home-Bildschirm. Die Frage nach der Erlaubnis muss direkt aus einem Tipp kommen. Jede Nachricht muss auch etwas anzeigen, sonst entzieht das iPhone die Erlaubnis.
- Nachrichten sind auf dem Sperrbildschirm zu lesen. Deshalb stehen darin nur der Name des nächsten Trainingstags oder der Übung, nie Gewicht, Körperwerte oder Essen.
- Einstellungen gelten pro Gerät (`satzbuch.push`). Beim Abmelden und Löschen des Kontos verschwindet die Adresse vom Server.

### Coach

- Weg: App → Edge Function `chat` (`server/functions/chat/index.ts`) → Claude. Der API-Schlüssel steht nur bei Supabase. Einrichten: `server/ANLEITUNG.md`, Abschnitt 8.
- Nur mit Konto, ab 18 (`CHAT_AGE`) und nach Zustimmung, weil Gesundheitsdaten an Anthropic gehen. Die Zustimmungsseite zeigt genau den Text, der mitgeht (`chatContext()`). **Kommt dort etwas Neues hinein, muss es auch in `viewPrivacy()` stehen.** Name, E-Mail und Notizen gehen nie mit.
- Der Verlauf liegt nur auf dem Handy (`satzbuch.chat`), nicht im Backup und nicht im Konto. Beim Abmelden wird er gelöscht.
- Grenzen pro Tag stehen in `server/schema_chat.sql`. Regeln für die Antworten stehen im Text `RULES` auf dem Server, dafür braucht es kein App-Update.
- Testen ohne Kosten: `tools/testserver.py` mit `chat:true`.

### Nährwerttabelle vom Foto
- Weg: `readLabel` → `labelPhoto` (`js/nutrition.js`, verkleinert auf 1600 px) → Edge Function `etikett` (`server/functions/etikett/index.ts`) → kleines Modell von Anthropic. Zurück kommen nur Werte, die der Server auf mögliche Bereiche prüft. Einrichten: `server/ANLEITUNG.md`, Abschnitt 10.
- Sichtbar nur mit `label: true` in `SERVER` und angemeldet (`labelOn`). Ohne den Schalter bleibt der alte Weg über den eigenen Claude-Chat.
- Vor dem ersten Foto erklärt die App einmal, wohin es geht (`S.me.label`). Ändert sich das, auch `viewPrivacy()` anpassen.
- Das Foto wird nirgends gespeichert, gezählt wird nur die Zahl pro Tag (`server/schema_etikett.sql`).
- Die Werte landen nur im Formular. Gespeichert wird erst, wenn man sie bestätigt.

### Service Worker

Jede Version wird als ein vollständiger Satz Dateien mit `cache: 'reload'` geladen. App-Dateien kommen danach nur aus diesem Cache. Übernimmt eine neue Version, lädt `js/anfang.js` die Seite einmal neu. Anfragen an Open Food Facts gehen immer ins Netz. Übungsbilder und Videos liegen in einem eigenen Cache (`PICS`), der bei neuen Versionen stehen bleibt und höchstens 260 Dateien behält.

### Übungsbilder

- Zu jeder der 193 Übungen im Katalog gibt es ein kurzes Video in Dauerschleife, alles selbst gebaut: eine graue Figur ohne Gesicht, Haare und Kleidung, die trainierten Muskeln blau oder rot, Helfer heller. **Keine Bilder aus dem Netz einbauen**, bei den meisten ist die Herkunft ungeklärt.
- Die Dateien sind für dieses Repo zu groß und liegen in einem zweiten, `satzbuch-bilder`, live unter derselben Domain (`PIC_DIR` in `bilder.js`). Vier Ordner `dunkel-blau`, `dunkel-rot`, `hell-blau`, `hell-rot`, darin je Übung `<exSlug>.mp4`, `.jpg` (erstes Bild) und `-k.jpg` (klein, für Listen).
- Werden Dateien ersetzt, `PIC_V` in `bilder.js` hochzählen, sonst zeigen Handys die alten weiter.
- Fehlt ein Bild (eigene Übung, kein Netz), bleibt die gezeichnete Hantel stehen. Die App darf nie davon abhängen.
- Videos lädt `filmLoad()` ganz und spielt sie aus dem Speicher, weil iPhones sonst Teilstücke anfragen, die der Service Worker nicht liefern kann. Die des gewählten Trainingstags holt `picAhead()` schon vorher.
- Wer am Handy Bewegungen reduziert hat, sieht das Standbild und startet das Video selbst.

### iPhone und fremde Dienste

- **Pausenton:** iOS erlaubt Ton erst nach einem Tippen, darum `ensureAudio()` bei einer Tipp-Aktion aufrufen. Während des Trainings hält `requestWake()` den Bildschirm an. iOS gibt die Sperre bei jedem App-Wechsel frei, deshalb wird sie bei der Rückkehr und bei jedem Satz neu angefordert. Vibration gibt es in Safari nicht, deshalb zeigt die Pausenleiste das Ende zusätzlich in Amber (`restT.over`, 8 Sekunden sichtbar).
- **Tastatur und Leiste:** Das iPhone hält die Tastatur manchmal noch für offen, auch die einer anderen App. Beim Scrollen des Dokuments rutscht dann alles mit `position: fixed` oder `sticky` um eine Tastaturhöhe nach oben, bis die App neu gestartet wird (gesehen am 27.12.2026, ähnlich WebKit 297779). Darum scrollt das Dokument nicht mehr. Beim Tippen schiebt das iPhone es weiter selbst über die Tastatur, `pageHome()` holt es danach zurück. Die Höhe der App nie aus `visualViewport.height` nehmen, der Wert ist in diesem Zustand falsch.
- **Formulare:** Datumsfelder brauchen in Safari `appearance: none`, sonst ragen sie aus der Spalte. `.field` ist eine Spalte, Beschriftung und Einheit deshalb zusammen in ein `<span>`. Desktop-Browser zeigen den Datumsfehler nicht.
- **Kamera** gibt es nur über HTTPS oder `localhost`. Klappt der Live-Scanner nicht, bleiben Foto und Nummer eintippen.
- **Lebensmittel suchen:** Beim Tippen erscheinen sofort eigene Produkte, Alltagsnamen mit üblichen Portionen (`data/alltag.json`) und Grundlebensmittel aus dem BLS (7.140 Stück, liegt in der App, wird erst bei der ersten Suche geladen). „In der Datenbank suchen“ fragt dann die gemeinsame Produktliste und Open Food Facts. Der BLS nennt manches anders als im Alltag, solche Wörter stehen in `BLS_SYN`. Fehlt ein Alltagswort, kommt es nach `alltag.json`: `n` Name, `a` andere Wörter, `c` BLS-Nummer oder `v` eigene Werte, `u` Einheit, `p` Portionen. Die Quelle des BLS (Max Rubner-Institut, CC BY 4.0) muss in der App sichtbar bleiben.
- **Gemeinsame Produktliste (`server/schema_foods.sql`):** Kennt Open Food Facts einen Barcode nicht, sucht die App dort. Wer ein Produkt mit Barcode anlegt, kann es teilen. Der Haken ist am Anfang leer und muss es bleiben. Der Server prüft die Werte selbst, fremde Einträge lassen sich nicht überschreiben. Zwei Meldungen von anderen blenden ein Produkt aus und sperren es (`locked`), dann hilft auch neu teilen nicht. Was der Server ablehnt, sagt die App dazu (`SHARE_NO` in `nutrition.js`). Wer ein Produkt angelegt hat, sehen andere nie. Auf dem Server eingerichtet am 21.12.2026.
- **Open Food Facts:** Barcode über die API v2, Textsuche erst auf der deutschen, dann auf der weltweiten Seite. Die Suche ist oft kurz überlastet (503), deshalb die Wiederholungen in `offSearch()`. Die Daten stehen unter ODbL, der Quellenhinweis in der App muss bleiben.
- **Claude-Antworten** nie direkt mit `JSON.parse` lesen, sondern mit `parseLoose()`. Pläne danach immer durch `normalizePlan()` schicken. Die Knöpfe dazu sieht nur, wer Claude schon benutzt oder eingeschaltet hat (`claudeOn`).
- **Tippen auf ein Zahlenfeld** markiert den alten Wert, damit man ihn ersetzt. Auf der Zahlentastatur des iPhones gibt es nur das Komma, deshalb heißt „1,30“ bei Zeiten 1:30.

## Fachliche Regeln

Alles dazu steht in [docs/regeln.md](docs/regeln.md), mit Quellen und wie sicher sie sind. Diese Punkte gehen am leichtesten kaputt:

- Das erste Gewicht bleibt leer, die App schätzt nichts.
- Nur Gewichte vorschlagen, die es gibt (`ladder`), und immer mit `fmt(x, 2)` ausgeben.
- `dayPreview` (Vorschau) und `buildActiveEx` (Training) müssen dieselben Werte nennen, die Auswertung denselben nächsten Vorschlag.
- Geplant leichter ist nie ein Rückschritt: Deload, ruhige Wochen, neuer Zyklus, müde Muskeln, Pause.
- `planrules.js` kennt keinen Zufall. Nach Änderungen alle Kombinationen durchrechnen.
- Nach Änderungen an `suggestion()` alte und neue Rechnung mit simulierten Verläufen vergleichen.
- Tage und Wochen über den Kalender rechnen, nie mit festen 24 Stunden.
- Kein Kalorienziel unter 18, in der Schwangerschaft und beim Stillen (`noCalc()`). Eigene Werte gehen bei Erwachsenen trotzdem, und die App ändert sie nie. Kein Abnehmen bei Untergewicht.
- Kein Hyrox-Plan in der Schwangerschaft und beim Stillen (`careStop()`), die App bietet stattdessen „Gesund und fit“ an.
- Der Essensplan nimmt sein Ziel nur aus `goals()`, und Ziele ändern sich nur über `setGoals()`. Sonst läuft beides auseinander.
- Neue Zutat im Essensplan heißt zuerst: Allergene und Unverträglichkeiten eintragen. Ein Fehler dort landet bei jemandem mit Allergie auf dem Teller.
- Neue Übung heißt auch: Anleitung, Belastung, Geräteangabe, Bild und Video und oft ein deutscher Satz dazu.
- In Texten nur versprechen, was belegt ist, und bei Gesundheitsfragen immer auf Arzt oder Beratungsstelle verweisen.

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
   Neue Übungsbilder gehen vorher in `satzbuch-bilder` online, sonst zeigt die App an der Stelle nur die Hantel.
5. Warten, bis `js/main.js` und `sw.js` live die neuen Werte zeigen. Das dauert meist ein bis zwei Minuten.
6. Auf dem iPhone die App ganz schließen und neu öffnen. Die Version steht unter „Einstellungen und Backup“.
7. Gibt es Änderungen am Server (`server/*.sql`, `server/functions`), zuerst dort einrichten, dann die App veröffentlichen, dann erst den Schalter in `SERVER` umlegen.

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

- Für die Übungsbilder `satzbuch-bilder` daneben klonen, in denselben Ordner wie `satzbuch`. Auch dieses Repo ist öffentlich.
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
| 2.21.0 | v31 | Große Prüfung in mehreren Durchgängen: Körpergewicht zählt bei Klimmzügen und Dips mit, neuer Zyklus startet leichter, ein Tipp pro Übung in der Auswertung, bessere Pläne für vier Tage, A/B-Wochen und ohne Geräte, das Ziel wirkt jetzt in jedem Plan, Laufeinstieg mit Minuten, langer Lauf wächst mit, Gewicht beim Tragen und Schlitten, echter Zirkel, alle Hyrox-Stationen, Mobilität mit 14 Übungen, 25 neue Übungen, viele kleine Fehler bei Eingaben und Anzeige |
| 2.22.0 | v32 | Fast alle Punkte aus der großen Prüfung: Tipp auf die Pausenleiste führt zur aktuellen Übung, Benachrichtigungen vorbereitet (noch ausgeschaltet), klügere Vorschläge bei Ausreißern, Pyramiden und fester Wiederholungszahl, die Gewichte vom Kabelturm gelten für alle Übungen daran, Stillstand wird erkannt, ruhige Wochen und „So lassen“, Pläne mit Rücksicht auf Beschwerden, Alter, Geräte und Termin, mehrere Pläne nebeneinander, Training ohne Plan und andere Sportarten, eigener Plan als Text, Pläne kopieren, Alltagslebensmittel mit Portionen und eigene Gerichte, sicherere Kalorienziele, Abgleich erkennt Gelöschtes, größere Schrift wählbar, Bedienung mit Tastatur und Vorlesefunktion |
| 2.22.1 | v33 | Benachrichtigungen aufs Handy eingeschaltet: Pausenende, Training, Wiegen und Essen |
| 2.23.0 | v34 | Zu jeder Übung ein eigenes Video, die Farbe der Muskeln ist wählbar (Blau oder Rot). Hilfsband bei Klimmzügen und Dips richtig verstanden, egal wie die Übung heißt. Schutz vor Datenverlust: kaputter oder leerer Speicher löscht nie das Konto, der Server hebt die letzten fünf Stände auf. Backup und Konto werden beim Laden geprüft. Kein Kalorienziel und kein Hyrox-Plan in der Schwangerschaft, Kalorien werden nie zu weit gesenkt, klare Meldungen beim Teilen von Produkten. Die Auswertung begründet den nächsten Vorschlag aus Sicht von heute (`laterWhy`) |
| 2.23.1 | v35 | Das allererste Öffnen geht schneller: Alle Skripte laden gleichzeitig (`defer`) |
| 2.23.2 | v36 | Kopfzeile und untere Leiste bleiben beim Scrollen immer an ihrem Platz: Es scrollt nur noch der Kasten dazwischen, nicht mehr das Dokument. Ein Tipp auf die Kopfzeile führt nach oben |
| 2.24.0 | v37 | Essensplan für eine Woche, der am Kalorienziel hängt und bei einem neuen Ziel von allein nachzieht: mit Allergien, Unverträglichkeiten und Abneigungen, 80 eigenen Rezepten, Einkaufsliste und einem Tipp ins Tagebuch. Vorbereitet, noch ausgeschaltet: Findet der Barcode nichts, fotografiert man die Nährwerttabelle, und die Werte stehen im Formular. Gelesen wird über den eigenen Server, niemand braucht ein Konto bei Claude |

## Offene Punkte

### Bekannte Grenzen der Vorschläge

- Ohne Tank-Angabe kann die App nur schätzen, wie schwer es war.
- Sehr große Schritte (je nach Bereich ab etwa 40 bis 65 %, z. B. 2 auf 4 kg) kommen nie von selbst, weil `e1rm` höchstens 30 Wiederholungen zählt. Der Text rät dort zu einem Gewicht dazwischen oder zum Ausprobieren.
- Bei Stillstand nennt die Auswertung Gründe und Auswege, das Gewicht ändert sie deshalb nicht.
- Andere Sportarten (`SPORT_LOAD`) und die Erholung nach langen Läufen sind grob geschätzt.
- Nach Änderungen an `suggestion()` alte und neue Rechnung mit denselben simulierten Verläufen vergleichen, nicht nur Einzelfälle. Dafür die Scripts aus `index.html` in Node mit `vm` laden (`document`, `localStorage` und Uhr nachbauen) und Sportler monatelang machen lassen, was die App sagt: Kraft wächst 0,3 bis 1 % pro Woche, schwankt je Tag um 1,5 bis 3 %, Wiederholungen bis zum Versagen = 26 bis 36 × (Kraft / Gewicht − 1). Zählen, wie oft es zu schwer, viel zu leicht oder ein Hin und Her ist, mit und ohne Tank-Angabe, für leichte und schwere Übungen.

### Technische Schulden

- Keine automatischen Tests. Am meisten lohnen sie sich für `suggestion()`, `cyclePos()`, `savedSet()` und die Parser in `core.js`.
- Verlauf und Vorschläge finden Übungen über den Namen. Beim Umbenennen fragt die App, ob die Werte mitkommen (`renameAsk`), im Hintergrund bleibt es aber der Name.
- `js/training.js` ist mit über 300 KB sehr groß. Lohnend wäre eine Teilung in Pläne, Vorschläge, laufendes Training und Auswertung, am besten zusammen mit Tests.

### Geplant, zurückgestellt

1. **Benachrichtigungen auf einem echten iPhone testen** (`server/ANLEITUNG.md`, Abschnitt 9, Schritt 5). Kommt nichts an, zeigen die Logs der Funktion `push` die Antwort von Apple.
2. **Claude direkt in der App:** Der Coach ist gebaut, aber mit `SERVER.chat: false` aus. Es fehlen das Konto bei Anthropic und die Einrichtung auf dem Server.
3. **Mailversand** für „Passwort vergessen“ und eine neue E-Mail-Adresse (`SERVER.mail`). Bis dahin hilft nur der Betreiber.
4. **Schriften in die App legen** (Barlow Condensed, Inter), damit keine IP-Adresse an Google geht. Die Datenschutzseite passt sich von selbst an (`FONTS_LOCAL`).
5. **Rechtliches vor einer größeren Veröffentlichung:** Impressum, Datenschutz, Umgang mit Gesundheitsdaten prüfen lassen.
6. **Echte Geräte:** Bedienung mit VoiceOver, Kamera und Installation auf verschiedenen iPhones durchgehen.

### Ideen, nicht entschieden

- Eigene Zeilen für Aufwärmsätze und ein Scheibenrechner.
- „Heute wenig Zeit“ und „heute ohne Geräte“: den Tag einmalig kürzen oder umbauen.
- Rückblick auf den Monat, Punkte in den Kurven zum Antippen.
- Filter `care` gleich am Anfang von `buildSkeleton` auf die Liste der Sportart beschränken.
- Anbindung an Uhr und Apple Health, erst mit einer App aus dem App Store möglich.
