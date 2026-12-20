/* Übungsanleitungen, fest eingebaut. Die App findet sie über den Übungsnamen. */
window.SATZ_GUIDES = [
  {
    name: 'Schrägbankdrücken KH',
    muscles: 'Obere Brust, vordere Schulter, Trizeps',
    setup: 'Bank auf 30 bis 45 Grad stellen. Hanteln auf die Oberschenkel stellen und beim Zurücklehnen mit den Knien in die Startposition bringen. Schulterblätter zusammen und nach unten ziehen, Füße fest auf den Boden.',
    steps: ['Hanteln über der oberen Brust strecken, Handflächen zeigen nach vorn oder leicht zueinander.', 'Kontrolliert absenken, bis die Hanteln neben der Brust sind. Ellbogen etwa 45 bis 60 Grad vom Körper.', 'Kurz unten halten, dann in einem leichten Bogen nach oben und innen drücken.', 'Oben nicht durchschlagen, die Spannung bleibt in der Brust.'],
    cues: ['Schulterblätter bleiben die ganze Zeit fixiert.', 'Unterarme stehen senkrecht unter den Hanteln.', 'Po bleibt auf der Bank.'],
    mistakes: ['Bank zu steil: Dann arbeitet vor allem die Schulter.', 'Ellbogen weit seitlich ausgestellt.', 'Hanteln oben zusammenschlagen und die Spannung verlieren.'],
    breathing: 'Beim Absenken einatmen, beim Drücken ausatmen.'
  },
  {
    name: 'Brustpresse Maschine',
    muscles: 'Brust, vordere Schulter, Trizeps',
    setup: 'Sitz so einstellen, dass die Griffe auf Höhe der mittleren Brust sind. Rücken fest an die Lehne, Schulterblätter zurück und nach unten.',
    steps: ['Griffe fassen, Handgelenke gerade.', 'Nach vorn drücken, bis die Arme fast gestreckt sind.', 'Langsam zurückführen, bis du eine Dehnung in der Brust spürst.', 'Ohne Pause die nächste Wiederholung starten.'],
    cues: ['Schultern bleiben unten, nicht zu den Ohren ziehen.', 'Rückweg kontrolliert, etwa 2 Sekunden.', 'Ellbogen etwas unter Schulterhöhe.'],
    mistakes: ['Sitz zu hoch oder zu tief eingestellt.', 'Schultern rollen nach vorn, wenn es schwer wird.', 'Gewicht hinten auf den Stapel fallen lassen.'],
    breathing: 'Beim Drücken ausatmen, beim Zurückführen einatmen.'
  },
  {
    name: 'Cable Fly tief → hoch',
    muscles: 'Obere Brust, vordere Schulter',
    setup: 'Beide Seilzüge ganz unten einstellen, Einzelgriffe. Mittig zwischen die Türme stellen, ein Schritt nach vorn, Oberkörper leicht nach vorn, Arme leicht gebeugt.',
    steps: ['Griffe neben den Hüften, Handflächen zeigen nach vorn oben.', 'In einem Bogen nach vorn oben führen, bis sich die Hände auf Kinnhöhe vor dem Körper treffen.', 'Oben die Brust bewusst anspannen.', 'Langsam im gleichen Bogen zurück, bis du eine Dehnung spürst.'],
    cues: ['Der Ellbogenwinkel bleibt die ganze Zeit gleich.', 'Die Bewegung kommt aus der Schulter, nicht aus dem Ellbogen.', 'Brust raus, Schultern unten.'],
    mistakes: ['Arme beugen und strecken: Dann wird es eine Drückbewegung.', 'Zu viel Gewicht und Schwung aus dem Oberkörper.', 'Hände über den Kopf hinaus führen.'],
    breathing: 'Beim Hochführen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Seitheben Kabel',
    muscles: 'Seitliche Schulter',
    setup: 'Seilzug ganz unten, Einzelgriff. Seitlich zum Turm stellen und mit der Hand greifen, die weiter vom Turm weg ist. Das Kabel läuft vor dem Körper.',
    steps: ['Arm leicht gebeugt, Griff vor der Hüfte.', 'Arm seitlich anheben, bis er etwa waagerecht ist.', 'Kurz halten, dann langsam absenken, ohne das Gewicht abzulegen.'],
    cues: ['Der Ellbogen führt, die Hand ist nicht höher als der Ellbogen.', 'Oberkörper ruhig, leicht zum Turm geneigt ist in Ordnung.', 'Schulter bleibt unten.'],
    mistakes: ['Mit dem Oberkörper Schwung holen.', 'Schulter hochziehen, dann übernimmt der Nacken.', 'Zu schnell absenken.'],
    breathing: 'Beim Anheben ausatmen, beim Absenken einatmen.',
    extra: 'Dropset: Nach dem letzten Satz sofort das Gewicht um etwa 25 % reduzieren und ohne Pause weitermachen, bis die Technik nicht mehr sauber ist.'
  },
  {
    name: 'Overhead-Trizepsextension Kabel',
    aliases: ['Overhead-Extension'],
    muscles: 'Trizeps, vor allem der lange Kopf',
    setup: 'Seil am Kabelzug auf Hüft- bis Brusthöhe. Mit dem Rücken zum Turm stellen, Seil über den Kopf nehmen, einen Schritt nach vorn, Oberkörper leicht nach vorn gelehnt. Alternativ mit einer Kurzhantel im Sitzen.',
    steps: ['Ellbogen zeigen nach vorn, Hände hinter dem Kopf, der Trizeps ist gedehnt.', 'Unterarme nach vorn oben strecken, bis die Arme gerade sind.', 'Oben die Seilenden leicht auseinanderziehen.', 'Langsam zurück in die Dehnung.'],
    cues: ['Oberarme bleiben ruhig, nur die Unterarme bewegen sich.', 'Ellbogen eher eng, nicht weit ausstellen.', 'Bauch fest, kein Hohlkreuz.'],
    mistakes: ['Ellbogen wandern nach unten, dann helfen Brust und Schultern mit.', 'Nur halbe Bewegung ohne Dehnung.', 'Mit dem Oberkörper wippen.'],
    breathing: 'Beim Strecken ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Trizepsdrücken Seil',
    muscles: 'Trizeps',
    setup: 'Seil am oberen Kabelzug. Aufrecht stehen, leicht nach vorn gelehnt, Ellbogen seitlich am Körper.',
    steps: ['Seil auf Brusthöhe greifen, Ellbogen am Körper.', 'Nach unten drücken, bis die Arme gestreckt sind. Unten die Seilenden nach außen ziehen.', 'Kurz anspannen, dann langsam zurück bis etwa 90 Grad im Ellbogen.'],
    cues: ['Ellbogen bleiben am Körper fixiert.', 'Handgelenke gerade.', 'Schultern unten.'],
    mistakes: ['Ellbogen wandern nach vorn und hinten.', 'Oberkörper drückt mit.', 'Seil kommt beim Zurückgehen bis vors Gesicht.'],
    breathing: 'Beim Drücken ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Klimmzüge',
    muscles: 'Latissimus, oberer Rücken, Bizeps',
    setup: 'Stange etwas mehr als schulterbreit im Obergriff fassen. Frei hängen, Beine ruhig, Bauch angespannt. Zu schwer? Mit Widerstandsband oder an der Klimmzugmaschine mit Unterstützung.',
    steps: ['Zuerst die Schulterblätter nach unten ziehen.', 'Ellbogen Richtung Hüfte ziehen, bis das Kinn über der Stange ist.', 'Kontrolliert ablassen, bis die Arme fast gestreckt sind.'],
    cues: ['Brust Richtung Stange, nicht nur das Kinn.', 'Kein Schwung aus den Beinen.', 'Unten nicht passiv in die Schultern fallen.'],
    mistakes: ['Schwung holen.', 'Nur halbe Wiederholungen.', 'Schultern zu den Ohren hochgezogen.'],
    breathing: 'Beim Hochziehen ausatmen, beim Ablassen einatmen.'
  },
  {
    name: 'Einarmiger Latzug',
    muscles: 'Latissimus',
    setup: 'Einzelgriff am oberen Kabelzug. Am Latzug sitzen oder seitlich knien, Oberkörper leicht zur Arbeitsseite geneigt.',
    steps: ['Arm oben gestreckt, der Lat ist gedehnt.', 'Ellbogen nach unten zur Hüfte ziehen, die Hand kommt neben die Schulter.', 'Kurz halten, dann langsam nach oben in die Dehnung.'],
    cues: ['Der Ellbogen führt die Bewegung.', 'Oberkörper bleibt ruhig.', 'Schulter unten halten.'],
    mistakes: ['Mit dem Oberkörper drehen und reißen.', 'Hand zieht zu weit vor dem Körper, dann arbeitet vor allem der Bizeps.', 'Oben keine volle Dehnung.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Enges Kabelrudern',
    muscles: 'Mittlerer Rücken, Latissimus, hintere Schulter, Bizeps',
    setup: 'V-Griff am unteren Kabelzug. Füße auf die Stützen, Knie leicht gebeugt, Oberkörper aufrecht.',
    steps: ['Griff mit gestreckten Armen, Schultern leicht nach vorn gedehnt.', 'Griff zum Bauchnabel ziehen, Ellbogen eng am Körper, Schulterblätter zusammen.', 'Kurz halten, dann langsam nach vorn zurück.'],
    cues: ['Oberkörper bleibt fast senkrecht.', 'Brust raus.', 'Ellbogen eng am Körper.'],
    mistakes: ['Mit dem Oberkörper weit nach hinten lehnen.', 'Rundrücken.', 'Schultern zu den Ohren ziehen.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Straight-Arm-Pulldown',
    muscles: 'Latissimus',
    setup: 'Gerade Stange oder Seil am oberen Kabelzug. Einen Schritt zurück, Hüfte leicht gebeugt, Arme fast gestreckt vor dem Körper.',
    steps: ['Griff auf Augenhöhe, Arme leicht gebeugt.', 'Mit gestreckten Armen in einem Bogen bis zu den Oberschenkeln ziehen.', 'Unten den Lat anspannen, dann langsam zurück bis auf Kopfhöhe.'],
    cues: ['Der Ellbogenwinkel bleibt fix.', 'Schultern unten, Brust raus.', 'Die Bewegung kommt aus der Schulter.'],
    mistakes: ['Arme beugen: Dann wird es Trizepsdrücken.', 'Mit dem Oberkörper wippen.', 'Zu schwer und dabei rund werden.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Reverse Fly Maschine',
    muscles: 'Hintere Schulter, oberer Rücken',
    setup: 'Butterfly-Maschine umgekehrt nutzen: Mit der Brust zum Polster sitzen, Griffe auf Schulterhöhe. Sitz entsprechend einstellen.',
    steps: ['Griffe mit leicht gebeugten Armen fassen.', 'Arme seitlich nach hinten führen, bis sie etwa in Linie mit dem Körper sind.', 'Langsam nach vorn zurück.'],
    cues: ['Die Bewegung kommt aus der hinteren Schulter.', 'Brust bleibt am Polster.', 'Lieber leichter und sauber.'],
    mistakes: ['Schultern hochziehen.', 'Mit Schwung arbeiten.', 'Arme stark beugen und mit Rudern nachhelfen.'],
    breathing: 'Beim Öffnen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Schrägbank-Curls KH',
    muscles: 'Bizeps, vor allem der lange Kopf',
    setup: 'Bank auf 45 bis 60 Grad. Zurücklehnen, die Arme hängen senkrecht nach unten, Handflächen zeigen nach vorn.',
    steps: ['Hanteln hängen gestreckt, der Bizeps ist gedehnt.', 'Hanteln hochcurlen, die Oberarme bleiben senkrecht.', 'Oben kurz anspannen, dann langsam ganz absenken.'],
    cues: ['Ellbogen bleiben hinten, nicht nach vorn ziehen.', 'Unten ganz strecken.', 'Kopf und Rücken bleiben an der Bank.'],
    mistakes: ['Ellbogen nach vorn schwingen.', 'Zu schwer und nur halbe Bewegung.', 'Vom Polster abheben.'],
    breathing: 'Beim Hochcurlen ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Hammercurls',
    muscles: 'Oberarmmuskel (Brachialis), Unterarm, Bizeps',
    setup: 'Stehen oder sitzen, Kurzhanteln im neutralen Griff (Daumen zeigen nach vorn), Arme seitlich am Körper.',
    steps: ['Hantel im neutralen Griff hochcurlen.', 'Oben kurz halten.', 'Langsam absenken, bis der Arm fast gestreckt ist.'],
    cues: ['Ellbogen bleiben am Körper.', 'Handgelenk gerade.', 'Kein Schwung aus der Hüfte.'],
    mistakes: ['Oberkörper schwingt mit.', 'Ellbogen wandern nach vorn.', 'Zu schnell ablassen.'],
    breathing: 'Beim Hochcurlen ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Kniebeuge',
    muscles: 'Oberschenkel vorn, Gesäß, Adduktoren, Rumpf',
    setup: 'Langhantel im Rack auf Schulterhöhe. Stange auf den oberen Rücken legen, Hände etwas mehr als schulterbreit, Schulterblätter zusammen. Ausheben, zwei Schritte zurück, Füße etwa schulterbreit, Zehen leicht nach außen. Sicherheitsablagen auf passende Höhe stellen.',
    steps: ['Tief einatmen und den Bauch fest anspannen.', 'Hüfte und Knie gleichzeitig beugen, Knie in Richtung der Zehen schieben.', 'So tief gehen, wie du den Rücken gerade halten kannst, idealerweise Hüfte mindestens auf Kniehöhe.', 'Aus der Fußmitte kraftvoll nach oben drücken.'],
    cues: ['Der ganze Fuß bleibt am Boden.', 'Knie folgen den Zehen und fallen nicht nach innen.', 'Brust bleibt oben, Blick nach vorn.'],
    mistakes: ['Knie fallen nach innen.', 'Fersen heben ab.', 'Unten rund werden oder viel zu flach bleiben.'],
    breathing: 'Vor jeder Wiederholung tief einatmen und halten, oben ausatmen.'
  },
  {
    name: 'Beinpresse',
    muscles: 'Oberschenkel vorn, Gesäß',
    setup: 'Rücken und Po fest ans Polster. Füße schulterbreit mittig auf die Plattform.',
    steps: ['Sicherung lösen, die Beine sind fast gestreckt.', 'Plattform kontrolliert absenken, bis die Knie etwa 90 Grad oder tiefer gebeugt sind, solange der Po am Polster bleibt.', 'Über die ganze Fußsohle nach oben drücken, Knie nicht ganz durchstrecken.'],
    cues: ['Po und unterer Rücken bleiben am Polster.', 'Knie zeigen in Richtung der Zehen.', 'Gleichmäßiges Tempo.'],
    mistakes: ['Knie oben durchdrücken.', 'So tief gehen, dass das Becken abkippt.', 'Knie fallen nach innen.'],
    breathing: 'Beim Absenken einatmen, beim Drücken ausatmen.'
  },
  {
    name: 'Beinstrecker',
    muscles: 'Oberschenkel vorn (Quadrizeps)',
    setup: 'Rückenlehne so einstellen, dass das Knie auf Höhe der Drehachse liegt. Polster knapp über dem Sprunggelenk.',
    steps: ['Griffe fassen, Rücken an die Lehne.', 'Beine strecken, bis sie gerade sind.', 'Oben 1 Sekunde anspannen, dann langsam absenken.'],
    cues: ['Po bleibt auf dem Sitz.', 'Kontrollierte Bewegung ohne Schwung.', 'Zehen zeigen nach oben.'],
    mistakes: ['Mit Schwung hochkicken.', 'Gewicht unten fallen lassen.', 'Drehachse falsch eingestellt.'],
    breathing: 'Beim Strecken ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Beinbeuger sitzend',
    muscles: 'Beinbeuger (Oberschenkelrückseite)',
    setup: 'Knie an der Drehachse, das Polster über den Oberschenkeln fest einstellen. Unterschenkelpolster knapp über den Fersen.',
    steps: ['Aus gestreckten Beinen die Fersen nach unten hinten ziehen.', 'So weit beugen wie möglich, kurz halten.', 'Langsam wieder strecken.'],
    cues: ['Oberkörper leicht nach vorn lehnen verstärkt die Dehnung.', 'Oberschenkel bleiben fest unter dem Polster.', 'Volle Streckung am Ende.'],
    mistakes: ['Nur halbe Bewegung.', 'Mit dem Oberkörper reißen.', 'Zu schnell zurück.'],
    breathing: 'Beim Beugen ausatmen, beim Strecken einatmen.'
  },
  {
    name: 'Wadenheben an der Beinpresse',
    muscles: 'Waden (Zwillingswadenmuskel)',
    setup: 'In der Beinpresse sitzen, nur die Fußballen unten an der Plattform, Fersen frei. Beine fast gestreckt, Knie nicht durchgedrückt. Sicherung griffbereit lassen.',
    steps: ['Fersen tief sinken lassen und die Wade dehnen.', 'Über die Fußballen die Plattform wegdrücken, so weit wie möglich.', 'Oben 1 Sekunde halten, dann langsam zurück in die Dehnung.'],
    cues: ['Unten 1 bis 2 Sekunden in der Dehnung bleiben.', 'Knie bleiben im gleichen Winkel.', 'Kraft über den großen Zeh.'],
    mistakes: ['Wippen ohne volle Bewegung.', 'Mit den Knien mitdrücken.', 'Füße rutschen ab, deshalb nie ohne Sicherung schwer arbeiten.'],
    breathing: 'Beim Hochdrücken ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Kabelcurls',
    muscles: 'Bizeps',
    setup: 'Gerade Stange oder SZ-Griff am unteren Kabelzug. Aufrecht stehen, Ellbogen seitlich am Körper.',
    steps: ['Griff im Untergriff, Arme gestreckt.', 'Hochcurlen bis kurz vor die Schultern, Ellbogen bleiben am Körper.', 'Langsam ablassen bis zur vollen Streckung.'],
    cues: ['Das Kabel hält die Spannung, also auch unten nicht locker lassen.', 'Handgelenke gerade.', 'Oberkörper ruhig.'],
    mistakes: ['Mit dem Rücken Schwung holen.', 'Ellbogen wandern nach vorn.', 'Oben ausruhen und Spannung verlieren.'],
    breathing: 'Beim Hochcurlen ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Schulterdrücken KH',
    muscles: 'Vordere und seitliche Schulter, Trizeps',
    setup: 'Bank fast senkrecht stellen (80 bis 90 Grad). Hanteln auf Schulterhöhe, Handflächen nach vorn, Ellbogen leicht vor dem Körper.',
    steps: ['Bauch fest, Rücken an der Lehne.', 'Hanteln über den Kopf drücken, bis die Arme fast gestreckt sind.', 'Kontrolliert zurück auf Kinn- bis Schulterhöhe.'],
    cues: ['Unterarme stehen senkrecht.', 'Kein starkes Hohlkreuz.', 'Hanteln oben nah zusammen, aber nicht zusammenschlagen.'],
    mistakes: ['Zu tief absenken, sodass die Schulter nach vorn kippt.', 'Hohlkreuz oder Brücke machen.', 'Mit den Beinen Schwung holen.'],
    breathing: 'Beim Drücken ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Flachbank KH',
    muscles: 'Brust, vordere Schulter, Trizeps',
    setup: 'Flachbank. Hanteln auf die Oberschenkel stellen und beim Hinlegen mit den Knien in die Startposition bringen. Schulterblätter zusammen und nach unten, Füße fest auf den Boden.',
    steps: ['Hanteln über der Brust strecken.', 'Kontrolliert absenken, bis die Hanteln seitlich auf Brusthöhe sind. Ellbogen etwa 45 bis 60 Grad vom Körper.', 'In einem leichten Bogen nach oben und innen drücken.'],
    cues: ['Schulterblätter fixiert lassen.', 'Unten eine Dehnung in der Brust spüren.', 'Unterarme senkrecht.'],
    mistakes: ['Ellbogen ganz seitlich ausstellen.', 'Hanteln unten zu weit absenken, bis die Schulter nach vorn rollt.', 'Po hebt von der Bank ab.'],
    breathing: 'Beim Absenken einatmen, beim Drücken ausatmen.'
  },
  {
    name: 'Seitheben KH',
    muscles: 'Seitliche Schulter',
    setup: 'Aufrecht stehen, leicht nach vorn geneigt, Kurzhanteln seitlich oder leicht vor dem Körper, Arme leicht gebeugt.',
    steps: ['Hanteln seitlich anheben, bis die Arme etwa waagerecht sind.', 'Oben kurz halten.', 'Langsam absenken, unten nicht ablegen.'],
    cues: ['Ellbogen führt, die kleinen Finger sind nicht höher als die Daumen.', 'Schultern bleiben unten.', 'Kontrolliertes Tempo, kein Schwung.'],
    mistakes: ['Mit Hüfte und Oberkörper Schwung holen.', 'Schultern zu den Ohren ziehen.', 'Arme weit über Schulterhöhe heben.'],
    breathing: 'Beim Anheben ausatmen, beim Absenken einatmen.',
    extra: 'Myo-Reps: Nach dem letzten regulären Satz 3 bis 5 tiefe Atemzüge Pause, dann 3 bis 5 Wiederholungen. Das 3- bis 4-mal wiederholen, bis du keine 3 mehr schaffst.'
  },
  {
    name: 'Pec Deck',
    muscles: 'Brust',
    setup: 'Sitz so einstellen, dass die Griffe auf Brust- bis Schulterhöhe sind. Rücken an die Lehne, Schulterblätter zurück.',
    steps: ['Griffe mit leicht gebeugten Armen fassen, die Brust ist gedehnt.', 'Arme in einem Bogen vor der Brust zusammenführen.', 'Kurz anspannen, dann langsam zurück, bis die Brust gedehnt ist.'],
    cues: ['Schultern bleiben hinten und unten.', 'Ellbogenwinkel bleibt gleich.', 'Langsamer Rückweg.'],
    mistakes: ['Schultern rollen nach vorn.', 'Zu weit nach hinten öffnen.', 'Mit Schwung zuklappen.'],
    breathing: 'Beim Zusammenführen ausatmen, beim Öffnen einatmen.'
  },
  {
    name: 'Schrägbank-Kabelfly',
    muscles: 'Obere Brust',
    setup: 'Schrägbank auf 30 bis 45 Grad mittig zwischen zwei Kabeltürme stellen, Kabel ganz unten, Einzelgriffe.',
    steps: ['Mit leicht gebeugten Armen starten, die Hände sind seitlich auf Brusthöhe.', 'Arme in einem Bogen über der oberen Brust zusammenführen.', 'Langsam zurück, bis die Brust gedehnt ist.'],
    cues: ['Ellbogenwinkel bleibt gleich.', 'Schulterblätter bleiben an der Bank fixiert.', 'Kontrollierter Rückweg.'],
    mistakes: ['Aus dem Fly wird ein Drücken.', 'Schultern lösen sich von der Bank.', 'Hände treffen sich zu weit oben über dem Gesicht.'],
    breathing: 'Beim Zusammenführen ausatmen, beim Öffnen einatmen.'
  },
  {
    name: 'French Press (SZ oder Kabel)',
    muscles: 'Trizeps, vor allem der lange Kopf',
    setup: 'Auf der Flachbank liegen, SZ-Stange mit engem Griff über der Brust strecken. Mit Kabel: Bank vor den unteren Kabelzug stellen und Stange oder Seil nutzen.',
    steps: ['Oberarme leicht nach hinten geneigt fixieren.', 'Nur aus dem Ellbogen die Stange hinter die Stirn absenken.', 'Unterarme wieder strecken, bis kurz vor durchgestreckt.'],
    cues: ['Die Oberarme bewegen sich kaum.', 'Ellbogen zeigen nach oben, nicht nach außen.', 'Langsam absenken, die Stange ist nah am Kopf.'],
    mistakes: ['Ellbogen gehen weit auseinander.', 'Oberarme bewegen sich mit, dann wird es ein Drücken.', 'Zu schwer und unkontrolliert in Kopfnähe.'],
    breathing: 'Beim Absenken einatmen, beim Strecken ausatmen.'
  },
  {
    name: 'Trizepsmaschine',
    muscles: 'Trizeps',
    setup: 'Sitz so einstellen, dass die Ellbogen auf dem Polster liegen und auf Höhe der Drehachse sind.',
    steps: ['Griffe fassen, Ellbogen auf dem Polster.', 'Arme strecken, bis sie gerade sind.', 'Langsam zurück bis etwa 90 Grad oder etwas tiefer.'],
    cues: ['Ellbogen bleiben auf dem Polster.', 'Schultern unten.', 'Oben kurz anspannen.'],
    mistakes: ['Ellbogen heben ab.', 'Mit dem Oberkörper nach vorn drücken.', 'Gewicht zurückfallen lassen.'],
    breathing: 'Beim Strecken ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Rudern mit Brustauflage',
    muscles: 'Oberer und mittlerer Rücken, Latissimus, hintere Schulter',
    setup: 'Brust fest ans Polster, an der Maschine oder auf einer Schrägbank mit Kurzhanteln. Füße fest, Arme hängen gestreckt.',
    steps: ['Schulterblätter leicht nach vorn, Arme gestreckt.', 'Ellbogen nach hinten ziehen und die Schulterblätter zusammenführen.', 'Kurz halten, dann langsam zurück bis zur vollen Streckung.'],
    cues: ['Brust bleibt am Polster.', 'Ellbogen etwa 45 Grad vom Körper für den oberen Rücken, enger für den Lat.', 'Kein Schwung.'],
    mistakes: ['Brust hebt vom Polster ab.', 'Schultern zu den Ohren ziehen.', 'Nur halbe Bewegung.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Latzug Neutralgriff',
    muscles: 'Latissimus, Bizeps, oberer Rücken',
    setup: 'Neutralgriff (Handflächen zeigen zueinander) am Latzug. Oberschenkel fest unter das Polster, Oberkörper leicht zurückgelehnt.',
    steps: ['Arme gestreckt, die Schultern sind oben gedehnt.', 'Griff zur oberen Brust ziehen, Ellbogen nach unten.', 'Langsam nach oben zurück.'],
    cues: ['Brust raus, Schulterblätter nach unten.', 'Ellbogen zeigen nach unten, nicht nach hinten.', 'Oberkörper bleibt im gleichen Winkel.'],
    mistakes: ['Weit zurücklehnen und reißen.', 'Schultern bleiben oben.', 'Oben keine volle Streckung.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Einarmiges Kabelrudern',
    muscles: 'Latissimus, mittlerer Rücken',
    setup: 'Einzelgriff am Kabelzug auf Brust- oder Hüfthöhe, im Sitzen oder in Schrittstellung.',
    steps: ['Arm gestreckt, eine leichte Drehung zum Kabel ist erlaubt.', 'Ellbogen nah am Körper nach hinten zur Hüfte ziehen.', 'Langsam zurück, die Schulter darf nach vorn in die Dehnung.'],
    cues: ['Ellbogen führt.', 'Oberkörper dreht nur wenig mit.', 'Hinten kurz halten.'],
    mistakes: ['Mit dem ganzen Körper ziehen.', 'Schulter hochziehen.', 'Keine volle Dehnung vorn.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Face Pulls',
    muscles: 'Hintere Schulter, Rotatorenmanschette, oberer Rücken',
    setup: 'Seil am Kabelzug auf Gesichtshöhe oder etwas höher. Seilenden im Obergriff fassen, einen Schritt zurück.',
    steps: ['Arme gestreckt, leicht zurückgelehnt.', 'Seil zum Gesicht ziehen, Hände auseinander, Ellbogen hoch und nach außen.', 'Am Ende die Hände nach hinten drehen, kurz halten, langsam zurück.'],
    cues: ['Ellbogen auf Schulterhöhe oder höher.', 'Leichtes Gewicht, saubere Bewegung.', 'Schultern unten.'],
    mistakes: ['Zu schwer und mit dem Körper ziehen.', 'Ellbogen sinken ab, dann wird es Rudern.', 'Am Ende nicht nach hinten drehen.'],
    breathing: 'Beim Ziehen ausatmen, beim Zurückgehen einatmen.'
  },
  {
    name: 'Bayesian Curls',
    muscles: 'Bizeps, in gedehnter Position',
    setup: 'Einzelgriff am unteren Kabelzug. Mit dem Rücken zum Turm stellen, ein Schritt nach vorn, der Arm ist hinter dem Körper.',
    steps: ['Arm hängt leicht hinter dem Körper, der Bizeps ist gedehnt.', 'Hochcurlen, der Oberarm bleibt hinter der Körperlinie.', 'Langsam zurück in die Dehnung.'],
    cues: ['Oberarm bleibt fix.', 'Unten volle Dehnung.', 'Aufrecht bleiben.'],
    mistakes: ['Ellbogen nach vorn ziehen.', 'Schulter rollt nach vorn.', 'Zu viel Gewicht.'],
    breathing: 'Beim Hochcurlen ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Scottcurl-Maschine',
    muscles: 'Bizeps',
    setup: 'Sitz so einstellen, dass die Achseln am oberen Rand des Polsters liegen und die Ellbogen auf Höhe der Drehachse sind.',
    steps: ['Griffe im Untergriff, Arme fast gestreckt.', 'Hochcurlen, bis die Unterarme fast senkrecht sind.', 'Langsam ganz zurück.'],
    cues: ['Oberarme bleiben aufs Polster gedrückt.', 'Unten fast ganz strecken, aber kontrolliert.', 'Po bleibt auf dem Sitz.'],
    mistakes: ['Unten fallen lassen, das belastet den Ellbogen.', 'Nur halbe Bewegung.', 'Schultern hochziehen.'],
    breathing: 'Beim Hochcurlen ausatmen, beim Absenken einatmen.'
  },
  {
    name: 'Rumänisches Kreuzheben',
    muscles: 'Beinbeuger, Gesäß, unterer Rücken',
    setup: 'Langhantel oder Kurzhanteln hüftbreit im Obergriff, aufrecht stehen, Knie leicht gebeugt.',
    steps: ['Hüfte nach hinten schieben, die Stange gleitet nah an den Oberschenkeln nach unten.', 'Absenken, bis du eine starke Dehnung in den Beinbeugern spürst, meist knapp unter dem Knie.', 'Hüfte nach vorn bringen und aufrichten, oben den Po anspannen.'],
    cues: ['Der Rücken bleibt gerade.', 'Knie bleiben im gleichen leichten Winkel.', 'Stange bleibt nah am Körper.'],
    mistakes: ['Rundrücken.', 'In die Knie gehen statt die Hüfte zu beugen.', 'Stange weit vor dem Körper.'],
    breathing: 'Oben einatmen und den Bauch fest machen, beim Aufrichten ausatmen.'
  },
  {
    name: 'Bulgarian Split Squats',
    muscles: 'Oberschenkel vorn, Gesäß',
    setup: 'Rücken zur Bank, einen Fuß mit dem Spann hinten auf die Bank legen. Der vordere Fuß steht so weit vorn, dass das Knie unten etwa über dem Fuß ist. Kurzhanteln seitlich halten.',
    steps: ['Aufrecht stehen, das Gewicht liegt auf dem vorderen Bein.', 'Senkrecht nach unten gehen, bis das hintere Knie fast den Boden berührt.', 'Über die ganze Fußsohle vorn nach oben drücken.'],
    cues: ['Vorderes Knie folgt den Zehen.', 'Oberkörper leicht nach vorn heißt mehr Gesäß, aufrecht heißt mehr Oberschenkel.', 'Das hintere Bein bleibt locker.'],
    mistakes: ['Vorderer Fuß zu nah an der Bank.', 'Knie fällt nach innen.', 'Mit dem hinteren Bein drücken.'],
    breathing: 'Beim Absenken einatmen, beim Hochdrücken ausatmen.'
  },
  {
    name: 'Beinbeuger liegend',
    muscles: 'Beinbeuger (Oberschenkelrückseite)',
    setup: 'Bauchlage, die Knie liegen knapp über der Polsterkante auf Höhe der Drehachse, das Polster über den Fersen.',
    steps: ['Hüfte bleibt fest auf dem Polster.', 'Fersen in Richtung Po ziehen.', 'Kurz halten, dann langsam strecken.'],
    cues: ['Griffe festhalten, Oberkörper ruhig.', 'Volle Streckung am Ende.', 'Gleichmäßiges Tempo.'],
    mistakes: ['Hüfte hebt ab und es entsteht ein Hohlkreuz.', 'Mit Schwung hochziehen.', 'Gewicht beim Strecken fallen lassen.'],
    breathing: 'Beim Beugen ausatmen, beim Strecken einatmen.'
  },
  {
    name: 'Adduktoren',
    muscles: 'Innere Oberschenkel (Adduktoren)',
    setup: 'An der Adduktorenmaschine sitzen, die Polster liegen an der Innenseite der Knie. Die Startweite so wählen, dass eine angenehme Dehnung entsteht.',
    steps: ['Rücken an die Lehne.', 'Beine kontrolliert zusammenführen.', 'Kurz halten, dann langsam öffnen bis zur Dehnung.'],
    cues: ['Langsamer Rückweg.', 'Oberkörper aufrecht.', 'Startweite nur so groß, wie es angenehm ist.'],
    mistakes: ['Startweite zu groß.', 'Mit Schwung zuklappen.', 'Gewicht beim Öffnen fallen lassen.'],
    breathing: 'Beim Zusammenführen ausatmen, beim Öffnen einatmen.'
  },
  {
    name: 'Wadenheben sitzend',
    muscles: 'Waden, vor allem der Schollenmuskel',
    setup: 'Knie unter das Polster, Fußballen auf die Stufe, Fersen frei.',
    steps: ['Sicherung lösen und die Fersen tief absenken.', 'Auf die Zehenspitzen hochdrücken, so weit wie möglich.', 'Oben halten, dann langsam in die Dehnung.'],
    cues: ['Unten 1 bis 2 Sekunden in der Dehnung bleiben.', 'Volle Bewegung statt Wippen.', 'Kraft über den großen Zeh.'],
    mistakes: ['Nur im oberen Bereich wippen.', 'Zu schnell.', 'Mit den Händen am Polster mitdrücken.'],
    breathing: 'Beim Hochdrücken ausatmen, beim Absenken einatmen.'
  }
];

/* Weitere Anleitungen in Kurzform: Name, Muskeln, Aufbau, Schritte, Achte auf, Fehler, Atmung, andere Namen */
(function (add) {
  /* ---------- Brust ---------- */
  add('Bankdrücken (Langhantel)', 'Brust, vordere Schulter, Trizeps',
    'Flach auf die Bank legen, Augen unter der Stange. Füße fest auf den Boden, Schulterblätter zusammen und nach unten ziehen. Griff etwas breiter als die Schultern, Daumen um die Stange. Bei schweren Sätzen Sicherungen einstellen oder jemanden zum Helfen holen.',
    ['Stange aus der Halterung heben und über die Schultern bringen.', 'Kontrolliert zur unteren Brust absenken, Ellbogen etwa 45 bis 70 Grad vom Körper.', 'Die Brust leicht berühren, nicht abprallen lassen.', 'Nach oben und leicht nach hinten drücken, bis die Arme gestreckt sind.'],
    ['Handgelenke gerade über den Unterarmen.', 'Schulterblätter bleiben hinten, Po bleibt auf der Bank.', 'Beine aktiv in den Boden drücken.'],
    ['Stange auf der Brust abprallen lassen.', 'Ellbogen ganz nach außen: Das belastet die Schulter unnötig.', 'Ohne Daumen um die Stange greifen: Sie kann abrutschen.'],
    'Vor dem Absenken einatmen, beim Drücken ausatmen.');
  add('Schrägbankdrücken (Langhantel)', 'Obere Brust, vordere Schulter, Trizeps',
    'Bank auf 30 bis 45 Grad stellen. Schulterblätter zusammen und nach unten, Füße fest auf den Boden. Griff etwas breiter als die Schultern. Sicherungen einstellen.',
    ['Stange herausheben und über die obere Brust bringen.', 'Langsam zur oberen Brust absenken, knapp unter das Schlüsselbein.', 'Kurz berühren, dann senkrecht nach oben drücken.'],
    ['Unterarme stehen unten senkrecht.', 'Schulterblätter bleiben fest an der Bank.', 'Weniger Gewicht als beim flachen Bankdrücken nehmen.'],
    ['Bank zu steil: Dann arbeitet vor allem die Schulter.', 'Po hebt ab, um mehr Gewicht zu schaffen.', 'Stange zu tief Richtung Bauch ablassen.'],
    'Beim Absenken einatmen, beim Drücken ausatmen.');
  add('Schrägbank-Brustpresse Maschine', 'Obere Brust, vordere Schulter, Trizeps',
    'Sitz so einstellen, dass die Griffe auf Höhe der oberen Brust sind. Rücken an die Lehne, Schulterblätter nach hinten und unten.',
    ['Griffe fassen, Handgelenke gerade.', 'Schräg nach oben drücken, bis die Arme fast gestreckt sind.', 'Langsam zurück, bis du eine Dehnung in der oberen Brust spürst.'],
    ['Brust bleibt raus, Schultern bleiben unten.', 'Rückweg etwa 2 Sekunden.', 'Kopf bleibt an der Lehne.'],
    ['Sitz zu tief: Dann übernimmt die Schulter.', 'Schultern rollen beim Drücken nach vorn.', 'Gewicht unten aufschlagen lassen.'],
    'Beim Drücken ausatmen, beim Zurückführen einatmen.');
  add('Liegestütze', 'Brust, vordere Schulter, Trizeps, Bauch',
    'Hände etwas breiter als die Schultern auf den Boden, Arme gestreckt. Körper bildet von Kopf bis Ferse eine gerade Linie. Zu schwer? Hände auf eine Bank oder Knie auf den Boden.',
    ['Bauch und Po anspannen.', 'Absenken, bis die Brust knapp über dem Boden ist. Ellbogen zeigen schräg nach hinten.', 'Kräftig wegdrücken, bis die Arme gestreckt sind.'],
    ['Körper bleibt steif wie ein Brett.', 'Blick zum Boden, Nacken lang.', 'Zu leicht? Füße erhöhen oder langsamer absenken.'],
    ['Hüfte hängt durch.', 'Nur halbe Wiederholungen.', 'Ellbogen ganz nach außen gestellt.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Dips', 'Untere Brust, Trizeps, vordere Schulter',
    'Am Barren hochdrücken, Arme gestreckt, Schultern weg von den Ohren. Für mehr Brust den Oberkörper leicht nach vorn neigen, für mehr Trizeps aufrecht bleiben.',
    ['Langsam absenken, bis die Oberarme etwa parallel zum Boden sind.', 'Kurz halten, ohne zu federn.', 'Hochdrücken, bis die Arme gestreckt sind.'],
    ['Schultern bleiben unten.', 'Nur so tief gehen, wie es in der Schulter angenehm ist.', 'Zu schwer? Maschine mit Unterstützung nutzen.'],
    ['Zu tief absinken und in der Schulter hängen.', 'Mit den Beinen Schwung holen.', 'Schultern zu den Ohren ziehen.'],
    'Beim Absenken einatmen, beim Drücken ausatmen.');
  add('Cable Fly', 'Brust, vordere Schulter',
    'Beide Seilzüge etwa auf Schulterhöhe einstellen, Einzelgriffe. Mittig stehen, ein Schritt nach vorn, Oberkörper leicht nach vorn, Arme leicht gebeugt.',
    ['Arme seitlich geöffnet, Handflächen zeigen nach vorn.', 'In einem Bogen vor der Brust zusammenführen.', 'Brust kurz fest anspannen.', 'Langsam öffnen, bis du eine Dehnung spürst.'],
    ['Der Ellbogenwinkel bleibt gleich.', 'Stell dir vor, du umarmst einen Baum.', 'Brust raus, Schultern unten.'],
    ['Arme beugen und strecken: Dann wird es ein Drücken.', 'Schwung aus dem Oberkörper.', 'Arme zu weit nach hinten ziehen lassen.'],
    'Beim Zusammenführen ausatmen, beim Öffnen einatmen.');

  /* ---------- Schulter ---------- */
  add('Schulterdrücken Maschine', 'Vordere und seitliche Schulter, Trizeps',
    'Sitz so einstellen, dass die Griffe etwa auf Schulterhöhe sind. Rücken fest an die Lehne, Füße auf den Boden.',
    ['Griffe fassen, Handgelenke gerade.', 'Nach oben drücken, bis die Arme fast gestreckt sind.', 'Langsam zurück, bis die Hände wieder auf Schulterhöhe sind.'],
    ['Unterer Rücken bleibt an der Lehne.', 'Schultern nicht zu den Ohren ziehen.', 'Rückweg etwa 2 Sekunden.'],
    ['Starkes Hohlkreuz: Das Gewicht ist zu schwer.', 'Nur die obere Hälfte der Bewegung machen.', 'Gewicht unten aufschlagen lassen.'],
    'Beim Drücken ausatmen, beim Absenken einatmen.');
  add('Pike Push-ups', 'Vordere und seitliche Schulter, Trizeps',
    'In den Liegestütz gehen, dann die Füße zu den Händen laufen, bis der Po hoch oben ist. Dein Körper bildet ein umgedrehtes V.',
    ['Kopf schräg nach vorn Richtung Boden absenken, vor die Hände.', 'Kurz vor dem Boden stoppen.', 'Wieder nach hinten oben wegdrücken, bis die Arme gestreckt sind.'],
    ['Po bleibt hoch.', 'Ellbogen zeigen schräg nach hinten.', 'Leichter: Hände auf eine Bank. Schwerer: Füße erhöhen.'],
    ['Hüfte sinkt ab: Dann wird es ein normaler Liegestütz.', 'Ellbogen weit nach außen.', 'Mit dem Kopf auf den Boden aufkommen.'],
    'Beim Absenken einatmen, beim Drücken ausatmen.');
  add('Military Press (Langhantel)', 'Vordere und seitliche Schulter, Trizeps, Rumpf',
    'Stange auf Höhe der oberen Brust in die Halterung legen. Griff knapp breiter als die Schultern, hüftbreit stehen, Bauch und Po fest anspannen.',
    ['Stange auf der oberen Brust ablegen, Ellbogen leicht vor der Stange.', 'Senkrecht nach oben drücken, den Kopf kurz leicht zurücknehmen.', 'Ist die Stange über der Stirn, den Kopf wieder unter die Stange bringen.', 'Kontrolliert zur oberen Brust absenken.'],
    ['Die Stange läuft nah am Gesicht vorbei.', 'Rippen unten lassen, kein Hohlkreuz.', 'Oben steht die Stange über der Fußmitte.'],
    ['Weit nach hinten lehnen.', 'Mit den Beinen Schwung holen.', 'Stange vor dem Körper nach vorn drücken.'],
    'Vor dem Drücken einatmen und Bauch anspannen, oben ausatmen.');
  add('Arnold Press', 'Vordere und seitliche Schulter, Trizeps',
    'Auf eine Bank mit fast aufrechter Lehne setzen. Hanteln vor den Schultern halten, Handflächen zeigen zu dir.',
    ['Hanteln nach oben drücken und dabei die Handflächen nach vorn drehen.', 'Oben sind die Arme fast gestreckt.', 'Auf dem gleichen Weg zurück und die Handflächen wieder zu dir drehen.'],
    ['Drehung und Drücken fließen ineinander.', 'Rücken bleibt an der Lehne.', 'Etwas leichter als beim normalen Schulterdrücken.'],
    ['Zu schnell drehen und die Kontrolle verlieren.', 'Hohlkreuz machen.', 'Hanteln oben zusammenschlagen.'],
    'Beim Drücken ausatmen, beim Absenken einatmen.');
  add('Landmine Press', 'Vordere Schulter, obere Brust, Trizeps, Rumpf',
    'Ein Ende der Langhantel in die Halterung am Boden oder in eine Ecke stecken. Das andere Ende vor der Schulter halten, stabil im leichten Ausfallschritt oder auf einem Knie.',
    ['Stange vor der Schulter, Ellbogen nah am Körper.', 'Schräg nach vorn oben drücken, bis der Arm gestreckt ist.', 'Langsam zur Schulter zurück.'],
    ['Bauch fest, der Oberkörper dreht nicht mit.', 'Schulterblatt darf oben mit nach vorn gehen.', 'Beide Seiten gleich oft.'],
    ['Nach hinten lehnen.', 'Handgelenk abknicken.', 'Mit den Beinen Schwung holen.'],
    'Beim Drücken ausatmen, beim Zurückführen einatmen.');
  add('Seitheben Maschine', 'Seitliche Schulter',
    'Sitz so einstellen, dass die Drehpunkte der Maschine auf Schulterhöhe sind. Arme außen an die Polster legen, Brust aufrecht.',
    ['Arme seitlich nach oben drücken, die Kraft kommt aus dem Ellbogen.', 'Etwa auf Schulterhöhe kurz halten.', 'Langsam absenken, ohne das Gewicht abzulegen.'],
    ['Schultern bleiben unten.', 'Hände locker, sie ziehen nicht.', 'Rückweg etwa 2 bis 3 Sekunden.'],
    ['Schultern hochziehen: Dann arbeitet der Nacken.', 'Mit Schwung starten.', 'Zu viel Gewicht und nur halbe Wege.'],
    'Beim Heben ausatmen, beim Absenken einatmen.');
  add('Reverse Fly KH vorgebeugt', 'Hintere Schulter, oberer Rücken',
    'Leichte Hanteln nehmen. Mit geradem Rücken in der Hüfte vorbeugen, bis der Oberkörper fast parallel zum Boden ist. Oder bäuchlings auf eine Schrägbank legen.',
    ['Arme hängen leicht gebeugt nach unten, Handflächen zueinander.', 'Arme seitlich anheben, bis sie etwa auf Schulterhöhe sind.', 'Oben kurz halten.', 'Langsam absenken.'],
    ['Nacken lang, Blick zum Boden.', 'Bewegung kommt aus der Schulter, nicht aus dem Rücken.', 'Lieber leicht und sauber.'],
    ['Oberkörper schwingt mit.', 'Arme nach hinten ziehen wie beim Rudern.', 'Rücken rund machen.'],
    'Beim Heben ausatmen, beim Absenken einatmen.');
  add('Reverse Cable Fly', 'Hintere Schulter, oberer Rücken',
    'Beide Seilzüge auf Schulterhöhe einstellen. Das linke Seil mit der rechten Hand fassen und umgekehrt, am besten ohne Griff direkt am Seilende. Ein Schritt zurück.',
    ['Arme sind vor dir überkreuzt und fast gestreckt.', 'In einem Bogen nach außen ziehen, bis die Arme seitlich stehen.', 'Kurz halten, dann langsam zurück.'],
    ['Der Ellbogenwinkel bleibt gleich.', 'Schultern unten lassen.', 'Aufrecht und ruhig stehen.'],
    ['Zu viel Gewicht: Dann zieht der Rücken.', 'Arme beugen und rudern.', 'Zurückschnellen lassen.'],
    'Beim Öffnen ausatmen, beim Zurückführen einatmen.');

  /* ---------- Rücken ---------- */
  add('Klimmzüge (assistiert)', 'Breiter Rücken, Bizeps, oberer Rücken',
    'Unterstützung an der Maschine einstellen: Mehr Gewicht bedeutet hier mehr Hilfe. Auf das Polster knien oder stellen, Griff etwas breiter als die Schultern. Ohne Maschine geht es mit einem Widerstandsband.',
    ['Aus den gestreckten Armen zuerst die Schultern nach unten ziehen.', 'Ellbogen Richtung Hüfte ziehen, bis das Kinn über den Griffen ist.', 'Langsam absenken, bis die Arme wieder gestreckt sind.'],
    ['Brust zeigt zur Stange.', 'Kein Schwung aus den Beinen.', 'Wirst du stärker, stell weniger Hilfe ein. Schreib sie in deine Notiz, nicht ins Gewichtsfeld.'],
    ['Nur halb absenken.', 'Schultern hochziehen.', 'Kinn nach vorn strecken, um die Stange zu erreichen.'],
    'Beim Hochziehen ausatmen, beim Absenken einatmen.');
  add('Latzug', 'Breiter Rücken, Bizeps, hintere Schulter',
    'Breite Stange am oberen Seilzug. Oberschenkel fest unter das Polster. Griff etwas breiter als die Schultern, Handflächen zeigen nach vorn, Oberkörper leicht zurückgelehnt.',
    ['Arme sind gestreckt, zuerst die Schultern nach unten ziehen.', 'Stange zur oberen Brust ziehen, Ellbogen gehen nach unten.', 'Kurz halten und den Rücken anspannen.', 'Langsam zurück, bis die Arme wieder gestreckt sind.'],
    ['Denk an die Ellbogen, nicht an die Hände.', 'Brust bleibt raus.', 'Oberkörper bleibt ruhig.'],
    ['Stange in den Nacken ziehen: Das belastet die Schulter unnötig.', 'Weit nach hinten lehnen und Schwung holen.', 'Oben nicht ganz ausstrecken.'],
    'Beim Ziehen ausatmen, beim Zurückführen einatmen.', ['Latziehen', 'Latzug breit', 'Lat Pulldown']);
  add('Einarmiges KH-Rudern', 'Breiter Rücken, oberer Rücken, Bizeps',
    'Ein Knie und eine Hand auf die Bank, der andere Fuß steht fest am Boden. Rücken gerade, fast parallel zum Boden. Die Hantel hängt am gestreckten Arm.',
    ['Schulter leicht nach unten sinken lassen, der Rücken wird gedehnt.', 'Ellbogen nah am Körper Richtung Hüfte ziehen.', 'Oben kurz halten.', 'Langsam absenken.'],
    ['Ziehe zur Hüfte, nicht zur Brust.', 'Oberkörper dreht nicht mit.', 'Nacken lang, Blick zum Boden.'],
    ['Hantel mit Schwung hochreißen.', 'Rücken rund machen.', 'Schulter zum Ohr ziehen.'],
    'Beim Ziehen ausatmen, beim Absenken einatmen.');
  add('Rudern vorgebeugt (Langhantel)', 'Oberer Rücken, breiter Rücken, Bizeps, unterer Rücken',
    'Hüftbreit stehen, Griff etwas breiter als die Schultern. Knie leicht beugen, Hüfte nach hinten schieben, Oberkörper weit vorbeugen. Rücken gerade, Bauch fest.',
    ['Stange hängt an gestreckten Armen.', 'Zum unteren Bauch ziehen, Ellbogen gehen nach hinten.', 'Schulterblätter kurz zusammenziehen.', 'Kontrolliert absenken.'],
    ['Der Oberkörper bleibt im gleichen Winkel.', 'Die Stange bleibt nah am Körper.', 'Bauch die ganze Zeit anspannen.'],
    ['Rücken rund machen.', 'Sich bei jeder Wiederholung aufrichten.', 'Zu viel Gewicht und Schwung.'],
    'Vor dem Ziehen einatmen und Bauch anspannen, beim Ziehen ausatmen.');
  add('T-Bar-Rudern', 'Oberer Rücken, breiter Rücken, Bizeps',
    'Über die Stange stellen oder an der Maschine Brust ans Polster legen. Freie Variante: Hüfte nach hinten, Rücken gerade, Knie leicht gebeugt, Griff fassen.',
    ['Mit gestreckten Armen starten.', 'Griff zum Bauch ziehen, Ellbogen nah am Körper.', 'Oben die Schulterblätter zusammenziehen.', 'Langsam absenken.'],
    ['Rücken bleibt gerade.', 'Brust raus, Schultern unten.', 'Kleine Scheiben geben mehr Bewegungsweg.'],
    ['Oberkörper richtet sich mit auf.', 'Rücken rund machen.', 'Gewicht unten fallen lassen.'],
    'Beim Ziehen ausatmen, beim Absenken einatmen.');
  add('Australian Pull-ups', 'Oberer Rücken, breiter Rücken, Bizeps, Bauch',
    'Eine Stange etwa auf Hüfthöhe nehmen, zum Beispiel in der Multipresse. Darunter legen, schulterbreit greifen, Körper gerade, Fersen am Boden. Zu Hause nur etwas nutzen, das sicher steht und nicht kippen kann.',
    ['Bauch und Po anspannen.', 'Brust zur Stange ziehen, Ellbogen gehen nach hinten.', 'Oben kurz halten.', 'Langsam absenken, bis die Arme gestreckt sind.'],
    ['Körper bleibt gerade wie ein Brett.', 'Leichter: Stange höher oder Knie beugen.', 'Schwerer: Füße erhöhen.'],
    ['Hüfte hängt durch.', 'Nur mit den Armen ziehen.', 'Kinn statt Brust zur Stange bringen.'],
    'Beim Ziehen ausatmen, beim Absenken einatmen.');
  add('Rudermaschine sitzend', 'Oberer Rücken, breiter Rücken, Bizeps',
    'Sitz so einstellen, dass die Griffe auf Höhe des unteren Brustbeins sind. Brust ans Polster, Füße fest auf den Boden.',
    ['Arme sind gestreckt, die Schultern dürfen leicht nach vorn.', 'Ellbogen nach hinten ziehen.', 'Schulterblätter kurz zusammenziehen.', 'Langsam zurück, bis die Arme gestreckt sind.'],
    ['Brust bleibt am Polster.', 'Schultern weg von den Ohren.', 'Rückweg etwa 2 Sekunden.'],
    ['Nach hinten lehnen und reißen.', 'Nur halb ausstrecken.', 'Handgelenke abknicken.'],
    'Beim Ziehen ausatmen, beim Zurückführen einatmen.');

  /* ---------- Arme ---------- */
  add('Kurzhantel-Curls', 'Bizeps, Unterarm',
    'Aufrecht stehen oder sitzen, Hanteln neben dem Körper, Handflächen zeigen nach vorn. Ellbogen nah am Körper.',
    ['Hanteln nach oben beugen, der Oberarm bleibt still.', 'Oben den Bizeps kurz anspannen.', 'Langsam absenken, bis die Arme fast gestreckt sind.'],
    ['Ellbogen bleiben an der Seite.', 'Absenken etwa 2 bis 3 Sekunden.', 'Beide Arme gleichzeitig oder im Wechsel.'],
    ['Mit dem Rücken Schwung holen.', 'Ellbogen wandern nach vorn.', 'Unten nicht ausstrecken.'],
    'Beim Beugen ausatmen, beim Absenken einatmen.');
  add('Langhantel-Curls', 'Bizeps, Unterarm',
    'Hüftbreit stehen, Stange schulterbreit von unten greifen. Arme gestreckt, Ellbogen nah am Körper, Bauch fest.',
    ['Stange in einem Bogen nach oben beugen.', 'Auf Höhe der oberen Brust kurz halten.', 'Langsam absenken, bis die Arme gestreckt sind.'],
    ['Oberarme bleiben ruhig.', 'Schultern unten lassen.', 'Tut das Handgelenk weh, nimm die SZ-Stange.'],
    ['Oberkörper schwingt nach hinten.', 'Ellbogen wandern nach vorn.', 'Stange fallen lassen statt absenken.'],
    'Beim Beugen ausatmen, beim Absenken einatmen.');
  add('SZ-Curls', 'Bizeps, Unterarm',
    'SZ-Stange an den schrägen Griffflächen von unten fassen. Hüftbreit stehen, Ellbogen nah am Körper, Bauch fest.',
    ['Stange nach oben beugen, die Oberarme bleiben still.', 'Oben kurz anspannen.', 'Langsam absenken, bis die Arme fast gestreckt sind.'],
    ['Die Handgelenke bleiben gerade.', 'Schultern unten.', 'Absenken etwa 2 bis 3 Sekunden.'],
    ['Schwung aus der Hüfte.', 'Ellbogen nach außen drehen.', 'Nur halbe Wege machen.'],
    'Beim Beugen ausatmen, beim Absenken einatmen.');
  add('Enges Bankdrücken', 'Trizeps, Brust, vordere Schulter',
    'Wie beim Bankdrücken hinlegen, aber schulterbreit greifen. Schulterblätter zusammen, Füße fest auf den Boden. Sicherungen einstellen.',
    ['Stange über die Schultern bringen.', 'Zur unteren Brust absenken, Ellbogen nah am Körper.', 'Nach oben drücken, bis die Arme gestreckt sind.'],
    ['Handgelenke gerade.', 'Ellbogen zeigen Richtung Füße, nicht nach außen.', 'Schulterblätter bleiben hinten.'],
    ['Zu enger Griff: Das belastet die Handgelenke.', 'Ellbogen nach außen gestellt.', 'Stange abprallen lassen.'],
    'Beim Absenken einatmen, beim Drücken ausatmen.');
  add('Trizeps-Dips an der Bank', 'Trizeps, vordere Schulter, untere Brust',
    'Hände neben der Hüfte auf die Kante einer stabilen Bank, Finger zeigen nach vorn. Po vor die Bank schieben, Beine gebeugt, Füße am Boden.',
    ['Arme beugen und den Po nah an der Bank absenken.', 'Stoppen, wenn die Ellbogen etwa 90 Grad haben.', 'Hochdrücken, bis die Arme gestreckt sind.'],
    ['Ellbogen zeigen nach hinten.', 'Schultern bleiben unten.', 'Schwerer: Beine strecken.'],
    ['Zu tief gehen: Das belastet die Schulter.', 'Po weit weg von der Bank.', 'Mit den Beinen hochdrücken.'],
    'Beim Absenken einatmen, beim Drücken ausatmen.');

  /* ---------- Beine ---------- */
  add('Hackenschmidt-Kniebeuge', 'Vorderer Oberschenkel, Po',
    'Rücken und Schultern fest an die Polster. Füße etwa schulterbreit auf die Platte, Zehen leicht nach außen. Sicherung lösen.',
    ['Langsam in die Knie gehen, bis die Oberschenkel mindestens parallel zur Platte sind.', 'Unten kurz stoppen.', 'Über den ganzen Fuß hochdrücken, Knie oben nicht hart durchdrücken.'],
    ['Fersen bleiben auf der Platte.', 'Knie zeigen in Richtung der Zehen.', 'Po und Rücken bleiben am Polster.'],
    ['Knie fallen nach innen.', 'Nur halbe Tiefe mit zu viel Gewicht.', 'Fersen heben ab: Füße etwas höher stellen.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Goblet Squat', 'Vorderer Oberschenkel, Po, Rumpf',
    'Eine Kurzhantel senkrecht mit beiden Händen vor der Brust halten. Füße etwa schulterbreit, Zehen leicht nach außen.',
    ['Bauch anspannen, Hüfte nach hinten unten schieben.', 'So tief gehen, wie der Rücken gerade bleibt. Die Ellbogen sind zwischen den Knien.', 'Über den ganzen Fuß aufstehen.'],
    ['Brust bleibt aufrecht.', 'Knie zeigen in Richtung der Zehen.', 'Hantel bleibt nah am Körper.'],
    ['Fersen heben ab.', 'Knie fallen nach innen.', 'Oberkörper kippt nach vorn.'],
    'Beim Absenken einatmen, beim Aufstehen ausatmen.');
  add('Smith-Kniebeuge', 'Vorderer Oberschenkel, Po',
    'Stange der Multipresse auf Schulterhöhe einstellen und auf den oberen Rücken legen, nicht auf den Nacken. Füße schulterbreit, ein kleines Stück vor der Stange.',
    ['Stange ausdrehen, Bauch anspannen.', 'Kontrolliert in die Knie gehen, bis die Oberschenkel etwa parallel zum Boden sind.', 'Über den ganzen Fuß hochdrücken.', 'Am Ende die Stange wieder einhängen.'],
    ['Rücken gerade, Brust raus.', 'Knie zeigen in Richtung der Zehen.', 'Anschläge unten als Sicherung einstellen.'],
    ['Füße zu weit vorn oder hinten.', 'Fersen heben ab.', 'Stange auf dem Nacken ablegen.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Kniebeuge ohne Gewicht', 'Vorderer Oberschenkel, Po',
    'Füße etwa schulterbreit, Zehen leicht nach außen. Arme nach vorn strecken, das hilft beim Gleichgewicht.',
    ['Hüfte nach hinten unten schieben, als würdest du dich setzen.', 'Mindestens so tief, dass die Oberschenkel parallel zum Boden sind.', 'Über den ganzen Fuß aufstehen, oben den Po anspannen.'],
    ['Brust bleibt aufrecht.', 'Knie zeigen in Richtung der Zehen.', 'Zu leicht? Langsamer absenken und unten 2 Sekunden halten.'],
    ['Fersen heben ab.', 'Knie fallen nach innen.', 'Nur halbe Tiefe.'],
    'Beim Absenken einatmen, beim Aufstehen ausatmen.');
  add('Ausfallschritte (Kurzhantel)', 'Vorderer Oberschenkel, Po, hinterer Oberschenkel',
    'Aufrecht stehen, Hanteln neben dem Körper, Füße hüftbreit. Genug Platz nach vorn lassen.',
    ['Einen großen Schritt nach vorn machen.', 'Gerade nach unten absenken, bis das hintere Knie fast den Boden berührt.', 'Über den vorderen Fuß zurück in den Stand drücken.', 'Seite wechseln.'],
    ['Oberkörper bleibt aufrecht.', 'Vorderer Fuß bleibt ganz am Boden.', 'Füße hüftbreit, dann stehst du sicherer.'],
    ['Zu kurzer Schritt: Die vordere Ferse hebt ab.', 'Vorderes Knie fällt nach innen.', 'Hinteres Knie auf den Boden schlagen.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Sissy Squats', 'Vorderer Oberschenkel',
    'Neben etwas Stabilem stehen und mit einer Hand festhalten. Füße hüftbreit, auf die Ballen gehen. Nur machen, wenn deine Knie schmerzfrei sind.',
    ['Knie nach vorn schieben und den Oberkörper gleichzeitig nach hinten lehnen.', 'Von Knie bis Schulter bleibst du eine gerade Linie.', 'So tief gehen, wie du es kontrollieren kannst.', 'Aus dem Oberschenkel wieder hochdrücken.'],
    ['Hüfte bleibt gestreckt.', 'Am Anfang nur kleine Wege.', 'Langsam und ohne Ruck.'],
    ['In der Hüfte abknicken.', 'Zu früh zu tief gehen.', 'Unten ins Knie fallen lassen.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Nordic Curls', 'Hinterer Oberschenkel',
    'Auf ein weiches Polster knien, Füße fest einklemmen oder halten lassen. Körper von Knie bis Kopf gerade, Hände vor der Brust bereit.',
    ['Langsam nach vorn sinken und so lange wie möglich bremsen.', 'Wenn du nicht mehr halten kannst, mit den Händen abfangen.', 'Mit den Händen abdrücken und zurück in den Kniestand.'],
    ['Hüfte bleibt gestreckt.', 'Das Absenken ist der wichtigste Teil.', 'Mit wenigen Wiederholungen anfangen, der Muskelkater ist stark.'],
    ['In der Hüfte einknicken.', 'Einfach nach vorn fallen.', 'Füße sind nicht sicher fixiert.'],
    'Beim Absenken langsam ausatmen, oben einatmen.');
  add('Kreuzheben (Langhantel)', 'Po, hinterer Oberschenkel, unterer Rücken, oberer Rücken',
    'Füße hüftbreit, die Stange steht über der Fußmitte. Hüfte nach hinten, Stange knapp außerhalb der Beine greifen. Rücken gerade, Brust raus, Schultern leicht vor der Stange.',
    ['Bauch fest anspannen und Spannung auf die Stange bringen.', 'Den Boden wegdrücken, die Stange gleitet nah an den Beinen hoch.', 'Oben aufrecht stehen, Po anspannen.', 'Hüfte nach hinten schieben und die Stange kontrolliert absenken.'],
    ['Rücken bleibt die ganze Zeit gerade.', 'Stange bleibt am Körper.', 'Hüfte und Schultern gehen gleichzeitig hoch.'],
    ['Rücken wird rund: Sofort Gewicht reduzieren.', 'An der Stange reißen.', 'Oben ins Hohlkreuz lehnen.'],
    'Vor dem Heben einatmen und Bauch anspannen, oben ausatmen.');
  add('Trap-Bar-Kreuzheben', 'Po, vorderer und hinterer Oberschenkel, unterer Rücken',
    'Mittig in die Stange stellen, Füße hüftbreit. Hüfte nach hinten unten, Griffe mittig fassen, Rücken gerade, Brust raus.',
    ['Bauch anspannen, Arme lang.', 'Den Boden wegdrücken und aufstehen.', 'Oben Po anspannen, nicht nach hinten lehnen.', 'Kontrolliert absenken.'],
    ['Druck auf dem ganzen Fuß.', 'Rücken bleibt gerade.', 'Arme ziehen nicht, sie halten nur.'],
    ['Rücken rund machen.', 'Hüfte schießt zuerst hoch.', 'Knie fallen nach innen.'],
    'Vor dem Heben einatmen und Bauch anspannen, oben ausatmen.');
  add('Rumänisches Kreuzheben KH', 'Hinterer Oberschenkel, Po, unterer Rücken',
    'Aufrecht stehen, Hanteln vor den Oberschenkeln, Füße hüftbreit. Knie leicht gebeugt, Schultern zurück.',
    ['Hüfte nach hinten schieben, die Hanteln gleiten nah an den Beinen nach unten.', 'So tief gehen, bis du eine deutliche Dehnung hinten im Oberschenkel spürst.', 'Hüfte nach vorn bringen und aufrichten, Po anspannen.'],
    ['Rücken bleibt gerade.', 'Die Knie bleiben fast im gleichen Winkel.', 'Stell dir vor, du schließt mit dem Po eine Tür.'],
    ['Eine Kniebeuge daraus machen.', 'Rücken rund machen, um tiefer zu kommen.', 'Hanteln weit vom Körper weg.'],
    'Beim Absenken einatmen, beim Aufrichten ausatmen.');
  add('Hyperextensions', 'Unterer Rücken, Po, hinterer Oberschenkel',
    'Polster so einstellen, dass es knapp unter dem Hüftknochen endet und du frei abknicken kannst. Füße sichern, Körper gerade, Arme vor der Brust.',
    ['Mit geradem Rücken in der Hüfte nach vorn beugen.', 'Unten die Dehnung hinten im Oberschenkel spüren.', 'Aufrichten, bis der Körper eine gerade Linie ist.'],
    ['Oben den Po anspannen.', 'Langsam und ohne Schwung.', 'Zu leicht? Eine Scheibe vor die Brust halten.'],
    ['Oben ins Hohlkreuz überstrecken.', 'Mit Schwung hochreißen.', 'Polster zu hoch: Dann kannst du nicht abknicken.'],
    'Beim Absenken einatmen, beim Aufrichten ausatmen.');
  add('Superman', 'Unterer Rücken, Po, oberer Rücken',
    'Auf den Bauch legen, Arme nach vorn gestreckt, Stirn Richtung Boden.',
    ['Po anspannen.', 'Arme, Brust und Beine gleichzeitig ein Stück anheben.', 'Oben 1 bis 2 Sekunden halten.', 'Langsam ablegen.'],
    ['Nacken lang, Blick zum Boden.', 'Nur so hoch, wie es angenehm ist.', 'Leichter: rechter Arm und linkes Bein im Wechsel.'],
    ['Kopf in den Nacken legen.', 'Ruckartig hochreißen.', 'Luft anhalten.'],
    'Beim Anheben ausatmen, beim Ablegen einatmen.');
  add('Hip Thrust', 'Po, hinterer Oberschenkel',
    'Mit dem oberen Rücken an eine stabile Bank lehnen. Gepolsterte Langhantel auf die Hüfte legen. Füße hüftbreit, so weit vorn, dass die Schienbeine oben senkrecht stehen.',
    ['Bauch anspannen, Kinn leicht zur Brust.', 'Hüfte nach oben drücken, bis Oberkörper und Oberschenkel eine Linie bilden.', 'Po oben 1 Sekunde fest anspannen.', 'Langsam absenken.'],
    ['Druck über die Fersen.', 'Knie zeigen in Richtung der Zehen.', 'Der Blick bleibt nach vorn.'],
    ['Oben ins Hohlkreuz gehen.', 'Füße zu nah am Po: Dann arbeitet der vordere Oberschenkel.', 'Bank ist nicht gegen Wegrutschen gesichert.'],
    'Beim Hochdrücken ausatmen, beim Absenken einatmen.');
  add('Hip Thrust Maschine', 'Po, hinterer Oberschenkel',
    'Oberen Rücken an das Polster, Gurt oder Polster fest über die Hüfte. Füße hüftbreit auf die Platte, Schienbeine stehen oben etwa senkrecht.',
    ['Hüfte nach oben drücken, bis Oberkörper und Oberschenkel eine Linie bilden.', 'Po 1 Sekunde fest anspannen.', 'Langsam absenken, ohne das Gewicht abzulegen.'],
    ['Kinn leicht zur Brust.', 'Druck über die Fersen.', 'Bauch bleibt fest.'],
    ['Hohlkreuz am obersten Punkt.', 'Mit Schwung arbeiten.', 'Knie fallen nach innen.'],
    'Beim Hochdrücken ausatmen, beim Absenken einatmen.');
  add('Glute Bridge', 'Po, hinterer Oberschenkel',
    'Auf den Rücken legen, Beine angestellt, Füße hüftbreit und nah am Po. Arme liegen neben dem Körper.',
    ['Bauch anspannen, unteren Rücken leicht in den Boden drücken.', 'Hüfte anheben, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Po 1 bis 2 Sekunden anspannen.', 'Langsam absenken.'],
    ['Druck über die Fersen.', 'Knie bleiben hüftbreit.', 'Zu leicht? Einbeinig oder mit Hantel auf der Hüfte.'],
    ['Hohlkreuz statt Po-Spannung.', 'Füße zu weit weg: Dann krampft der hintere Oberschenkel.', 'Zu schnell arbeiten.'],
    'Beim Anheben ausatmen, beim Absenken einatmen.');
  add('Abduktoren Maschine', 'Seitlicher Po',
    'Rücken an die Lehne, Knie innen an die Polster. Startposition so einstellen, dass die Beine fast geschlossen sind.',
    ['Beine gegen die Polster nach außen drücken.', 'Außen kurz halten.', 'Langsam zurück, ohne das Gewicht abzulegen.'],
    ['Becken bleibt ruhig auf dem Sitz.', 'Druck kommt aus dem Knie, nicht aus dem Fuß.', 'Rückweg etwa 2 bis 3 Sekunden.'],
    ['Mit Schwung arbeiten.', 'Zu viel Gewicht und kleine Wege.', 'Beine zurückschnellen lassen.'],
    'Beim Öffnen ausatmen, beim Schließen einatmen.');
  add('Kabel-Kickbacks', 'Po, hinterer Oberschenkel',
    'Fußschlaufe am unteren Seilzug befestigen. Am Gerät festhalten, Oberkörper leicht nach vorn, Standbein leicht gebeugt.',
    ['Bein nach hinten führen, bis der Po fest angespannt ist.', 'Kurz halten.', 'Langsam nach vorn zurück.', 'Danach die Seite wechseln.'],
    ['Bauch fest, Becken bleibt gerade.', 'Die Bewegung kommt aus der Hüfte.', 'Lieber leicht und kontrolliert.'],
    ['Hohlkreuz machen, um höher zu kommen.', 'Schwung holen.', 'Becken zur Seite drehen.'],
    'Beim Zurückführen des Beins ausatmen, nach vorn einatmen.');
  add('Copenhagen Plank', 'Innerer Oberschenkel, seitlicher Bauch',
    'Seitlich neben eine Bank legen, Unterarm unter der Schulter. Das obere Bein auf die Bank legen, für den Anfang mit dem Knie statt mit dem Fuß.',
    ['Hüfte anheben, bis der Körper eine gerade Linie bildet.', 'Das untere Bein nach oben an die Bank ziehen oder frei halten.', 'Position halten, danach die Seite wechseln.'],
    ['Hüfte bleibt oben.', 'Schulter steht direkt über dem Ellbogen.', 'Mit kurzen Zeiten anfangen.'],
    ['Hüfte sinkt ab.', 'Sofort mit dem Fuß auf der Bank starten.', 'Bei Schmerzen in der Leiste weitermachen.'],
    'Ruhig und gleichmäßig weiteratmen.');
  add('Wadenheben stehend', 'Waden',
    'Mit den Fußballen auf eine Stufe oder die Platte der Maschine stellen, Fersen frei. Knie fast gestreckt, zum Halten eine Hand an die Wand.',
    ['Fersen langsam absenken, bis die Wade deutlich gedehnt ist.', 'Unten kurz halten.', 'So hoch wie möglich auf die Zehenspitzen.', 'Oben 1 Sekunde halten.'],
    ['Voller Weg von ganz unten bis ganz oben.', 'Gewicht über dem großen Zeh.', 'Zu leicht? Einbeinig oder mit Hantel.'],
    ['Wippen statt kontrolliert bewegen.', 'Nur kleine Wege.', 'Knie beugen und strecken.'],
    'Beim Hochdrücken ausatmen, beim Absenken einatmen.');

  /* ---------- Bauch und Rumpf ---------- */
  add('Unterarmstütz (Plank)', 'Bauch, seitlicher Bauch, Schulter',
    'Auf die Unterarme stützen, Ellbogen unter den Schultern. Beine gestreckt, Zehen am Boden.',
    ['Bauch und Po fest anspannen.', 'Den Körper in einer geraden Linie halten.', 'Die Zeit halten, solange die Form stimmt.'],
    ['Becken leicht nach vorn kippen, als ziehst du den Gürtel zum Kinn.', 'Nacken lang, Blick zum Boden.', 'Zu schwer? Knie ablegen.'],
    ['Hüfte hängt durch.', 'Po viel zu hoch.', 'Luft anhalten.'],
    'Ruhig und gleichmäßig weiteratmen.');
  add('Seitstütz', 'Seitlicher Bauch, Schulter, seitlicher Po',
    'Auf die Seite legen, Unterarm unter der Schulter. Füße aufeinander oder leicht versetzt.',
    ['Hüfte anheben, bis der Körper eine gerade Linie ist.', 'Bauch und Po anspannen und halten.', 'Danach die Seite wechseln.'],
    ['Schulter weg vom Ohr drücken.', 'Hüfte zeigt gerade nach vorn.', 'Zu schwer? Unteres Knie ablegen.'],
    ['Hüfte sinkt ab.', 'Oberkörper dreht nach vorn.', 'Ellbogen weit weg von der Schulter.'],
    'Ruhig und gleichmäßig weiteratmen.');
  add('Hängendes Beinheben', 'Bauch, Hüftbeuger, Unterarm',
    'Schulterbreit an eine Klimmzugstange hängen, Schultern leicht nach unten ziehen, Beine hängen frei.',
    ['Becken nach vorn kippen und die Beine anheben, mindestens bis zur Hüfte.', 'Oben kurz halten.', 'Langsam absenken, ohne zu schwingen.'],
    ['Der Bauch rollt das Becken ein, nicht nur die Beine heben.', 'Leichter: Knie anziehen.', 'Jede Wiederholung aus der Ruhe starten.'],
    ['Mit dem ganzen Körper schwingen.', 'Beine fallen lassen.', 'Schultern zu den Ohren ziehen lassen.'],
    'Beim Anheben ausatmen, beim Absenken einatmen.');
  add('Beinheben am Dipbarren', 'Bauch, Hüftbeuger',
    'Unterarme auf die Polster, Rücken an die Lehne, Schultern unten. Beine hängen frei.',
    ['Knie oder gestreckte Beine anheben, bis die Oberschenkel waagerecht sind.', 'Becken leicht einrollen.', 'Kurz halten, dann langsam absenken.'],
    ['Aus dem Bauch arbeiten, nicht mit Schwung.', 'Rücken bleibt an der Lehne.', 'Leichter mit gebeugten, schwerer mit gestreckten Beinen.'],
    ['Beine hochschwingen.', 'In den Schultern einsinken.', 'Beine fallen lassen.'],
    'Beim Anheben ausatmen, beim Absenken einatmen.');
  add('Crunches am Kabel', 'Bauch',
    'Seil am oberen Seilzug befestigen. Mit etwas Abstand davor knien, Seilenden neben den Kopf halten. Hüfte bleibt fest an ihrem Platz.',
    ['Den Oberkörper einrollen, die Ellbogen gehen Richtung Oberschenkel.', 'Unten den Bauch kurz fest anspannen.', 'Langsam wieder aufrollen.'],
    ['Die Wirbelsäule rollt sich ein, die Hüfte bewegt sich nicht.', 'Hände bleiben am Kopf.', 'Lieber leicht und sauber.'],
    ['Mit den Armen ziehen.', 'Den Po nach hinten absetzen.', 'Zu viel Gewicht und Schwung.'],
    'Beim Einrollen ausatmen, beim Aufrollen einatmen.');
  add('Bauchmaschine', 'Bauch',
    'Sitz so einstellen, dass der Drehpunkt etwa auf Höhe des unteren Rippenbogens ist. Füße sichern, Griffe locker fassen.',
    ['Den Oberkörper langsam einrollen.', 'Unten kurz anspannen.', 'Langsam zurück, ohne das Gewicht abzulegen.'],
    ['Der Bauch zieht, nicht die Arme.', 'Rippen Richtung Becken bringen.', 'Rückweg etwa 2 Sekunden.'],
    ['An den Griffen reißen.', 'Nur aus der Hüfte nach vorn klappen.', 'Mit Schwung arbeiten.'],
    'Beim Einrollen ausatmen, beim Zurückgehen einatmen.');
  add('Ab Wheel Rollout', 'Bauch, breiter Rücken, Schulter',
    'Auf ein Polster knien, Rolle mit beiden Händen unter den Schultern fassen. Bauch und Po fest anspannen.',
    ['Langsam nach vorn rollen, der Körper bleibt gerade.', 'Nur so weit, wie du kein Hohlkreuz bekommst.', 'Mit dem Bauch zurückziehen.'],
    ['Rücken leicht rund halten.', 'Arme bleiben gestreckt.', 'Am Anfang gegen eine Wand rollen, sie stoppt dich.'],
    ['Ins Hohlkreuz fallen: Bewegung kürzer machen.', 'Nur aus der Hüfte zurückziehen.', 'Zu früh zu weit rollen.'],
    'Beim Vorrollen einatmen, beim Zurückziehen ausatmen.');
  add('Dead Bug', 'Bauch, tiefe Rumpfmuskeln',
    'Auf den Rücken legen, Arme zur Decke strecken, Knie und Hüfte im rechten Winkel anheben. Den unteren Rücken in den Boden drücken.',
    ['Rechten Arm nach hinten und linkes Bein nach vorn strecken.', 'Kurz über dem Boden stoppen.', 'Zurück zur Mitte und die Seite wechseln.'],
    ['Der untere Rücken bleibt immer am Boden.', 'Langsam arbeiten.', 'Leichter: nur die Beine bewegen.'],
    ['Hohlkreuz beim Strecken.', 'Zu schnell wechseln.', 'Luft anhalten.'],
    'Beim Strecken ausatmen, zur Mitte einatmen.');
  add('Pallof Press', 'Seitlicher Bauch, tiefe Rumpfmuskeln',
    'Griff am Seilzug auf Brusthöhe. Seitlich zum Gerät stehen, einen Schritt weg, Füße schulterbreit. Griff mit beiden Händen vor der Brust.',
    ['Bauch anspannen, der Zug will dich zum Gerät drehen.', 'Arme gerade nach vorn strecken.', '1 bis 2 Sekunden halten.', 'Zurück zur Brust. Nach dem Satz die Seite wechseln.'],
    ['Hüfte und Schultern zeigen gerade nach vorn.', 'Knie leicht gebeugt.', 'Je weiter weg vom Gerät, desto schwerer.'],
    ['Oberkörper dreht sich mit.', 'Zu viel Gewicht.', 'Schultern hochziehen.'],
    'Beim Strecken ausatmen, beim Heranziehen einatmen.');

  /* ---------- Ausdauer ---------- */
  add('Laufen', 'Beine, Herz und Kreislauf',
    'Bequeme Laufschuhe, locker einlaufen. Die ersten 5 bis 10 Minuten bewusst langsam.',
    ['Aufrecht laufen, Oberkörper ganz leicht nach vorn.', 'Kurze, schnelle Schritte, der Fuß setzt unter dem Körper auf.', 'Arme locker im rechten Winkel mitschwingen.', 'Zum Schluss ein paar Minuten langsam auslaufen.'],
    ['Schultern und Hände bleiben locker.', 'Tempo so wählen, wie es dein Plan vorgibt.', 'Strecke langsam steigern.'],
    ['Zu schnell loslaufen.', 'Große Schritte mit hartem Aufsetzen auf der Ferse.', 'Trotz Schmerzen weiterlaufen.'],
    'Ruhig und tief, durch Mund und Nase.');
  add('Lockerer Dauerlauf', 'Beine, Herz und Kreislauf',
    'Bequeme Laufschuhe, ebene Strecke. Plane ein Tempo, bei dem du dich noch in ganzen Sätzen unterhalten kannst.',
    ['Ein paar Minuten gehen oder sehr langsam laufen.', 'Im Unterhaltungstempo weiterlaufen.', 'Wird die Atmung schnell, langsamer werden oder kurz gehen.', 'Am Ende locker auslaufen.'],
    ['Langsam ist hier richtig.', 'Kurze, leichte Schritte.', 'Am Ende solltest du noch weiterlaufen können.'],
    ['Aus jedem lockeren Lauf einen schnellen machen.', 'Auf das Tempo anderer achten.', 'Strecke zu schnell verlängern.'],
    'Ruhig, Reden muss noch möglich sein.');
  add('Intervall-Läufe', 'Beine, Herz und Kreislauf',
    'Mindestens 10 Minuten locker einlaufen. Ebene Strecke oder Laufbahn wählen und die Abschnitte vorher festlegen.',
    ['Den schnellen Abschnitt zügig, aber kontrolliert laufen.', 'In der Pause locker traben oder gehen.', 'Alle Abschnitte etwa gleich schnell laufen.', 'Zum Schluss 5 bis 10 Minuten auslaufen.'],
    ['Der letzte Abschnitt sollte so schnell sein wie der erste.', 'Aufrecht bleiben, auch wenn es anstrengend wird.', 'Danach einen lockeren oder freien Tag einplanen.'],
    ['Den ersten Abschnitt viel zu schnell laufen.', 'Ohne Einlaufen starten.', 'Mehrere harte Läufe an Tagen hintereinander.'],
    'In den schnellen Abschnitten kräftig ausatmen.');
  add('Tempolauf', 'Beine, Herz und Kreislauf',
    '10 Minuten locker einlaufen. Das Tempo ist zügig: Du kannst nur noch einzelne Wörter sagen.',
    ['Auf das zügige Tempo steigern.', 'Das Tempo gleichmäßig halten.', 'Am Ende locker auslaufen.'],
    ['Gleichmäßig statt wechselnd schnell.', 'Schultern und Hände locker.', 'Lieber etwas zu langsam anfangen.'],
    ['Daraus einen Wettkampf machen.', 'Am Anfang zu schnell sein und hinten einbrechen.', 'Einlaufen weglassen.'],
    'Schnell, aber gleichmäßig.');
  add('Laufband', 'Beine, Herz und Kreislauf',
    'Sicherheitsclip befestigen. Füße links und rechts neben das Band stellen, langsam starten, dann aufsteigen. 1 % Steigung fühlt sich etwa an wie draußen.',
    ['Ein paar Minuten gehen, dann das Tempo steigern.', 'Mittig auf dem Band laufen, Blick nach vorn.', 'Zum Schluss das Tempo langsam senken und erst absteigen, wenn das Band steht.'],
    ['Aufrecht laufen, kurze Schritte.', 'Hände frei, nicht am Griff festhalten.', 'Handtuch und Wasser griffbereit haben.'],
    ['Am Griff abstützen.', 'Zu weit vorn am Gerät laufen.', 'Vom laufenden Band abspringen.'],
    'Ruhig und gleichmäßig.');
  add('Rudergerät', 'Beine, Rücken, Arme, Herz und Kreislauf',
    'Füße fest in die Schlaufen, der Riemen sitzt über dem Ballen. Griff locker fassen, Arme gestreckt, Rücken gerade, Widerstand mittel.',
    ['Zuerst mit den Beinen abdrücken.', 'Dann den Oberkörper leicht nach hinten lehnen.', 'Zuletzt den Griff zum unteren Brustkorb ziehen.', 'Zurück in umgekehrter Reihenfolge: Arme, Oberkörper, Beine.'],
    ['Die meiste Kraft kommt aus den Beinen.', 'Zurückrollen dauert etwa doppelt so lang wie der Zug.', 'Rücken bleibt gerade, Schultern unten.'],
    ['Mit den Armen zuerst ziehen.', 'Rücken rund machen.', 'Griff über die Knie heben, statt erst die Arme zu strecken.'],
    'Beim Abdrücken ausatmen, beim Zurückrollen einatmen.', ['Rudergerät (Hyrox)']);
  add('Radfahren', 'Vorderer Oberschenkel, Po, Herz und Kreislauf',
    'Sattelhöhe einstellen: Ist das Pedal unten, ist dein Knie noch leicht gebeugt. Draußen Helm tragen.',
    ['5 bis 10 Minuten locker einfahren.', 'Gleichmäßig treten, etwa 80 bis 90 Umdrehungen pro Minute.', 'Zum Schluss locker ausfahren.'],
    ['Lieber leichter Gang und schneller treten.', 'Knie zeigen gerade nach vorn.', 'Schultern und Griff locker.'],
    ['Sattel zu tief: Das belastet die Knie.', 'Schwerer Gang mit langsamem Tritt.', 'Rücken verkrampft.'],
    'Ruhig und gleichmäßig.');
  add('Spinning-Bike', 'Vorderer Oberschenkel, Po, Herz und Kreislauf',
    'Sattel auf Hüfthöhe einstellen, wenn du daneben stehst. Unten bleibt das Knie leicht gebeugt. Füße sichern und wissen, wo die Bremse ist.',
    ['5 Minuten mit wenig Widerstand einfahren.', 'Widerstand erhöhen, bis du Druck auf dem Pedal spürst.', 'Gleichmäßig treten, sitzend oder stehend.', 'Zum Schluss Widerstand senken und ausfahren.'],
    ['Immer etwas Widerstand lassen.', 'Schultern locker, nicht auf den Lenker stützen.', 'Knie zeigen gerade nach vorn.'],
    ['Ohne Widerstand rasend schnell treten.', 'Sattel zu tief.', 'Füße aus dem drehenden Pedal nehmen.'],
    'Gleichmäßig, bei harten Abschnitten kräftig ausatmen.');
  add('Assault Bike', 'Ganzer Körper, Herz und Kreislauf',
    'Sattel so einstellen, dass das Knie unten leicht gebeugt ist. Griffe locker fassen. Je schneller du trittst, desto schwerer wird es.',
    ['2 bis 3 Minuten locker einfahren.', 'Mit Beinen und Armen gleichzeitig arbeiten.', 'Bei Intervallen zügig beschleunigen und dann halten.', 'Locker ausfahren.'],
    ['Arme drücken und ziehen.', 'Bauch fest, Oberkörper ruhig.', 'Kraft einteilen, es wird schnell sehr anstrengend.'],
    ['Zu schnell starten und einbrechen.', 'Nur mit den Beinen arbeiten.', 'Mit dem Oberkörper hin und her schaukeln.'],
    'Früh tief und kräftig atmen.');
  add('Crosstrainer', 'Beine, Po, Arme, Herz und Kreislauf',
    'Füße ganz auf die Trittflächen, aufrecht stehen, Griffe locker fassen. Widerstand so wählen, dass du gleichmäßig treten kannst.',
    ['5 Minuten locker starten.', 'Gleichmäßig treten, Arme schieben und ziehen mit.', 'Widerstand oder Tempo steigern, wenn es zu leicht wird.', 'Locker ausklingen lassen.'],
    ['Fersen bleiben möglichst auf der Trittfläche.', 'Bauch fest, Rücken gerade.', 'Blick nach vorn.'],
    ['Auf den Griffen abstützen.', 'Zu wenig Widerstand und nur Schwung.', 'Rücken rund machen.'],
    'Ruhig und gleichmäßig.');
  add('Schwimmen', 'Rücken, Schultern, Brust, Beine, Herz und Kreislauf',
    'Mit ein paar lockeren Bahnen beginnen. Wähle die Schwimmart, die du sicher kannst.',
    ['Lang und flach im Wasser liegen.', 'Ruhige, lange Züge machen und nach jedem Zug kurz gleiten.', 'Regelmäßig ins Wasser ausatmen.', 'Nach jeder Strecke kurz am Rand erholen.'],
    ['Kopf in Verlängerung der Wirbelsäule.', 'Lieber sauber als schnell.', 'Strecke in kleine Abschnitte teilen.'],
    ['Kopf dauernd hoch halten: Das belastet den Nacken.', 'Luft anhalten.', 'Zu schnell anfangen.'],
    'Ins Wasser ausatmen, beim Auftauchen einatmen.');
  add('Treppensteiger', 'Po, vorderer Oberschenkel, Waden, Herz und Kreislauf',
    'Aufrecht stehen, Hände nur leicht an den Griff. Mit langsamem Tempo starten.',
    ['Den ganzen Fuß auf die Stufe setzen.', 'Über die Ferse hochdrücken.', 'Gleichmäßig weitergehen.', 'Am Ende das Tempo langsam senken.'],
    ['Oberkörper aufrecht.', 'Knie zeigen gerade nach vorn.', 'Tempo so wählen, dass du dich nicht festhalten musst.'],
    ['Auf den Griffen abstützen: Dann arbeiten die Beine kaum.', 'Nur mit den Zehenspitzen auftreten.', 'Weit nach vorn beugen.'],
    'Ruhig und gleichmäßig.');

  /* ---------- Hyrox ---------- */
  add('SkiErg', 'Breiter Rücken, Trizeps, Bauch, Herz und Kreislauf',
    'Hüftbreit vor das Gerät stellen, Griffe über dem Kopf fassen. Arme fast gestreckt, Körper lang.',
    ['Bauch anspannen und die Griffe kräftig nach unten ziehen.', 'Gleichzeitig die Hüfte nach hinten schieben und die Knie leicht beugen.', 'Die Hände gehen an den Oberschenkeln vorbei.', 'Wieder lang nach oben aufrichten.'],
    ['Der Oberkörper und der Bauch ziehen, nicht nur die Arme.', 'Gleichmäßiger Rhythmus.', 'Auf dem Rückweg kurz entspannen.'],
    ['Nur mit den Armen ziehen.', 'Eine tiefe Kniebeuge daraus machen.', 'Viel zu schnell starten.'],
    'Beim Ziehen ausatmen, beim Aufrichten einatmen.');
  add('Kabelzug stehend (SkiErg-Ersatz)', 'Breiter Rücken, Trizeps, Bauch',
    'Seil am oberen Seilzug befestigen. Hüftbreit stehen, ein Schritt Abstand, Arme fast gestreckt nach oben.',
    ['Bauch anspannen und das Seil kräftig nach unten ziehen.', 'Hüfte nach hinten schieben, Knie leicht beugen.', 'Hände gehen an den Oberschenkeln vorbei.', 'Kontrolliert nach oben zurück.'],
    ['Zügig ziehen, langsam zurück.', 'Arme bleiben fast gestreckt.', 'Rücken gerade.'],
    ['Nur die Arme beugen.', 'Gewicht zurückschnellen lassen.', 'Rücken rund machen.'],
    'Beim Ziehen ausatmen, beim Zurückführen einatmen.');
  add('Sled Push', 'Vorderer Oberschenkel, Po, Waden, Rumpf',
    'Hände an die Holme, Arme gestreckt oder Schultern nah an den Schlitten. Körper weit nach vorn geneigt, Rücken gerade, Bauch fest.',
    ['Mit dem ersten Schritt kräftig aus dem Bein drücken.', 'Kurze, schnelle Schritte auf dem Ballen machen.', 'Den Schlitten in Bewegung halten.'],
    ['Hüfte bleibt tief.', 'Der Körper bildet eine schräge Linie.', 'Gewicht so wählen, dass du nicht stehen bleibst.'],
    ['Zu aufrecht schieben.', 'Zu große Schritte.', 'Rücken rund machen.'],
    'Kurz und gleichmäßig weiteratmen, nicht die Luft anhalten.', ['Prowler Push']);
  add('Laufband schieben (Motor aus)', 'Vorderer Oberschenkel, Po, Waden',
    'Vorher im Studio fragen, ob das Laufband dafür geeignet ist. Band ausschalten, Griff vorn fassen, Körper nach vorn neigen, Arme fast gestreckt.',
    ['Mit den Füßen das Band nach hinten drücken.', 'Kurze, kräftige Schritte auf dem Ballen machen.', 'Die geplante Zeit oder Strecke durchhalten.'],
    ['Rücken gerade, Bauch fest.', 'Hüfte bleibt tief.', 'Langsam anfangen, bis das Band läuft.'],
    ['Zu aufrecht stehen.', 'Mit den Armen hochziehen.', 'Motor einschalten, während du schiebst.'],
    'Gleichmäßig weiteratmen.');
  add('Bergsprints', 'Po, vorderer Oberschenkel, Waden, Herz und Kreislauf',
    'Einen griffigen Anstieg suchen, mittelsteil. Mindestens 10 Minuten einlaufen und ein paar schnelle Schritte zum Aufwärmen machen.',
    ['Kräftig vom Ballen abdrücken.', 'Knie hochziehen, Arme schwingen aktiv mit.', 'Oben langsam auslaufen.', 'Zur Erholung bergab gehen.'],
    ['Oberkörper leicht nach vorn, aus dem ganzen Körper.', 'Kurze Schritte.', 'Nach jedem Sprint wirklich erholen.'],
    ['Ohne Aufwärmen sprinten.', 'Bergab rennen.', 'So viele Sprints, dass die Technik leidet.'],
    'Kräftig ausatmen, in der Pause ruhig werden.');
  add('Sled Pull', 'Oberer Rücken, breiter Rücken, Bizeps, Beine',
    'Seil gerade auslegen, damit du nicht darauf trittst. Schulterbreit stehen, Knie gebeugt, Hüfte nach hinten, Rücken gerade.',
    ['Seil mit gestreckten Armen greifen.', 'Gewicht nach hinten verlagern und Hand über Hand ziehen.', 'Beine und Hüfte helfen mit.', 'Das Seil neben dir ablegen.'],
    ['Lange, kräftige Züge.', 'Bauch fest, Brust raus.', 'Fester Stand.'],
    ['Nur aus den Armen ziehen.', 'Rücken rund machen.', 'Auf dem Seil stehen.'],
    'Bei jedem Zug ausatmen.');
  add('Seilzug rückwärts gehen', 'Vorderer Oberschenkel, oberer Rücken, Bizeps',
    'Griff oder Seil am Seilzug auf Hüft- bis Brusthöhe. Mit gestreckten Armen festhalten, Knie leicht gebeugt, hinter dir muss frei sein.',
    ['Bauch anspannen und langsam rückwärts gehen.', 'Mit dem Ballen abdrücken.', 'Am Ende kurz halten.', 'Kontrolliert wieder nach vorn gehen.'],
    ['Oberkörper bleibt aufrecht und ruhig.', 'Kleine, kräftige Schritte.', 'Schultern unten.'],
    ['Vom Gewicht nach vorn reißen lassen.', 'Rücken rund machen.', 'Nicht schauen, ob hinten frei ist.'],
    'Gleichmäßig weiteratmen.');
  add('Rope Pull', 'Oberer Rücken, breiter Rücken, Bizeps, Unterarm',
    'Sitzend oder stehend vor das Gerät. Fester Stand, Rücken gerade, Seil mit beiden Händen fassen.',
    ['Mit einer Hand kräftig zum Körper ziehen.', 'Mit der anderen weit vorn nachgreifen.', 'Gleichmäßig weiterziehen.'],
    ['Lange Züge.', 'Ellbogen nah am Körper.', 'Schultern unten.'],
    ['Nur kurze, hektische Züge.', 'Mit dem Oberkörper stark schaukeln.', 'Seil durch die Hände rutschen lassen: Das kann die Haut verbrennen.'],
    'Gleichmäßig weiteratmen.');
  add('Burpee Broad Jumps', 'Ganzer Körper, Herz und Kreislauf',
    'Genug freie Strecke nach vorn. Hüftbreit stehen.',
    ['Hände auf den Boden, Füße nach hinten, die Brust berührt den Boden.', 'Hochdrücken und die Füße wieder nach vorn zu den Händen setzen.', 'Mit beiden Beinen nach vorn springen.', 'Weich landen und direkt weitermachen.'],
    ['Gleichmäßiges Tempo statt schneller Start.', 'Mit gebeugten Knien landen.', 'Schritte statt Sprünge nach hinten sparen Kraft.'],
    ['Mit steifen Knien landen.', 'Viel zu weit springen und schnell müde werden.', 'Hohlkreuz beim Hochdrücken.'],
    'Bei jedem Sprung ausatmen.');
  add('Burpees', 'Ganzer Körper, Herz und Kreislauf',
    'Hüftbreit stehen, etwas Platz vor und hinter dir.',
    ['In die Hocke gehen, Hände auf den Boden.', 'Füße nach hinten in den Liegestütz, Brust zum Boden.', 'Hochdrücken und die Füße zu den Händen holen.', 'Aufstehen und mit einem kleinen Sprung abschließen.'],
    ['Bauch bleibt fest.', 'Gleichmäßiges Tempo.', 'Leichter: Füße einzeln setzen und den Sprung weglassen.'],
    ['Hüfte hängt im Liegestütz durch.', 'Mit steifen Knien landen.', 'Zu schnell starten.'],
    'Beim Runtergehen einatmen, beim Aufstehen ausatmen.');
  add('Broad Jumps', 'Po, vorderer Oberschenkel, Waden',
    'Rutschfester Boden, genug Platz nach vorn. Hüftbreit stehen und gut aufgewärmt sein.',
    ['Hüfte nach hinten, Knie beugen, Arme nach hinten schwingen.', 'Kräftig nach vorn abspringen, Arme schwingen mit.', 'Weich auf dem ganzen Fuß landen, Knie gebeugt.', 'Kurz stabil stehen, dann der nächste Sprung.'],
    ['Leise landen ist richtig landen.', 'Knie zeigen in Richtung der Zehen.', 'Qualität vor Weite.'],
    ['Mit steifen Knien landen.', 'Knie fallen nach innen.', 'Müde weiterspringen.'],
    'Beim Absprung ausatmen.');
  add('Farmers Carry', 'Unterarm, oberer Rücken, Rumpf, Beine',
    'Zwei schwere Hanteln oder Kettlebells neben die Füße stellen. Mit geradem Rücken wie beim Kreuzheben aufnehmen.',
    ['Aufrecht stehen, Schultern nach hinten und unten.', 'Mit kurzen, zügigen Schritten gehen.', 'Am Ziel anhalten und die Gewichte mit geradem Rücken abstellen.'],
    ['Bauch fest, Blick nach vorn.', 'Gewichte schwingen nicht.', 'Fest zugreifen.'],
    ['Schultern nach vorn hängen lassen.', 'Zu große Schritte.', 'Mit rundem Rücken abstellen.'],
    'Ruhig weiteratmen, der Bauch bleibt fest.');
  add('Suitcase Carry', 'Seitlicher Bauch, Unterarm, oberer Rücken',
    'Ein Gewicht neben einen Fuß stellen, mit geradem Rücken aufnehmen. Der andere Arm ist frei.',
    ['Aufrecht stehen, nicht zur Seite kippen.', 'Mit ruhigen, kurzen Schritten gehen.', 'Abstellen und die Seite wechseln.'],
    ['Schultern bleiben auf einer Höhe.', 'Bauch fest.', 'Beide Seiten gleich weit.'],
    ['Zur Seite des Gewichts lehnen.', 'Zur Gegenseite ausweichen.', 'Zu schwer und dadurch schief gehen.'],
    'Ruhig weiteratmen.');
  add('Trap-Bar Carry', 'Unterarm, oberer Rücken, Rumpf, Beine',
    'Mittig in die Stange stellen, Griffe mittig fassen. Mit geradem Rücken aufstehen.',
    ['Aufrecht stehen, Schultern nach hinten und unten.', 'Warten, bis die Stange ruhig ist.', 'Mit kurzen Schritten gehen.', 'Anhalten und kontrolliert abstellen.'],
    ['Griff genau mittig, sonst kippt die Stange.', 'Bauch fest, Blick nach vorn.', 'Platz für die Stange vorn und hinten lassen.'],
    ['Zu große Schritte.', 'Rücken rund beim Aufnehmen oder Abstellen.', 'Stange schaukelt: langsamer gehen.'],
    'Ruhig weiteratmen, der Bauch bleibt fest.');
  add('Sandbag Lunges', 'Vorderer Oberschenkel, Po, Rumpf',
    'Sandsack mit geradem Rücken aufnehmen und quer über die Schultern legen. Mit beiden Händen festhalten.',
    ['Einen Schritt nach vorn machen.', 'Absenken, bis das hintere Knie den Boden leicht berührt.', 'Über den vorderen Fuß aufstehen und mit dem anderen Bein weitergehen.'],
    ['Oberkörper bleibt aufrecht.', 'Füße hüftbreit, dann stehst du sicherer.', 'Gleichmäßiger Rhythmus.'],
    ['Hinteres Knie auf den Boden schlagen.', 'Zu kurze Schritte, die vordere Ferse hebt ab.', 'Sack rutscht zur Seite.'],
    'Beim Absenken einatmen, beim Aufstehen ausatmen.');
  add('Walking Lunges KH', 'Vorderer Oberschenkel, Po, hinterer Oberschenkel',
    'Hanteln neben dem Körper halten, aufrecht stehen. Genug freie Strecke vor dir.',
    ['Einen großen Schritt nach vorn machen.', 'Gerade absenken, bis das hintere Knie fast den Boden berührt.', 'Hochdrücken und direkt mit dem anderen Bein weitergehen.'],
    ['Oberkörper aufrecht, Bauch fest.', 'Vorderer Fuß bleibt ganz am Boden.', 'Vorderes Knie zeigt in Richtung der Zehen.'],
    ['Füße auf einer Linie: Das wird wackelig.', 'Knie fällt nach innen.', 'Schwung aus dem Oberkörper.'],
    'Beim Absenken einatmen, beim Hochdrücken ausatmen.');
  add('Wall Balls', 'Vorderer Oberschenkel, Po, Schulter, Trizeps',
    'Etwa eine Armlänge vor der Wand stehen, Füße schulterbreit. Medizinball vor der Brust halten, Ellbogen unter dem Ball.',
    ['In eine tiefe Kniebeuge gehen.', 'Kräftig aufstehen und den Ball aus dem Schwung an das Ziel werfen.', 'Ball mit weichen Armen fangen.', 'Direkt in die nächste Kniebeuge gehen.'],
    ['Die Kraft kommt aus den Beinen.', 'Brust bleibt aufrecht.', 'Früh in kleine Blöcke aufteilen.'],
    ['Nur aus den Armen werfen.', 'Zu flache Kniebeuge.', 'Ball vor dem Körper fallen lassen.'],
    'Beim Runtergehen einatmen, beim Werfen ausatmen.');
  add('Thrusters KH', 'Vorderer Oberschenkel, Po, Schulter, Trizeps',
    'Hanteln auf Schulterhöhe halten, Füße schulterbreit, Bauch fest.',
    ['In eine tiefe Kniebeuge gehen.', 'Kräftig aufstehen und die Hanteln aus dem Schwung nach oben drücken.', 'Hanteln zu den Schultern absenken und direkt wieder in die Kniebeuge.'],
    ['Aufstehen und Drücken sind eine Bewegung.', 'Fersen bleiben am Boden.', 'Oben kein Hohlkreuz.'],
    ['Zu früh mit den Armen drücken.', 'Knie fallen nach innen.', 'Oberkörper kippt nach vorn.'],
    'Beim Runtergehen einatmen, beim Drücken ausatmen.');
  add('Front Squats', 'Vorderer Oberschenkel, Po, Rumpf',
    'Stange vorn auf die Schultern legen, Ellbogen zeigen nach vorn und hoch. Finger locker unter der Stange oder Arme überkreuzt. Füße schulterbreit, Sicherungen einstellen.',
    ['Stange aus der Halterung heben, Bauch anspannen.', 'Gerade nach unten gehen, bis die Oberschenkel mindestens parallel zum Boden sind.', 'Über den ganzen Fuß aufstehen.'],
    ['Ellbogen bleiben die ganze Zeit hoch.', 'Oberkörper möglichst aufrecht.', 'Knie zeigen in Richtung der Zehen.'],
    ['Ellbogen sinken ab und die Stange rollt nach vorn.', 'Fersen heben ab.', 'Rücken wird rund.'],
    'Vor dem Absenken einatmen und Bauch anspannen, beim Aufstehen ausatmen.');

  /* ---------- Beweglichkeit ---------- */
  add('Hüftbeuger-Dehnung', 'Hüftbeuger, vorderer Oberschenkel',
    'In den Halbkniestand gehen: ein Knie auf einem weichen Polster, der andere Fuß steht vorn.',
    ['Po auf der Seite des hinteren Beins anspannen.', 'Das Becken leicht einrollen und die Hüfte ein Stück nach vorn schieben.', 'Halten, sobald es vorn an der Hüfte zieht.', 'Danach die Seite wechseln.'],
    ['Oberkörper bleibt aufrecht.', 'Es soll ziehen, aber nicht weh tun.', 'Mehr Dehnung: Arm der hinteren Seite nach oben strecken.'],
    ['Hohlkreuz machen: Dann dehnst du kaum die Hüfte.', 'Wippen.', 'Zu weit nach vorn drücken.'],
    'Ruhig weiteratmen, beim Ausatmen lockerer werden.');
  add('90/90 Hüftmobilisation', 'Hüfte, Po',
    'Auf den Boden setzen. Das vordere Bein liegt im rechten Winkel vor dir, das hintere im rechten Winkel neben dir.',
    ['Aufrecht über dem vorderen Schienbein sitzen.', 'Mit geradem Rücken leicht nach vorn lehnen, bis es im Po zieht.', 'Zurückkommen, Knie anheben und zur anderen Seite drehen.'],
    ['Langsam und kontrolliert drehen.', 'Hände hinten abstützen, wenn es schwer ist.', 'Druck im Knie vermeiden.'],
    ['Rücken rund machen, um tiefer zu kommen.', 'Schnell hin und her schwingen.', 'Bei Knieschmerzen weitermachen.'],
    'Ruhig weiteratmen.');
  add('Brustwirbelsäulen-Rotation', 'Oberer Rücken, Brust, Schulter',
    'In den Vierfüßlerstand gehen, Hände unter den Schultern, Knie unter der Hüfte. Eine Hand an den Hinterkopf legen.',
    ['Den Ellbogen nach unten zum anderen Arm führen.', 'Dann den Ellbogen nach oben zur Decke drehen, der Blick geht mit.', 'Oben kurz halten.', 'Nach allen Wiederholungen die Seite wechseln.'],
    ['Die Hüfte bleibt ruhig.', 'Die Drehung kommt aus dem oberen Rücken.', 'Langsam bewegen.'],
    ['Aus der Hüfte mitdrehen.', 'Am Kopf ziehen.', 'Mit Schwung arbeiten.'],
    'Beim Aufdrehen ausatmen, zurück einatmen.');
  add('Katze-Kuh', 'Rücken, Bauch',
    'In den Vierfüßlerstand gehen, Hände unter den Schultern, Knie unter der Hüfte.',
    ['Rücken langsam rund machen, Kinn zur Brust.', 'Kurz halten.', 'Rücken langsam durchhängen lassen, Brust nach vorn, Blick leicht nach oben.', 'Fließend wechseln.'],
    ['Arme bleiben gestreckt.', 'Wirbel für Wirbel bewegen.', 'Nur so weit, wie es angenehm ist.'],
    ['Zu schnell wechseln.', 'Kopf weit in den Nacken werfen.', 'Nur den Nacken bewegen.'],
    'Beim Rundmachen ausatmen, beim Durchhängen einatmen.');
  add('Tiefe Hocke halten', 'Hüfte, Sprunggelenke, innerer Oberschenkel',
    'Füße etwas breiter als die Schultern, Zehen leicht nach außen. Am Anfang an etwas Stabilem festhalten.',
    ['Langsam so tief in die Hocke gehen, wie die Fersen am Boden bleiben.', 'Ellbogen innen an die Knie legen und sie sanft nach außen drücken.', 'Position halten.'],
    ['Brust aufrecht, Rücken lang.', 'Gewicht auf dem ganzen Fuß.', 'Heben die Fersen ab, lege etwas Flaches darunter.'],
    ['Knie fallen nach innen.', 'Ganz rund zusammensacken.', 'In den Schmerz gehen.'],
    'Ruhig und tief weiteratmen.');
  add('Schulter-Dislocates mit Band', 'Schulter, Brust',
    'Ein langes Band oder einen Stab weit greifen, Arme gestreckt vor der Hüfte. Aufrecht stehen.',
    ['Arme gestreckt in einem großen Bogen über den Kopf führen.', 'So weit nach hinten gehen, wie es angenehm ist.', 'Auf dem gleichen Weg zurück.'],
    ['Je weiter der Griff, desto leichter.', 'Rippen unten lassen, kein Hohlkreuz.', 'Langsam bewegen.'],
    ['Zu eng greifen.', 'Arme beugen.', 'Durch den Schmerz drücken.'],
    'Beim Anheben einatmen, beim Zurückführen ausatmen.');
})(function (name, muscles, setup, steps, cues, mistakes, breathing, aliases) {
  window.SATZ_GUIDES.push({ name: name, muscles: muscles, setup: setup, steps: steps, cues: cues, mistakes: mistakes, breathing: breathing, aliases: aliases });
});
