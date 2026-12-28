# Fachliche Regeln

Wie Satzbuch Pläne baut, Gewichte vorschlägt, auswertet und Ernährungsziele rechnet. **Diese Regeln sind mit Nutzern abgestimmt. Nicht nebenbei ändern.** Vor jeder Änderung den passenden Abschnitt lesen, danach diese Datei nachziehen.

Die Zahlen selbst stehen im Code, hier steht, warum es so ist. Die Einzelheiten einer Funktion erklärt immer der Kommentar darüber.

## Grundsätze

- **Das erste Gewicht bleibt leer.** Die App schätzt nichts (Wunsch des Betreibers), sie erklärt nur, wie man es findet. Ein selbst eingetragenes Startgewicht im Plan (`ex.kg`) ist erlaubt.
- **Vorschläge müssen im Studio machbar sein:** nur Gewichte, die es gibt (`ladder`), immer mit `fmt(x, 2)`.
- **Geplant Leichteres ist nie ein Rückschritt:** Deload, ruhige Wochen, Start eines Zyklus, müde Muskeln, Pause.
- **Eine Übung, ein Tipp**, und der passt zum nächsten Vorschlag. Vorschau (`dayPreview`) und Training (`buildActiveEx`) nennen dieselben Werte.
- **Nichts wird von selbst umgestellt.** Alte Pläne, der gewählte Zyklus und der Ablauf ändern sich nur mit Zustimmung.
- **Nur versprechen, was belegt ist.** Was Praxis oder eine eigene Festlegung ist, steht unten so in der Tabelle.

## Zyklus

- **Woche (`cyclePos`):** ergibt sich aus Kalender und Planstart, nicht aus der Zahl der Einheiten. Mit `repeat` beginnt danach der nächste Zyklus. Tage und Wochen immer über den Kalender rechnen (`weekShift`, `shiftKey`), nie mit festen 24 Stunden, sonst stimmt nach der Zeitumstellung die Woche nicht.
- **Werte (`plan.rir`, `plan.cycles`):** ein Wert pro Woche, `"D"` ist Deload. Zyklen dürfen verschieden lang sein, deshalb immer über `cycleDef(p, zyklus)` und `weekRir()` holen, nie über `plan.weeks`.
- **Woche schlägt Übung (`weekRules`):** Hat der Plan Werte pro Woche, bestimmen sie die Intensität. Vorschau und Editor zeigen dann nicht den Wert der Übung.
- **Intensität (`CYCLE_RIR`, `cycleFor`):** hängt am Level und wird vom ersten bis zum dritten Zyklus härter. Anfänger gehen nie unter 1 im Tank. Andere Werte stellt man selbst ein: Plan bearbeiten → Plan-Einstellungen, für jeden Zyklus einzeln, mit den Vorlagen `CYCLE_PRESETS` („Schonend“ bis „Hart“). Bei einem Bereich wie 0-1 gilt für große Übungen das obere Ende, für kleine (`isSmall`) das untere. „Gesund und fit“ und „schonend“ haben eigene, weichere Werte (`CALM_RIR`).
- **Level (`baseLevel`, `planLevel`):** `level` sind die Trainingsjahre. Unsicher bei freien Übungen oder nach langer Pause geht es eine Stufe tiefer los, ab Zyklus 2 zählt wieder das eigentliche Level. `COMEBACK` und `CALM_WEEKS` machen die ersten Wochen nach einer Pause leichter. Gefragt wird immer nach dem Level der Sportart, um die es geht (`levelFor`, im Krafttraining `liftLevel`, bei Ausdauer `enduLevel`): Wer sich im Profil Hyrox als Anfänger ansieht, bleibt im Kraftplan auf seinem Stand. `baseLevel(S.profile)` gilt nur für den nächsten Plan.
- **Länge:** Kraft, Muskelaufbau (auch „Gesund und fit“) und Functional 6 bis 8 Wochen, die letzte ist Deload. Mobilität ohne Deload. Ausdauer und Hyrox bis zum Termin (höchstens `EVENT_MAX` Wochen, die Terminwoche ist leichter), Laufeinstieg 12 Wochen, sonst 6 oder 8. Ab fünf Tagen ist dort jede vierte Woche leichter.
- **Deload:** etwa 10 % leichter, halbe Sätze, mindestens 4 im Tank, nie unter 60 % der letzten Wiederholungen. Er zählt nicht für Kurve, Volumen, Erholung und Vorschläge. `deloadNote` kündigt ihn an. Wer kaum trainiert hat, bekommt ihn nicht aufgedrängt (`idleDeload`). Vorziehen geht (`earlyDeload`), außer er kommt ohnehin nächste Woche.
- **Ruhige Wochen (`p.easy`, `startEasy`, `endEasy`):** auf Wunsch, bei Stress oder nach Krankheit. Der Zyklus steht still, die Tage werden danach in den Kalender gerechnet. Gewicht halten, zwei Drittel der Sätze, 2 bis 3 im Tank.
- **Ablauf (`p.flat`):** 1 = ohne Wochen, 2 = auch ohne Steigerung („So lassen“, zum Beispiel vom Arzt). Für eine einzelne Übung `ex.keep`. Dann gibt es keinen Rat zum Gewicht und keinen Stillstand.
- **Pause (`gapInfo`):** nach 10 Tagen ohne Training fragt die App, ob man die letzte Woche wiederholt, neu startet oder weitermacht. Der leichtere Weg steht oben, zwei gleiche Möglichkeiten gibt es nicht. Wer mit einem anderen Plan trainiert hat, ist nicht raus.
- **Ende eines Plans (`planOver`):** Pläne ohne `repeat` enden nach der letzten Woche. Dann bietet die App den nächsten Zyklus und einen neuen Plan an. Bei Ausdauer und Mobilität heißt es „Durchgang“ (`cycWord`), dort ist nirgends von Gewicht oder Tank die Rede.
- **Anzeige:** Im Plan steht immer der Tank (RIR). Ein RPE-Plan zeigt überall RPE, das ist 10 minus Tank. Zur Auswahl stehen nur ganze Zahlen, ältere halbe Werte zeigt `halfText` als Bereich.

## Vorschläge für Kraftübungen (`suggestion`, `nextLift`)

Grundlage ist die geschätzte Maximalkraft: Gewicht × (1 + (Wiederholungen + Tank) / 30), im Schnitt über die Arbeitssätze (`effortOf`). Verglichen wird nur mit Einheiten in einem ähnlichen Bereich.

- **Welche Sätze zählen (`workSets`):** höchstens so viele wie geplant, ab dem ersten mit dem Arbeitsgewicht. Aufwärmsätze, Dropsätze, abgebrochene Sätze und Deload zählen nicht. Bei einer Pyramide steigt nur der schwerste Satz, die anderen behalten ihren Abstand. Bei 12/10/8 zählt jeder Satz gegen sein eigenes Ziel.
- **Was eingetragen ist, wird geprüft:** Fallen die Wiederholungen deutlich, obwohl überall „2 im Tank“ steht, zählt höchstens 1. Steht überall 0 und es sind trotzdem immer gleich viele, war noch etwas drin. Nach drei solchen Trainings glaubt die App der 0 nicht mehr (`flatZero`).
- **Ausreißer:** Ein Training mit vergessenem Gewicht, ein Maximalversuch, ein bewusst leichter oder halb abgebrochener Tag setzt keine neue Vorgabe. Dann gilt das Training davor.
- **Schwerer und leichter Tag:** Steht eine Übung mit zwei Bereichen im Plan, läuft jeder Tag für sich weiter. Bei einem neuen Bereich wird aus der Maximalkraft umgerechnet, nach oben 5 % vorsichtiger.
- **Körpergewicht (`loadModel`):** Bei Klimmzügen, Dips und Liegestützen zählt der Anteil `b` aus dem Katalog mit, sonst wären 5 kg am Gürtel plötzlich 50 % mehr. Ohne Eintrag gelten 75 kg. **Mit Hilfe (`ASSISTED`)** heißt steigern weniger Hilfe. Über den Wiederholungsbereich hinaus geht es mit Hilfe nie, dann gibt es weniger davon.
- **Bänder (`BAND_HELP`, `HELPABLE`, `bandEx`):** Bei Klimmzügen, Dips, Muscle-ups und Nordic Curls hilft das Band dem Körper nach oben, stärker werden heißt also ein **leichteres** Band. Bei allen anderen Übungen (Latzug, Rudern, Face Pulls mit Band) ist es der Widerstand, da kommt ein **stärkeres**. Beides geht erst los, wenn alle Sätze oben angekommen sind, mit Band als Widerstand bei 30 Wiederholungen. Mit dem neuen Band beginnt die App am unteren Ende des Bereichs. Ein Band hat keine festen Kilo, deshalb zählen nur die Wiederholungen. Welches Band es war, wird nicht abgefragt (so entschieden am 26.12.2026, jeder hat andere). Fallen die Wiederholungen nach einem Training am oberen Ende um mindestens 20 %, gilt das als neues Band und nicht als „Weniger“, und Stillstand meldet die App bei Bändern ohne Kilo nie.
- **Band nur in der Notiz (`bandAsk`):** Heißt die Übung bloß „Klimmzüge“ und das Band steht in der Notiz oder im Hinweis des Plans, fragt die App im Training einmal nach. Bei Ja heißt sie überall „… mit Band“ und behält ihre Werte (`toBand`), ein Nein merkt sie sich (`exset.noHelp`).
- **Wiederholungen:** was beim Wochenziel in jedem Satz drin ist, plus eine. War mehr im Tank als geplant, steigt die Zahl entsprechend.
- **Mehr Gewicht:** erst wenn alle Sätze das obere Ende schaffen und mindestens zwei Drittel der geplanten Sätze gemacht sind. Mit der Langhantel und bei feinen Stufen höchstens 5 %, sonst 10 % oder zwei Schritte, bei klar zu leichtem Gewicht bis 20 %. Bei fester Vorgabe wie 4 × 6 bleiben die Wiederholungen, und das Gewicht steigt.
- **Schritt zu groß:** Dann geht es mit dem alten Gewicht über den Bereich hinaus, höchstens bis 30 Wiederholungen (im Zirkel 15). Der Text sagt immer, dass das Absicht ist und ab wann der Schritt kommt. Gleich am oberen Ende hochzugehen und mit 5 bis 9 Wiederholungen neu anzufangen, hat der Betreiber am 23.12.2026 abgelehnt.
- **Weniger Gewicht:** nicht nach einem einzelnen schwachen Tag und nicht direkt nach einer Erhöhung. Zweimal unter 75 % vom unteren Ende oder einmal unter 50 % heißt auf jeden Fall leichter. Läge das leichtere Gewicht schon wieder am oberen Ende, bleibt man beim schwereren, sonst pendelt es.
- **Immer am Limit statt mit dem geplanten Tank:** nach dem zweiten Mal etwas leichter, bei Anfängern sofort.
- **Leichter oder schwerer geht nicht:** Dann nennt der Vorschlag die Zahl, die wirklich drin ist, und eine leichtere oder schwerere Variante (`variantOf`).
- **Müde Muskeln (`holdEx`):** halten statt steigern, höchstens einmal hintereinander und nie, wenn es klar zu leicht war.
- **Neuer Zyklus:** Verglichen wird mit derselben Woche des letzten Zyklus. Ist mehr im Tank geplant, werden Gewicht oder Wiederholungen kleiner.
- **Trainingspause:** ab 3 Wochen ganz ohne Training halten, ab 6 Wochen 10 % leichter, ab 3 Monaten 20 %. Fehlte nur diese Übung, zählt das erst ab 6 Wochen und macht nie leichter. War es vorher klar zu leicht, geht es normal weiter.
- **Übungen auf Zeit:** 5 Sekunden mehr bis zum oberen Ende des Ziels, danach eine schwerere Variante. Beim Dehnen nicht länger, dort bringt mehr Zeit fast nichts.
- **Wall Balls, Burpees, Sprünge:** steigen über Wiederholungen, nicht über Gewicht. Ein schwererer Ball kommt nur, solange er leichter ist als im Rennen.
- **Gewichtsschritte (`ladder`, `stepFor`):** eigene Liste der Übung (`exset.weights`, zum Beispiel Kabelturm 5, 7, 9, 14 …), sonst die Liste einer anderen Übung am selben Kabelturm, sonst eigener Schritt, sonst aus geloggten Gewichten gelernt, sonst Standard je Gerät. Nie unter der leeren Stange (`barMin`) und nie über der schwersten eigenen Kurzhantel (`khMax`).
- **Selber Kabelturm (`likeWeights`):** Eine Übung am Kabel übernimmt die Liste einer anderen, wenn alle Gewichte der letzten drei Trainings darin stehen und mindestens eins krumm ist (18 oder 23 kg, 30 kg gibt es fast überall). „Hier ist es ein anderes Gerät“ stellt das ab (`exset.other`). Eine Maschine bekommt nie die Liste einer anderen.
- **Leichte Kurzhanteln (`khSmall`):** Unter 10 kg gibt es 1-kg-Schritte, wenn man irgendwo schon 6, 7, 8 oder 9 kg benutzt hat. Der Ständer ist für alle Übungen derselbe.
- **Krumme Gewichte an einer Maschine (`oddWeights`):** Schlägt die App eins vor, das man dort noch nie hatte, fragt sie vor dem ersten Satz einmal, ob es das gibt, und bittet um die Liste (`exset.asked`).
- **Zu leicht im laufenden Training (`tooLight`):** Nach einem Satz mit 5 oder mehr im Tank nennt die App gleich ein passendes Gewicht für den nächsten.

Vorschläge ändern heißt: alte und neue Rechnung mit denselben simulierten Verläufen vergleichen, siehe „Bekannte Grenzen“ in der [CLAUDE.md](../CLAUDE.md).

## Ausdauer (`nextRun`), Tragen und Schlitten (`nextCarry`)

- **Locker und schnell getrennt (`sameUnit`):** Locker (bis RPE 6) wird nur mit locker verglichen, schnell nur mit schnell. Bei lockeren Einheiten ist langsamer kein Rückschritt und „schneller“ kein Ziel.
- **Locker:** Die Strecke bleibt wie geplant. Eine längere gilt erst nach zwei lockeren Malen als neue Vorgabe, ein harter oder schlechter Tag setzt keine. Nach zwei Wochen Pause in dieser Sportart 75 %, nach vier die Hälfte.
- **Langer Lauf (`LONG_RUN`, `longGoal`):** wächst bei 5 km, 10 km, Halbmarathon und Hyrox von selbst, höchstens 10 % und 1 km pro Mal bis zur Obergrenze, nicht nach einem harten Lauf.
- **Obergrenze (`runLimit`):** kein Lauf mehr als 10 % weiter als der längste der letzten 30 Tage. Gilt ab vier Wochen Verlauf. Gehen, Spazieren, Walken (`isWalk`) und Wandern zählen dabei nicht als Laufen.
- **Schnelle Einheiten:** erst mehr Abschnitte oder etwas weiter, dann 2 % schneller. Rückkehrer bleiben in den ersten Wochen ruhig (`p.calm`). Auf andere Strecken rechnet die App mit der Formel von Riegel um.
- **Leichte Woche (`lightRun`):** 60 % der Strecke oder halb so viele Abschnitte, Tempo wie sonst.
- **Laufeinstieg (`WALK_RUN`, `walkRunTip`):** Gehen und Laufen im Wechsel, die App nennt die Minuten. Weiter nach 2 bis 3 Einheiten, zurück nach einer zu harten (ab RPE 8) oder je drei Wochen Pause zwei Stufen. Die Strecke bleibt, gegangen werden darf immer.
- **Gehen als Sportart:** 3 Minuten zügig und 3 Minuten gemütlich im Wechsel.
- **Tragen, Schlitten, Ausfallschritte (`nextCarry`):** Die Strecke bleibt, das Gewicht steigt um eine Stufe, wenn alle Sätze die Strecke geschafft haben. Leichter erst nach zwei zu schweren Trainings hintereinander. Verglichen wird nur gleiche Strecke. Beim Hyrox gilt das Wettkampfgewicht, danach zählt die Zeit. Genauso rechnet die App andere Kraftübungen, die jemand in Metern macht (`isCarry`, zum Beispiel Monster Walk).
- **Tempo (`paceBase`):** Laufen pro km, Rudern und SkiErg pro 500 m, Schwimmen pro 100 m, Rad in km/h.

## Training

- **Welcher Plan, welcher Tag (`duePlan`, `nextDay`):** Dran ist der Plan, der diese Woche am weitesten zurückliegt, bei Gleichstand der, der sonst an diesem Wochentag dran war. Darin kommt der Tag, der am längsten nicht dran war. Dehnen drängelt sich nicht vor, und wer heute selbst umgeschaltet hat, bleibt dabei. Laufende Pläne sind der gewählte und jeder, der in letzter Zeit abwechselnd dran war (`usedPlans`).
- **Überspringen (`skipDay`):** steht nur in `plan.skip`, es entsteht kein Eintrag in `workouts`. Ein übersprungener Tag zählt deshalb nirgends.
- **Weniger als die Hälfte geschafft (`halfBox`):** Die App fragt, ob der Tag noch einmal drankommen soll (`w.again`). Ganz Ausgelassenes steht in `w.out`.
- **Aktuelle Übung (`curExIdx`):** die, an der gerade gearbeitet wird, sonst die erste mit offenen Sätzen. Die Pausenleiste nennt dieselbe unter „Danach“, und ein Tipp darauf führt von überall dorthin (`goCurrentEx`).
- **Supersatz und Zirkel (`ssInfo`):** `ex.ss` heißt „mit der nächsten verbunden“. Ab drei Übungen ist es ein Zirkel: Gezählt wird in Runden, Pause erst nach der Runde. Ein Supersatz wandert beim Verschieben als Ganzes. Im Training verbunden oder gelöst, kommt es beim Speichern in den Plan (`pairsToPlan`).
- **Dropsatz (`dropOk`):** „soll“ in harten Wochen bei Isolationsübungen oder wenn er im Hinweis steht, sonst „kann“. Zählt als halber Satz.
- **Aufwärmen (`warmLine`):** eine Zeile vor dem ersten Satz. Ein Satz weit unter dem Vorschlag gilt als Aufwärmsatz: Sein Gewicht wird nicht übernommen, eine Minute Pause reicht. Er zählt weder zu den harten Sätzen noch für die Erholung.
- **Halten und Dehnen:** eine Uhr in derselben Leiste wie die Pause (`holdStart`), bei „pro Seite“ zweimal.
- **Tauschen (`catAlternatives`):** nur, was am Trainingsort geht und an dem Tag noch nicht vorkommt, dieselbe Bewegung zuerst. Ob es auch im Plan gilt, entscheidet der Nutzer. Zurücktauschen geht. Hinweise, die nur zur alten Übung passten, verschwinden (`swapNote`).
- **Ausdauer gegen Ausdauer (`sameTime`):** Die neue Einheit dauert etwa gleich lang, gerechnet mit dem ruhigen Tempo des Levels (`easyPerM`). Aus 6 km Laufen werden so rund 8,5 km Rudern, 16 km Rad oder 40 min Crosstrainer. Vom Gehen zum Laufen bleibt die Strecke gleich, sonst käme zum Aufprall auch noch mehr Umfang dazu. Das ist Rechnung, kein Studienergebnis: Wie anstrengend es ist, hängt weiter am RPE. Kurze Übungen wie Hampelmänner hält niemand 20 Minuten durch, sie werden zu Abschnitten mit Pause. Wechselt die Art der Übung (Kraft, Ausdauer, andere Sportart, siehe `exKind`), gelten die üblichen Vorgaben für Sätze, Ziel, RPE und Pause (`usualReps`, `newEx`), im Zirkel und Supersatz bleiben Sätze und Pause.
- **Dazugenommene Übungen** tragen `added`. In den Plan kommen sie nur mit Zustimmung (`addToPlan`). Kennt die App einen Namen nicht, fragt sie einmal: eine bekannte Übung oder eine eigene mit Art und Muskel? Ohne Vorgabe (`guess`) richtet sich der Bereich beim Abschließen nach dem, was gemacht wurde (`fitAdded`), sonst würde aus 3 × 5 Kreuzheben beim nächsten Mal 8–12.
- **Umbenennen (`renameAsk`):** Die bisherigen Werte hängen am genauen Namen. Kann es dieselbe Übung sein, fragt die App, ob sie mitkommen, auch wenn aus „Klimmzüge“ „Klimmzüge mit Band“ wird. In die andere Richtung fragt sie nicht, weil die alten Werte ohne Hilfe zu viel verlangen würden.
- **Ohne Plan (`startFree`):** Wettkampf, Kurs oder andere Sportarten (`SPORT_LOAD`, grob geschätzt) zählen im Verlauf und bei der Erholung, die Reihenfolge im Plan bleibt.
- **Eingaben prüfen (`setProblem`):** Tippfehler fragt die App einmal nach, statt sie zu verbieten. Was bestätigt ist, fragt sie nicht noch einmal. Nach dem Haken steht im Feld, wie sie die Zahl verstanden hat. Alte Werte werden nie nachträglich geändert.
- **Abschließen:** Sätze mit Ergebnis, aber ohne Haken (`openSets`) fragt die App vorher ab. Liegt der letzte Haken mehr als 3 Stunden zurück (`isStale`), endet das Training dort. Dauern über 5 Stunden zeigt sie nur, wenn die eingetragenen Zeiten so lang sind.
- **Ein Training zählt zu dem Tag, an dem es begonnen hat**, auch über Mitternacht (`dayTurn`).
- **Schmerzen:** Die Fragen nach Beschwerden ersetzen keinen Arzt. In der App steht das beim Einstieg (`HEALTH_HINT`) und auf der Seite mit den Quellen.

## Auswertung und Erholung

- **Vergleich (`liftStatus`):** bester Satz und Schnitt über gleich viele Sätze. „Mehr Gewicht“ gilt auch dann als Fortschritt, wenn dafür weniger Wiederholungen gingen. Wer genau das macht, was die App vorgeschlagen hat, liest nie „Weniger“.
- **Kurze Strecken:** Unter einer Minute zählt erst eine ganze Sekunde pro Abschnitt, genauer stoppt niemand von Hand.
- **Bestwert:** immer mit dem Körpergewicht dieses Tages, sonst gäbe es allein durchs Zunehmen einen. Anzeige der Maximalkraft nur bis 12 Wiederholungen (`shownMax`).
- **Stillstand (`stallInfo`):** ab 6 Trainings über mindestens 4 Wochen ohne Fortschritt, genannt nur alle vier Trainings.
- **Zähe Trainings (`weakRun`):** mindestens zwei schwächere Übungen und mehr schwächere als bessere, mehrmals hintereinander. Dann nennt die App Gründe und bietet die leichte Woche an.
- **Wettkampf- und Zirkeltage (`racedDay`):** Dort zählt die Gesamtzeit.
- **„Nächstes Mal“ (`nextPosFor`):** rechnet mit der Woche, in der dieser Tag wieder drankommt.
- **Belastung (`load.js`):** Ein Satz zählt voll für den Hauptmuskel und anteilig für Helfer. Laufen zählt nach Strecke und Tempo. Erholung läuft linear über 72 Stunden, nach sehr langen Läufen länger (ab 20 km fünf, ab 30 km zehn Tage). Vordere und hintere Schulter sind bewusst getrennt, sonst warnt die App nach Push fälschlich vor Pull. „Heute passt besser“ (`recoveryCheck`) nennt bei müden Beinen keinen Tag mit schnellen Läufen, auch nicht mit kurzen.
- **Sätze pro Muskel und Woche (`SET_BAND`):** Anfänger 6–12, leicht fortgeschritten 10–16, fortgeschritten 12–20, nach dem Level für den Kraftplan. Waden, hintere Schulter und Bauch arbeiten oft mit, dort reicht ein Drittel der unteren Grenze (`SMALL_MUSCLE`). Wer seine Woche ganz geschafft hat, liest außerhalb des Bereichs „wie im Plan“ statt „wenig“ oder „viel“, und bei Muskeln, die der Plan auslässt, „nicht im Plan“ (`planSets`, in ruhigen Wochen mal 0,6).
- **Zu viel, zu wenig (`tooMany`, `tooFew`):** zwei Trainingstage mehr als geplant in sieben Tagen, oder drei volle Wochen mit jeweils zwei weniger. Dehnen zählt dabei nicht.
- **Dauer eines Tages (`dayMinutes`):** aus den eigenen letzten Malen, in leichteren Wochen auf die Sätze von heute umgerechnet, sonst geschätzt. Reine Ausdauertage rechnen dabei mit dem lockeren Tempo des Levels (`easyPerM`), sonst stünde bei Geübten mehr da als gewählt.
- **Wochenleiste (`weekStrip`):** Tage ohne Training bleiben neutral, nie „verpasst“.

## Pläne bauen (`planrules.js`)

Gleiche Angaben ergeben immer dasselbe Gerüst, also kein Zufall in dieser Datei. Nach Änderungen alle Kombinationen durchrechnen.

- **Fragen (`planAsks` in `fragen.js`):** Einstieg, „Neuer Plan“ und Trainingsprofil stellen dieselben. Erfahrung gehört zur Sportart (`profile.exp`): Wer Krafttraining kennt, kann beim Laufen neu sein.
- **Zeit:** Der Tag passt in die gewählte Zeit (`planSec`, `fitTime`, `TIME_SLACK`). Zu lang kürzt erst Zusatzsätze und Pausen, dann Sätze, zuletzt Übungen, immer von hinten. Zu kurz kommen Übungen dazu.
- **Umfang:** höchstens etwa 11 Sätze pro Muskel und Training (`MUSCLE_MAX`), 25 pro Woche (`MUSCLE_WEEK`), im Zirkel 30 (`FUNC_WEEK`). Ein Schwerpunkt bekommt etwa drei Sätze pro Woche mehr (`focusUp`).
- **Aufteilung:** drei Tage mit Erfahrung Oberkörper, Unterkörper, Ganzkörper. Vier Tage zwei verschiedene Oberkörper- und Beintage. Ohne Geräte immer Ganzkörper, weil Zugübungen fehlen. Bei Kraft kommen Kniebeuge und Bankdrücken ab drei Tagen zweimal pro Woche dran.
- **Das Ziel wirkt im Plan (`GOAL_DAY`, `dayT`, `aimNote`).** Muskelaufbau und „Fett verlieren“ (Kennung `definition`) sind mit Absicht gleich, der Unterschied ist das Kalorienziel. `aimNote` sagt das dem Nutzer.
- **Gesund und fit (`HEALTHY`):** zwei- bis dreimal Kraft für den ganzen Körper, dazwischen lockere Ausdauer und Beweglichkeit.
- **Zu beachten (`CARE_OFF`, `CARE_SOFT`):** Knie, Schulter, Rücken, ohne Beine, schwanger, Herz, schonend. Was die Stelle stark belastet, wird ersetzt. Hyrox und schwanger ergibt keinen Plan, sondern den Wechsel zu „Gesund und fit“ (`careStop`). Die Liste ist mit Absicht vorsichtig. Keine Sprünge für Anfänger, bei Beschwerden und ab BMI 35.
- **Ab 60 neu dabei (`oldStart`):** geführte Geräte, dazu eine Übung fürs Gleichgewicht. Bei Beweglichkeit auch Aufstehen vom Stuhl, dafür keine tiefe Hocke, keine Kobra und kein langes Stützen.
- **Ort und Geräte (`TYPE_EQUIP`, `gear`, `canDo`):** Der Plan nutzt nur, was da ist. Zuhause kommen Übungen mit Gewicht vor Übungen ohne. „Klimmzüge mit Band“ zählen nach dem Anfang dazu, sonst gäbe es trotz Stange nur Latzug mit Band.
- **Reihenfolge (`PICK_FIRST`, `SAME_MOVE`):** Anfänger bekommen nie eine Übung mit `d`. Fast gleiche Übungen kommen nicht am selben Tag.
- **A/B-Wochen:** Die ersten beiden Übungen jedes Tages sind gleich, der Rest wechselt, sonst käme jede nur alle 14 Tage dran.
- **Laufen:** Neue gehen und laufen im Wechsel, höchstens drei Lauftage. Sonst zählt, wie weit jemand zurzeit am Stück läuft. Mit Bestzeit nennt der Plan ein Tempo. Bei Knie, Herz, schwanger oder schonend keine schnellen Abschnitte.
- **Hyrox:** „Laufen mit Stationen“ (in alten Plänen „Compromised Running“) wechselt Lauf und Station in der Reihenfolge des Rennens. Im Studio kommen ab zwei Tagen und 60 Minuten alle acht Stationen pro Woche vor. Gewichte nach Startklasse (`hclass`, Regelwerk 2025/26).
- **Functional:** ein echter Zirkel ohne Umbauen. Ab dem vierten Tag liegen ruhige Tage dazwischen (`easyDay`), bei langer Erfahrung ab dem fünften.
- **Mobilität (`MOBIL`):** jeder Tag geht durch alle Bereiche, höchstens 3 Sätze. Keine Felder für kg und RPE, die Auswertung sagt nur „Erledigt“.
- **Neuer Plan neben altem (`replaces`, `swapPlan`):** Die App fragt, ob er den alten ablöst. Mitten im Zyklus (`midPlan`) sagt sie dazu, dass es wieder leicht anfängt.
- **Eigener Plan als Text (`parsePlanText`):** eine Übung pro Zeile, zum Beispiel „Bankdrücken 4×6–8“, „3 x 12 Seitheben“, „Laufen 5 km“, „12/10/8“, „3 × max“. Kopfzeilen: „Plan:“, „Art:“, „Ablauf:“, „Länge:“, „Im Tank pro Woche:“ (oder RIR, RPE), „Woche A“, „Tag 1: Name“, „Pause: 90 s“, „Hinweis:“. `planText` schreibt dasselbe Format für „Plan teilen“. Nach Änderungen beides hin und zurück prüfen.
- **Umfang der Vorschau:** Beispielplan und eigener Plan bekommen über `withCycle` denselben Zyklus wie ein erstellter, ein eingefügter läuft so, wie er dasteht.

## Neue Übung im Katalog

`n` Name, `g` Gruppe, `t` Hinweis, `a` andere Namen, `e` Gerät (`lh`, `kh`, `gym`, `kg`, `band`, `frei`, `hyrox`), `q` was es sonst braucht (Bank, Stange, Band …), `i` Isolation, `m` Erfassungsart, `b` Anteil des Körpergewichts, `d` anspruchsvoll (nie automatisch für Anfänger), `j` Sprung, `x` nur zum Tauschen und Suchen.

Dazu gehören immer: Anleitung in `guides.js` (Aufbau, 3 bis 5 Schritte, je 3 Punkte zum Beachten und Fehler, Atmung), ein deutscher Satz in `CAT.words` bei schwierigen Namen, `GROUP_LOAD` bei einer neuen Gruppe, `KG_REPS` bei Übungen mit dem eigenen Körper.

## Ernährung

- **Kalorienziel (`calcGoals`):** Grundumsatz nach Mifflin-St Jeor mal Alltag. Abnehmen 450 kcal weniger, unter BMI 21,5 weniger Abzug, Aufbauen 250 mehr. Nie unter `KCAL_MIN`. Später senkt `goalHint` das Ziel nie weiter als 500 kcal unter den Verbrauch, sondern fragt, ob alles eingetragen ist.
- **Kein Ziel unter 18, in der Schwangerschaft und beim Stillen (`noCalc`, `NO_GOALS`)**, dort zeigt die App nur, was gegessen wurde. Eigene Werte, zum Beispiel aus der Arztpraxis, gehen (`body.own`). Endet die Angabe, rechnet `guardGoal` das Ziel neu aus. **Kein Abnehmen** unter BMI 18,5 (`safeTarget`, `guardGoal`), dann steht das Ziel sofort auf „halten“. Nach einer Schwangerschaft fragen das Trainingsprofil (`care`) und der Zielrechner. Ohne Trainingsprofil steht die Angabe in `S.me.preg` und zieht später dorthin um.
- **Eiweiß je kg:** Abnehmen 2,0, Aufbauen 1,8, Halten 1,6, fast ohne Training weniger, ab 60 höchstens 1,6. Über BMI 30 zählt das Gewicht darüber nur zu einem Viertel.
- **Bewertung der Tage (`AIM_BAND`):** beim Abnehmen darf es weniger sein, beim Aufbauen mehr. Unter der Hälfte gilt ein Tag als nicht vollständig eingetragen und zählt nicht in den Durchschnitt. Alte Tage behalten das Ziel, das damals galt (`goalsAt`).
- **Passt das Ziel noch (`weightTrend`):** gerade Linie über fünf Wochen, frühestens nach 18 Tagen, dann 150 oder 200 kcal mehr oder weniger. Höchstens ein Hinweis auf einmal.
- **Zu wenig gegessen:** Hinweis bei mindestens 5 von 14 Tagen unter etwa der Hälfte vom Bedarf, höchstens alle drei Wochen, freundlich und mit der Beratungsstelle in „Begriffe“. Nummer und Zeiten vor jeder größeren Veröffentlichung prüfen.
- **Kalorien aus Nährwerten (`setMacro`):** Eiweiß und Kohlenhydrate 4, Fett 9, Ballaststoffe 2 kcal je Gramm. Von Hand eingetragene Werte und solche von der Packung (`own`) bleiben stehen, `kcalHint` zeigt nur den Unterschied. Alkohol hat eigene Kalorien, solche Produkte nimmt die gemeinsame Liste nicht an, und das steht dann auch da.
- **Suche:** eigene Produkte zuerst, dann Alltagsnamen (`data/alltag.json`), dann der übrige BLS. Auf Wunsch danach die gemeinsame Liste und Open Food Facts. „250 g Quark“ und „2 Eier“ tragen die Menge gleich ein. Übliche Portionen („1 Scheibe“) stehen in `alltag.json`. Trockenwaren heißen immer „trocken gewogen“ (`DRY`, `dryName`).
- **Eigene Gerichte:** `parts` und `n` (Portionen). Die Einheit „Portion“ rechnet mit `per100` = 100 Portionen, damit überall dieselbe Rechnung gilt.
- **Mengen (`amountProblem`):** Was fast immer ein Tippfehler ist, fragt die App einmal nach.

## Essensplan

Rechnung und Seite: `js/essensplan.js`, Zutaten und Rezepte: `js/rezepte.js`. Freiwillig, 80 eigene Rezepte, für gesunde Erwachsene.

- **Das Ziel ist immer das Tagesziel der App** (`epGoal` liest `goals()`), auch ein selbst eingetragenes. Fehlt darin das Eiweiß, gelten 1,6 g je kg, höchstens 30 % der Kalorien. Ohne berechnetes Ziel führt die Seite zuerst zum Zielrechner. Wo es kein Kalorienziel gibt (`noCalc`), gibt es auch keinen Plan.
- **Neues Ziel, gleiche Woche:** Gespeichert sind nur die Gerichte, nie Mengen. `setGoals` ruft `epFollow` auf, dann ziehen die Mengen nach. Erst wo das nicht reicht, kommt ein anderes Frühstück oder ein anderer Snack, zur Not ein anderes Hauptgericht (`nachziehen`). Eine kurze Meldung sagt es.
- **Wie genau:** Kalorien auf etwa 3 %, Eiweiß mindestens 97 % und möglichst nicht über 108 %, Fett auf etwa 15 %. Kohlenhydrate sind der Rest. Sie liegen meist 10 % unter dem Ziel, weil im BLS auch Ballaststoffe Kalorien haben. Schafft der Plan ein Ziel nicht, sagt er es (`epHints`).
- **Verteilung (`TEILE`):** bei vier Mahlzeiten morgens 24 %, mittags und abends je 32 %, Snack 12 % der Kalorien, vom Eiweiß je ein Drittel mittags und abends. Frühstück und Snacks füllen auf, was an dem Tag noch fehlt. Auswärts rechnet der Plan ein übliches Essen ein.
- **Woche (`FOLGE`):** „Alles“ hat abends zweimal Fleisch und einmal Fisch, „Wenig Fleisch“ je einmal, dazwischen Gemüse, Eier und Hülsenfrüchte. Rotes Fleisch höchstens einmal, mindestens 400 g Obst und Gemüse am Tag, dieselbe Beilage nicht zweimal hintereinander.
- **Kein Zufall und keine KI:** Gleiche Angaben ergeben dieselbe Woche (`streu`). „Andere Woche planen“ zählt nur `start` weiter.
- **Was nicht geht, kommt gar nicht erst in die Auswahl (`regeln`).** Das gilt für Ernährungsform, Allergien, Unverträglichkeiten und „mag ich nicht“. Vor dem Anzeigen prüft `sauber` jede Zutat noch einmal. Reichen die Rezepte nicht, gibt es keinen Plan statt eines falschen (`fehlt`, `epNone`).
- **Allergie ist nicht Unverträglichkeit:** Bei Milcheiweiß fällt Milch ganz weg, bei Laktose kommt sie laktosefrei auf die Liste. Bei Gluten bleiben Hafer und Sojasoße nur in der glutenfreien Fassung. Bei Fruktose fehlen Apfel und Birne. Bei Histamin fehlen die Auslöser aus dem Merkblatt unten, und mittags gibt es keinen Rest vom Vorabend, weil Fleisch und Fisch nicht aufgewärmt werden sollen.
- **Je nach Marke (`k`):** Kann eine Zutat etwas enthalten, das nicht geht, steht das im Rezept und im Einkauf dabei. Spuren kennt der Plan nicht, das sagt die Seite.
- **Neue Zutat:** zuerst `a`, `k` und `u`, dann `tools/make-rezepte.py`. Danach alle Allergien und Unverträglichkeiten mit jeder Ernährungsform durchrechnen. Erlaubt ist kein einziger Treffer.
- **Rezepte sind gerechnet, nicht gekocht.** Das steht auf der Seite und bleibt dort, bis sie jemand nachgekocht hat.

## Quellen

Abgeglichen am 20.12.2026, ergänzt am 26. und 28.12.2026. Nicht alles ist gleich gut belegt, deshalb steht die Sicherheit dabei. „Festlegung“ heißt: eigene Entscheidung ohne direkte Studie.

| Regel | Beleg | Sicherheit |
|---|---|---|
| Sätze pro Muskel und Woche, Helfer zählen halb | ACSM 2026 (10.1249/mss.0000000000003897), Pelland 2026 (10.1007/s40279-025-02344-w) | gut |
| Höchstens etwa 11 Sätze pro Muskel und Training | 10.1007/s40279-026-02590-6 | mittel |
| Muskelaufbau nah ans Limit, Kraft nicht nötig | Robinson 2024 (10.1007/s40279-024-02069-2) | mittel |
| Pausen ab 60 s bei Muskelaufbau, für Kraft länger | Singer 2024 (10.3389/fspor.2024.1429789) | mittel |
| Mindestens 4 Sätze pro Muskel und Woche (`obThin`) | Iversen 2021 (10.1007/s40279-021-01490-1) | mittel |
| Deload: weniger Sätze, weniger Gewicht, gleiche Tage und Übungen | Befragung von 246 Sportlern (10.1186/s40798-024-00691-y), Trainer-Konsens (10.1186/s40798-023-00633-0) | Praxis, kaum Versuche |
| Deload statt ganz freier Woche | Coleman 2024 (10.7717/peerj.16777), 39 Personen: Eine ganz freie Woche in der Mitte brachte keinen Vorteil, die Beinkraft wuchs ohne Pause sogar mehr. Eine leichtere Woche wurde nicht geprüft | schwach, die leichte Woche ist Praxis |
| Deload kostet keine Muskeln | 10.1038/s41598-026-40612-5, 19 Anfänger, kein Vorteil gefunden | schwach |
| Ruhige Wochen: Kraft bleibt mit deutlich weniger Sätzen lange erhalten, solange das Gewicht bleibt | Spiering 2021 (10.1519/JSC.0000000000003964), Übersicht. Bickel 2011 (10.1249/MSS.0b013e318207c15d), 70 Personen: Ältere brauchen für die Muskeln mehr | mittel |
| Mehr Gewicht, sobald 1 bis 2 Wiederholungen über dem Ziel drin sind, 2 bis 10 % | ACSM 2009 (10.1249/mss.0b013e3181915670). Die neue Fassung ACSM 2026 (10.1249/mss.0000000000003897) rät zu stetigem Steigern, die Zusammenfassung nennt keine Schrittgröße | Empfehlung, die Schritte sind Praxis |
| Steigern bringt mehr Muskeln als gleiches Gewicht | 10.1249/mss.0000000000003968, 55 untrainierte Frauen, 8 Wochen | mittel |
| Mehr Wiederholungen statt mehr Gewicht geht auch | 10.7717/peerj.14142, 43 Trainierte, 8 Wochen | mittel |
| Schritt richtet sich nach der letzten Leistung und dem Tank | 10.1016/j.jesf.2025.07.006 (Vorteil), 10.1186/s40798-021-00404-9 (kein klarer Unterschied) | gemischt |
| Wiederholungen im Tank werden meist unterschätzt, im Schnitt um etwa eine | Halperin 2022 (Sports Medicine 52, 377–390), 12 Studien, 414 Personen | mittel |
| Wiederholungen zu Prozent der Maximalkraft | 10.1007/s40279-023-01937-7, große Unterschiede zwischen Personen | Schätzung |
| 1 bis 2 im Tank bringt bei Trainierten ähnlich viel Muskeln wie bis zum Versagen, ermüdet aber weniger | Refalo 2024 (10.1080/02640414.2024.2321021), 18 Personen, 8 Wochen | mittel |
| Nach 10 Wochen Pause ist der alte Stand schnell wieder da | Halonen 2024, PubMed 39364857, 55 Untrainierte | mittel |
| Kraft wächst besser mit mindestens zwei Einheiten pro Woche und schweren Gewichten, für Muskeln zählt die Häufigkeit kaum | ACSM 2026, Pelland 2026 | gut |
| Leichte und schwere Gewichte bauen nah am Limit ähnlich viel Muskeln auf (Bereiche bis 30 ohne Geräte) | Schoenfeld 2021 (10.3390/sports9020032) | mittel |
| Ein paar Übungen fest lassen statt alles zu wechseln (A/B-Wochen) | Kassiano 2022, PubMed 35438660 | mittel |
| Liegestütze bewegen 64 % des Körpergewichts, Füße erhöht 70 bis 74 %, Hände erhöht 41 bis 55 % | Ebben 2011, Messung | gut, die übrigen Anteile sind geschätzt |
| Gesund und fit: zweimal Kraft, 150 Minuten Ausdauer, ab 65 dazu Gleichgewicht | WHO 2020 (10.1136/bjsports-2020-102955) | gut |
| Ausdauer: der größte Teil locker | Oliveira 2024 (10.1007/s40279-024-02034-z), 17 Studien: kleiner Vorteil nur bei der höchsten Sauerstoffaufnahme und vor allem bei sehr Trainierten, nicht bei der Zeit auf einer Strecke | schwach, übliche Praxis |
| Laufeinstieg mit Gehen und Laufen im Wechsel, 3 Tage, etwa 30 Minuten | gängige Programme. Ob 8 oder 13 Wochen, war bei 532 Anfängern für Verletzungen egal: Buist 2008 (10.1177/0363546507307505) | Praxis |
| Gehen: 3 Minuten zügig, 3 Minuten gemütlich | Nemoto 2007 (10.4065/82.7.803), 246 Personen, im Schnitt 63 Jahre, 5 Monate | mittel |
| Langer Lauf wächst zum Ziel hin: über 21 km und mehr als 32 km pro Woche hingen mit besseren Halbmarathon-Zeiten zusammen, nicht mit mehr Verletzungen | Fokkema 2020 (10.1111/sms.13725), 997 Hobbyläufer | mittel, Beobachtung |
| Laufen: keine Einheit über 10 % weiter als die längste der letzten 30 Tage | 10.1136/bjsports-2024-109380, 5205 Läufer | mittel, Beobachtung |
| Vor dem Wettkampf weniger Umfang, etwa zwei Wochen, 41 bis 60 % weniger | Bosquet 2007 (10.1249/mss.0b013e31806010e0), Wang 2023 (10.1371/journal.pone.0282838) | mittel |
| Tempo auf eine andere Strecke umrechnen (Exponent 1,06) | Riegel 1981 (American Scientist 69, 285–290), gilt etwa von 3,5 bis 230 Minuten | gute Näherung |
| Hyrox: Laufen macht den größten Teil der Zeit aus, Reihenfolge und Gewichte im Rennen | Brandt 2025 (PMC11994925), Regelwerk Singles 2025/26 | gut |
| Zirkel bringen Kraft, Muskeln und Ausdauer | Ramos-Campo 2021 (10.3390/biology10050377), 45 Studien | mittel |
| Dehnen: mehr als etwa 4 Minuten pro Muskel und Training bringt nichts extra | Ingram 2025 (10.1007/s40279-024-02143-9), 189 Studien. Pro Woche reichen etwa 10 Minuten | gut |
| Bewegung in der Schwangerschaft ist ohne Komplikationen sicher und erwünscht, manches wird angepasst | ACOG 804 (10.1097/AOG.0000000000003772) | Leitlinie |
| Muskelkater: Verlauf, Weitertrainieren, Warnzeichen | Cheung 2003 (PubMed 12617692), gesund.bund.de/rhabdomyolyse, cdc.gov/niosh/rhabdo | gut |
| Grundumsatz | Mifflin 1990 (10.1093/ajcn/51.2.241), 498 Erwachsene | gute Schätzung |
| Mehr als etwa 1,6 g Eiweiß je kg bringt im Schnitt nichts extra | Morton 2018 (10.1136/bjsports-2017-097608), 49 Studien | gut |
| Eiweiß ab 65: mindestens 1,0 bis 1,2 g je kg, mit Training mehr, bei schwerer Nierenkrankheit weniger | PROT-AGE 2013 (10.1016/j.jamda.2013.05.021) | Empfehlung |
| Beim Abnehmen schwer weiter trainieren: Im Kaloriendefizit wachsen Muskeln weniger, die Kraft aber genauso | Murphy und Koehler 2022 (10.1111/sms.14075). Mehr Sätze als sonst sind nicht klar besser: Roth 2022 (10.1007/s00421-022-04896-5) | mittel |
| Langsam abnehmen erhält Muskeln besser | Garthe 2011 (PubMed 21558571), 24 Sportler | mittel |
| Zu wenig Energie bei viel Training schadet | IOC REDs 2023 (10.1136/bjsports-2023-106994). Eine feste Grenze nennt die App nicht | gut, ohne Zahl |
| Trinkmenge | DGE, Referenzwerte Wasser | Empfehlung |
| Ballaststoffe mindestens 30 g, Salz höchstens 6 g am Tag | DGE | Empfehlung |
| Mindestens 1.200 und 1.500 kcal ohne ärztliche Begleitung | verbreitete Empfehlung, keine Leitlinie geprüft | Praxis |
| Essensplan, pro Woche: ein- bis zweimal 120 g Fleisch und 60 g Wurst, ein- bis zweimal 120 g Fisch, 125 g Hülsenfrüchte, ein Ei. Am Tag: fünf Portionen Obst und Gemüse, 25 g Nüsse | DGE-Ernährungskreis (dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis). Für das Eiweiß beim Krafttraining liegt der Plan bei Eiern (etwa 9) und Fisch (etwa 300 g roh) darüber, „Alles“ auch beim Fleisch (etwa 530 g roh). „Wenig Fleisch“ bleibt dort darunter (etwa 225 g) | Empfehlung, bewusst nicht ganz eingehalten |
| Eiweiß auf die Mahlzeiten verteilen, etwa 0,4 g je kg | Schoenfeld und Aragon 2018 (PubMed 29497353) | mittel |
| Vegan nur mit Vitamin B12 als Präparat | DGE-Ernährungskreis | Empfehlung |
| 14 Allergene müssen auf der Packung stehen, Laktose zählt zur Milch, „Kann Spuren enthalten“ ist freiwillig | Verbraucherzentrale NRW (Kennzeichnung von Allergenen und Zusatzstoffen) | Gesetz |
| Laktose: Etwa 12 g auf einmal vertragen die meisten, in Hartkäse sind nur Spuren | EFSA, nach aok.de (Laktoseintoleranz) und Pharmazeutische Zeitung | mittel, je Person verschieden |
| Hafer bei Zöliakie nur glutenfrei und langsam einschleichen | Leitlinie der DGVS zur Zöliakie | Leitlinie |
| Fruktose: Sorbit und viel Fruchtzucker meiden, nicht dauerhaft auf Obst verzichten | aok.de und dak.de (Fruktoseintoleranz) | Empfehlung |
| Histamin: welche Lebensmittel wegfallen, Fleisch und Fisch nicht aufwärmen | Merkblatt „Histaminintoleranz“, Klinikum rechts der Isar der TU München, März 2016 | Empfehlung, je Person verschieden, kein sicherer Labortest |
| Fünf und zehn Tage Erholung nach sehr langen Läufen | keine Übersicht gefunden, eine kleine Studie (PubMed 17661071) | Praxis |
| Eine Minute Pause nach Aufwärmsätzen | keine Studie | Praxis |
| Obergrenzen je Laufziel, Stufen beim Laufeinstieg, zwei zurück je drei Wochen Pause, 75 % und halbe Strecke nach zwei und vier Wochen | keine direkte Studie | Festlegung |
| Runden je Level, 30 Sätze pro Woche im Zirkel, Wiederholungen je Ziel, Inhalt der Tage je Ziel, Stationen bei Doubles | keine direkte Studie | Festlegung |
| Wiederholungen je Übung ohne Geräte, 2 Sätze bei fünf Tagen für Anfänger, zweite Kraft-Einheit mit 5 bis 8 | keine direkte Studie | Festlegung |
| Genaue Werte pro Woche, leichterer erster Zyklus, Wochen nach der Pause, Level tiefer nach langer Pause, Deload nach 6 bis 8 Wochen | keine direkte Studie, üblich sind 4 bis 8 | Festlegung |
| 5, 10 und 20 % bei mehr Gewicht, schwacher Tag zählt nicht, beim schwereren Gewicht bleiben, 3 Wochen, 6 Wochen und 3 Monate Pause, Regeln für Ausreißer, Tragen und Schlitten | keine direkte Studie | Festlegung |
| Ein Viertel des Gewichts über BMI 30, Obergrenzen beim Eiweiß, Bewertung der Tage, Schwellen für Hinweise | keine direkte Studie | Festlegung |
| Essensplan: Verteilung auf die Mahlzeiten, Reihenfolge der Gerichte, Mengen je Zutat, erlaubte Abweichung vom Ziel | keine direkte Studie | Festlegung |
