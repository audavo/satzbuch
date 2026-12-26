/* Satzbuch begriffe: Fachwörter einfach erklärt. Als Blatt beim Antippen (`termBtn`) und als Seite im Profil (`viewTerms`). */
'use strict';

const TERMS = [
  { id: 'rir', name: 'RIR', sub: 'Wiederholungen im Tank', more: ['rpe', 'gewicht'], html: `
    <p><strong>RIR sagt, wie viele Wiederholungen du am Ende des Satzes noch sauber geschafft hättest.</strong> Die Abkürzung kommt vom englischen „Reps in Reserve“.</p>
    <ul class="term-scale">
      <li><b>0</b><span>Keine mehr möglich. Das war das Limit.</span></li>
      <li><b>1</b><span>Eine wäre noch gegangen.</span></li>
      <li><b>2</b><span>Zwei wären noch gegangen. Anstrengend, aber sauber.</span></li>
      <li><b>3</b><span>Drei wären noch gegangen. Gut zum Reinkommen.</span></li>
      <li><b>4–5</b><span>Es war leicht.</span></li>
    </ul>
    <section><h4>Beispiel</h4><p>Im Plan steht „3 × 8–12 · RIR 2“. Du machst 3 Sätze mit 8 bis 12 Wiederholungen und hörst jeweils auf, wenn noch etwa 2 gehen würden.</p></section>
    <section><h4>So trägst du es ein</h4><p>Wähle nach dem Satz die Zahl, die sich richtig anfühlt. Am Anfang verschätzt man sich leicht, meistens geht noch etwas mehr als gedacht. Das wird mit der Zeit genauer. Weißt du es gar nicht, lass das Feld einfach leer.</p></section>
    <section><h4>Wofür ist das gut?</h4><p>Die App erkennt daran, ob das Gewicht passt, und schlägt dir beim nächsten Mal das richtige vor. Ist das Feld leer, schätzt sie.</p></section>` },
  { id: 'rpe', name: 'RPE', sub: 'Anstrengung von 1 bis 10', more: ['rir'], html: `
    <p><strong>RPE sagt, wie anstrengend es war. 10 heißt: Mehr ging nicht.</strong></p>
    <section><h4>Bei Kraftübungen</h4><p>RPE ist RIR andersherum. Ging noch eine Wiederholung, ist das RPE 9. Gingen noch zwei, ist es RPE 8.</p></section>
    <section><h4>Bei Ausdauer</h4></section>
    <ul class="term-scale">
      <li><b>5</b><span>Locker, du kannst dich gut unterhalten.</span></li>
      <li><b>7</b><span>Zügig, du sprichst nur noch kurze Sätze.</span></li>
      <li><b>9</b><span>Sehr hart, nur noch einzelne Wörter.</span></li>
    </ul>
    <section><h4>Beim Halten, zum Beispiel Unterarmstütz</h4></section>
    <ul class="term-scale">
      <li><b>5</b><span>Du hättest noch lange weitermachen können.</span></li>
      <li><b>8</b><span>Ein paar Sekunden wären noch gegangen.</span></li>
      <li><b>10</b><span>Du musstest absetzen.</span></li>
    </ul>
    <p>Beim Dehnen gibt es keine Zahl. Es soll angenehm ziehen und nie weh tun.</p>` },
  { id: 'gewicht', name: 'Das erste Gewicht finden', sub: 'Warum das Feld am Anfang leer ist', more: ['rir', 'aufwaermen'], html: `
    <p><strong>Beim ersten Mal kennt die App dich noch nicht, deshalb bleibt das Feld leer.</strong> So findest du dein Gewicht:</p>
    <ol>
      <li>Nimm ein Gewicht, das sich leicht anfühlt, und mach damit 8 bis 10 Wiederholungen.</li>
      <li>Geh Schritt für Schritt höher, bis es anstrengend wird. Mach dabei nur wenige Wiederholungen, damit du nicht müde wirst.</li>
      <li>Dein Gewicht passt, wenn du die Wiederholungen aus dem Plan schaffst und noch so viele übrig hättest, wie bei RIR steht.</li>
      <li>Trag es ein. Ab dem nächsten Mal macht dir die App einen Vorschlag.</li>
    </ol>
    <p>Beim Tragen, beim Schlitten und bei Ausfallschritten auf Strecke passt es, wenn du die ganze Strecke ohne Pause schaffst und danach noch ein Stück weiter könntest.</p>
    <p>Im Zweifel lieber zu leicht als zu schwer. Merkst du im ersten Satz, dass es nicht passt, ändere es im zweiten.</p>
    <section><h4>Welche Zahl trage ich ein?</h4><ul>
      <li>Kurzhanteln: das Gewicht einer Hantel.</li>
      <li>Langhantel: Scheiben und Stange zusammen. Eine lange Stange wiegt meist 20 kg.</li>
      <li>Maschine: die Zahl, die am Gewicht steht. Stehen dort nur Nummern wie 1, 2, 3, trag die Nummer ein.</li>
      <li>Schlitten: Scheiben und Schlitten zusammen. Weißt du nicht, was der Schlitten wiegt, zähl nur die Scheiben.</li>
      <li>Klimmzugmaschine: die Hilfe in kg. Dort ist weniger schwerer.</li>
      <li>Nur dein Körper: Feld leer lassen.</li>
    </ul><p>Wichtig ist nur, dass du es immer gleich machst. Die App rechnet in Kilo: 100 lbs sind etwa 45 kg.</p></section>` },
  { id: 'satz', name: 'Satz und Wiederholung', sub: 'Was „3 × 8–12“ heißt', more: ['pause', 'rir'], html: `
    <p><strong>Eine Wiederholung ist eine ganze Bewegung, hoch und runter. Ein Satz sind mehrere davon ohne Pause.</strong></p>
    <p>„3 × 8–12“ heißt: 3 Sätze mit jeweils 8 bis 12 Wiederholungen. Zwischen den Sätzen machst du Pause.</p>
    <p>Sobald ein Gewicht in allen Sätzen sicher sitzt, schlägt dir die App mehr vor.</p>` },
  // Verlauf, Weitertrainieren und Warnzeichen geprüft am 26.12.2026: Cheung 2003 (PubMed 12617692), gesund.bund.de/rhabdomyolyse, cdc.gov/niosh/rhabdo
  { id: 'muskelkater', name: 'Muskelkater', sub: 'Normal oder ein Warnzeichen?', more: ['aufwaermen', 'gewicht'], html: `
    <p><strong>Nach neuen oder ungewohnten Übungen ist Muskelkater normal.</strong> Er kommt meist erst am Tag danach, ist nach ein bis drei Tagen am stärksten und geht von allein wieder weg.</p>
    <section><h4>Darf ich trotzdem trainieren?</h4><p>Bei leichtem Muskelkater ja. Fang leicht an und schau, ob es mit der Bewegung besser wird. Tut jede Bewegung weh, gib diesen Muskeln noch Zeit und trainier andere. Spazierengehen oder lockeres Radfahren geht fast immer.</p></section>
    <section><h4>Muss ich Muskelkater haben?</h4><p>Nein. Du wirst auch ohne stärker. Machst du die Übungen regelmäßig, wird er schwächer oder bleibt ganz weg.</p></section>
    <section><h4>Wann es kein Muskelkater ist</h4><p>Ein stechender Schmerz mitten in der Übung oder Schmerzen im Gelenk sind kein Muskelkater. Hör dann mit der Übung auf.</p>
    <p><strong>Lass dich sofort untersuchen</strong>, wenn die Schmerzen viel stärker sind als erwartet, die Muskeln anschwellen oder kraftlos sind oder dein Urin dunkel wird wie Tee oder Cola.</p></section>` },
  { id: 'pause', name: 'Pause', sub: 'Zwischen zwei Sätzen', more: ['supersatz'], html: `
    <p><strong>Die Pause läuft los, sobald du einen Satz abhakst.</strong> Unten siehst du, wie lange noch.</p>
    <p>Bei schweren Übungen für mehrere Muskeln ist sie länger, bei kleinen Übungen kürzer. Bist du noch außer Atem, warte ruhig etwas länger. Zu kurze Pausen kosten dich Wiederholungen im nächsten Satz.</p>` },
  { id: 'aufwaermen', name: 'Aufwärmsätze', sub: 'Vor der ersten schweren Übung', more: ['gewicht'], html: `
    <p><strong>Leichte Sätze, mit denen du dich an dein Gewicht herantastest.</strong></p>
    <p>Mach vor der ersten schweren Übung 2 bis 3 davon, zum Beispiel mit etwa der Hälfte und dann mit drei Vierteln deines Gewichts. Sie sollen dich nicht müde machen.</p>
    <p>Die Sätze in deinem Plan sind die richtigen Arbeitssätze. Aufwärmsätze musst du nicht eintragen.</p>` },
  { id: 'deload', name: 'Deload', sub: 'Die leichte Woche', more: ['zyklus'], html: `
    <p><strong>Eine Woche, in der du bewusst leichter trainierst, damit du dich erholst.</strong></p>
    <p>Du machst die gleichen Übungen an den gleichen Tagen, aber nur etwa halb so viele Sätze und rund 10 % weniger Gewicht. Ohne Gewichte machst du weniger Wiederholungen. Nie bis ans Limit.</p>
    <p>Die App plant das von selbst ein und sagt dir vorher Bescheid. In der Auswertung zählt diese Woche nicht als Rückschritt.</p>` },
  { id: 'zyklus', name: 'Zyklus', sub: 'Mehrere Wochen, die zusammengehören', more: ['deload', 'rir'], html: `
    <p><strong>Ein Zyklus sind mehrere Wochen Training, die aufeinander aufbauen.</strong></p>
    <p>Am Anfang lässt du mehr im Tank, später gehst du näher ans Limit. Bei vielen Plänen ist die letzte Woche ein Deload. Danach beginnt der nächste Zyklus, und du steigerst dich weiter.</p>
    <p>Der erste Zyklus ist bewusst leichter, damit du die Übungen und Gewichte kennenlernst. Ab dem zweiten wird es härter. Wie hart, stellst du beim Plan unter „Bearbeiten“ und „Plan-Einstellungen“ ein.</p>` },
  { id: 'trainingsarten', name: 'Trainingsarten', sub: 'Welche passt zu dir?', more: ['zyklus', 'satz'], html: `
    <p><strong>Die Trainingsart bestimmt, welche Übungen du bekommst und wie du dich steigerst.</strong></p>
    <ul>
      <li><strong>Bodybuilding:</strong> Muskeln aufbauen oder beim Abnehmen behalten. Das passt für die meisten, auch wenn du einfach fit werden willst.</li>
      <li><strong>Kraft:</strong> Mehr Gewicht schaffen, vor allem bei Kniebeuge, Bankdrücken und Kreuzheben.</li>
      <li><strong>Hyrox:</strong> Ein Wettkampf mit 8 × 1 km Laufen und acht Stationen dazwischen, zum Beispiel Schlitten schieben, Rudern und Ausfallschritte.</li>
      <li><strong>Ausdauer:</strong> Laufen, Gehen, Radfahren, Rudern oder Schwimmen.</li>
      <li><strong>Functional:</strong> Übungen für den ganzen Körper, oft als Zirkel mit wenig Pause.</li>
      <li><strong>Mobilität:</strong> Dehnen und beweglicher werden.</li>
    </ul>` },
  { id: 'kuerzel', name: 'Abkürzungen', sub: 'KH, LH, SZ, Wdh. und andere', more: ['rir', 'rpe'], html: `
    <ul>
      <li><strong>KH:</strong> Kurzhantel, für eine Hand.</li>
      <li><strong>LH:</strong> Langhantel, die lange Stange.</li>
      <li><strong>SZ:</strong> die gebogene Stange, angenehmer für die Handgelenke.</li>
      <li><strong>Wdh.:</strong> Wiederholungen.</li>
      <li><strong>4 × 8:</strong> 4 Sätze mit 8 Wiederholungen.</li>
      <li><strong>kcal:</strong> Kilokalorien, im Alltag sagt man Kalorien.</li>
      <li><strong>E, K, F:</strong> Eiweiß, Kohlenhydrate, Fett.</li>
      <li><strong>KW:</strong> Kalenderwoche.</li>
    </ul>` },
  { id: 'supersatz', name: 'Supersatz und Zirkel', sub: 'Übungen ohne Pause dazwischen', more: ['pause'], html: `
    <p><strong>Du machst einen Satz von Übung A1 und direkt danach einen von A2. Erst dann kommt die Pause.</strong></p>
    <p>Das spart Zeit. Am besten passen Übungen für verschiedene Muskeln zusammen, zum Beispiel Bizeps und Trizeps.</p>
    <p><strong>Ein Zirkel sind drei oder mehr Übungen hintereinander.</strong> Du machst von jeder einen Satz, das ist eine Runde. Erst dann kommt die Pause. So arbeitest du an Kraft und Ausdauer zugleich.</p>
    <p>Ist im Studio zu viel los, tipp im Training auf „Lieber Satz für Satz“. Dann machst du die Übungen ganz normal nacheinander.</p>` },
  { id: 'dropsatz', name: 'Dropsatz', sub: 'Mit weniger Gewicht weitermachen', more: ['rir'], html: `
    <p><strong>Nach dem letzten Satz nimmst du etwa 25 % weniger Gewicht und machst ohne Pause weiter, bis fast nichts mehr geht.</strong></p>
    <p>Das ist anstrengend und freiwillig. Die App bietet es nur in harten Wochen und bei kleinen Übungen an.</p>` },
  { id: 'maximalkraft', name: 'Geschätzte Maximalkraft', sub: 'Die Zahl mit dem ≈ in der Auswertung', more: ['rir'], html: `
    <p><strong>Das Gewicht, das du wahrscheinlich genau einmal schaffen würdest.</strong></p>
    <p>Die App rechnet es aus Gewicht, Wiederholungen und dem aus, was noch im Tank war. Du musst es nicht ausprobieren. So kannst du zum Beispiel 40 kg × 12 mit 45 kg × 8 vergleichen. Wichtig ist, dass die Zahl mit der Zeit steigt.</p>
    <p>Bei Klimmzügen, Dips und Liegestützen zählt dein Körpergewicht mit, denn das bewegst du auch. Trag dein Gewicht unter „Körper“ ein, dann stimmt die Zahl.</p>` },
  { id: 'volumen', name: 'Volumen', sub: 'Alles zusammen bewegt', more: ['satz'], html: `
    <p><strong>Gewicht mal Wiederholungen, über alle Sätze zusammengezählt.</strong></p>
    <p>3 Sätze mit 10 Wiederholungen und 40 kg sind 1.200 kg. Ein kleineres Volumen ist nicht automatisch schlechter, zum Beispiel wenn du schwerer und dafür kürzer trainierst.</p>` },
  // Nummer, Zeiten und Suche geprüft am 26.12.2026 auf essstoerungen.bioeg.de und bundesgesundheitsministerium.de
  { id: 'essen', name: 'Sorgen rund ums Essen', sub: 'Hier findest du Hilfe', more: [], html: `
    <p><strong>Drehen sich deine Gedanken ständig um Essen, Gewicht oder Kalorien? Damit bist du nicht allein, und es gibt Hilfe.</strong></p>
    <p>Beim Beratungstelefon Essstörungen redest du vertraulich, auf Wunsch anonym. Auch Eltern, Partner und Freunde können dort anrufen.</p>
    <p><a class="btn" href="tel:+49221892031">0221 892031 anrufen</a></p>
    <p class="small muted">Montag bis Donnerstag 10 bis 22 Uhr, Freitag bis Sonntag 10 bis 18 Uhr. Die Beratung ist kostenlos, du zahlst nur den Anruf ins Kölner Ortsnetz. Das Angebot kommt vom Bundesinstitut für Öffentliche Gesundheit.</p>
    <p><a class="btn" href="https://essstoerungen.bioeg.de/hilfe-finden/wie-finde-ich-beratung/datenbank-essstoerungen/" target="_blank" rel="noopener">Beratung in deiner Nähe suchen</a></p>
    <p>Kalorien zählen tut nicht jedem gut. Du kannst Satzbuch auch nur fürs Training nutzen.</p>` }
];
const termOf = (id) => TERMS.find((t) => t.id === id) || null;
const termBtn = (id, label) => `<button class="link term" type="button" data-act="term" data-id="${id}">${esc(label)}</button>`;

/* Blatt mit einem Begriff. Eigene Render-Funktion, damit im Training kein Eingabefeld neu gebaut wird. */
function openTerm(id) {
  const el = $('#termsheet'), t = termOf(id); if (!t) return;
  S.ui.term = id;
  el.hidden = false; syncSheetLock();
  el.innerHTML = `<div class="sheet-backdrop" data-act="term-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="term-title">
      ${sheetHead(esc(t.sub), esc(t.name), 'term-close', 'term-title')}
      <div class="sheet-body">${t.html}
        ${t.more.length ? `<div class="term-more"><span class="small muted">Passt dazu:</span>${t.more.map((m) => termBtn(m, termOf(m).name)).join('')}</div>` : ''}</div>
    </div>`;
  focusTo($('#term-title-close'));
}
function closeTerm() {
  const el = $('#termsheet'); if (el.hidden) return;
  el.hidden = true; el.innerHTML = ''; S.ui.term = null; syncSheetLock();
}
function viewTerms() {
  return `<section class="panel links">${TERMS.map((t) => `<button class="row-link term-row" type="button" data-act="term" data-id="${t.id}"><span><strong>${esc(t.name)}</strong><small>${esc(t.sub)}</small></span>${svgI('chev', 16)}</button>`).join('')}</section>
    <p class="small muted">${HEALTH_HINT}</p>`;
}

/* ---------- Hilfe im Training ---------- */
/* Maschinen und Hilfen, bei denen das Feld für Gewicht meist leer bleibt */
const FREE_WEIGHT = ['Klimmzüge (assistiert)', 'Hyperextensions', 'Beinheben am Dipbarren', 'Rope Pull', 'Laufband schieben (Motor aus)'];
/* Übung, die ohne Gewicht kaum Sinn ergibt. Unbekannte Übungen fragen nie nach. */
function needsWeight(name, mode) {
  if (mode === 'strecke') return isCarry(name) && CARRY_GROUPS.includes(exGroup(name));
  const e = (mode || 'kraft') === 'kraft' && catEntry(name);
  return !!(e && ['lh', 'kh', 'gym'].includes(e.e) && CAT.groups[e.g] && e.g !== 'cardio' && !FREE_WEIGHT.includes(e.n));
}
/* Soll beim Abhaken nach dem Gewicht gefragt werden? Nur beim ersten Mal und nur, wenn auch früher keins eingetragen war. */
function weightMissing(e, i) {
  const s = e.sets[i], asked = S.ui.noW || {};
  return !s.drop && s.w === '' && !setDefaults(e).w && !asked[e.id] && needsWeight(e.name, e.mode) && !(e.sug && e.sug.lastText) && !e.sets.some((x) => x.done);
}
function firstWeight(e, cur, mode) {
  if (ASSISTED.test(e.name)) {
    if (!cur || (e.sug && e.sug.lastText) || e.sets.some((s) => s.done)) return '';
    return `<p class="small muted">${BAND_HELP.test(e.name) ? 'Lass „Hilfe“ leer, denn ein Band hilft nicht in festen Kilo. Zähl nur die Wiederholungen. Wirst du stärker, nimm ein leichteres Band.' : bodyShare(e.name) ? 'Trag bei „Hilfe“ die Kilo ein, die am Gerät stehen. Mehr Hilfe macht es leichter. Wirst du stärker, schlägt die App weniger vor.' : 'Lass das Gewicht leer, denn hier ist es Hilfe. Zähl nur die Wiederholungen.'}</p>`;
  }
  if (e.sets.some((s) => s.w !== '' || s.done) || setDefaults(e).w || !needsWeight(e.name, mode) || (e.sug && e.sug.lastText)) return '';
  if ((S.ui.noW || {})[e.id]) return '<p class="w-ask" role="status"><strong>Welches Gewicht war es?</strong> Damit rechnet die App beim nächsten Mal. Ohne Gewicht trainiert? Dann hak einfach noch einmal ab.</p>';
  return cur ? `<p class="small muted">Erstes Mal bei dieser Übung? ${termBtn('gewicht', 'So findest du dein Gewicht')}</p>` : '';
}
function sessionIntro(p) {
  if (S.workouts.length || S.me.intro) return '';
  // Nur erklären, was in diesem Training auch vorkommt: beim Laufen gibt es kein Gewicht
  const rir = isRir(p), exs = S.active ? S.active.exercises : [], mode = (m) => exs.some((e) => (e.mode || 'kraft') === m), li = (t, x) => `<li><strong>${t}:</strong> ${x}</li>`;
  const kg = exs.some((e) => needsWeight(e.name, e.mode)), rest = exs.some((e) => e.sets.length > 1 && (e.target || e).rest), more = exs.length > 1 || exs.some((e) => e.sets.length > 1);
  const zeit = mode('zeit') ? li('Zeit', exs.some((e) => isStretch(e.name)) ? 'Trag ein, wie lange du gehalten hast. Es soll ziehen, aber nie weh tun.' : 'Trag ein, wie lange du durchgehalten hast.') : '', vorn = exs.length && exs[0].mode === 'zeit'; // was zuerst drankommt, steht oben
  return `<section class="panel intro"><h3>So funktioniert dein erstes Training</h3>
    <ol>${vorn ? zeit : ''}${kg ? li('Gewicht', `Das Feld ist leer, weil die App dich noch nicht kennt. ${termBtn('gewicht', 'So findest du es')}`) : mode('kraft') ? li('Gewicht', 'Bleibt leer, solange du nur mit deinem Körper trainierst.') : ''}
      ${mode('kraft') ? li('Wiederholungen', 'Trag ein, wie viele du geschafft hast.') : ''}
      ${exs.some((e) => e.mode === 'strecke' && !isCarry(e.name)) ? li('Strecke und Zeit', 'Trag danach ein, wie weit du warst und wie lange es gedauert hat.') : mode('strecke') ? li('Strecke', 'Trag ein, wie weit du gekommen bist.') : ''}
      ${vorn ? '' : zeit}
      ${exs.every((e) => isStretch(e.name)) ? '' : li(rir && mode('kraft') ? 'RIR' : 'RPE', `${rir && mode('kraft') ? 'Wie viele hättest du noch geschafft?' : 'Wie anstrengend war es? 10 heißt: Mehr ging nicht.'} ${termBtn(rir && mode('kraft') ? 'rir' : 'rpe', 'Einfach erklärt')}`)}
      ${rir && mode('kraft') && exs.some((e) => (e.mode || 'kraft') !== 'kraft' && !isStretch(e.name)) ? li('RPE', `Steht bei Übungen auf Zeit oder Strecke. Wie anstrengend war es von 1 bis 10? ${termBtn('rpe', 'Einfach erklärt')}`) : ''}
      ${li('Haken', (ssInfo(exs)[0] || {}).zirkel ? 'Satz fertig, es geht direkt zur nächsten Übung.' : rest ? 'Satz fertig, die Pause läuft los.' : more ? 'Fertig damit, es geht direkt weiter.' : 'Geschafft, fertig.')}</ol>
    <p class="small muted">Wie eine Übung geht, steht hinter den drei Punkten neben ihrem Namen.${exs.length > 1 && !exs.every((e) => isStretch(e.name)) ? ' Gerät besetzt? Mach erst eine andere Übung oder tausch sie dort für heute.' : ''}</p>
    <button class="btn" type="button" data-act="intro-off">Verstanden</button></section>`;
}

/* ---------- Rückmeldung ---------- */
function feedbackRow() {
  if (!SERVER.contact) return '';
  const url = `mailto:${SERVER.contact}?subject=${encodeURIComponent('Satzbuch: Rückmeldung')}&body=${encodeURIComponent(`Was ist dir aufgefallen?\n\n\n\nWo in der App war das?\n\n\n\nVersion ${APP_VERSION}${PAGES[S.ui.cameFrom] ? `, davor auf der Seite „${PAGES[S.ui.cameFrom].title}“` : ''}`)}`;
  return `<a class="row-link" href="${esc(url)}">${svgI('pen', 24)}<strong>Fehler oder Idee melden</strong>${svgI('chev', 16)}</a>
    <div class="mail-row"><p class="small muted">Öffnet sich kein Mail-Programm? Schreib an <span class="mail-adr">${esc(SERVER.contact)}</span></p><button class="btn sm" type="button" data-act="mail-copy">Kopieren</button></div>`;
}
