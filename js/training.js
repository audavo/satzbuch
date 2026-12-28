/* Satzbuch training: plans, cycle logic, sessions, exercise sheet, feedback and progress. */
'use strict';

const EXAMPLE_PLAN = {
  name: 'Ganzkörper 3×', type: 'bodybuilding', summary: 'Dreimal pro Woche der ganze Körper mit den wichtigsten Grundübungen. Gut als Start, bis du deinen eigenen Plan hast.',
  progression: 'Doppelte Progression: Erreichst du in allen Sätzen das obere Ende der Wiederholungen, steigerst du beim nächsten Mal das Gewicht.',
  weeks: 6,
  days: [
    { name: 'Tag A', focus: 'Ganzkörper, Schwerpunkt Kniebeuge & Drücken', exercises: [
      { name: 'Kniebeuge (Langhantel)', sets: 3, reps: '8-10', rpe: 8, rest: 150, notes: 'Etwa schulterbreit stehen, Knie zeigen in Richtung der Zehen, Brust bleibt oben.' },
      { name: 'Bankdrücken (Langhantel)', sets: 3, reps: '8-10', rpe: 8, rest: 150 },
      { name: 'Enges Kabelrudern', sets: 3, reps: '8-12', rpe: 8, rest: 120 },
      { name: 'Beinbeuger sitzend', sets: 2, reps: '10-15', rpe: 8, rest: 75 },
      { name: 'Seitheben (Kurzhantel)', sets: 3, reps: '12-15', rpe: 9, rest: 60 },
      { name: 'Unterarmstütz (Plank)', sets: 3, reps: '30-45 s', rpe: 7, rest: 60, mode: 'zeit' } ] },
    { name: 'Tag B', focus: 'Ganzkörper, Schwerpunkt Hüfte & Ziehen', exercises: [
      { name: 'Rumänisches Kreuzheben KH', sets: 3, reps: '8-12', rpe: 8, rest: 120, notes: 'Hüfte weit nach hinten schieben, Rücken gerade.' },
      { name: 'Schulterdrücken (Kurzhantel)', sets: 3, reps: '8-10', rpe: 8, rest: 120 },
      { name: 'Latzug', sets: 3, reps: '8-12', rpe: 8, rest: 90 },
      { name: 'Ausfallschritte (Kurzhantel)', sets: 3, reps: '10-12', rpe: 8, rest: 90, notes: 'Wiederholungen pro Bein.' },
      { name: 'Bizepscurls (Kurzhantel)', sets: 2, reps: '10-12', rpe: 9, rest: 60 },
      { name: 'Trizepsdrücken am Kabel', sets: 2, reps: '10-12', rpe: 9, rest: 60 } ] },
    { name: 'Tag C', focus: 'Ganzkörper, Schwerpunkt Beine & Oberkörper-Volumen', exercises: [
      { name: 'Beinpresse', sets: 3, reps: '10-12', rpe: 8, rest: 120 },
      { name: 'Schrägbankdrücken (Kurzhantel)', sets: 3, reps: '8-10', rpe: 8, rest: 120 },
      { name: 'Klimmzüge (assistiert)', sets: 3, reps: '6-10', rpe: 8, rest: 120 },
      { name: 'Hip Thrust', sets: 3, reps: '8-12', rpe: 8, rest: 90 },
      { name: 'Face Pulls', sets: 3, reps: '12-15', rpe: 8, rest: 60 },
      { name: 'Bauchmaschine', sets: 3, reps: '10-15', rpe: 8, rest: 60 } ] }
  ]
};

/* ---------- plan generation via Claude ---------- */
const JSON_SHAPE = '{"name":"Push/Pull/Beine A/B","summary":"2-3 Sätze, worum es im Plan geht","weeks":8,"progression":"1-2 Sätze, wie gesteigert wird und wann Deload ist","scale":"rir","rir":[3,3,2,2,"0-1","0-1","D"],"repeat":true,"days":[{"name":"Push A","week":"A","focus":"Brust, Schultern, Trizeps","exercises":[{"name":"Schrägbankdrücken (Kurzhantel)","mode":"kraft","sets":3,"reps":"6-8","rpe":8,"rest":150,"ss":false,"notes":"kurzer Hinweis oder leer"}]}]}';
const RULES_SHARED = [
  '- "mode" je Übung: "kraft" für Gewicht × Wiederholungen, "zeit" für Übungen auf Zeit (z. B. Plank, "reps": "45 s"), "strecke" für Laufen, Rudern, Rad, SkiErg, Sled, Farmers Carry usw. mit der Strecke in "reps" (z. B. "1000 m" oder "5 km").',
  '- Supersätze als zwei aufeinanderfolgende Übungen: die erste bekommt "ss": true, beide einen Hinweis in "notes". Sonst "ss": false.',
  '- Intensitätstechniken wie Dropset, Myo-Reps oder Rest-Pause gehören in "notes". Tempo- oder Pulsvorgaben (z. B. "Zone 2", "Pace 5:30 /km") ebenfalls.',
  '- Pausen ("rest", Sekunden): schwere Grundübungen 150-180, Maschinen und Kabel 90-120, Isolation 60-75, Intervalle = Trab- oder Gehpause.',
  '- Legt der Plan die Intensität pro Woche fest (z. B. Wiederholungen im Tank / RIR), setze "scale": "rir" und "rir" als Array mit einem Eintrag pro Woche: Zahl, Bereich wie "0-1" oder "D" für eine Deload-Woche. Beginnt der Zyklus danach von vorn, "repeat": true. Sonst "scale": "rpe", "rir": [] und "repeat": false.'
];

// Die App baut das Gerüst nach festen Regeln (js/planrules.js). Claude prüft es nur und passt es bei Beschwerden an.
// So ergeben gleiche Angaben immer (nahezu) denselben Plan.
function genPrompt(f) {
  const t = typeOf(f.type), goal = labelOf(t.goals, f.goal);
  const strength = ['bodybuilding', 'kraft', 'functional'].includes(f.type);
  const special = !!(str(f.limits) || str(f.notes)), care = careList(f.type).filter((c) => (f.care || []).includes(c.id)).map((c) => c.label).join(', ');
  return [
    'Du bist erfahrener Sportwissenschaftler und Coach. Die App hat aus den Angaben der Person nach festen Regeln bereits einen Trainingsplan erstellt (Entwurf unten). Deine Aufgabe: den Entwurf prüfen und nur so wenig wie nötig anpassen, damit gleiche Angaben immer zum gleichen Plan führen.',
    '',
    'Angaben der Person:',
    '- Trainingsart: ' + t.label,
    '- Ziel: ' + goal,
    '- Trainingserfahrung: ' + labelOf(LEVELS, baseLevel(f)) + (f.did === 'nie' ? ' (hat diesen Sport noch nie gemacht)' : ''),
    '- Trainingstage pro Woche: ' + f.days + ', etwa ' + f.minutes + ' Minuten pro Einheit',
    f.type === 'ausdauer' ? '- Sportarten: ' + (f.sports.length ? f.sports.join(', ') : 'Laufen') : f.type !== 'mobility' ? '- Trainingsort / Equipment: ' + labelOf(EQUIP, f.equipment) : false,
    strength ? '- Schwerpunkte: ' + (f.focus.length ? f.focus.join(', ') : 'keine besonderen') : false,
    f.eventAt ? '- Wettkampf / Zieltermin: ' + f.eventAt + ' (die Wochenzahl im Entwurf passt schon dazu)' : false,
    care ? '- Darauf nimmt der Entwurf schon Rücksicht: ' + care : false,
    '- Beschwerden / Einschränkungen: ' + (str(f.limits) || 'keine weiteren angegeben'),
    '- Weitere Infos: ' + (str(f.notes) || 'keine'),
    '',
    'Regeln:',
    '- Übernimm "name", Trainingstage, deren Reihenfolge und Namen, Sätze, Wiederholungen, RPE, Pausen, "weeks", "scale", "rir" und "repeat" genau so.',
    special
      ? '- Ändere eine Übung nur, wenn sie wegen der Beschwerden oder der weiteren Infos nicht passt. Nimm dann die erste passende Übung aus ihrer "alt"-Liste; nur wenn keine passt, eine ähnliche gängige Übung. Sätze und Wiederholungen darfst du nur ändern, wenn die Beschwerden es erfordern.'
      : '- Es gibt keine Beschwerden und keine weiteren Infos: Ändere keine Übung.',
    '- "summary" und "progression" übernehmen. Hast du etwas geändert, hänge an "summary" einen kurzen Satz an, was und warum.',
    '- "notes": vorhandene Hinweise übernehmen. Bei geänderten Übungen oder wegen Beschwerden darfst du einen kurzen Hinweis ergänzen, sonst leer lassen.',
    '- Lass das Feld "alt" in deiner Antwort weg.',
    '',
    'Antworte nur mit dem fertigen JSON in der Form des Entwurfs (ohne "alt"), ohne weiteren Text.',
    '',
    'Entwurf:',
    skeletonJSON(buildSkeleton(f))
  ].filter((l) => l !== false).join('\n');
}
function importPrompt(text, type) {
  return [
    'Wandle den folgenden Trainingsplan in strukturiertes JSON um. Trainingsart: ' + typeOf(type).label + '.',
    'Übernimm Trainingstage, Übungen, Sätze und Wiederholungen so genau wie möglich. Ändere nichts am Inhalt.',
    'Fehlt die Intensität, schätze "rpe" (5 bis 10): Grundübungen 8, Isolationsübungen 9, lockere Ausdauer 6.',
    '- A/B-Wochen oder A/B-Varianten (z. B. "Push A" und "Push B"): übernimm ALLE Tage beider Wochen, setze "week" auf "A" bzw. "B" und sortiere erst alle A-Tage, dann alle B-Tage. Ohne solche Varianten "week": "".',
    ...RULES_SHARED,
    'Gibt der Plan mehrere Phasen mit unterschiedlichen Übungen an, nimm die aktuelle Phase als Trainingstage und beschreibe den Rest kurz in "progression".',
    '"reps" als Text: Bereich wie "8-10", Zahl wie "5", Zeit wie "30 s" oder Strecke wie "1000 m".',
    '',
    'Antworte nur mit JSON in genau dieser Form, ohne weiteren Text:',
    JSON_SHAPE,
    '',
    'Der Plan:',
    '"""',
    text.slice(0, 40000),
    '"""'
  ].join('\n');
}

/* Plan aus einfachem Text lesen, ohne Claude: eine Übung pro Zeile, zum Beispiel „Bankdrücken 4×6–8“, „3 x 12 Seitheben“ oder „Laufen 5 km“.
   Zeilen ohne Sätze, auf die eine Übung folgt, werden Trainingstage. unknown = Übungen, die nicht im Katalog stehen.
   Jeder Satz darf sein eigenes Ziel haben (12/10/8), „A1“ und „A2“ davor sind ein Supersatz, „60 kg“ wird das Startgewicht. planText() schreibt genau so, dass es hier wieder lesbar ist */
const PLAN_UNIT = '(?:\\s*(sekunden|sek|sec|s|minuten|min|km|meter|m|wdhl?|wiederholungen|reps?)\\b\\.?)?', PLAN_RANGE = '\\d{1,4}(?:[.,]\\d{1,2})?(?:\\s*-\\s*\\d{1,4})?';
const PLAN_DAY = /^(tag|day|einheit|workout|training|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr|sa|so|push|pull|legs?|beine?|oberk(ö|oe)rper|unterk(ö|oe)rper|ganzk(ö|oe)rper|upper|lower|full.?body|brust|r(ü|ue)cken|schultern?|arme|torso|cardio)(?![a-zäöüß])/i;
function planLine(raw) {
  let t = asMinutes(String(raw).replace(/[×✕✖*]/g, 'x').replace(/[–—‒−]/g, '-')).replace(/\s+/g, ' ').replace(/^\s*(?:[-•·▪◦]|\d{1,2}[.)](?!\d))\s*/, '').trim();
  const notes = [], ex = { sets: 3, reps: '', rpe: null, rest: null, kg: 0, pair: '', unit: '' }, cut = (re, fn) => { const m = t.match(re); if (m) { fn(m); t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(); } return !!m; };
  const n = (v) => Number(String(v).replace(',', '.'));
  cut(/^([a-h])\s?[1-9]\s*[.):-]?\s+(?=\D)/i, (m) => { ex.pair = m[1].toUpperCase(); });
  cut(/\bbleibt gleich\b/i, () => { ex.keep = true; }); cut(/\bohne pause\b/i, () => { ex.rest = 0; });
  cut(/\(\s*zuletzt[^)]*\)/i, () => {}); // Gewichte aus einem geteilten Plan sind die von jemand anderem
  cut(/\(?@?\s*RIR\s*:?\s*(\d(?:[.,]\d)?)(?:\s*-\s*(\d(?:[.,]\d)?))?\)?/i, (m) => { ex.unit = 'rir'; ex.rpe = 10 - (m[2] ? (n(m[1]) + n(m[2])) / 2 : n(m[1])); }) || cut(/\(?(\d(?:[.,]\d)?)(?:\s*-\s*(\d(?:[.,]\d)?))?\s*(?:RIR|im tank)\)?/i, (m) => { ex.unit = 'rir'; ex.rpe = 10 - (m[2] ? (n(m[1]) + n(m[2])) / 2 : n(m[1])); });
  cut(/\(?(?:RPE\s*:?|@)\s*(\d{1,2}(?:[.,]5)?)(?![\d.,]*\s*(?:kg|%))\)?/i, (m) => { ex.unit = 'rpe'; ex.rpe = n(m[1]); });
  // Tempo und Dropsatz gehören in den Hinweis, sonst hielte die App „3-1-1“ für Wiederholungen
  cut(/\(?\btempo\s*:?\s*\d(?:[-/x.]?\d){2,3}\b\)?/i, (m) => { notes.push(m[0].replace(/[()]/g, '').trim()); });
  cut(/\s\(?\+?\s*(?:mit\s+)?drop(?:satz|sätze|sätzen|sets?|s)?\b(?:\s*\d{1,3}(?:\s*-\s*\d{1,3})?(?!\s*(?:x|\d)))?\)?/i, (m) => { notes.push(m[0].replace(/[()+]/g, '').trim()); });
  cut(/\(?\b(?:pause|rest|p)\s*:?\s*(\d{1,3})(?::(\d\d))?\s*(sekunden|sek|sec|s|minuten|min|m|'|")?(?![a-z])\)?/i, (m) => { const v = n(m[1]); ex.rest = m[2] ? v * 60 + n(m[2]) : /^m|'/.test(m[3] || '') || (!m[3] && v < 10) ? v * 60 : v; }) || cut(/\(?(\d{1,3})\s*(sekunden|sek|sec|s|minuten|min)\s*(?:pause|rest)\)?/i, (m) => { ex.rest = /^m/i.test(m[2]) ? n(m[1]) * 60 : n(m[1]); });
  // Mehrere Gewichte (40/45/50 kg) stehen im Hinweis, ein einzelnes ist das Startgewicht. „2 x 20 kg“ hinter den Sätzen heißt zwei Hanteln
  cut(/\(?\d{1,3}(?:[.,]\d{1,2})?(?:\s*[/-]\s*\d{1,3}(?:[.,]\d{1,2})?){2,}\s*kg\b\)?/i, (m) => { notes.push(m[0].replace(/[()]/g, '').trim()); })
    || cut(/\(?(?:(?:mit|bei|à|je|@)\s*)?(?:2\s*x\s*(?=\d{1,3}(?:[.,]\d{1,2})?\s*kg))?(\d{1,3}(?:[.,]\d{1,2})?)\s*kg\b\)?/i, (m) => { ex.kg = n(m[1]); });
  const unit = (u) => { const k = String(u || '').toLowerCase(); return !k || /^(w|r)/.test(k) ? '' : /^s/.test(k) ? ' s' : /^mi/.test(k) ? ' min' : k === 'km' ? ' km' : ' m'; };
  // „90/90 Hüftmobilisation: 2 × 45 s“: Zahlen vor dem Doppelpunkt gehören zum Namen
  const own = t.match(/^([^:]{2,80}):\s*(?=\d)/); if (own) t = t.slice(own[0].length);
  // Erst je Satz ein Ziel: „12/10/8“, „3 x 12, 10, 8“, „12-10-8“
  let hit = cut(/(?:\d{1,2}\s*(?:x|(?:sätze|saetze|satz|sets?)\s*(?:x|à|a|mit|zu|je|of|:|,)?)\s*)?(\d{1,3}(?:\s*\/\s*\d{1,3}){2,}|\d{1,3}(?:\s*-\s*\d{1,3}){2,}|\d{1,3}(?:\s*,\s*\d{1,3}){2,})(?![\d.,]*\s*(?:kg|km|m|s|sek|min)\b)(?:\s*(?:wdhl?|wiederholungen|reps?)\b\.?)?/i, (m) => { const l = m[1].split(/\D+/).map(Number).filter(Boolean); ex.sets = l.length; ex.reps = l.some((v) => v !== l[0]) ? l.join('/') : String(l[0]); });
  if (!hit) hit = cut(/(\d{1,2})\s*x\s*(\d{1,3})\s*\/\s*(\d{1,3})(?![\d.,/]*\s*(?:kg|km|m|s|sek|min)\b)/i, (m) => { ex.sets = n(m[1]); ex.reps = ex.sets === 2 && m[2] !== m[3] ? `${m[2]}/${m[3]}` : `${Math.min(m[2], m[3])}-${Math.max(m[2], m[3])}`; });
  if (!hit) hit = cut(/(?:^|\s)([89]|[1-3]\d)\s*\/\s*(\d{1,2})(?![\d.,/]*\s*(?:kg|km|m|s|sek|min)\b)/i, (m) => { ex.sets = 2; ex.reps = m[1] === m[2] ? m[1] : `${m[1]}/${m[2]}`; }); // „10/8“ sind zwei Sätze, „3/10“ drei mal zehn
  if (!hit) hit = cut(new RegExp(`(\\d{1,2})\\s*(?:x|/|(?:sätze|saetze|satz|sets?)\\s*(?:x|à|a|mit|zu|je|of|,)?)\\s*(${PLAN_RANGE}|max|amrap)${PLAN_UNIT}(?:\\s*(?:pro|je|\\/)\\s*(?:seite|bein|arm))?`, 'i'), (m) => { ex.sets = n(m[1]); ex.reps = /max|amrap/i.test(m[2]) ? 'max' : m[2].replace(/\s/g, '') + unit(m[3]); });
  if (!hit) hit = cut(new RegExp(`(${PLAN_RANGE})\\s*(km|meter|m|minuten|min|sekunden|sek|s)\\b`, 'i'), (m) => { ex.sets = 1; ex.reps = m[1].replace(/\s/g, '') + unit(m[2]); });
  if (!hit) hit = cut(new RegExp(`(?:^|\\s)(${PLAN_RANGE})\\s*(?:wdhl?|wiederholungen|reps?)\\b\\.?`, 'i'), (m) => { ex.reps = m[1].replace(/\s/g, ''); });
  const tidy = (x) => x.replace(/^[\s:,;.|/@-]+|[\s:,;|/@-]+$/g, '');
  if (own) t = `${own[1]} ${tidy(t)}`;
  if (!hit) { const m = tidy(t).match(/^(.*\D)\s(\d{1,2}(?:-\d{1,2})?)$/); if (m && parseRange(m[2]).lo > 4 && catEntry(tidy(m[1]))) { hit = ex.loose = true; ex.reps = m[2]; t = m[1]; } } // „Klimmzüge 8“, aber nicht „Bankdrücken 1“
  const all = catEntry(tidy(t)), bare = catEntry(tidy(t.replace(/\([^()]*\)\s*$/, ''))); // Klammer behalten, wenn sie zum Namen gehört
  if (!all || (all === bare && sameKey(all.n) !== sameKey(tidy(t)))) cut(/\(([^()]{2,200})\)\s*$/, (m) => { if (/^(kh|lh|sz|kurzhantel|langhantel|kabel|maschine|assistiert|plank)/i.test(m[1])) t += ` (${m[1]})`; else notes.push(m[1]); });
  ex.name = tidy(t).slice(0, 80); ex.notes = notes.join(', ').slice(0, 200);
  return Object.assign(ex, { hit });
}
/* „3 × max“: so viele, wie sauber gehen. Gespeichert wird der übliche Bereich, dann schlägt die App jedes Mal etwas mehr vor als zuletzt */
const MAX_NOTE = 'So viele Wiederholungen, wie sauber gehen.', maxReps = (name) => (KG_REPS[(catEntry(name) || {}).n] || [])[lvlIdx(liftLevel())] || '8-15';
const maxNote = (x) => (str(x).includes(MAX_NOTE) ? str(x) : [MAX_NOTE, str(x)].filter(Boolean).join(' '));
function parsePlanText(text, type) {
  const lines = String(text || '').split(/\r?\n/).map((raw) => ({ raw: raw.trim(), x: planLine(raw) })).filter((l) => l.raw && /[a-zäöü]/i.test(l.raw)), days = [], unknown = [];
  let day = null, title = '', week = '', tank = null, flat = 0, len = 0, unit = '', units = { rir: 0, rpe: 0 };
  lines.forEach((l, i) => {
    const at = (re) => l.raw.match(re), plan = at(/^plan\s*:\s*(.{2,60})/i), art = at(/^art\s*:\s*(.+)$/i), way = at(/^ablauf\s*:\s*(.+)$/i), wks = at(/^länge\s*:\s*(\d{1,2})\s*wochen?(?:,\s*leicht in woche\s*(.+))?$/i), wk = at(/^(?:woche\s+([a-d])|jede woche)\s*:?$/i), rir = at(/^(im tank|rir|rpe) pro woche\s*:\s*(.+)$/i), note = at(/^hinweis\s*:\s*(.+)$/i), nr = at(/^tag\s*\d{1,2}\s*:\s*(\S.{0,59})$/i);
    if (plan && !day) { title = plan[1].trim(); return; }
    if (art && !day) { const x = TYPES.find((y) => sameKey(y.label) === sameKey(art[1]) || y.id === sameKey(art[1])); if (x) type = x.id; return; }
    if (way) { flat = /gleich/i.test(way[1]) ? 2 : 1; return; }
    if (wks) { len = Math.max(1, +wks[1]); const dl = (wks[2] || '').split(/\D+/).map(Number); tank = Array.from({ length: len }, (_, k) => (dl.includes(k + 1) ? 'D' : null)); return; }
    if (wk) { week = (wk[1] || '').toUpperCase(); return; }
    if (note) { const e = day && day.exercises[day.exercises.length - 1]; if (e) e.notes = [e.notes, note[1].trim()].filter(Boolean).join(', ').slice(0, 300); return; }
    const one = at(/^((?:tag|day|einheit|workout|training)\s*\d{0,2}|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch|mo|di|mi|do|fr|sa|so)\s*:\s*(\S.*)$/i), first = one && planLine(one[2]);
    if (first && first.hit && !first.loose && catEntry(first.name)) { day = { name: one[1], week, exercises: [] }; days.push(day); l = { raw: l.raw, x: first }; } // „Montag: Laufen 5 km“
    else if (l.x.name.length < 2 && l.x.rest != null) { const e = day && day.exercises[day.exercises.length - 1]; if (e) e.rest = l.x.rest; return; } // „Pause: 90 s“ unter der Übung
    else if (nr) { day = { name: nr[1].replace(/[:\s]+$/, ''), week, exercises: [] }; days.push(day); return; }
    if (rir) { // „3, 2, 1-2, D“, auch mit Leerzeichen oder „/“ getrennt. „2,5“ bleibt eine Zahl, sobald etwas anderes trennt
      const s = rir[2].trim().replace(/\s*[-–—]\s*/g, '-'), sep = /[;·/|]|,\s/.test(s) ? /\s*(?:[;·/|]|,\s)\s*/ : /\s/.test(s) ? /\s+/ : /,/;
      unit = /rpe/i.test(rir[1]) ? 'rpe' : 'rir'; tank = s.split(sep).map((v) => v.replace(/^d.*/i, 'D')).map((v) => (unit === 'rpe' ? swapScale(v) : v)).filter((v) => parseRir(v)).map((v) => (/^\d+$/.test(v) ? +v : v)); return;
    }
    const known = catEntry(l.x.name) || exGroup(l.x.name), next = lines[i + 1], head = l.raw.replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/[:\s]+$/, '');
    if (!l.x.hit && (PLAN_DAY.test(head) || /:$|^#/.test(l.raw) || (!known && next && next.x.hit))) { day = { name: head.slice(0, 60), week, exercises: [] }; days.push(day); return; }
    if (!l.x.hit && !known) { if (!day && !title) title = head.slice(0, 60); return; } // Überschrift oder Bemerkung
    if (l.x.name.length < 2) return;
    if (!day) { day = { name: 'Tag 1', week, exercises: [] }; days.push(day); }
    const x = l.x; if (/^rudern$/i.test(x.name) && timeOrDist(x.reps)) x.name = 'Rudergerät'; // mit Zeit oder Strecke ist das Gerät gemeint, sonst die Kraftübung
    const iso = (catEntry(x.name) || {}).i, m = detectMode(x.name, x.reps), run = m === 'strecke' || (m === 'zeit' && ENDURANCE_GROUPS.includes(exGroup(x.name)));
    if (!known) unknown.push(x.name);
    if (!x.hit && !x.reps && exKind(x.name)) x.sets = 1; // nur „Laufen“ oder „Fußball“: einmal am Stück
    if (x.unit) units[x.unit]++;
    if (m === 'strecke' && /^[\d.,-]+$/.test(x.reps)) x.reps = repsFor({ name: x.name, mode: m, reps: '' }, x.reps) || x.reps; // „Laufen 1x5“ sind 5 km, „Rudergerät 4x500“ sind 500 m
    if (x.reps === 'max') { x.reps = maxReps(x.name); x.notes = maxNote(x.notes); if (x.rpe == null) x.rpe = 9; }
    day.exercises.push({ name: x.name, sets: Math.min(20, Math.max(1, x.sets)), reps: x.reps || usualReps(x.name, m) || '10-12', rpe: x.rpe == null ? (run && x.sets < 2 ? 6 : 8) : Math.min(10, Math.max(5, x.rpe)), rest: x.rest == null ? (run ? (x.sets > 1 ? 90 : 0) : m === 'zeit' ? 60 : iso ? 75 : 120) : x.rest, notes: x.notes, kg: x.kg, pair: x.pair, keep: x.keep });
  });
  days.forEach((d) => d.exercises.forEach((x, i) => { const nx = d.exercises[i + 1]; x.ss = !!x.pair && !!nx && nx.pair === x.pair; }));
  const full = days.filter((d) => d.exercises.length); if (!full.length) return null;
  const seen = {}; full.forEach((d) => { seen[d.name] = (seen[d.name] || 0) + 1; if (seen[d.name] > 1) d.name += ` ${seen[d.name]}`; });
  const own = { name: title || 'Mein Plan', type, weeks: 6, days: full, progression: 'Schaffst du überall die geplanten Wiederholungen, kommt mehr Gewicht.' };
  return { raw: Object.assign(own, flat || !tank || tank.length < 2 ? { flat: flat || 1, scale: units.rir > units.rpe ? 'rir' : 'rpe' } : { weeks: tank.length, rir: tank, scale: unit || (len && units.rir <= units.rpe ? 'rpe' : 'rir'), repeat: !!hasTank(tank) }), unknown }; // ein eigener Plan läuft erst einmal so, wie er dasteht
}
/* Plan als Text zum Weitergeben, parsePlanText() liest ihn wieder ein. kg = die eigenen letzten Gewichte dazuschreiben, nur auf Wunsch */
function planText(p, kg) {
  const L = [`Plan: ${p.name}`, `Art: ${typeOf(p.type).label}`], labels = weekLabels(p), vals = p.flat ? [] : cycleVals(p, Math.max(1, cyclePos(p).cycle)), dl = vals.map((v, i) => ((parseRir(v) || {}).deload ? i + 1 : 0)).filter(Boolean); let week = null;
  if (p.flat) L.push(`Ablauf: ${p.flat === 2 ? 'immer gleich' : 'ohne Wochen'}`);
  else if (hasTank(vals)) L.push(`${isRir(p) ? 'Im Tank' : 'RPE'} pro Woche: ${vals.map((v) => { const x = parseRir(v); return !x ? '–' : isRir(p) || x.deload ? x.label : asRpe(x); }).join(', ')}`);
  else L.push(`Länge: ${nOf(vals.length, 'Woche', 'Wochen')}${dl.length ? `, leicht in Woche ${dl.join(', ')}` : ''}`);
  p.days.forEach((d, k) => {
    if (labels.length && (d.week || '') !== week) { week = d.week || ''; L.push('', week ? `Woche ${week}` : 'Jede Woche'); }
    L.push('', `Tag ${k + 1}: ${d.name}`); const ss = ssInfo(d.exercises), letters = {};
    d.exercises.forEach((ex, i) => {
      const mode = modeOf(ex), g = ss[i], last = kg && lastPerformance(ex.name), top = last ? maxKg(last.sets) : 0, zeit = mode !== 'strecke' || ex.rest > 0 || ex.sets > 1;
      if (g && !letters[g.start]) letters[g.start] = String.fromCharCode(65 + Object.keys(letters).length);
      const dose = ex.sets === 1 && mode !== 'kraft' ? ex.reps : `${ex.sets} × ${ex.reps}`;
      L.push([`${g ? `${letters[g.start]}${i - g.start + 1} ` : ''}${ex.name}: ${dose.replace(/(\d)-(?=\d)/g, '$1–')}`, ex.rpe == null || weekRules(p, ex) || isStretch(ex.name) ? '' : isRir(p) && mode === 'kraft' ? `RIR ${halfText(10 - ex.rpe)}` : `RPE ${fmt(ex.rpe)}`,
        !zeit ? '' : ex.rest > 0 ? `Pause ${fmtTime(ex.rest)}` : 'ohne Pause', ex.kg > 0 && kept(ex, p) ? `mit ${fmt(ex.kg, 2)} kg` : '', ex.keep && p.flat !== 2 ? 'bleibt gleich' : ''].filter(Boolean).join(', ') + (top > 0 ? ` (zuletzt ${fmt(top, 2)} kg)` : ''));
      if (str(ex.notes)) L.push(`Hinweis: ${str(ex.notes).replace(/\s+/g, ' ')}`);
    });
  });
  return L.join('\n');
}
function sharePanel(p) {
  const s = S.ui.share; if (!s || s.id !== p.id) return `<button class="btn" type="button" data-act="share-open" style="align-self:flex-start">Plan teilen</button>`;
  return `<section class="panel share"><h3>Plan teilen</h3><p class="small muted">Als Text, zum Beispiel per WhatsApp. Wer Satzbuch hat, kann ihn unter „Neuer Plan“ einfügen.</p>
    <label class="check"><input type="checkbox" id="share-kg" ${s.kg ? 'checked' : ''} data-bind="share" data-f="kg">Meine letzten Gewichte dazuschreiben</label>
    <pre class="share-text" tabindex="0" aria-label="Das wird geteilt">${esc(planText(p, s.kg))}</pre>
    <div class="btn-row"><button class="btn primary" type="button" data-act="share-go">Teilen</button><button class="btn" type="button" data-act="share-close">Schließen</button></div></section>`;
}
/* Mit dem Teilen-Menü vom Handy, sonst in die Zwischenablage */
async function sharePlan(p) {
  const text = planText(p, !!(S.ui.share || {}).kg), done = (m) => { S.ui.flash = m; render(); pageTo(0); };
  if (navigator.share) try { await navigator.share({ title: p.name, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); done('Plan kopiert. Jetzt kannst du ihn zum Beispiel in WhatsApp einfügen.'); }
  catch (e) { const el = document.querySelector('.share-text'), r = document.createRange(); if (!el) return; r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say('Kopieren hat nicht geklappt. Der Text ist markiert, kopier ihn von Hand.'); }
}
function runImport() {
  const f = S.form, r = parsePlanText(f.importText, f.type);
  if (!r) S.gen = { status: 'error', kind: 'text', error: str(f.importText).length < 5 ? 'Füge zuerst deinen Plan in das Textfeld ein.' : 'Darin habe ich keine Übung gefunden. Schreib pro Zeile eine Übung mit Sätzen und Wiederholungen, zum Beispiel „Bankdrücken 4×6–8“.' };
  else try { S.gen = { status: 'done', kind: 'text', result: normalizePlan(r.raw, 'text', r.raw.type), unknown: r.unknown, cut: planCut(r.raw) }; } catch (e) { S.gen = { status: 'error', kind: 'text', error: (e && e.message) || 'Das hat nicht geklappt. Versuch es noch einmal.' }; }
  render(); if (r) scrollToOpen('#gen-result');
}

/* So viel passt in einen Plan. Was darüber liegt, steht in der Vorschau */
const MAX_DAYS = 14, MAX_EX = 30;
function planCut(raw) {
  const days = ((raw && raw.days) || []).filter((d) => d && Array.isArray(d.exercises) && d.exercises.length), ex = days.slice(0, MAX_DAYS).reduce((a, d) => a + Math.max(0, d.exercises.length - MAX_EX), 0), more = Math.max(0, days.length - MAX_DAYS);
  return [more ? nOf(more, 'Tag passt', 'Tage passen') : '', ex ? nOf(ex, 'Übung passt', 'Übungen passen') : ''].filter(Boolean).map((x) => `${x} nicht mehr hinein.`).join(' ');
}
function normEx(e) {
  const name = str(e && e.name) || 'Übung', reps = asMinutes(str(e && e.reps)) || '8-12', far = /\d\s*(km|m|meter)\b/i.test(reps);
  let mode = e && MODES.some((m) => m.id === e.mode) ? e.mode : detectMode(name, reps);
  if (mode === 'strecke' && !far && parseRangeSec(reps)) mode = 'zeit'; // „10 min Rudern“ ist eine Zeit und keine Strecke
  if (mode === 'kraft' && !parseRange(reps)) mode = far ? 'strecke' : parseRangeSec(reps) ? 'zeit' : mode;
  const l = mode === 'kraft' ? repList(reps) : null, kg = Number(e && e.kg);
  return Object.assign({ id: uid(), name, mode, sets: l ? l.length : clampInt(e && e.sets, 1, 20, 3), reps: l ? l.join('/') : reps, rpe: sportOf(name) ? null : clampNum(e && e.rpe, 5, 10, 8), rest: clampInt(e && e.rest, 0, 900, 90), ss: !!(e && e.ss), notes: str(e && e.notes) }, kg > 0 && kg <= 700 && (mode !== 'strecke' || isCarry(name)) ? { kg } : {}, e && e.keep ? { keep: true } : {});
}
function sortDays(plan) {
  if (!plan || !plan.days.some((d) => d.week)) return;
  const order = [];
  plan.days.forEach((d) => { if (!order.includes(d.week || '')) order.push(d.week || ''); });
  order.sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'de')));
  plan.days = order.flatMap((w) => plan.days.filter((d) => (d.week || '') === w));
}
function weekLabels(plan) { const out = []; (plan ? plan.days : []).forEach((d) => { if (d.week && !out.includes(d.week)) out.push(d.week); }); return out; }
/* Wofür der Plan gemacht ist: Ziel, ruhige Wochen am Anfang, Ort und Geräte, Termin, Ablauf (flat: 1 = ohne Wochen, 2 = auch ohne Steigerung). Danach richten sich Vorschläge, Tauschen und leichte Wochen */
const PLAN_FACTS = ['goal', 'calm', 'place', 'gear', 'eventAt', 'flat'];
function planFacts(raw) {
  const o = {};
  if (TYPES.some((t) => ['ausdauer', 'hyrox'].includes(t.id) && t.goals.some((g) => g.id === raw.goal))) o.goal = raw.goal;
  if (raw.calm > 0) o.calm = clampInt(raw.calm, 1, 8, 1);
  if (EQUIP.some((e) => e.id === raw.place)) o.place = raw.place;
  if (Array.isArray(raw.gear)) o.gear = raw.gear.filter((x) => GEAR.some((g) => g.id === x));
  if (/^\d{4}-\d\d-\d\d$/.test(raw.eventAt || '')) o.eventAt = raw.eventAt;
  if ([1, 2].includes(raw.flat)) o.flat = raw.flat;
  return o;
}
function normalizePlan(raw, source, type) {
  const days = raw && Array.isArray(raw.days) ? raw.days : [];
  const cleaned = days.filter((d) => d && Array.isArray(d.exercises) && d.exercises.length);
  if (!cleaned.length) throw { message: 'Im Ergebnis war kein Trainingstag mit Übungen. Versuch es noch einmal.' };
  const plan = {
    id: uid(), source, createdAt: Date.now(), type: TYPES.some((t) => t.id === (type || raw.type)) ? type || raw.type : 'bodybuilding',
    name: str(raw.name) || 'Mein Trainingsplan', summary: str(raw.summary), progression: str(raw.progression), ...planFacts(raw),
    weeks: clampInt(raw.weeks, 1, 52, 6),
    scale: raw.scale === 'rir' ? 'rir' : 'rpe',
    rir: Array.isArray(raw.rir) && raw.rir.some((v) => parseRir(v)) ? raw.rir.slice(0, 52).map((v) => (parseRir(v) ? v : null)) : null,
    repeat: !!raw.repeat, cycles: Array.isArray(raw.cycles) && raw.cycles.length ? raw.cycles.filter((x) => x && x.from > 1 && Array.isArray(x.rir) && x.rir.length).slice(0, 20).map((x) => ({ from: Math.round(x.from), rir: x.rir.slice(0, 52).map((v) => (parseRir(v) ? v : null)) })) : undefined,
    days: cleaned.slice(0, MAX_DAYS).map((d, i) => ({ id: uid(), name: str(d.name) || 'Tag ' + (i + 1), week: str(d.week).toUpperCase().slice(0, 3), focus: str(d.focus), exercises: d.exercises.slice(0, MAX_EX).map(normEx) }))
  };
  sortDays(plan); cleanPlan(plan); // cleanPlan: Ein eingefügter Plan kann von irgendwem kommen
  return plan;
}
// Plan sofort aus den festen Regeln, ohne Claude. Beschwerden und freie Angaben bleiben dabei unberücksichtigt.
function runRules() {
  const f = S.form;
  try { S.gen = { status: 'done', kind: 'rules', result: normalizePlan(buildSkeleton(f), 'regeln', f.type) }; }
  catch (e) { S.gen = { status: 'error', kind: 'rules', error: (e && e.message) || 'Das hat nicht geklappt. Versuch es noch einmal.' }; }
  render();
  scrollToOpen('#gen-result');
}
async function runGen(kind) {
  const f = S.form;
  if (kind === 'import' && str(f.importText).length < 20) { S.gen = { status: 'error', kind, error: 'Füge zuerst deinen Plan in das Textfeld ein.' }; render(); return; }
  const ctl = new AbortController();
  const g = { status: 'running', kind, ctl, result: null, error: null };
  S.gen = g; render();
  try {
    const raw = await AI.json(kind === 'import' ? importPrompt(f.importText, f.type) : genPrompt(f), { signal: ctl.signal, kind });
    if (S.gen !== g) return;
    if (kind !== 'import') { const sk = buildSkeleton(f); raw.cycles = sk.cycles; PLAN_FACTS.forEach((k) => { raw[k] = sk[k]; }); } // eigene Werte je Zyklus, Ziel, Ort und Termin kennt der Entwurf nicht
    g.result = normalizePlan(raw, kind === 'import' ? 'import' : 'claude', f.type);
    if (kind === 'import' && !g.result.rir && !g.result.flat) g.result.flat = 1; // steht im Plan nichts von Wochen, läuft er ohne
    g.cut = kind === 'import' ? planCut(raw) : ''; g.status = 'done';
  } catch (e) {
    if (S.gen !== g) return;
    const msg = aiErr(e);
    if (msg == null) { S.gen = null; render(); return; }
    g.status = 'error'; g.error = msg;
  }
  render();
}
/* Neuer Plan. Gibt es den Namen schon, kommt eine Nummer dazu, sonst stehen zwei gleiche Knöpfe da. old = dieser Plan wird dafür abgelegt */
function addPlan(p, old) {
  const has = (n) => S.plans.some((x) => str(x.name).toLowerCase() === n.toLowerCase());
  if (has(p.name)) { const base = p.name.replace(/ \d{1,2}$/, ''); let i = 2; while (has(`${base} ${i}`)) i++; p.name = `${base} ${i}`; }
  if (old) old.off = Date.now();
  S.plans.push(p); S.sel = p.id; S.ui.planPick = { id: p.id, day: dayKey(Date.now()) }; save();
}
/* Welchen Plan löst ein neuer ab? Den gewählten, wenn er von derselben Art ist, sonst den zuletzt benutzten dieser Art. null = es gibt keinen */
const planKind = (p) => (['bodybuilding', 'kraft', 'functional'].includes(p.type) ? 'kraft' : p.type);
function replaces(np) {
  const last = (p) => (S.workouts.find((w) => w.planId === p.id) || { startedAt: 0 }).startedAt;
  return activePlans().filter((p) => planKind(p) === planKind(np)).sort((a, b) => (b.id === S.sel) - (a.id === S.sel) || last(b) - last(a))[0] || null;
}
/* Vor dem Übernehmen: Ersetzt der neue Plan den alten, oder laufen beide? keep = der alte läuft weiter, vorgewählt nach der Art */
const swapPlan = (np) => { const o = replaces(np), g = S.gen || {}; return { old: o || curPlan(), keep: g.keep == null ? !o : g.keep }; };
function swapPick(np) {
  const { old, keep } = swapPlan(np); if (!old) return '';
  const row = (v, name, sub) => `<button class="chip-card" type="button" aria-pressed="${keep === v}" data-act="gen-keep" data-val="${v ? 1 : 0}">${name}<small>${sub}</small></button>`;
  return `<div class="panel"><fieldset class="flow"><legend>Was wird aus „${esc(old.name)}“?</legend><div class="flow-list">${row(false, 'Der neue ersetzt ihn', 'Er wird abgelegt. Du kannst ihn unter Pläne jederzeit zurückholen.')}${row(true, 'Beide laufen nebeneinander', 'Zum Beispiel Kraft und Laufen im Wechsel')}</div></fieldset></div>`;
}
/* Mitten im Zyklus: Ein neuer Plan fängt wieder leicht an. Wer alle paar Wochen wechselt, kommt nie in die harten Wochen */
function midPlan() {
  const p = curPlan(); if (!p || p.flat || planKind(p) !== planKind(S.form) || easyNow(p) || gapInfo(p) || S.workouts.filter((w) => w.planId === p.id).length < 3) return '';
  const pos = cyclePos(p), n = cycleDef(p, pos.cycle).weeks;
  return pos.week > 1 && pos.week < n ? `Bei „${p.name}“ bist du in Woche ${pos.week} von ${n}. Am meisten bringt es, ihn erst zu Ende zu machen, denn jeder neue Plan fängt wieder leicht an.` : '';
}

/* ---------- cycle logic (per plan) ---------- */
const planStart = (p) => { const d = new Date(p.startDate || p.createdAt || Date.now()); d.setHours(0, 0, 0, 0); return d.getTime(); };
/* Ruhigere Wochen: p.easy = {at, until}, beides Mitternacht. Halten statt steigern: gleiches Gewicht, etwa ein Drittel weniger Sätze, 2 bis 3 im Tank.
   Der Zyklus steht so lange still und geht danach da weiter, wo er war. Zum Halten reicht wenig Umfang, solange Gewicht und Tempo bleiben (Spiering 2021) */
const easyNow = (p, ts) => { const t = ts || Date.now(); return !!(p && p.easy && t >= p.easy.at && t < p.easy.until); };
const easyHeld = (p, t) => (p.easy && t > p.easy.at ? Math.round((Math.min(t, p.easy.until) - p.easy.at) / DAY) : 0); // so viele Tage stand der Zyklus still
const calmSets = (n) => Math.max(1, Math.round((n * 2) / 3)), CALM_TANK = { lo: 2, hi: 3, label: '2–3' }, CALM_TXT = 'Ruhige Wochen: Wie letztes Mal reicht, um deinen Stand zu halten.';
/* Ab heute wieder normal. Die ruhigen Tage sind danach fest in den Kalender gerechnet */
function endEasy(p) {
  if (!p.easy) return;
  const now = new Date(); now.setHours(0, 0, 0, 0); const s = new Date(planStart(p)); s.setDate(s.getDate() + easyHeld(p, now.getTime()));
  p.startDate = s.getTime(); delete p.easy;
}
/* Ab heute n Wochen ruhiger. Ein laufender Deload ist damit erledigt */
function startEasy(p, n) {
  endEasy(p); if ((curRir(p) || {}).deload) { const a = posAfterDeload(p); setPlanWeek(p, a.cycle, a.week); }
  const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(a); b.setDate(b.getDate() + n * 7);
  p.easy = { at: a.getTime(), until: b.getTime() };
}
function cyclePos(p, ts) { const o = cycleAt(p, ts); if (easyNow(p, ts)) o.easy = true; return o; }
function cycleAt(p, ts) {
  if (!p || p.flat) return { cycle: 1, week: 1, abs: 1 }; // ohne Wochen: jede ist gleich
  const t = ts ? new Date(ts) : new Date(); t.setHours(0, 0, 0, 0);
  const abs = Math.floor((Math.round((t.getTime() - planStart(p)) / DAY) - easyHeld(p, t.getTime())) / 7) + 1;
  if (abs < 1 || !p.repeat) return { cycle: 1, week: abs, abs };
  // Bis zum letzten eigenen Zyklus einzeln zählen, danach sind alle gleich lang
  const last = Math.max(1, ...cycleOwn(p).map((x) => x.from));
  let c = 1, week = abs;
  while (c < last && week > cycleDef(p, c).weeks) week -= cycleDef(p, c++).weeks;
  const n = cycleDef(p, c).weeks;
  return c < last ? { cycle: c, week, abs } : { cycle: c + Math.floor((week - 1) / n), week: ((week - 1) % n) + 1, abs };
}
/* Nicht jeder Zyklus ist gleich: p.cycles = [{from, rir}] gilt ab Zyklus `from`, bis ein späterer Eintrag kommt.
   Ohne Eintrag gelten p.weeks und p.rir. So verschiebt eine Änderung nie vergangene Wochen. */
const cycleOwn = (p) => (p && p.repeat && Array.isArray(p.cycles) ? p.cycles : []);
function cycleDef(p, c) {
  if (p && p.flat) return { from: 1, weeks: 1, rir: null };
  const x = cycleOwn(p).filter((y) => y.from <= c).sort((a, b) => b.from - a.from)[0];
  return x ? { from: x.from, weeks: x.rir.length, rir: x.rir } : { from: 1, weeks: (p && p.weeks) || 6, rir: p && Array.isArray(p.rir) ? p.rir : null };
}
const curCycle = (p) => cycleDef(p, cyclePos(p).cycle);
/* Werte eines Zyklus ändern. Ab Zyklus 2 entsteht dafür ein eigener Eintrag, der auch für alle folgenden gilt. */
function setCycle(p, c, rir) {
  if (c <= 1) { p.weeks = rir.length; p.rir = rir.some((v) => v != null) ? rir : null; return; }
  p.cycles = (Array.isArray(p.cycles) ? p.cycles : []).filter((x) => x.from !== c).concat({ from: c, rir }).sort((a, b) => a.from - b.from);
}
const cycleVals = (p, c) => { const d = cycleDef(p, c); return Array.from({ length: d.weeks }, (_, i) => (d.rir && d.rir[i] != null ? d.rir[i] : null)); };
/* Eine Woche mehr oder weniger. Ein Deload am Ende bleibt am Ende. Wer kürzt und wieder verlängert, bekommt die weggenommenen Werte zurück */
function cycleLen(p, c, by) {
  const v = cycleVals(p, c), end = (parseRir(v[v.length - 1]) || {}).deload ? v.pop() : undefined;
  const k = `${p.id}|${c}`, cut = S.ui.cycCut && S.ui.cycCut.k === k ? S.ui.cycCut.l : []; S.ui.cycCut = { k, l: cut };
  if (by > 0) v.push(cut.length ? cut.pop() : v.length ? v[v.length - 1] : null); else if (v.length > 1) cut.push(v.pop());
  if (end !== undefined) v.push(end);
  if (v.length <= 52) setCycle(p, c, v);
}
const planWeek = (p) => cyclePos(p).week;
/* Plan ohne Wiederholung, dessen letzte Woche vorbei ist */
const planOver = (p) => !p.repeat && planWeek(p) > (p.weeks || 6);
const noLift = (p) => ['ausdauer', 'mobility'].includes(p.type), cycWord = (p) => (noLift(p) ? 'Durchgang' : 'Zyklus'), overTitle = (p) => (noLift(p) ? 'Dein Plan ist geschafft' : 'Dein Zyklus ist durch');
/* Gibt der Zyklus für jede Woche vor, wie viel im Tank bleibt? Dann hat der eigene Wert der Übung keine Wirkung */
const weekRules = (p, ex) => modeOf(ex) === 'kraft' && cycleVals(p, Math.max(1, cyclePos(p).cycle)).every((v) => parseRir(v));
function parseRir(v) {
  if (v == null || v === '') return null;
  const s = String(v).trim().toLowerCase().replace(/,/g, '.');
  if (s === 'd' || s.startsWith('deload')) return { deload: true, lo: 4, hi: 4, label: 'Deload' };
  const m = s.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
  if (m) { const a = Math.min(+m[1], +m[2]), b = Math.max(+m[1], +m[2]); return { lo: a, hi: b, label: a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}` }; }
  const n = Number(s);
  return s !== '' && isFinite(n) && n >= 0 && n <= 10 ? { lo: n, hi: n, label: fmt(n) } : null;
}
/* Vor dem Start (Beginn in der Zukunft) gelten schon die Werte der ersten Woche */
function weekRir(p, wk, cycle) { const arr = p ? cycleDef(p, cycle || cyclePos(p).cycle).rir : null; return arr ? parseRir(arr[Math.max(1, wk) - 1]) : null; }
/* Vorgabe an einer Stelle aus cyclePos(). In ruhigen Wochen gibt es keinen Deload, und es bleiben mindestens 2 bis 3 im Tank */
function rirAt(p, pos) { const r = weekRir(p, pos.week, pos.cycle); return pos.easy && !(r && !r.deload && r.hi >= 3) ? CALM_TANK : r; }
const curRir = (p) => rirAt(p, cyclePos(p));
/* erste Woche nach dem laufenden Deload (ohne Deload: die aktuelle Woche) */
function posAfterDeload(p) {
  let pos = cyclePos(p);
  for (let i = 0; i < 8 && (weekRir(p, pos.week, pos.cycle) || {}).deload; i++) {
    const roll = p.repeat && pos.week >= cycleDef(p, pos.cycle).weeks;
    pos = { cycle: roll ? pos.cycle + 1 : pos.cycle, week: roll ? 1 : pos.week + 1, abs: pos.abs + 1 };
  }
  return pos;
}
/* Woche, in der dieser Trainingstag voraussichtlich wieder drankommt: nach dem bisherigen Abstand, höchstens eine Woche, bei A/B-Wochen zwei */
function nextPosFor(p, w) {
  if (!p) return undefined;
  if (w.deload) return posAfterDeload(p); // nach einem Deload zählen die Werte danach
  const prev = S.workouts.find((x) => x.id !== w.id && x.planId === w.planId && x.dayId === w.dayId && x.startedAt < w.startedAt);
  const top = 7 * Math.max(1, weekLabels(p).length), gap = prev ? Math.min(top, Math.max(1, Math.round((w.startedAt - prev.startedAt) / DAY))) : top;
  return cyclePos(p, Math.max(Date.now(), w.startedAt + gap * DAY));
}
const isRir = (p) => !!(p && p.scale === 'rir');
/* Vorgabe der Woche in dem Maß, das im Plan gewählt ist: „2 im Tank“ oder „RPE 8“. RPE ist 10 minus Tank, im Plan steht immer der Tank */
const asRpe = (r) => (r.lo === r.hi ? halfText(10 - r.hi) : `${fmt(10 - r.hi)}–${fmt(10 - r.lo)}`), tankTxt = (p, r) => (isRir(p) ? `${r.label} im Tank` : `RPE ${asRpe(r)}`);
const swapScale = (v) => String(v).replace(/\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?/, (x) => { const l = x.split(/[-–]/).map((y) => 10 - Number(y.trim().replace(',', '.'))).sort((a, b) => a - b); return l.map((y) => fmt(y)).join('-'); }); // „1-2“ ↔ „8-9“
/* Anzeige eines gespeicherten Trainings in RIR oder RPE, auch wenn der Plan inzwischen gelöscht ist */
function usesRir(w) { const p = planById(w.planId); return p ? isRir(p) : w.rir != null ? w.rir : S.plans.some(isRir); }
/* Bei einem Bereich wie 0-1 gilt für kleine Übungen das untere Ende, für große (Kniebeuge, Bankdrücken …) das obere: Bis ans Limit kosten sie viel mehr Erholung */
const isSmall = (ex) => { const e = catEntry(ex.name); return !!(e && (e.i || e.g === 'core')); };
function targetRpe(ex, p, pos) { if (kept(ex, p)) return ex.rpe; const r = rirAt(p, pos || cyclePos(p)); return r && modeOf(ex) === 'kraft' ? 10 - (isSmall(ex) ? r.lo : r.hi) : ex.rpe > EASY_RPE && isEndur(ex) && calmWeek(p, pos) ? EASY_RPE : ex.rpe; }
const wdh = (n) => nOf(n, 'Wiederholung', 'Wiederholungen');
const halfText = (v) => (v % 1 ? `${Math.floor(v)}–${Math.ceil(v)}` : fmt(v)); // ältere Pläne haben halbe Werte, angezeigt wird ein Bereich
function intensity(rpe, p, mode) { if (rpe == null) return ''; return isRir(p) && (mode || 'kraft') === 'kraft' ? 'RIR ' + halfText(10 - rpe) : 'RPE ' + halfText(rpe); }
function targetLabel(ex, p, pos) {
  const r = rirAt(p, pos || cyclePos(p)), mode = modeOf(ex);
  if (kept(ex, p)) return r || isStretch(ex.name) ? '' : intensity(ex.rpe, p, mode); // so lassen: keine Vorgabe pro Woche
  if (r && r.deload && !isEndur(ex)) return 'Deload'; // auf Strecke bleibt das Tempo, dort wird nur die Einheit kürzer
  if (isStretch(ex.name)) return ''; // beim Dehnen zählt, dass es angenehm zieht
  if (!r || mode !== 'kraft') return intensity(targetRpe(ex, p, pos), p, mode);
  if (isRir(p)) return 'RIR ' + r.label;
  return r.lo === r.hi ? 'RPE ' + fmt(10 - r.lo) : `RPE ${fmt(10 - r.hi)}–${fmt(10 - r.lo)}`;
}
const deloadSets = (n) => Math.max(1, Math.ceil(n / 2));
function phaseOf(p, wk, cycle) { return p && !p.flat && Array.isArray(p.phases) && cycleDef(p, cycle || cyclePos(p).cycle).from === 1 ? p.phases.find((x) => wk >= x.from && wk <= x.to) || null : null; }

/* ---------- sets per mode ---------- */
const setText = (s, mode, help, name) => mode === 'zeit' ? fmtDur(s.sec) + (s.weight ? ' · ' + fmt(s.weight, 2) + ' kg' : '')
  : mode === 'strecke' ? `${s.weight ? fmt(s.weight, 2) + ' kg × ' : ''}${fmtDist(s.dist)}${s.sec ? ' in ' + fmtTime(s.sec) : ''}${s.dist >= (paceBase(name) === 100 ? 50 : 200) && s.sec ? ' (' + fmtPace(s.sec / (s.dist / 1000), name) + ')' : ''}`
  : (s.weight ? fmt(s.weight, 2) + (help ? ' kg Hilfe × ' : ' kg × ') : '') + s.reps + (s.drop ? ' (Drop)' : '');
const setShort = (s, mode) => mode === 'zeit' ? fmtDur(s.sec) : mode === 'strecke' ? `${s.weight ? fmt(s.weight, 2) + '×' : ''}${fmtDist(s.dist)}${s.sec ? ' ' + fmtTime(s.sec) : ''}` : (s.drop ? 'Drop ' : '') + (s.weight ? fmt(s.weight, 2) + '×' : '') + s.reps;
/* Gleich lange Abschnitte zusammenfassen: „7 × 800 m in 4:32“ statt siebenmal dasselbe */
function setsText(sets, mode) {
  const t = sets.map((s) => setShort(s, mode)), n = sets.length, d = mode === 'strecke' && n > 2 && sets.every((s) => s.dist === sets[0].dist && s.sec && !s.weight) ? fmtDist(sets[0].dist) : '';
  if (d) return t.every((x) => x === t[0]) ? `${n} × ${d} in ${fmtTime(sets[0].sec)}` : `${n} × ${d}: ${sets.map((s) => fmtTime(s.sec)).join(' · ')}`;
  return mode === 'zeit' && n > 2 && t.every((x) => x === t[0]) ? `${n} × ${t[0]}` : t.map((x) => x.replace(/ /g, '\u00a0')).join(' · '); // ein Satz bleibt in einer Zeile
}
/* Beste geschätzte Maximalkraft. Mit Namen und Zeitpunkt zählen Körpergewicht und Hilfe mit (loadModel) */
const bestE1 = (sets, name, ts) => { const M = name ? loadModel(name) : PLAIN; return Math.max(0, ...sets.map((s) => e1rm(M.kg(s.weight, ts), s.reps || 0))); };
const paceOf = (sets) => { const d = sets.reduce((a, s) => a + (s.dist || 0), 0), t = sets.reduce((a, s) => a + (s.sec || 0), 0); return d > 0 && t > 0 ? t / (d / 1000) : 0; };
function metricOf(sets, mode, name, ts) { return mode === 'zeit' ? Math.max(0, ...sets.map((s) => s.sec || 0)) : mode === 'strecke' ? (isCarry(name) ? maxKg(sets) : paceOf(sets)) : bestE1(sets, name, ts); }
const maxKg = (sets) => Math.max(0, ...sets.map((s) => s.weight || 0));
/* Geschätzte Maximalkraft zum Anzeigen (oneRm). Dropsätze zählen nicht mit, eingetragene Reserve schon */
const shownMax = (sets, name, ts) => { const M = loadModel(name); return Math.max(0, ...sets.filter((s) => !s.drop).map((s) => oneRm(M.kg(s.weight, ts), (s.reps || 0) + (s.reps && s.rpe != null ? Math.min(5, Math.max(0, 10 - s.rpe)) : 0)))); };
/* Der beste Satz: das meiste Gewicht, bei gleichem Gewicht die meisten Wiederholungen. Bei Hilfe an der Maschine ist weniger besser */
const topSet = (sets, name) => { const help = ASSISTED.test(name); return sets.filter((s) => !s.drop && s.reps).reduce((a, s) => { const d = a ? (s.weight || 0) - (a.weight || 0) : 1; return !a || (help ? d < 0 : d > 0) || (d === 0 && s.reps > a.reps) ? s : a; }, null); };
const kgText = (s, name) => setText(s, 'kraft', ASSISTED.test(name)) + (s.weight ? '' : ' Wdh.');
const lowerBetter = (mode, name) => mode === 'strecke' && !isCarry(name);
/* BAND_HELP = im Namen steht ein Band, egal ob Gummiband, Theraband oder Unterstützungsband. HELPABLE = hier hilft es dem Körper nach oben, bei allen anderen Übungen ist es der Widerstand.
   ASSISTED = Gewicht ist hier Hilfe, kein Widerstand: mit Band, Maschine oder Partner. „Klimmzüge ohne Band“ gehört nicht dazu */
const BAND_HELP = /^(?!.*(\bohne\s+\S*b[aä]nd|bandag|laufband)).*b[aä]nd/i, HELPABLE = /klimmz[uü]g|pull.?up|chin.?up|muscle.?up|\bdips?\b|nordic.?curl/i;
const ASSISTED = /^(?!.*\bohne\s+\S*(hilf|b[aä]nd|unterst[uü]tz))(.*(assist|gravitron|klimmzug.?(maschine|hilfe))|(?=.*(klimmz[uü]g|pull.?up|chin.?up|muscle.?up|\bdips?\b|nordic.?curl)).*(\bhilf(e\b|s)|b[aä]nd(?!ag)|unterst[uü]tz))/i;
/* Was bei einer Übung wirklich bewegt wird: Gewicht plus Anteil des Körpergewichts (bodyShare), an der Maschine mit Hilfe abzüglich der Hilfe.
   Schwankt das Körpergewicht um weniger als 2 %, gilt es als gleich, sonst würde schon ein großes Frühstück den Vorschlag ändern. */
function loadModel(name) {
  const help = ASSISTED.test(name), share = bodyShare(name), body = share ? share * bodyWeightAt(Date.now()) : 0;
  const at = (ts) => { const b = share && ts ? share * bodyWeightAt(ts) : body; return Math.abs(b - body) < body * 0.02 ? body : b; };
  return { help, body, kg: (w, ts) => (help ? (w > 0 && body ? Math.max(5, at(ts) - w) : 0) : at(ts) + (w || 0)) };
}
const PLAIN = { help: false, body: 0, kg: (w) => w || 0 };
const bandEx = (name) => BAND_HELP.test(name) || (catEntry(name) || {}).e === 'band';
const sameKey = (n) => String(n || '').trim().toLowerCase().replace(/^rudergerät \(hyrox\)$/, 'rudergerät'); // so hieß es in den ersten Fassungen

/* Dieselbe Strecke mehrmals an einem Tag (Läufe zwischen den Stationen) zählt beim Vergleichen als eine Übung */
function exMerged(w) {
  const out = [];
  (w.exercises || []).forEach((e) => {
    const i = e.mode === 'strecke' ? out.findIndex((y) => y.mode === 'strecke' && sameKey(y.name) === sameKey(e.name) && (y.target || {}).reps === (e.target || {}).reps) : -1, x = out[i];
    if (!x) { out.push(e); return; }
    out[i] = Object.assign({}, x, { sets: x.sets.concat(e.sets), target: x.target && e.target ? Object.assign({}, x.target, { sets: (x.target.sets || 0) + (e.target.sets || 0) }) : x.target });
  });
  return out;
}
function lastPerformance(name, filter, mode, exFilter) {
  const key = sameKey(name);
  for (const w of S.workouts) {
    if (w.deload || (w.easy && mode === 'strecke' && !isCarry(name)) || (filter && !filter(w))) continue; // Läufe in ruhigen Wochen sind bewusst kürzer
    const e = exMerged(w).find((x) => sameKey(x.name) === key && (!mode || (x.mode || 'kraft') === mode) && (!exFilter || exFilter(x)));
    if (e && e.sets && e.sets.length) return { date: w.startedAt, sets: ASSISTED.test(name) && !bodyShare(name) ? e.sets.map((s) => Object.assign({}, s, { weight: null })) : e.sets, mode: e.mode || 'kraft', cycle: w.cycle || 1, week: w.week || null, target: e.target || null, held: !!e.held, rec: e.rec || null };
  }
  return null;
}
// Tank eines Satzes: eingetragen, sonst das Ziel von damals, sonst 2
const rirOf = (s, t) => (s.rpe != null ? Math.max(0, 10 - s.rpe) : tankOf(t));
const tankOf = (t) => (t && t.rpe != null ? Math.max(0, 10 - t.rpe) : 2);
const EASY_RPE = 6; // bis dahin gilt eine Einheit auf Strecke als locker, dort zählt nicht das Tempo
const BREAK_DAYS = 21; // ab dann gilt es als Trainingspause
const OVER_REPS = 5; // ab so vielen über dem Bereich darf ein großer Schritt auch mit weniger Wiederholungen beginnen
/* Längste Zeit ganz ohne Training zwischen `ts` und `now`, in Tagen. Wer nur eine Übung lange nicht hatte, war trotzdem im Training und steigert ganz normal weiter */
function trainingGap(ts, now) {
  let t = now || Date.now(), gap = 0;
  for (const w of S.workouts) { if (now && w.startedAt >= now) continue; gap = Math.max(gap, t - Math.max(ts, w.startedAt)); t = w.startedAt; if (t <= ts) break; }
  return Math.floor(gap / DAY);
}
/* Welche Sätze den nächsten Vorschlag bestimmen: höchstens so viele wie geplant, ab dem ersten mit dem Arbeitsgewicht w.
   Das ist das schwerste Gewicht mit mindestens zwei Sätzen. Ein einzelner schwerer Satz (Maximalversuch, Tippfehler) setzt es nur, wenn die Sätze davor
   klar leichter waren (Aufwärmen) und er im geplanten Bereich lag. Nachschläge zählen fürs Volumen, aber nicht für das nächste Gewicht. */
function workSets(x, M) {
  const m = M || PLAIN, all = x.sets.filter((s) => !s.drop), ws = all.map((s) => s.weight || 0), set = ws.filter((v) => v > 0), lo = ((x.target && parseRange(x.target.reps)) || { lo: 1 }).lo;
  const top = (l) => (m.help ? Math.min(...l) : Math.max(...l)), often = set.filter((v, i) => set.indexOf(v) !== i);
  let w = set.length ? top(set) : 0;
  if (often.length && !often.includes(w)) {
    const v = top(often), i = ws.indexOf(w);
    if (!(ws.lastIndexOf(v) < i && m.kg(v) <= m.kg(w) * 0.8 && (all[i].reps || 0) >= lo - 1)) w = v;
  }
  const plan = x.target && x.target.sets > 0 ? x.target.sets : all.length;
  return { w, plan, done: all.length, sets: all.slice(Math.max(0, ws.indexOf(w))).filter((s) => !w || ((s.weight > 0 || (m.body && !m.help)) && m.kg(s.weight) <= m.kg(w) + 1e-6)).slice(0, plan) };
}
/* Eigene Vorgabe je Satz (12/10/8): Jeder Satz zählt gegen sein eigenes Ziel. Dafür werden alle auf das kleinste umgerechnet, 12, 10 und 8 geschafft heißt dreimal das Ziel. was = der echte Satz */
function evenSets(x) {
  const l = x && x.target && repList(x.target.reps); if (!l) return x;
  const lo = Math.min(...l); let i = 0;
  return Object.assign({}, x, { list: l, sets: x.sets.map((s) => (s.drop ? s : Object.assign({}, s, { reps: Math.max(1, (s.reps || 0) - listAt(l, i++) + lo), was: s }))) });
}
const realReps = (s) => (s.was || s).reps || 0;
/* Pyramide: jeder Satz mit eigenem Gewicht, der schwerste mit weniger Wiederholungen als der leichteste, aber noch im Bereich.
   Liegt der leichteste Satz weit darunter, war es Aufwärmen oder Herantasten. Dann gilt für alle Sätze das Arbeitsgewicht.
   Steht die Pyramide so im Plan (12/10/8), reichen zwei verschiedene Gewichte. tops = alle Sätze mit dem höchsten Gewicht */
function pyramid(x, M) {
  const l = x.sets.filter((s) => !s.drop), lo = ((x.target && parseRange(x.target.reps)) || { lo: 1 }).lo, kg = (s) => M.kg(s.weight), own = !!x.list, n = own ? 2 : 3;
  if (l.length < n || l.some((s) => !(s.weight > 0)) || new Set(l.map((s) => s.weight)).size < n) return null;
  const by = l.slice().sort((a, b) => kg(b) - kg(a)), top = by[0], light = by[by.length - 1];
  if (own) return kg(light) >= kg(top) * 0.4 ? { list: l, top, tops: l.filter((s) => s.weight === top.weight) } : null;
  return kg(by[1]) < kg(top) && kg(light) >= kg(top) * 0.7 && top.reps < light.reps && top.reps >= lo - 2 ? { list: l, top, tops: [top] } : null;
}
/* Leistung im Schnitt über die gewerteten Sätze (workSets), leichtere werden auf das Arbeitsgewicht umgerechnet.
   extra = so viel mehr Tank annehmen, als eingetragen ist. M = loadModel() der Übung, ohne zählt nur das Gewicht.
   can = Wiederholungen, die mit Gewicht `at` (sonst dem Arbeitsgewicht) und tRir im Tank drin gewesen wären */
function effortOf(x, tRir, at, extra, M) {
  const m = M || PLAIN, W = workSets(x, m), w = W.w, base = m.kg(at != null ? at : w), med = (l) => { const s = l.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  let l = W.sets.map((s) => ({ reps: s.reps || 0, raw: realReps(s), rir: rirOf(s, x.target) + (extra || 0), kg: m.kg(s.weight, x.date), same: (s.weight || 0) === w }));
  // Ein abgebrochener Satz (weit unter den anderen) sagt nichts über die Kraft
  if (l.length > 1) {
    const v = l.map((s) => (s.kg && base ? 30 * (e1rm(s.kg, s.reps + s.rir) / base - 1) : s.reps + s.rir)), i = v.indexOf(Math.min(...v)), rest = med(v.filter((_, k) => k !== i));
    if (rest >= 5 && v[i] < rest * (l.length > 2 ? 0.55 : 0.5)) l = l.filter((_, k) => k !== i);
  }
  // Fallen die Wiederholungen von Satz zu Satz deutlich, war nicht in jedem noch viel im Tank, auch wenn es so dasteht
  const n = l.length, faded = n > 1 && l.every((s) => s.same) && l[n - 1].reps <= l[0].reps * (n > 2 ? 0.75 : 0.67) && l.reduce((a, s) => a + s.rir, 0) / n >= 2;
  // Umgekehrt: überall 0 im Tank, aber in jedem Satz gleich viele. Dann ging in den ersten Sätzen noch etwas
  const flat = n > 1 && l.every((s, i) => s.same && s.rir <= 0 && (!i || s.raw >= l[i - 1].raw));
  const sets = l.map((s, i) => {
    const rir = faded ? Math.min(1, s.rir) : flat ? Math.min(2, n - 1 - i) : s.rir, e1 = e1rm(s.kg, s.reps + rir);
    return { reps: s.reps, rir, e1, same: s.same, can: (!base || Math.abs(s.kg - base) < 1e-6 ? s.reps + rir : 30 * (e1 / base - 1)) - tRir + 1e-6 };
  });
  const avg = (k) => sets.reduce((a, s) => a + s[k], 0) / (sets.length || 1);
  return { w, sets, faded, plan: W.plan, done: W.done, reps: avg('reps'), rir: avg('rir'), e1: avg('e1'), can: avg('can') };
}
/* Überall „0 im Tank“ und trotzdem in jedem Satz gleich viele Wiederholungen: Am echten Limit ginge im nächsten Satz weniger */
const flatZero = (x) => { const l = x.sets.filter((s) => !s.drop); return l.length > 1 && l.every((s, i) => s.rpe >= 10 && (!i || (realReps(s) >= realReps(l[i - 1]) && (s.weight || 0) >= (l[i - 1].weight || 0)))); };
/* Vorschlag für eine Übung. tired = der Muskel ist noch müde: dann Gewicht und Wiederholungen wie letztes Mal, wie es der Hinweis zur Erholung sagt.
   Gebremst wird höchstens einmal hintereinander (braked) und nie, wenn beim letzten Mal klar Luft war (air). Sonst steigt eine Übung nie,
   die im Plan immer am Tag nach demselben Muskel liegt. held = heute gebremst */
function suggestion(ex, p, at, tired) {
  const s = nextStep(ex, p, at), calm = !!p && !!(at || cyclePos(p)).easy ? CALM_TXT : ''; // ruhige Wochen: immer halten
  if (!s || s.deload || s.kept || (calm ? s.held : !tired || s.air || s.braked)) return s;
  if (s.carry) return s.weight > s.prev ? Object.assign(s, { weight: s.prev, held: true, reason: calm || 'Hier bist du noch müde. Nimm heute dasselbe Gewicht wie letztes Mal.' }) : s;
  if (s.easy || s.same) return s.same ? Object.assign(s, { dist: s.same.dist, n: s.n ? s.same.n : undefined, sec: s.sec && s.dist ? Math.round((s.sec * s.same.dist) / s.dist) : s.sec, grow: false, same: null, held: true, reason: 'Deine Beine sind noch müde. Mach heute nicht mehr als letztes Mal und bleib ruhig.' }) : s;
  if (!s.lastReps) return s;
  const harder = s.prev && s.weight && (s.help ? s.weight < s.prev : s.weight > s.prev);
  if (!harder && !((s.weight || null) === s.prev && s.reps > s.lastReps)) return (s.weight || null) === s.prev && !/Absicht/.test(s.reason) ? Object.assign(s, { reason: calm || 'Hier bist du noch müde, deshalb heute nicht mehr als letztes Mal.' }) : s;
  return Object.assign(s, { weight: s.prev, reps: s.lastReps, sets: s.lastSets, held: true, reason: s.skip ? `${s.skip} ${calm || 'Hier bist du noch müde, deshalb heute ohne Steigerung.'}` : calm || 'Hier bist du noch müde. Mach heute dasselbe wie letztes Mal, gesteigert wird beim nächsten Training.' });
}
/* ---------- Ausdauer: Laufen, Radfahren, Schwimmen, Rudern ---------- */
/* Einheit auf Strecke und Zeit, also kein Tragen und kein Schlitten */
const isEndur = (ex) => modeOf(ex) === 'strecke' && !isCarry(ex.name);
/* Rückkehrer: In den ersten Wochen bleiben auch die schnellen Tage ruhig. p.calm = Zahl dieser Wochen (planrules.js) */
function calmWeek(p, pos) { if (!p || !p.calm || p.flat) return false; const x = pos || cyclePos(p); return x.cycle === 1 && x.week <= p.calm; }
/* Gelaufene Strecke eines Trainings, Gehen zählt nicht mit */
const isRun = (name) => exGroup(name) === 'laufen' && !isWalk(name);
const sumDist = (sets) => sets.reduce((a, s) => a + (s.dist || 0), 0);
const runDist = (w) => (w.exercises || []).reduce((a, e) => a + ((e.mode || 'kraft') === 'strecke' && isRun(e.name) ? sumDist(e.sets) : 0), 0);
/* Höchstens 10 % weiter als der längste Lauf der letzten 30 Tage, darüber steigt das Verletzungsrisiko.
   Im ersten Monat mit der App ist der Verlauf zu kurz dafür, dann gilt nur der Hinweis im Plan. */
function runLimit() {
  const runs = S.workouts.filter((w) => runDist(w) > 0), first = runs[runs.length - 1];
  if (!first || Date.now() - first.startedAt < 28 * DAY) return null;
  const top = Math.max(0, ...runs.filter((w) => Date.now() - w.startedAt <= 30 * DAY).map(runDist));
  return { top, cap: Math.floor((top * 1.1) / 100 + 1e-6) * 100 };
}
/* Wie weit der längste Lauf bei einem Ziel über eine Strecke wachsen darf, in Metern. Ohne solches Ziel 0 */
const longGoal = (p, dist) => { const r = p && (p.type === 'hyrox' ? [1, 12, 8] : LONG_RUN[p.goal]); return r && dist ? Math.min(r[1] * 1000, Math.max(r[2] * 1000, dist * 1.5)) : 0; };
/* Strecken so runden, wie man sie läuft: 50 m, ab 1 km 100 m, ab 10 km 500 m */
const roundDist = (d, how) => { const u = d >= 10000 ? 500 : d >= 1000 ? 100 : 50; return Math.max(50, (how || Math.round)(d / u + (how === Math.floor ? 1e-6 : 0)) * u); };
/* Leichte Woche: eine einzelne Einheit wird kürzer, bei Abschnitten sind es halb so viele. Das Tempo bleibt wie sonst */
const lightDist = (d) => roundDist(d * 0.6), lightTxt = (r) => (r.easy ? 'Ruhige Woche: kürzer, Tempo wie sonst.' : 'Leichte Woche: etwa die Hälfte, Tempo wie sonst.');
/* Laufeinstieg: so viele Minuten am Stück, dazwischen 2 Minuten gehen. Weiter geht es nach 2 bis 3 Einheiten, zurück nach einer zu harten (ab RPE 8) oder einer langen Pause.
   Gezählt werden Einheiten statt Wochen: Wer aussetzt, bekommt keinen größeren Sprung. Nach je 3 Wochen Pause geht es zwei Stufen zurück.
   Eine Einheit zählt erst, wenn mindestens drei Viertel der Strecke geschafft sind. Die Strecke bleibt dabei gleich, denn gegangen werden darf immer. */
const WALK_RUN = [1, 2, 3, 4, 5, 7, 9, 12, 15, 20, 25, 30];
const isWalkRun = (name) => (catEntry(name) || {}).n === 'Laufen und Gehen im Wechsel';
/* Geplante Minuten bei 9,5 Minuten pro km */
const walkPlan = (ex) => Math.max(10, Math.round(((parseDist(ex.reps) || 2500) * 0.0095) / 5) * 5);
/* Stufe nach allen Einheiten bis `until`. how = Satzanfang, der den Wechsel erklärt */
function walkStep(ex, p, until) {
  const start = Math.max(0, WALK_RUN.indexOf(+((/(\d+) Minuten? laufen/i.exec(ex.notes || '') || [])[1])));
  const per = Math.min(3, Math.max(2, p ? p.days.filter((d) => d.exercises.some((e) => isWalkRun(e.name))).length : 3));
  let step = start, n = 0, prev = 0, how = '';
  const rest = (at) => { if (prev && at - prev >= BREAK_DAYS * DAY && step) { step = Math.max(0, step - 2 * Math.floor((at - prev) / (BREAK_DAYS * DAY))); n = 0; how = 'Nach der Pause etwas zurück: '; } };
  S.workouts.slice().reverse().forEach((w) => {
    if (w.startedAt > until) return;
    const l = w.exercises.filter((e) => isWalkRun(e.name)), sets = l.flatMap((e) => e.sets); if (!sets.length) return;
    how = ''; rest(w.startedAt); how = ''; prev = w.startedAt;
    const plan = l.reduce((a, e) => a + (parseDist((e.target || {}).reps) || 0) * ((e.target || {}).sets || 1), 0);
    if (Math.max(0, ...sets.map((s) => s.rpe || 0)) >= 8) { n = 0; if (step) { step--; how = 'Letztes Mal war es sehr anstrengend, deshalb eine Stufe zurück: '; } }
    else if (plan && sumDist(sets) < plan * 0.75) how = 'Letztes Mal war kürzer, deshalb noch einmal dieselbe Stufe: ';
    else if (++n >= per && step < WALK_RUN.length - 1) { step++; n = 0; how = 'Nächste Stufe: '; }
  });
  rest(until);
  return { step, how };
}
function walkRunTip(ex, p, sec) {
  let { step, how } = walkStep(ex, p, Date.now()); const plan = walkPlan(ex), all = Math.min(plan, Math.max(10, Math.round(sec / 60)));
  while (step > 0 && WALK_RUN[step - 1] >= all) { step--; how = ''; } // die ganze Strecke gibt es nur einmal als „nächste Stufe“
  const run = WALK_RUN[step];
  if (run >= all) return `${how}${how ? 'die' : 'Die'} ganze Strecke ohne Gehpause, ganz locker. Klappt das gut, ist es Zeit für einen neuen Plan.`;
  return `${how}${nOf(run, 'Minute', 'Minuten')} laufen, 2 Minuten gehen, immer im Wechsel. Bleib so locker, dass du reden kannst.${sec / 60 < plan - 1 ? ` Bist du vor ${plan} Minuten fertig, geh den Rest einfach weiter.` : ''}`;
}
/* Der Hinweis aus dem Plan gilt nur für den Anfang. Sobald die App Minuten nennt, würde er stören */
const oldWalkNote = (e) => isWalkRun(e.name) && !!(e.sug && e.sug.reason) && /^(Am Anfang )?\d+ Minuten? laufen, 2 Minuten gehen/.test(e.notes || '');
/* Vergleichen nur mit derselben Art Einheit: lockere nicht mit schnellen, kurze Läufe nicht mit dem langen */
const distOf = (x) => (x.target && parseDist(x.target.reps)) || meanDist(x.sets);
const easyOf = (x) => !!(x.target && x.target.rpe != null && x.target.rpe <= EASY_RPE);
const nearDist = (a, b) => !a || !b || Math.abs(a - b) <= 0.25 * Math.max(a, b);
/* Stehen im Plan mehrere solche Einheiten, zählt die mit der ähnlichsten geplanten Strecke: Sonst würde die kurze mit der langen mitwachsen */
function sameUnit(p, name, dist, easy) {
  const others = !p || !dist ? [] : p.days.flatMap((d) => d.exercises).filter((e) => sameKey(e.name) === sameKey(name) && (e.rpe != null && e.rpe <= EASY_RPE) === easy).map((e) => parseDist(e.reps)).filter((v) => v && v !== dist);
  return (x) => { const v = distOf(x); return easyOf(x) === easy && nearDist(v, dist) && !(v && others.some((o) => Math.abs(o - v) < Math.abs(dist - v))); };
}
/* Läufe heißen je nach Plan verschieden. Gab es diese Übung noch nie, hilft der letzte andere lockere Lauf */
function lastEasyRun() {
  for (const w of S.workouts) {
    const e = w.deload ? null : exMerged(w).find((x) => (x.mode || 'kraft') === 'strecke' && isRun(x.name) && !isWarm(x.name) && easyOf(x) && x.sets.some((s) => s.sec > 0 && s.dist > 0));
    if (e) return { date: w.startedAt, sets: e.sets, target: e.target || null, mode: 'strecke' };
  }
  return null;
}
/* Nächste Ausdauer-Einheit. Rückgabe: dist und sec je Abschnitt, n = Zahl der Abschnitte, grow = heute mehr als letztes Mal, same = die Werte vom letzten Mal (wenn die Beine müde sind).
   Locker: Die Strecke bleibt beim Plan. Wer weiter läuft, darf um 10 % steigern, die weitere Strecke gilt erst, wenn sie zweimal locker ging. Ein harter oder schlechter Tag setzt keine neue Vorgabe.
   Schnell: erst mehr Abschnitte oder etwas weiter, dann schneller und wieder mit der Zahl aus dem Plan.
   Für jeden Lauf gilt: nie mehr als 10 % über dem längsten der letzten 30 Tage, gerechnet über die ganze Einheit. */
/* Schwimmen in Bahnen: Steht dieselbe Strecke an zwei Tagen, nur unterschiedlich oft (7 × 200 m und 9 × 200 m), zählt jeder Tag für sich */
const ownDay = (p, day, ex) => !!p && !!day && p.days.some((d) => d !== day && d.exercises.some((e) => sameKey(e.name) === sameKey(ex.name) && e.reps === ex.reps && (e.sets || 1) !== (ex.sets || 1)));
function nextRun(ex, p, info, last) {
  const mode = 'strecke', dist = parseDist(ex.reps) || 0, N = ex.sets || 1, easy = ex.rpe != null && ex.rpe <= EASY_RPE, run = isRun(ex.name), light = !!(info && info.deload), calm = calmWeek(p), ring = inCircuit(ex, p);
  const day = p && ex.id ? p.days.find((d) => d.exercises.some((e) => e.id === ex.id)) : null, twin = (e) => sameKey(e.name) === sameKey(ex.name) && e.reps === ex.reps, legs = day ? Math.max(1, day.exercises.filter(twin).length) : 1, one = N === 1 && legs === 1; // legs = Läufe zwischen den Stationen
  const like = sameUnit(p, ex.name, dist, easy), kind = (x) => easyOf(x) === easy, find = (g) => (last && g(last) ? last : lastPerformance(ex.name, null, mode, g)), timed = (x) => (x ? x.sets.filter((s) => s.sec > 0 && s.dist > 0) : []);
  const apart = ownDay(p, day, ex), here = apart && last ? lastPerformance(ex.name, (w) => w.dayId === day.id, mode, like) : null;
  const src = last ? here || find(like) || find(kind) : null, seen = src || last, base = { lastText: seen ? setsText(seen.sets, mode) : '', date: seen ? seen.date : null };
  const lim = run ? runLimit() : null, rest = lim && day ? day.exercises.reduce((a, e) => a + (modeOf(e) === mode && isRun(e.name) && !twin(e) ? (parseDist(e.reps) || 0) * (e.sets || 1) : 0), 0) : 0;
  const cut = (n, d) => { // erst weniger Abschnitte, dann kürzere
    if (!lim || !lim.top || n * legs * d + rest <= lim.cap + 1) return [n, d, ''];
    const room = Math.max(lim.cap * 0.4, lim.cap - rest), tip = `Deine längste Strecke im letzten Monat waren ${fmtDist(lim.top)}, deshalb ${rest || n > 1 || legs > 1 ? 'heute etwas weniger' : `heute höchstens ${fmtDist(roundDist(room, Math.floor))}`}.`;
    if (n < 2) return [1, roundDist(room / legs, Math.floor), tip];
    const k = Math.max(2, Math.min(n, Math.floor(room / d))); return [k, k * d > room * 1.2 ? roundDist(room / k, Math.floor) : d, tip];
  };
  const other = run && easy && !src && !isWarm(ex.name) ? lastEasyRun() : null, ref = timed(src).length ? src : timed(other).length ? other : null;
  const calmTip = calm && easy && day && (day.exercises.find((e) => e.id === ex.id) || {}).rpe > EASY_RPE ? 'Wiedereinstieg: In den ersten Wochen bleibt auch dieser Tag ruhig.' : '';
  // Wochen seit der letzten Einheit in dieser Sportart. Ausdauer lässt schneller nach als Kraft, deshalb zählt hier nicht das Training insgesamt
  const seenW = S.workouts.find((w) => (w.exercises || []).some((e) => (run ? isRun(e.name) : sameKey(e.name) === sameKey(ex.name)))), off = seenW ? (Date.now() - seenW.startedAt) / DAY : 0, wks = nOf(Math.floor(off / 7), 'Woche', 'Wochen');
  if (!ref) { // noch keine Werte: Die App nennt nur etwas, wenn der Plan heute nicht passt
    let [n, d, tip] = cut(N, dist);
    if (lim && !lim.top && dist) { if (N > 1) n = Math.max(2, Math.ceil(N / 2)); else d = Math.min(dist, Math.max(1000, roundDist(dist * 0.5))); tip = `Dein letzter Lauf ist ${wks} her, fang heute mit weniger wieder an.`; }
    if (light && !isWarm(ex.name)) { if (N > 1) n = deloadSets(N); else d = lightDist(dist); tip = lightTxt(info); }
    if (tip && d !== dist && !light) tip = `Im Plan stehen ${fmtDist(dist)}. ${tip}`;
    tip = [calmTip, tip].filter(Boolean).join(' ');
    if (!tip) return last ? Object.assign(base, { reason: last && !easy && easyOf(last) ? 'Ab heute darf es hier wieder zügig werden.' : '' }) : (() => { const o = lastPerformance(ex.name); return o ? { lastText: setsText(o.sets, o.mode), date: o.date, reason: '' } : null; })();
    return Object.assign(base, dist ? { n, dist: d } : {}, { reason: tip, fresh: !last });
  }
  const ok = timed(ref), was = one ? sumDist(ok) : meanDist(ok), known = !!src && like(src) && (!apart || src === here), planned = ref.target ? parseDist(ref.target.reps) : 0, same = known && (!planned || !dist || planned === dist), rec = (src && src.rec) || {};
  const aim = same ? rec.d || dist || was : dist || was, far = (x) => (one ? sumDist(timed(x)) : meanDist(timed(x))), tough = (x) => Math.max(0, ...x.sets.map((s) => s.rpe || 0)) >= 7.5;
  const before = src ? lastPerformance(ex.name, (w) => w.startedAt < src.date && src.date - w.startedAt < 56 * DAY && (!apart || w.dayId === day.id), mode, like) : null, down = (m) => { const u = m < 5000 ? 100 : 500; return Math.floor(m / u + 1e-6) * u; };
  let n = N, d = dist || was, tip = '', grow = false;
  if (isWarm(ex.name)) return Object.assign(base, { sec: Math.round((paceOf(ok) * d) / 1000), dist: d, easy: true, reason: 'Ganz locker.' });
  if (easy) {
    // Tempo aus einem harten Lauf ist kein lockeres Tempo: Dann zählt der letzte ruhige, sonst 10 % langsamer
    const hard = tough(ref), cool = !hard ? ref : before && timed(before).length && !tough(before) ? before : null, pace = paceOf(timed(cool || ref)) * (cool ? 1 : 1.1), from = far(cool || ref), sec = (x) => Math.round((Math.max(pace, paceFor(pace, from, x)) * x) / 1000);
    const out = (o) => { const goal = o.n || N; return Object.assign(base, { sec: sec(o.dist), easy: true }, o, goal > 1 || N > 1 ? { n: goal } : {}); };
    if (isWalkRun(ex.name)) { const x = light ? lightDist(d) : d; return out({ dist: x, reason: light ? `${lightTxt(info)} Gehpausen wie beim letzten Mal.` : walkRunTip(ex, p, sec(x)) }); }
    const did = ok.length, goal = same ? rec.n || (src.target && src.target.sets) || N : N, max = Math.round(N * 1.5);
    if (one && same) {
      const b = before && timed(before).length ? far(before) : 0;
      if (was > aim * 1.1) { d = hard ? aim : Math.max(aim * 1.1, Math.min(was, b)); tip = d >= was * 0.98 ? '' : hard ? 'Letztes Mal war viel weiter als geplant und anstrengend. Heute wieder nach Plan.' : 'Letztes Mal war weiter als geplant. So weit wird es erst nach und nach.'; }
      else if (was < aim * 0.9) { d = b && b < aim * 0.9 ? Math.max(was, b) : aim; if (d < aim) tip = 'Die letzten beiden Male waren kürzer, deshalb heute nicht mehr.'; }
      else d = Math.max(was, aim);
      d = roundDist(d, Math.floor);
    }
    if (!one && same) n = Math.max(2, Math.min(max, Math.max(N, goal)));
    const longest = one && (!p || !p.days.some((x) => x.exercises.some((e) => (run ? isRun(e.name) : sameKey(e.name) === sameKey(ex.name)) && e.rpe <= EASY_RPE && parseDist(e.reps) > (dist || d)))), top = run && longest ? longGoal(p, dist) : 0;
    if (off > 14) { // nach zwei Wochen Pause kürzer, nach vier Wochen mit der Hälfte
      const k = off > 28 ? 0.5 : 0.75; if (one) d = Math.min(d, Math.max(1000, roundDist(d * k))); else n = Math.max(2, Math.ceil(n * k));
      tip = `${run ? 'Dein letzter Lauf' : 'Das letzte Mal'} ist ${wks} her, fang heute mit ${one ? `etwa ${fmtDist(d)}` : 'weniger Abschnitten'} wieder an.`;
    } else if (same && !light && !calm && off <= GAP_DAYS && !hard && !tip) {
      if (one && top && was >= aim * 0.95) {
        const back = lim ? Math.min(top, down(lim.top)) : 0, next = back > d * 1.1 ? Math.min(back, down(d * 1.25)) : Math.min(top, lim ? lim.cap - rest : Infinity, down(Math.min(d * 1.1, d + 1000)));
        if (next > d) { tip = back > d * 1.1 ? 'So weit bist du diesen Monat schon gelaufen.' : `Heute etwas weiter: ${fmtDist(next)} statt ${fmtDist(d)}.`; d = next; grow = true; }
        else if (d >= top) tip = 'Weiter muss der lange Lauf für dein Ziel nicht werden.';
      } else if (N > 1 && did >= goal && n < max) { n = Math.min(max, Math.max(n, did) + 1); grow = true; tip = 'Heute ein Abschnitt mehr als letztes Mal.'; }
    } else if (hard && !tip) tip = one ? `Letztes Mal war es anstrengend, bleib heute bei ${fmtDist(d)}.` : `Letztes Mal war es anstrengend, bleib bei ${n} Abschnitten.`;
    const [cn, cd, ct] = cut(n, d); if (ct) { tip = `${dist && cd !== dist ? `Im Plan stehen ${fmtDist(dist)}. ` : ''}${ct}`; n = cn; d = cd; if (d <= was) grow = false; }
    if (light) { if (one) d = lightDist(d); else n = deloadSets(n); tip = lightTxt(info); grow = false; }
    if (!tip && longest && !calm) { const u = d >= 10000 ? 500 : 100, more = Math.min(Math.floor((d * 1.1) / u + 1e-6) * u, lim ? lim.cap - rest : Infinity); if (more > d) tip = `Fühlt es sich leicht an, dürfen es bis zu ${fmtDist(more)} sein.`; }
    const talk = hard ? `Locker heißt: Du kannst dabei reden. Schneller als etwa ${fmtPace(pace, ex.name)} muss es nicht werden.` : `Locker bleiben. ${other ? 'Beim letzten Lauf' : 'Letztes Mal'} waren es ${fmtPace(paceOf(ok), ex.name)}, schneller muss es nicht werden.`;
    return out({ dist: d, n, grow, same: grow ? { dist: one ? roundDist(was) : d, n: one ? 1 : Math.min(did, n) } : null, reason: `${calmTip ? calmTip + ' ' : ''}${talk} ${tip}`.trim() });
  }
  // Schnelle Einheiten
  const goalR = src.target && src.target.rpe != null ? src.target.rpe : ex.rpe, rp = ok.map((s) => s.rpe).filter((v) => v != null), hard = rp.length > 0 && goalR != null && rp.reduce((a, v) => a + v, 0) / rp.length >= goalR + 1;
  const goal = legs > 1 ? (src.target && src.target.sets) || legs : rec.n || (src.target && src.target.sets) || N, max = Math.min(N + 2, Math.round(N * 1.5)), did = ok.length, close = Math.abs(was - (dist || was)) <= (dist || was) * 0.05, avg = one ? '' : 'Ø ';
  let pace = paceOf(ok), k = 1; const old = before && timed(before).length ? paceFor(paceOf(timed(before)), far(before), was) : 0, asked = rec.s && rec.d ? rec.s / (rec.d / 1000) : 0; let note = [];
  if (same && old && pace > old * 1.05) { // langsamer als davor: nach einer Pause schrittweise zurück, nach einem schlechten Tag zählt das Mal davor
    if (asked && pace <= asked * 1.03) pace = Math.max(old, pace * 0.97); else { pace = old; note.push('Letztes Mal lief es langsamer als sonst, deshalb zählt das Training davor.'); }
  }
  if (same) { d = legs > 1 || ring || one ? aim : dist || was; if (!one && legs === 1 && !ring) n = Math.max(2, Math.min(max, Math.max(N, goal))); }
  const sec = (x) => Math.round((paceFor(pace, was, x) * k * x) / 1000), prev = { n, dist: d }, tempo = (x) => (!one && isBike(ex.name) ? fmtPace((sec(x) * 1000) / x, ex.name) : fmtTime(sec(x)));
  if (off > GAP_DAYS) {
    if (off >= BREAK_DAYS) { if (one || legs > 1) d = roundDist(d * 0.75); else n = Math.max(2, Math.ceil(n * 0.6)); k = 1.05; note = [`${wks} Pause: ${one || legs > 1 ? 'kürzer' : 'weniger Abschnitte'} und etwas ruhiger wieder anfangen.`]; }
    else note.push('Nach der Pause erst einmal wie letztes Mal.');
  } else if (!known || !close && !same) note = [`Geschätzt aus deinem letzten Mal mit ${fmtDist(was)} (${fmtPace(pace, ex.name)}).`];
  else if (hard) note.push(`Letztes Mal war es härter als geplant. Halte das Tempo (${avg}${tempo(d)}), schneller muss es nicht werden.`);
  else if (same && did < goal) note.push(`Schaff erst alle ${goal} Abschnitte im gleichen Tempo.`);
  else if (same && was < aim * 0.97) note.push(`Schaff erst die ganzen ${fmtDist(aim)}.`);
  else if (same && was > aim * 1.05) note = [`Geschätzt aus deinem letzten Mal mit ${fmtDist(was)} (${fmtPace(pace, ex.name)}).`];
  else if (same && !light && !note.length) {
    const more = (x) => { d = x; grow = true; note.push(`Heute ${fmtDist(d)} statt ${fmtDist(prev.dist)}, im gleichen Tempo.`); }, faster = (t) => { k = 0.98; grow = true; note.push(t); };
    if (legs > 1 && d < 1000) more(Math.min(1000, d + 100));
    else if (ring && d + (dist >= 1000 ? 100 : 50) <= dist * 1.5) more(d + (dist >= 1000 ? 100 : 50));
    else if (!one && legs === 1 && !ring) { if (n < max) { n = Math.min(max, Math.max(n, did) + 1); grow = true; note.push(`Heute ${n} statt ${did} Abschnitte, im gleichen Tempo (Ø ${tempo(d)}).`); } else { n = N; faster(`Das hat geklappt. Jetzt wieder ${N} Abschnitte, dafür etwas schneller.`); } }
    else if (one && !ring && dist >= 3000 && ex.rpe < 9) { const x = roundDist(d * 1.08); if (x <= dist * 1.3) more(x); else { d = dist; faster(`Das hat geklappt. Jetzt wieder ${fmtDist(dist)}, dafür etwas schneller.`); } }
    else note.push(`Ziel: gleich schnell oder schneller als letztes Mal (${avg}${tempo(d)}).`);
  }
  const [cn, cd, ct] = cut(n, d); if (ct) { note = [ct]; n = cn; d = cd; k = 1; grow = false; }
  if (light) { if (one || legs > 1) d = lightDist(prev.dist); else n = deloadSets(prev.n); k = 1; note = [lightTxt(info)]; grow = false; }
  if (!note.length) note.push(`Ziel: gleich schnell oder schneller als letztes Mal (${avg}${tempo(d)}).`);
  return Object.assign(base, { sec: sec(d), dist: d, grow, same: grow ? { dist: prev.dist, n: prev.n } : null, reason: note.join(' ') }, N > 1 ? { n } : {});
}
/* Tragen, Schlitten, Ausfallschritte auf Strecke: Die Strecke bleibt, gesteigert wird das Gewicht.
   Eine Stufe mehr, wenn alle Sätze die Strecke geschafft haben und nicht klar schwerer waren als geplant.
   Für einen Hyrox ist das Gewicht fest: Mit dem Wettkampfgewicht zählt ab dann die Zeit */
function nextCarry(ex, p, info, last) {
  const lad = ladder(ex.name), w = maxKg(last.sets), dist = parseDist(ex.reps) || meanDist(last.sets), kg = (v) => fmt(v, 2) + ' kg', lighter = Math.min(lad.round(w * 0.9), lad.down(w));
  const goal = (x) => (x.target && x.target.rpe != null ? x.target.rpe : ex.rpe != null ? ex.rpe : 8);
  const avg = (x) => { const l = x.sets.map((s) => s.rpe).filter((v) => v != null); return l.length ? l.reduce((a, v) => a + v, 0) / l.length : null; };
  const far = (x) => { const d = distOf(x); return x.sets.every((s) => (s.dist || 0) >= d * 0.95); };
  const ok = (x) => far(x) && !(avg(x) != null && avg(x) >= goal(x) + 1), felt = avg(last), air = ok(last) && felt != null && felt <= goal(last) - 1;
  const out = (o) => Object.assign({ carry: true, dist, weight: null, prev: w || null, lastText: setsText(last.sets, 'strecke'), date: last.date, air, braked: !!last.held }, o);
  // Ausfallschritte, Monster Walk und Ähnliches gehen auch ohne Gewicht, Tragen und Schlitten nicht
  if (!w && ['carry', 'sledpush', 'sledpull'].includes(exGroup(ex.name))) return out({ reason: 'Trag auch das Gewicht ein, dann rechnet die App mit.' });
  if (!w) return out(info && info.deload ? { deload: true, reason: 'Deload: halbe Sätze. Locker bleiben.' } : { reason: ok(last) ? 'Die Strecke sitzt. Jetzt darf es ein paar Meter weiter gehen oder etwas Gewicht dazukommen.' : 'Bleib bei dieser Strecke, bis du sie in jedem Satz sauber schaffst.' });
  if (info && info.deload) return out({ weight: lighter, deload: true, reason: `Deload: halbe Sätze${lighter < w ? `, ${Math.round((1 - lighter / w) * 100)} % leichter` : ''}. Locker bleiben.` });
  const gap = trainingGap(last.date), long = gap >= 2 * BREAK_DAYS, away = Math.floor((Date.now() - last.date) / DAY), rare = gap < BREAK_DAYS && away >= 2 * BREAK_DAYS;
  if ((gap >= BREAK_DAYS || rare) && !(air && !long)) { const less = long && !air && lighter < w; return out({ weight: less ? lighter : w, reason: `${rare ? `Diese Übung war ${Math.floor(away / 7)} Wochen nicht dran` : `${Math.floor(gap / 7)} Wochen Trainingspause`}: ${less ? 'etwas leichter wieder einsteigen' : 'erst wieder auf den alten Stand kommen'}, dann steigern.` }); }
  // „Zweimal zu schwer“ heißt zweimal direkt hintereinander. Ein neues Gewicht bekommt immer eine zweite Chance
  const past = (x) => lastPerformance(ex.name, (y) => y.startedAt < x.date, 'strecke', (y) => sameLen(distOf(y), dist)), before = past(last);
  if (!ok(last)) return before && maxKg(before.sets) >= w && !ok(before) && lighter < w ? out({ weight: lighter, reason: `${kg(w)} waren zweimal hintereinander zu schwer, deshalb etwas leichter.` })
    : out({ weight: w, reason: far(last) ? 'Gleiches Gewicht, bis es sich leichter anfühlt.' : `Gleiches Gewicht. Schaff erst die ganzen ${fmtDist(distOf(last))}.` });
  if (dist > distOf(last) * 1.25) return out({ weight: w, reason: 'Die Strecke ist länger als letztes Mal, deshalb erst einmal gleiches Gewicht.' });
  let nx = Math.max(lad.up(w), lad.round(w * 1.05));
  if (nx <= w) return out({ weight: w, reason: 'Schwerer geht es an diesem Gerät nicht. Geh zügiger oder etwas weiter.' });
  const race = p && p.type === 'hyrox' ? raceKg(ex.name) : 0, times = last.sets.map((s) => s.sec).filter((v) => v > 0), fast = times.length ? `Ziel: schneller als ${fmtTime(times.reduce((a, v) => a + v, 0) / times.length)} für ${fmtDist(distOf(last))}.` : 'Trag auch die Zeit ein, dann siehst du, ob du schneller wirst.';
  if (race && w >= race * 0.97) return out({ weight: w, reason: `${w > race * 1.03 ? `Das ist schon mehr als im Rennen (${kg(race)}).` : 'Das ist das Gewicht aus dem Rennen.'} Jetzt zählt die Zeit. ${fast}` });
  if (race && nx > race) nx = race;
  if (felt == null && !(before && ok(before))) return out({ weight: w, reason: 'Gleiches Gewicht. Klappt es noch einmal, gibt es mehr.' });
  if (felt != null && nx > w * 1.15 && felt > goal(last) - 1) return out({ weight: w, reason: `Gleiches Gewicht. ${kg(nx)} sind ein großer Schritt, der kommt, sobald es sich leichter anfühlt.` });
  // War das nächste Gewicht vor Kurzem noch zu schwer, kommt es erst nach drei guten Einheiten wieder oder wenn es sich klar leichter anfühlt. Sonst pendelt es
  if (!air) {
    let n = 1, x = before; while (x && ok(x) && maxKg(x.sets) >= w && maxKg(x.sets) < nx) { n++; x = past(x); }
    if (n < 3 && x && maxKg(x.sets) > w && maxKg(x.sets) <= nx + 1e-9 && last.date - x.date < 56 * DAY) return out({ weight: w, reason: `Gleiches Gewicht. ${kg(nx)} waren vor Kurzem noch zu schwer, der Schritt kommt nach drei guten Trainings.` });
  }
  return out({ weight: nx, reason: `${kg(w)} hast du über ${fmtDist(distOf(last))} geschafft, also mehr Gewicht.` });
}
/* Beim Tragen zählt nur die gleiche Strecke: 28 kg über 40 m und 26 kg über 50 m sind zwei verschiedene Aufgaben */
const sameLen = (a, b) => !a || !b || Math.abs(a - b) <= 0.1 * Math.max(a, b);
/* Wall Balls: Der Ball ist im Rennen vorgegeben, gesteigert werden die Wiederholungen. Ein schwererer kommt nur, solange er leichter ist als im Rennen */
function nextBall(ex, p, info, last) {
  const w = maxKg(last.sets), rg = parseRange(ex.reps) || { lo: 15, hi: 20 }, race = raceKg(ex.name), reps = Math.min(...last.sets.map((s) => s.reps || 0)), top = rg.hi + 10, kg = (v) => fmt(v, 2) + ' kg';
  const rp = last.sets.map((s) => s.rpe).filter((v) => v != null), goal = last.target && last.target.rpe != null ? last.target.rpe : 8, hard = rp.length > 0 && rp.reduce((a, v) => a + v, 0) / rp.length >= goal + 1;
  const out = (o) => Object.assign({ weight: w || null, reps: rg.lo, prev: w || null, lastReps: Math.max(1, reps), help: false, lastText: setsText(last.sets, 'kraft'), date: last.date, braked: !!last.held }, o);
  if (info && info.deload) return out({ deload: true, reason: 'Deload: halbe Sätze, sauber werfen.' });
  if (reps < rg.lo) return out({ reason: `Schaff erst ${rg.lo} in jedem Satz.` });
  if (hard) return out({ reps, reason: 'Gleich viele, bis es sich leichter anfühlt.' });
  if (reps < top) return out({ reps: Math.min(top, reps + 2), reason: 'Gleicher Ball, zwei Würfe mehr. Im Rennen sind es 100 am Stück.' });
  if (w && race && w < race - 0.5) return out({ weight: race, reps: rg.lo, reason: `Das sitzt. Jetzt der Ball aus dem Rennen: ${kg(race)}.` });
  return out({ reps: top, reason: 'So viele am Stück reichen im Training. Mach jetzt lieber kürzere Pausen.' });
}
/* Beim Dehnen dauert es irgendwann lang genug. MOVING sind Bewegungen, keine Haltepositionen */
const REACH = 'Die Zeit passt. Geh lieber etwas weiter in die Position, solange es angenehm zieht.', MOVING = ['90/90 Hüftmobilisation', 'Brustwirbelsäulen-Rotation', 'Katze-Kuh', 'Schulterkreisen mit Band oder Handtuch', 'Ausfallschritt mit Drehung'];
function nextStep(ex, p, at) {
  const mode = modeOf(ex), carry = mode === 'strecke' && isCarry(ex.name), len = carry ? parseDist(ex.reps) : 0;
  const last = (len && lastPerformance(ex.name, null, mode, (x) => sameLen(distOf(x), len))) || lastPerformance(ex.name, null, mode);
  if (kept(ex, p) && (last || ex.kg > 0)) return keepStep(ex, p, last);
  if (isEndur(ex)) { const y = at || cyclePos(p); return nextRun(ex, p, y.easy ? { deload: true, easy: true } : rirAt(p, y), last); }
  if (!last) { const other = lastPerformance(ex.name); return other ? { lastText: setsText(other.sets, other.mode), date: other.date, reason: '' } : ex.kg > 0 && mode === 'kraft' ? firstKg(ex, 'Startgewicht aus deinem Plan.') : null; }
  const lastText = setsText(last.sets, last.mode), date = last.date, pos = at || cyclePos(p), info = rirAt(p, pos);
  if (mode === 'zeit') {
    const best = Math.max(0, ...last.sets.map((s) => s.sec || 0)), rg = parseRangeSec(ex.reps);
    if (sportOf(ex.name)) return { sec: best, weight: null, reason: `${Object.keys(sportOf(ex.name)).length ? 'Zählt bei der Erholung mit. ' : ''}Steigern musst du hier nichts.`, lastText, date };
    const wt = Math.max(0, ...last.sets.map((s) => s.weight || 0)) || null;
    if (info && info.deload) return { sec: rg ? (rg.lo >= 600 ? Math.round((rg.lo * 0.6) / 60) * 60 : rg.lo) : best, weight: wt, reason: rg && rg.lo >= 600 ? lightTxt(info) : 'Deload: halbe Sätze, ruhiger.', lastText, date };
    if (pos.easy) return { sec: rg ? Math.min(rg.hi, Math.max(rg.lo, best)) : best, weight: wt, held: true, reason: CALM_TXT, lastText, date };
    // Über das Ziel hinaus wird nicht verlängert: Beim Dehnen bringt mehr Zeit kaum etwas, beim Halten ist eine schwerere Variante besser
    const top = rg ? rg.hi : 60, soft = !!p && p.type === 'mobility', mob = isStretch(ex.name) || (soft && !catEntry(ex.name)), hard = variantOf(ex.name, 1);
    // Beim Halten zählen alle Sätze, nicht nur der beste. Fehlen welche, ist das Ziel noch nicht geschafft
    const held = last.sets.filter((s) => !s.drop && s.sec > 0).map((s) => s.sec), few = !mob && best < 600 && held.length > 0, want = Math.max(1, (last.target || {}).sets || held.length), all = few && held.length >= want, mean = few ? Math.round(held.reduce((a, v) => a + v, 0) / held.length) : best;
    if (few && best >= top && !(all && Math.min(...held) >= top)) return { sec: top, weight: wt, reason: all || Math.min(...held) < top ? `Schaff erst alle Sätze mit ${fmtDur(top)}.` : `So lange reicht. Mach beim nächsten Mal alle ${want} Sätze.`, lastText, date };
    if (best >= top) return { sec: top, weight: wt, reason: isSteady(ex.name) ? 'So lange reicht. Schwerer wird es, wenn du die Arme vor der Brust verschränkst oder den Kopf langsam drehst.' : mob && top < 600 ? (MOVING.includes((catEntry(ex.name) || {}).n) ? 'Die Zeit passt. Beweg dich ruhig und so weit, wie es angenehm ist.' : REACH) : ENDURANCE_GROUPS.includes(exGroup(ex.name)) ? (ex.rpe != null && ex.rpe <= EASY_RPE ? 'Die Zeit passt. Bleib locker, länger oder schneller muss es nicht werden.' : 'Ziel geschafft. Mach es jetzt lieber etwas zügiger statt länger.') : top >= 600 || !exGroup(ex.name) ? 'Die Zeit passt. Länger muss es nicht werden.' : soft ? 'So lange reicht. Halte ruhig und atme dabei weiter.'
      : `Ziel geschafft. Statt länger lieber ${wt ? 'etwas mehr Gewicht' : hard ? `etwas Gewicht oder „${hard}“` : 'etwas Gewicht oder eine schwerere Variante'}.`, alt: wt || soft || mob || isSteady(ex.name) ? '' : hard, lastText, date };
    if (rg && mean < rg.lo) return { sec: rg.lo, weight: wt, reason: `Ziel sind mindestens ${fmtDur(rg.lo)}.`, lastText, date };
    return { sec: Math.min(top, mean + (mean >= 600 ? 120 : mean >= 120 ? 15 : 5)), weight: wt, reason: 'Heute etwas länger als letztes Mal.', lastText, date };
  }
  if (carry) return nextCarry(ex, p, info, last);
  if (isBall(ex.name) && !repList(ex.reps)) return nextBall(ex, p, info, last);
  return nextLift(ex, p, pos, info, last);
}
/* Selbst eingetragenes Gewicht aus dem Plan (ex.kg). Eine Schätzung ist das nie, ohne Eintrag bleibt das erste Gewicht leer */
function firstKg(ex, reason) {
  const r = parseRange(ex.reps), l = repList(ex.reps), help = ASSISTED.test(ex.name);
  return Object.assign({ weight: ex.kg, reps: r ? r.lo : null, help, fresh: true, reason }, l ? { sets: l.map((n) => ({ w: ex.kg, r: n })) } : {});
}
/* „So lassen“: für eine Übung (ex.keep) oder den ganzen Plan (p.flat = 2), zum Beispiel vom Arzt oder Trainer. Dann bleibt alles, wie es ist, auch in leichten Wochen */
const kept = (ex, p) => !!(ex.keep || (p && p.flat === 2));
function keepStep(ex, p, last) {
  const reason = 'Bleibt gleich, so hast du es eingestellt.', mode = modeOf(ex), kraft = mode === 'kraft', o = { kept: true, lastText: last ? setsText(last.sets, last.mode) : '', date: last ? last.date : null, reason };
  if (!last) return Object.assign(o, kraft ? firstKg(ex, reason) : { weight: ex.kg, carry: mode === 'strecke' && isCarry(ex.name), dist: mode === 'strecke' ? parseDist(ex.reps) : null, sec: mode === 'zeit' ? (parseRangeSec(ex.reps) || {}).lo : null });
  const kg = ex.kg > 0 ? ex.kg : maxKg(last.sets) || null;
  if (mode === 'zeit') { const r = parseRangeSec(ex.reps), best = Math.max(0, ...last.sets.map((s) => s.sec || 0)); return Object.assign(o, { sec: r ? Math.min(r.hi, Math.max(r.lo, best)) : best, weight: kg }); }
  if (mode === 'strecke') {
    const d = parseDist(ex.reps) || meanDist(last.sets), t = last.sets.filter((s) => s.sec > 0 && s.dist > 0); if (isCarry(ex.name)) return Object.assign(o, { carry: true, dist: d, weight: kg, prev: maxKg(last.sets) || null });
    return Object.assign(o, { dist: d, easy: ex.rpe != null && ex.rpe <= EASY_RPE }, t.length ? { sec: Math.round((paceFor(paceOf(t), meanDist(t), d) * d) / 1000) } : {}, ex.sets > 1 ? { n: ex.sets } : {});
  }
  const M = loadModel(ex.name), x = evenSets(last), W = workSets(x, M), tri = ex.kg > 0 ? null : pyramid(x, M), r = parseRange(ex.reps), l = repList(ex.reps), got = Math.max(1, Math.round(W.sets.reduce((a, s) => a + (s.reps || 0), 0) / (W.sets.length || 1))), w = ex.kg > 0 ? ex.kg : W.w || null;
  const sets = tri ? tri.list.map((s, i) => ({ w: s.weight, r: l ? listAt(l, i) : s.reps })) : l ? Array.from({ length: ex.sets || l.length }, (_, i) => ({ w: w || 0, r: listAt(l, i) })) : null;
  return Object.assign(o, { weight: w, prev: W.w || null, reps: r ? Math.min(r.hi, Math.max(r.lo, got)) : got, lastReps: got, help: M.help && w > 0 }, sets ? { sets } : {});
}
/* Kürzere Läufe: in der leichten Woche und in ruhigen Wochen */
const lightRun = (ex, p) => isEndur(ex) && !kept(ex, p) && !!((curRir(p) || {}).deload || cyclePos(p).easy);
/* So viele Sätze sind heute dran: bei Intervallen aus dem Vorschlag, im Deload die Hälfte, in ruhigen Wochen zwei Drittel */
const setCount = (ex, p, s) => (s && s.n ? s.n : kept(ex, p) ? ex.sets : (curRir(p) || {}).deload || lightRun(ex, p) ? deloadSets(ex.sets) : cyclePos(p).easy ? calmSets(ex.sets) : ex.sets);
/* Steht die Übung im Plan in einem Zirkel? Dort wachsen Übungen ohne Gewicht nur bis 15, sonst wird aus dem Zirkel eine einzige Übung */
const inCircuit = (ex, p) => !!(p && ex.id) && p.days.some((d) => { const i = d.exercises.findIndex((e) => e.id === ex.id); return i >= 0 && !!(ssInfo(d.exercises)[i] || {}).zirkel; });
/* Kraftübung: Gewicht und Wiederholungen fürs nächste Mal */
function nextLift(ex, p, pos, info, last) {
  const wann = pos.abs !== cyclePos(p).abs ? 'nächste Woche' : 'diese Woche', Wann = wann[0].toUpperCase() + wann.slice(1), dl = !!(info && info.deload);
  const range = parseRange(ex.reps), M = loadModel(ex.name), lad = ladder(ex.name); // nur Gewichte, die es wirklich gibt
  const list = repList(ex.reps), aims = (n) => Array.from({ length: Math.max(1, ex.sets || (list || []).length) }, (_, i) => Math.max(1, listAt(list, i) + n - range.lo)); // list = eigene Vorgabe je Satz, gerechnet wird mit der kleinsten
  const zone = !range ? '' : list ? list.join('/') : range.lo === range.hi ? `${range.lo}` : `${range.lo}–${range.hi}`;
  const tRir = Math.max(0, 10 - (ex.rpe != null ? ex.rpe : 8)); // Wiederholungen im Tank, die diese Woche das Ziel sind
  // Schwerer heißt mehr Gewicht, an der Maschine mit Hilfe weniger Hilfe. Zählt das Körpergewicht mit, geht es bis 0 kg Zusatzgewicht herunter
  const up = M.help ? lad.down : lad.up;
  const down = (w) => (M.help ? (lad.up(w) < M.body - 5 ? lad.up(w) : w) : M.body && w <= lad.min + 1e-9 ? 0 : lad.down(w));
  const setFor = (kg) => { const w = M.help ? M.body - kg : kg - M.body; return M.body && !M.help && w < lad.min / 2 ? 0 : lad.round(w); }; // einzustellendes Gewicht für eine Last
  const nm = (w) => (M.help ? `${fmt(w, 2)} kg Hilfe` : !M.body ? `${fmt(w, 2)} kg` : w ? `${fmt(w, 2)} kg Zusatzgewicht` : 'ohne Zusatzgewicht');
  // Nur mit Training im gleichen Wiederholungsbereich vergleichen (z. B. 5er-Tag nicht mit 12er-Tag).
  // Steht die Übung im Plan mit zwei verschiedenen Bereichen (schwerer und leichterer Tag), läuft jeder Tag ganz für sich weiter
  const shape = (reps) => { const r = parseRange(reps); return r && Object.assign(r, { list: repList(reps) }); }, alike = (a, b) => (!a && !b) || (!!a && !!b && Array.from({ length: Math.max(a.length, b.length) }).every((_, i) => listAt(a, i) === listAt(b, i)));
  const rg = (x) => (x && x.target ? shape(x.target.reps) : null), equal = (r) => !range || !r || (r.lo === range.lo && r.hi === range.hi && alike(r.list, list));
  const split = !!(range && p) && p.days.some((d) => d.exercises.some((e) => sameKey(e.name) === sameKey(ex.name) && modeOf(e) === 'kraft' && !equal(shape(e.reps))));
  const fit = (x) => { const r = rg(x); return equal(r) || (!split && !r.list && !list && r.lo <= range.hi + 2 && r.hi >= range.lo - 2); };
  const prior = (x) => lastPerformance(ex.name, (w) => w.startedAt < x.date && x.date - w.startedAt < 56 * DAY, 'kraft', fit);
  // Anderer Bereich als bisher: das Gewicht aus der geschätzten Maximalkraft umrechnen, Gewicht × (1 + (Wiederholungen + Tank) / 30)
  const convert = (x, text) => {
    const l = workSets(x, M).sets, e1 = Math.max(0, ...l.map((s) => e1rm(M.kg(s.weight, x.date), Math.min(15, (s.reps || 0) + rirOf(s, x.target))))); if (!(e1 > 0)) return null;
    const most = Math.max(0, ...l.map((s) => s.reps || 0)), load = (n) => setFor(((n > most ? 0.95 : 1) * e1) / (1 + Math.min(n + tRir, 15) / 30)); // Hochrechnen auf mehr Wiederholungen überschätzt leicht, daher dort 5 % vorsichtiger
    const wt = load(range.lo);
    return Object.assign({ weight: (dl ? setFor(M.kg(wt) * 0.9) : wt) || null, reps: range.lo, help: M.help, deload: dl, reason: text, lastText: setsText(x.sets, x.mode), date: x.date }, list && !dl ? { sets: aims(range.lo).map((n) => ({ w: load(n), r: n })) } : {});
  };
  let src = fit(last) ? last : lastPerformance(ex.name, (w) => Date.now() - w.startedAt < 56 * DAY, 'kraft', fit), skip = '', shot = null, other = '';
  if (!src) { const c = last.sets.some((s) => s.weight > 0) && convert(last, 'Geschätzt aus deinem letzten Training mit anderem Wiederholungsbereich. Bei Bedarf anpassen.'); if (c) return c; src = last; }
  const from = src; // das steht als „Zuletzt“ da
  let before = evenSets(prior(src)); src = evenSets(src);
  /* Ein einzelnes Training, das aus der Reihe fällt, setzt nicht die neue Vorgabe: ein Maximalversuch, ein bewusst leichter Tag, ein vergessenes Gewicht
     oder ein schwacher Tag direkt vor einem neuen Zyklus. Dann zählt das Training davor. Hatte die App selbst so leicht vorgeschlagen, ist es kein Ausreißer. */
  if (before) {
    const a = workSets(src, M), b = workSets(before, M), ka = M.kg(a.w), kb = M.kg(b.w), rp = src.sets.filter((s) => !s.drop && s.rpe != null).map((s) => 10 - s.rpe), t = tankOf(src.target);
    const asked = src.rec ? !!src.rec.w && ka >= M.kg(src.rec.w) * 0.97 : t - tankOf(before.target) >= 1;
    if (b.w && !a.w && (M.help || !M.body)) skip = 'Letztes Mal fehlte das Gewicht.';
    else if (a.w && b.w && ka >= kb * 1.15 && a.sets.every((s) => (s.reps || 0) < (rg(src) || { lo: 1 }).lo * 0.6)) { skip = 'Der schwere Versuch vom letzten Mal zählt nicht als Vorgabe.'; shot = src; }
    else if (a.w && b.w && ka <= kb * 0.85 && !asked && (rp.length ? rp.reduce((x, v) => x + v, 0) / rp.length >= t + 2 : a.sets.every((s) => (s.reps || 0) >= (rg(src) || { lo: 1 }).lo))) skip = 'Letztes Mal war es leicht, deshalb zählt das Training davor.';
    else if (a.w && b.w && ka < kb * 0.97 && !asked && a.done * 2 <= a.plan && a.done < b.done) skip = `Letztes Mal ${a.done === 1 ? 'war es nur 1 Satz' : `waren es nur ${a.done} Sätze`}, deshalb zählt das Training davor.`;
    else if (a.w && b.w && p && p.repeat && src.cycle < pos.cycle && kb >= ka - 1e-9 && effortOf(before, 0, null, 0, M).e1 > effortOf(src, 0, null, 0, M).e1 * 1.05) skip = 'Letztes Mal lief es schwächer als sonst, deshalb zählt das Training davor.';
    if (skip) { src = before; before = evenSets(prior(src)); }
    else if (!dl && a.w && b.w && ka <= kb * 0.85 && !asked && ka > 0) other = ` Davor waren es ${nm(b.w)}. War das letzte Mal ein anderes Gerät, nimm hier wieder dein altes Gewicht.`;
  }
  // Tippt jemand immer 0 im Tank und schafft trotzdem alles, glaubt die App der 0 nach drei Trainings nicht mehr
  const third = before && evenSets(prior(before)), habit = !!third && [src, before, third].every(flatZero), plain = (x) => Object.assign({}, x, { sets: x.sets.map((s) => Object.assign({}, s, { rpe: null })) });
  if (habit) { src = plain(src); before = plain(before); }
  // Pyramide: Gesteigert wird nur der schwerste Satz, die anderen behalten ihren Abstand
  const tri = pyramid(src, M), topOnly = (x, t) => Object.assign({}, x, { sets: t.tops, target: Object.assign({}, x.target, { sets: t.tops.length }) });
  if (tri) { const t = before && pyramid(before, M); src = topOnly(src, tri); if (t) before = topOnly(before, t); }
  const alone = !!tri || (workSets(src, M).sets.length === 1 && src.sets.filter((s) => !s.drop).length > 1); // von Satz zu Satz schwerer: Es zählt nur der schwerste
  const each = tri ? 'im schwersten Satz' : list ? '' : 'in jedem Satz', all = alone ? 'im schwersten Satz' : 'in allen Sätzen', allS = alone ? 'den schwersten Satz' : 'alle Sätze';
  // So viele Wiederholungen sind gemeint, wenn die Rechnung n sagt: bei 12/10/8 je Satz andere
  const topAim = tri && list ? listAt(list, tri.list.indexOf(tri.top)) - range.lo : 0, count = (n) => (list && !tri ? aims(n).join('/') : `${n + topAim}`), wdh = (n) => (list && !tri ? count(n) : nOf(n + topAim, 'Wiederholung', 'Wiederholungen'));
  const own = !!list && !tri, lowT = !range ? '' : own ? zone : `${range.lo + topAim}`, highT = !range ? '' : own ? zone : `${range.hi + topAim}`, allT = own ? zone : `${highT} in allen Sätzen`, goalT = `Unter dem ${range && range.lo === range.hi ? 'Ziel' : 'Zielbereich'} (${tri && list ? highT : zone}) geblieben`;
  // Kein Tank eingetragen, aber wieder gesteigert und im letzten Satz so stark wie im ersten: Dann war wohl mehr drin
  let cur = effortOf(src, tRir, null, 0, M), quick = false;
  if (before && cur.sets.length > 1 && src.sets.every((s) => s.rpe == null) && cur.sets.every((x) => x.same && x.reps === cur.sets[0].reps)) {
    const was = effortOf(before, tRir, cur.w, 0, M);
    quick = (M.help ? was.w >= cur.w : was.w <= cur.w) && cur.can - was.can >= 0.9;
    if (quick) cur = effortOf(src, tRir, null, 1, M);
  }
  const topW = cur.w, topKg = M.kg(topW), wasT = tankOf(src.target), logged = src.sets.some((s) => s.rpe != null), air = logged && !cur.faded && cur.rir - wasT >= 1 && (!range || cur.reps >= range.lo);
  const used = workSets(src, M).sets.map((s) => ({ w: s.weight || 0, r: realReps(s) })), uneven = used.some((s) => s.w !== used[0].w || s.r !== used[0].r);
  const out = (o) => {
    const r = Object.assign(o, { weight: o.weight || null, lastText: setsText(from.sets, from.mode), date: from.date, prev: topW || null, lastReps: Math.max(1, Math.floor(cur.reps + 0.01)), help: M.help && topW > 0, air, braked: !!src.held });
    if (tri && r.weight && !r.deload) {
      const goal = (s, i) => (tri.tops.includes(s) ? r.reps + (list ? listAt(list, i) - range.lo : 0) : list ? listAt(list, i) : s.reps);
      r.sets = tri.list.map((s, i) => ({ w: tri.tops.includes(s) ? r.weight : r.weight === topW ? s.weight : lad.round((s.weight * r.weight) / topW), r: goal(s, i) }));
      r.lastSets = tri.list.map((s) => ({ w: s.weight, r: realReps(s) }));
      r.reason += r.weight === topW ? (list ? ' Die anderen Sätze nach Plan.' : ' Die anderen Sätze wie letztes Mal.') : ' Die anderen Sätze gehen mit.';
    } else if (list && !r.deload && r.reps) { r.sets = aims(r.reps).map((n) => ({ w: r.weight || 0, r: n })); r.lastSets = used; } else if (uneven) r.lastSets = used;
    if (skip) { r.skip = skip; if (!r.deload) r.reason = `${skip} ${r.reason}`; }
    r.reason = r.reason.replace(/ +(?=[ .,:])/g, '') + other;
    if (habit && !r.deload) r.reason += ' Du trägst immer 0 im Tank ein und schaffst trotzdem überall gleich viel. Ging wirklich keine mehr?';
    return r;
  };
  const more = Math.floor(cur.can) + 1; // was bei diesem Wochenziel in jedem Satz drin ist, plus eine Wiederholung Fortschritt
  const inRange = (r) => (range ? Math.min(range.hi, Math.max(range.lo, r)) : r);
  if (dl) {
    const w = topW ? setFor(topKg * 0.9) : 0, less = topW > 0 && M.kg(w) < topKg - 1e-9;
    const fits = M.kg(w) ? 30 * (cur.e1 / M.kg(w) - 1) - Math.max(4, tRir) + 0.05 : cur.can; // so viele gehen damit locker
    // Ohne Gewicht nie unter etwa 60 % vom letzten Mal, sonst ist es keine Übung mehr
    return out({ deload: true, weight: w, reps: !range ? null : !topW ? Math.max(1, Math.round(cur.reps * 0.6)) : Math.max(1, Math.min(range.lo, Math.max(Math.round(cur.reps * 0.6), Math.floor(fits)))), reason: !topW ? 'Deload: halbe Sätze. Locker bleiben und aufhören, bevor es schwer wird.'
      : !less ? `Deload: halbe Sätze. ${down(topW) !== topW ? 'Der nächste Schritt nach unten wäre groß' : 'Leichter geht es hier nicht'}, also bleib bei dem Gewicht und geh nicht ans Limit.`
      : `Deload: halbe Sätze, ${M.help ? 'mehr Hilfe' : M.body ? (w ? 'weniger Zusatzgewicht' : 'ohne Zusatzgewicht') : `${Math.round((1 - w / topW) * 100)} % leichter`}. Locker bleiben.` });
  }
  const reach = (w, e1 = cur.e1) => (M.kg(w) ? 30 * (e1 / M.kg(w) - 1) - tRir + 0.05 : cur.can); // geschätzte Wiederholungen mit Gewicht w bei diesem Wochenziel
  const repsAt = (w, e1) => { const r = Math.floor(reach(w, e1)); return r >= range.lo - 1 ? inRange(r) : Math.max(1, r); };
  // Nach einer echten Trainingspause nicht steigern: erst gleich viel, ab 6 Wochen 10 % leichter, ab 3 Monaten 20 %. War es zuletzt klar zu leicht, geht es normal weiter.
  // Kam nur diese Übung lange nicht vor, zählt das erst ab 6 Wochen und nie als Grund für weniger Gewicht
  const seen = S.workouts.find((w) => (w.exercises || []).some((x) => sameKey(x.name) === sameKey(ex.name))), since = seen ? seen.startedAt : src.date, gap = trainingGap(since), long = gap >= 2 * BREAK_DAYS, away = Math.floor((Date.now() - since) / DAY), rare = gap < BREAK_DAYS && away >= 2 * BREAK_DAYS;
  if ((gap >= BREAK_DAYS || rare) && !(air && !long)) {
    let w = topW;
    if (long && topW && !air) { const v = setFor(topKg * (gap >= 90 ? 0.8 : 0.9)); if (M.kg(v) < topKg) w = v; }
    // Passt der Bereich mit dem geplanten Tank nicht mehr, noch etwas leichter, aber nicht viel zu leicht
    if (range && topW) while (reach(w) < range.lo - 0.5 && down(w) !== w && reach(down(w)) < range.hi + 1) w = down(w);
    const r = Math.max(1, Math.min(Math.floor((cur.reps + 0.01) * (long && !topW ? (gap >= 90 ? 0.6 : 0.8) : 1)), Math.floor(reach(w)) || 1, range ? range.hi : 300));
    return out({ weight: w, reps: r, reason: `${rare ? `Diese Übung war ${Math.floor(away / 7)} Wochen nicht dran` : `${Math.floor(gap / 7)} Wochen Trainingspause`}: ${(long && !air) || M.kg(w) < topKg - 1e-9 ? (gap >= 90 && !air ? 'klar leichter wieder einsteigen' : 'etwas leichter wieder einsteigen') : 'erst wieder auf den alten Stand kommen'}, dann steigern.` });
  }
  // Nach einem schweren Einzelversuch: Er zeigt, was geht. Trotzdem höchstens 15 % mehr als beim letzten normalen Training
  if (shot && range && topW) {
    const e1 = effortOf(shot, tRir, null, 0, M).e1 * 0.95; let w = topW;
    while (up(w) !== w && M.kg(up(w)) <= topKg * 1.15 + 1e-9 && reach(up(w), e1) >= range.lo) w = up(w);
    if (w !== topW) return out({ weight: w, reps: repsAt(w, e1), reason: `Er zeigt aber, dass mehr geht: heute ${nm(w)}.` });
  }
  // Neuer Bereich im Plan, und das alte Gewicht passt nicht dazu
  if (range && topW && rg(src) && !equal(rg(src)) && (cur.can < range.lo - 1 || cur.can > range.hi + 1)) { const c = convert(src, `Neuer Bereich im Plan (${zone} Wiederholungen): Das Gewicht ist dafür neu berechnet.`); if (c && (c.weight || 0) !== topW) return c; }
  // Wall Balls, Burpees und Sprünge steigen nicht über mehr Gewicht
  const ce = catEntry(ex.name), ball = isBall(ex.name), jump = !!ce && ce.n === 'Broad Jumps', ring = inCircuit(ex, p), most = ring ? Math.max(15, range ? range.hi : 0) : 30;
  const enough = ring ? `${most} reichen im Zirkel. Mach lieber eine Runde mehr oder kürzere Pausen.` : '';
  if (range && (ball || jump || (ce && ce.n === 'Burpees' && !topW))) {
    const r = Math.max(1, Math.min(jump ? range.hi : most, more)), g = ball && topW ? 'Gleicher Ball. ' : '';
    return out({ weight: topW, reps: r, reason: jump && more > range.hi ? `${wdh(range.hi)} reichen. Spring lieber etwas weiter statt öfter.` : more > most ? enough || `30 am Stück reichen. Werde jetzt schneller${ball ? ' oder nimm einen schwereren Ball' : ''}.`
      : r > range.hi ? `${g}Mit Absicht mehr als ${range.hi}: Hier steigerst du dich über Wiederholungen am Stück, bis ${most}.` : `${g}${r > cur.reps ? 'Versuch' : 'Mach'} ${wdh(r)} am Stück.` });
  }
  const slack = range && range.lo >= 10 ? 2 : 1; // so weit darf ein neues Gewicht anfangs unter dem Bereich liegen
  // Alle Sätze am oberen Ende des Bereichs? Gemacht sein müssen mindestens zwei Drittel der geplanten Sätze
  const full = range && cur.sets.length > 0 && cur.sets.every((x) => x.can >= range.hi - 0.01 || (x.same && x.reps >= range.hi && x.rir >= tRir - 1));
  const few = !tri && cur.done < cur.plan * (2 / 3) - 1e-9;
  if (range && topW && lad.own && !lad.own.some((v) => Math.abs(v - topW) < 0.01) && !(full && !few && up(topW) !== topW && reach(up(topW)) >= range.lo - slack)) { // letztes Gewicht gibt es an diesem Gerät nicht
    const next = up(topW); let w = lad.round(topW);
    while (down(w) !== w && reach(w) < range.lo) w = down(w);
    const lower = M.kg(w) < topKg, r = Math.min(30, Math.max(repsAt(w), lower ? Math.floor(reach(w)) : 0));
    return out({ weight: w, reps: r, reason: `${fmt(topW, 2)} kg gibt es in deiner Liste nicht${lower && next !== topW && reach(next) < range.lo ? `, und ${nm(next)} sind für ${lowT} Wiederholungen noch zu ${M.help ? 'wenig' : 'schwer'}` : ''}. Deshalb ${nm(w)}${r > range.hi ? `, dafür mit Absicht mehr als ${highT} Wiederholungen` : ''}.` });
  }
  // calm = diese Woche ist mehr im Tank geplant als beim letzten Mal, meist weil ein neuer Zyklus beginnt
  const calm = tRir - wasT >= 1;
  if (range && topW && p && p.repeat && pos.cycle > 1 && src.cycle < pos.cycle) {
    const ref = lastPerformance(ex.name, (w) => (w.cycle || 1) === pos.cycle - 1 && w.week === pos.week, 'kraft', fit);
    const rt = ref ? workSets(ref, M).w : 0, w = rt ? up(rt) : 0;
    // Schafft jemand mit diesem Gewicht schon mehr als den Bereich, gilt der Stand von zuletzt
    if (rt && w !== rt && M.kg(w) >= topKg - 1e-9 && reach(w) >= range.lo - (calm ? 0.5 : slack) && !(w === topW && cur.can > range.hi)) return out({ weight: w, reps: repsAt(w), reason: `Neuer Zyklus: ${M.help ? 'etwas weniger Hilfe' : 'etwas mehr'} als in Woche ${pos.week} des letzten Zyklus (${nm(rt)}).` });
  }
  if (range && topW && calm && cur.can < range.lo - 0.5) {
    // Wer in jedem Satz alles schafft, wird nicht leichter gesetzt, nur weil überall 0 im Tank steht
    if (habit) return out({ weight: topW, reps: inRange(Math.floor(cur.reps + 0.01)), reason: 'Gleiches Gewicht.' });
    // Mit dem alten Gewicht wäre der Bereich nur ohne den geplanten Tank drin: so viel leichter, dass beides passt
    let w = down(topW);
    while (down(w) !== w && reach(w) < range.lo - 0.3) w = down(w);
    const stay = Math.round(cur.can), fits = w !== topW && reach(w) >= range.lo - 0.5;
    if (fits && (reach(w) < range.hi + 1 || stay < 3)) return out({ weight: w, reps: Math.min(30, Math.max(repsAt(w), Math.floor(reach(w)))), reason: `${Wann} ist mehr im Tank geplant, deshalb ${M.help ? 'etwas mehr Hilfe' : w ? 'etwas leichter' : 'ohne Zusatzgewicht'}. Das ist Absicht und kein Rückschritt.` });
    return out({ weight: topW, reps: Math.max(1, stay), reason: `${Wann} ist mehr im Tank geplant, deshalb reichen ${wdh(Math.max(1, stay))}.${fits ? ` ${M.help || w ? `${nm(w)} wären` : 'Ohne Zusatzgewicht wäre es'} zu leicht.` : ''}` });
  }
  const spare = !quick && cur.rir - wasT >= 1; // mehr Luft als geplant
  const lessTank = !quick && cur.rir - tRir >= 1; // diese Woche weniger im Tank als letztes Mal
  const rpeP = !!p && !isRir(p), tank = tRir >= 1 ? (rpeP ? `Diesmal nur bis RPE ${fmt(10 - tRir)}, deshalb nur ` : `Diesmal ${fmt(tRir)} im Tank lassen, deshalb nur `) : '';
  const why = (r) => (quick ? `Du steigerst dich leicht, also gleich etwas mehr: ${wdh(r)} ${each}.` : cur.faded && logged ? `Versuch ${wdh(r)} ${each}. Zuletzt wurden es von Satz zu Satz weniger, da war wohl weniger im Tank als eingetragen.` : spare && r - cur.reps >= 2 ? `Letztes Mal war es leichter als geplant. Versuch ${wdh(r)} ${each}.`
    : lessTank ? `${Wann} gehst du näher ans Limit. Versuch ${wdh(r)} ${each}.` : `Versuch ${wdh(r)} ${each}.`);
  const aim = (r) => (r > cur.reps ? why(r) : cur.reps - r >= 1.5 && tank && !cur.faded ? `${tank}${count(r)} ${each}.` : `Mach ${wdh(r)} ${each}.${cur.faded && logged ? ' Zuletzt wurden es von Satz zu Satz weniger, da war wohl weniger im Tank als eingetragen.' : ''}`);
  const part = `Letztes Mal ${cur.done === 1 ? 'war es nur 1 Satz' : `waren es nur ${cur.done} Sätze`} von ${cur.plan}.`;
  // Ohne eingetragenes Gewicht: nur Wiederholungen, über den Bereich hinaus bis 30 (im Zirkel bis 15)
  if (!topW) {
    const r = Math.max(1, Math.min(most, more)), c = catEntry(ex.name);
    // Hantel, Kabel oder Maschine: Ein Gewicht war sicher drauf, es fehlt nur der Eintrag
    if (range && !M.body && c && ['gym', 'kh', 'lh'].includes(c.e)) { const n = Math.max(1, Math.min(range.hi, more)); return out(full && !few ? { reps: range.lo, reason: `Du schaffst ${allT}. Nimm etwas mehr Gewicht und trag es ein, dann rechnet die App mit.` } : { reps: n, reason: `${aim(n)} Trag auch das Gewicht ein, dann rechnet die App mit.` }); }
    const harderBand = M.help && BAND_HELP.test(ex.name) ? variantOf(ex.name, 1) : ''; // ein Band hilft nicht in festen Kilo
    if (M.help && full && !few) return out({ reps: range.lo, alt: harderBand, band: BAND_HELP.test(ex.name), reason: `Du schaffst ${allT}. ${BAND_HELP.test(ex.name) ? `Nimm jetzt ein leichteres Band${harderBand ? ` oder versuch „${harderBand}“ ohne Hilfe` : ''}.` : 'Stell weniger Hilfe ein und trag die Kilo ein, dann rechnet die App mit.'}` });
    if (!range || (r >= range.lo && r <= range.hi)) return out({ reps: r, reason: aim(r) });
    if (r < range.lo) {
      // Zweimal weit unter dem Ziel: eine leichtere Variante bringt mehr als wochenlang 4 von 12
      const was = before ? effortOf(before, tRir, null, 0, M) : null, easier = was && cur.reps < range.lo * 0.6 && was.reps < range.lo * 0.6 ? variantOf(ex.name, -1) : '';
      return out({ reps: r, alt: easier, reason: `${cur.reps - r >= 1.5 && tank ? `${tank}${count(r)} ${each}. So arbeitest du dich sauber an ${lowT} heran.` : `Arbeite dich an ${lowT} heran: ${r > cur.reps ? 'versuch' : 'mach'} ${wdh(r)} ${each}.`}${easier ? ` Schneller geht es, wenn du erst einmal „${easier}“ machst.` : ''}` });
    }
    if (few) return out({ reps: range.hi, reason: `${part} Schaff erst ${own ? zone : `${highT} in allen`}.` });
    // Mit Hilfe geht es nie über den Bereich hinaus: erst in allen Sätzen oben ankommen, dann weniger Hilfe
    if (M.help) return out({ reps: range.hi, reason: `${aim(range.hi)} ${BAND_HELP.test(ex.name) ? 'Danach ist ein leichteres Band dran.' : 'Danach geht es mit weniger Hilfe weiter.'}` });
    const harder = variantOf(ex.name, 1), band = bandEx(ex.name), next = band ? `ein stärkeres Band${harder ? ` oder „${harder}“` : ''}` : `Zusatzgewicht${M.body ? ' (bei kg eintragen)' : ''} oder ${harder ? `„${harder}“` : 'eine schwerere Variante'}`;
    const fresh = band && !ring && more > most; // band = ab jetzt mit einem anderen Band
    return out({ reps: fresh ? range.lo : r, alt: ring ? '' : harder, band: fresh, reason: more > most ? enough || `30 Wiederholungen reichen. Nimm jetzt ${next}.` : range.hi <= 6 ? `Du schaffst ${allT}. Für mehr Kraft nimm jetzt ${next}, sonst steigere die Wiederholungen.` : `Mit Absicht mehr als ${highT}: ${band ? 'Mit demselben Band' : 'Ohne Zusatzgewicht'} steigerst du dich über Wiederholungen, bis ${most}. Schneller geht es mit ${next.replace('eine schwerere', 'einer schwereren').replace('ein stärkeres', 'einem stärkeren')}.` });
  }
  if (!range) return out({ weight: topW, reps: Math.max(1, more), reason: 'Gleiches Gewicht. ' + aim(Math.max(1, more)) });
  const same = skip ? `Weiter mit ${nm(topW)}. ` : M.help ? 'Gleiche Hilfe. ' : 'Gleiches Gewicht. ';
  if (full && few) return out({ weight: topW, reps: Math.min(range.hi, Math.max(range.lo, Math.floor(cur.reps + 0.01))), reason: `${part} Schaff ${nm(topW)} erst in allen, dann gibt es ${M.help ? 'weniger Hilfe' : 'mehr'}.` });
  if (full) {
    // Das schwerste Gewicht, mit dem der Bereich noch drin ist. Mit der Langhantel und bei feinen Stufen höchstens 5 %, sonst 10 % oder zwei Schritte. War es klar zu leicht 20 %.
    // Zählt das Körpergewicht mit, wären 10 % der ganzen Last zu viel auf einmal, dort sind es zwei Schritte und bei klar zu leicht 10 %
    const one = up(topW), two = up(one), light = cur.can - range.hi >= 3, bar = !!ce && ce.e === 'lh', fine = M.kg(one) < topKg * 1.025;
    const share = light ? (M.body ? 1.1 : 1.2) : M.body ? 1 : bar || fine ? 1.05 : 1.1, cap = Math.max(topKg * share, M.kg(bar && !light ? one : two)) + 1e-9;
    if (one === topW) return M.help ? out({ weight: topW, reps: range.hi, reason: 'Weniger Hilfe geht am Gerät kaum. Probier jetzt die Übung ohne Hilfe, auch wenn es am Anfang nur wenige Wiederholungen sind.' })
      : out({ weight: topW, reps: Math.min(30, Math.max(range.hi, more)), reason: `${fmt(topW, 2)} kg ist das schwerste Gewicht in deiner Liste. Steigere dich mit mehr Wiederholungen oder lass das Gewicht langsamer herunter.${calm ? ` ${Wann} bleibt mehr im Tank.` : ''}` });
    let w = one;
    while (up(w) !== w && M.kg(up(w)) <= cap && reach(up(w)) >= range.lo) w = up(w);
    /* Feste Vorgabe wie 4 × 6 und nur ein kleiner Schritt: Die Wiederholungen bleiben, wie sie im Plan stehen, und das Gewicht steigt.
       Sofort, wenn das Ziel mit dem neuen Gewicht noch sicher drin ist (0,2 Wiederholungen Luft), sonst nach dem zweiten Mal mit mindestens 1 im Tank */
    if (range.lo === range.hi && M.kg(one) <= topKg * 1.05 + 1e-9 && reach(w) < range.lo) {
      const was = before && effortOf(before, tRir, null, 0, M), again = !!was && Math.abs(M.kg(was.w) - topKg) < 1e-6 && was.reps >= range.lo - 0.01 && cur.rir >= 0.95;
      if (again || 30 * (cur.e1 / M.kg(one) - 1) >= range.lo + 0.2) return out({ weight: one, reps: range.lo, reason: `${nm(topW)} schaffst du ${all}, also ${M.help ? 'weniger Hilfe' : 'mehr Gewicht'}. Die Wiederholungen bleiben gleich.` });
      return out({ weight: topW, reps: range.lo, reason: `${M.help ? 'Gleiche Hilfe' : 'Gleiches Gewicht'}. Klappt es noch einmal ${rpeP ? 'mit höchstens RPE 9' : 'und du hast dabei mindestens 1 im Tank'}, gibt es ${M.help ? 'weniger Hilfe' : 'mehr'}.` });
    }
    if (reach(w) >= range.lo - slack) {
      const r = repsAt(w), big = light && M.kg(w) >= M.kg(two) - 1e-9 && w !== one;
      return out({ weight: w, reps: r, reason: (big ? `${nm(topW)} ${M.help ? 'war' : 'waren'} klar zu ${M.help ? 'viel' : 'leicht'}, deshalb gleich ein größerer Schritt.` : M.help ? `Mit ${nm(topW)} schaffst du ${allS}, also weniger Hilfe.` : M.body ? `Mit ${nm(topW)} schaffst du ${allS}, also etwas mehr.` : `${nm(topW)} schaffst du ${all}, also mehr Gewicht.`)
        + (r < range.lo ? (own ? ' Etwas weniger Wiederholungen sind am Anfang ok.' : ` Weniger als ${lowT} Wiederholungen sind am Anfang ok.`) : '') });
    }
    // Großer Schritt, oft bei leichten Hanteln: mit dem alten Gewicht über den Bereich hinaus, bis das neue sicher geht.
    // Bis etwa 30 Wiederholungen wächst der Muskel genauso. Der Text sagt immer, dass das Absicht ist und ab wann der Schritt kommt
    const pct = Math.round((M.kg(w) / topKg - 1) * 100), huge = pct >= 10, least = Math.max(4, range.lo - 4), big = huge ? `Der Schritt auf ${nm(w)} ist groß${M.help ? '' : ` (+${pct} %)`}` : `Für ${nm(w)} fehlt noch etwas`;
    if (cur.can >= range.hi + OVER_REPS && reach(w) >= least) return out({ weight: w, reps: Math.floor(reach(w)), reason: `${big}: Fang mit ${wdh(Math.floor(reach(w)))} an und arbeite dich wieder hoch.` });
    const needs = (n) => Math.ceil(30 * ((M.kg(w) / topKg) * (1 + (n + tRir - 0.05) / 30) - 1) - tRir - 1e-6); // so viele mit dem alten Gewicht entsprechen n mit dem neuen
    const r = Math.min(30, Math.max(range.hi + 1, more));
    const goal = Math.max(r, Math.min(needs(range.lo - slack), Math.max(range.hi + OVER_REPS, needs(least))));
    const known = lad.own || (S.exset[exSlug(ex.name)] || {}).step; // sonst kennt die App nur den üblichen Schritt, vielleicht gibt es etwas dazwischen
    const when = goal + tRir <= 30 ? `${huge ? 'Er' : 'Der Schritt'} kommt, sobald du etwa ${count(goal)} ${each} schaffst${tRir >= 1 ? (rpeP ? `, bei RPE ${fmt(10 - tRir)}` : ` und noch ${fmt(tRir)} im Tank hast`) : ''}.${known || !huge || cur.reps > range.hi ? '' : ' Gibt es etwas dazwischen? Dann trag es über ••• bei „Notiz & kg“ ein.'}`
      : `${known ? 'Steigere' : 'Nimm ein Gewicht dazwischen, wenn es eins gibt. Sonst steigere'} dich bis 30 Wiederholungen. Danach lass das Gewicht langsamer herunter oder probier ${nm(w)}.`;
    return out({ weight: topW, reps: r, reason: `Mit Absicht mehr als ${highT}: ${big}. ${when}` });
  }
  const old = before && effortOf(before, tRir, topW, 0, M), oldKg = old ? M.kg(old.w) : 0;
  if (cur.reps < range.lo && cur.can < range.lo) {
    // Unter dem Bereich: leichter erst, wenn es kein einzelner schwacher Tag und kein frisch erhöhtes Gewicht ist.
    // Zweimal weit darunter oder fast nichts geschafft: dann auf jeden Fall leichter, sonst steht die Übung wochenlang
    const again = Math.min(range.lo, Math.max(1, more)), tiny = cur.reps < range.lo * 0.5, twice = !!old && oldKg >= topKg - 1e-9 && cur.reps < range.lo * 0.75 && old.reps < range.lo * 0.75;
    if (!tiny && !twice) {
      if (old && oldKg >= topKg && old.reps >= range.lo) return out({ weight: topW, reps: range.lo, reason: 'Letztes Mal lief es schwächer als sonst. Ein Tag zählt noch nicht, also gleiches Gewicht noch einmal.' });
      if (oldKg > 0 && oldKg < topKg && cur.can >= range.lo - 4) return out({ weight: topW, reps: again, reason: `${M.help ? `Mit ${nm(topW)} trainierst du erst seit Kurzem` : `${nm(topW)} sind noch neu für dich`}. Bleib dabei und versuch ${wdh(again)} ${each}.` });
      if (old && oldKg === topKg && cur.can > old.can + 0.3) return out({ weight: topW, reps: again, reason: `Es geht aufwärts. Versuch ${wdh(again)} ${each}.` });
    }
    // Wäre das leichtere Gewicht schon wieder am oberen Ende, lohnt sich das Pendeln nicht. Es zählt das bessere der letzten beiden Trainings
    const low = down(topW), best = old && oldKg === topKg ? Math.max(cur.e1, old.e1) : cur.e1;
    if (!tiny && !twice && low !== topW && cur.can >= 3 && reach(low, best) >= range.hi - 1) return out({ weight: topW, reps: again, reason: `${M.help || low ? `${nm(low)} wären` : 'Ohne Zusatzgewicht wäre es'} zu ${M.help ? 'viel' : 'leicht'}. Bleib bei ${nm(topW)} und versuch ${wdh(again)} ${each}.` });
    // Nach einem einzelnen Einbruch zählt die Mitte aus beiden Trainings, sonst fiele das Gewicht viel zu weit
    const e1 = tiny && !twice && old && old.e1 > cur.e1 ? (cur.e1 + old.e1) / 2 : cur.e1;
    let w = low;
    while (down(w) !== w && reach(w, e1) < range.lo) w = down(w);
    // Mit so vielen Wiederholungen, wie damit wirklich drin sind, sonst ist es viel zu leicht
    const got = Math.floor(reach(w, e1)), r = Math.max(range.lo, Math.min(30, got));
    // Leichter geht es nicht mehr und der Bereich ist trotzdem noch nicht drin
    if (w !== topW && got < range.lo) return out({ weight: w, reps: Math.max(1, got), reason: `${goalT}: ${M.help ? 'mehr Hilfe' : w ? 'erst einmal das leichteste Gewicht' : 'erst einmal ohne Zusatzgewicht'}. Arbeite dich dort an ${lowT} Wiederholungen heran.` });
    if (w !== topW && tiny && !twice && old && old.reps >= range.lo) return out({ weight: w, reps: r, reason: `Letztes Mal ging nur ein Bruchteil, deshalb heute ${M.help ? 'mehr Hilfe' : 'leichter'}. War es nur ein schlechter Tag, nimm ruhig wieder ${nm(topW)}.` });
    if (w !== topW) return out({ weight: w, reps: r, reason: r > range.hi && !M.help && w ? `${nm(topW)} sind noch zu schwer: zurück auf ${nm(w)}, dafür ${wdh(r)} ${each}.` : `${goalT}: ${M.help ? 'mehr Hilfe' : w ? 'etwas leichter' : 'erst einmal ohne Zusatzgewicht'}, dafür ${wdh(r)}.` });
    // Schon das leichteste Gewicht (oft die leere Stange) und trotzdem zweimal weit drunter
    if (low === topW && cur.reps < range.lo * 0.75 && old && old.reps < range.lo * 0.75) return out({ weight: topW, reps: again, swap: true, reason: `${nm(topW)} ${M.help ? 'ist' : 'sind'} schon das Leichteste hier und noch zu schwer. Tausch die Übung für ein paar Wochen gegen eine leichtere, zum Beispiel ${ce && ce.e === 'lh' ? 'mit Kurzhanteln oder an einer Maschine' : 'an einer Maschine'}.` });
    return out({ weight: topW, reps: again, reason: why(again) });
  }
  /* Bereich geschafft, aber nur am Limit statt mit dem geplanten Tank: nach dem zweiten Mal etwas leichter, bei Anfängern sofort, sie sollen sauber lernen.
     Gleich viele Wiederholungen in jedem Satz sprechen dagegen, dass es wirklich das Limit war (flatZero) */
  const maxed = (e, x) => !!e && e.sets.length > 1 && x.sets.every((s) => s.rpe != null) && !flatZero(x) && e.rir <= 0.5 && tankOf(x.target) >= 1.5 && e.can < range.lo - 1;
  if (maxed(cur, src) && (liftLevel(p) === 'anfaenger' || (oldKg === topKg && maxed(old, before)))) {
    let w = down(topW);
    while (down(w) !== w && reach(w) < range.lo - 0.5 && M.kg(down(w)) >= topKg * 0.85) w = down(w);
    if (w !== topW) return out({ weight: w, reps: Math.max(1, repsAt(w)), reason: `${M.help ? 'Etwas mehr Hilfe' : 'Etwas leichter'}: Du warst ${oldKg === topKg && maxed(old, before) ? 'zweimal' : 'zuletzt'} am Limit, geplant ${tRir >= 2 ? `sind ${fmt(tRir)}` : 'ist 1'} im Tank.` });
  }
  const r = inRange(more);
  return out({ weight: topW, reps: r, reason: same + aim(r) });
}
/* Sätze mit verschiedenen Vorgaben (Pyramide oder „wie letztes Mal“) einzeln, sonst eine Angabe für alle */
const sugSets = (s) => { const l = s.sets || [], w = l.length && l.every((x) => x.w === l[0].w) ? l[0].w : null; return w == null ? l.map((x) => `${fmt(x.w, 2)} × ${x.r}`).join(' · ') + (s.help ? ' kg Hilfe' : ' kg') : `${w ? fmt(w, 2) + (s.help ? ' kg Hilfe × ' : ' kg × ') : ''}${l.map((x) => x.r).join(', ')}`; };
const sugText = (s, mode) => mode === 'zeit' ? [s.sec ? fmtDur(s.sec) : '', s.weight ? fmt(s.weight, 2) + ' kg' : ''].filter(Boolean).join(' · ')
  : mode === 'strecke' ? (s.carry ? (s.weight ? `${fmt(s.weight, 2)} kg × ${fmtDist(s.dist)}` : '') : `${s.n > 1 ? s.n + ' × ' : ''}${s.sec ? `${s.dist ? fmtDist(s.dist) + ' in ' : ''}${s.easy ? 'etwa' : 'max.'} ${fmtTime(s.sec)}` : s.dist ? fmtDist(s.dist) : ''}`)
  : s.sets && s.sets.length ? sugSets(s) : [s.weight ? fmt(s.weight, 2) + (s.help ? ' kg Hilfe' : ' kg') : '', s.reps ? String(s.reps) : ''].filter(Boolean).join(' × ');

/* ---------- session ---------- */
function buildActiveEx(ex, p, hold) {
  const tr = targetRpe(ex, p), mode = modeOf(ex), sug = suggestion(Object.assign({}, ex, { rpe: tr }), p, null, hold);
  const n = setCount(ex, p, sug); // bei Intervallen steigt auch die Zahl der Abschnitte
  return Object.assign({
    id: uid(), planExId: ex.id || null, name: ex.name, mode, notes: ex.notes || '', ss: !!ex.ss,
    target: { sets: n, reps: ex.reps, rpe: tr, rest: ex.rest, label: targetLabel(ex, p) },
    sug,
    sets: Array.from({ length: n }, () => ({ w: '', r: '', t: '', d: '', rpe: '', done: false }))
  }, hold ? { hold: true } : {}, ex.keep ? { keep: true } : {}, ex.kg > 0 ? { kg: ex.kg } : {});
}
/* Der Plan läuft als Rotation: Nach dem zuletzt trainierten oder übersprungenen Tag kommt der nächste.
   Ein übersprungener Tag (p.skip) ist kein Training: Er zählt nirgends, nur die Rotation geht weiter. */
/* Übersprungene Tage, neuester zuerst: p.skip = {dayId, at, also: die davor} */
const skips = (p) => (p.skip ? [p.skip].concat(Array.isArray(p.skip.also) ? p.skip.also : []) : []);
/* Als Nächstes kommt der Tag, der am längsten nicht dran war. Wer der Reihe nach trainiert, merkt keinen Unterschied. Wer einmal springt, verliert so keinen Tag.
   Ein Tag, der noch nie dran war, reiht sich vor dem nächsten schon trainierten Tag der Liste ein, genau wie beim Durchzählen.
   again = abgebrochen, soll noch einmal drankommen: Der Tag bleibt vorn und zählt nicht als erledigt */
function nextDay(p) {
  if (!p || !p.days.length) return null;
  const full = p.days.filter((d) => d.exercises.length), l = full.length ? full : p.days, own = S.workouts.filter((w) => w.planId === p.id), sk = skips(p), t = {}, note = (id, at) => { if (at > (t[id] || 0)) t[id] = at; };
  const redo = own.length && own[0].again && !(sk.length && sk[0].at > own[0].startedAt) && l.find((d) => d.id === own[0].dayId); if (redo) return redo;
  own.forEach((w) => { if (!w.again) note(w.dayId, w.startedAt); }); sk.forEach((s) => note(s.dayId, s.at));
  const at = (i) => { for (let k = 0; k < l.length; k++) { const v = t[l[(i + k) % l.length].id]; if (v) return v - k; } return i; };
  return l[l.map((_, i) => i).reduce((a, i) => (at(i) < at(a) ? i : a))];
}
function skipDay(p, dayId) {
  const day = p.days.find((d) => d.id === dayId); if (!day) return;
  const last = (S.workouts.find((w) => w.planId === p.id && w.dayId === dayId) || { startedAt: 0 }).startedAt, also = skips(p).map((s) => ({ dayId: s.dayId, at: s.at })).slice(0, 12);
  S.ui.skipped = { planId: p.id, dayId, dayName: day.name, prev: p.skip || null, n: also.filter((s) => s.dayId === dayId && s.at > last).length + 1 };
  p.skip = { dayId, at: Date.now(), also };
}
function undoSkip() {
  const u = S.ui.skipped, p = u && planById(u.planId);
  if (p) { if (u.prev) p.skip = u.prev; else delete p.skip; }
  S.ui.skipped = null;
}
function skipNote(p, nd) {
  const u = S.ui.skipped;
  if (!u || u.planId !== p.id) return '';
  return `<section class="panel skip-note" role="status">
    <p><strong>${esc(u.dayName)} übersprungen.</strong> ${u.n > 2 ? `Das war jetzt ${u.n}-mal hintereinander, diese Muskeln kommen so nicht dran. Mach den Tag kürzer oder verteil seine Übungen auf die anderen Tage.` : 'Kein Problem, dein Plan und dein Fortschritt bleiben.'} ${nd ? `Als Nächstes kommt ${esc(nd.name)}.` : ''}</p>
    ${u.n > 2 ? `<button class="btn sm" type="button" data-act="day-fix" data-plan="${esc(p.id)}" data-day="${esc(u.dayId)}">Tag bearbeiten</button>` : ''}
    <button class="btn ghost" type="button" data-act="skip-undo">Rückgängig</button>
  </section>`;
}
let wakeLock = null;
/* Das iPhone gibt die Sperre frei, sobald die App in den Hintergrund geht. Deshalb bei Rückkehr und bei jedem Satz prüfen. */
function requestWake() {
  if (wakeLock && !wakeLock.released) return;
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { if (!S.active || (wakeLock && !wakeLock.released)) l.release(); else wakeLock = l; }).catch(() => {}); } catch (e) { /* not allowed */ }
}
function releaseWake() { try { if (wakeLock) wakeLock.release(); } catch (e) { /* ignore */ } wakeLock = null; }
function startWorkout(planId, dayId) {
  const p = planById(planId); if (!p) return;
  const day = p.days.find((d) => d.id === dayId); if (!day) return;
  const pos = cyclePos(p), r = curRir(p), rec = recoveryCheck(p, day);
  S.active = { id: uid(), planId: p.id, planName: p.name, dayId: day.id, dayName: day.name, startedAt: Date.now(), cycle: pos.cycle, week: pos.week, deload: !!(r && r.deload), scale: isRir(p) ? 'rir' : 'rpe', tired: rec ? rec.tired : [], exercises: day.exercises.map((ex) => buildActiveEx(ex, p, holdEx(rec, ex.name))) };
  if (pos.easy) S.active.easy = true;
  S.sel = p.id; S.ui.confirm = S.ui.newAsk = S.ui.outEx = null; S.ui.newEx = ''; save(); requestWake();
  go('training'); pageTo(0);
}
function workoutStats(w) {
  let sets = 0, vol = 0, dist = 0, sec = 0;
  (w.exercises || []).forEach((e) => { const help = ASSISTED.test(e.name), carry = isCarry(e.name) || !ENDURANCE_GROUPS.includes(exGroup(e.name)); e.sets.forEach((s) => { sets++; vol += help ? 0 : (s.weight || 0) * (s.reps || 0); dist += carry ? 0 : s.dist || 0; sec += s.sec || 0; }); }); // Hilfe ist kein bewegtes Gewicht, Tragen, Schlitten und Burpee-Sprünge sind keine Kilometer
  return { sets, vol, dist, sec };
}
/* ---------- Eingaben lesen ---------- */
/* Eine nackte Zahl ist mehrdeutig. Es gilt, was zum Ziel und zum Tempo passt: „68“ sind bei 250 m Sekunden, „25“ bei 5 km Minuten */
const PLAIN_NUM = /^\d+([.,]\d)?$/, topSpeed = (name, d) => (isBike(name) ? 17 : paceBase(name) === 100 ? 2.2 : paceBase(name) === 500 ? (d <= 500 ? 7.2 : 6.3) : d <= 400 ? 10.5 : d <= 1500 ? 8 : 7.2); // Meter pro Sekunde, schneller ist niemand
function readTime(v, d, name) {
  const s = str(v), t = parseDur(s, 'min'), n = num(s), ok = (x) => d / x >= 0.25 && d / x <= topSpeed(name, d);
  return PLAIN_NUM.test(s) && d > 0 && n > 0 && !ok(t) && ok(n) ? Math.round(n) : t;
}
/* Ist das Ziel in Minuten, sind es die getippten Zahlen auch. Ab 20 Minuten immer: „240“ beim Wandern sind 4 Stunden, nicht 4 Minuten */
function readSec(v, reps) {
  const s = str(v), n = num(s), goal = (parseRangeSec(reps) || {}).hi || 0, hm = s.match(/^(\d):([0-5]\d)$/);
  if (hm && goal >= 1800 && +hm[1] * 60 + +hm[2] < goal * 0.25) return +hm[1] * 3600 + +hm[2] * 60; // „1:30“ bei einem Ziel von 90 min sind Stunden
  return PLAIN_NUM.test(s) && goal >= 60 && n < goal * 0.25 && (goal >= 1200 || n * 60 <= goal * 3) ? Math.round(n * 60) : parseDur(s);
}
/* „1,5“ bei einem Ziel in Metern sind Kilometer, „12,5“ am 25-m-Schlitten bleiben Meter */
function readDist(v, reps) {
  const s = str(v), km = targetKm(reps), n = num(s), goal = parseDist(reps);
  return !km && goal && /^\d+([.,]\d+)?$/.test(s) && n < goal * 0.05 && n * 1000 <= goal * 20 ? Math.round(n * 1000) : parseDist(s, km);
}
const secText = (t, reps) => (t < 60 && readSec(String(t), reps) === t ? String(t) : fmtTime(t));
const distText = (d, reps) => (targetKm(reps) ? fmt(d / 1000, 3) : String(d));
/* Nach dem Haken steht im Feld, wie die App die Zahl verstanden hat. So fällt ein Missverständnis sofort auf */
function tidySet(s, e) {
  const mode = e.mode || 'kraft', reps = e.target.reps, d = mode === 'strecke' ? readDist(s.d, reps) : 0;
  if (str(s.t)) { const t = mode === 'zeit' ? readSec(s.t, reps) : readTime(s.t, d, e.name); if (t > 0) s.t = mode === 'zeit' ? secText(t, reps) : fmtTime(t); }
  if (d > 0) s.d = distText(d, reps);
}
function savedSet(s, mode, reps, name) {
  const rpe = num(s.rpe);
  if (mode === 'zeit') return { sec: readSec(s.t, reps) || 0, weight: Math.max(0, num(s.w) || 0), rpe };
  if (mode === 'strecke') { const d = readDist(s.d, reps) || 0; return Object.assign({ dist: d, sec: readTime(s.t, d, name) || 0, rpe }, isCarry(name) && num(s.w) > 0 ? { weight: num(s.w) } : {}); }
  return Object.assign({ weight: Math.max(0, num(s.w) || 0), reps: num(s.r) || 0, rpe }, s.drop ? { drop: true } : {});
}
/* Übungen, die im Training dazukamen und Sätze haben */
const addedExercises = (a) => { const d = a && ((planById(a.planId) || {}).days || []).find((x) => x.id === a.dayId), has = d ? d.exercises.map((x) => sameKey(x.name)) : []; return a ? a.exercises.filter((e) => e.added && e.sets.some((s) => s.done) && !has.includes(sameKey(e.name))) : []; };
function addToPlan(a) {
  const p = planById(a.planId), d = p && p.days.find((x) => x.id === a.dayId); if (!d) return [];
  const names = [];
  a.exercises.forEach((e, i) => {
    if (!e.added || !e.sets.some((s) => s.done) || d.exercises.some((x) => sameKey(x.name) === sameKey(e.name))) return;
    const nx = normEx({ name: e.name, mode: e.mode, sets: e.sets.filter((s) => s.done && !s.drop).length || e.target.sets, reps: e.target.reps, rpe: 8, rest: e.target.rest || 90, notes: '' });
    // an der gleichen Stelle wie im Training einfügen: hinter die vorherige Plan-Übung
    const prev = a.exercises.slice(0, i).reverse().find((x) => x.planExId && d.exercises.some((y) => y.id === x.planExId));
    const at = prev ? d.exercises.findIndex((y) => y.id === prev.planExId) + 1 : d.exercises.length;
    d.exercises.splice(at, 0, nx); e.planExId = nx.id; names.push(e.name);
  });
  // Als Supersatz verbunden: auch im Plan, wenn beide dort hintereinander stehen
  a.exercises.forEach((e, i) => { const n = a.exercises[i + 1], k = d.exercises.findIndex((x) => x.id === e.planExId); if (e.ss && n && k >= 0 && (names.includes(e.name) || names.includes(n.name)) && d.exercises[k + 1] && d.exercises[k + 1].id === n.planExId) d.exercises[k].ss = true; });
  return names;
}
/* Im Training verbundene oder gelöste Supersätze (ssSet) kommen beim Speichern in den Plan, wenn beide Übungen dort direkt hintereinander stehen */
function pairsToPlan(a) {
  const d = ((planById(a.planId) || {}).days || []).find((x) => x.id === a.dayId); if (!d) return;
  a.exercises.forEach((e, i) => { const n = a.exercises[i + 1], k = e.ssSet && n && e.planExId ? d.exercises.findIndex((x) => x.id === e.planExId) : -1; if (k >= 0 && d.exercises[k + 1] && d.exercises[k + 1].id === n.planExId) d.exercises[k].ss = !!e.ss; });
}
function finishWorkout(toPlan) {
  const a = S.active; if (!a) return;
  pairsToPlan(a); a.exercises.forEach(fitAdded);
  const taken = toPlan ? addToPlan(a) : [];
  // Vergessen abzuschließen: das Training endete mit dem letzten Haken
  const end = isStale(a) ? a.lastAt || a.startedAt : Date.now();
  const w = {
    id: a.id, planId: a.planId, dayId: a.dayId, dayName: a.dayName, startedAt: a.startedAt, finishedAt: end,
    cycle: a.cycle || 1, week: a.week || null, deload: !!a.deload,
    exercises: a.exercises.map((e) => {
      const mode = e.mode || 'kraft', sets = e.sets.filter((s) => s.done).map((s) => savedSet(s, mode, e.target.reps, e.name)), lo = (parseRange(e.target.reps) || {}).lo;
      // Dazugenommen: keine geplante Satzzahl. aim = so viele Wiederholungen hat die App selbst vorgeschlagen, weniger als im Bereich.
      // rec = Vorschlag der App (Gewicht, Wiederholungen, l = je Satz, wenn sie verschieden sind), held = sie hat wegen müder Muskeln gebremst. Beides braucht der nächste Vorschlag
      return Object.assign({ name: e.name, mode, target: e.added ? Object.assign({}, e.target, { sets: sets.filter((s) => !s.drop).length }) : e.target, sets },
        mode === 'kraft' && e.sug && e.sug.reps > 0 && e.sug.reps < lo ? { aim: e.sug.reps } : {},
        e.sug && e.sug.lastText && (e.sug.weight || e.sug.reps) ? { rec: Object.assign({ w: e.sug.weight || 0, r: e.sug.reps || 0 }, e.sug.sets && e.sug.sets.length ? { l: e.sug.sets.map((x) => [x.w || 0, x.r || 0]) } : {}) } : {}, mode === 'strecke' && e.sug && e.sug.dist && !e.sug.carry ? { rec: Object.assign({ d: e.sug.dist, s: e.sug.sec || 0 }, e.sug.n ? { n: e.sug.n } : {}) } : {}, e.sug && e.sug.held ? { held: true } : {});
    }).filter((e) => e.sets.length)
  };
  // Wer erst nach dem Lauf einträgt, hat trotzdem so lange trainiert, wie in den Zeiten steht
  const sec = Math.max(Math.round((end - a.startedAt - (a.away || 0)) / 1000), Math.round(workoutStats(w).sec));
  w.duration = sec > 0 && (sec <= WORKOUT_MAX || workoutStats(w).sec >= sec) ? sec : null; // selbst eingetragene Zeiten gelten immer, auch bei 150 km Rad
  if (a.scale) w.rir = a.scale === 'rir';
  if (a.easy) w.easy = true;
  // out = stand im Plan, wurde aber ganz ausgelassen: [Name, Sätze]
  const out = a.free ? [] : (a.out || []).concat(a.exercises.filter((e) => !e.added && !e.sets.some((s) => s.done)).map((e) => [e.name, (e.target || {}).sets || e.sets.length]));
  if (out.length) w.out = out;
  S.workouts.unshift(w); sortWorkouts();
  // Weniger als die Hälfte geschafft: Die App fragt, ob der Tag noch einmal drankommen soll
  const all = a.exercises.flatMap((e) => e.sets.filter((s) => !s.drop)), n = all.filter((s) => s.done).length, plan = planById(a.planId);
  S.ui.half = plan && plan.days.length > 1 && plan.days.some((d) => d.id === a.dayId) && n < all.length / 2 ? { id: w.id, n, of: all.length } : null;
  setRest(null); S.active = null; S.ui.confirm = null; S.ui.setAsk = null;
  save(); releaseWake();
  S.ui.openHist = w.id; S.ui.feedbackId = w.id; pickPlan();
  if (taken.length) S.ui.flash = `${taken.join(', ')} ${taken.length === 1 ? 'ist' : 'sind'} jetzt fest in „${w.dayName}“.`;
  go('auswertung');
}
/* Abgebrochenes Training: noch einmal dran oder weiter zum nächsten Tag? w.again = der Tag gilt als nicht erledigt */
function halfBox(w) {
  const h = S.ui.half, p = planById(w.planId); if (!h || h.id !== w.id || !p) return '';
  const next = nextDay(p); if (w.again || !next || next.id === w.dayId || S.workouts.find((x) => x.planId === p.id) !== w) return '';
  return `<section class="panel"><h3>${esc(w.dayName)} noch einmal?</h3><p class="small">Heute waren es ${h.n} von ${h.of} Sätzen. Soll der Tag beim nächsten Mal wieder drankommen, damit nichts ausfällt?</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="half" data-val="1">Ja, wiederholen</button><button class="btn" type="button" data-act="half" data-val="0">Nein, weiter mit ${esc(next.name)}</button></div></section>`;
}
/* Was im Plan stand und ganz ausfiel (w.out), ohne später Nachgetragenes. plannedOf = geplante Sätze, doneOf = gemachte, beide ohne Dropsätze */
const outOf = (w) => (w.out || []).filter(([n]) => !(w.exercises || []).some((e) => sameKey(e.name) === sameKey(n)));
const ownSets = (e) => (e.sets || []).filter((s) => !s.drop).length, doneOf = (w) => (w.exercises || []).reduce((a, e) => a + ownSets(e), 0);
const plannedOf = (w) => (w.planId ? (w.exercises || []).reduce((a, e) => a + Math.max(ownSets(e), (e.target || {}).sets || 0), 0) + outOf(w).reduce((a, [, n]) => a + (n || 0), 0) : 0);
/* Längste Dauer, die noch als echtes Training gilt. Darüber wurde das Abschließen vergessen. */
const WORKOUT_MAX = 5 * 3600, STALE_MS = 3 * 3600e3;
const minutesOf = (w) => (w.duration > 0 && (w.duration <= WORKOUT_MAX || workoutStats(w).sec >= w.duration * 0.9) ? Math.round(w.duration / 60) : null);
const isStale = (a) => !!a && Date.now() - (a.lastAt || a.startedAt) > STALE_MS;
/* Zeitpunkt des letzten Hakens. Am selben Tag geht es nach langer Lücke einfach weiter, die Lücke (away) zählt nicht zur Dauer. An einem anderen Tag wird nur nachgetragen, dann bleibt der alte Zeitpunkt. */
const canGoOn = (a) => isStale(a) && dayKey(a.startedAt) === dayKey(Date.now()), trainSec = (a) => (Date.now() - a.startedAt - (a.away || 0)) / 1000;
function markSetAt() {
  const a = S.active, now = Date.now(); if (!a) return;
  if (canGoOn(a)) a.away = (a.away || 0) + now - (a.lastAt || a.startedAt); else if (isStale(a)) return;
  a.lastAt = now;
}
/* Sätze mit eingetragenem Ergebnis, aber ohne Haken. Das Gewicht allein zählt nicht, das füllt die App selbst vor. */
function openSets(a) {
  const out = [];
  if (a) a.exercises.forEach((e) => e.sets.forEach((s, i) => {
    if (s.done || !str((e.mode || 'kraft') === 'kraft' ? s.r : s.t)) return;
    const x = Object.assign({}, e, { sets: e.sets.map((y) => Object.assign({}, y)) }); // Kopie, weil completeSet() Felder füllt
    const bad = completeSet(x, i) ? { soft: false } : setProblem(x.sets[i], e);
    if (!bad || bad.soft) out.push({ e, s, i });
  }));
  return out;
}
/* Tippfehler in einem Satz: {f: Feld, text, soft, key}. soft = nur nachfragen, key = was bestätigt wurde, steht danach in e.ok und wird nicht noch einmal gefragt.
   not = Nummer eines Trainings, das beim Vergleich nicht mitzählt (beim Bearbeiten im Verlauf) */
function setProblem(s, e, not) {
  const mode = e.mode || 'kraft', carry = mode === 'strecke' && isCarry(e.name), w = num(s.w), reps = (e.target || {}).reps, name = e.name;
  const ask = (f, v, text) => ((e.ok || []).some((k) => k[0] === f && Math.abs(k.slice(1) - v) <= v * 0.15) ? null : { f, soft: true, key: f + v, text: `${text} Stimmt das?` });
  if ((mode !== 'strecke' || carry) && str(s.w) !== '' && (w == null || w < 0 || w > 700)) return { f: 'w', text: 'Prüf bitte das Gewicht. Erlaubt sind Zahlen von 0 bis 700 kg.' };
  const last = lastPerformance(name, not ? (x) => x.id !== not : null, mode), most = (k) => (last ? Math.max(0, ...last.sets.map((x) => x[k] || 0)) : 0);
  if (mode === 'zeit') {
    const t = readSec(s.t, reps), g = parseRangeSec(reps), top = most('sec');
    if (!(t > 0 && t <= (exKind(name) ? 43200 : noKg(name) ? 18000 : 7200))) return { f: 't', text: 'Prüf bitte die Zeit, zum Beispiel 45 oder 1:30.' };
    return g && (t > Math.max(g.hi * 4 + 60, top * 2) || (t < g.lo / 8 && !(top && t > top / 2))) ? ask('t', t, `${fmtDur(t)} statt ${g.lo === g.hi ? '' : fmtDur(g.lo) + ' bis '}${fmtDur(g.hi)}?`) : null;
  }
  if (mode === 'strecke') {
    const d = readDist(s.d, reps), t = readTime(s.t, d, name), goal = parseDist(reps), top = most('dist');
    if (!(d > 0 && d <= 400000)) return { f: 'd', text: 'Prüf bitte die Strecke.' };
    if (!carry && !(t > 0 && t <= 86400)) return { f: 't', text: 'Prüf bitte die Zeit, zum Beispiel 25:30.' };
    const far = goal && (d > Math.max(goal * 5, top * 2) || (d < goal / 5 && !(top && d > top / 2))) ? ask('d', d, `${fmtDist(d)} statt ${fmtDist(goal)}?`) : null;
    if (far) return far;
    if (!carry && d / t > topSpeed(name, d)) return ask('t', t, `${fmtDist(d)} in ${fmtTime(t)} schafft niemand. Prüf bitte Strecke und Zeit.`);
    if (!carry && d / t < 0.25) return ask('t', t, `${fmtDist(d)} in ${fmtTime(t)} ist sehr langsam.`);
  }
  const r = num(s.r), M = loadModel(name), kraft = !carry && mode === 'kraft';
  if (kraft && r > 300) return { f: 'r', text: `Prüf bitte die Wiederholungen, ${fmt(r)} sind zu viel.` };
  if (kraft && (!(r >= 1) || r % 1)) return { f: 'r', text: 'Trag ganze Wiederholungen ein, mindestens 1. Hast du keine geschafft, lass den Satz offen.' };
  if (carry || kraft) {
    const kgAsk = (t) => ask('w', w, `${fmt(w, 2)} kg ${t}`), top = most('weight'), help = ASSISTED.test(name); let bad = null;
    if (kraft && !help && w === 0 && str(s.w) !== '' && !s.drop && needsWeight(name, mode)) bad = ask('w', 0.01, 'Wirklich 0 kg?');
    else if (!(w > 0)) bad = null;
    else if (help) bad = M.body && w >= M.body ? kgAsk('Hilfe sind mehr, als du wiegst.') : null;
    else if (!top) bad = w > firstMax(name) ? kgAsk('sind für den Anfang sehr viel.') : null;
    else if (w > top * 2 && w > top + 15) bad = kgAsk(`sind viel mehr als zuletzt (${fmt(top, 2)} kg).`);
    else if (!s.drop && top >= 10 && w < top * 0.15) bad = kgAsk(`sind viel weniger als zuletzt (${fmt(top, 2)} kg).`);
    if (bad) return bad;
  }
  // Gewicht und Wiederholungen vertauscht: 12 kg × 40 statt 40 kg × 12
  const rg = kraft && !s.drop ? parseRange(reps) : null, own = rg && repList(reps), hi = rg ? (own ? Math.max(...own) : rg.hi) : 0;
  return rg && r > Math.max(hi * 2 + 3, most('reps') * 1.5) ? ask('r', r, `${r} Wiederholungen? Geplant sind ${own ? own.join('/') : rg.lo === rg.hi ? rg.hi : `${rg.lo} bis ${rg.hi}`}.`) : null;
}
/* Bis hierhin ist ein erstes Gewicht normal. Darüber fragt die App nach, meist fehlt nur ein Komma. Wer neu ist, bewegt im Verhältnis zum Körper deutlich weniger */
function firstMax(name) {
  const e = catEntry(name) || {}, g = e.g || exGroup(name), me = about(), kg = me.weight || (me.sex === 'w' ? 65 : 78), neu = liftLevel() === 'anfaenger';
  const [a, b] = e.e === 'kh' ? [0.3, 0.8] : e.e === 'kg' ? [0.4, 1] : ['beine', 'waden', 'hinge', 'po', 'sledpush', 'sledpull'].includes(g) ? [2, 4] : e.i ? [0.8, 1.6] : [1, 2.2];
  return kg * (neu ? a : b);
}
const findEx = (id) => S.active && S.active.exercises.find((e) => e.id === id);
function findPlanEx(planId, dayId, exId) { const p = planById(planId), d = p && p.days.find((x) => x.id === dayId); return d ? { p, d, ex: d.exercises.find((e) => e.id === exId) } : {}; }
/* Der wievielte Satz ist es, ohne Dropsätze gezählt? Ab 0 */
const setAt = (e, i) => e.sets.slice(0, i).filter((s) => !s.drop).length;
/* default values for a set: what the app would fill in when you just tick it. Hat der Vorschlag Werte je Satz (Pyramide), gelten die von Satz i */
function setDefaults(e, i) {
  const all = e.sug || {}, l = all.sets, sug = l && l.length ? (({ w, r }) => Object.assign({}, all, { weight: w, reps: r }))(listAt(l, setAt(e, i))) : all, mode = e.mode || 'kraft', km = targetKm(e.target.reps);
  if (mode === 'zeit') { const rg = parseRangeSec(e.target.reps); const sec = sug.sec || (rg ? rg.lo : null); return { t: sec ? secText(sec, e.target.reps) : '', w: sug.weight ? fmt(sug.weight, 2) : '' }; }
  if (mode === 'strecke' && isCarry(e.name)) { const d = parseDist(e.target.reps); return { d: d ? (km ? fmt(d / 1000, 2) : String(d)) : '', w: sug.weight ? fmt(sug.weight, 2) : '' }; }
  if (mode === 'strecke') { const d = sug.dist || parseDist(e.target.reps); return { d: d ? (km ? fmt(d / 1000, 2) : String(d)) : '', t: sug.sec ? fmtTime(sug.sec) : '' }; }
  const r = parseRange(e.target.reps), own = repList(e.target.reps);
  return { w: sug.weight ? fmt(sug.weight, 2) : '', r: sug.reps ? String(sug.reps) : own ? String(listAt(own, setAt(e, i))) : r ? String(r.lo) : '' };
}
/* Viel zu leicht: Nach einem Satz mit 5 (oder mehr) im Tank, der mindestens 2 mehr Luft hatte als geplant, gleich ein passendes Gewicht für den nächsten Satz nennen.
   Höchstens ein Drittel mehr auf einmal, denn die Schätzung aus einem so leichten Satz ist grob */
function lighterThanPlanned(e, i) {
  const s = i > 0 && e.sets[i - 1], r = parseRange(e.target.reps), w = s ? num(s.w) : 0, M = loadModel(e.name), lad = ladder(e.name);
  if (!s || !s.done || s.drop || (e.mode || 'kraft') !== 'kraft' || !r || !(w > 0) || str(s.rpe) === '' || (e.target.label || '') === 'Deload' || (e.sug || {}).kept) return 0;
  const left = 10 - num(s.rpe), goal = 10 - (e.target.rpe != null ? e.target.rpe : 8); if (left < 5 || left - goal < 2) return 0;
  const own = repList(e.target.reps), lo = own ? listAt(own, setAt(e, i)) : r.lo, kg = Math.min(M.kg(w) * 1.33, e1rm(M.kg(w), Math.min(20, num(s.r) + left)) / (1 + (lo + goal) / 30)), x = M.help ? lad.round(Math.max(lad.min, M.body - kg)) : lad.round(kg - M.body);
  return (M.help ? x < w : x > w) ? x : 0;
}
const tooLight = (e, i) => { const x = lighterThanPlanned(e, i), typed = x && num(e.sets[i].w); return x && !(ASSISTED.test(e.name) ? typed > 0 && typed <= x : typed >= x) ? `<p class="w-ask" role="status"><strong>Das war sehr leicht.</strong> Nimm im nächsten Satz ${ASSISTED.test(e.name) ? 'weniger Hilfe' : 'mehr'}: etwa ${fmt(x, 2)} kg. <button class="btn sm" type="button" data-act="set-more" data-ex="${e.id}" data-val="${x}">Übernehmen</button></p>` : ''; };
/* returns the id of an input that still needs a value, or null when the set could be ticked */
function completeSet(e, i) {
  const s = e.sets[i], dv = setDefaults(e, i), mode = e.mode || 'kraft';
  // Andere Strecke oder ganz andere Zeit als vorgeschlagen: Dann passt der andere Wert nicht mehr, also danach fragen statt ihn zu erfinden
  if (mode === 'strecke' && !isCarry(e.name)) {
    const reps = e.target.reps, d = readDist(s.d, reps), pd = readDist(dv.d, reps), pt = parseDur(dv.t, 'min'), t = readTime(s.t, d || pd, e.name);
    if (str(s.d) !== '' && pd && Math.abs(d - pd) > pd * 0.03) dv.t = '';
    if (str(s.t) !== '' && pt && (t < pt * 0.75 || t > pt * 1.35)) dv.d = '';
  }
  const need = mode === 'zeit' ? ['t'] : mode === 'strecke' ? (isCarry(e.name) ? ['d'] : ['d', 't']) : ['r'];
  ['w', 'r', 't', 'd'].forEach((f) => { if (s[f] === '' && dv[f] && !(s.drop && f === 'r')) s[f] = dv[f]; }); // beim Dropsatz Wiederholungen selbst eintragen
  const miss = need.find((f) => str(s[f]) === '' || (f === 't' ? parseDur(s[f], mode === 'strecke' ? 'min' : null) == null : num(s[f]) == null));
  return miss ? `${miss}-${e.id}-${i}` : null;
}

/* ---------- Uhr zum Halten und Dehnen ---------- */
/* Haltezeit in Sekunden, wenn sich eine Uhr lohnt (5 s bis 5 min), sonst 0. Bei „pro Seite“ läuft sie zweimal */
function holdSecs(e, i) {
  const s = e.sets[i]; if ((e.mode || 'kraft') !== 'zeit' || !s || s.done) return 0;
  const v = readSec(str(s.t) || setDefaults(e, i).t, e.target.reps); return v >= 5 && v <= 300 ? v : 0;
}
const bothSides = (e) => /pro seite/i.test(`${SIDE_NOTE[e.name] || ''} ${e.notes || ''} ${e.target.reps}`);

/* ---------- beep ---------- */
let actx = null;
const soundOn = () => S.me.sound !== 'aus';
function ensureAudio() { if (!soundOn()) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function beep(n) {
  try {
    if (actx && soundOn()) {
      const t = actx.currentTime;
      [0, 0.28].slice(0, n || 2).forEach((off) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t + off);
        g.gain.exponentialRampToValueAtTime(0.22, t + off + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.22);
        o.connect(g); g.connect(actx.destination); o.start(t + off); o.stop(t + off + 0.25);
      });
    }
  } catch (e) { /* no audio */ }
  try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) { /* no vibration */ }
}

/* ---------- exercise sheet: guide, personal note, swap ---------- */
function openEx(name, hint, ctx, tab) {
  S.ui.exs = { name, hint: hint || '', ctx: ctx || { kind: 'view' }, tab: tab || 'info', swap: null, scope: 'today', custom: '', info: null };
  render();
}
/* ---------- Übung dazunehmen, im Training und beim Nachtragen ---------- */
/* Zur Auswahl bei eigenen Übungen: nur, was man ohne Fachwissen zuordnen kann */
const OWN_GROUPS = [['brust', 'Brust'], ['lat', 'Rücken, von oben ziehen'], ['rudern', 'Rücken, rudern'], ['schulter', 'Schultern'], ['hintere', 'Hintere Schulter'], ['bizeps', 'Bizeps'], ['trizeps', 'Trizeps'], ['beine', 'Beine vorn'], ['beuger', 'Beine hinten'], ['hinge', 'Beine hinten, Po und unterer Rücken'], ['po', 'Po'], ['waden', 'Waden'], ['core', 'Bauch und Rumpf'], ['laufen', 'Laufen oder Gehen'], ['cardio', 'Andere Ausdauer'], ['mobil', 'Dehnen und Beweglichkeit']];
const groupOpts = (g) => `<option value="">Weiß ich nicht</option>${OWN_GROUPS.concat(g && CAT.groups[g] && !OWN_GROUPS.some((x) => x[0] === g) ? [[g, CAT.groups[g].label]] : []).map(([v, l]) => `<option value="${v}" ${v === g ? 'selected' : ''}>${esc(l)}</option>`).join('')}`;
function setOwnGroup(name, g) {
  const k = exSlug(name), o = Object.assign({}, S.exset[k]), rule = CAT.rules.find(([re]) => re.test(k)); delete o.g;
  if (g && CAT.groups[g] && g !== (rule || [])[1]) o.g = g;
  if (Object.keys(o).length) S.exset[k] = o; else delete S.exset[k];
}
/* So heißt die Übung schon in deinen Plänen oder im Verlauf: Nur am gleichen Namen hängen ihre Gewichte. Sonst der Name aus dem Katalog. '' = kennt die App nicht */
const OWN_STYLE = /brustschw|kraul|freiwasser|rückenschw|nordic|rollstuhl|handbike/i;
function knownAs(name, p) {
  const k = sameKey(name), e = catEntry(name), has = [p].concat(activePlans(), S.plans).filter(Boolean).flatMap((x) => x.days.flatMap((d) => d.exercises)).concat(S.workouts.slice(0, 200).flatMap((w) => w.exercises || [])).map((x) => x.name), same = has.find((n) => sameKey(n) === k);
  if (same) return same;
  if (!e) return '';
  return OWN_STYLE.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : has.find((n) => catEntry(n) === e) || e.n;
}
/* Was jemand eintippt, darf Dauer, Strecke, Sätze oder Gewicht enthalten: „Ergometer 20 min“, „Rad, 15 Minuten locker“, „Laufen 5 km in 25:30“, „Rudern 3x10“ */
const EFFORT = [[/(^|[\s,(])(ganz |sehr )?(locker|leicht|easy|ruhig|gemütlich|langsam)(er|es|e)?(?=$|[\s,)])/i, EASY_RPE], [/(^|[\s,(])(zügig|schnell|hart|intensiv)(er|es|e)?(?=$|[\s,)])/i, 8]];
function readEx(text, p) {
  const full = knownAs(str(text), p); if (full) return { name: full, known: true };
  let took = ''; const raw = str(text).replace(/\s+in\s+(\d{1,3}(?::\d\d){1,2}|\d{1,3}(?:[.,]\d)?\s*min(?:uten)?\b)/i, (m, v) => { took = v; return ''; }), l = planLine(raw);
  let name = l.name || raw.slice(0, 80), rpe = l.rpe;
  if (!knownAs(name, p)) EFFORT.forEach(([re, v]) => { const n = name.replace(re, ' ').replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, ''); if (n && n !== name) { name = n; if (rpe == null) rpe = v; } });
  if (/^rudern$/i.test(name) && (timeOrDist(l.reps || '') || (p && p.type === 'ausdauer'))) name = 'Rudergerät'; // mit Zeit oder Strecke ist das Gerät gemeint, sonst die Kraftübung
  const is = knownAs(name, p) || (sportOf(name) ? name.charAt(0).toUpperCase() + name.slice(1) : ''), many = /\d\s*(?:[x×*]|s(?:ä|ae)tze|satz|sets?)|\d\s*\/\s*\d/i.test(raw) || ENDURANCE_GROUPS.includes(exGroup(is || name)); // „Plank 60 s“ sagt nichts über die Zahl der Sätze
  return Object.assign({ name: is || name, known: !!is, rpe, rest: l.rest, kg: l.kg, notes: l.notes, took }, l.hit && l.reps && l.reps !== 'max' ? { sets: many ? l.sets : 0, reps: l.reps } : {});
}
/* Vorgaben für eine dazugenommene Übung: erst, was im Text steht, dann wie im Plan, dann wie letztes Mal, sonst das Übliche. Ausdauer ist ohne Angabe immer locker */
/* Art einer Übung: 'aus' = Ausdauer, 'sport' = andere Sportart, sonst Kraft, Halten, Tragen. isDrill = kurze Übungen für Herz und Kreislauf wie Hampelmänner, isAus = Ausdauer am Stück */
const isDrill = (name) => { const e = catEntry(name) || {}; return exGroup(name) === 'cardio' && e.m === 'zeit' && (e.e !== 'gym' || !!e.x); };
const isAus = (name) => ENDURANCE_GROUPS.includes(exGroup(name)) && !isDrill(name);
const exKind = (name) => (sportOf(name) ? 'sport' : ENDURANCE_GROUPS.includes(exGroup(name)) || (exGroup(name) === 'skierg' && (catEntry(name) || {}).m !== 'kraft') ? 'aus' : '');
/* Übliches Ziel, wenn nichts anderes bekannt ist. short = als Teil eines Zirkels oder Supersatzes */
function usualReps(name, mode, short) {
  const L = lvlIdx(liftLevel()), n = catName(name), own = (OWN_REPS[n] || KG_REPS[n] || [])[L] || '', run = isAus(name);
  if (mode === 'strecke') return short || !run ? (isBike(name) ? '1000 m' : DIST_DEFAULT[exGroup(name)] || '1000 m') : ADD_DIST[n] || (isBike(name) ? '10 km' : '3 km');
  if (mode === 'kraft') return own && !/[a-z]/.test(own) ? own : '';
  if (sportOf(name)) return '60 min';
  return run && !short ? '20 min' : /s|min/.test(own) ? own : isStretch(name) ? '45-60 s' : run ? '2 min' : L === 2 ? '45-60 s' : '30-45 s';
}
/* Ausdauer gegen Ausdauer getauscht: Das neue Ziel dauert etwa gleich lang. Aus 6 km Laufen werden rund 8,5 km Rudern oder 40 Minuten Crosstrainer, nie 6 km Schwimmen. Vom Gehen zum Laufen bleibt die Strecke, mehr wäre für die Beine ein Sprung. '' = bleibt, wie es ist */
function sameTime(from, to, ex, chain) {
  const l = enduLevel(), far = /\d\s*(km|m)\b/i.test(ex.reps) ? parseDist(ex.reps) : 0, walk = (n) => isWalk(n) || isWalkRun(n), up = walk(from) && !walk(to) && exGroup(to) === 'laufen', a = easyPerM(catName(from), l), b = up ? a : easyPerM(catName(to), l);
  let sec = far ? far * a : (parseRangeSec(ex.reps) || {}).hi || 0; if (!sec) return '';
  if (isDrill(to) && !isDrill(from)) { // 20 Minuten Hampelmänner am Stück schafft niemand: Abschnitte mit Pause, beim Marschieren und Schattenboxen längere
    const [w, r, t] = CALM_DRILL.includes(catName(to)) ? [120, 60, '2 min'] : [45, 45, '45 s'];
    if (ex.sets === 1 && sec > w && !chain) Object.assign(ex, { sets: Math.min(12, Math.max(3, Math.round(sec / (w + r)))), reps: t, rest: r }); else if (sec > 60) ex.reps = '60 s'; else if (far) ex.reps = `${Math.max(15, Math.round(sec / 15) * 15)} s`;
    return '';
  }
  if (isDrill(from) && isAus(to) && ex.sets > 3 && ex.rpe <= EASY_RPE && !chain) { sec = ex.sets * (sec + (ex.rest || 0)); ex.sets = 1; ex.rest = 0; } // und zurück wieder am Stück
  else if (far ? ex.mode === 'strecke' && a === b : ex.mode === 'zeit') return '';
  if (ex.mode === 'zeit') return sec < 100 ? `${Math.max(15, Math.round(sec / 15) * 15)} s` : `${fmt(sec < 300 ? Math.round(sec / 30) / 2 : sec < 1200 ? Math.round(sec / 60) : Math.round(sec / 300) * 5)} min`;
  const m = sec / b, base = paceBase(to), step = base === 100 ? (m < 1000 ? 50 : 100) : isBike(to) ? (m < 5000 ? 500 : 1000) : m < 250 ? 50 : m < 1000 ? (base === 500 ? 250 : 100) : 500, x = Math.max(step, Math.round(m / step) * step);
  return base === 100 || x < 1000 ? `${x} m` : kmText(x / 1000);
}
const CALM_DRILL = ['Marschieren auf der Stelle', 'Schattenboxen'];
const ADD_DIST = { 'Rudergerät': '2000 m', 'Schwimmen': '500 m', 'Einlaufen': '1 km', 'Einrollen': '3 km', 'Einrudern': '500 m', 'Einschwimmen': '200 m' };
function newEx(x, p) {
  const name = x.name, e = catEntry(name) || {}, g = exGroup(name), sport = exKind(name) === 'sport', run = isAus(name), calm = (y) => !run || ((y.sets || 1) === 1 && (y.rpe == null || y.rpe <= EASY_RPE));
  const was = x.reps ? null : [p].concat(activePlans()).filter(Boolean).flatMap((q) => q.days.flatMap((d) => d.exercises)).find((y) => y.id !== x.not && sameKey(y.name) === sameKey(name) && calm(y)) || null, last = x.reps || was ? null : lastPerformance(name), t = last && last.target && str(last.target.reps) && calm(last.target) ? last.target : null;
  const mode = x.mode || (was ? modeOf(was) : t ? last.mode : run && !x.reps && e.e === 'gym' && g === 'cardio' && !ADD_DIST[e.n] ? 'zeit' : detectMode(name, x.reps || '')), one = (run || sport) && !(x.sets > 1);
  const given = x.reps || (was || t || {}).reps, reps = given || usualReps(name, mode) || '8-12', soft = isStretch(name);
  const rest = x.rest != null ? x.rest : was && was.rest != null ? was.rest : one ? 0 : run ? 90 : soft ? 15 : mode === 'zeit' ? 60 : e.i ? 75 : 120;
  return Object.assign(given || mode !== 'kraft' ? {} : { guess: true }, normEx({ name, mode, sets: x.sets || (was && was.sets) || (one ? 1 : soft ? 2 : 3), reps, rpe: x.rpe != null ? x.rpe : was && was.rpe != null ? was.rpe : soft ? 5 : one ? (isWarm(name) ? 5 : EASY_RPE) : 8, rest, kg: x.kg, notes: [swapNote('', '', name), x.notes].filter(Boolean).join(' ') }));
}
/* Ohne Vorgabe dazugenommen (guess): Wer mit Gewicht in jedem Arbeitssatz höchstens 5 oder mindestens 18 Wiederholungen macht, meint es so.
   Dann ist das ab jetzt der Bereich. Sonst hieße es bei 3 × 5 Kreuzheben „zu schwer“, nur weil niemand gefragt hat */
function fitAdded(e) {
  if (!e.guess || (e.mode || 'kraft') !== 'kraft') return;
  const l = e.sets.filter((s) => s.done).map((s) => savedSet(s, 'kraft', e.target.reps, e.name)), r = l.filter((s, i) => !s.drop && s.reps > 0 && !isWarmSet(l, i)), n = r.map((s) => s.reps), lo = Math.min(...n), hi = Math.max(...n);
  if (r.some((s) => s.weight > 0) && (hi <= 5 || lo >= 18)) e.target = Object.assign({}, e.target, { reps: hi <= 2 ? '1-3' : hi <= 5 ? '3-5' : hi <= 20 ? '15-20' : '20-30' });
}
const addPlanOf = (where) => planById(where === 'hed' ? (hedW() || {}).planId : (S.active || {}).planId);
function addEx(where, x) {
  const p = addPlanOf(where), ex = newEx(x, p); S.ui.newAsk = null;
  // „Laufen 5 km in 25:30“: Dann steht das Ergebnis schon da
  const fill = (s) => { if (x.took && ex.mode === 'strecke' && !isCarry(ex.name)) { s.t = x.took.replace(/\s*min\w*$/i, '').trim(); s.d = distText(parseDist(ex.reps), ex.reps); } return s; };
  if (where === 'hed') {
    const h = S.ui.hed; if (!h) return;
    h.exercises.push({ id: uid(), added: true, name: ex.name, mode: ex.mode, target: { sets: ex.sets, reps: ex.reps, rpe: ENDURANCE_GROUPS.includes(exGroup(ex.name)) ? ex.rpe : null }, sets: Array.from({ length: ex.sets }, () => fill(blankSet())) });
    h.newEx = '';
  } else {
    const a = S.active; if (!a) return;
    const e = Object.assign(buildActiveEx(Object.assign({}, ex, { id: null }), p, holdEx({ tired: a.tired || [] }, ex.name)), { added: true }, ex.guess ? { guess: true } : {}); fill(e.sets[0]);
    if (x.took && ex.mode === 'strecke') Object.assign(e.target, { rpe: null, label: '' }); // schon gelaufen: ein Ergebnis und keine lockere Vorgabe
    a.exercises.push(e); S.ui.newEx = '';
  }
}
/* Knopf „Hinzufügen“: Kennt die App den Namen, geht es sofort. Sonst fragt sie einmal: Welche meinst du? Oder ist es eine eigene Übung? */
function addAsk(where, text) {
  const p = addPlanOf(where), x = readEx(text, p); if (x.known) return addEx(where, x);
  let hits = exSearch(x.name, 4); if (!hits.length) normQ(x.name).split(' ').filter((w) => w.length > 4).some((w) => (hits = exSearch(w, 3)).length);
  const g = exGroup(x.name) || '', run = p && ['ausdauer', 'hyrox'].includes(p.type) && !g;
  S.ui.newAsk = { where, x, hits, own: !hits.length, g, mode: x.reps ? modeOf(normEx({ name: x.name, reps: x.reps })) : run && p.type === 'ausdauer' ? 'strecke' : detectMode(x.name, '') };
}
const NEW_MODES = [['kraft', 'Gewicht, Wdh.'], ['zeit', 'Zeit'], ['strecke', 'Strecke, Zeit']];
function newAskBox(where) {
  const q = S.ui.newAsk; if (!q || q.where !== where) return '';
  const name = esc(q.x.name), off = '<button class="btn ghost" type="button" data-act="new-cancel">Abbrechen</button>';
  if (!q.own) return `<div class="new-ask" role="alert"><p><strong>Welche Übung meinst du mit „${name}“?</strong></p>
    <div class="swap">${q.hits.map((h) => `<button class="swap-item" type="button" data-act="new-pick" data-name="${esc(h.name)}"><span>${esc(h.name)}</span><small>${esc(h.hint)}</small></button>`).join('')}</div>
    <div class="btn-row"><button class="btn" type="button" data-act="new-own">Keine davon</button>${off}</div></div>`;
  return `<div class="new-ask" role="alert"><p><strong>„${name}“ kenne ich noch nicht.</strong> Zwei Angaben, dann zählt die Übung richtig mit.</p>
    <div class="field"><span>Was trägst du ein?</span><div class="seg three" role="group" aria-label="Was trägst du ein?">${NEW_MODES.map(([m, l]) => `<button type="button" aria-pressed="${q.mode === m}" data-act="new-mode" data-val="${m}">${l}</button>`).join('')}</div></div>
    <label class="field">Was trainierst du damit?<select id="new-g" data-bind="newg">${groupOpts(q.g)}</select></label>
    <div class="btn-row"><button class="btn primary" type="button" data-act="new-go">Hinzufügen</button>${off}</div></div>`;
}
/* Eigene Übung mit den beiden Angaben anlegen. Passt das Ziel aus dem Text nicht zur gewählten Art, gilt das Übliche */
function addOwn() {
  const q = S.ui.newAsk; if (!q) return;
  setOwnGroup(q.x.name, q.g);
  const ok = q.x.reps && modeOf(normEx({ name: q.x.name, mode: q.mode, reps: q.x.reps })) === q.mode;
  addEx(q.where, Object.assign({}, q.x, { mode: q.mode }, ok ? {} : { sets: 0, reps: '' }));
}

/* ---------- Übung heute auslassen ---------- */
/* Nimmt die offenen Sätze aus dem laufenden Training, der Plan bleibt. Fertige Sätze zählen weiter */
function exOut(id) {
  const a = S.active, at = a ? a.exercises.findIndex((e) => e.id === id) : -1, e = a && a.exercises[at], l = a && a.exercises; if (!e) return;
  const done = e.sets.filter((s) => s.done), prev = l[at - 1], cut = !done.length && !!prev && prev.ss && !e.ss;
  S.ui.outEx = { id: a.id, at: done.length ? at + 1 : at, e, sets: e.sets, part: done.length > 0, cut, name: e.name, added: !!e.added };
  if (done.length) e.sets = done; else { if (cut) prev.ss = false; l.splice(at, 1); if (!e.added) a.out = (a.out || []).concat([[e.name, (e.target || {}).sets || e.sets.length]]); }
  S.ui.exs = null; if (S.ui.setAsk && S.ui.setAsk.ex === id) S.ui.setAsk = null; if (S.ui.lastEx === id) S.ui.lastEx = null;
  restFresh();
}
function exBack() {
  const u = S.ui.outEx, a = S.active; S.ui.outEx = null; if (!u || !a || u.id !== a.id) return;
  if (u.part) { u.e.sets = u.e.sets.concat(u.sets.filter((s) => !u.e.sets.includes(s))); return; }
  if (a.out) a.out = a.out.filter(([n]) => n !== u.e.name);
  const at = Math.min(u.at, a.exercises.length); a.exercises.splice(at, 0, u.e); if (u.cut && a.exercises[at - 1]) a.exercises[at - 1].ss = true;
}
const outNote = (u) => `<div class="out-note" role="status"><p class="small">${u.part ? `Den Rest von ${esc(u.name)} lässt du heute aus.` : u.added ? `${esc(u.name)} ist wieder weg.` : `${esc(u.name)} lässt du heute aus. Im Plan bleibt die Übung.`}</p><button class="btn sm ghost" type="button" data-act="ex-back">Rückgängig</button></div>`;

/* ---------- Eigene Übung umbenannt ---------- */
/* Die bisherigen Werte hängen am genauen Namen. Fragt nur, wenn es dieselbe Übung sein kann und der alte Name sonst nirgends mehr steht */
function renameAsk(from, to) {
  const a = catEntry(from), b = catEntry(to), k = sameKey(from), runs = (n) => S.workouts.filter((w) => (w.exercises || []).some((e) => sameKey(e.name) === sameKey(n))).length;
  const late = [from, to].every((n) => HELPABLE.test(n)) && exGroup(from) === exGroup(to) && !ASSISTED.test(from) && ASSISTED.test(to); // „Klimmzüge“ werden „Klimmzüge mit Band“: Oft war das Band schon immer dabei und fehlte nur im Namen
  if (!str(from) || !str(to) || k === sameKey(to) || (a && b && a !== b && !late) || !runs(from) || runs(to)) return null;
  return S.plans.some((q) => q.days.some((d) => d.exercises.some((e) => sameKey(e.name) === k))) ? null : { from, to, n: runs(from) };
}
function moveName(from, to) {
  const k = sameKey(from), a = exSlug(from), b = exSlug(to), put = (l) => (l || []).forEach((e) => { if (sameKey(e.name) === k) e.name = to; });
  S.workouts.forEach((w) => put(w.exercises)); if (S.active) put(S.active.exercises);
  if (a !== b) ['exnotes', 'exset', 'exinfo'].forEach((f) => { if (S[f][a] && !S[f][b]) { S[f][b] = f === 'exnotes' ? Object.assign({}, S[f][a], { name: to }) : S[f][a]; delete S[f][a]; } });
}
/* Unter dem Namen im Plan: gemeinte Übung aus dem Katalog, Muskel einer eigenen Übung, Werte vom alten Namen mitnehmen */
function nameMore(d, ex) {
  const q = S.ui.nameAsk && S.ui.nameAsk.id === ex.id ? S.ui.nameAsk : null, own = str(ex.name) && ex.name !== NEW_NAME && !catEntry(ex.name), at = `data-day="${d.id}" data-ex="${ex.id}"`, near = own ? exSearch(ex.name, 4).filter((h) => catEntry(h.name)).slice(0, 3) : [];
  return `${q ? `<div class="w-ask" role="alert"><p>Ist „${esc(q.to)}“ dieselbe Übung wie „${esc(q.from)}“? Dann nimmt sie die Werte aus ${nOf(q.n, 'Training', 'Trainings')} mit.</p><div class="btn-row"><button class="btn" type="button" data-act="name-move">Ja, mitnehmen</button><button class="btn ghost" type="button" data-act="name-new">Nein, neue Übung</button></div></div>` : ''}
    ${near.length ? `<div class="field"><span>Meinst du:</span><div class="chips">${near.map((h) => `<button class="chip" type="button" data-act="ex-named" ${at} data-name="${esc(h.name)}">${esc(h.name)}</button>`).join('')}</div></div>` : ''}
    ${own ? `<label class="field">Eigene Übung: Was trainierst du damit?<select id="eg-${ex.id}" data-bind="exg" ${at}>${groupOpts(exGroup(ex.name) || '')}</select></label>` : ''}`;
}
const NEW_NAME = 'Neue Übung';
/* Angefangene leere Übungen und Tage verschwinden beim Verlassen wieder. but = daran wird gerade gearbeitet */
function dropBlank(p, but) {
  if (!p) return; let n = 0;
  p.days.forEach((d) => { const l = d.exercises.filter((x) => x.id === but || (str(x.name) && x.name !== NEW_NAME)); n += d.exercises.length - l.length; d.exercises = l; });
  if (!but && p.days.some((d) => d.exercises.length)) { const l = p.days.filter((d) => d.exercises.length || d.id === S.ui.editDay); n += p.days.length - l.length; p.days = l; }
  return n;
}
/* Übung verschieben. Ein Supersatz wandert als Ganzes, innerhalb tauschen nur die Plätze */
function moveEx(l, i, dir) {
  const blocks = []; l.forEach((x, k) => { if (k && l[k - 1].ss) blocks[blocks.length - 1].push(x); else blocks.push([x]); });
  const b = blocks.findIndex((y) => y.includes(l[i])), grp = blocks[b], at = grp.indexOf(l[i]), to = at + dir;
  if (grp[to]) { const flags = grp.map((x) => !!x.ss); [grp[at], grp[to]] = [grp[to], grp[at]]; grp.forEach((x, k) => { x.ss = flags[k]; }); }
  else if (blocks[b + dir]) { [blocks[b], blocks[b + dir]] = [blocks[b + dir], blocks[b]]; blocks.forEach((y, k) => { const z = y[y.length - 1]; if (z.ss && k < blocks.length - 1) z.ss = false; }); }
  return blocks.flat();
}

async function explainAI() {
  const x = S.ui.exs; if (!x) return;
  const name = x.name; x.info = { running: true, error: null }; render();
  const prompt = [
    `Erkläre die Übung "${name}" für jemanden, der noch nicht lange trainiert.` + (x.hint ? ` Hinweis aus dem Trainingsplan: "${x.hint}".` : ''),
    'Sachlich, auf Deutsch, kurze klare Sätze. Beschreibe die übliche, sichere Ausführung.',
    'Antworte nur mit JSON in dieser Form:',
    '{"muscles":"Hauptmuskeln, kurz","setup":"1-2 Sätze zu Einstellung und Ausgangsposition","steps":["3 bis 5 kurze Schritte"],"cues":["3 bis 4 Punkte, worauf man achten muss"],"mistakes":["2 bis 3 häufige Fehler"],"breathing":"1 Satz zur Atmung"}'
  ].join('\n');
  try {
    const r = await AI.json(prompt);
    const arr = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, 8) : []);
    const d = r && typeof r === 'object' ? { muscles: str(r.muscles), setup: str(r.setup), steps: arr(r.steps), cues: arr(r.cues), mistakes: arr(r.mistakes), breathing: str(r.breathing), name, at: Date.now() } : null;
    if (!d || !d.steps.length) throw { message: 'Die Antwort ließ sich nicht lesen. Versuch es noch einmal.' };
    S.exinfo[exSlug(name)] = d; save();
    if (S.ui.exs === x) x.info = null;
  } catch (e) { if (S.ui.exs === x) x.info = { running: false, error: aiErr(e) }; }
  render();
}
async function swapAI() {
  const x = S.ui.exs; if (!x) return;
  const ctx = x.ctx, p = ctx.kind === 'plan' ? planById(ctx.planId) : ctx.kind === 'session' && S.active ? planById(S.active.planId) : curPlan();
  const day = ctx.kind === 'plan' ? (findPlanEx(ctx.planId, ctx.dayId, ctx.exId).d || {}).name : S.active && S.active.dayName;
  const pf = S.profile || {}, hurt = CARE.filter((c) => (pf.care || []).includes(c.id)).map((c) => c.label).concat(str(pf.limits) || []).join(', ');
  x.swap = { running: true, items: [], error: null }; render();
  const prompt = `Nenne 5 gleichwertige Alternativen zur Übung "${x.name}". Kontext: ${p ? typeOf(p.type).label + '-Plan' : 'Trainingsplan'}${day ? ', Trainingstag ' + day : ''}, Level: ${labelOf(LEVELS, p ? levelFor(p.type) : liftLevel())}, Equipment: ${labelOf(EQUIP, pf.equipment || 'gym')}${hurt ? `, Rücksicht auf: ${hurt} (keine Übung, die das verschlimmern kann)` : ''}.
Gleiche Muskelgruppe bzw. gleicher Trainingseffekt und ähnliche Belastung. Bevorzuge Übungen, die auch Einsteiger sicher ausführen können. Übungsnamen auf Deutsch mit Gerät in Klammern.
Antworte nur mit einem JSON-Array: [{"name":"Rudern (Kurzhantel)","why":"höchstens 8 Wörter, warum sie passt"}]`;
  try {
    const arr = await AI.json(prompt);
    if (S.ui.exs !== x) return;
    x.swap.items = (Array.isArray(arr) ? arr : []).filter((it) => it && it.name).slice(0, 6).map((it) => ({ name: str(it.name), why: str(it.why) }));
    x.swap.running = false;
    if (!x.swap.items.length) x.swap.error = 'Keine Alternativen gefunden.';
  } catch (e) { if (S.ui.exs !== x) return; x.swap = { running: false, items: [], error: aiErr(e) }; }
  render();
}
/* Erfassungsart nach dem Umbenennen: Bei Übungen aus dem Katalog gilt ihre eigene, sonst entscheidet das Ziel („45 s“, „1000 m“) */
const modeFor = (name, reps) => detectMode(name, catEntry(name) ? '' : reps);
/* Passt das Ziel nicht mehr zur Erfassungsart, gilt der übliche Wert */
function fitReps(ex) {
  const ok = ex.mode === 'zeit' ? parseRangeSec(ex.reps) : ex.mode === 'strecke' ? /\d\s*(km|m)\b/i.test(str(ex.reps)) : parseRange(ex.reps);
  if (!ok) ex.reps = usualReps(ex.name, ex.mode) || '10-12';
  return !!ok;
}
/* Die Übung heißt jetzt anders (from = alter Name): Erfassung und Vorgaben müssen dazu passen. Wechselt die Art, etwa von Kraft zu Ausdauer, oder war es noch eine leere neue Übung (fresh), gilt das Übliche.
   chain = Teil eines Zirkels oder Supersatzes, dort bleiben Sätze und Pause. Zurück kommt das neue Ziel, wenn eine Ausdauer-Einheit nur umgerechnet wurde */
function refit(ex, from, p, fresh, chain) {
  const d = p && p.days.find((q) => q.exercises.includes(ex)), a = exKind(from), b = exKind(ex.name), known = (n) => !!(catEntry(n) || sportOf(n)); if (d) chain = !!ssInfo(d.exercises)[d.exercises.indexOf(ex)];
  ex.mode = modeFor(ex.name, ex.reps);
  if (!fresh && a === 'aus' && b === a) { const same = sameTime(from, ex.name, ex, chain); if (same) { ex.reps = same; return same; } }
  if (fresh || (a !== b && ((known(from) && known(ex.name)) || !fitReps(Object.assign({}, ex))))) {
    const n = newEx({ name: ex.name, not: ex.id }, p); Object.assign(ex, { mode: n.mode, reps: chain && isAus(ex.name) ? usualReps(ex.name, n.mode, true) : n.reps, rpe: n.rpe }, chain ? {} : { sets: n.sets, rest: n.rest });
  } else fitReps(ex);
  return '';
}
/* Hinweise, die nur zur alten Übung gehören, verschwinden beim Tauschen, die zur neuen kommen dazu. Eigene Hinweise und solche zum Ablauf bleiben. */
function swapNote(notes, from, to) {
  const a = catEntry(from) || {}, b = catEntry(to) || {};
  let t = ' ' + (notes || '') + ' ';
  [SIDE_NOTE[a.n], KG_NOTE[a.n], 'Wiederholungen pro Bein.', 'Pro Bein.'].concat(['carry', 'lunges'].includes(b.g) ? [] : [TO_AND_FRO]).filter(Boolean).forEach((x) => { t = t.split(' ' + x + ' ').join(' '); });
  t = t.replace(/ Keine Klimmzugstange da\?[^.]*\. /, ' ').replace(/ (Am Anfang )?\d+ Minuten? laufen, 2 Minuten gehen.* /, ' ').trim();
  const add = SIDE_NOTE[b.n] || KG_NOTE[b.n] || '';
  return add && !t.includes(add) ? `${add} ${t}`.trim() : t;
}
function renameEx(ex, name, p) { const from = ex.name; if (sameKey(from) !== sameKey(name)) { delete ex.keep; delete ex.kg; } ex.notes = swapNote(ex.notes, from, name); ex.name = name; return refit(ex, from, p); }
/* So viele Sätze wie geplant: überzählige offene gehen, fehlende kommen dazu */
const setsTo = (l, n) => { const r = l.filter((s) => s.done || !s.drop); while (r.length > n && !r[r.length - 1].done) r.pop(); while (r.length < n) r.push({ w: '', r: '', t: '', d: '', rpe: '', done: false }); return r; };
function applySwap(newName) {
  const x = S.ui.exs; newName = str(newName); if (!x || !newName) return;
  const copy = (z) => JSON.parse(JSON.stringify(z)), u = { at: x.ctx.exId, run: x.ctx.kind === 'session' && S.active ? S.active.id : '', ex: [], plan: [], made: [], home: null };
  let kept = 0, goal = ''; const ctx = x.ctx, aim = (z, same) => (goal = goal || ` Ziel jetzt: ${`${z.sets > 1 ? `${z.sets} × ` : ''}${z.reps}`.replace(/ /g, '\u00a0')}${same ? ', das dauert etwa gleich lang' : ''}.`), twin = (l, y, reps) => l.filter((z) => z !== y && y.mode === 'strecke' && z.mode === 'strecke' && sameKey(z.name) === sameKey(y.name) && reps(z) === reps(y)); // dieselben Läufe am selben Tag gleich mit tauschen
  if (ctx.kind === 'plan') { const { d, ex } = findPlanEx(ctx.planId, ctx.dayId, ctx.exId); if (ex) [ex, ...twin(d.exercises, ex, (z) => z.reps)].forEach((z) => { const was = z.reps; u.plan.push([ctx.planId, ctx.dayId, copy(z)]); const same = renameEx(z, newName, planById(ctx.planId)); if (z.reps !== was) aim(z, same); }); }
  else if (ctx.kind === 'session') {
    const e0 = findEx(ctx.exId), todo = e0 ? [e0, ...twin(S.active.exercises, e0, (z) => z.target.reps).filter((z) => !z.sets.some((s) => s.done))] : [];
    for (const e of todo) {
      u.ex.push(copy(e)); const p = planById(S.active.planId), l = S.active.exercises, done = e.sets.filter((s) => s.done), open = e.sets.filter((s) => !s.done && !s.drop);
      const home = l.find((z) => z.split === e.id && sameKey(z.name) === sameKey(newName)); // zurückgetauscht: die fertigen Sätze kommen wieder dazu
      if (home && !done.length) { u.home = [l.indexOf(home), copy(home)]; l.splice(l.indexOf(home), 1); e.sets = home.sets.concat(open); }
      else if (done.length && open.length) { // was gemacht ist, bleibt bei der alten Übung stehen, vor der Gruppe, damit ein Supersatz ein Supersatz bleibt
        const g = ssInfo(l)[l.indexOf(e)], n = done.filter((s) => !s.drop).length;
        l.splice(g ? g.start : l.indexOf(e), 0, Object.assign({}, e, { id: uid(), split: e.id, ss: false, sets: done, target: Object.assign({}, e.target, { sets: n }) }));
        u.made.push(l.find((z) => z.split === e.id && z.sets === done).id); e.sets = open; kept = n;
      }
      const all = e.sets.filter((s) => !s.drop).length, from = e.name, was = e.target.reps, chain = ssInfo(l)[l.indexOf(e)];
      e.notes = swapNote(e.notes, from, newName); e.name = newName; delete e.keep; delete e.kg; // „So lassen“ und Startgewicht galten der alten Übung
      const nx = { id: e.planExId, name: newName, mode: e.mode, reps: was, sets: all, rpe: e.target.rpe, rest: e.target.rest }, same = refit(nx, from, p, false, !!chain);
      e.mode = nx.mode; if (nx.sets !== all) e.sets = setsTo(e.sets, nx.sets); if (nx.reps !== was) aim(nx, same);
      nx.rpe = targetRpe(nx, p); // kleine und große Übungen haben bei 0-1 im Tank verschiedene Ziele
      e.target = Object.assign({}, e.target, { sets: nx.sets, reps: nx.reps, rpe: nx.rpe, label: p ? targetLabel(nx, p) : e.target.label }, chain ? {} : { rest: nx.rest });
      const hold = holdEx({ tired: S.active.tired || [] }, newName); if (hold) e.hold = true; else delete e.hold;
      e.sug = suggestion(nx, p, null, hold);
      e.sets.forEach((s) => { if (!s.done) Object.assign(s, { w: '', r: '', t: '', d: '', rpe: '', pre: '' }); }); // Gewicht und Zeit der alten Übung sagen über die neue nichts
      e.ok = []; if (S.ui.setAsk && S.ui.setAsk.ex === e.id) S.ui.setAsk = null;
      restFresh();
      if (x.scope === 'plan' && e.planExId && p) { p.days.forEach((d) => d.exercises.forEach((pe) => { if (pe.id === e.planExId) { u.plan.push([p.id, d.id, copy(pe)]); renameEx(pe, newName, p); } })); }
    }
  }
  const all = ctx.kind === 'plan' ? (findPlanEx(ctx.planId, ctx.dayId, ctx.exId).d || {}).exercises || [] : S.active.exercises, twice = !isAus(newName) && all.filter((z) => sameKey(z.name) === sameKey(newName)).length > 1;
  const newRun = isRun(newName) && !isRun(x.name) && goal && !S.workouts.some((w) => Date.now() - w.startedAt < 42 * DAY && runDist(w) > 0);
  u.text = `${u.run ? (u.plan.length ? 'Auch im Plan getauscht' : 'Nur für heute getauscht') : 'Im Plan getauscht'}: ${x.name} → ${newName}.${kept ? ` ${kept === 1 ? 'Dein fertiger Satz bleibt' : 'Deine fertigen Sätze bleiben'} bei ${x.name}.` : ''}${goal}${newRun ? ' Läufst du sonst nicht, fang mit der Hälfte an.' : ''}${twice ? ` ${newName} steht damit zweimal drin.` : ''}`;
  u.done = u.run ? ((findEx(u.at) || {}).sets || []).filter((z) => z.done).length : 0; S.ui.exs = null; S.ui.swapped = u; say(u.text);
  save(); render(); showErr('#swap-note');
}
/* Steht direkt bei der getauschten Übung, bis dort ein Satz abgehakt ist oder man die Seite wechselt */
function swapBox(id) {
  const u = S.ui.swapped; if (!u || u.at !== id) return '';
  if (u.run && (!S.active || S.active.id !== u.run || ((findEx(id) || {}).sets || []).filter((z) => z.done).length !== u.done)) return '';
  return `<div class="out-note" id="swap-note"><p class="small">${esc(u.text)}</p><button class="btn sm ghost" type="button" data-act="swap-back">Rückgängig</button></div>`;
}
function swapBack() {
  const u = S.ui.swapped, back = (cur, was) => { Object.keys(cur).forEach((k) => delete cur[k]); Object.assign(cur, was); }; S.ui.swapped = null; if (!u) return;
  u.plan.forEach(([pid, did, was]) => { const { ex } = findPlanEx(pid, did, was.id); if (ex) back(ex, was); });
  if (!u.run || !S.active || S.active.id !== u.run) return;
  const l = S.active.exercises;
  u.made.forEach((id) => { const i = l.findIndex((z) => z.id === id); if (i >= 0) l.splice(i, 1); });
  u.ex.forEach((was) => { const e = findEx(was.id); if (e) back(e, was); });
  if (u.home) l.splice(Math.min(u.home[0], l.length), 0, u.home[1]);
  S.ui.setAsk = null; restFresh();
}
/* Wer ohne Beine trainiert, bekommt bei Übungen im Stehen dazu, wie sie im Sitzen gehen */
/* Pressen treibt den Blutdruck hoch. Wo die Anleitung Luftanhalten oder Bauchspannung empfiehlt, steht der Hinweis dazu, sonst reicht „nicht anhalten“ */
const breathMore = (t) => (/einatmen und (halten|Bauch anspannen|den Bauch fest)|tief einatmen/.test(t) ? ' Bei Herz- oder Blutdruckproblemen nicht pressen, sondern ruhig weiteratmen.' : /ausatmen/.test(t) && !/Wasser|weiteratmen/.test(t) ? ' Nicht die Luft anhalten.' : '');
function guideHtml(d) {
  const pf = S.profile || {}, sit = (pf.care || []).includes('beine') && d.sit, adv = liftLevel() === 'fortgeschritten' && d.adv, list = (items, tag) => `<${tag}>${items.map((v) => `<li>${esc(v)}</li>`).join('')}</${tag}>`;
  return `${sit ? `<p class="note"><strong>Im Sitzen:</strong> ${esc(sit)}</p>` : ''}${d.race ? `<p class="note"><strong>Im Hyrox-Rennen:</strong> ${esc(d.race)}</p>` : ''}
    ${d.setup ? `<section><h4>Ausgangsposition</h4><p>${esc(d.setup)}</p></section>` : ''}
    <section><h4>Ausführung</h4>${list(d.steps || [], 'ol')}</section>
    ${d.cues && d.cues.length ? `<section><h4>Darauf achten</h4>${list(d.cues, 'ul')}</section>` : ''}
    ${d.mistakes && d.mistakes.length ? `<section><h4>Häufige Fehler</h4>${list(d.mistakes, 'ul')}</section>` : ''}
    ${d.breathing ? `<section><h4>Atmung</h4><p>${esc(d.breathing)}${breathMore(d.breathing)}</p></section>` : ''}
    ${adv ? `<section><h4>Für Fortgeschrittene</h4><p>${esc(adv)}</p></section>` : ''}`;
}
function renderSheet() {
  const el = $('#sheet'), x = S.ui.exs;
  if (!x) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); } return; }
  const scrollTop = el.querySelector('.sheet-body') ? el.querySelector('.sheet-body').scrollTop : 0;
  el.hidden = false; syncSheetLock();
  const g = guideFor(x.name), grp = CAT.groups[exGroup(x.name)] || null;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.name + ' richtige Ausführung');
  const kg = detectMode(x.name, '') === 'kraft' && (!ASSISTED.test(x.name) || bodyShare(x.name)), nt = kg ? 'Notiz & kg' : 'Notiz';
  let body = '';
  if (x.tab === 'info') {
    body = `${x.hint ? `<p class="note">Dein Plan: ${esc(x.hint)}</p>` : ''}
      ${g ? guideHtml(g) : `<p class="muted">Das ist eine eigene Übung, dafür gibt es keine fertige Anleitung. Schau dir ein Video an${claudeOn() ? ' oder lass sie dir von Claude erklären' : ''}.</p>`}
      ${x.info && x.info.running ? '<div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div>' : ''}
      ${x.info && x.info.error ? `<p class="err">${esc(x.info.error)}</p>` : ''}
      <div class="btn-row"><a class="btn" href="${yt}" target="_blank" rel="noopener">Videos auf YouTube ↗</a>${claudeOn() ? `<button class="btn ghost" type="button" data-act="ex-explain">${g ? 'Von Claude neu erklären lassen' : 'Von Claude erklären lassen'}</button>` : ''}</div>
      <p class="small muted">Bei Schmerzen abbrechen, und im Zweifel die Technik von einer Trainerin oder einem Trainer prüfen lassen.</p>`;
  } else if (x.tab === 'note') {
    body = `<label class="field" for="ex-note">Deine Notiz zu dieser Übung<textarea id="ex-note" rows="4" placeholder="z. B. Sitz auf Stufe 4, Griff eng, linke Schulter zwickt bei tiefen Wiederholungen" data-bind="exnote">${esc(noteOf(x.name))}</textarea></label>
      <p class="small muted">Wird automatisch gespeichert und erscheint bei dieser Übung in allen Plänen und im Training.</p>
      ${x.hint ? `<p class="note">Hinweis aus dem Plan: ${esc(x.hint)}</p>` : ''}
      ${kg ? weightsForm(x) : ''}`;
  } else {
    // Was heute schon dran ist, nicht noch einmal anbieten
    const cx = x.ctx || {}, day = cx.kind === 'session' ? S.active : cx.kind === 'plan' ? findPlanEx(cx.planId, cx.dayId, cx.exId).d : null, has = ((day && day.exercises) || []).map((e) => sameKey(e.name));
    // Die Variante, die der Vorschlag nennt, steht ganz oben, auch wenn sie sonst nicht dabei wäre
    const every = catAlternatives(x.name, cx.kind === 'plan' ? planById(cx.planId) : cx.kind === 'session' && S.active ? planById(S.active.planId) : curPlan()), alt = x.alt && catEntry(x.alt), alts = (alt ? [{ name: alt.n, why: alt.t || '' }] : []).concat(every.filter((it) => !alt || it.name !== alt.n)).filter((it) => !has.includes(sameKey(it.name)));
    const sw = x.swap;
    body = `${x.ctx.kind === 'session' ? `<div class="seg" role="group" aria-label="Wie lange tauschen"><button type="button" aria-pressed="${x.scope === 'today'}" data-act="swap-scope" data-val="today">Nur heute</button><button type="button" aria-pressed="${x.scope === 'plan'}" data-act="swap-scope" data-val="plan">Auch im Plan</button></div>` : ''}
      ${alts.length ? `<section><h4>${isStretch(x.name) ? 'Andere Übungen für die Beweglichkeit' : `Gleiche Muskeln${grp ? ': ' + esc(grp.why) : ''}`}</h4><div class="swap">${alts.map((it) => `<button class="swap-item pics" type="button" data-act="swap-pick" data-name="${esc(it.name)}">${picThumb(it.name)}<span class="sw-main"><span>${esc(it.name)}</span>${it.why ? `<small>${esc(it.why)}</small>` : ''}</span></button>`).join('')}</div></section>`
        : `<p class="small muted">${every.length ? 'Alles, was hier gut passt, ist an diesem Tag schon dabei.' : 'Für diese Übung kenne ich keine eingebauten Alternativen.'} Unten kannst du selbst eine eintragen.</p>`}
      ${claudeOn() ? `<section><h4>Vorschläge von Claude</h4>
        ${sw && sw.running ? '<div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div>' : ''}
        ${sw && sw.error ? `<p class="err">${esc(sw.error)}</p>` : ''}
        ${sw && sw.items.length ? `<div class="swap">${sw.items.map((it) => `<button class="swap-item pics" type="button" data-act="swap-pick" data-name="${esc(it.name)}">${picThumb(it.name)}<span class="sw-main"><span>${esc(it.name)}</span>${it.why ? `<small>${esc(it.why)}</small>` : ''}</span></button>`).join('')}</div>` : ''}
        ${sw && sw.running ? '' : `<button class="btn" type="button" data-act="swap-ai">${sw && sw.items.length ? 'Andere Vorschläge holen' : 'Claude nach passenden Übungen fragen'}</button>`}
        <p class="small muted">Claude berücksichtigt deine Trainingsart, dein Level, deine Ausrüstung und deine Beschwerden.</p>
      </section>` : ''}
      <section><h4>Eigene Übung</h4><div class="add-ex"><input class="inp" id="swap-custom" autocomplete="off" data-ac="ex" placeholder="Name der Übung" value="${esc(x.custom)}" data-bind="exs" data-f="custom"><button class="btn" type="button" data-act="swap-custom">Tauschen</button></div></section>`;
  }
  // Aus dem laufenden Training nehmen, solange noch etwas offen ist
  const run = x.ctx.kind === 'session' && S.active && S.active.exercises.find((e) => e.id === x.ctx.exId), ran = run ? run.sets.filter((s) => s.done).length : 0;
  if (run && ran < run.sets.length && (ran || S.active.exercises.length > 1 || run.added)) body += `<button class="btn ex-out" type="button" data-act="ex-out" data-ex="${esc(run.id)}">${ran ? 'Offene Sätze heute auslassen' : run.added ? 'Übung wieder entfernen' : 'Übung heute auslassen'}</button>`;
  const pos = focusHold(el);
  el.innerHTML = `<div class="sheet-backdrop" data-act="ex-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="ex-title">
      ${sheetHead(esc(grp ? grp.label : 'Übung'), esc(x.name), 'ex-close', 'ex-title')}
      <div class="sheet-tabs seg three" role="tablist">${[['info', 'Anleitung'], ['note', noteOf(x.name) ? nt + ' •' : nt], ['swap', 'Tauschen']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${x.tab === k}" aria-pressed="${x.tab === k}" data-act="ex-tab" data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="sheet-body">${x.tab === 'info' ? filmBox(x.name) : ''}${x.tab === 'info' && plainWords(x.name) ? `<p class="ex-lead">${esc(plainWords(x.name))}</p>` : ''}${g && x.tab === 'info' && g.muscles ? `<p class="small muted">${esc(g.muscles)}</p>` : ''}${body}</div>
    </div>`;
  const b = el.querySelector('.sheet-body'); if (b && scrollTop) b.scrollTop = scrollTop;
  focusBack(pos);
}

/* Eigene Gewichte eines Geräts eintragen, z. B. für einen Kabelturm mit ungleichen Stufen */
const weightsRow = (l) => `<span class="num">${l.map((v) => fmt(v, 2)).join(' · ')} kg</span>`;
function weightsText(x) {
  const own = ownWeights(x.name), raw = x.wtext, r = raw == null ? { list: own || [], error: '' } : parseWeights(raw), like = !r.list.length && !raw && likeWeights(x.name);
  if (r.error) return `<span class="err">${esc(r.error)}</span>`;
  if (like) return `<strong>Wie bei „${esc(exNameOf(like.key))}“:</strong> ${weightsRow(like.list)}. Deine letzten Einträge passen dazu, also hängt diese Übung wohl am selben Kabelturm.`;
  return r.list.length ? `<strong class="num">${nOf(r.list.length, 'Gewicht', 'Gewichte')}:</strong> ${weightsRow(r.list)}` : '<span class="muted">Schreib alle Gewichte auf, die am Gerät stehen. Die Vorschläge nehmen dann nur noch diese.</span>';
}
/* Name einer Übung zu ihrer Kennung, so wie er im Plan oder im Verlauf steht */
function exNameOf(key) {
  const hit = (l) => (l || []).find((e) => exSlug(e.name) === key), all = [...activePlans().flatMap((p) => p.days), ...S.workouts]; for (const d of all) { const e = hit(d.exercises); if (e) return e.name; }
  return catName(key);
}
const weightsForm = (x) => `<section><h4>Gewichte an diesem Gerät</h4>
    <label class="field">Vom leichtesten zum schwersten, in kg<input id="ex-weights" autocomplete="off" autocapitalize="off" placeholder="z. B. 5 7 9 14 18 23 30 36" value="${esc(x.wtext != null ? x.wtext : (ownWeights(x.name) || []).map((v) => fmt(v, 2)).join('  '))}" data-bind="exw"></label>
    <p class="small" id="ex-weights-out" aria-live="polite">${weightsText(x)}</p><div class="stack" id="ex-weights-more">${weightsMore(x)}</div></section>`;
/* Alles unter dem Feld, ändert sich beim Tippen mit: Liste übernehmen, entfernen, auf andere Übungen übertragen, sonst feste Schritte */
function weightsMore(x) {
  const own = ownWeights(x.name), like = !own && !x.wtext && likeWeights(x.name), o = S.exset[exSlug(x.name)] || {}, seen = own || like || x.wtext ? [] : loggedWeights(x.name), key = sameKey(x.name), step = o.step;
  const others = own ? [...new Map(activePlans().flatMap((p) => p.days).flatMap((d) => d.exercises).filter((e) => sameKey(e.name) !== key && !ASSISTED.test(e.name) && modeOf(e) === 'kraft' && (onCable(x.name) ? onCable(e.name) : !!catEntry(x.name) && (catEntry(x.name) === catEntry(e.name) || (catEntry(x.name).e === 'kh' && (catEntry(e.name) || {}).e === 'kh')))).map((e) => [sameKey(e.name), e.name])).values()] : [];
  const same = (n) => String(listFor(n)) === String(own);
  if (like) return '<button class="btn sm" type="button" data-act="ex-w-other" data-val="1">Hier ist es ein anderes Gerät</button>';
  const back = o.other && !x.wtext ? likeWeights(x.name, true) : null;
  return `${back ? `<button class="btn sm" type="button" data-act="ex-w-other" data-val="0">Doch wie bei „${esc(exNameOf(back.key))}“</button>` : ''}${seen.length > 2 ? `<button class="btn sm" type="button" data-act="ex-w-seen">Meine bisherigen übernehmen: ${esc(seen.slice(0, 6).map((v) => fmt(v, 2)).join(' · '))}${seen.length > 6 ? ' …' : ''}</button>` : ''}
    ${others.length ? `<div class="field"><span>Gleiches Gerät? Tipp an, wofür die Liste auch gilt:</span><div class="chips">${others.map((n) => `<button class="chip" type="button" aria-pressed="${same(n)}" data-act="ex-w-copy" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>` : ''}
    ${own ? '<button class="btn sm ghost" type="button" data-act="ex-w-clear">Liste entfernen</button>' : `<h4>Oder gleichmäßige Schritte</h4>
    <div class="step-seg" role="group" aria-label="Gewichtsschritte">${[['auto', `Auto · ${fmt(stepAuto(x.name), 2)}`], ...STEPS.slice().reverse().map((v) => [String(v), fmt(v, 2)])].map(([v, l]) => `<button type="button" aria-pressed="${v === 'auto' ? !step : step === +v}" data-act="ex-step" data-val="${v}">${l}</button>`).join('')}</div>
    <p class="small muted">In welchen kg-Schritten das Gewicht an diesem Gerät hochgeht. Die Vorschläge runden darauf. „Auto“ richtet sich nach dem Gerät und deinen bisherigen Einträgen.</p>`}`;
}
/* Krumme Gewichte an einem Gerät (33, 40 kg) und keine Liste dazu: Schlägt die App dann eins vor, das man dort noch nie hatte, gibt es das vielleicht gar nicht. Dann fragt sie einmal nach der Liste.
   Gefragt wird vor dem ersten Satz, da steht man vor dem Gerät. exset.asked = beantwortet */
function oddWeights(e, cur, mode) {
  const w = (e.sug || {}).weight, o = S.exset[exSlug(e.name)] || {}, c = catEntry(e.name);
  if (!cur || mode !== 'kraft' || !(w > 0) || o.asked || (c && c.e !== 'gym') || e.sug.deload || e.sets.some((s) => s.done) || listFor(e.name)) return '';
  const seen = lateWeights(e.name, true), stp = stepFor(e.name); if (!seen.length || loggedWeights(e.name).some((v) => Math.abs(v - w) < 0.01) || (seen.every((v) => onStep(v, stp)) && (stp > 1 || o.step === 1))) return '';
  return `<div class="w-ask" role="status"><p><strong>Gibt es ${fmt(w, 2)} kg an diesem Gerät?</strong> Wenn nicht, trag einmal alle Gewichte ein, die dort stehen. Dann schlägt die App nur noch diese vor.</p><div class="btn-row"><button class="btn sm" type="button" data-act="odd-list" data-ex="${esc(e.id)}">Gewichte eintragen</button><button class="btn sm ghost" type="button" data-act="odd-ok" data-ex="${esc(e.id)}">Ja, gibt es</button></div></div>`;
}
/* „Klimmzüge“, und das Band steht nur in der Notiz: Die App kennt bloß den Namen und würde zu Zusatzgewicht raten statt zu einem leichteren Band. Dann fragt sie einmal.
   Bei Ja kommt das Band in den Namen, überall und mit allen Werten. exset.noHelp = beantwortet mit Nein. Wer schon Gewicht eingetragen hat, braucht keine Hilfe */
const bandName = (name) => `${str(name)} mit Band`, BAND_NOTE = /\b((gummi|widerstands|unterst[uü]tzungs|hilfs|thera|fitness|klimmzug|power|super|loop)-?)?b[aä]nd(er|ern|es)?\b/i; // nicht Bandscheibe, Armband oder Bandagen
function bandAsk(e, cur, mode) {
  const to = sameKey(bandName(e.name)), own = `${noteOf(e.name)} ${e.notes || ''}`.replace(/\s+/g, ' '), has = (l) => (l || []).some((x) => sameKey(x.name) === to);
  if (!cur || mode !== 'kraft' || e.kg > 0 || e.sets.some((s) => s.done) || !HELPABLE.test(e.name) || /\bohne\b|gewicht|weighted/i.test(e.name) || ASSISTED.test(e.name) || !BAND_NOTE.test(own) || !BAND_HELP.test(own)) return '';
  if ((S.exset[exSlug(e.name)] || {}).noHelp || loggedWeights(e.name).length || S.workouts.some((w) => has(w.exercises)) || S.plans.some((p) => p.days.some((d) => has(d.exercises)))) return '';
  return `<div class="w-ask" role="status"><p><strong>Machst du „${esc(e.name)}“ mit einem Band als Hilfe?</strong> Dann heißt die Übung ab jetzt „${esc(bandName(e.name))}“, und die App rät dir später zu einem leichteren Band statt zu mehr Gewicht. Deine Werte bleiben.</p><div class="btn-row"><button class="btn sm" type="button" data-act="band-yes" data-ex="${esc(e.id)}">Ja, mit Band</button><button class="btn sm ghost" type="button" data-act="band-no" data-ex="${esc(e.id)}">Nein</button></div></div>`;
}
function toBand(from) {
  const k = sameKey(from), to = bandName(from);
  S.plans.forEach((p) => p.days.forEach((d) => d.exercises.forEach((x) => { if (sameKey(x.name) === k) x.name = to; })));
  moveName(from, to); resuggest(to);
}
/* Neue Gewichte oder Schritte: Vorschläge im laufenden Training neu rechnen */
function resuggest(name) {
  if (!S.active) return;
  const ap = planById(S.active.planId);
  S.active.exercises.forEach((e) => { if (sameKey(e.name) === sameKey(name)) e.sug = suggestion({ id: e.planExId, name: e.name, mode: e.mode, sets: e.target.sets, reps: e.target.reps, rpe: e.target.rpe, keep: e.keep, kg: e.kg }, ap, null, e.hold); });
}
function setWeights(name, list) {
  const k = exSlug(name), o = Object.assign({}, S.exset[k]); delete o.other;
  if (list && list.length) o.weights = list.slice(); else delete o.weights;
  if (Object.keys(o).length) S.exset[k] = o; else delete S.exset[k];
  // Selbst entfernt: Dann soll die Liste vom Kabelturm nicht gleich wieder von einer anderen Übung kommen
  if (!(list && list.length) && likeWeights(name)) S.exset[k] = Object.assign({}, S.exset[k], { other: 1 });
  resuggest(name);
}

/* ---------- small view parts ---------- */
/* Bild der Übung im Training, bei der aktuellen als Video. Ein Tipp öffnet die Anleitung */
const picBtn = (e, runs) => { const s = runs && picSlug(e.name); return `<button class="pic" type="button" aria-label="${esc(e.name)}: Anleitung ansehen" data-act="ex-open" data-name="${esc(e.name)}" data-hint="${esc(e.notes || '')}" data-ctx="${esc(JSON.stringify({ kind: 'session', exId: e.id }))}"${s ? ` data-film="${s}" data-at="karte"` : ''}>${s ? svgI('dumb', 22) : picIn(e.name)}</button>`; };
const moreBtn = (name, hint, ctx) => `<button class="more-btn" type="button" aria-label="${esc(name)}: Anleitung, Notiz, Tauschen" data-act="ex-open" data-name="${esc(name)}" data-hint="${esc(hint || '')}" data-ctx="${esc(JSON.stringify(ctx))}">${svgI('more', 18)}</button>`;
const typeTag = (p) => `<span class="type-tag t-${esc(p.type)}">${esc(typeOf(p.type).label)}</span>`;
/* Lange Hinweise und Notizen: Kennt man die Übung schon, stehen nur zwei Zeilen da, Tippen klappt den Rest auf */
function noteLine(key, text, cut, own) {
  const open = !!(S.ui.noteOpen || {})[key], long = cut && text.length > 95, cls = own ? 'my-note' : 'note', inner = `${own ? svgI('pen', 13) : ''}<span>${esc(text)}</span>`;
  return long ? `<button class="${cls} cut${open ? ' open' : ''}" type="button" aria-expanded="${open}" data-act="note-more" data-key="${esc(key)}">${inner}${svgI('chev', 14)}</button>` : `<p class="${cls}">${inner}</p>`;
}
/* Einarmig oder einbeinig: Die Zahl gilt für jede Seite. Steht es schon im Hinweis, reicht das */
const sideText = (ex) => { const s = modeOf(ex) === 'kraft' && ONE_SIDE[(catEntry(ex.name) || {}).n]; return s && !/pro (Bein|Arm|Seite)/i.test(ex.notes || '') ? ` pro ${s}` : ''; };
/* s = Vorschlag für heute: Bei Intervallen steht dort, wie viele Abschnitte es sind */
function exDose(ex, p, s) {
  const lab = targetLabel(ex, p), d = lightRun(ex, p) && (ex.sets || 1) === 1 && !isWarm(ex.name) ? parseDist(ex.reps) : 0;
  return `${setCount(ex, p, s)} × ${esc(d ? fmtDist(lightDist(d)) : rangeTxt(ex.reps))}${sideText(ex)}${lab ? ' · ' + esc(lab) : ''}`;
}
function exLi(ex, p, day, opts) {
  opts = opts || {};
  const n = noteOf(ex.name), g = ssInfo(day.exercises)[day.exercises.indexOf(ex)];
  return `<li class="${g ? 'ss-in' + (g.last ? ' ss-last' : '') : ''}"><div class="ex-main"><span class="ex-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}${g && g.first ? ` <span class="ss-tag">${g.zirkel ? 'Zirkel' : 'Supersatz'}</span>` : ''}</span>
    <span class="ex-dose">${exDose(ex, p)}${opts.rest && ex.rest ? ' · Pause ' + fmtTime(ex.rest) : ''}${ex.kg > 0 && (opts.raw || kept(ex, p)) ? ` · ${kept(ex, p) ? '' : 'Start mit '}${fmt(ex.kg, 2)} kg` : ''}</span>
    ${ex.notes ? `<small class="ex-note">${esc(ex.notes)}</small>` : ''}${n ? `<small class="ex-mynote">${svgI('pen', 11)} ${esc(n)}</small>` : ''}${opts.raw ? '' : swapBox(ex.id)}</div>
    ${opts.raw ? '' : moreBtn(ex.name, ex.notes, { kind: 'plan', planId: p.id, dayId: day.id, exId: ex.id })}</li>`;
}
function planSwitch(withAdd) {
  const l = activePlans(); if (l.length < 2 && !withAdd) return '';
  return `<div class="plan-switch" role="group" aria-label="Pläne">${l.map((p) => `<button class="pchip" type="button" aria-pressed="${p.id === S.sel}" data-act="plan-sel" data-id="${p.id}"><i class="tdot t-${esc(p.type)}"></i>${esc(p.name)}</button>`).join('')}
    ${withAdd ? `<button class="pchip add" type="button" data-act="go-create" data-tab="new">${svgI('plus', 14)} Neuer Plan</button>` : ''}</div>`;
}
function cycleBar(p) {
  if (p.flat) return `<div class="cycle"><span class="small muted">${FLOWS[p.flat][1]}</span></div>`;
  const pos = cyclePos(p), wk = pos.week, n = cycleDef(p, pos.cycle).weeks, r = weekRir(p, wk, pos.cycle), ph = phaseOf(p, wk, pos.cycle);
  if (pos.easy) return `<div class="cycle"><span class="small muted num">Ruhige Wochen, danach weiter mit Woche ${wk}/${n}</span></div>`;
  const cells = Array.from({ length: n }, (_, i) => `<span class="${i + 1 < wk ? 'on' : i + 1 === wk ? 'now' : ''}"></span>`).join('');
  const label = wk < 1 ? `Start am ${dateShort(planStart(p))}`
    : wk <= n ? `${p.repeat ? `${cycWord(p)} ${pos.cycle} · ` : ''}Woche ${wk}/${n}${ph ? ' · ' + esc(ph.name) : ''}${r ? (r.deload ? (noLift(p) ? ' · leichter' : ' · Deload') : ` · ${esc(tankTxt(p, r))}`) : ''}`
    : noLift(p) ? `Geschafft (${n} Wochen)` : `Zyklus beendet (${n} Wochen)`;
  return `<div class="cycle"><span class="small muted num">${label}</span><div class="cycle-track" style="grid-template-columns:repeat(${n},1fr)">${cells}</div></div>`;
}
const rirCells = (rir, n, now, rpe) => `<div class="rir-row"${n <= 8 ? ` style="grid-template-columns:repeat(${Math.max(n, 5)},minmax(0,1fr))"` : ''}>${Array.from({ length: n }, (_, i) => { const v = parseRir(rir[i]); return `<span class="rir-cell ${i + 1 === now ? 'now' : ''} ${v && v.deload ? 'dl' : ''}"><small>W${i + 1}</small><b>${!v ? '–' : v.deload ? 'D' : esc(rpe ? asRpe(v) : v.label)}</b></span>`; }).join('')}</div>`;
const hasTank = (rir) => (rir || []).some((v) => { const r = parseRir(v); return r && !r.deload; });
function rirRow(p) {
  const pos = cyclePos(p), d = cycleDef(p, pos.cycle), wk = pos.week, nx = cycleDef(p, pos.cycle + 1), more = p.repeat && nx.from === pos.cycle + 1;
  if (!(d.rir || []).some((v) => v != null && v !== '')) return '';
  return `<div class="stack" style="gap:6px"><p class="small"><strong>${hasTank(d.rir) ? (isRir(p) ? 'Wiederholungen im Tank pro Woche' : 'RPE pro Woche') : noLift(p) ? 'Leichte Wochen (D)' : 'Deload im Zyklus'}${p.repeat && (pos.cycle > 1 || more) ? `, Zyklus ${pos.cycle}` : ''}</strong></p>${rirCells(d.rir, d.weeks, wk, !isRir(p))}
    ${more ? `<p class="small"><strong>Danach, Zyklus ${pos.cycle + 1}</strong></p>${rirCells(nx.rir, nx.weeks, 0, !isRir(p))}` : ''}
    ${d.from === 1 && Array.isArray(p.phases) && p.phases.length ? `<ul class="phase-list">${p.phases.map((ph) => `<li class="${wk >= ph.from && wk <= ph.to ? 'now' : ''}"><span class="num">W${ph.from}${ph.to !== ph.from ? '–' + ph.to : ''}</span><span><strong>${esc(ph.name)}.</strong> ${esc(ph.text)}</span></li>`).join('')}</ul>` : ''}
    ${p.repeat && !more ? '<p class="small muted">Danach beginnt der nächste Zyklus wieder bei Woche 1, mit höheren Gewichten als im letzten Zyklus.</p>' : ''}</div>`;
}
/* Vorschlag für den nächsten Zyklus, für Pläne ohne eigene Werte je Zyklus. Geändert wird nur, wenn der Nutzer zustimmt. */
function cycleOffer(p) {
  if (!p || p.flat || !p.repeat || cycleOwn(p).length || !hasTank(p.rir) || !['bodybuilding', 'kraft'].includes(p.type) || gapInfo(p) || easyNow(p)) return null;
  const pos = cyclePos(p), d = cycleDef(p, pos.cycle), fresh = pos.cycle > 1 && pos.week === 1;
  if (!fresh && (pos.week < d.weeks || pos.week < 1)) return null;
  const c = fresh ? pos.cycle : pos.cycle + 1, rir = cycleRir(p.type, levelFor(p.type), c);
  return p.cycAck === c || JSON.stringify(rir) === JSON.stringify(cycleVals(p, c)) ? null : { c, rir };
}
function cycleOfferPanel(p) {
  const o = cycleOffer(p); if (!o) return '';
  return `<section class="panel"><h3>Zyklus ${o.c} an dein Level anpassen?</h3>
    <p class="small">Du bist jetzt eingespielt und kannst näher ans Limit gehen als im ersten Zyklus. Vorschlag ${isRir(p) ? 'für „Im Tank“' : 'für die RPE pro Woche'}:</p>${rirCells(o.rir, o.rir.length, 0, !isRir(p))}
    <div class="btn-row"><button class="btn primary" type="button" data-act="cyc-take" data-plan="${esc(p.id)}">Übernehmen</button><button class="btn" type="button" data-act="cyc-edit" data-plan="${esc(p.id)}">Selbst einstellen</button><button class="btn ghost" type="button" data-act="cyc-keep" data-plan="${esc(p.id)}">So lassen</button></div></section>`;
}
/* Ablauf: mit Wochen und Deload, jede Woche gleich oder ganz ohne Steigerung. Gespeichert in p.flat, 0 steht nicht da */
const FLOWS = [['Mit Zyklus', 'Wochen mit Vorgabe und Deload'], ['Ohne Wochen', 'Jede Woche gleich, Gewichte steigen weiter'], ['Immer gleich', 'Auch Gewichte und Wiederholungen bleiben, zum Beispiel bei einem Plan vom Arzt oder Trainer']];
const flowPick = (p) => `<fieldset class="flow"><legend>Ablauf</legend><div class="flow-list">${FLOWS.map((x, i) => `<button class="chip-card" type="button" aria-pressed="${(p.flat || 0) === i}" data-act="flow-set" data-val="${i}"><span>${noLift(p) && !i ? 'Mit Wochen' : x[0]}</span><small>${noLift(p) ? ['Mit leichten Wochen', 'Jede Woche gleich, Strecke und Tempo steigen weiter', 'Auch Strecke und Tempo bleiben, wie sie sind'][i] : x[1]}</small></button>`).join('')}</div></fieldset>`;
/* Plan-Einstellungen: laufender und nächster Zyklus getrennt einstellbar */
function cycleEdit(p) {
  const pos = cyclePos(p), now = Math.max(1, pos.cycle), c = p.repeat && S.ui.cycSel === 'next' ? now + 1 : now, vals = cycleVals(p, c), inherit = c > now && cycleDef(p, c).from !== c;
  const tank = !noLift(p) || hasTank(vals); // Laufen und Dehnen: Hier zählt nur die Länge
  const strength = ['bodybuilding', 'kraft'].includes(p.type), lvl = levelFor(p.type), best = strength ? JSON.stringify(cycleRir(p.type, lvl, c)) : '';
  return `<section class="cyc-edit"><h4>${tank ? (isRir(p) ? 'Wiederholungen im Tank pro Woche' : 'RPE pro Woche') : 'Länge des Plans'}</h4>
    ${p.repeat ? `<div class="seg" role="group" aria-label="${cycWord(p)}"><button type="button" aria-pressed="${c === now}" data-act="cyc-sel" data-val="now">${cycWord(p)} ${now} (jetzt)</button><button type="button" aria-pressed="${c !== now}" data-act="cyc-sel" data-val="next">Ab ${cycWord(p)} ${now + 1}</button></div>` : ''}
    ${inherit ? `<p class="small muted">Zurzeit wie ${cycWord(p)} ${now}. Sobald du hier etwas änderst, hat er eigene Werte.</p>` : ''}
    <div class="cyc-len"><span>Länge</span><button class="icon-btn" type="button" data-act="cyc-len" data-c="${c}" data-val="-1" aria-label="Eine Woche kürzer" ${vals.length < 2 || (c === now && vals.length <= pos.week) ? 'disabled' : ''}>−</button><b class="num">${vals.length} ${vals.length === 1 ? 'Woche' : 'Wochen'}</b><button class="icon-btn" type="button" data-act="cyc-len" data-c="${c}" data-val="1" aria-label="Eine Woche länger">+</button></div>
    ${c === now && vals.length > 1 && vals.length <= pos.week ? `<p class="small muted">Kürzer geht gerade nicht, du bist schon in Woche ${pos.week}.</p>` : ''}
    ${tank ? `<div class="rir-edit">${vals.map((v, i) => `<label><small>W${i + 1}</small><input id="plan-rir-${i}" autocomplete="off" autocapitalize="characters" value="${esc(v == null ? '' : isRir(p) ? String(v) : swapScale(v))}" data-bind="rir" data-i="${i}" data-c="${c}"></label>`).join('')}</div>
    <p class="err" id="rir-msg" role="alert" hidden></p>
    <p class="small muted">${isRir(p) ? 'Zahl, Bereich wie 0-1 oder D für Deload. Leer = Wert der Übung. Bei 0-1 gilt für große Übungen wie Kniebeuge 1, für kleine wie Curls 0.' : 'Zahl, Bereich wie 9-10 oder D für Deload. Leer = Wert der Übung. Bei 9-10 gilt für große Übungen wie Kniebeuge 9, für kleine wie Curls 10.'}</p>` : ''}
    ${strength ? `<div class="cyc-pre"><span class="small muted">Oder eine Vorlage nehmen:</span>${CYCLE_PRESETS[p.type].map((x, i) => `<button class="chip-card" type="button" aria-pressed="${JSON.stringify(x.rir) === JSON.stringify(vals)}" data-act="cyc-preset" data-c="${c}" data-val="${i}"><span>${esc(x.name)}${JSON.stringify(x.rir) === best ? ' <em>passt zu deinem Level</em>' : ''}</span><small class="num">${x.rir.map((v) => (v === 'D' ? 'Deload' : (isRir(p) ? String(v) : swapScale(v)).replace('-', '–'))).join(' · ')}</small></button>`).join('')}</div>` : ''}</section>`;
}
/* Lohnt sich die leichte Woche? Wer kaum trainiert hat, muss sich nicht erholen. Praxisregel, keine Studie. dl = diesen Deload hat man selbst vorgezogen */
function idleDeload(p) {
  const pos = cyclePos(p), of = weekCount(p).of; if (p.dl === pos.cycle) return '';
  if (of < 2) return 'Bei einem Training pro Woche erholst du dich auch ohne Deload.';
  const s = new Date(planStart(p)); s.setDate(s.getDate() + (pos.abs - 1) * 7); const end = s.getTime(), n = Math.min(pos.week - 1, Math.floor((end - (p.createdAt || end)) / (7 * DAY))); if (n < 2) return '';
  const did = S.workouts.filter((w) => w.planId === p.id && w.startedAt < end && w.startedAt >= end - n * 7 * DAY).length;
  return did < (n * of) / 2 ? `In den letzten ${n} Wochen waren es nur ${did} von ${n * of} geplanten Trainings. Da gibt es wenig zu erholen.` : '';
}
/* Ruhige Wochen: läuft gerade, mit dem Weg zurück */
function easyNote(p) {
  if (!easyNow(p)) return '';
  const end = new Date(p.easy.until - 1).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<section class="panel deload-note" role="status"><strong>Ruhige Wochen bis ${esc(end)}</strong><p class="small muted">${noLift(p) ? 'Kürzere Einheiten im gleichen Tempo' : 'Gleiches Gewicht, etwa ein Drittel weniger Sätze'}. Das reicht, um deinen Stand zu halten.${p.flat ? '' : ' Danach geht es da weiter, wo du warst.'}</p><button class="btn sm" type="button" data-act="calm-off" data-plan="${esc(p.id)}">Ab heute wieder normal</button></section>`;
}
const easyPick = (p) => (easyNow(p) || p.flat === 2 || p.type === 'mobility' || planOver(p) || planWeek(p) < 1 || (p.eventAt && p.eventAt >= dayKey(Date.now())) ? '' : `<details class="plan-more"><summary>Gerade viel los?</summary><div class="stack" style="padding-top:8px"><p class="small">Stell die nächsten Wochen ruhiger: ${noLift(p) ? 'kürzere Einheiten im gleichen Tempo' : 'gleiches Gewicht, etwa ein Drittel weniger Sätze'}. Damit hältst du deinen Stand${p.flat ? '' : `, und ${noLift(p) ? 'der Plan' : 'dein Zyklus'} wartet so lange`}.</p>
    <div class="chips" role="group" aria-label="Wie viele Wochen ruhiger?">${[1, 2, 3, 4].map((n) => `<button class="chip" type="button" data-act="calm-set" data-plan="${esc(p.id)}" data-val="${n}">${nOf(n, 'Woche', 'Wochen')}</button>`).join('')}</div></div></details>`);
/* Hinweis zum Deload: Woche davor, Woche selbst und Start des neuen Zyklus. Nur versprechen, was belegt ist. */
function deloadNote(p) {
  if (!p || gapInfo(p) || easyNow(p)) return '';
  const pos = cyclePos(p), n = cycleDef(p, pos.cycle).weeks, dl = (w) => !!(weekRir(p, w, pos.cycle) || {}).deload, box = (t, x, more) => `<section class="panel deload-note"><strong>${t}</strong><p class="small muted">${x}</p>${more ? `<p class="small">${termBtn('deload', 'Was ist ein Deload?')}</p>` : ''}</section>`;
  if (pos.week < 1 || pos.week > n) return '';
  if (noLift(p)) { // Laufen, Schwimmen, Rad: weniger Umfang, gleiches Tempo
    const race = p.eventAt && pos.week === n, soon = p.eventAt && pos.week + 1 === n;
    if (dl(pos.week)) return box(race ? 'Letzte Woche vor deinem Termin' : 'Leichte Woche', race ? 'Du machst nur noch etwa die Hälfte, im gleichen Tempo wie sonst. So bist du am Tag selbst ausgeruht. Dein Termin ersetzt die lange Einheit.' : 'Diese Woche machst du etwa die Hälfte, im gleichen Tempo wie sonst. So erholst du dich, ohne Form zu verlieren.');
    return dl(pos.week + 1) ? box(soon ? 'Nächste Woche ist es so weit' : 'Nächste Woche wird leichter', 'Dann ist es nur noch etwa die Hälfte. Diese Woche trainierst du normal nach Plan.') : '';
  }
  const idle = dl(pos.week) && idleDeload(p);
  if (idle) return `<section class="panel deload-note"><strong>Deload-Woche</strong><p class="small muted">${idle} Du kannst die leichte Woche auslassen.</p><button class="btn sm" type="button" data-act="deload-skip" data-plan="${esc(p.id)}">Deload auslassen</button><p class="small">${termBtn('deload', 'Was ist ein Deload?')}</p></section>`;
  if (dl(pos.week)) return box('Deload-Woche', 'Diese Woche trainierst du leichter: etwa halb so viele Sätze, weniger Gewicht oder weniger Wiederholungen, nie bis ans Limit. Geh trotzdem hin, denn eine ganz freie Woche kann etwas Kraft kosten. Mach aber nicht mehr als geplant, freie Tage gehören dazu.', true);
  if (dl(pos.week + 1)) return box('Nächste Woche ist Deload', 'Dann wird es eine Woche leichter, damit du dich erholst. Diese Woche trainierst du normal nach Plan.', true);
  const sd = new Date(planStart(p)); sd.setDate(sd.getDate() + (pos.abs - 1) * 7); const start = sd.getTime(); // Beginn dieser Zykluswoche
  const before = pos.cycle > 1 ? cycleDef(p, pos.cycle - 1) : null;
  if (before && pos.week === 1 && (weekRir(p, before.weeks, pos.cycle - 1) || {}).deload && !S.workouts.some((w) => w.planId === p.id && w.startedAt >= start)) return box(`Zyklus ${pos.cycle} beginnt`, 'Ab jetzt trainierst du wieder normal und steigerst dich Woche für Woche.');
  return '';
}
const flash = () => { const f = [S.ui.flash, S.ui.epNote].filter(Boolean).join(' '); S.ui.flash = S.ui.epNote = null; if (f) say(f); return f ? `<p class="flash" role="status">${esc(f)}</p>` : ''; };

/* ---------- views ---------- */
function startChoices() {
  return `<div class="choices">
    ${obLater() ? '<button class="choice primary" type="button" data-act="ob-resume">Weitermachen, wo du aufgehört hast<small>Deine Antworten sind noch da</small></button>' : ''}
    <button class="choice${obLater() ? '' : ' primary'}" type="button" data-act="go-create" data-tab="new">Plan erstellen<small>In einer Minute, für Bodybuilding, Kraft, Hyrox, Ausdauer und mehr</small></button>
    <button class="choice" type="button" data-act="go-create" data-tab="import">Vorhandenen Plan einfügen<small>Als Text, zum Beispiel aus deinen Notizen</small></button>
    <div class="choice-row"><button class="choice" type="button" data-act="manual-plan">Selbst zusammenstellen</button><button class="choice" type="button" data-act="example-load">Beispielplan</button></div>
  </div>`;
}
function viewWelcome() {
  return `<section class="hero"><p class="eyebrow">Dein Trainingsbuch</p><h2>Plan holen, eintragen, besser werden.</h2>
    <p>Ein paar Fragen, und du hast einen Plan für dein Ziel. Im Training trägst du Sätze, Gewicht, Zeit oder Strecke ein, und die App schlägt dir vor, was du beim nächsten Mal schaffen kannst.</p></section>
  ${startChoices()}`;
}
/* Wochenleiste: Montag bis Sonntag, alle Pläne. Tage ohne Training bleiben neutral, es gibt kein „verpasst“. */
function weekStrip() {
  const now = new Date(), today = dayKey(now.getTime()), first = dayKey(weekStart(now.getTime()));
  const cells = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((label, i) => {
    const key = shiftKey(first, i), w = S.workouts.find((x) => dayKey(x.startedAt) === key);
    const long = keyToDate(key).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const inner = `<span class="ws-dot">${w ? ICON.check : ''}</span><span class="ws-day" aria-hidden="true">${label}</span>`;
    const cls = `ws-cell${w ? ' done' : ''}${key === today ? ' today' : ''}`;
    return `<li${key === today ? ' aria-current="date"' : ''}>${w
      ? `<button class="${cls}" type="button" data-act="week-open" data-id="${esc(w.id)}" aria-label="${esc(long)}: ${esc(w.dayName)}, im Verlauf ansehen">${inner}</button>`
      : `<span class="${cls}">${inner}<span class="sr">${esc(long)}: kein Training</span></span>`}</li>`;
  }).join('');
  return `<section class="week-strip" aria-label="Diese Woche">
    <ol class="ws-days">${cells}</ol>
  </section>`;
}
// Vorschau für einen Plan-Tag: dieselben Vorschläge wie im laufenden Training (buildActiveEx)
function dayPreview(p, day) {
  const r = curRir(p), deload = !!(r && r.deload), rec = recoveryCheck(p, day);
  return day.exercises.map((ex) => {
    const mode = modeOf(ex), tired = holdEx(rec, ex.name), s = suggestion(Object.assign({}, ex, { rpe: targetRpe(ex, p) }), p, null, tired);
    // Steigerung: mehr Gewicht, an der Maschine mit Hilfe weniger Hilfe
    const diff = s && (mode === 'kraft' || s.carry) && !deload && s.prev && s.weight ? (s.help ? s.prev - s.weight : s.weight - s.prev) : 0;
    const other = s && s.dist && s.dist !== parseDist(ex.reps);
    const val = !s ? '' : mode === 'strecke' && !s.carry ? (s.sec ? (other ? fmtDist(s.dist) + ' in ' : '') + (s.easy ? 'etwa ' : 'max. ') + fmtTime(s.sec) : other ? fmtDist(s.dist) : '') : mode === 'zeit' ? (s.sec ? fmtDur(s.sec) : '') : s.weight ? fmt(s.weight, 2) + (s.help ? ' kg Hilfe' : ' kg') : s.reps ? (s.sets && s.sets.some((x) => x.r !== s.reps) ? s.sets.map((x) => x.r).join('/') : s.reps) + ' Wdh.' : '';
    return { ex, s, val, sec: mode === 'strecke' && s && s.sec ? s.sec : 0, up: Math.max(0, diff), grow: !!(s && s.grow), help: !!(s && s.help), isNew: !s || !!s.fresh, hold: !!(s && s.held), sets: setCount(ex, p, s) };
  });
}
/* Dauer: wie bei den letzten Malen an diesem Tag, sonst grob aus Sätzen und Pausen. Auf 5 Minuten gerundet.
   Abgebrochene Trainings zählen nicht, ein einzelnes viel zu langes (unterbrochen, zu spät abgeschlossen) auch nicht */
function dayMinutes(rows, p, day) {
  // Nur Laufen, Radfahren usw.: die Zeit steht schon im Vorschlag für heute
  if (rows.length && rows.every((r) => r.sec)) return Math.max(5, Math.round(rows.reduce((a, r) => a + r.sets * r.sec + Math.max(0, r.sets - 1) * (r.ex.rest || 0), 0) / 300) * 5);
  const guess = planSec(rows, rows.every((r) => isEndur(r.ex)) ? enduLevel() : null) / 60, n = rows.reduce((a, r) => a + r.sets, 0);
  // So lange dauert der Tag sonst. In Deload und ruhigen Wochen umgerechnet auf die Sätze von heute, 5 Minuten bleiben immer
  const took = (w) => { const k = (w.exercises || []).reduce((a, e) => a + e.sets.filter((s) => !s.drop).length, 0), m = minutesOf(w); return m < 15 || m > 180 || k < n * 0.8 || k > n * 2.5 ? 0 : k <= n * 1.3 ? m : 5 + ((m - 5) * n) / k; };
  const real = !p ? [] : S.workouts.filter((w) => w.planId === p.id && w.dayId === day.id && !w.deload).map(took).filter(Boolean).slice(0, 3).sort((a, b) => a - b), usual = real[real.length > 2 ? 1 : 0];
  return Math.max(5, Math.round((usual && (real.length > 1 || usual <= guess * 1.6) ? usual : guess) / 5) * 5);
}
function planHead(p) {
  const pos = cyclePos(p), wk = pos.week, n = cycleDef(p, pos.cycle).weeks, r = weekRir(p, wk, pos.cycle);
  const label = pos.easy ? 'Ruhige Wochen' : p.flat ? FLOWS[p.flat][0] : wk < 1 ? `Start am ${dateShort(planStart(p))}` : wk > n ? (noLift(p) ? 'Plan beendet' : 'Zyklus beendet') : `${p.repeat && pos.cycle > 1 ? `${cycWord(p)} ${pos.cycle} · ` : ''}Woche ${wk} von ${n}${r && r.deload ? (noLift(p) ? ' · leichter' : ' · Deload') : ''}`;
  return `<button class="plan-line" type="button" data-act="go" data-to="plan" aria-label="${esc(p.name)}, ${label}. Plan ansehen"><span class="pl-name"><strong>${brk(p.name)}</strong>${svgI('chev', 16)}</span><span class="small muted num">${label}</span></button>`;
}
// Umschalter für die Tage des Plans: angesehen wird sofort, gestartet erst mit dem Knopf unten.
// Haken = diese Woche schon trainiert, blauer Punkt = als Nächstes dran.
function dayChips(p, nd, sel) {
  if (p.days.length < 2) return '';
  const monday = weekStart(Date.now());
  return `<div class="day-chips" role="group" aria-label="Trainingstag">${p.days.map((d) => {
    const next = nd && d.id === nd.id, done = !next && S.workouts.some((w) => w.planId === p.id && w.dayId === d.id && !w.again && weekStart(w.startedAt) === monday);
    return `<button type="button" aria-pressed="${d.id === sel.id}" data-act="day-sel" data-id="${esc(d.id)}">${next ? '<i class="dot"></i>' : done ? svgI('check', 15) : ''}<span>${esc(d.name)}</span>${d.week && !d.name.toUpperCase().endsWith(' ' + d.week) ? `<small>${esc(d.week)}</small>` : ''}${next || done ? `<span class="sr">${next ? ', ist dran' : ', diese Woche erledigt'}</span>` : ''}</button>`;
  }).join('')}</div>`;
}
function dayRow(r, p, day, g) {
  const ex = r.ex, ctx = { kind: 'plan', planId: p.id, dayId: day.id, exId: ex.id }, n = noteOf(ex.name);
  return `<li class="${g ? 'ss-in' : ''}"><button class="day-row" type="button" data-act="ex-open" data-name="${esc(ex.name)}" data-hint="${esc(ex.notes || '')}" data-ctx="${esc(JSON.stringify(ctx))}">
    ${picThumb(ex.name)}<span class="day-in"><span class="ex-main"><span class="ex-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}</span>${wordLine(ex.name, r.isNew)}<span class="ex-dose">${exDose(ex, p, r.s)}</span>${n ? `<small class="ex-mynote">${svgI('pen', 11)} ${esc(n)}</small>` : ''}</span>
    <span class="day-val num">${r.hold ? '<span class="up hold">halten</span>' : r.grow ? `<span class="up">${svgI('up', 12)}<span class="sr">Steigerung</span></span>` : r.up ? `<span class="up">${r.help ? '' : svgI('up', 12)}<span class="sr">Steigerung </span>${r.help ? '−' : '+'}${fmt(r.up, 2)}</span>` : ''}${r.val ? `<b>${r.val}</b>` : r.isNew ? '<small class="muted">neu</small>' : ''}</span></span></button>${swapBox(ex.id)}</li>`;
}
function dayCard(p, day) {
  const r = curRir(p), deload = !!(r && r.deload), rows = dayPreview(p, day), ss = ssInfo(day.exercises);
  const lastW = S.workouts.find((w) => w.planId === p.id && w.dayId === day.id), sets = rows.reduce((a, x) => a + x.sets, 0), ups = rows.filter((x) => x.up || x.grow).length, own = day.week && weekLabels(p).length > 1 ? p.days.filter((d) => d.week === day.week) : [];
  const runden = ss[0] && ss[0].zirkel && ss[0].end === rows.length - 1 && rows.every((x) => x.sets === rows[0].sets) ? rows[0].sets : 0;
  const pill = easyNow(p) ? '<span class="pill-up calm">Ruhige Woche</span>' : deload ? `<span class="pill-up calm">${noLift(p) ? 'Leichte Woche' : 'Deload-Woche'}</span>` : ups ? `<span class="pill-up">${svgI('up', 12)}${nOf(ups, 'Steigerung', 'Steigerungen')}</span>` : '';
  return `<article class="panel day-card">
    <div class="day-top"><div><h2 class="${day.name.length > 18 ? 'long xl' : day.name.length > 9 ? 'long' : ''}">${brk(day.name)}</h2>
      ${own.length ? `<p class="small muted num">${esc(day.week)}-Woche, Tag ${own.indexOf(day) + 1} von ${own.length}</p>` : ''}
      ${rows.length ? `<p class="small muted num">${runden ? nOf(runden, 'Runde', 'Runden') : nOf(sets, 'Satz', 'Sätze')} · etwa ${dayMinutes(rows, p, day)} min</p>` : ''}
      <p class="small muted num">${lastW ? `Zuletzt ${esc(dayFull(lastW.startedAt))}` : 'Noch nicht trainiert'}</p>${pill}</div>${muscleFigure(day)}</div>
    ${rows.length ? `<ul class="day-rows">${rows.map((x, i) => dayRow(x, p, day, ss[i])).join('')}</ul>` : '<p class="small muted">Dieser Tag hat noch keine Übungen.</p>'}
    ${rows.length && !deload && S.workouts.length < 10 ? `<p class="small">${termBtn(isRir(p) ? 'rir' : 'rpe', `Was heißt ${isRir(p) ? 'RIR' : 'RPE'}?`)}</p>` : ''}
  </article>`;
}
function viewTraining() {
  if (S.active) return viewSession();
  const p = curPlan();
  if (!p) return S.plans.length ? viewPlan() : viewWelcome();
  const nd = nextDay(p), over = planOver(p) && !gapInfo(p);
  const sel = p.days.find((d) => d.id === S.ui.trainDay) || nd;
  return `${flash()}${pushHint()}${planSwitch(false)}${planHead(p)}
  ${over ? `<div class="panel"><h3>${overTitle(p)}</h3><p class="small muted">${nOf(p.weeks, 'Woche ist', 'Wochen sind')} geschafft. Passt der Plan noch, mach einfach weiter${noLift(p) ? '' : ', die Gewichte steigen mit'}. Oder erstell dir einen neuen. Dein Verlauf bleibt erhalten.</p><div class="btn-row"><button class="btn primary" type="button" data-act="plan-repeat" data-plan="${esc(p.id)}">${noLift(p) ? 'Weitermachen' : 'Zyklus 2 starten'}</button><button class="btn" type="button" data-act="go-create" data-tab="new">Neuen Plan erstellen</button></div></div>` : ''}
  ${skipNote(p, nd)}${movedNote(p)}${fewNote(p)}
  ${gapPanel(p)}${easyNote(p)}${deloadNote(p)}${cycleOfferPanel(p)}
  ${sel ? `${dayChips(p, nd, sel)}${recoveryHint(p, sel)}${dayCard(p, sel)}
  <div class="start-bar">${sel.exercises.length ? `<button class="btn primary big" type="button" data-act="start-day" data-plan="${esc(p.id)}" data-day="${esc(sel.id)}">${svgI('play', 18)} ${sel.id === nd.id ? 'Training' : sel.name.length > 18 ? 'Diesen Tag' : esc(sel.name)} starten</button>` : `<button class="btn primary big" type="button" data-act="day-fix" data-plan="${esc(p.id)}" data-day="${esc(sel.id)}">Übungen eintragen</button>`}</div>
  ${sel.id === nd.id && sel.exercises.length ? `<button class="btn ghost skip-btn" type="button" data-act="skip-day" data-plan="${esc(p.id)}" data-day="${esc(nd.id)}">${esc(nd.name)} heute überspringen</button>` : ''}` : ''}${freeBtn}`;
}
function rpeSelect(id, val, attrs, rir, name) {
  const opts = rir ? [['', '–'], ['10', '0'], ['9', '1'], ['8', '2'], ['7', '3'], ['6', '4'], ['5', '5']] : RPE_OPTS.map((o) => [o, o ? fmt(+o) : '–']);
  const cur = val === '' || val == null || !isFinite(+val) ? '' : String(Math.round(+val)); // alte ,5-Werte auf ganze runden
  return `<select id="${id}" ${attrs} aria-label="${rir ? 'Wiederholungen im Tank' : 'RPE'} ${esc(name)}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
}
const rowCls = (e, cols) => (cols.length < 2 ? ' one' : cols.length > 2 ? ' three' : '') + (isStretch(e.name) ? ' plain' : '');
/* type = Art des Plans. Im Dehnplan gibt es kein Feld für Kilo, für einen Hyrox zählt an den Stationen auch die Zeit */
function setCols(e, type) {
  const mode = e.mode || 'kraft', km = targetKm(e.target.reps);
  if (mode === 'zeit') return noKg(e.name) || type === 'mobility' ? [['t', 'Zeit', 'Dauer']] : [['t', 'Zeit', 'Dauer'], ['w', 'kg', 'Gewicht']];
  if (mode === 'strecke') return isCarry(e.name) ? [['w', 'kg', 'Gewicht'], ['d', km ? 'km' : 'm', 'Strecke']].concat(type === 'hyrox' ? [['t', 'Zeit', 'Zeit, freiwillig']] : []) : [['d', km ? 'km' : 'm', 'Strecke'], ['t', 'Zeit', 'Zeit']];
  return [ASSISTED.test(e.name) ? ['w', 'Hilfe', 'Hilfe in kg'] : bodyShare(e.name) ? ['w', '+ kg', 'Zusatzgewicht'] : ['w', 'kg', 'Gewicht'], ['r', 'Wdh.', 'Wiederholungen']];
}
/* Nummer eines Satzes. Ein Dropsatz gehört zum Satz davor und zählt nicht mit */
const setNo = (sets, i) => (sets[i].drop ? 'D' : sets.slice(0, i + 1).filter((s) => !s.drop).length);
const setName = (sets, i) => (sets[i].drop ? 'Dropsatz' : `Satz ${setNo(sets, i)}`);
/* Dropsatz nach dem letzten Satz: 'soll' in harten Wochen (höchstens 1 im Tank) bei Isolationsübungen oder wenn er im Hinweis steht, sonst 'kann'. '' = geht nicht */
function dropOk(e, p) {
  if ((e.mode || 'kraft') !== 'kraft' || !e.sets.length || e.sets.some((s) => s.drop) || !e.sets.every((s) => s.done) || !(num(e.sets[e.sets.length - 1].w) > 0)) return '';
  const c = catEntry(e.name), r = curRir(p);
  return /drop/i.test(e.notes || '') || (c && c.i && r && !r.deload && r.lo <= 1) ? 'soll' : 'kann';
}
const dropText = (e) => (/drop/i.test(e.notes || '') ? 'Im Plan steht ein Dropsatz' : 'Harte Woche');
/* Aktuelle Übung: die, an der gerade gearbeitet wird, sonst die erste mit offenen Sätzen */
function curExIdx(a) {
  const open = (x) => x.sets.some((s) => !s.done), li = a.exercises.findIndex((x) => x.id === S.ui.lastEx), info = ssInfo(a.exercises);
  const i = li >= 0 && open(a.exercises[li]) ? li : -1, first = a.exercises.findIndex(open), g = info[li >= 0 && info[li] && info[li].zirkel ? li : i >= 0 ? i : first];
  // Im Zirkel ist nach jedem Satz die nächste Übung dran, nach der letzten geht es von vorn los
  if (g && g.zirkel) {
    const grp = a.exercises.slice(g.start, g.end + 1), n = (x) => x.sets.filter((s) => s.done).length, min = Math.min(...grp.filter(open).map(n));
    const k = li >= g.start && li <= g.end ? grp.findIndex((x, j) => j > li - g.start && open(x)) : -1, at = k >= 0 ? k : grp.findIndex((x) => open(x) && n(x) === min);
    if (at >= 0) return g.start + at;
  }
  // Ist im Supersatz eine Übung fertig und die andere noch offen, kommt erst die, dann eine weiter oben übersprungene
  const lg = li >= 0 && i < 0 ? info[li] : null, k = lg && !lg.zirkel ? a.exercises.slice(lg.start, lg.end + 1).findIndex(open) : -1;
  return i >= 0 ? i : k >= 0 ? lg.start + k : first;
}
// Pause nach einem Satz: im Zirkel erst nach der ganzen Runde, dann die längste der Gruppe
const restOf = (list, i, g) => (g && g.zirkel ? Math.max(...list.slice(g.start, g.end + 1).map((x) => (x.target || x).rest || 0)) : (list[i].target || list[i]).rest || 0);
/* Eine Zeile vor dem ersten Satz. Läufe mit Einlaufen und reines Dehnen brauchen sie nicht */
function warmLine(a) {
  const e = a.exercises[0]; if (!e || isWarm(e.name) || a.exercises.every((x) => isStretch(x.name) || (x.mode === 'strecke' && !isCarry(x.name)))) return '';
  return `<p class="small muted">Erst 5 Minuten locker aufwärmen${a.exercises.some((x) => needsWeight(x.name, x.mode)) ? `, dann ein bis zwei leichte Sätze. ${termBtn('aufwaermen', 'So geht es')}` : '.'}</p>`;
}
/* Training ohne Plan: Wettkampf, Kurs oder einfach etwas anderes. Zählt im Verlauf und bei der Erholung, die Reihenfolge im Plan bleibt */
const FREE_NAME = 'Freies Training';
function startFree() {
  const p = curPlan(), f = fatigueNow().f;
  S.active = { id: uid(), planId: null, planName: '', dayId: null, dayName: FREE_NAME, free: true, startedAt: Date.now(), cycle: 1, week: null, deload: false, scale: p && !isRir(p) ? 'rpe' : 'rir', tired: Object.keys(f).filter((m) => fatigueState(f[m]) === 'tired'), exercises: [] };
  S.ui.confirm = S.ui.newAsk = S.ui.outEx = null; S.ui.newEx = ''; save(); requestWake(); go('training'); pageTo(0);
}
const freeBtn = '<button class="btn ghost" type="button" data-act="start-free">Etwas anderes trainieren, ohne Plan</button>';
function viewSession() {
  const a = S.active, p = planById(a.planId);
  const rir = p ? isRir(p) : a.scale === 'rir'; // auch wenn der Plan während des Trainings gelöscht wurde
  const total = a.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const c = S.ui.confirm, sph = phaseOf(p, a.week), ssGroups = ssInfo(a.exercises);
  // Bei Supersätzen ist die ganze Gruppe die aktuelle Übung
  const open = (x) => x.sets.some((s) => !s.done), full = (x) => x.sets.length > 0 && !open(x);
  const ci = curExIdx(a), cg = ci >= 0 ? ssGroups[ci] : null;
  const isCur = (ei) => ci >= 0 && (ei === ci || (cg && !cg.zirkel && ei >= cg.start && ei <= cg.end && open(a.exercises[ei])));
  const reach = a.exercises.filter((e) => e.sug && e.sug.reason === REACH).length; // steht der Satz mehrmals da, kommt er einmal nach oben
  const openDone = S.ui.openDone || {}, out = S.ui.outEx && S.ui.outEx.id === a.id ? S.ui.outEx : null, outAt = out ? Math.min(out.at, a.exercises.length) : -1;
  const stale = isStale(a);
  return `${flash()}
  ${stale ? `<section class="panel stale-note"><strong>Dieses Training ist noch offen</strong><p class="small muted">Es ist von ${canGoOn(a) ? `heute, ${new Date(a.startedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr` : esc(new Date(a.startedAt).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))}. ${canGoOn(a) ? 'Mach einfach weiter. Die Zeit dazwischen zählt nicht mit.' : done ? 'Schließ es ab, dann zählt es für diesen Tag.' : 'Du hast noch keinen Satz abgehakt.'}</p><div class="btn-row">${canGoOn(a) ? '<button class="btn primary" type="button" data-act="train-on">Weitermachen</button>' : ''}<button class="btn" type="button" data-act="${done || openSets(a).length ? 'finish-ask' : 'discard-ask'}">${done || openSets(a).length ? 'Training abschließen' : 'Training verwerfen'}</button></div></section>` : ''}
  <section class="session-head">
    <div><p class="eyebrow">${stale ? 'Offenes Training' : 'Training läuft'}${p && activePlans().length > 1 ? ' · ' + esc(p.name) : ''}</p><h2 class="big-h">${brk(a.dayName)}</h2></div>
    <div style="text-align:right">${stale ? '' : `<span class="clock" id="elapsed">${fmtTime(trainSec(a))}</span>`}<p class="small muted num">${done}/${nOf(total, 'Satz', 'Sätze')}</p></div>
  </section>
  <div class="progress-line" aria-hidden="true"><span style="width:${total ? (done / total) * 100 : 0}%"></span></div>
  ${sph ? `<p class="phase-note"><strong>${esc(sph.name)}:</strong> ${esc(sph.text)}</p>` : a.easy ? `<p class="phase-note"><strong>Ruhige Woche:</strong> ${p && noLift(p) ? 'kürzer, im gleichen Tempo' : 'gleiches Gewicht, weniger Sätze'}.</p>` : a.deload ? `<p class="phase-note">${p && noLift(p) ? `<strong>Leichte Woche:</strong> ${lightTxt(info).split(': ')[1]}` : '<strong>Deload:</strong> halbe Sätze, etwas leichter.'}</p>` : ''}
  ${a.free ? `<label class="field">Name des Trainings<input class="inp" id="free-name" maxlength="60" autocomplete="off" value="${esc(a.dayName === FREE_NAME ? '' : a.dayName)}" placeholder="z. B. 10-km-Lauf" data-bind="freename"></label>` : ''}
  ${reach > 1 ? `<p class="phase-note"><strong>Dehnen:</strong> ${REACH}</p>` : ''}${sessionIntro(p)}${done || stale ? '' : warmLine(a)}
  ${a.exercises.map((e, ei) => {
    const mode = e.mode || 'kraft', cols = setCols(e, p && p.type), dvs = e.sets.map((_, i) => setDefaults(e, i));
    const g = ssGroups[ei], grp = g ? a.exercises.slice(g.start, g.end + 1) : null;
    const d = e.sets.filter((s) => s.done).length;
    const sg = e.sug && sugText(e.sug, mode);
    const useRir = rir && mode === 'kraft';
    const complete = d === e.sets.length && d, cur = isCur(ei), nextI = cur ? e.sets.findIndex((s) => !s.done) : -1;
    const nx = a.exercises[ei + 1]; // zwischen fertigen Übungen gibt es nichts mehr zu verbinden
    const link = nx && !(g && g.zirkel && e.ss) && !(isStretch(e.name) && isStretch(nx.name)) && (e.ss ? !(full(e) && full(nx)) : !full(e) && !full(nx)) ? `<div class="ss-link${e.ss ? ' on' : ''}"><button class="ss-btn" type="button" aria-pressed="${!!e.ss}" data-act="ss-toggle" data-ex="${e.id}">${e.ss ? 'Supersatz lösen' : '+ Supersatz mit nächster'}</button></div>` : '';
    if (complete && !openDone[e.id]) {
      return `
    <article class="ex-card complete folded${g ? ' ss-in' : ''}"><button class="ex-fold" type="button" data-act="ex-unfold" data-ex="${e.id}" aria-expanded="false">
      <span class="fold-check">${ICON.check}</span><span class="fold-main"><span class="fold-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(e.name)}</span><span class="small muted num">${esc(setsText(e.sets.map((s) => savedSet(s, mode, e.target.reps, e.name)).slice(0, 6), mode))}${e.sets.length > 6 ? ' · …' : ''}</span></span>${svgI('chev', 16)}</button>${S.ui.lastDone === e.id && dropOk(e, p) === 'soll' ? `<div class="fold-drop"><p class="small muted">${dropText(e)}: jetzt direkt mit etwa 25 % weniger Gewicht weiter, bis fast nichts mehr geht?</p><button class="btn sm drop-btn" type="button" data-act="add-drop" data-ex="${e.id}">+ Dropsatz</button></div>` : ''}</article>
    ${link}`;
    }
    return `
    <article class="ex-card ${complete ? 'complete' : ''}${cur ? ' current' : ''}${g ? ' ss-in' : ''}">
      ${complete ? `<button class="btn ghost sm fold-btn" type="button" data-act="ex-fold" data-ex="${e.id}">Einklappen</button>` : ''}
      <header class="ex-head">${picBtn(e, ei === ci)}<div><h3>${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(e.name)}</h3>${wordLine(e.name, !(e.sug && e.sug.lastText))}<p class="target">${[`${e.target.sets} × ${esc(rangeTxt(e.target.reps))}${sideText(e)}`, isStretch(e.name) && e.target.label !== 'Deload' ? '' : esc(e.target.label || intensity(e.target.rpe, p, mode))].filter(Boolean).join(' · ')}${(!g || g.last) && restOf(a.exercises, ei, g) ? ' · Pause\u00a0' + fmtTime(restOf(a.exercises, ei, g)) : ''}</p></div>
        <div class="ex-head-r"><span class="count">${d}/${e.sets.length}</span>${moreBtn(e.name, e.notes, { kind: 'session', exId: e.id })}</div></header>${swapBox(e.id)}
      ${e.sug && (e.sug.lastText || e.sug.reason) ? `<p class="sug">${e.sug.lastText ? `<span>Zuletzt ${dateShort(e.sug.date)}: ${esc(e.sug.lastText)}</span>` : ''}${sg ? `<strong>Heute: ${esc(sg)}</strong>` : ''}${e.sug.reason && !(reach > 1 && e.sug.reason === REACH) ? `<em>${esc(e.sug.reason)}</em>` : ''}</p>` : ''}${(e.sug && (e.sug.alt || e.sug.swap)) && !d ? `<button class="btn sm sug-swap" type="button" data-act="ex-alt" data-ex="${e.id}">${e.sug.alt ? `Tauschen gegen „${esc(e.sug.alt)}“` : 'Übung tauschen'}</button>` : ''}
      ${g && g.first && g.zirkel ? `<div class="ss-line"><p><strong>Zirkel:</strong> Mach von jeder Übung einen Satz und geh direkt zur nächsten. Das ist eine Runde. Danach ${restOf(a.exercises, ei, g) ? fmtDur(restOf(a.exercises, ei, g)) + ' Pause' : 'kurz Pause'}, dann von vorn.</p><button class="btn sm" type="button" data-act="ss-off" data-ex="${e.id}">Lieber Satz für Satz</button></div>` : ''}
      ${g && g.first && !g.zirkel ? `<p class="ss-line"><strong>Supersatz ${g.tag[0]}:</strong> je einen Satz ${grp.map((x) => esc(x.name)).join(' → ')}, ohne Pause dazwischen. Pause erst nach ${esc(grp[grp.length - 1].name)}.</p>` : ''}
      ${e.notes && !oldWalkNote(e) ? noteLine('h' + e.id, e.notes, !!(e.sug && e.sug.lastText)) : ''}${noteOf(e.name) ? noteLine('n' + e.id, noteOf(e.name), true, true) : ''}${bandAsk(e, cur, mode)}
      <div class="sets">
        <div class="set-row head${rowCls(e, cols)}"><span>Satz</span>${cols.map((x) => `<span>${x[1]}</span>`).join('')}${isStretch(e.name) ? '' : `<span><button class="term-h" type="button" data-act="term" data-id="${useRir ? 'rir' : 'rpe'}" aria-label="${useRir ? 'RIR' : 'RPE'} einfach erklärt">${useRir ? 'RIR' : 'RPE'}${svgI('info', 13)}</button></span>`}<span></span></div>
        ${e.sets.map((s, i) => `
        <div class="set-row ${s.done ? 'done' : ''}${s.drop ? ' drop' : ''}${i === nextI ? ' next' : ''}${rowCls(e, cols)}">
          <button class="set-no" type="button" aria-label="${setName(e.sets, i)} löschen" data-act="set-ask" data-ex="${e.id}" data-i="${i}">${setNo(e.sets, i)}</button>
          ${cols.map(([f, , aria]) => `<input id="${f}-${e.id}-${i}" inputmode="decimal" autocomplete="off" aria-label="${aria} ${setName(e.sets, i)}" placeholder="${esc(s.drop && f === 'r' ? '' : dvs[i][f] || (f === 't' && cols.length < 3 ? 'm:ss' : ''))}" value="${esc(s[f])}" data-bind="set" data-ex="${e.id}" data-i="${i}" data-f="${f}">`).join('')}
          ${isStretch(e.name) ? '' : rpeSelect(`p-${e.id}-${i}`, s.rpe, `data-bind="set" data-ex="${e.id}" data-i="${i}" data-f="rpe"`, useRir, setName(e.sets, i))}
          <button class="tick" type="button" aria-pressed="${!!s.done}" aria-label="${setName(e.sets, i)} ${s.done ? 'nicht mehr abhaken' : 'abhaken'}" data-act="set-done" data-ex="${e.id}" data-i="${i}">${ICON.check}</button>
        </div>`).join('')}
      </div>
      ${setAskHtml(e.id)}
      ${firstWeight(e, cur, mode)}${oddWeights(e, cur, mode)}${tooLight(e, nextI)}
      ${cur && !d && mode !== 'kraft' && !(mode === 'strecke' && isCarry(e.name)) ? `<p class="small muted">${mode === 'zeit' ? ((parseRangeSec(e.target.reps) || {}).hi >= 300 ? 'Tipp Minuten ein. Mit Sekunden geht es auch: 20,30 heißt 20:30.' : 'Tipp Sekunden ein. Für Minuten geht auch das Komma: 1,30 heißt 1:30.') : `Für die Zeit geht auch das Komma: ${((sec) => (sec <= 240 ? '1,45 heißt 1:45' : sec <= 900 ? '5,30 heißt 5:30' : '31,45 heißt 31:45'))(((e.sug && e.sug.dist) || parseDist(e.target.reps) || 5000) * secPerM(e.name))}.`}</p>` : ''}
      ${nextI >= 0 && holdSecs(e, nextI) && !(restT && restT.hold) ? `<button class="btn hold-btn" type="button" data-act="hold-start" data-ex="${e.id}" data-i="${nextI}">${svgI('play', 16)} Uhr starten: ${bothSides(e) ? `2 × ${fmtDur(holdSecs(e, nextI))}, jede Seite` : fmtDur(holdSecs(e, nextI))}</button>` : ''}
      ${c && c.kind === 'set-del' && c.id === e.id && e.sets[c.i] ? `<div class="confirm set-del"><strong>${setName(e.sets, c.i)} löschen?</strong><p class="small">${e.sets[c.i].done ? 'Er ist schon abgehakt, seine Werte gehen verloren.' : 'Dann hat die Übung heute einen Satz weniger.'}${!e.sets[c.i].drop && (e.sets[c.i + 1] || {}).drop && !c.last ? ' Sein Dropsatz geht mit.' : ''}${c.last && e.sets.length > 1 ? ' Für einen anderen Satz tipp auf seine Nummer.' : ''}</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="set-del" data-ex="${e.id}" data-i="${c.i}">Satz löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
      <div class="ex-actions"><button class="btn sm" type="button" data-act="add-set" data-ex="${e.id}">+ Satz</button>${e.sets.length > 1 ? `<button class="btn sm" type="button" data-act="remove-set" data-ex="${e.id}">− Satz</button>` : ''}${dropOk(e, p) ? `<button class="btn sm drop-btn" type="button" data-act="add-drop" data-ex="${e.id}">+ Dropsatz</button>` : ''}</div>
      ${{ soll: `<p class="small muted">${dropText(e)}: Direkt nach dem letzten Satz etwa 25 % leichter machen und weiter, bis fast nichts mehr geht.</p>`, kann: '<p class="small muted">Ein Dropsatz ist diese Woche nicht nötig. Steht er in deinem Plan, trag ihn hier ein.</p>' }[dropOk(e, p)] || ''}
    </article>
    ${link}`;
  }).concat(out && outAt >= a.exercises.length ? '' : []).map((h, i) => (i === outAt ? outNote(out) : '') + h).join('')}
  <div class="panel tight">
    <label class="field" for="new-ex">${a.exercises.length ? 'Übung hinzufügen' : 'Was machst du heute?'}</label>
    <div class="add-ex"><input class="inp" id="new-ex" autocomplete="off" data-ac="ex" placeholder="${a.free && !a.exercises.length ? 'z. B. Fußball 90 min' : 'z. B. Bankdrücken'}" value="${esc(S.ui.newEx)}" data-bind="ui" data-f="newEx"><button class="btn" type="button" data-act="add-ex-session">Hinzufügen</button></div>
    ${newAskBox('session')}
  </div>
  ${c && c.kind === 'finish' ? (() => {
    const add = done && p && p.days.some((d) => d.id === a.dayId) ? addedExercises(a) : [];
    return `${add.length ? '<div class="pop-backdrop" data-act="confirm-cancel"></div>' : ''}<div class="confirm ok${add.length ? ' pop' : ''}" role="dialog" aria-modal="${!!add.length}" aria-label="Training abschließen"><strong>${done ? 'Training abschließen?' : 'Noch kein Satz abgehakt'}</strong><p class="small">${done ? `${done === 1 ? '1 Satz wird' : `${done} Sätze werden`} gespeichert.${total > done ? ` ${total - done === 1 ? '1 Satz ist' : `${total - done} Sätze sind`} noch offen und ${total - done === 1 ? 'zählt' : 'zählen'} nicht.` : ''}` : 'Es gibt noch nichts zu speichern.'}</p>
    ${add.length ? `<div class="add-plan"><p><strong>Neue ${add.length === 1 ? 'Übung' : 'Übungen'} fest in deinen Plan übernehmen?</strong></p><ul>${add.map((e) => `<li>${esc(e.name)} <span class="muted">· ${(n => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`)(e.sets.filter((s) => s.done && !s.drop).length)}</span></li>`).join('')}</ul><p class="small muted">Dann ${add.length === 1 ? 'ist sie' : 'sind sie'} beim nächsten „${esc(a.dayName)}“ automatisch dabei.</p></div>
      <div class="btn-row"><button class="btn primary" type="button" data-act="finish-confirm" data-plan="1">Ja, in den Plan</button><button class="btn" type="button" data-act="finish-confirm">Nur heute</button></div>
      <button class="btn ghost" type="button" data-act="confirm-cancel" style="align-self:center">Weiter trainieren</button>`
    : `<div class="btn-row">${done ? '<button class="btn primary" type="button" data-act="finish-confirm">Speichern</button>' : ''}<button class="btn${done ? '' : ' primary'}" type="button" data-act="confirm-cancel">Weiter trainieren</button>${done ? '' : '<button class="btn danger" type="button" data-act="discard-confirm">Training verwerfen</button>'}</div>`}</div>`;
  })()
    : c && c.kind === 'finish-open' ? (() => {
      const os = openSets(a), n = os.length, ex = [...new Set(os.map((x) => x.e.name))];
      return `<div class="pop-backdrop" data-act="confirm-cancel"></div><div class="confirm ok pop" role="dialog" aria-modal="true" aria-label="Sätze ohne Haken"><strong>${n === 1 ? 'Ein Satz ist' : `${n} Sätze sind`} eingetragen, aber nicht abgehakt</strong>
        <p class="small">${esc(ex.slice(0, 3).join(', '))}${ex.length > 3 ? ` und ${ex.length - 3} weitere` : ''}. ${n === 1 ? 'Soll er' : 'Sollen sie'} mitzählen?${total - done - n > 0 ? ` ${total - done - n === 1 ? 'Ein weiterer Satz ist' : `${total - done - n} weitere Sätze sind`} noch leer und ${total - done - n === 1 ? 'zählt' : 'zählen'} nicht.` : ''}</p>
        <div class="btn-row"><button class="btn primary" type="button" data-act="finish-open" data-take="1">Ja, mitspeichern</button><button class="btn" type="button" data-act="finish-open">${done ? 'Nur Abgehaktes speichern' : 'Weglassen'}</button></div>
        <button class="btn ghost" type="button" data-act="confirm-cancel" style="align-self:center">Weiter trainieren</button></div>`;
    })()
    : c && c.kind === 'discard' ? `<div class="confirm"><strong>Training verwerfen?</strong><p class="small">Alle Einträge aus diesem Training gehen verloren.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="discard-confirm">Verwerfen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>`
    : `<button class="btn primary big" type="button" data-act="finish-ask">Training abschließen</button>
       <button class="btn ghost" type="button" data-act="discard-ask" style="align-self:center">Training verwerfen</button>`}`;
}

/* Plan bearbeiten: immer nur ein Tag und darin eine Übung aufgeklappt */
/* Nachbar beim Verschieben eines Tages. Bei A/B-Wochen bleibt er in seiner Woche */
const dayNext = (p, d, dir) => { const l = p.days.filter((x) => (x.week || '') === (d.week || '')); return l[l.indexOf(d) + dir] || null; };
function planDayEdit(p, d) {
  const open = S.ui.editDay === d.id;
  const head = `<button class="day-toggle" type="button" aria-expanded="${open}" data-act="ed-day" data-day="${d.id}">
      <span><strong>${esc(d.name)}</strong><small class="muted">${esc(d.focus || d.exercises.slice(0, 3).map((e) => e.name).join(', ') || 'Noch keine Übungen')}</small></span>
      <span class="small muted num">${d.exercises.length} Üb.</span>${svgI('chev', 16)}</button>`;
  if (!open) return `<article class="day ed-day">${head}</article>`;
  const info = ssInfo(d.exercises), pick = S.ui.exPick && S.ui.exPick.day === d.id ? S.ui.exPick.ids : null;
  if (pick) return `<article class="day ed-day open">
    ${head}
    <p class="ed-label">Tipp an, was weg soll</p>
    <ol class="ed-list">${d.exercises.map((ex) => { const on = pick.includes(ex.id); return `<li><button class="ed-row ed-pick" type="button" role="checkbox" aria-checked="${on}" data-act="ex-pick" data-ex="${ex.id}"><span class="pick-box">${on ? ICON.check : ''}</span><span class="ed-main"><strong>${esc(ex.name)}</strong><small class="muted">${ex.sets} × ${esc(ex.reps)}</small></span></button></li>`; }).join('')}</ol>
    <div class="day-foot"><button class="btn danger${pick.length ? ' solid' : ''}" type="button" data-act="ex-pick-del" ${pick.length ? '' : 'disabled'}>${pick.length ? `${nOf(pick.length, 'Übung', 'Übungen')} entfernen` : 'Noch nichts gewählt'}</button><button class="btn" type="button" data-act="ex-pick-end">Abbrechen</button></div>
  </article>`;
  return `<article class="day ed-day open">
    ${head}
    <div class="edit-ex ed-meta">
      <div class="day-fields"><label class="field">Name des Tages<input id="dn-${d.id}" value="${esc(d.name)}" data-bind="day" data-day="${d.id}" data-f="name"></label>
      <label class="field">Woche<input id="dw-${d.id}" value="${esc(d.week || '')}" placeholder="A, B" maxlength="3" data-bind="day" data-day="${d.id}" data-f="week"></label></div>
      <label class="field">Fokus<input id="df-${d.id}" value="${esc(d.focus)}" placeholder="z. B. Brust, Schultern" data-bind="day" data-day="${d.id}" data-f="focus"></label>
    </div>
    <p class="ed-label">Übungen · zum Bearbeiten antippen</p>
    <ol class="ed-list">${d.exercises.map((ex, i) => (S.ui.editEx === ex.id ? exEditor(p, d, ex, i, info[i]) : exEditRow(p, d, ex, i, info[i]))).join('')}</ol>
    <div class="day-foot">
      <button class="btn sm" type="button" data-act="ex-add" data-day="${d.id}">+ Übung</button>
      <button class="btn sm" type="button" data-act="day-copy" data-day="${d.id}">Tag kopieren</button>
      ${d.exercises.length > 1 ? `<button class="btn sm" type="button" data-act="ex-picks" data-day="${d.id}">Mehrere entfernen</button>` : ''}
      ${p.days.length > 1 ? `<button class="icon-btn" type="button" aria-label="Tag nach oben" data-act="day-move" data-dir="-1" data-day="${d.id}" ${dayNext(p, d, -1) ? '' : 'disabled'}>${ICON.up}</button><button class="icon-btn" type="button" aria-label="Tag nach unten" data-act="day-move" data-dir="1" data-day="${d.id}" ${dayNext(p, d, 1) ? '' : 'disabled'}>${ICON.down}</button>` : ''}
      ${p.days.length > 1 ? `<button class="btn sm danger" type="button" data-act="day-del-ask" data-day="${d.id}">Tag entfernen</button>` : ''}
    </div>
    ${S.ui.confirm && S.ui.confirm.kind === 'day-del' && S.ui.confirm.id === d.id ? `<div class="confirm"><strong>„${esc(d.name)}“ löschen?</strong><p class="small">Der Tag mit ${d.exercises.length === 1 ? 'einer Übung' : `${d.exercises.length} Übungen`} verschwindet aus dem Plan. Deine bisherigen Trainings bleiben erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="day-del" data-day="${d.id}">Tag löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
  </article>`;
}
function exEditRow(p, d, ex, i, g) {
  return `<li><button class="ed-row" type="button" data-act="ed-ex" data-ex="${ex.id}">
    <span class="ed-no num">${i + 1}</span>
    <span class="ed-main"><strong>${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}</strong><small class="muted">${ex.sets} × ${esc(ex.reps)}${ex.rpe != null && !weekRules(p, ex) && !isStretch(ex.name) ? ' · ' + intensity(ex.rpe, p, modeOf(ex)) : ''}${ex.rest ? ' · Pause ' + fmtTime(ex.rest) : ''}${ex.keep && p.flat !== 2 ? ' · bleibt gleich' : ''}</small></span>
    ${svgI('pen', 15)}</button></li>`;
}
/* Startgewicht: nur beim ersten Mal gefragt. Bleibt die Übung immer gleich, gilt es jedes Mal */
function kgField(ex, p, at) {
  const k = kept(ex, p); if (!k && !(ex.kg > 0) && lastPerformance(ex.name)) return '';
  return `<label class="field">${k ? 'Gewicht in kg' : 'Startgewicht in kg'} (freiwillig)<input id="ekg-${ex.id}" inputmode="decimal" autocomplete="off" value="${ex.kg > 0 ? fmt(ex.kg, 2) : ''}" placeholder="${k ? 'sonst wie letztes Mal' : 'nur, wenn du es schon weißt'}" ${at('kg')}></label>`;
}
function exEditor(p, d, ex, i, g) {
  const rir = isRir(p), mode = modeOf(ex), useRir = rir && mode === 'kraft', ml = MODES.find((m) => m.id === mode), week = weekRules(p, ex), sport = !!sportOf(ex.name), fixed = week || isStretch(ex.name) || sport;
  const at = (f) => `data-bind="ex" data-day="${d.id}" data-ex="${ex.id}" data-f="${f}"`;
  return `<li class="ed-open">
    <div class="ed-open-head"><span class="small muted">Übung ${i + 1} von ${d.exercises.length}${g ? (g.zirkel ? ' · Zirkel, Nr. ' : ' · Supersatz ') + g.tag : ''}</span><button class="btn sm primary" type="button" data-act="ed-ex" data-ex="${ex.id}">Fertig</button></div>${swapBox(ex.id)}
    <div class="day-fields wide"><label class="field">Übung<input id="en-${ex.id}" autocomplete="off" data-ac="ex" value="${esc(ex.name)}" ${at('name')}></label>
      <label class="field">Erfassung<select id="em-${ex.id}" ${at('mode')}>${MODES.map((m) => `<option value="${m.id}" ${m.id === mode ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label></div>
    <div class="stack" id="exn-${ex.id}">${nameMore(d, ex)}</div>
    <div class="edit-grid${fixed ? ' three' : ''}">
      <label class="field">Sätze<input id="es-${ex.id}" inputmode="numeric" value="${ex.sets}" ${at('sets')}></label>
      <label class="field">${ml.target}<input id="er-${ex.id}" value="${esc(ex.reps)}" placeholder="${mode === 'kraft' ? '8-12' : esc(usualReps(ex.name, mode))}" ${at('reps')}></label>
      ${fixed ? '' : `<label class="field">${useRir ? 'RIR' : 'RPE'}<input id="ep-${ex.id}" inputmode="decimal" value="${fmt(useRir ? 10 - ex.rpe : ex.rpe)}" ${at('rpe')}></label>`}
      <label class="field">Pause<input id="et-${ex.id}" inputmode="decimal" value="${fmtTime(ex.rest || 0)}" placeholder="1:30" ${at('rest')}></label>
    </div>
    <p class="err" id="ex-msg" role="alert" hidden></p>
    <p class="small muted">Pause: 90 heißt 90 Sekunden, 1,30 heißt 1:30.${mode === 'kraft' ? ' Für jeden Satz ein eigenes Ziel geht so: 12/10/8.' : ''}${week ? (rir ? ' Wie viel im Tank bleibt, steht pro Woche in den Plan-Einstellungen.' : ' Die RPE steht pro Woche in den Plan-Einstellungen.') : ''}</p>
    <label class="field">Hinweis im Plan<input id="eh-${ex.id}" value="${esc(ex.notes)}" placeholder="optional, z. B. langsam absenken" ${at('notes')}></label>
    ${mode === 'kraft' || (mode === 'strecke' && isCarry(ex.name)) || CARRY_GROUPS.includes(exGroup(ex.name)) ? kgField(ex, p, at) : ''}
    ${p.flat === 2 || isStretch(ex.name) || sport ? '' : `<label class="check"><input type="checkbox" id="ek-${ex.id}" ${ex.keep ? 'checked' : ''} ${at('keep')}>Nicht steigern, diese Übung bleibt immer gleich</label>`}
    ${i < d.exercises.length - 1 ? `<label class="check"><input type="checkbox" id="ess-${ex.id}" ${ex.ss ? 'checked' : ''} ${at('ss')}>Supersatz mit nächster Übung (${esc(d.exercises[i + 1].name)})</label>` : ''}
    ${p.days.length > 1 ? `<label class="field">Trainingstag<select id="ed-to-${ex.id}" ${at('toDay')}>${p.days.map((x) => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>${esc(x.name)}${x.week && !x.name.toUpperCase().endsWith(' ' + x.week) ? ` (${esc(x.week)})` : ''}</option>`).join('')}</select></label>` : ''}
    <div class="ex-tools">
      <button class="btn sm" type="button" data-act="ex-open" data-name="${esc(ex.name)}" data-hint="${esc(ex.notes || '')}" data-tab="swap" data-ctx="${esc(JSON.stringify({ kind: 'plan', planId: p.id, dayId: d.id, exId: ex.id }))}">${svgI('swap', 15)} Tauschen</button>
      <button class="icon-btn" type="button" aria-label="Nach oben" data-act="ex-move" data-dir="-1" data-day="${d.id}" data-ex="${ex.id}" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button>
      <button class="icon-btn" type="button" aria-label="Nach unten" data-act="ex-move" data-dir="1" data-day="${d.id}" data-ex="${ex.id}" ${i === d.exercises.length - 1 ? 'disabled' : ''}>${ICON.down}</button>
      <button class="icon-btn" type="button" aria-label="Übung entfernen" data-act="ex-del-ask" data-ex="${ex.id}">${ICON.trash}</button>
    </div>
    ${S.ui.confirm && S.ui.confirm.kind === 'ex-del' && S.ui.confirm.id === ex.id ? `<div class="confirm"><strong>${esc(ex.name)} aus dem Plan löschen?</strong><p class="small">Deine bisherigen Trainings bleiben erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="ex-del" data-day="${d.id}" data-ex="${ex.id}">Übung löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
  </li>`;
}
function planDayCard(p, d) {
  const open = !!S.ui.openDays[d.id];
  return `<article class="day">
    <button class="day-toggle" type="button" aria-expanded="${open}" data-act="day-toggle" data-day="${d.id}">
      <span><strong>${esc(d.name)}</strong><small class="muted">${esc(d.focus || d.exercises.slice(0, 3).map((e) => e.name).join(', '))}</small></span>
      <span class="small muted num">${d.exercises.length} Üb.</span>${svgI('chev', 16)}</button>
    ${open ? `<ul class="ex-list">${d.exercises.map((ex) => exLi(ex, p, d, { rest: true })).join('')}</ul>
      <div class="day-foot"><button class="btn sm" type="button" data-act="start-day" data-plan="${p.id}" data-day="${d.id}">${svgI('play', 14)} Diesen Tag starten</button></div>` : ''}
  </article>`;
}
function planGroups(p) {
  const labels = weekLabels(p);
  if (!labels.length) return [{ title: '', days: p.days }];
  return [...labels, ''].map((l) => {
    const days = p.days.filter((d) => (d.week || '') === l);
    return { title: l ? `Woche ${l} · ${days.length} ${days.length === 1 ? 'Tag' : 'Tage'}` : 'Ohne Woche', days };
  }).filter((g) => g.days.length);
}
/* „4 Tage pro Woche“, bei A/B-Wochen mit verschieden vielen Tagen „3–4 Tage“ */
function planDays(p) {
  const l = weekLabels(p), n = l.length ? l.map((x) => p.days.filter((d) => !d.week || d.week === x).length) : [p.days.length], lo = Math.min(...n), hi = Math.max(...n);
  return `${lo < hi ? `${lo}–${hi} Tage` : nOf(hi, 'Tag', 'Tage')} pro Woche${l.length > 1 ? `, ${l.join('/')} im Wechsel` : ''}`;
}
/* Trainingstage pro Woche, bei A/B-Wochen die kürzere */
const perWeek = (p) => { const l = weekLabels(p), full = p.days.filter((d) => d.exercises.length), n = l.map((x) => full.filter((d) => !d.week || d.week === x).length); return n.length ? Math.min(...n) : full.length; };
/* Der Text aus dem Baukasten nennt Tage, Deload-Woche und Zyklus. Wird der Plan später geändert, zieht er hier mit */
function planTxt(p, txt) {
  const y = cyclePos(p), dl = cycleVals(p, y.cycle).findIndex((x) => (parseRir(x) || {}).deload) + 1, n = perWeek(p);
  let o = str(txt).replace(/mit \d+ Trainingstag(en)? pro Woche/, `mit ${n} Trainingstag${n === 1 ? '' : 'en'} pro Woche`);
  o = dl ? o.replace(/In Woche \d+ ist Deload/, `In Woche ${dl} ist Deload`) : o.replace(/ ?In Woche \d+ ist Deload[^.]*\./, '');
  return y.cycle > 1 ? o.replace(/Danach beginnt Zyklus 2(, der etwas härter wird)?/, `Danach beginnt Zyklus ${y.cycle + 1}`) : o;
}
/* Abgelegte Pläne: ansehen, zurückholen, endgültig löschen */
function offPlans() {
  const l = S.plans.filter((p) => p.off).sort((a, b) => b.off - a.off), c = S.ui.confirm; if (!l.length) return '';
  return `<section class="stack off-plans"><button class="btn ghost" type="button" aria-expanded="${!!S.ui.offOpen}" data-act="off-list">Abgelegte Pläne (${l.length})</button>
    ${S.ui.offOpen ? `<div class="panel"><div class="row-list">${l.map((p) => `<div class="off-row"><span><strong>${esc(p.name)}</strong><small class="muted">${esc(typeOf(p.type).label)}, abgelegt am ${dateShort(p.off)}</small></span><button class="btn sm" type="button" data-act="plan-on" data-plan="${esc(p.id)}">Zurückholen</button><button class="icon-btn" type="button" aria-label="${esc(p.name)} löschen" data-act="off-del-ask" data-plan="${esc(p.id)}">${ICON.trash}</button></div>
      ${c && c.kind === 'off-del' && c.id === p.id ? `<div class="confirm"><strong>„${esc(p.name)}“ löschen?</strong><p class="small">Der Plan ist dann weg. Dein Trainingsverlauf bleibt erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="off-del" data-plan="${esc(p.id)}">Plan löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}`).join('')}</div></div>` : ''}</section>`;
}
const SOURCE = { example: 'Beispielplan', import: 'Eingefügt', text: 'Eingefügt', manual: 'Eigener Plan', claude: 'Von Claude', regeln: 'Nach deinen Angaben' };
function viewPlan() {
  const p = curPlan();
  if (!p) return `${flash()}<section class="hero"><h2>${S.plans.length ? 'Gerade kein Plan aktiv' : 'Noch kein Trainingsplan'}</h2></section>${startChoices()}${offPlans()}${S.plans.length ? freeBtn : ''}`;
  const ed = S.ui.edit, c = S.ui.confirm;
  return `${flash()}${planSwitch(true)}
  <section class="plan-head">
    <div class="section-head plan-top"><div class="ph-top">${typeTag(p)}<span class="small muted">${SOURCE[p.source] ? SOURCE[p.source] + ' · ' : ''}${planDays(p)}</span></div>
      <button class="btn sm ${ed ? 'primary' : ''}" type="button" data-act="edit-toggle">${ed ? 'Fertig' : 'Bearbeiten'}</button></div>
    ${ed ? `<h2>${brk(p.name)}</h2>
            <article class="day ed-day${S.ui.editMeta ? ' open' : ''}"><button class="day-toggle" type="button" aria-expanded="${!!S.ui.editMeta}" data-act="ed-meta"><span><strong>Plan-Einstellungen</strong><small class="muted">${noLift(p) ? 'Name, Start, Länge' : 'Name, Zyklus, Intensität'}</small></span><span></span>${svgI('chev', 16)}</button>
            ${S.ui.editMeta ? `<div class="edit-ex ed-meta"><div class="row2"><label class="field">Name des Plans<input id="plan-name" value="${esc(p.name)}" data-bind="plan" data-f="name"></label>
            <label class="field">Trainingsart<select id="plan-type" data-bind="plan" data-f="type">${TYPES.map((t) => `<option value="${t.id}" ${t.id === p.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>
            <p class="small muted">Die Trainingsart ändert hier nur die Einordnung, deine Übungen bleiben gleich. Für andere Übungen erstell einen neuen Plan.</p>
            ${flowPick(p)}
            ${p.flat ? '' : `<label class="field">${noLift(p) ? 'Start von Woche 1' : 'Start von Zyklus 1'}<input id="plan-start" type="date" value="${dayKey(planStart(p))}" data-bind="plan" data-f="startDate"></label>`}
            ${noLift(p) && p.scale !== 'rir' ? '' : `<label class="field">Intensität bei Kraftübungen<select id="plan-scale" data-bind="plan" data-f="scale"><option value="rpe" ${p.scale !== 'rir' ? 'selected' : ''}>RPE (1–10, 10 = mehr ging nicht)</option><option value="rir" ${p.scale === 'rir' ? 'selected' : ''}>RIR (Wdh. im Tank)</option></select></label>`}
            ${p.flat ? '' : `${cycleEdit(p)}
            <label class="check"><input type="checkbox" id="plan-repeat" ${p.repeat ? 'checked' : ''} data-bind="plan" data-f="repeat">${noLift(p) ? 'Danach automatisch wieder von vorn' : `Danach automatisch mit Zyklus ${Math.max(1, cyclePos(p).cycle) + 1} weitermachen`}</label>`}</div>` : ''}</article>
            <p class="small muted">Tipp auf einen Tag, um ihn zu bearbeiten.</p>`
      : `<h2>${brk(p.name)}</h2>${cycleBar(p)}
         ${p.summary ? `<p class="small muted">${esc(planTxt(p, p.summary))}</p>` : ''}
         ${easyNote(p)}${p.flat ? '' : p.progression || rirRow(p) ? `<details class="plan-more"><summary>${rirRow(p) ? 'Steigerung & Zyklus' : 'So steigerst du dich'}</summary><div class="stack" style="padding-top:8px">${p.progression ? `<p class="small">${esc(planTxt(p, p.progression))}</p>` : ''}${rirRow(p)}</div></details>` : ''}${easyPick(p)}`}
  </section>
  ${planGroups(p).map((g) => `${g.title ? `<p class="week-label">${esc(g.title)}</p>` : ''}${g.days.map((d) => (ed ? planDayEdit(p, d) : planDayCard(p, d))).join('')}`).join('')}
  ${ed ? `<button class="btn" type="button" data-act="day-add">+ Trainingstag</button>
    ${c && c.kind === 'plan-del' ? `<div class="confirm"><strong>„${esc(p.name)}“ löschen?</strong><p class="small">Der Plan wird entfernt. Dein Trainingsverlauf bleibt erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="plan-del-confirm">Plan löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>`
      : '<div class="btn-row"><button class="btn" type="button" data-act="plan-copy">Plan kopieren</button><button class="btn" type="button" data-act="plan-off">Plan ablegen</button><button class="btn danger" type="button" data-act="plan-del-ask">Plan löschen</button></div><p class="small muted">Ablegen heißt: Er verschwindet aus der Auswahl, und du kannst ihn jederzeit zurückholen.</p>'}`
  : `<p class="small muted">Tipp auf ${svgI('more', 14)} bei einer Übung für Anleitung, Notiz oder Tauschen.</p>${sharePanel(p)}${offPlans()}`}`;
}

function chipGroup(group, list, multi) {
  const val = S.form[group];
  return list.map((it) => {
    const id = typeof it === 'string' ? it : it.id;
    const on = multi ? val.includes(id) : val === id;
    return typeof it === 'string' || !it.hint
      ? `<button class="chip" type="button" aria-pressed="${on}" data-act="chip" data-group="${group}" data-val="${esc(id)}" ${multi ? 'data-multi="1"' : ''}>${esc(typeof it === 'string' ? it : it.label)}</button>`
      : `<button class="chip-card" type="button" aria-pressed="${on}" data-act="chip" data-group="${group}" data-val="${esc(id)}">${esc(it.label)}<small>${esc(it.hint)}</small></button>`;
  }).join('');
}
const TYPE_EQUIP = { bodybuilding: ['gym', 'home-rack', 'home-db', 'bodyweight'], kraft: ['gym', 'home-rack', 'home-db'], functional: ['gym', 'home-db', 'bodyweight'], hyrox: ['gym-hyrox', 'gym', 'home-db'], ausdauer: [], mobility: [] };
function viewCreate() {
  const f = S.form, g = S.gen, tab = S.ui.tab;
  const running = g && g.status === 'running';
  const strength = ['bodybuilding', 'kraft', 'functional'].includes(f.type);
  let status = '';
  if (running) status = `<div class="panel"><div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div><p class="small muted">Folge den beiden Schritten im Fenster. Wenn du es geschlossen hast, starte einfach neu.</p><button class="btn" type="button" data-act="gen-stop" style="justify-self:start">Abbrechen</button></div>`;
  else if (g && g.status === 'error') status = `<div class="panel"><p class="err">${esc(g.error)}</p></div>`;
  else if (g && g.status === 'done') {
    const p = g.result, special = str(f.limits) || str(f.notes);
    // Eigene Worte rechnen die festen Regeln nicht ein: Dann steht der Hinweis vor dem Übernehmen, sonst danach
    const check = g.kind !== 'rules' || !claudeOn() ? '' : `<div class="panel tight${special ? ' recov' : ''}"><p class="small">${special ? '<strong>Was du in eigenen Worten dazugeschrieben hast, ist noch nicht eingerechnet.</strong> Claude kann den Plan daraufhin prüfen und einzelne Übungen tauschen. Oder du tauschst sie selbst.' : 'Du kannst den Plan zusätzlich von Claude prüfen lassen. Nötig ist das nicht.'}</p>
        <button class="btn" type="button" data-act="gen-run" style="justify-self:start">Von Claude prüfen lassen</button></div>`;
    status = `<section class="stack" id="gen-result">
      <div class="panel"><div class="ph-top">${typeTag(p)}<span class="small muted">${planDays(p)}${p.flat ? '' : ` · ${nOf(p.weeks, 'Woche', 'Wochen')}`}</span></div><h2>${brk(p.name)}</h2>${p.summary ? `<p class="small muted">${esc(p.summary)}</p>` : ''}${g.kind === 'rules' ? planHints(f, p).map((t) => `<p class="small">${esc(t)}</p>`).join('') : ''}${p.progression && !p.flat ? `<p class="small"><strong>Steigerung:</strong> ${esc(p.progression)}</p>` : ''}${g.kind === 'text' || g.kind === 'import' ? flowPick(p) : ''}${!p.flat && hasTank(p.rir) ? `<div class="stack" style="gap:6px"><p class="small"><strong>${isRir(p) ? 'Wiederholungen im Tank pro Woche' : 'RPE pro Woche'}</strong></p>${rirCells(p.rir, p.weeks, 0, !isRir(p))}<p class="small muted">D = Deload, die leichte Woche. ${isRir(p) ? termBtn('rir', 'Was heißt „im Tank“?') : termBtn('rpe', 'Was heißt RPE?')}</p></div>` : ''}</div>
      ${planGroups(p).map((gr) => `${gr.title ? `<p class="week-label">${esc(gr.title)}</p>` : ''}${gr.days.map((d) => `<article class="day"><div class="day-head"><div><h3>${esc(d.name)}</h3>${d.focus ? `<p class="small muted">${esc(d.focus)}</p>` : ''}</div></div><ul class="ex-list">${d.exercises.map((ex) => exLi(ex, p, d, { raw: true, rest: true })).join('')}</ul></article>`).join('')}`).join('')}
      ${swapPick(p)}
      ${g.cut ? `<p class="small note"><strong>${esc(g.cut)}</strong> Teil den Plan am besten auf.</p>` : ''}
      ${g.unknown && g.unknown.length ? `<p class="small note">${g.unknown.length === 1 ? 'Diese Übung kenne ich nicht' : 'Diese Übungen kenne ich nicht'}: ${esc(g.unknown.slice(0, 6).join(', '))}${g.unknown.length > 6 ? ' …' : ''}. ${g.unknown.length === 1 ? 'Sie funktioniert' : 'Sie funktionieren'} trotzdem, nur ohne Anleitung. Im Plan kannst du den Namen ändern.</p>` : ''}
      ${special ? check : ''}
      <button class="btn primary big" type="button" data-act="gen-accept">Plan übernehmen</button>
      ${special ? '' : check}
      <div class="btn-row">${['rules', 'text'].includes(g.kind) ? '' : `<button class="btn" type="button" data-act="${g.kind === 'import' ? 'import-run' : 'gen-run'}">Noch einmal erstellen</button>`}<button class="btn ghost" type="button" data-act="gen-discard">${g.kind === 'rules' ? 'Angaben ändern' : g.kind === 'text' ? 'Text ändern' : 'Verwerfen'}</button></div>
    </section>`;
  }
  const typePick = `<fieldset><legend>Trainingsart</legend><div class="type-grid">${TYPES.map((x) => `<button class="chip-card" type="button" aria-pressed="${f.type === x.id}" data-act="set-type" data-val="${x.id}"><span><i class="tdot t-${x.id}"></i>${esc(x.label)}</span><small>${esc(x.hint)}</small></button>`).join('')}</div></fieldset>`;
  const body = tab === 'import'
    ? `<div class="panel">${typePick}
        <label class="field" for="f-import">Füge deinen Plan als Text ein: eine Übung pro Zeile, davor der Name des Tages.</label>
        <textarea class="inp" id="f-import" rows="10" style="min-height:200px;resize:vertical" placeholder="Push&#10;Bankdrücken 4×6–8&#10;Seitheben KH 3×12–15&#10;&#10;Pull&#10;Latzug 3×8–12" data-bind="form" data-f="importText">${esc(f.importText)}</textarea>
        <button class="btn primary big" type="button" data-act="import-text" ${running ? 'disabled' : ''}>Plan einlesen</button>
        ${claudeOn() ? `<button class="btn ghost" type="button" data-act="import-run" ${running ? 'disabled' : ''}>Von Claude einlesen lassen</button>` : ''}
      </div>`
    : `<div class="panel plan-form">${typePick}
        ${planAsks(f).filter((q) => q.k !== 'type' && q.only !== 'ob').map((q) => askForm(q, f, S.ui.formMiss)).join('')}
        ${daysNote(f) ? `<p class="small muted">${esc(daysNote(f))}</p>` : ''}
        ${strength ? `<fieldset><legend>Schwerpunkte <span class="muted small">(freiwillig)</span></legend><div class="chips">${chipGroup('focus', FOCUS, true)}</div></fieldset>
        <fieldset><legend>Wochenrhythmus</legend><div class="goal-grid">
          <button class="chip-card" type="button" aria-pressed="${!f.ab}" data-act="set-ab" data-val="0">Jede Woche gleich<small>Immer die gleichen Trainings</small></button>
          <button class="chip-card" type="button" aria-pressed="${!!f.ab}" data-act="set-ab" data-val="1">A/B-Wochen<small>Zwei Varianten im Wechsel</small></button></div></fieldset>` : ''}
        ${claudeOn() ? `<label class="field">Beschwerden in eigenen Worten (liest nur Claude)<input id="f-limits" value="${esc(f.limits)}" placeholder="z. B. Knie links, kein Überkopfdrücken" data-bind="form" data-f="limits"></label>
        <label class="field">Sonst noch etwas? (liest nur Claude)<textarea id="f-notes" placeholder="z. B. will Klimmzüge schaffen" data-bind="form" data-f="notes">${esc(f.notes)}</textarea></label>` : ''}
        <button class="btn primary big" type="button" data-act="gen-rules" ${running ? 'disabled' : ''}>Plan erstellen</button>
        ${claudeOn() ? `<button class="btn ghost" type="button" data-act="gen-run" ${running ? 'disabled' : ''}>Gleich von Claude anpassen lassen</button>` : ''}
      </div>`;
  return `${curPlan() && !(g && g.status === 'done') ? `<p class="small muted">${esc(midPlan()) || 'Du kannst mehrere Pläne gleichzeitig haben, z. B. einen für Kraft und einen fürs Laufen.'}</p>` : ''}
  <div class="seg" role="group" aria-label="Art"><button type="button" aria-pressed="${tab === 'new'}" data-act="gen-tab" data-tab="new">Neu erstellen</button><button type="button" aria-pressed="${tab === 'import'}" data-act="gen-tab" data-tab="import">Plan einfügen</button></div>
  ${g && g.status === 'done' ? '' : body}
  ${status}
  ${g && g.status === 'done' ? '' : '<div class="stack or-self"><p class="small muted center">Oder ohne Fragen</p><button class="btn" type="button" data-act="manual-plan">Selbst zusammenstellen</button><button class="btn" type="button" data-act="example-load">Beispielplan ansehen und nutzen</button></div>'}`;
}

const lateBtn = '<button class="btn" type="button" data-act="late-open">Training nachtragen</button>';
function viewHistory() {
  const late = S.ui.hed && S.ui.hed.neu ? lateForm() : '';
  if (!S.workouts.length && late) return late;
  if (!S.workouts.length) {
    return `<section class="hero"><h2>Noch keine Trainings</h2></section>
    <div class="panel empty"><p>Hier erscheinen deine abgeschlossenen Trainings mit allen Sätzen.</p>${lateBtn}${S.plans.length ? '<button class="btn primary" type="button" data-act="go" data-to="training">Zum Training</button>' : ''}</div>`;
  }
  return `${flash()}${late || lateBtn}${histFilter()}<div id="hist-list" class="stack">${histList()}</div>`;
}
/* Suchen im Verlauf, ab zwölf Trainings: S.ui.hq = { m: 'JJJJ-MM', q: 'bank' } */
const HIST_FROM = 12, monthOf = (ts) => dayKey(ts).slice(0, 7);
function histFilter() {
  if (S.workouts.length < HIST_FROM) return '';
  const f = S.ui.hq || {}, l = [...new Set(S.workouts.map((w) => monthOf(w.startedAt)))];
  return `<div class="row2 hist-find"><label class="field">Suchen<input id="hist-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Übung oder Tag" value="${esc(f.q || '')}" data-bind="histq"></label>
    <label class="field">Monat<select id="hist-m" data-bind="histm"><option value="">Alle</option>${l.map((m) => `<option value="${m}" ${f.m === m ? 'selected' : ''}>${esc(keyToDate(m + '-01').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }))}</option>`).join('')}</select></label></div>`;
}
/* „2 von 3 Einheiten“: gezählt wird je Plan, freie Trainings kommen dazu */
function weekSum(items) {
  const l = [...new Set(items.map((w) => w.planId))].map(planById).filter((p) => p && p.days.length), n = items.filter((w) => l.some((p) => p.id === w.planId) && !w.again).length, of = l.reduce((a, p) => a + perWeek(p), 0), more = items.length - n;
  return l.length && n <= of ? `${n} von ${of} ${of === 1 ? 'Training' : 'Trainings'}${more ? `, ${more} dazu` : ''}` : nOf(items.length, 'Training', 'Trainings');
}
function histList() {
  const f = S.workouts.length < HIST_FROM ? {} : S.ui.hq || {}, q = str(f.q) ? normQ(f.q) : '', hit = (x) => !!x && normQ(x).includes(q), found = !!(q || f.m), groups = [];
  S.workouts.filter((w) => (!f.m || monthOf(w.startedAt) === f.m) && (!q || [w.dayName, w.note, ...(w.exercises || []).map((e) => e.name)].some(hit)))
    .forEach((w) => { const k = weekStart(w.startedAt); let g = groups.find((x) => x.k === k); if (!g) { g = { k, items: [] }; groups.push(g); } g.items.push(w); });
  if (!groups.length) return '<p class="small muted">Dazu gibt es kein Training.</p>';
  const c = S.ui.confirm, multi = S.plans.length > 1;
  // Wochen ohne Training stehen als eine Zeile dazwischen
  const empty = (g, i) => { const up = groups[i - 1]; if (!up || found) return ''; const a = weekShift(g.k, 1), z = weekShift(up.k, -1); return a > z ? '' : `<p class="week-label num idle">${a === z ? `KW ${isoWeek(a)}` : `KW ${isoWeek(a)} bis ${isoWeek(z)}`} · kein Training</p>`; };
  return `${groups.map((g, i) => `${empty(g, i)}
    <p class="week-label num">KW ${isoWeek(g.k)} · ${dateShort(g.k)} – ${dateShort(g.k + 6 * DAY)} · ${found ? g.items.length + '×' : weekSum(g.items)}</p>
    ${g.items.map((w) => {
      const seen = q ? (w.exercises || []).filter((e) => hit(e.name)).slice(0, 3) : [], own = doneOf(w), due = plannedOf(w);
      const st = workoutStats(w), open = S.ui.openHist === w.id, p = planById(w.planId), rir = usesRir(w);
      return `<article class="hist">
        <button class="hist-head" type="button" aria-expanded="${open}" data-act="hist-toggle" data-id="${w.id}">
          <span class="hist-date">${esc(weekday(w.startedAt))}<small>${dateShort(w.startedAt)}</small></span>
          <span class="hist-main"><span class="hist-name">${p && multi ? `<i class="tdot t-${esc(p.type)}"></i>` : ''}${esc(w.dayName)}</span>
            <span class="hist-meta">${minutesOf(w) ? minutesOf(w) + ' min' : 'Dauer offen'} · ${own < due ? `${own} von ${nOf(due, 'Satz', 'Sätzen')}` : nOf(st.sets, 'Satz', 'Sätze')}</span>${seen.map((e) => `<span class="hist-meta">${esc(e.name)}: ${esc(setsText(e.sets, e.mode || 'kraft'))}</span>`).join('')}</span>${svgI('chev', 16)}
        </button>
        ${open && S.ui.hed && S.ui.hed.id === w.id ? `<div class="hist-body">${histEditForm(rir)}</div>` : open ? `<div class="hist-body">
          ${p && multi ? `<p class="small muted">${esc(p.name)}</p>` : ''}${w.note ? `<p class="small hist-note">${esc(w.note)}</p>` : ''}
          ${st.sets ? `<p class="small muted num">${minutesOf(w) ? 'Dauer ' + fmtTime(w.duration) : 'Dauer offen'}${st.vol ? ' · Volumen ' + fmt(st.vol, 0) + ' kg' : ''}${st.dist ? ' · ' + fmtDist(st.dist) : ''}</p>` : ''}
          ${w.exercises.map((e) => { const mode = e.mode || 'kraft'; return `<div class="hist-ex"><strong>${esc(e.name)}</strong><span class="hist-sets">${e.sets.map((s) => `${setText(s, mode, ASSISTED.test(e.name), e.name)}${s.rpe != null ? (rir && mode === 'kraft' ? ' · RIR ' + fmt(10 - s.rpe) : ' @' + fmt(s.rpe)) : ''}`).join('  ·  ')}</span></div>`; }).join('')}
          ${outOf(w).length ? `<p class="small muted">Ausgelassen: ${esc(outOf(w).map(([n]) => n).join(', '))}</p>` : ''}
          <div class="btn-row"><button class="btn sm" type="button" data-act="hed-open" data-id="${w.id}">${svgI('pen', 14)} Bearbeiten</button>${w.exercises.length ? `<button class="btn sm" type="button" data-act="feedback-open" data-id="${w.id}">Auswertung</button>` : ''}
          ${c && c.kind === 'hist-del' && c.id === w.id ? '' : `<button class="btn sm danger" type="button" data-act="hist-del-ask" data-id="${w.id}">Löschen</button>`}</div>
          ${c && c.kind === 'hist-del' && c.id === w.id ? `<div class="confirm"><strong>Training löschen?</strong><p class="small">Das lässt sich nicht rückgängig machen.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="hist-del-confirm" data-id="${w.id}">Löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
        </div>` : ''}
      </article>`;
    }).join('')}`).join('')}`;
}

/* ---------- gespeichertes Training bearbeiten ---------- */
function draftSet(s, mode, reps) {
  const rpe = s.rpe != null ? String(s.rpe) : '', w = s.weight ? fmt(s.weight, 2) : '';
  const o = mode === 'zeit' ? { t: s.sec ? secText(s.sec, reps) : '', w, rpe } : mode === 'strecke' ? { d: s.dist ? distText(s.dist, reps) : '', t: s.sec ? fmtTime(s.sec) : '', w, rpe }
    : Object.assign({ w, r: s.reps ? String(s.reps) : '', rpe }, s.drop ? { drop: true } : {});
  return Object.assign(o, { old: s, was: draftKey(o) });
}
/* Unverändert gelassene Sätze behalten ihre gespeicherten Werte genau so, wie sie sind */
const draftKey = (s) => ['w', 'r', 't', 'd', 'rpe'].map((f) => str(s[f])).join('|'), draftNew = (s) => !s.old || draftKey(s) !== s.was;
/* Was die App beim Training selbst vorgeschlagen hat, bleibt beim Bearbeiten erhalten */
const exMeta = (e) => ['aim', 'rec', 'held'].reduce((o, k) => (e[k] ? Object.assign(o, { [k]: e[k] }) : o), {});
function histDraft(w) {
  return { id: w.id, date: dayKey(w.startedAt), min: minutesOf(w) ? String(minutesOf(w)) : '', newEx: '', exercises: (w.exercises || []).map((e) => {
    const mode = e.mode || 'kraft', target = e.target || { reps: '' };
    return { id: uid(), name: e.name, was: e.name, mode, target, meta: exMeta(e), sets: e.sets.map((s) => draftSet(s, mode, target.reps)) };
  }) };
}
/* Vergessenes Training nachtragen: gleiches Formular, das Training (neu) gibt es erst nach dem Speichern */
const hedW = () => { const h = S.ui.hed; return h ? h.neu || S.workouts.find((x) => x.id === h.id) || null : null; };
function lateOpen() {
  const p = curPlan(), d = p && nextDay(p), y = new Date(); y.setDate(y.getDate() - 1);
  S.ui.hed = { id: uid(), neu: { planId: null, dayId: null, dayName: FREE_NAME, cycle: 1, week: null, deload: false, exercises: [], rir: !p || isRir(p) }, date: dayKey(y.getTime()), min: '', newEx: '', exercises: [] };
  S.ui.hed.neu.id = S.ui.hed.id; if (d) lateDay(`${p.id}|${d.id}`);
}
/* Tag aus dem Plan wählen. Was schon eingetragen ist, bleibt */
function lateDay(v) {
  const h = S.ui.hed, [pid, did] = String(v || '').split('|'), p = planById(pid), d = p && p.days.find((x) => x.id === did); if (!h || !h.neu) return;
  Object.assign(h.neu, { planId: d ? p.id : null, dayId: d ? d.id : null, dayName: d ? d.name : FREE_NAME }); if (p) h.neu.rir = isRir(p);
  h.exercises = h.exercises.filter((e) => e.added || e.sets.some((s) => ['r', 't'].some((f) => str(s[f]))));
  if (d) h.exercises = h.exercises.concat(d.exercises.filter((ex) => !h.exercises.some((e) => sameKey(e.name) === sameKey(ex.name))).map((ex) => ({ id: uid(), name: ex.name, was: ex.name, mode: modeOf(ex), target: { sets: ex.sets, reps: ex.reps, rpe: ex.rpe, rest: ex.rest, label: '' }, meta: {}, sets: Array.from({ length: ex.sets }, () => blankSet()) })));
}
function lateForm() {
  const h = S.ui.hed, w = h.neu, opt = (p) => p.days.map((d) => `<option value="${esc(p.id)}|${esc(d.id)}" ${w.planId === p.id && w.dayId === d.id ? 'selected' : ''}>${esc(d.name)}${d.week && !d.name.toUpperCase().endsWith(' ' + d.week) ? ` (${esc(d.week)}-Woche)` : ''}</option>`).join(''), l = activePlans();
  return `<section class="panel late"><h3>Training nachtragen</h3>
    <label class="field">Welches Training war es?<select id="late-day" data-bind="late">${l.length > 1 ? l.map((p) => `<optgroup label="${esc(p.name)}">${opt(p)}</optgroup>`).join('') : l.map(opt).join('')}<option value="" ${w.dayId ? '' : 'selected'}>Etwas anderes, ohne Plan</option></select></label>
    ${histEditForm(w.rir)}</section>`;
}
const blankSet = (prev) => ({ w: prev ? prev.w || '' : '', r: '', t: '', d: prev ? prev.d || '' : '', rpe: '' });
/* error = geht so nicht, ask = einmal nachfragen (h.yes = bestätigt) */
function histSave() {
  const h = S.ui.hed, w = hedW(); if (!w) return true;
  h.error = null; h.ask = null;
  const full = (s) => ['w', 'r', 't', 'd'].some((f) => str(s[f]) && !(s.pre || '').includes(f)), used = h.exercises.filter((e) => e.sets.some(full)), min = str(h.min) === '' ? null : num(h.min), soft = (t) => { h.ask = h.ask || t; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(h.date) || h.date < '2000') h.error = 'Prüf bitte das Datum.';
  else if (h.date > dayKey(Date.now())) h.error = 'Das Datum liegt in der Zukunft.';
  else if (str(h.min) !== '' && !(min >= 1 && min <= 300)) h.error = 'Prüf bitte die Dauer. Erlaubt sind 1 bis 300 Minuten.';
  used.forEach((e) => {
    const name = str(e.name); if (h.error) return;
    if (!name) { h.error = `Wie heißt die Übung, die vorher „${e.was || 'neu'}“ hieß? Ohne Namen lässt sie sich nicht speichern.`; return; }
    if (name !== e.was && used.some((x) => x !== e && sameKey(x.name) === sameKey(name))) soft(`„${name}“ steht dann zweimal in diesem Training.`);
    e.sets.forEach((s, i) => {
      if (h.error || !full(s) || !draftNew(s)) return;
      const bad = setProblem(s, e, w.id), t = bad && `${name}, ${setName(e.sets, i)}: ${bad.text}`;
      if (bad && bad.soft) soft(t); else if (bad) h.error = t;
    });
  });
  if (!h.error && h.neu && !used.length) h.error = 'Trag mindestens einen Satz ein.';
  if (h.error || (h.ask && !h.yes)) return false;
  if (h.neu) { // heute: gerade eben, sonst am frühen Abend
    const d = keyToDate(h.date), long = (min || 60) * 60e3; d.setHours(18, 0, 0, 0);
    w.startedAt = Math.min(d.getTime(), Date.now() - long); w.finishedAt = w.startedAt + long; w.duration = min ? Math.round(min) * 60 : null;
  } else if (min && Math.round(min) !== minutesOf(w)) { w.duration = Math.round(min) * 60; w.finishedAt = w.startedAt + w.duration * 1000; }
  w.exercises = used.map((e) => {
    const sets = e.sets.filter(full).map((s) => (draftNew(s) ? savedSet(s, e.mode, e.target.reps, e.name) : s.old));
    // Nachgetragene Übung: Ein Ziel gab es nicht, also gilt das, was gemacht wurde
    const rs = sets.filter((s) => !s.drop && s.reps).map((s) => s.reps), lo = Math.min(...rs), hi = Math.max(...rs);
    const target = !e.added ? e.target : Object.assign({}, e.target, { sets: sets.filter((s) => !s.drop).length }, rs.length ? { reps: lo === hi ? String(lo) : `${lo}-${hi}` } : {});
    return Object.assign({ name: str(e.name), mode: e.mode, target, sets }, e.meta);
  });
  if (h.neu) { S.workouts.push(w); replaceWeek(w); sortWorkouts(); S.ui.openHist = w.id; pickPlan(); }
  else if (h.date !== dayKey(w.startedAt)) {
    const o = new Date(w.startedAt), d = keyToDate(h.date); d.setHours(o.getHours(), o.getMinutes(), o.getSeconds());
    const shift = d.getTime() - w.startedAt; w.startedAt += shift; if (w.finishedAt) w.finishedAt += shift; replaceWeek(w); sortWorkouts();
  }
  if (!h.neu) w.editedAt = Date.now();
  return true;
}
/* Auf einen anderen Tag gelegt: Woche und Deload gehören dann zu diesem Tag. Wurde der Plan inzwischen verschoben, zählt das Training, das zeitlich am nächsten liegt */
function replaceWeek(w) {
  const p = planById(w.planId); if (!p) return;
  const near = S.workouts.filter((x) => x.id !== w.id && x.planId === w.planId && x.week).sort((a, b) => Math.abs(a.startedAt - w.startedAt) - Math.abs(b.startedAt - w.startedAt))[0];
  const fits = (x) => { const y = cyclePos(p, x.startedAt); return y.week === x.week && y.cycle === (x.cycle || 1); }, start = w.startedAt >= planStart(p);
  const pos = start && (!near || fits(near)) ? cyclePos(p, w.startedAt) : near && Math.abs(near.startedAt - w.startedAt) < 7 * DAY ? { cycle: near.cycle || 1, week: near.week, deload: !!near.deload } : start ? cyclePos(p, w.startedAt) : { cycle: w.cycle || 1, week: w.week, deload: false };
  const deload = pos.deload != null ? pos.deload : !!(rirAt(p, pos) || {}).deload, turned = deload !== !!w.deload;
  Object.assign(w, { cycle: pos.cycle, week: pos.week, deload }); if (!turned) return;
  // Volle Woche statt leichter oder umgekehrt: Dann galten andere Ziele, und der Vorschlag von damals passt nicht mehr
  const day = p.days.find((d) => d.id === w.dayId);
  w.exercises.forEach((e) => {
    const ex = day && day.exercises.find((y) => sameKey(y.name) === sameKey(e.name)); delete e.rec; delete e.aim; delete e.held;
    if (ex && e.target) e.target = Object.assign({}, e.target, { sets: deload ? deloadSets(ex.sets) : ex.sets, rpe: targetRpe(ex, p, pos), label: targetLabel(ex, p, pos) });
  });
}
function histEditForm(rir) {
  const h = S.ui.hed;
  return `<div class="hed">
    ${h.error ? `<p class="err" role="alert">${esc(h.error)}</p>` : ''}
    <div class="row2"><label class="field">Datum<input type="date" id="hed-date" value="${h.date}" max="${dayKey(Date.now())}" data-bind="hed" data-f="date"></label>
      <label class="field">Dauer (Minuten)<input id="hed-min" inputmode="numeric" autocomplete="off" value="${esc(h.min)}" placeholder="z. B. 60" data-bind="hed" data-f="min"></label></div>
    ${h.exercises.map((e) => {
      const cols = setCols(e, (planById((hedW() || {}).planId) || {}).type), useRir = rir && e.mode === 'kraft';
      return `<div class="hed-ex">
        <div class="hed-top"><label class="field">Übung<input id="hen-${e.id}" value="${esc(e.name)}" autocomplete="off" data-ac="ex" data-bind="hed" data-ex="${e.id}" data-f="name"></label>
          <button class="icon-btn" type="button" aria-label="${esc(e.name)} entfernen" data-act="hed-del-ex" data-ex="${e.id}">${ICON.trash}</button></div>
        <div class="sets">
          <div class="set-row hed-row head${rowCls(e, cols)}"><span>Satz</span>${cols.map((x) => `<span>${x[1]}</span>`).join('')}${isStretch(e.name) ? '' : `<span>${useRir ? 'RIR' : 'RPE'}</span>`}</div>
          ${e.sets.map((s, i) => `<div class="set-row hed-row${rowCls(e, cols)}"><span class="set-no">${setNo(e.sets, i)}</span>
            ${cols.map(([f, , aria]) => `<input id="h${f}-${e.id}-${i}" inputmode="decimal" autocomplete="off" aria-label="${aria} ${setName(e.sets, i)}" placeholder="${f === 't' ? 'm:ss' : ''}" value="${esc(s[f] || '')}" data-bind="hed" data-ex="${e.id}" data-i="${i}" data-f="${f}">`).join('')}
            ${isStretch(e.name) ? '' : rpeSelect(`hp-${e.id}-${i}`, s.rpe, `data-bind="hed" data-ex="${e.id}" data-i="${i}" data-f="rpe"`, useRir, setName(e.sets, i))}</div>`).join('')}
        </div>
        <div class="ex-actions"><button class="btn sm" type="button" data-act="hed-add-set" data-ex="${e.id}">+ Satz</button>${e.sets.length > 1 ? `<button class="btn sm" type="button" data-act="hed-del-set" data-ex="${e.id}">− Satz</button>` : ''}</div>
      </div>`;
    }).join('')}
    <div class="add-ex"><input class="inp" id="hed-new" autocomplete="off" data-ac="ex" placeholder="Übung hinzufügen" value="${esc(h.newEx)}" data-bind="hed" data-f="newEx"><button class="btn" type="button" data-act="hed-add-ex">Hinzufügen</button></div>
    ${newAskBox('hed')}
    <p class="small muted">${h.neu ? 'Trag ein, was du noch weißt. ' : ''}Leere Sätze fallen beim Speichern weg.</p>
    ${h.ask ? `<div class="w-ask" role="alert"><p>${esc(h.ask)}</p><button class="btn" type="button" data-act="hed-save" data-yes="1">Ja, so speichern</button></div>` : ''}
    <div class="btn-row"><button class="btn primary" type="button" data-act="hed-save">Speichern</button><button class="btn" type="button" data-act="hed-cancel">Abbrechen</button></div>
  </div>`;
}

/* ---------- workout feedback ---------- */
/* Arbeitssätze als geschätzte Maximalkraft: ohne Dropsätze und ohne Aufwärmen vor dem schwersten Satz */
function liftSets(x, M) {
  const all = x.sets.filter((s) => !s.drop), ws = all.map((s) => s.weight || 0), set = ws.filter((v) => v > 0), w = !set.length ? 0 : M.help ? Math.min(...set) : Math.max(...set);
  const work = all.slice(Math.max(0, ws.indexOf(w)));
  return { w, reps: work.map((s) => s.reps || 0), e1: work.map((s) => e1rm(M.kg(s.weight, x.date), s.reps || 0)) };
}
/* Vergleich mit dem letzten Mal. Es zählen der beste Satz und der Schnitt über gleich viele Sätze: Aus 10/8/7 ein 10/10/10 zu machen ist besser, auch wenn der beste Satz gleich bleibt.
   lo = untere Grenze des Bereichs: Mehr Gewicht mit Wiederholungen im Bereich ist nie ein Rückschritt, auch wenn die geschätzte Kraft dabei kurz sinkt */
function liftStatus(now, old, M, lo) {
  const a = liftSets(now, M), b = liftSets(old, M), n = Math.min(a.e1.length, b.e1.length), sum = (l) => l.slice(0, n).reduce((x, y) => x + y, 0);
  const ta = Math.max(0, ...a.e1), tb = Math.max(0, ...b.e1);
  if (!n) return 'none';
  if (!ta || !tb) {
    if (a.w || b.w) return 'none'; // einmal mit und einmal ohne Gewicht lässt sich nicht vergleichen
    const d = sum(a.reps) - sum(b.reps) || Math.max(0, a.reps.length - b.reps.length);
    return d > 0 ? 'up' : d < 0 ? 'down' : 'same';
  }
  const best = ta / tb, avg = sum(a.e1) / sum(b.e1);
  if ((best > 1.005 && avg >= 0.97) || (best >= 0.97 && avg > 1.004)) return 'up';
  if (a.w && b.w && (M.help ? a.w < b.w : a.w > b.w) && a.reps.every((r) => r >= lo)) return 'kg';
  return avg < 0.97 ? 'down' : 'same';
}
/* Tragen und Schlitten: Es zählt das schwerste Gewicht, bei gleichem Gewicht die ganze Strecke, dann die Zeit */
function carryStatus(now, old) {
  const a = maxKg(now), b = maxKg(old), d = sumDist, all = (l) => l.every((s) => s.sec > 0);
  if (!a !== !b) return 'none'; // einmal mit und einmal ohne Gewicht lässt sich nicht vergleichen
  if (a !== b) return a > b ? 'kg' : 'down';
  if (all(now) && all(old) && paceOf(now) < paceOf(old) * 0.97) return 'up';
  return d(now) > d(old) * 1.02 ? 'up' : d(now) < d(old) * 0.9 ? 'down' : 'same';
}
/* Stillstand: Seit wie vielen Trainings war eine Übung nicht mehr besser als davor? Erst ab 6 Trainings über mindestens 4 Wochen, sonst ist es normales Auf und Ab.
   Verglichen wird die geschätzte Kraft samt Tank, damit geplante leichtere Wochen nicht als Stillstand zählen. Gemeldet wird beim 6., 10., 14. … Mal, nicht nach jedem Training */
function stallInfo(name, mode, upTo) {
  const l = [], M = loadModel(name), band = bandEx(name); // ohne Kilo könnte es längst ein anderes Band sein
  for (const w of S.workouts) {
    if (w.startedAt > upTo || w.deload) continue;
    const e = exMerged(w).find((x) => sameKey(x.name) === sameKey(name) && (x.mode || 'kraft') === mode), v = !e || (band && !maxKg(e.sets)) ? 0 : mode === 'kraft' ? effortOf({ sets: e.sets, target: e.target, date: w.startedAt }, 0, null, 0, M).e1 : maxKg(e.sets);
    if (v > 0) l.push({ v, at: w.startedAt });
  }
  let n = 0; while (n < l.length - 3 && Math.max(...l.slice(0, n + 1).map((x) => x.v)) <= Math.max(...l.slice(n + 1).map((x) => x.v)) * 1.005) n++;
  return n >= 6 && (n - 6) % 4 === 0 && l[0].at - l[n - 1].at >= 28 * DAY ? n : 0;
}
/* Tempo auf eine andere Strecke umgerechnet: Doppelt so weit heißt etwa 4 % langsamer (Riegel) */
const meanDist = (sets) => { const l = sets.filter((s) => s.dist > 0); return l.length ? l.reduce((a, s) => a + s.dist, 0) / l.length : 0; };
const paceFor = (pace, from, to) => (from > 0 && to > 0 ? pace * Math.pow(to / from, 0.06) : pace);
/* Wie viel Strecke für diese Übung heute dran war, in Metern: der Vorschlag der App, sonst der Plan */
const dueDist = (e) => ((e.rec && e.rec.d) || parseDist((e.target || {}).reps) || 0) * ((e.target || {}).sets || 1);
const cutShort = (e) => { const t = dueDist(e); return t > 0 && sumDist(e.sets) < t * 0.75; };
/* Tage, an denen die Gesamtzeit zählt: ein Zirkel oder Läufe im Wechsel mit Stationen */
function racedDay(p, day) {
  if (!day || !day.exercises.length) return false;
  const l = day.exercises, info = ssInfo(l);
  return l.filter((x, i) => (info[i] || {}).zirkel).length >= l.length * 0.75 || (!!p && p.type === 'hyrox' && l.some((x) => !isRun(x.name)) && l.filter((x) => modeOf(x) === 'strecke' && isRun(x.name) && !isWarm(x.name)).length >= 3);
}
/* Zähes Training: mindestens zwei Übungen schwächer und mehr schwächere als bessere. So viele waren es zuletzt in Folge, höchstens drei Wochen zurück und höchstens fünf */
function weakRun(w) {
  let n = 1;
  for (const x of S.workouts) {
    if (x.id === w.id || x.startedAt >= w.startedAt) continue;
    if (n >= 5 || w.startedAt - x.startedAt > 21 * DAY) break;
    if (x.deload || !(x.exercises || []).some((e) => (e.mode || 'kraft') === 'kraft')) continue;
    if (!analyzeWorkout(x, true)) break;
    n++;
  }
  return n;
}
/* weak = nur die Frage beantworten, ob das Training zäh war */
function analyzeWorkout(w, weak) {
  const earlier = (x) => x.id !== w.id && x.startedAt < w.startedAt;
  const p = planById(w.planId), rir = usesRir(w);
  const planDay = p && p.days.find((d) => d.id === w.dayId);
  const did = doneOf(w), due = plannedOf(w), cutOff = !w.deload && did < due / 2; // cutOff = weniger als die Hälfte gemacht: kein Lob, kein Tadel
  const isLatest = S.workouts[0] && S.workouts[0].id === w.id, raced = racedDay(p, planDay), ringInfo = planDay ? ssInfo(planDay.exercises) : [], inRing = (n) => !!planDay && planDay.exercises.some((x, i) => sameKey(x.name) === sameKey(n) && (raced || (ringInfo[i] || {}).zirkel)), inLap = (n) => !!planDay && planDay.exercises.some((x, i) => sameKey(x.name) === sameKey(n) && (ringInfo[i] || {}).zirkel);
  const nextPos = nextPosFor(p, w), nextDeload = !w.deload && !!(nextPos && (rirAt(p, nextPos) || {}).deload);
  const rows = exMerged(w).map((e) => {
    const mode = e.mode || 'kraft', lb = lowerBetter(mode, e.name), carry = mode === 'strecke' && !lb, kraft = mode === 'kraft', M = kraft ? loadModel(e.name) : PLAIN;
    const own = e.sets.filter((s) => !s.drop), tr = e.target && e.target.rpe != null ? e.target.rpe : null, dist = meanDist(e.sets), light = w.deload || (!!w.easy && lb); // in ruhigen Wochen sind Läufe bewusst kürzer
    const locker = lb && tr != null && tr <= EASY_RPE; // lockere Einheit: Langsamer ist hier kein Rückschritt
    const range = kraft ? parseRange(e.target && e.target.reps) : null, floor = range ? Math.min(range.lo, e.aim || range.lo) : 1; // aim = so viele hat die App selbst vorgeschlagen
    const perSet = kraft ? repList(e.target && e.target.reps) : null, least = (i) => (perSet ? Math.max(1, listAt(perSet, i) - range.lo + floor) : floor); // perSet = eigene Vorgabe je Satz, zum Beispiel 12/10/8
    const like = lb ? sameUnit(p, e.name, distOf(e), easyOf(e)) : carry ? (x) => sameLen(distOf(x), distOf(e)) : null, short = lb && !light && cutShort(e), warm = isWarm(e.name), ring = inRing(e.name);
    const apart = lb && planDay && ownDay(p, planDay, planDay.exercises.find((x) => sameKey(x.name) === sameKey(e.name) && sameLen(parseDist(x.reps), dist)) || {}), before = apart ? (x) => earlier(x) && x.dayId === w.dayId : earlier;
    const prev = (lb && lastPerformance(e.name, before, mode, (x) => like(x) && !cutShort(x))) || lastPerformance(e.name, before, mode, like); // ein abgebrochener Lauf ist kein Maßstab
    const rpes = own.map((s) => s.rpe).filter((r) => r != null), avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
    const value = (x) => { const v = metricOf(x.sets.filter((s) => !s.drop), mode, e.name, w.startedAt); // immer mit dem Körpergewicht von diesem Tag: Wer zunimmt, hat davon allein keinen Bestwert
       return lb ? paceFor(v, meanDist(x.sets), dist) : v; };
    const v = value({ sets: e.sets, date: w.startedAt }), pv = prev ? value(prev) : 0;
    // Kurze Strecken unter einer Minute: Erst eine ganze Sekunde pro Abschnitt zählt, genauer stoppt niemand von Hand
    const near = (x) => lb && x > 0 && dist > 0 && (x * dist) / 1000 < 60 && (Math.abs(v - x) * dist) / 1000 < 0.99;
    let best = 0;
    S.workouts.forEach((x) => { if (!earlier(x)) return; exMerged(x).forEach((y) => { if (sameKey(y.name) === sameKey(e.name) && (y.mode || 'kraft') === mode && (!like || like(y))) { const m = value({ sets: y.sets, date: x.startedAt }); if (m > 0) best = best === 0 ? m : lb ? Math.min(best, m) : Math.max(best, m); } }); });
    let status = 'new';
    if (prev) {
      if (kraft) status = liftStatus({ sets: e.sets, date: w.startedAt }, Object.assign({}, prev, { date: w.startedAt }), M, floor);
      else if (carry) status = carryStatus(e.sets, prev.sets);
      else if (!v || !pv) status = 'none';
      else if (locker) status = (sumDist(e.sets) > sumDist(prev.sets) * 1.02 && !(avgRpe >= tr + 1.5)) || (isWalkRun(e.name) && v < pv * 0.98) ? 'up' : sumDist(e.sets) < sumDist(prev.sets) * 0.9 ? 'none' : 'same'; // beim Laufeinstieg heißt schneller: weniger Gehpausen
      else if (lb) status = near(pv) ? (sumDist(e.sets) > sumDist(prev.sets) * 1.05 ? 'up' : 'same') : v < pv * 0.99 || (v <= pv * 1.02 && sumDist(e.sets) > sumDist(prev.sets) * 1.05) ? 'up' : v > pv * 1.02 ? 'down' : 'same';
      else status = v > pv * 1.005 ? 'up' : v < pv * 0.97 ? 'down' : 'same';
    }
    if (short) status = 'short';
    // Laufeinstieg: Länger am Stück laufen ist der Fortschritt, um den es geht
    if (!short && isWalkRun(e.name) && !light) { const x = (planDay && planDay.exercises.find((y) => isWalkRun(y.name))) || { name: e.name, reps: (e.target || {}).reps }; if (walkStep(x, p, w.startedAt).step > walkStep(x, p, w.startedAt - 1).step) status = 'level'; }
    // Diese Woche war mehr im Tank geplant (z. B. Start eines Zyklus): weniger ist dann kein Rückschritt, solange die geschätzte Kraft stimmt
    const was = prev && prev.target && prev.target.rpe;
    if (status === 'down' && kraft && tr != null && was != null && tr < was) {
      const a = effortOf({ sets: e.sets, target: e.target, date: w.startedAt }, 0, null, 0, M), b = effortOf(prev, 0, null, 0, M);
      if (a.e1 && b.e1 ? a.e1 >= b.e1 * 0.95 : a.can >= b.can - 2) status = 'plan';
    }
    if (status === 'down' && carry && tr != null && was != null && tr < was) status = 'plan';
    // Wer genau das macht, was die App vorgeschlagen hat, liest nie „Weniger“
    if (status === 'down' && kraft && e.rec && e.rec.r && own.length && own.every((s, i) => { const [kg, n] = e.rec.l ? listAt(e.rec.l, i) : [e.rec.w, e.rec.r]; return (s.reps || 0) >= n && (!kg || (M.help ? s.weight <= kg : s.weight >= kg - 0.01)); })) status = tr != null && was != null && tr < was ? 'plan' : 'same';
    // Welches Band es war, lässt sich nicht eintragen. Ein Sprung nach unten, nachdem alle Sätze am oberen Ende waren, ist fast sicher das neue, schwerere Band
    if (status === 'down' && kraft && range && own.length && bandEx(e.name)) { const old = prev.sets.filter((s) => !s.drop), top = Math.min(...old.map((s) => s.reps || 0)); if (top >= range.hi && !maxKg(old) && !maxKg(own) && own.every((s) => s.reps <= top * 0.8)) status = 'same'; }
    const zr = mode === 'zeit' && parseRangeSec(e.target && e.target.reps);
    if (status === 'down' && zr && v >= zr.hi) status = 'same'; // Zeitziel erreicht, länger ist nicht nötig
    // Nach mindestens drei Wochen ohne diese Übung plant die App selbst leichter, das ist kein Rückschritt
    if (status === 'down' || status === 'plan') { const seen = S.workouts.find((x) => earlier(x) && (x.exercises || []).some((y) => sameKey(y.name) === sameKey(e.name))); if (seen && w.startedAt - seen.startedAt >= BREAK_DAYS * DAY) status = 'back'; }
    const sport = !!sportOf(e.name), stretch = isStretch(e.name) && !sport; if (stretch || sport) status = 'done'; // beim Dehnen und bei anderem Sport gibt es kein Besser oder Schlechter
    if (cutOff && status === 'down' && own.length < ((e.target || {}).sets || 0) / 2) status = 'short'; // ein einzelner Satz sagt nichts über die Kraft
    if (light) status = 'deload'; // leichter ist hier gewollt, also kein Vergleich
    const pr = !light && !locker && !stretch && !sport && !short && !warm && !ring && v > 0 && best > 0 && (lb ? v < best * 0.995 && !near(best) : v > best + 0.05);
    const planned = e.target && e.target.sets ? e.target.sets : own.length;
    const below = range && !w.deload ? own.filter((s, i) => s.reps < least(i)).length : 0;
    let effort = null;
    if (avgRpe != null && tr != null && !w.deload) { const dd = avgRpe - tr; effort = dd >= 1 ? 'hard' : dd <= -1.5 && !locker && !below ? 'easy' : 'ok'; }
    const pex = planDay && planDay.exercises.find((x) => sameKey(x.name) === sameKey(e.name)), still = !!pex && kept(pex, p); // so lassen: kein Rat zum Gewicht, kein Stillstand
    if (still || sport) effort = null;
    let next = isLatest && pex && !sport ? suggestion(Object.assign({}, pex, { rpe: targetRpe(pex, p, nextPos) }), p, nextPos) : null;
    const held = stretch && !!zr && v >= zr.hi; if (held) next = null; // Zeit geschafft: ein gemeinsamer Hinweis unten reicht
    // Heute getauscht oder dazugenommen: Einen Vorschlag für nächstes Mal zeigt die App hier nicht, der Rat richtet sich trotzdem danach
    const goal = str((e.target || {}).reps), hint = isLatest && !pex && kraft && !sport && goal ? suggestion({ name: e.name, mode, sets: (e.target || {}).sets || own.length, reps: goal, rpe: tr }, p, nextPos) : null;
    const stall = isLatest && !w.deload && !ring && !still && !cutOff && (kraft || carry) && !pr && status !== 'up' && status !== 'kg' ? stallInfo(e.name, mode, w.startedAt) : 0;
    // Mehr als das Doppelte des bisherigen Höchstgewichts ist fast immer ein Tippfehler oder das falsche Konto
    const topKg = (sets) => Math.max(0, ...sets.map((s) => s.weight || 0)), wasKg = (kraft || carry) && !M.help ? Math.max(0, ...S.workouts.filter(earlier).flatMap((x) => (x.exercises || []).filter((y) => sameKey(y.name) === sameKey(e.name)).map((y) => topKg(y.sets || [])))) : 0;
    const odd = wasKg > 0 && topKg(e.sets) > Math.max(wasKg * 2, wasKg + 15) ? `${fmt(topKg(e.sets), 2)} kg, vorher höchstens ${fmt(wasKg, 2)} kg.` : '';
    return { name: e.name, odd, stretch, sport, held, mode, sets: e.sets, done: own.length, prev, v, status, pr, planned, below, avgRpe, tr, effort, next, hint, range, locker, carry, stall, ring, lap: inLap(e.name), warm, perSet,
      max: kraft ? shownMax(e.sets, e.name, w.startedAt) : 0, sides: /pro seite/i.test(`${SIDE_NOTE[e.name] || ''} ${goal}`) };
  });
  const prevSame = S.workouts.find((x) => earlier(x) && x.dayId && x.dayId === w.dayId && !x.deload && (x.exercises || []).length);
  // Vergleichen lässt sich das Volumen nur, wenn es im Großen und Ganzen dasselbe Training war: ähnlich viele Sätze und zur Hälfte dieselben Übungen
  const namesOf = (x) => new Set((x.exercises || []).map((e) => sameKey(e.name))), na = namesOf(w), nb = prevSame ? namesOf(prevSame) : na, oldDid = prevSame ? doneOf(prevSame) : 0;
  const fair = !!prevSame && [...na].filter((n) => nb.has(n)).length * 2 >= Math.max(na.size, nb.size) && Math.min(did, oldDid) >= Math.max(did, oldDid) * 0.7;
  const vol = workoutStats(w).vol, pvol = fair ? workoutStats(prevSame).vol : 0;
  const main = rows.some((r) => !r.warm) ? rows.filter((r) => !r.warm) : rows, count = (...k) => main.filter((r) => k.includes(r.status)).length; // Ein- und Auslaufen zählen im Ergebnis nicht mit
  const ups = count('up', 'kg', 'level'), downs = count('down'), light = count('plan'), back = count('back'), prs = rows.filter((r) => r.pr).length, compared = main.length - count('new', 'none', 'done', 'short'), soft = count('done') > main.length / 2;
  const tough = !w.deload && downs >= 2 && downs > ups; if (weak) return tough;
  const run = tough && rows.some((r) => r.mode === 'kraft') ? weakRun(w) : 0;
  // Längster Lauf bisher, ab dem vierten Lauf. Was jemand schon vor der App gelaufen ist, steht im Profil
  const km = runDist(w), older = S.workouts.filter((x) => earlier(x) && runDist(x) > 0).map(runDist), far = Math.max(0, +(S.profile || {}).run || 0) * 1000, longest = !w.deload && km >= 1000 && older.length >= 3 && km > Math.max(far, ...older) * 1.01 ? km : 0;
  // Zirkel und Läufe mit Stationen: dieselbe Arbeit in weniger Zeit
  const setsOf = (x) => workoutStats(x).sets, time = raced && !w.deload && fair && w.duration && prevSame.duration && Math.abs(setsOf(w) - setsOf(prevSame)) <= 1 && (!pvol || vol >= pvol * 0.95) ? { now: w.duration, old: prevSame.duration } : null, saved = time ? Math.round((time.old - time.now) / 60) : 0;
  // Das wievielte Training dieser Woche (nth) und seit der letzten langen Pause (since, 0 = keine Pause). Dieselbe Überschrift zweimal hintereinander liest niemand
  const older2 = S.workouts.filter(earlier), nth = w.week ? older2.filter((x) => x.planId === w.planId && x.week === w.week && (x.cycle || 1) === (w.cycle || 1)).length + 1 : 1;
  let since = 1, from = w.startedAt; while (since <= older2.length && from - older2[since - 1].startedAt < BREAK_DAYS * DAY) { from = older2[since - 1].startedAt; since++; } if (since > older2.length) since = 0;
  let headline;
  if (run >= 3) headline = `${run >= 5 ? 'Seit mindestens fünf Trainings' : run === 4 ? 'Seit vier Trainings' : 'Seit drei Trainings'} geht es bergab.`;
  else if (w.deload && nth > 1) headline = `Leichte Woche, Training ${nth}: geschafft. Erhol dich gut.`;
  else if (w.deload) headline = p && noLift(p) ? 'Leichte Einheit erledigt. Nach dieser Woche geht es normal weiter.' : 'Deload-Training erledigt. Nach dieser Woche trainierst du wieder normal.';
  else if (w.easy) headline = nth > 1 ? `Ruhige Woche, Training ${nth}: Dein Stand bleibt erhalten.` : 'Ruhige Woche: So hältst du deinen Stand.';
  else if (longest) headline = `Dein bisher längster Lauf: ${fmtDist(longest)}!`;
  else if (saved >= 1 && time.now < time.old * 0.97) headline = `Stark: ${nOf(saved, 'Minute', 'Minuten')} schneller als letztes Mal.`;
  else if (count('level')) headline = 'Nächste Stufe geschafft: Beim nächsten Mal läufst du länger am Stück.';
  else if (cutOff && !prs && !ups) headline = 'Kurz, aber gemacht. Jeder Satz zählt.';
  else if (count('short') && !ups && !prs) headline = 'Training gespeichert. Kürzer als geplant zählt auch.';
  else if (soft && !prs && !ups) headline = rows.some((r) => r.stretch) ? 'Erledigt. Beim Dehnen zählt vor allem, dass du dranbleibst.' : 'Eingetragen. Das zählt bei der Erholung mit.';
  else if (!compared) headline = main.some((r) => r.prev) ? 'Training gespeichert.' : 'Training gespeichert. Ab dem nächsten Mal siehst du hier den Vergleich.';
  else if (prs) headline = prs === 1 ? 'Stark: ein neuer Bestwert!' : `Stark: ${prs} neue Bestwerte!`;
  else if (ups >= Math.ceil(compared / 2)) headline = compared === 1 ? 'Gutes Training: besser als letztes Mal.' : `Gutes Training: bei ${ups} von ${compared} Übungen besser.`;
  else if (back && back >= downs) headline = !since ? 'Training gespeichert. Mit Übungen, die du länger nicht hattest, geht es schnell wieder aufwärts.' : since === 1 ? 'Guter Wiedereinstieg. Nach einer Pause kommt die Kraft meist schnell zurück.' : `Training ${since} nach der Pause: Du kommst wieder rein.`;
  else if (light >= 2 && light >= downs) headline = nth > 1 ? 'Wieder genau nach Plan. In den nächsten Wochen wird es Schritt für Schritt schwerer.' : 'Genau nach Plan: Diese Woche ist absichtlich etwas leichter.';
  else if (downs >= 2 && downs > ups) headline = 'Diesmal ging weniger als sonst. Achte auf Schlaf, Essen und genug Pause.';
  else headline = 'Solides Training: Leistung gehalten.';
  // „etwa 5 statt 3 im Tank“: gerundet wie das Ziel, denn eintragen kann man nur ganze Zahlen
  const tips = [], said = [], much = (r) => { const k = r.tr * 2 % 2 ? 2 : 1, v = Math.round(r.avgRpe * k) / k; return rir && r.mode === 'kraft' ? `(etwa ${fmt(10 - v)} statt ${fmt(10 - r.tr)} im Tank)` : `(RPE etwa ${fmt(v)} statt ${fmt(r.tr)})`; };
  // Ein Hinweis pro Übung. Was er fürs nächste Mal rät, kommt immer aus demselben Vorschlag, der oben bei der Übung steht
  rows.forEach((r) => {
    const nx = r.next || r.hint, n = nx && !nx.deload && 'lastReps' in nx ? nx : null, kraft = r.mode === 'kraft', t = [], free = isLatest && !nextDeload && !nx, kg = r.sets.some((s) => s.weight > 0), softer = kg ? '' : variantOf(r.name, -1); let eff = '';
    const nw = n ? n.weight || 0 : 0, pw = n ? n.prev || 0 : 0;
    const dir = !n ? '' : nw !== pw ? ((n.help ? nw < pw : nw > pw) ? 'more' : 'less') : n.reps > n.lastReps ? 'reps' : n.reps < n.lastReps ? 'fewer' : 'same';
    if (r.effort === 'easy') {
      eff = 'Es war leichter als geplant';
      if (kraft) t.push({ more: `Nächstes Mal gibt es deshalb ${n && n.help ? 'weniger Hilfe' : 'mehr Gewicht'}.`, reps: 'Nächstes Mal sind mehr Wiederholungen dran.' }[dir] || (free ? 'Nimm beim nächsten Mal etwas mehr.' : ''));
      else if (r.carry) t.push(r.next && r.next.weight > r.next.prev ? 'Nächstes Mal gibt es deshalb mehr Gewicht.' : '');
      else if (r.mode === 'strecke' && !nextDeload && !(r.next && r.next.reason)) t.push('Nächstes Mal darfst du etwas schneller sein.');
    }
    if (r.effort === 'hard') {
      eff = 'Du warst näher am Limit als geplant';
      if (r.locker) t.push('Mach solche Einheiten bewusst langsamer, locker soll locker bleiben.');
      else if (kraft) t.push({ less: `Nächstes Mal ${n && n.help ? 'gibt es mehr Hilfe' : 'wird es etwas leichter'}.`, fewer: `${n && n.band ? 'Mit dem neuen Band' : 'Nächstes Mal'} reichen ${n ? (n.sets ? n.sets.map((x) => x.r).join('/') : n.reps) : ''} Wiederholungen.`, same: 'Nächstes Mal dasselbe noch einmal, mit etwas mehr im Tank.' }[dir] || (free && kg ? 'Nimm beim nächsten Mal etwas weniger.' : ''));
      else if (r.carry) t.push(!r.next || r.next.deload ? '' : r.next.weight < r.next.prev ? 'Nächstes Mal wird es etwas leichter.' : 'Nächstes Mal bleibt das Gewicht gleich.');
      else if (r.mode === 'strecke' && !nextDeload && !(r.next && r.next.reason)) t.push('Nächstes Mal das Tempo halten, nicht steigern.');
    }
    if (r.below && (dir === 'less' || !n)) t.push(`${r.below === 1 ? '1 Satz lag' : `${r.below} Sätze lagen`} unter ${r.perSet ? `deinem Ziel (${r.perSet.join('/')})` : `${r.range.lo} Wiederholungen`}.${r.effort === 'hard' ? '' : dir === 'less' ? ' Nächstes Mal wird es etwas leichter.' : free && kg ? ' Nimm beim nächsten Mal etwas weniger.' : softer ? ` Mit „${softer}“ geht es leichter.` : ''}`);
    if (r.done < r.planned && !w.deload && !r.lap && !cutOff) t.push(`${r.done} von ${r.planned} ${r.mode === 'strecke' && !r.carry ? 'Abschnitten' : 'Sätzen'} gemacht.`);
    if (eff || t.length) said.push({ r, eff, rest: t.filter(Boolean).join(' ') });
  });
  // Ab drei Übungen mit demselben Rat steht er nur einmal da
  said.forEach((x, i) => {
    const same = said.filter((y) => y.eff === x.eff && y.rest === x.rest), l = same.map((y) => y.r.name);
    if (same.length < 3) { tips.push(`${x.r.name}: ${x.eff ? `${x.eff} ${much(x.r)}. ` : ''}${x.rest}`.trim()); return; }
    if (same[0] !== x) return;
    tips.push(`${l.slice(0, l.length > 4 ? 3 : 4).join(', ')}${l.length > 4 ? ` und ${l.length - 3} weitere` : ''}: ${x.eff ? x.eff + '. ' : ''}${x.rest}${x.eff && same.every((y) => !y.r.prev) ? ' Beim ersten Mal ist das normal, sein Gewicht kennt da noch niemand.' : ''}`.trim());
  });
  // Zirkel: Runden statt Sätze, und einmal für alle
  const laps = rows.filter((r) => r.lap), gone = outOf(w), lapN = laps.map((r) => r.done).concat(gone.filter(([n]) => inLap(n)).map(() => 0)), rounds = laps.length ? Math.max(...laps.map((r) => r.planned)) : 0;
  if (laps.length && !w.deload && Math.min(...lapN) < rounds) tips.push(Math.min(...lapN) === Math.max(...lapN) ? `${lapN[0]} von ${nOf(rounds, 'Runde', 'Runden')} gemacht.` : `Runde ${Math.max(...lapN)} von ${rounds} nicht ganz fertig gemacht.`);
  else if (cutOff && !(S.ui.half && S.ui.half.id === w.id)) tips.push(`${did} von ${due} Sätzen gemacht.`);
  if (gone.length && !cutOff && !laps.length) tips.push(`Ausgelassen: ${gone.map(([n]) => n).join(', ')}.`);
  // Stillstand: ein Hinweis für alle betroffenen Übungen zusammen, jede wird nur alle vier Trainings genannt
  const stuck = rows.filter((r) => r.stall);
  if (stuck.length) tips.push(`${stuck.map((r) => r.name).join(', ')}: seit ${stuck.length > 1 ? 'mindestens ' : ''}${Math.min(...stuck.map((r) => r.stall))} Trainings kein Fortschritt. Das hilft oft: mehr Schlaf, genug Essen, ein Satz mehr oder für ein paar Wochen eine ähnliche Übung.`);
  if (longest && longest > Math.max(far, ...older) * 1.2) tips.push('So viel weiter auf einmal ist viel für Sehnen und Knochen. Gönn dir jetzt ein paar ruhige Tage.');
  // Leichte Woche bis ans Limit: Dann bringt sie nichts
  const hot = w.deload ? rows.filter((r) => r.mode === 'kraft' && r.avgRpe != null) : [];
  if (hot.length && hot.reduce((a, r) => a + r.avgRpe, 0) / hot.length >= 8.5) tips.push('Diese Woche ist zum Erholen da, und du warst fast am Limit. Nimm in den übrigen Trainings weniger Gewicht, sonst bringt die leichte Woche nichts.');
  const pulls = rows.filter((r) => r.stretch);
  if (pulls.length && pulls.every((r) => r.held) && !w.deload) tips.push(`Dehnen: ${REACH}`);
  if (!rows.some((r) => r.avgRpe != null) && rows.filter((r) => !r.stretch && !r.sport).length * 2 >= rows.length && rows.some((r) => !r.stretch && !r.sport) && !w.deload) tips.push(`Trag pro Satz auch ${rir && rows.some((r) => r.mode === 'kraft') ? 'RIR ein, also wie viele Wiederholungen noch gegangen wären' : 'RPE ein, also wie anstrengend es war'}. Dann werden die Vorschläge genauer.`);
  return { rows, vol, pvol, headline, tips, p, nextDeload, light: light + back, ups, downs, time, run, did, due };
}
const TREND = { level: ['up', '↑ Nächste Stufe'], short: ['same', 'Kürzer als geplant'], up: ['up', '↑ Besser'], kg: ['up', '↑ Mehr Gewicht'], same: ['same', '= Gehalten'], down: ['down', '↓ Weniger'], plan: ['same', 'Geplant leichter'], back: ['same', 'Nach der Pause'], new: ['new', 'Neu'], deload: ['same', 'Deload'], done: ['same', 'Erledigt'] };
/* Geschätzte Maximalkraft nur mit eingetragenem Gewicht und bis 12 Wiederholungen. Bei Klimmzügen und Dips steckt der Körper mit drin */
const metricText = (r) => !r.v || r.carry || (r.ring && r.mode === 'kraft') ? '' : r.mode === 'strecke' ? (r.sets.every((s) => s.dist >= (paceBase(r.name) === 100 ? 50 : 200)) ? `Ø ${fmtPace(paceOf(r.sets), r.name)}` : '') : r.mode === 'zeit' || isBall(r.name) ? '' : !r.sets.some((s) => s.weight > 0) || Math.min(...r.sets.map((s) => (s.drop ? 99 : s.reps || 99))) > 12 ? (r.pr ? `bester Satz bisher: ${kgText(topSet(r.sets, r.name), r.name)}` : '')
  : `≈\u00a0${fmt(r.max, 0)}\u00a0kg Maximalkraft${bodyShare(r.name) ? ' mit Körpergewicht' : ''}`;
/* Mehrere zähe Trainings hintereinander: Gründe nennen und die leichte Woche anbieten */
function weakBox(A) {
  const e = S.workouts[0] && S.workouts[0].id === S.ui.feedbackId ? earlyDeload(A.p) : null, cut = goalAim(goals()) === 'abnehmen';
  return `<section class="panel recov"><div class="recov-head">${svgI('info', 18)}<h3>Das hat meist einen einfachen Grund</h3></div>
    <p class="small">${cut ? 'Du nimmst gerade ab, da fehlt schnell Energie. Iss etwas mehr, vor allem an Trainingstagen, und schlaf genug.' : 'Oft fehlen Schlaf oder Essen, oder es war einfach viel los. Iss genug und schlaf dich aus.'}${e ? ' Du kannst auch die leichte Woche vorziehen.' : ''}</p>
    ${e ? `<div class="btn-row"><button class="btn" type="button" data-act="deload-now" data-plan="${esc(A.p.id)}">Deload vorziehen</button>${termBtn('deload', 'Was ist das?')}</div>` : ''}</section>`;
}
/* Die Begründungen sind für den Tag geschrieben, an dem man trainiert („Heute etwas länger als letztes Mal“). In der Auswertung vom selben Tag ist „letztes Mal“ aber noch heute */
const LATER = { Heute: 'Nächstes Mal', heute: 'nächstes Mal', 'Ab heute': 'Ab dem nächsten Mal', 'Letztes Mal': 'Heute', 'letztes Mal': 'heute', 'Beim letzten Mal': 'Heute', 'beim letzten Mal': 'heute', 'vom letzten Mal': 'von heute' };
const laterWhy = (t) => t.replace(/Ab heute|[Bb]eim letzten Mal|vom letzten Mal|[Ll]etztes Mal|[Hh]eute/g, (x, at) => (x === 'Heute' && !at ? 'Dann' : LATER[x]));
function viewFeedback() {
  const w = S.workouts.find((x) => x.id === S.ui.feedbackId);
  if (!w) { S.view = 'verlauf'; return viewHistory(); }
  const A = analyzeWorkout(w), st = workoutStats(w);
  const dv = A.pvol ? Math.round(((A.vol - A.pvol) / A.pvol) * 100) : null;
  const cw = S.ui.coach && S.ui.coach.id === w.id ? S.ui.coach : null;
  const endurance = A.p && ['hyrox', 'ausdauer'].includes(A.p.type);
  const today = dayKey(w.startedAt) === dayKey(Date.now()), reps = w.exercises.reduce((a, e) => a + e.sets.reduce((x, y) => x + (y.reps || 0), 0), 0), bodyMoves = A.rows.some((r) => r.mode === 'kraft' && bodyShare(r.name));
  const holdMin = Math.min(minutesOf(w) || Infinity, Math.round(A.rows.reduce((a, r) => a + r.sets.reduce((x, y) => x + (r.mode === 'zeit' ? y.sec || 0 : 0), 0) * (r.sides ? 2 : 1), 0) / 60)); // pro Seite: beide Seiten zählen. Nie mehr als das ganze Training, wenn jemand erst hinterher abhakt
  const showVol = st.vol && !(endurance && st.dist >= 1000), third = showVol ? `<div class="tile"><b>${st.vol >= 10000 ? fmt(st.vol / 1000, 1) + ' t' : fmt(st.vol, 0)}</b><span>Volumen${st.vol >= 10000 ? '' : ' (kg)'}</span>${w.deload ? '<span class="muted" style="display:block">Deload: weniger ist gewollt</span>' : dv != null ? `<span class="${dv >= 0 ? 'pos' : A.light || A.ups >= A.downs ? 'muted' : 'neg'}" style="display:block">${dv > 0 ? '+' : dv < 0 ? '−' : '±'}${Math.abs(dv)} % zu letztem Mal</span>` : ''}</div>`
    : st.dist ? `<div class="tile"><b>${fmt(st.dist / 1000, 1)}</b><span>Kilometer</span></div>`
    : reps && holdMin < 3 ? `<div class="tile"><b>${fmt(reps, 0)}</b><span>${reps === 1 ? 'Wieder\u00adholung' : 'Wieder\u00adholungen'}</span></div>`
    : `<div class="tile"><b>${holdMin}</b><span>${holdMin === 1 ? 'Minute' : 'Minuten'} aktiv</span></div>`;
  const calmWk = !!(A.p && noLift(A.p)), label = (r) => (r.status === 'deload' && (calmWk || w.easy) ? 'Leichte Woche' : TREND[r.status][1]);
  return `${flash()}
  <section class="hero"><p class="eyebrow">${esc(w.dayName)} · ${esc(dayFull(w.startedAt))}</p><h2>${esc(A.headline)}</h2></section>
  <div class="tiles">
    <div class="tile"><b>${minutesOf(w) || '–'}</b><span>${minutesOf(w) === 1 ? 'Minute' : 'Minuten'}</span>${A.time ? `<span class="${A.time.now <= A.time.old ? 'pos' : 'muted'}" style="display:block">letztes Mal ${Math.round(A.time.old / 60)}</span>` : ''}</div>
    <div class="tile"><b>${st.sets}</b><span>${st.sets === 1 ? 'Satz' : 'Sätze'}</span></div>
    ${third}
  </div>
  ${showVol && bodyMoves ? '<p class="small muted">Beim Volumen zählt dein Körpergewicht nicht mit.</p>' : ''}
  ${halfBox(w)}${S.workouts.length === 1 && w.exercises.some((e) => (e.mode || 'kraft') !== 'strecke' && !isStretch(e.name)) ? `<p class="small">In den nächsten Tagen kommt vielleicht Muskelkater. Das ist am Anfang normal. ${termBtn('muskelkater', 'Was du dann tun kannst')}</p>` : ''}
  <section class="stack">
    ${A.rows.map((r) => `
    <article class="fb-ex">
      <div class="fb-head"><h3>${esc(r.name)}</h3>${TREND[r.status] ? `<span class="trend ${TREND[r.status][0]}">${label(r)}</span>` : ''}${r.pr ? '<span class="trend pr">Bestwert</span>' : ''}</div>
      <p class="small num"><strong>${today ? 'Heute' : dateShort(w.startedAt)}:</strong> ${esc(setsText(r.sets, r.mode))}${!w.deload && metricText(r) ? ` <span class="muted">(${esc(metricText(r))})</span>` : ''}</p>
      ${r.odd ? `<div class="w-ask"><p>${esc(r.odd)} Stimmt das?</p><button class="btn" type="button" data-act="hist-fix" data-id="${w.id}">Nein, ändern</button></div>` : ''}
      ${r.prev ? `<p class="small muted num">${w.deload ? (calmWk ? 'Davor' : 'Vor dem Deload') : today ? 'Letztes Mal' : 'Davor'} (${dateShort(r.prev.date)}): ${esc(setsText(r.prev.sets, r.prev.mode))}</p>` : ''}
      ${r.next && sugText(r.next, r.mode) ? `<p class="fb-next num"><strong>${w.deload ? (calmWk ? 'Danach' : 'Nach dem Deload') : A.nextDeload ? (calmWk ? 'Nächstes Mal (leichte Woche)' : 'Nächstes Mal (Deload)') : 'Nächstes Mal'}: ${esc(sugText(r.next, r.mode))}${/^[\d, ]+$/.test(sugText(r.next, r.mode)) ? ' Wdh.' : ''}</strong>${r.next.reason ? `<span>${esc(today ? laterWhy(r.next.reason) : r.next.reason)}</span>` : ''}</p>` : ''}
    </article>`).join('')}
    ${!w.deload && A.rows.some((r) => /Maximalkraft/.test(metricText(r))) ? `<p class="small">${termBtn('maximalkraft', 'Was ist die geschätzte Maximalkraft?')}</p>` : ''}
  </section>
  ${A.run >= 3 ? weakBox(A) : ''}
  ${A.tips.length ? `<section class="panel"><h3>Hinweise</h3><ul class="fb-tips">${A.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  <section class="panel"><label class="field">Notiz zum Training<textarea id="w-note" rows="2" maxlength="300" placeholder="z. B. schlecht geschlafen, Schulter hat gezwickt" data-bind="wnote" data-id="${esc(w.id)}">${esc(w.note || '')}</textarea></label></section>
  ${claudeOn() || w.coach ? `<section class="panel">
    <h3>Feedback von Claude</h3>
    ${w.coach ? `<p>${esc(w.coach.summary)}</p>${w.coach.tips && w.coach.tips.length ? `<ul class="fb-tips">${w.coach.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`
      : '<p class="small muted">Claude schaut sich das Training im Vergleich zum Plan und zum letzten Mal an und gibt dir konkrete Tipps.</p>'}
    ${cw && cw.error ? `<p class="err">${esc(cw.error)}</p>` : ''}
    <button class="btn" type="button" data-act="coach-run" data-id="${w.id}" style="justify-self:start" ${cw && cw.running ? 'disabled' : ''}>${cw && cw.running ? 'Warte auf Claude …' : w.coach ? 'Neues Feedback holen' : 'Feedback von Claude holen'}</button>
  </section>` : ''}
  <div class="btn-row"><button class="btn primary" type="button" data-act="go" data-to="start">Fertig</button><button class="btn" type="button" data-act="go" data-to="fortschritt">Fortschritt ansehen</button></div>`;
}
async function runCoach(id) {
  const w = S.workouts.find((x) => x.id === id); if (!w) return;
  const A = analyzeWorkout(w), p = A.p, rir = usesRir(w);
  const r = p ? weekRir(p, w.week, w.cycle || 1) : null, ph = p ? phaseOf(p, w.week, w.cycle || 1) : null;
  const lab = (v, mode) => (rir && mode === 'kraft' ? 'RIR ' + fmt(10 - v) : 'RPE ' + fmt(v));
  const tgt = (name) => { const e = w.exercises.find((x) => x.name === name); return e && e.target ? e.target.reps : '?'; };
  const lines = A.rows.map((row) => `- ${row.name} (Ziel ${row.planned} × ${tgt(row.name)}${row.tr != null ? ', ' + lab(row.tr, row.mode) : ''}): heute ${setsText(row.sets, row.mode)}${row.avgRpe != null ? ' (Ø ' + lab(row.avgRpe, row.mode) + ')' : ''}; letztes Mal ${row.prev ? setsText(row.prev.sets, row.prev.mode) : 'keine Daten'}${ASSISTED.test(row.name) ? ' (kg = Hilfe der Maschine, weniger ist schwerer)' : ''}`);
  const prompt = [
    `Du bist mein Coach (${p ? typeOf(p.type).label : 'Training'}). Gib mir ein kurzes, ehrliches Feedback zu meiner heutigen Einheit. Ich bin ${labelOf(LEVELS, p ? levelFor(p.type) : liftLevel())}.`,
    `Einheit: ${w.dayName}, ${minutesOf(w) ? minutesOf(w) + ' Minuten' : 'Dauer unbekannt'}.` + (w.week ? ` Zyklus ${w.cycle || 1}, Woche ${w.week}` + (ph ? ` (${ph.name})` : '') + (r ? (r.deload ? ', Deload-Woche' : `, Ziel ${r.label} Wiederholungen im Tank`) : '') + '.' : ''),
    ...(w.deload ? ['Das war eine geplante Deload-Einheit: weniger Gewicht, Sätze und Wiederholungen sind gewollt und kein Leistungsverlust. Bewerte sie nicht als Rückschritt. Die Tipps sollen für Erholung und die Woche danach sein.'] : []),
    'Format: Gewicht in kg × Wiederholungen, Zeiten in m:ss, Strecken in m oder km.',
    ...lines,
    '',
    'Antworte nur mit JSON: {"summary":"2 bis 3 Sätze Gesamteinschätzung","tips":["2 bis 4 konkrete Tipps für die nächste Einheit, je ein Satz"]}'
  ].join('\n');
  S.ui.coach = { id, running: true, error: null }; render();
  try {
    const res = await AI.json(prompt);
    const summary = str(res && res.summary), tips = Array.isArray(res && res.tips) ? res.tips.map(str).filter(Boolean).slice(0, 5) : [];
    if (!summary) throw { message: 'Die Antwort ließ sich nicht lesen. Versuch es noch einmal.' };
    w.coach = { summary, tips, at: Date.now() }; save();
    S.ui.coach = null;
  } catch (e) { const m = aiErr(e); S.ui.coach = m ? { id, running: false, error: m } : null; }
  render();
}

/* ---------- charts & progress ---------- */
/* Glatte Zahlen für die Hilfslinien. min = kleinster Schritt, den die Beschriftung noch unterscheiden kann, time = Sekunden */
function niceAxis(lo, hi, min, time) {
  const steps = time ? [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600] : [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000], want = Math.max(hi - lo, min * 2) / 3.2;
  const st = steps.find((s) => s >= want && s >= min) || steps[steps.length - 1], a = Math.max(0, Math.floor((lo - st * 0.15) / st)), b = Math.ceil((hi + st * 0.15) / st);
  return Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * st).toFixed(4));
}
function lineChart(pts, fy, label, min, time) {
  fy = fy || ((v) => fmt(v, 0));
  const W = 380, H = 190, pl = 44, pr = 58, pt = 14, pb = 26;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const ticks = niceAxis(Math.min(...ys), Math.max(...ys), min || 1, time), y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const sx = (x) => pl + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W - pl - pr);
  const sy = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${sx(pts[pts.length - 1].x).toFixed(1)},${sy(y0)} L${sx(pts[0].x).toFixed(1)},${sy(y0)} Z`;
  const last = pts[pts.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || 'Verlauf')}">
    ${ticks.map((t) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${sy(t)}" y2="${sy(t)}"/><text class="axis-t" x="${pl - 8}" y="${sy(t) + 4}" text-anchor="end">${esc(fy(t))}</text>`).join('')}
    <path class="area" d="${area}"/><path class="line" d="${line}"/>
    ${pts.map((p, i) => `<circle class="dot ${i === pts.length - 1 ? 'end' : ''}" cx="${sx(p.x)}" cy="${sy(p.y)}" r="${i === pts.length - 1 ? 5 : 3.5}"/>`).join('')}
    <text class="val-t" x="${sx(last.x) + 9}" y="${sy(last.y) + 4}">${esc(fy(last.y))}</text>
    <text class="axis-t" x="${pl}" y="${H - 8}">${dateShort(x0)}</text>
    <text class="axis-t" x="${W - pr}" y="${H - 8}" text-anchor="end">${dateShort(x1)}</text>
  </svg>`;
}
function barChart(bars, fv, label, goal) {
  const W = 380, H = 160, pl = 4, pr = goal ? 34 : 4, pt = 20, pb = 24;
  const max = Math.max(1, goal ? goal * 1.2 : 0, ...bars.map((b) => b.v));
  const bw = (W - pl - pr) / bars.length;
  const sy = (y) => pt + (1 - y / max) * (H - pt - pb);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <line class="grid" x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}"/>
    ${bars.map((b, i) => {
      const y = b.v ? sy(b.v) : H - pb - 3, h = H - pb - y;
      const x = pl + i * bw + bw * 0.18, bwi = bw * 0.64;
      return `<rect class="bar ${b.cls || ''} ${b.v ? '' : 'empty'}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bwi.toFixed(1)}" height="${Math.max(3, h).toFixed(1)}" rx="3"/>
        ${b.v && fv ? `<text class="val-t" x="${(x + bwi / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle">${esc(fv(b.v))}</text>` : ''}
        <text class="axis-t" x="${(x + bwi / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle">${esc(b.label)}</text>`;
    }).join('')}
    ${goal ? `<line class="goal-line" x1="${pl}" x2="${W - pr}" y1="${sy(goal).toFixed(1)}" y2="${sy(goal).toFixed(1)}"/><text class="axis-t" x="${W - pr + 6}" y="${(sy(goal) + 4).toFixed(1)}">Ziel</text>` : ''}
  </svg>`;
}
function viewProgress() {
  if (!S.workouts.length) {
    const eat = Object.values(S.nut.days || {}).filter((d) => d && (d.entries || []).length).length;
    return `${flash()}<section class="hero"><h2>${eat || S.body.length ? 'Noch kein Training eingetragen' : 'Noch keine Daten'}</h2></section>
    <div class="panel empty"><p>Nach deinem ersten Training siehst du hier, wie viel du pro Woche schaffst, deine Serie und wie sich jede Übung entwickelt.</p></div>
    <section class="panel links">${eat ? rowLink('apple', 'Ernährung', `${nOf(eat, 'Tag', 'Tage')} eingetragen`, 'ernaehrung') : ''}${rowLink('body', 'Körper', 'Gewicht, Umfänge', 'koerper')}</section>`;
  }
  const now = weekStart(Date.now());
  const weeks = Array.from({ length: 8 }, (_, i) => ({ k: weekShift(now, i - 7), v: 0, d: 0, r: 0, n: 0 }));
  S.workouts.forEach((w) => { const wk = weeks.find((x) => x.k === weekStart(w.startedAt)); if (wk) { const st = workoutStats(w), r = runDist(w); wk.v += st.vol; wk.r += r; wk.d += Math.max(0, st.dist - r); wk.n++; } });
  const far = S.workouts.reduce((b, w) => (runDist(w) > (b ? runDist(b) : 0) ? w : b), null);
  const weekSet = new Set(S.workouts.map((w) => weekStart(w.startedAt)));
  let streak = 0, k = weekSet.has(now) ? now : weekShift(now, -1);
  while (weekSet.has(k)) { streak++; k = weekShift(k, -1); }
  const tired = fatigueNow().f, nt = MUSCLES.filter((m) => fatigueState(tired[m.id] || 0) === 'tired').length, last = S.workouts[0];
  const anyVol = weeks.some((w) => w.v), anyRun = weeks.some((w) => w.r), anyDist = weeks.some((w) => w.d);
  return `${flash()}
  <div class="tiles">
    ${weeks[7].n ? `<div class="tile"><b>${weeks[7].n}</b><span>${weeks[7].n === 1 ? 'Training' : 'Trainings'} diese Woche</span></div>` : `<div class="tile"><b>${dateShort(last.startedAt)}</b><span>letztes Training</span></div>`}
    ${streak ? `<div class="tile"><b>${streak}</b><span>${streak === 1 ? 'Woche' : 'Wochen'} in Folge</span></div>` : `<div class="tile"><b>${weekSet.size}</b><span>${weekSet.size === 1 ? 'Woche' : 'Wochen'} trainiert</span></div>`}
    <div class="tile"><b>${S.workouts.length}</b><span>${S.workouts.length === 1 ? 'Training' : 'Trainings'} gesamt</span></div>
  </div>
  ${anyVol ? `<section class="panel"><div class="section-head"><h3>Volumen pro Woche</h3><span class="small muted">kg × Wdh.</span></div>${barChart(weeks.map((w, i) => ({ v: w.v, label: 'KW ' + isoWeek(w.k), cls: i === 7 ? 'now' : '' })), (v) => (v >= 1000 ? fmt(v / 1000) + ' t' : fmt(v, 0)), 'Trainingsvolumen pro Woche')}</section>` : ''}
  ${anyRun ? `<section class="panel"><div class="section-head"><h3>Laufen pro Woche</h3><span class="small muted">km</span></div>${barChart(weeks.map((w, i) => ({ v: w.r / 1000, label: 'KW ' + isoWeek(w.k), cls: i === 7 ? 'now' : '' })), (v) => fmt(v, 1), 'Laufen pro Woche')}${far ? `<p class="small muted num">Längster Lauf: ${fmtDist(runDist(far))} am ${dateShort(far.startedAt)}</p>` : ''}</section>` : ''}
  ${anyDist ? `<section class="panel"><div class="section-head"><h3>${anyRun ? 'Andere Strecke pro Woche' : 'Strecke pro Woche'}</h3><span class="small muted">km</span></div>${barChart(weeks.map((w, i) => ({ v: w.d / 1000, label: 'KW ' + isoWeek(w.k), cls: i === 7 ? 'now' : '' })), (v) => fmt(v, 1), 'Strecke pro Woche')}</section>` : ''}
  ${bodyCard()}
  <section class="panel links">
    ${rowLink('cal', 'Verlauf', `zuletzt ${dayFull(last.startedAt)}`, 'verlauf')}
    ${rowLink('trend', 'Entwicklung pro Übung', '', 'uebung')}
    ${rowLink('bars', 'Sätze pro Muskel', 'diese Woche', 'muskeln')}
    ${rowLink('pulse', 'Erholung', nt ? `${nt} ${nt === 1 ? 'Muskel' : 'Muskeln'} müde` : 'alles bereit', 'erholung')}
    ${bodyLatest('weight') ? '' : rowLink('body', 'Körper', 'Gewicht, Umfänge', 'koerper')}
  </section>`;
}
function viewExercise() {
  const byEx = new Map();
  [...S.workouts].reverse().forEach((w) => exMerged(w).forEach((e) => {
    const mode = e.mode || 'kraft', lb = lowerBetter(mode, e.name), easy = lb && easyOf(e), key = e.name + '|' + mode + (lb ? (easy ? '|l' : '|s') : ''); if (isWarm(e.name)) return; // lockere und schnelle Einheiten sind zwei Kurven
    if (!byEx.has(key)) byEx.set(key, { key, name: e.name, mode, easy, pts: [], kg: mode !== 'kraft' });
    const x = byEx.get(key), own = e.sets.filter((s) => !s.drop); if (own.some((s) => s.weight > 0) && !isBall(e.name)) x.kg = true;
    x.pts.push({ x: w.startedAt, y: easy ? sumDist(own) / 1000 : Math.round((mode === 'kraft' ? shownMax(own, e.name, w.startedAt) : metricOf(own, mode, e.name, w.startedAt)) * 10) / 10, reps: Math.max(0, ...own.map((s) => s.reps || 0)), sets: e.sets, deload: !!w.deload });
  }));
  byEx.forEach((x) => { if (!x.kg) x.pts.forEach((p) => { p.y = p.reps; }); }); // nie mit Gewicht gemacht: Dann zählen die Wiederholungen
  const list = [...byEx.values()].filter((x) => x.pts.some((p) => p.y > 0)).sort((a, b) => b.pts.length - a.pts.length || a.name.localeCompare(b.name, 'de'));
  const keys = list.map((x) => x.key), both = (x) => list.some((y) => y !== x && y.name === x.name && y.mode === x.mode), twin = (x) => list.some((y) => y.name === x.name && y.mode !== x.mode), title = (x) => x.name + (both(x) ? (x.easy ? ' · locker' : ' · schnell') : '') + (twin(x) ? { zeit: ' · Zeit', strecke: ' · Strecke' }[x.mode] || ' · Wiederholungen' : '');
  // Erst, was in einem laufenden Plan steht, dann alles andere
  const inPlan = new Set(activePlans().flatMap((p) => p.days.flatMap((d) => d.exercises.map((e) => sameKey(e.name))))), nowL = list.filter((x) => inPlan.has(sameKey(x.name))), oldL = list.filter((x) => !inPlan.has(sameKey(x.name))), opts = (l) => l.map((x) => `<option value="${esc(x.key)}" ${x.key === S.ui.progEx ? 'selected' : ''}>${esc(title(x))}</option>`).join('');
  if (!S.ui.progEx || !keys.includes(S.ui.progEx)) S.ui.progEx = keys[0] || null;
  const cur = S.ui.progEx ? byEx.get(S.ui.progEx) : null;
  const allPts = cur ? cur.pts.filter((p) => p.y > 0) : [], pts = allPts.filter((p) => !p.deload); // Deload ist bewusst leichter und gehört nicht in die Kurve
  const pace = !!cur && !cur.easy && lowerBetter(cur.mode, cur.name), carry = cur && cur.mode === 'strecke' && !pace && !cur.easy, bike = pace && isBike(cur.name), lb = pace && !bike;
  // Kurze Strecken wie Burpee Broad Jumps: Zeit für die übliche Strecke statt pro km
  const kurz = pace && allPts.length ? Math.round(meanDist(allPts[allPts.length - 1].sets)) : 0, base = kurz && kurz < 200 && paceBase(cur.name) === 1000 ? kurz : cur ? paceBase(cur.name) : 1000;
  if (pace) allPts.forEach((p) => { p.y = bike ? 3600 / p.y : (p.y * base) / 1000; });
  const fy = !cur ? null : cur.easy ? (v) => fmt(v, 1) + ' km' : carry ? (v) => fmt(v, 1) + ' kg' : bike ? (v) => fmt(v, 1) + ' km/h' : cur.mode === 'strecke' ? (v) => fmtTime(v) : cur.mode === 'zeit' ? (v) => fmtDur(v) : cur.kg ? (v) => fmt(v, 0) + ' kg' : (v) => fmt(v, 0) + ' Wdh.';
  const bestOf = (l) => l.reduce((b, p) => (!b || (lb ? p.y < b.y : p.y > b.y) ? p : b), null), bestP = bestOf(pts), stretch = !!cur && isStretch(cur.name), kraft = !!cur && cur.mode === 'kraft';
  // Schwerer und leichter Tag in einer Woche ergäben eine Zickzacklinie, deshalb zählt ab drei Wochen der beste Wert der Woche
  const wks = new Map(); pts.forEach((p) => { const k = weekStart(p.x), o = wks.get(k); wks.set(k, o ? bestOf([o, p]) : p); });
  const line = wks.size >= 3 ? [...wks.values()] : pts, first = pts[0], long = pts.length >= 4 && pts[pts.length - 1].x - first.x >= 28 * DAY;
  // Anfang gegen heute: Verglichen wird mit der letzten Woche in der Kurve
  const facts = [], heavy = kraft && !isBall(cur.name) ? pts.reduce((b, p) => { const t = topSet(p.sets, cur.name), a = b && topSet([b.t, t].filter(Boolean), cur.name); return t && (!b || a === t) ? { t, x: p.x } : b; }, null) : null, gain = long && !lb && !cur.easy && !stretch ? line[line.length - 1].y - first.y : 0;
  if (heavy && heavy.t.weight) facts.push([ASSISTED.test(cur.name) ? 'Wenigste Hilfe' : 'Schwerster Satz', `${kgText(heavy.t, cur.name)} am ${dateShort(heavy.x)}`]);
  if (long && kraft && topSet(first.sets, cur.name)) facts.push(['Angefangen mit', `${kgText(topSet(first.sets, cur.name), cur.name)} am ${dateShort(first.x)}`]);
  if (gain >= (kraft ? 1 : 5)) facts.push(['Seitdem', kraft ? `+${fmt(gain, 0)} ${cur.kg ? 'kg Maximalkraft' : 'Wdh.'}` : `+${fy(gain)}`]);
  return `<section class="panel">
    <div class="section-head"><h3>${cur ? esc(title(cur)) : 'Entwicklung pro Übung'}</h3><span class="small muted">${!cur ? '' : cur.easy ? 'Strecke, Tempo zählt hier nicht' : carry ? 'schwerstes Gewicht' : bike ? 'Tempo, höher ist besser' : cur.mode === 'strecke' ? `Zeit ${base === kurz ? 'für' : 'pro'} ${base === 1000 ? 'km' : base + ' m'}, niedriger ist besser` : cur.mode === 'zeit' ? (exKind(cur.name) ? 'längste Einheit' : 'längster Satz') : !cur.kg ? 'bester Satz' : bodyShare(cur.name) ? 'Maximalkraft, mit Körpergewicht' : 'geschätzte Maximalkraft'}</span></div>
    ${list.length ? `<label class="field">Übung<select id="prog-ex" data-bind="prog">${nowL.length && oldL.length ? `<optgroup label="In deinen Plänen">${opts(nowL)}</optgroup><optgroup label="Früher oder zwischendurch">${opts(oldL)}</optgroup>` : opts(list)}</select></label>
      ${stretch ? `<p class="small">${pts.length === 1 ? 'Einmal' : `${pts.length}-mal`} gedehnt, zuletzt am ${endDot(dateShort(pts[pts.length - 1].x))} Hier zählt, dass du dranbleibst. Länger halten bringt kaum mehr.</p>` : pts.length >= 2 ? lineChart(line, fy, 'Verlauf ' + cur.name, cur.mode === 'zeit' ? (bestP.y >= 1200 ? 60 : 5) : pace && !bike ? 5 : cur.easy || carry || bike ? 0.5 : 1, cur.mode === 'zeit' || (pace && !bike)) : '<p class="small muted">Ab zwei Trainings mit dieser Übung siehst du hier eine Kurve.</p>'}
      ${bestP && !stretch ? `<ul class="pr-list marks num"><li><span>${cur.easy ? 'Am weitesten' : kraft && cur.kg ? 'Höchste Maximalkraft' : 'Bestwert'}</span><span>${kraft && cur.kg ? '≈\u00a0' : ''}${esc(fy(bestP.y))} am ${dateShort(bestP.x)}</span></li>${facts.map(([k, v]) => `<li><span>${esc(k)}</span><span>${esc(v)}</span></li>`).join('')}</ul>` : ''}
      ${line.length < pts.length && !stretch ? '<p class="small muted">Die Kurve zeigt den besten Wert jeder Woche.</p>' : ''}
      ${allPts.length > pts.length ? '<p class="small muted">Trainings im Deload zählen nicht in die Kurve.</p>' : ''}
      ${cur && cur.mode === 'kraft' && cur.kg ? `<p class="small">${termBtn('maximalkraft', 'Was ist die geschätzte Maximalkraft?')}</p>` : ''}
      <ul class="pr-list log">${allPts.slice(S.ui.progAll === cur.key ? 0 : -6).reverse().map((p) => `<li><span>${esc(weekday(p.x))}, ${dateShort(p.x)}</span><span class="muted">${p.deload ? 'Deload' : stretch ? '' : esc(fy(p.y))}</span><span class="run-sets">${esc(setsText(p.sets, cur.mode))}</span></li>`).join('')}</ul>
      ${allPts.length > 6 && S.ui.progAll !== cur.key ? `<button class="btn" type="button" data-act="prog-all" data-key="${esc(cur.key)}">Alle ${allPts.length} anzeigen</button>` : ''}`
      : '<p class="small muted">Trag Werte ein, damit hier deine Entwicklung erscheint.</p>'}
  </section>`;
}
