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
    </ul>
    <section><h4>Beispiel</h4><p>Im Plan steht „3 × 8–12 · RIR 2“. Du machst 3 Sätze mit 8 bis 12 Wiederholungen und hörst jeweils auf, wenn noch etwa 2 gehen würden.</p></section>
    <section><h4>So trägst du es ein</h4><p>Wähle nach dem Satz die Zahl, die sich richtig anfühlt. Am Anfang verschätzt man sich leicht, meistens geht noch etwas mehr als gedacht. Das wird mit der Zeit genauer.</p></section>
    <section><h4>Wofür ist das gut?</h4><p>Die App erkennt daran, ob das Gewicht passt, und schlägt dir beim nächsten Mal das richtige vor. Lässt du das Feld leer, schätzt sie.</p></section>` },
  { id: 'rpe', name: 'RPE', sub: 'Anstrengung von 1 bis 10', more: ['rir'], html: `
    <p><strong>RPE sagt, wie anstrengend es war. 10 heißt: Mehr ging nicht.</strong></p>
    <section><h4>Bei Kraftübungen</h4><p>RPE ist RIR andersherum. Ging noch eine Wiederholung, ist das RPE 9. Gingen noch zwei, ist es RPE 8.</p></section>
    <section><h4>Bei Ausdauer</h4></section>
    <ul class="term-scale">
      <li><b>5</b><span>Locker, du kannst dich gut unterhalten.</span></li>
      <li><b>7</b><span>Zügig, du sprichst nur noch kurze Sätze.</span></li>
      <li><b>9</b><span>Sehr hart, nur noch einzelne Wörter.</span></li>
    </ul>` },
  { id: 'gewicht', name: 'Das erste Gewicht finden', sub: 'Warum das Feld am Anfang leer ist', more: ['rir', 'aufwaermen'], html: `
    <p><strong>Beim ersten Mal kennt die App dich noch nicht, deshalb bleibt das Feld leer.</strong> So findest du dein Gewicht:</p>
    <ol>
      <li>Nimm ein Gewicht, das sich leicht anfühlt, und mach damit 8 bis 10 Wiederholungen.</li>
      <li>Geh Schritt für Schritt höher, bis es anstrengend wird. Mach dabei nur wenige Wiederholungen, damit du nicht müde wirst.</li>
      <li>Dein Gewicht passt, wenn du die Wiederholungen aus dem Plan schaffst und noch so viele übrig hättest, wie bei RIR steht.</li>
      <li>Trag es ein. Ab dem nächsten Mal macht dir die App einen Vorschlag.</li>
    </ol>
    <p>Im Zweifel lieber zu leicht als zu schwer. Merkst du im ersten Satz, dass es nicht passt, ändere es im zweiten.</p>
    <section><h4>Welche Zahl trage ich ein?</h4><ul>
      <li>Kurzhanteln: das Gewicht einer Hantel.</li>
      <li>Langhantel: Scheiben und Stange zusammen. Eine lange Stange wiegt meist 20 kg.</li>
      <li>Maschine: die Zahl, die am Gewicht steht.</li>
      <li>Nur dein Körper: Feld leer lassen.</li>
    </ul><p>Wichtig ist nur, dass du es immer gleich machst.</p></section>` },
  { id: 'satz', name: 'Satz und Wiederholung', sub: 'Was „3 × 8–12“ heißt', more: ['pause', 'rir'], html: `
    <p><strong>Eine Wiederholung ist eine ganze Bewegung, hoch und runter. Ein Satz sind mehrere davon ohne Pause.</strong></p>
    <p>„3 × 8–12“ heißt: 3 Sätze mit jeweils 8 bis 12 Wiederholungen. Zwischen den Sätzen machst du Pause.</p>
    <p>Schaffst du in allen Sätzen die obere Zahl, schlägt dir die App mehr Gewicht vor.</p>` },
  { id: 'pause', name: 'Pause', sub: 'Zwischen zwei Sätzen', more: ['supersatz'], html: `
    <p><strong>Die Pause läuft los, sobald du einen Satz abhakst.</strong> Unten siehst du, wie lange noch.</p>
    <p>Bei schweren Übungen für mehrere Muskeln ist sie länger, bei kleinen Übungen kürzer. Bist du noch außer Atem, warte ruhig etwas länger. Zu kurze Pausen kosten dich Wiederholungen im nächsten Satz.</p>` },
  { id: 'aufwaermen', name: 'Aufwärmsätze', sub: 'Vor der ersten schweren Übung', more: ['gewicht'], html: `
    <p><strong>Leichte Sätze, mit denen du dich an dein Gewicht herantastest.</strong></p>
    <p>Mach vor der ersten schweren Übung 2 bis 3 davon, zum Beispiel mit etwa der Hälfte und dann mit drei Vierteln deines Gewichts. Sie sollen dich nicht müde machen.</p>
    <p>Die Sätze in deinem Plan sind die richtigen Arbeitssätze. Aufwärmsätze musst du nicht eintragen.</p>` },
  { id: 'deload', name: 'Deload', sub: 'Die leichte Woche', more: ['zyklus'], html: `
    <p><strong>Eine Woche, in der du bewusst leichter trainierst, damit du dich erholst.</strong></p>
    <p>Du machst die gleichen Übungen an den gleichen Tagen, aber nur etwa halb so viele Sätze und rund 10 % weniger Gewicht. Nie bis ans Limit.</p>
    <p>Die App plant das von selbst ein und sagt dir vorher Bescheid. In der Auswertung zählt diese Woche nicht als Rückschritt.</p>` },
  { id: 'zyklus', name: 'Zyklus', sub: 'Mehrere Wochen, die zusammengehören', more: ['deload', 'rir'], html: `
    <p><strong>Ein Zyklus sind mehrere Wochen Training, die aufeinander aufbauen.</strong></p>
    <p>Am Anfang lässt du mehr im Tank, später gehst du näher ans Limit. Bei vielen Plänen ist die letzte Woche ein Deload. Danach beginnt der nächste Zyklus, und du steigerst dich weiter.</p>
    <p>Der erste Zyklus ist bewusst leichter, damit du die Übungen und Gewichte kennenlernst. Ab dem zweiten wird es härter. Wie hart, stellst du beim Plan unter „Bearbeiten“ und „Plan-Einstellungen“ ein.</p>` },
  { id: 'supersatz', name: 'Supersatz', sub: 'Zwei Übungen ohne Pause', more: ['pause'], html: `
    <p><strong>Du machst einen Satz von Übung A1 und direkt danach einen von A2. Erst dann kommt die Pause.</strong></p>
    <p>Das spart Zeit. Am besten passen Übungen für verschiedene Muskeln zusammen, zum Beispiel Bizeps und Trizeps.</p>` },
  { id: 'dropsatz', name: 'Dropsatz', sub: 'Mit weniger Gewicht weitermachen', more: ['rir'], html: `
    <p><strong>Nach dem letzten Satz nimmst du etwa 25 % weniger Gewicht und machst ohne Pause weiter, bis kurz vor dem Limit.</strong></p>
    <p>Das ist anstrengend und freiwillig. Die App bietet es nur in harten Wochen und bei kleinen Übungen an.</p>` },
  { id: 'maximalkraft', name: 'Geschätzte Maximalkraft', sub: 'Die Zahl mit dem ≈ in der Auswertung', more: ['rir'], html: `
    <p><strong>Das Gewicht, das du wahrscheinlich genau einmal schaffen würdest.</strong></p>
    <p>Die App rechnet es aus Gewicht und Wiederholungen aus, du musst es nicht ausprobieren. So kannst du zum Beispiel 40 kg × 12 mit 45 kg × 8 vergleichen. Wichtig ist, dass die Zahl mit der Zeit steigt.</p>` },
  { id: 'volumen', name: 'Volumen', sub: 'Alles zusammen bewegt', more: ['satz'], html: `
    <p><strong>Gewicht mal Wiederholungen, über alle Sätze zusammengezählt.</strong></p>
    <p>3 Sätze mit 10 Wiederholungen und 40 kg sind 1.200 kg. Ein kleineres Volumen ist nicht automatisch schlechter, zum Beispiel wenn du schwerer und dafür kürzer trainierst.</p>` }
];
const termOf = (id) => TERMS.find((t) => t.id === id) || null;
const termBtn = (id, label) => `<button class="link term" type="button" data-act="term" data-id="${id}">${esc(label)}</button>`;

/* Blatt mit einem Begriff. Eigene Render-Funktion, damit im Training kein Eingabefeld neu gebaut wird. */
let termFrom = null;
function openTerm(id, from) {
  const el = $('#termsheet'), t = termOf(id); if (!t) return;
  if (el.hidden) termFrom = from || null;
  S.ui.term = id;
  el.hidden = false; syncSheetLock();
  el.innerHTML = `<div class="sheet-backdrop" data-act="term-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="term-title">
      ${sheetHead(esc(t.sub), esc(t.name), 'term-close', 'term-title')}
      <div class="sheet-body">${t.html}
        ${t.more.length ? `<div class="term-more"><span class="small muted">Passt dazu:</span>${t.more.map((m) => termBtn(m, termOf(m).name)).join('')}</div>` : ''}</div>
    </div>`;
  const c = $('#term-title-close'); if (c) c.focus({ preventScroll: true });
}
function closeTerm() {
  const el = $('#termsheet'); if (el.hidden) return;
  el.hidden = true; el.innerHTML = ''; S.ui.term = null; syncSheetLock();
  if (termFrom && termFrom.isConnected) termFrom.focus({ preventScroll: true });
  termFrom = null;
}
function viewTerms() {
  return `<section class="panel links">${TERMS.map((t) => `<button class="row-link term-row" type="button" data-act="term" data-id="${t.id}"><span><strong>${esc(t.name)}</strong><small>${esc(t.sub)}</small></span>${svgI('chev', 16)}</button>`).join('')}</section>`;
}

/* ---------- Hilfe im Training ---------- */
/* Maschinen und Hilfen, bei denen das Feld für Gewicht meist leer bleibt */
const FREE_WEIGHT = ['Klimmzüge (assistiert)', 'Hyperextensions', 'Beinheben am Dipbarren', 'Rope Pull', 'Laufband schieben (Motor aus)'];
/* Übung, die ohne Gewicht kaum Sinn ergibt. Unbekannte Übungen fragen nie nach. */
function needsWeight(name, mode) {
  const e = (mode || 'kraft') === 'kraft' && catEntry(name);
  return !!(e && ['lh', 'kh', 'gym'].includes(e.e) && CAT.groups[e.g] && e.g !== 'cardio' && !FREE_WEIGHT.includes(e.n));
}
/* Soll beim Abhaken nach dem Gewicht gefragt werden? Nur beim ersten Mal und nur, wenn auch früher keins eingetragen war. */
function weightMissing(e, i) {
  const s = e.sets[i], asked = S.ui.noW || {};
  return !s.drop && s.w === '' && !setDefaults(e).w && !asked[e.id] && needsWeight(e.name, e.mode) && !(e.sug && e.sug.lastText) && !e.sets.some((x) => x.done);
}
function firstWeight(e, cur, mode) {
  if (ASSISTED.test(e.name)) return cur ? '<p class="small muted">Lass das Gewicht leer, denn hier ist es Hilfe. Schreib sie in deine Notiz und zähl nur die Wiederholungen.</p>' : '';
  if (e.sets.some((s) => s.w !== '' || s.done) || setDefaults(e).w || !needsWeight(e.name, mode) || (e.sug && e.sug.lastText)) return '';
  if ((S.ui.noW || {})[e.id]) return '<p class="w-ask" role="status"><strong>Welches Gewicht war es?</strong> Damit rechnet die App beim nächsten Mal. Ohne Gewicht trainiert? Dann hak einfach noch einmal ab.</p>';
  return cur ? `<p class="small muted">Erstes Mal bei dieser Übung? ${termBtn('gewicht', 'So findest du dein Gewicht')}</p>` : '';
}
function sessionIntro(p) {
  if (S.workouts.length || S.ui.introOff) return '';
  const rir = isRir(p);
  return `<section class="panel intro"><h3>So funktioniert dein erstes Training</h3>
    <ol><li><strong>Gewicht:</strong> Das Feld ist leer, weil die App dich noch nicht kennt. ${termBtn('gewicht', 'So findest du es')}</li>
      <li><strong>Wiederholungen:</strong> Trag ein, wie viele du geschafft hast.</li>
      <li><strong>${rir ? 'RIR' : 'RPE'}:</strong> ${rir ? 'Wie viele hättest du noch geschafft?' : 'Wie anstrengend war es?'} ${termBtn(rir ? 'rir' : 'rpe', 'Einfach erklärt')}</li>
      <li><strong>Haken:</strong> Satz fertig, die Pause läuft los.</li></ol>
    <p class="small muted">Wie eine Übung geht, steht hinter den drei Punkten neben ihrem Namen.</p>
    <button class="btn" type="button" data-act="intro-off">Verstanden</button></section>`;
}

/* ---------- Rückmeldung ---------- */
function feedbackRow() {
  if (!SERVER.contact) return '';
  const url = `mailto:${SERVER.contact}?subject=${encodeURIComponent('Satzbuch: Rückmeldung')}&body=${encodeURIComponent(`Was ist dir aufgefallen?\n\n\n\nWo in der App war das?\n\n\n\nVersion ${APP_VERSION}`)}`;
  return `<a class="row-link" href="${esc(url)}">${svgI('pen', 24)}<strong>Fehler oder Idee melden</strong>${svgI('chev', 16)}</a>`;
}
