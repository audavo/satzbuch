/* Satzbuch training: plans, cycle logic, sessions, exercise sheet, feedback and progress. */
'use strict';

const EXAMPLE_PLAN = {
  name: 'Ganzkörper 3×', type: 'bodybuilding', summary: 'Drei Ganzkörper-Einheiten pro Woche mit den wichtigsten Grundübungen. Gut als Start, bis du deinen eigenen Plan hast.',
  progression: 'Doppelte Progression: Erreichst du in allen Sätzen das obere Ende der Wiederholungen, steigerst du beim nächsten Mal das Gewicht.',
  weeks: 6,
  days: [
    { name: 'Tag A', focus: 'Ganzkörper, Schwerpunkt Kniebeuge & Drücken', exercises: [
      { name: 'Kniebeuge (Langhantel)', sets: 3, reps: '6-8', rpe: 8, rest: 150, notes: 'Hüftbreit, Knie über die Zehen schieben, aufrechter Oberkörper.' },
      { name: 'Bankdrücken (Langhantel)', sets: 3, reps: '6-8', rpe: 8, rest: 150 },
      { name: 'Rudern vorgebeugt (Langhantel)', sets: 3, reps: '8-10', rpe: 8, rest: 120 },
      { name: 'Rumänisches Kreuzheben', sets: 2, reps: '8-10', rpe: 7, rest: 120 },
      { name: 'Seitheben (Kurzhantel)', sets: 3, reps: '12-15', rpe: 9, rest: 60 },
      { name: 'Unterarmstütz (Plank)', sets: 3, reps: '30-45 s', rpe: 7, rest: 60, mode: 'zeit' } ] },
    { name: 'Tag B', focus: 'Ganzkörper, Schwerpunkt Kreuzheben & Ziehen', exercises: [
      { name: 'Kreuzheben (Langhantel)', sets: 3, reps: '5', rpe: 7.5, rest: 180, notes: 'Rücken neutral, Stange nah am Körper.' },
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
      { name: 'Hängendes Beinheben', sets: 3, reps: '10-15', rpe: 8, rest: 60 } ] }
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
const TYPE_RULES = {
  bodybuilding: '- Muskelaufbau: 6 bis 15 Wiederholungen, pro Muskel etwa 10 bis 20 harte Sätze pro Woche, Grund- und Isolationsübungen gemischt.',
  kraft: '- Maximalkraft: Grundübungen (Kniebeuge, Bankdrücken, Kreuzheben, Schulterdrücken) mit 3 bis 6 Wiederholungen und langen Pausen, dazu Assistenzübungen mit 6 bis 12 Wiederholungen.',
  hyrox: '- Hyrox-Vorbereitung: Laufen (Intervalle, Tempo, lockere lange Läufe), die 8 Stationen (SkiErg 1000 m, Sled Push 50 m, Sled Pull 50 m, Burpee Broad Jumps 80 m, Rudern 1000 m, Farmers Carry 200 m, Sandbag Lunges 100 m, Wall Balls 100 Wdh.) und Kraft. Mindestens eine Einheit pro Woche mit Laufen im Wechsel mit Stationen ("Compromised Running"). Fehlen Hyrox-Geräte, nimm passende Ersatzübungen.',
  ausdauer: '- Ausdauer: Hauptsächlich lockere Einheiten im Grundlagenbereich (Zone 2), dazu ein bis zwei Intervall- oder Tempo-Einheiten pro Woche. Umfang langsam steigern, höchstens etwa 10 % pro Woche. Jede Einheit als Übungen: z. B. Einlaufen, Hauptteil (Intervalle "6 × 800 m" als 6 Sätze mit "reps": "800 m"), Auslaufen. Ein bis zwei kurze Kraft- oder Stabilisationsübungen sind erlaubt.',
  functional: '- Functional Training: Ganzkörper, Kraftausdauer, Zirkel und Intervalle. Mische Kraftübungen ("kraft"), Übungen auf Zeit ("zeit") und kurze Cardio-Abschnitte ("strecke").',
  mobility: '- Mobilität: Dehn- und Mobilisationsübungen, meist "mode": "zeit" (z. B. "45 s" pro Seite), ruhige Intensität (RPE 5 bis 6), kurze Pausen.'
};

// Die App baut das Gerüst nach festen Regeln (js/planrules.js). Claude prüft es nur und passt es bei Beschwerden an.
// So ergeben gleiche Angaben immer (nahezu) denselben Plan.
function genPrompt(f) {
  const t = typeOf(f.type), goal = labelOf(t.goals, f.goal);
  const strength = ['bodybuilding', 'kraft', 'functional'].includes(f.type);
  const special = !!(str(f.limits) || str(f.notes) || str(f.event));
  return [
    'Du bist erfahrener Sportwissenschaftler und Coach. Die App hat aus den Angaben der Person nach festen Regeln bereits einen Trainingsplan erstellt (Entwurf unten). Deine Aufgabe: den Entwurf prüfen und nur so wenig wie nötig anpassen, damit gleiche Angaben immer zum gleichen Plan führen.',
    '',
    'Angaben der Person:',
    '- Trainingsart: ' + t.label,
    '- Ziel: ' + goal,
    '- Trainingserfahrung: ' + labelOf(LEVELS, f.level),
    '- Trainingstage pro Woche: ' + f.days + ', etwa ' + f.minutes + ' Minuten pro Einheit',
    f.type === 'ausdauer' ? '- Sportarten: ' + (f.sports.length ? f.sports.join(', ') : 'Laufen') : f.type !== 'mobility' ? '- Trainingsort / Equipment: ' + labelOf(EQUIP, f.equipment) : false,
    strength ? '- Schwerpunkte: ' + (f.focus.length ? f.focus.join(', ') : 'keine besonderen') : false,
    str(f.event) ? '- Wettkampf / Zieltermin: ' + str(f.event) : false,
    '- Beschwerden / Einschränkungen: ' + (str(f.limits) || 'keine angegeben'),
    '- Weitere Infos: ' + (str(f.notes) || 'keine'),
    '',
    'Regeln:',
    '- Übernimm "name", Trainingstage, deren Reihenfolge und Namen, Sätze, Wiederholungen, RPE, Pausen, "weeks", "scale", "rir" und "repeat" genau so.',
    special
      ? '- Ändere eine Übung nur, wenn sie wegen der Beschwerden oder der weiteren Infos nicht passt. Nimm dann die erste passende Übung aus ihrer "alt"-Liste; nur wenn keine passt, eine ähnliche gängige Übung. Sätze und Wiederholungen darfst du nur ändern, wenn die Beschwerden es erfordern.'
      : '- Es gibt keine Beschwerden und keine weiteren Infos: Ändere keine Übung.',
    str(f.event) ? '- Ergänze in "progression" einen Satz, wie der Plan auf den Zieltermin hinführt.' : false,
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
// Frühere freie Variante, bleibt als Rückfall für Fälle ohne Gerüst.
function genPromptFree(f) {
  const t = typeOf(f.type), goal = labelOf(t.goals, f.goal);
  const strength = ['bodybuilding', 'kraft', 'functional'].includes(f.type);
  return [
    'Du bist erfahrener Sportwissenschaftler und Coach. Erstelle einen individuellen Trainingsplan (einen Mesozyklus).',
    '',
    'Angaben der Person:',
    '- Trainingsart: ' + t.label,
    '- Ziel: ' + goal,
    '- Trainingserfahrung: ' + labelOf(LEVELS, f.level) + ' (die App ist für Einsteiger und leicht Fortgeschrittene: sichere, gut erlernbare Übungen bevorzugen)',
    '- Trainingstage pro Woche: ' + f.days,
    '- Zeit pro Einheit: etwa ' + f.minutes + ' Minuten',
    f.type === 'ausdauer' ? '- Sportarten: ' + (f.sports.length ? f.sports.join(', ') : 'Laufen') : f.type !== 'mobility' ? '- Trainingsort / Equipment: ' + labelOf(EQUIP, f.equipment) : false,
    strength ? '- Schwerpunkte: ' + (f.focus.length ? f.focus.join(', ') : 'keine besonderen') : false,
    str(f.event) ? '- Wettkampf / Zieltermin: ' + str(f.event) : false,
    '- Beschwerden / Einschränkungen: ' + (str(f.limits) || 'keine angegeben'),
    '- Weitere Infos: ' + (str(f.notes) || 'keine'),
    '',
    'Regeln:',
    TYPE_RULES[f.type] || false,
    f.ab && strength
      ? '- A- und B-Wochen im Wechsel: Woche A und Woche B haben je ' + f.days + ' Trainingstage mit gleicher Aufteilung, aber anderen Übungsvarianten. Gib also ' + (2 * Number(f.days)) + ' Tage zurück, mit "week": "A" bzw. "B", erst alle A-Tage, dann alle B-Tage, und hänge A oder B an den Tagesnamen (z. B. "Push A").'
      : '- Genau ' + f.days + ' Trainingstage, "week" jeweils "".',
    '- Jeder Tag mit 3 bis 8 Übungen, die in die Zeit pro Einheit passen.',
    ...RULES_SHARED,
    '- Beschwerden berücksichtigen. Übungsnamen auf Deutsch, so wie man sie im Gym kennt, mit Gerät in Klammern, z. B. "Rudern (Kurzhantel)".',
    '- "reps" als Text: Bereich wie "8-10", feste Zahl wie "5", Zeit wie "30-45 s" oder Strecke wie "1000 m".',
    '- "rpe" ist die Ziel-Intensität auf der RPE-Skala 5 bis 10 (10 = maximal). "rest" ist die Pause in Sekunden.',
    '- "weeks" ist die Länge des Zyklus (4 bis 12 Wochen).',
    '',
    'Antworte nur mit JSON in genau dieser Form, ohne weiteren Text:',
    JSON_SHAPE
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

function normEx(e) {
  const name = str(e && e.name) || 'Übung', reps = str(e && e.reps) || '8-12';
  const mode = e && MODES.some((m) => m.id === e.mode) ? e.mode : detectMode(name, reps);
  return { id: uid(), name, mode, sets: clampInt(e && e.sets, 1, 20, 3), reps, rpe: clampNum(e && e.rpe, 5, 10, 8), rest: clampInt(e && e.rest, 0, 900, 90), ss: !!(e && e.ss), notes: str(e && e.notes) };
}
function sortDays(plan) {
  if (!plan || !plan.days.some((d) => d.week)) return;
  const order = [];
  plan.days.forEach((d) => { if (!order.includes(d.week || '')) order.push(d.week || ''); });
  order.sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'de')));
  plan.days = order.flatMap((w) => plan.days.filter((d) => (d.week || '') === w));
}
function weekLabels(plan) { const out = []; (plan ? plan.days : []).forEach((d) => { if (d.week && !out.includes(d.week)) out.push(d.week); }); return out; }
function normalizePlan(raw, source, type) {
  const days = raw && Array.isArray(raw.days) ? raw.days : [];
  const cleaned = days.filter((d) => d && Array.isArray(d.exercises) && d.exercises.length);
  if (!cleaned.length) throw { message: 'Im Ergebnis war kein Trainingstag mit Übungen. Versuch es noch einmal.' };
  const plan = {
    id: uid(), source, createdAt: Date.now(), type: TYPES.some((t) => t.id === (type || raw.type)) ? type || raw.type : 'bodybuilding',
    name: str(raw.name) || 'Mein Trainingsplan', summary: str(raw.summary), progression: str(raw.progression),
    weeks: clampInt(raw.weeks, 1, 52, 6),
    scale: raw.scale === 'rir' ? 'rir' : 'rpe',
    rir: Array.isArray(raw.rir) && raw.rir.some((v) => parseRir(v)) ? raw.rir.slice(0, 52).map((v) => (parseRir(v) ? v : null)) : null,
    repeat: !!raw.repeat, cycles: Array.isArray(raw.cycles) && raw.cycles.length ? raw.cycles.filter((x) => x && x.from > 1 && Array.isArray(x.rir) && x.rir.length).slice(0, 20).map((x) => ({ from: Math.round(x.from), rir: x.rir.slice(0, 52).map((v) => (parseRir(v) ? v : null)) })) : undefined,
    days: cleaned.slice(0, 14).map((d, i) => ({ id: uid(), name: str(d.name) || 'Tag ' + (i + 1), week: str(d.week).toUpperCase().slice(0, 3), focus: str(d.focus), exercises: d.exercises.slice(0, 16).map(normEx) }))
  };
  sortDays(plan);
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
    const raw = await AI.json(kind === 'import' ? importPrompt(f.importText, f.type) : genPrompt(f), { signal: ctl.signal });
    if (S.gen !== g) return;
    if (kind !== 'import') raw.cycles = buildSkeleton(f).cycles; // eigene Werte je Zyklus kennt der Entwurf nicht
    g.result = normalizePlan(raw, kind === 'import' ? 'import' : 'claude', f.type);
    g.status = 'done';
  } catch (e) {
    if (S.gen !== g) return;
    const msg = aiErr(e);
    if (msg == null) { S.gen = null; render(); return; }
    g.status = 'error'; g.error = msg;
  }
  render();
}
function addPlan(p) { S.plans.push(p); S.sel = p.id; save(); }

/* ---------- cycle logic (per plan) ---------- */
const planStart = (p) => { const d = new Date(p.startDate || p.createdAt || Date.now()); d.setHours(0, 0, 0, 0); return d.getTime(); };
function cyclePos(p, ts) {
  if (!p) return { cycle: 1, week: 1, abs: 1 };
  const t = ts ? new Date(ts) : new Date(); t.setHours(0, 0, 0, 0);
  const abs = Math.floor(Math.round((t.getTime() - planStart(p)) / DAY) / 7) + 1;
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
/* Eine Woche mehr oder weniger. Ein Deload am Ende bleibt am Ende. */
function cycleLen(p, c, by) {
  const v = cycleVals(p, c), end = (parseRir(v[v.length - 1]) || {}).deload ? v.pop() : undefined;
  if (by > 0) v.push(v.length ? v[v.length - 1] : null); else if (v.length > 1) v.pop();
  if (end !== undefined) v.push(end);
  if (v.length <= 52) setCycle(p, c, v);
}
const planWeek = (p) => cyclePos(p).week;
function parseRir(v) {
  if (v == null || v === '') return null;
  const s = String(v).trim().toLowerCase().replace(/,/g, '.');
  if (s === 'd' || s.startsWith('deload')) return { deload: true, lo: 4, hi: 4, label: 'Deload' };
  const m = s.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
  if (m) { const a = Math.min(+m[1], +m[2]), b = Math.max(+m[1], +m[2]); return { lo: a, hi: b, label: a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}` }; }
  const n = Number(s);
  return s !== '' && isFinite(n) && n >= 0 && n <= 10 ? { lo: n, hi: n, label: fmt(n) } : null;
}
function weekRir(p, wk, cycle) { const arr = p ? cycleDef(p, cycle || cyclePos(p).cycle).rir : null; return arr ? parseRir(arr[wk - 1]) : null; }
const curRir = (p) => { const pos = cyclePos(p); return weekRir(p, pos.week, pos.cycle); };
/* erste Woche nach dem laufenden Deload (ohne Deload: die aktuelle Woche) */
function posAfterDeload(p) {
  let pos = cyclePos(p);
  for (let i = 0; i < 8 && (weekRir(p, pos.week, pos.cycle) || {}).deload; i++) {
    const roll = p.repeat && pos.week >= cycleDef(p, pos.cycle).weeks;
    pos = { cycle: roll ? pos.cycle + 1 : pos.cycle, week: roll ? 1 : pos.week + 1, abs: pos.abs + 1 };
  }
  return pos;
}
/* Woche, in der dieser Trainingstag voraussichtlich wieder drankommt: nach dem bisherigen Abstand, höchstens 7 Tage */
function nextPosFor(p, w) {
  if (!p) return undefined;
  if (w.deload) return posAfterDeload(p); // nach einem Deload zählen die Werte danach
  const prev = S.workouts.find((x) => x.id !== w.id && x.planId === w.planId && x.dayId === w.dayId && x.startedAt < w.startedAt);
  const gap = prev ? Math.min(7, Math.max(1, Math.round((w.startedAt - prev.startedAt) / DAY))) : 7;
  return cyclePos(p, Math.max(Date.now(), w.startedAt + gap * DAY));
}
const isRir = (p) => !!(p && p.scale === 'rir');
/* Bei einem Bereich wie 0-1 gilt für kleine Übungen das untere Ende, für große (Kniebeuge, Bankdrücken …) das obere: Bis ans Limit kosten sie viel mehr Erholung */
const isSmall = (ex) => { const e = catEntry(ex.name); return !!(e && (e.i || e.g === 'core')); };
function targetRpe(ex, p, pos) { const r = pos ? weekRir(p, pos.week, pos.cycle) : curRir(p); return r && modeOf(ex) === 'kraft' ? 10 - (isSmall(ex) ? r.lo : r.hi) : ex.rpe; }
function intensity(rpe, p, mode) { if (rpe == null) return ''; return isRir(p) && (mode || 'kraft') === 'kraft' ? 'RIR ' + fmt(10 - rpe) : 'RPE ' + fmt(rpe); }
function targetLabel(ex, p) {
  const r = curRir(p), mode = modeOf(ex);
  if (r && r.deload) return 'Deload';
  if (!r || mode !== 'kraft') return intensity(ex.rpe, p, mode);
  if (isRir(p)) return 'RIR ' + r.label;
  return r.lo === r.hi ? 'RPE ' + fmt(10 - r.lo) : `RPE ${fmt(10 - r.hi)}–${fmt(10 - r.lo)}`;
}
const deloadSets = (n) => Math.max(1, Math.ceil(n / 2));
function phaseOf(p, wk, cycle) { return p && Array.isArray(p.phases) && cycleDef(p, cycle || cyclePos(p).cycle).from === 1 ? p.phases.find((x) => wk >= x.from && wk <= x.to) || null : null; }

/* ---------- sets per mode ---------- */
const setText = (s, mode) => mode === 'zeit' ? fmtDur(s.sec) + (s.weight ? ' · ' + fmt(s.weight, 2) + ' kg' : '')
  : mode === 'strecke' ? `${fmtDist(s.dist)} in ${fmtTime(s.sec || 0)}${s.dist >= 200 && s.sec ? ' (' + fmtPace(s.sec / (s.dist / 1000)) + ')' : ''}`
  : (s.weight ? fmt(s.weight, 2) + ' kg × ' : '') + s.reps + (s.drop ? ' (Drop)' : '');
const setShort = (s, mode) => mode === 'zeit' ? fmtDur(s.sec) : mode === 'strecke' ? `${fmtDist(s.dist)} ${fmtTime(s.sec || 0)}` : (s.drop ? 'Drop ' : '') + (s.weight ? fmt(s.weight, 2) + '×' : '') + s.reps;
const setsText = (sets, mode) => sets.map((s) => setShort(s, mode)).join(' · ');
const setVol = (sets) => sets.reduce((a, s) => a + (s.weight || 0) * (s.reps || 0), 0);
const bestE1 = (sets) => Math.max(0, ...sets.map((s) => e1rm(s.weight || 0, s.reps || 0)));
const paceOf = (sets) => { const d = sets.reduce((a, s) => a + (s.dist || 0), 0), t = sets.reduce((a, s) => a + (s.sec || 0), 0); return d > 0 && t > 0 ? t / (d / 1000) : 0; };
function metricOf(sets, mode) { return mode === 'zeit' ? Math.max(0, ...sets.map((s) => s.sec || 0)) : mode === 'strecke' ? paceOf(sets) : bestE1(sets); }
const lowerBetter = (mode) => mode === 'strecke';
const ASSISTED = /assistiert/i; // Gewicht ist hier Hilfe, kein Widerstand
const sameKey = (n) => String(n || '').trim().toLowerCase();

function lastPerformance(name, filter, mode, exFilter) {
  const key = sameKey(name);
  for (const w of S.workouts) {
    if (w.deload || (filter && !filter(w))) continue;
    const e = (w.exercises || []).find((x) => sameKey(x.name) === key && (!mode || (x.mode || 'kraft') === mode) && (!exFilter || exFilter(x)));
    if (e && e.sets && e.sets.length) return { date: w.startedAt, sets: ASSISTED.test(name) ? e.sets.map((s) => Object.assign({}, s, { weight: null })) : e.sets, mode: e.mode || 'kraft', cycle: w.cycle || 1, week: w.week || null, target: e.target || null };
  }
  return null;
}
// Tank eines Satzes: eingetragen, sonst das Ziel von damals, sonst 2
const rirOf = (s, t) => (s.rpe != null ? Math.max(0, 10 - s.rpe) : t && t.rpe != null ? Math.max(0, 10 - t.rpe) : 2);
const BREAK_DAYS = 21; // ab dann gilt es als Pause von der Übung
const OVER_REPS = 5; // ab so vielen über dem Bereich darf ein großer Schritt auch mit weniger Wiederholungen beginnen
/* Leistung im Schnitt über alle Arbeitssätze. Sätze vor dem schwersten sind Aufwärmen, leichtere danach werden umgerechnet.
   extra = so viel mehr Tank annehmen, als eingetragen ist.
   can = Wiederholungen, die mit Gewicht `at` (sonst dem schwersten) und tRir im Tank drin gewesen wären */
function effortOf(x, tRir, at, extra) {
  const all = x.sets.filter((s) => !s.drop), w = Math.max(0, ...all.map((s) => s.weight || 0)), base = at || w;
  const sets = all.slice(all.findIndex((s) => (s.weight || 0) === w)).filter((s) => !w || s.weight > 0).map((s) => {
    const reps = s.reps || 0, rir = rirOf(s, x.target) + (extra || 0), e1 = e1rm(s.weight || 0, reps + rir);
    return { reps, rir, e1, same: (s.weight || 0) === w, can: (w ? 30 * (e1 / base - 1) : reps + rir) - tRir + 1e-6 };
  });
  const avg = (k) => sets.reduce((a, s) => a + s[k], 0) / (sets.length || 1);
  return { w, sets, reps: avg('reps'), rir: avg('rir'), e1: avg('e1'), can: avg('can') };
}
function suggestion(ex, p, at) {
  const mode = modeOf(ex), last = lastPerformance(ex.name, null, mode);
  if (!last) { const other = lastPerformance(ex.name); return other ? { lastText: setsText(other.sets, other.mode), date: other.date, reason: '' } : null; }
  const lastText = setsText(last.sets, last.mode), date = last.date;
  const pos = at || cyclePos(p), info = weekRir(p, pos.week, pos.cycle);
  const wann = at && at.abs !== cyclePos(p).abs ? 'nächste Woche' : 'diese Woche', Wann = wann[0].toUpperCase() + wann.slice(1);
  if (mode === 'zeit') {
    const best = Math.max(0, ...last.sets.map((s) => s.sec || 0)), rg = parseRangeSec(ex.reps);
    const wt = Math.max(0, ...last.sets.map((s) => s.weight || 0)) || null;
    if (info && info.deload) return { sec: rg ? rg.lo : best, weight: wt, reason: 'Deload: halbe Sätze, ruhiger.', lastText, date };
    // Über das Ziel hinaus wird nicht verlängert: Beim Dehnen bringt mehr Zeit kaum etwas, beim Halten ist eine schwerere Variante besser
    const top = rg ? rg.hi : 60, mob = ['mobil', 'mobility'].includes(exGroup(ex.name)) || (p && p.type === 'mobility');
    if (best >= top) return { sec: top, weight: wt, reason: mob ? 'Ziel geschafft. Länger bringt kaum mehr, geh lieber etwas weiter in die Dehnung.' : `Ziel geschafft. Statt länger lieber ${wt ? 'etwas mehr Gewicht' : 'etwas Gewicht oder eine schwerere Variante'}.`, lastText, date };
    if (rg && best < rg.lo) return { sec: rg.lo, weight: wt, reason: `Ziel sind mindestens ${fmtDur(rg.lo)}.`, lastText, date };
    return { sec: Math.min(top, best + 5), weight: wt, reason: 'Etwas länger als letztes Mal anpeilen.', lastText, date };
  }
  if (mode === 'strecke') {
    const dist = parseDist(ex.reps), same = last.sets.filter((s) => s.sec && (!dist || s.dist === dist)), ref = same.length ? same : last.sets.filter((s) => s.sec);
    if (!ref.length) return { lastText, date, reason: '' };
    const avg = ref.reduce((a, s) => a + s.sec, 0) / ref.length;
    if (info && info.deload) return { sec: Math.round(avg * 1.05), dist: ref[0].dist, reason: 'Deload: halbe Sätze, ruhiges Tempo.', lastText, date };
    return { sec: Math.round(avg), dist: ref[0].dist, reason: same.length && dist ? `Ziel: gleich schnell oder schneller als letztes Mal (Ø ${fmtTime(avg)}).` : `Letztes Mal im Schnitt ${fmtPace(paceOf(ref))}.`, lastText, date };
  }
  const range = parseRange(ex.reps);
  const lad = ladder(ex.name), st = lad.step, roundW = lad.round; // nur Gewichte, die es wirklich gibt
  const tRir = Math.max(0, 10 - (ex.rpe != null ? ex.rpe : 8)); // Wiederholungen im Tank, die diese Woche das Ziel sind
  // Nur mit Training im gleichen Wiederholungsbereich vergleichen (z. B. 5er-Tag nicht mit 12er-Tag)
  const near = (x) => { const r = x && x.target && parseRange(x.target.reps); return !range || !r || (r.lo <= range.hi + 2 && r.hi >= range.lo - 2); };
  // geschätzte Maximalkraft: Gewicht × (1 + (Wiederholungen + Tank) / 30)
  const e1Of = (x) => Math.max(0, ...x.sets.filter((s) => !s.drop).map((s) => e1rm(s.weight || 0, Math.min(15, (s.reps || 0) + rirOf(s, x.target)))));
  let src = last;
  if (!near(last)) {
    const m = lastPerformance(ex.name, (w) => Date.now() - w.startedAt < 56 * DAY, 'kraft', near);
    if (m) src = m;
    else {
      const e1 = e1Of(last);
      if (e1 > 0) {
        // Hochrechnen auf mehr Wiederholungen überschätzt leicht, daher dort 5 % vorsichtiger
        const up = range.lo > Math.max(0, ...last.sets.map((s) => s.reps || 0)) ? 0.95 : 1;
        const wt = roundW((up * e1) / (1 + Math.min(range.lo + tRir, 15) / 30));
        return { weight: info && info.deload ? roundW(wt * 0.9) : wt, reps: range.lo, reason: `Geschätzt aus deinem letzten Training mit anderem Wiederholungsbereich (≈ ${fmt(e1, 0)} kg Maximalkraft). Bei Bedarf anpassen.`, lastText, date };
      }
    }
  }
  const before = lastPerformance(ex.name, (w) => w.startedAt < src.date && src.date - w.startedAt < 56 * DAY, 'kraft', near);
  // Kein Tank eingetragen, aber wieder gesteigert und im letzten Satz so stark wie im ersten: Dann war wohl mehr drin
  let cur = effortOf(src, tRir), quick = false;
  if (before && cur.sets.length > 1 && src.sets.every((s) => s.rpe == null) && cur.sets.every((x) => x.same && x.reps === cur.sets[0].reps)) {
    const was = effortOf(before, tRir, cur.w);
    quick = was.w <= cur.w && cur.can - was.can >= 0.9;
    if (quick) cur = effortOf(src, tRir, 0, 1);
  }
  const topW = cur.w;
  const srcText = src === last ? lastText : setsText(src.sets, src.mode), srcDate = src.date, out = (o) => Object.assign(o, { lastText: srcText, date: srcDate, prev: topW || null });
  const more = Math.floor(cur.can) + 1; // was bei diesem Wochenziel in jedem Satz drin ist, plus eine Wiederholung Fortschritt
  const inRange = (r) => (range ? Math.min(range.hi, Math.max(range.lo, r)) : r);
  if (info && info.deload) {
    const w = topW ? roundW(topW * 0.9) : null;
    return out({ weight: w, reps: range ? range.lo : null, reason: w && w >= topW ? 'Deload: halbe Sätze. Das nächst leichtere Gewicht wäre viel leichter, also bleib dabei und geh nicht ans Limit.' : `Deload: halbe Sätze, ${w && w < topW * 0.8 ? '' : 'etwa 10 % '}leichter. Locker bleiben.` });
  }
  // Nach einer Pause nicht steigern: erst gleich viel, ab 6 Wochen 10 % leichter
  const seen = S.workouts.find((w) => (w.exercises || []).some((x) => sameKey(x.name) === sameKey(ex.name)));
  const away = Math.floor((Date.now() - (seen ? seen.startedAt : srcDate)) / DAY);
  if (away >= BREAK_DAYS) {
    const long = away >= 2 * BREAK_DAYS && topW > lad.min;
    return out({ weight: topW ? (long ? Math.min(topW, roundW(topW * 0.9)) : topW) : null, reps: inRange(Math.floor(cur.reps)), reason: `${Math.floor(away / 7)} Wochen Pause bei dieser Übung: ${long ? 'etwas leichter wieder einsteigen' : 'erst wieder auf den alten Stand kommen'}, dann steigern.` });
  }
  const reach = (w, e1 = cur.e1) => 30 * (e1 / w - 1) - tRir + 0.05; // geschätzte Wiederholungen mit Gewicht w bei diesem Wochenziel
  const repsAt = (w) => { const r = Math.floor(reach(w)); return r >= range.lo - 1 ? inRange(r) : r; };
  const slack = range && range.lo >= 10 ? 2 : 1; // so weit darf ein neues Gewicht anfangs unter dem Bereich liegen
  if (range && topW && lad.own && !lad.own.some((v) => Math.abs(v - topW) < 0.01)) { // letztes Gewicht gibt es an diesem Gerät nicht
    let w = roundW(topW);
    while (lad.down(w) < w && reach(w) < range.lo) w = lad.down(w);
    return out({ weight: w, reps: Math.max(1, repsAt(w)), reason: `${fmt(topW, 2)} kg gibt es in deiner Liste nicht, deshalb ${fmt(w, 2)} kg.` });
  }
  if (range && topW && p && p.repeat && pos.cycle > 1 && src.cycle < pos.cycle) {
    const ref = lastPerformance(ex.name, (w) => (w.cycle || 1) === pos.cycle - 1 && w.week === pos.week, 'kraft', near);
    const rtop = ref ? Math.max(0, ...ref.sets.filter((s) => !s.drop).map((s) => s.weight || 0)) : 0, w = lad.up(rtop);
    if (rtop > 0 && w > rtop && w >= topW && reach(w) >= range.lo - slack) return out({ weight: w, reps: repsAt(w), reason: `Neuer Zyklus: etwas mehr als in Woche ${pos.week} des letzten Zyklus (${fmt(rtop, 2)} kg).` });
  }
  const spare = !quick && cur.rir - (src.target && src.target.rpe != null ? Math.max(0, 10 - src.target.rpe) : tRir) >= 1; // mehr Luft als geplant
  const lessTank = !quick && cur.rir - tRir >= 1; // diese Woche weniger im Tank als letztes Mal
  const why = (r) => (quick ? `Du steigerst dich leicht, also gleich etwas mehr: ${r} Wiederholungen in jedem Satz.` : spare && r - cur.reps >= 2 ? `Letztes Mal hattest du mehr Luft als geplant. Versuch ${r} Wiederholungen in jedem Satz.`
    : lessTank ? `${Wann} weniger im Tank: versuch ${r} Wiederholungen in jedem Satz.` : `Versuch ${r} Wiederholungen in jedem Satz.`);
  // Alle Sätze am oberen Ende des Bereichs?
  const full = range && cur.sets.every((x) => x.can >= range.hi - 0.01 || (x.same && x.reps >= range.hi && x.rir >= tRir - 1));
  // Ohne Zusatzgewicht: nur Wiederholungen
  if (!topW) {
    if (full) return out({ weight: null, reps: range.hi, reason: `Du schaffst ${range.hi} in allen Sätzen: ${ASSISTED.test(ex.name) ? 'Stell beim nächsten Mal weniger Hilfe ein.' : 'Zusatzgewicht oder eine schwerere Variante nehmen.'}` });
    return out({ weight: null, reps: inRange(more), reason: why(inRange(more)) });
  }
  if (!range) return out({ weight: topW, reps: Math.max(1, more), reason: 'Gleiches Gewicht. ' + why(Math.max(1, more)) });
  if (full) {
    // Das schwerste Gewicht, mit dem der Bereich noch drin ist. Höchstens 10 %, war es klar zu leicht 20 %, oder zwei Schritte
    const light = cur.can - range.hi >= 3, two = lad.own ? lad.up(lad.up(topW)) : topW + 2 * st, cap = Math.max(topW * (light ? 1.2 : 1.1), two) + 1e-9;
    let w = lad.up(topW);
    if (w <= topW) return out({ weight: topW, reps: Math.min(30, Math.max(range.hi, more)), reason: `${fmt(topW, 2)} kg ist das schwerste Gewicht in deiner Liste. Steigere dich mit mehr Wiederholungen oder langsamerem Ablassen.` });
    while (lad.up(w) > w && lad.up(w) <= cap && reach(lad.up(w)) >= range.lo) w = lad.up(w);
    if (reach(w) >= range.lo - slack) {
      const r = repsAt(w);
      return out({ weight: w, reps: r, reason: (light && w >= two - 1e-9 && w > lad.up(topW) - 1e-9 ? `${fmt(topW, 2)} kg waren klar zu leicht, deshalb gleich ein größerer Schritt.` : `${fmt(topW, 2)} kg schaffst du in allen Sätzen, also mehr Gewicht.`)
        + (r < range.lo ? ` Weniger als ${range.lo} Wiederholungen sind am Anfang ok.` : '') });
    }
    // Großer Schritt, oft bei leichten Hanteln: mit dem alten Gewicht über den Bereich hinaus, bis das neue sicher geht.
    // Bis etwa 30 Wiederholungen wächst der Muskel genauso. Der Text sagt immer, dass das Absicht ist und ab wann der Schritt kommt
    const few = Math.max(4, range.lo - 4), big = `Der Schritt auf ${fmt(w, 2)} kg ist groß (+${Math.round((w / topW - 1) * 100)} %)`;
    if (cur.can >= range.hi + OVER_REPS && reach(w) >= few) return out({ weight: w, reps: Math.floor(reach(w)), reason: `${big}: Fang mit ${Math.floor(reach(w))} Wiederholungen an und arbeite dich wieder hoch.` });
    const needs = (n) => Math.ceil(30 * ((w / topW) * (1 + (n + tRir - 0.05) / 30) - 1) - tRir - 1e-6); // so viele mit dem alten Gewicht entsprechen n mit dem neuen
    // e1rm zählt höchstens 30, ab da geht es nach den geschafften Wiederholungen weiter
    const r = Math.min(30, Math.max(range.hi + 1, more, cur.can + tRir > 29.9 ? Math.floor(cur.reps) + 1 : 0));
    const goal = Math.max(r, Math.min(needs(range.lo - slack), Math.max(range.hi + OVER_REPS, needs(few))));
    const known = lad.own || (S.exset[exSlug(ex.name)] || {}).step; // sonst kennt die App nur den üblichen Schritt, vielleicht gibt es etwas dazwischen
    const when = goal + tRir <= 30 ? `Er kommt, sobald du etwa ${goal} in jedem Satz schaffst.${known || cur.reps > range.hi ? '' : ' Gibt es etwas dazwischen? Dann trag es über ••• bei „Notiz & kg“ ein.'}`
      : `${known ? 'Steigere' : 'Nimm ein Gewicht dazwischen, wenn es eins gibt. Sonst steigere'} dich bis 30, danach senk das Gewicht langsamer ab oder probier ${fmt(w, 2)} kg.`;
    return out({ weight: topW, reps: r, reason: `Mit Absicht mehr als ${range.hi}: ${big}. ${when}` });
  }
  if (cur.reps < range.lo && cur.can < range.lo) {
    // Unter dem Bereich: leichter erst, wenn es kein einzelner schwacher Tag und kein frisch erhöhtes Gewicht ist
    const old = before && effortOf(before, tRir, topW);
    const again = Math.min(range.lo, Math.max(1, more));
    if (old && old.w >= topW && old.reps >= range.lo) return out({ weight: topW, reps: range.lo, reason: 'Letztes Mal lief es schwächer als sonst. Ein Tag zählt noch nicht, also gleiches Gewicht noch einmal.' });
    if (old && old.w > 0 && old.w < topW && cur.can >= range.lo - 4) return out({ weight: topW, reps: again, reason: `${fmt(topW, 2)} kg sind noch neu für dich. Bleib dabei und versuch ${again} Wiederholungen in jedem Satz.` });
    if (old && old.w === topW && cur.can > old.can + 0.3) return out({ weight: topW, reps: again, reason: `Es geht aufwärts. Versuch ${again} Wiederholungen in jedem Satz.` });
    // Wäre das leichtere Gewicht schon wieder am oberen Ende, lohnt sich das Pendeln nicht. Es zählt das bessere der letzten beiden Trainings
    const low = lad.down(topW), best = old && old.w === topW ? Math.max(cur.e1, old.e1) : cur.e1;
    if (low < topW && cur.can >= 3 && reach(low, best) >= range.hi - 1) return out({ weight: topW, reps: again, reason: `${fmt(low, 2)} kg wären zu leicht. Bleib bei ${fmt(topW, 2)} kg und versuch ${again} Wiederholungen in jedem Satz.` });
    let w = low;
    while (lad.down(w) < w && reach(w) < range.lo) w = lad.down(w);
    // Mit so vielen Wiederholungen, wie damit wirklich drin sind, sonst ist es viel zu leicht
    const r = Math.max(range.lo, Math.min(30, Math.floor(reach(w))));
    if (w < topW) return out({ weight: w, reps: r, reason: r > range.hi ? `${fmt(topW, 2)} kg sind noch zu schwer: zurück auf ${fmt(w, 2)} kg, dafür ${r} Wiederholungen in jedem Satz.` : `Unter dem Zielbereich (${range.lo}–${range.hi}) geblieben: etwas leichter, dafür ${r} Wiederholungen.` });
    return out({ weight: topW, reps: again, reason: why(again) });
  }
  const r = inRange(more);
  return out({ weight: topW, reps: r, reason: 'Gleiches Gewicht. ' + (r > cur.reps ? why(r) : `Peil ${r} Wiederholungen in jedem Satz an.`) });
}
const sugText = (s, mode) => mode === 'zeit' ? [s.sec ? fmtDur(s.sec) : '', s.weight ? fmt(s.weight, 2) + ' kg' : ''].filter(Boolean).join(' · ')
  : mode === 'strecke' ? (s.sec ? `${s.dist ? fmtDist(s.dist) + ' in ' : ''}≤ ${fmtTime(s.sec)}` : '')
  : [s.weight ? fmt(s.weight, 2) + ' kg' : '', s.reps ? String(s.reps) : ''].filter(Boolean).join(' × ');

/* ---------- session ---------- */
function buildActiveEx(ex, p) {
  const tr = targetRpe(ex, p), r = curRir(p), mode = modeOf(ex);
  const n = r && r.deload ? deloadSets(ex.sets) : ex.sets;
  return {
    id: uid(), planExId: ex.id || null, name: ex.name, mode, notes: ex.notes || '', ss: !!ex.ss,
    target: { sets: n, reps: ex.reps, rpe: tr, rest: ex.rest, label: targetLabel(ex, p) },
    sug: suggestion(Object.assign({}, ex, { rpe: tr }), p),
    sets: Array.from({ length: n }, () => ({ w: '', r: '', t: '', d: '', rpe: '', done: false }))
  };
}
/* Der Plan läuft als Rotation: Nach dem zuletzt trainierten oder übersprungenen Tag kommt der nächste.
   Ein übersprungener Tag (p.skip) ist kein Training: Er zählt nirgends, nur die Rotation geht weiter. */
function nextDay(p) {
  if (!p || !p.days.length) return null;
  const last = S.workouts.find((w) => w.planId === p.id);
  const sk = p.skip && p.days.some((d) => d.id === p.skip.dayId) ? p.skip : null;
  const from = sk && (!last || sk.at > last.startedAt) ? sk.dayId : last ? last.dayId : null;
  if (!from) return p.days[0];
  const i = p.days.findIndex((d) => d.id === from);
  return p.days[(i + 1) % p.days.length] || p.days[0];
}
function skipDay(p, dayId) {
  const day = p.days.find((d) => d.id === dayId); if (!day) return;
  S.ui.skipped = { planId: p.id, dayName: day.name, prev: p.skip || null };
  p.skip = { dayId, at: Date.now() };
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
    <p><strong>${esc(u.dayName)} übersprungen.</strong> Kein Problem, dein Plan und dein Fortschritt bleiben. ${nd ? `Als Nächstes kommt ${esc(nd.name)}.` : ''}</p>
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
  const pos = cyclePos(p), r = curRir(p);
  S.active = { id: uid(), planId: p.id, planName: p.name, dayId: day.id, dayName: day.name, startedAt: Date.now(), cycle: pos.cycle, week: pos.week, deload: !!(r && r.deload), exercises: day.exercises.map((ex) => buildActiveEx(ex, p)) };
  S.ui.confirm = null; save(); requestWake();
  go('training'); window.scrollTo(0, 0);
}
function workoutStats(w) {
  let sets = 0, vol = 0, dist = 0, sec = 0;
  (w.exercises || []).forEach((e) => e.sets.forEach((s) => { sets++; vol += (s.weight || 0) * (s.reps || 0); dist += s.dist || 0; sec += s.sec || 0; }));
  return { sets, vol, dist, sec };
}
function savedSet(s, mode, km) {
  const rpe = num(s.rpe);
  if (mode === 'zeit') return { sec: parseDur(s.t) || 0, weight: num(s.w) || 0, rpe };
  if (mode === 'strecke') return { dist: parseDist(s.d, km) || 0, sec: parseDur(s.t, 'min') || 0, rpe };
  return Object.assign({ weight: num(s.w) || 0, reps: num(s.r) || 0, rpe }, s.drop ? { drop: true } : {});
}
/* Übungen, die im Training dazukamen und Sätze haben */
const addedExercises = (a) => (a ? a.exercises.filter((e) => e.added && e.sets.some((s) => s.done)) : []);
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
  return names;
}
function finishWorkout(toPlan) {
  const a = S.active; if (!a) return;
  const taken = toPlan ? addToPlan(a) : [];
  // Vergessen abzuschließen: das Training endete mit dem letzten Haken
  const end = isStale(a) ? a.lastAt || a.startedAt : Date.now(), sec = Math.round((end - a.startedAt) / 1000);
  const w = {
    id: a.id, planId: a.planId, dayId: a.dayId, dayName: a.dayName, startedAt: a.startedAt, finishedAt: end,
    cycle: a.cycle || 1, week: a.week || null, deload: !!a.deload,
    duration: sec > 0 && sec <= WORKOUT_MAX ? sec : null,
    exercises: a.exercises.map((e) => ({ name: e.name, mode: e.mode || 'kraft', target: e.target, sets: e.sets.filter((s) => s.done).map((s) => savedSet(s, e.mode || 'kraft', targetKm(e.target.reps))) })).filter((e) => e.sets.length)
  };
  S.workouts.unshift(w); sortWorkouts();
  S.active = null; restT = null; S.ui.confirm = null; S.ui.setAsk = null;
  save(); releaseWake();
  S.ui.openHist = w.id; S.ui.feedbackId = w.id;
  if (taken.length) S.ui.flash = `${taken.join(', ')} ${taken.length === 1 ? 'ist' : 'sind'} jetzt fest in „${w.dayName}“.`;
  go('auswertung');
}
/* Längste Dauer, die noch als echtes Training gilt. Darüber wurde das Abschließen vergessen. */
const WORKOUT_MAX = 5 * 3600, STALE_MS = 3 * 3600e3;
const minutesOf = (w) => (w.duration > 0 && w.duration <= WORKOUT_MAX ? Math.round(w.duration / 60) : null);
const isStale = (a) => !!a && Date.now() - (a.lastAt || a.startedAt) > STALE_MS;
/* Zeitpunkt des letzten Hakens. Nach langer Lücke wird nur nachgetragen, dann bleibt der alte Zeitpunkt. */
function markSetAt() { const a = S.active; if (a && !isStale(a)) a.lastAt = Date.now(); }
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
/* Tippfehler in einem Satz: {f: Feld, text, soft}. soft = nur einmal nachfragen. */
function setProblem(s, e) {
  const mode = e.mode || 'kraft', w = num(s.w);
  if (mode !== 'strecke' && str(s.w) !== '' && (w == null || w < 0 || w > 700)) return { f: 'w', text: 'Prüf bitte das Gewicht. Erlaubt sind Zahlen von 0 bis 700 kg.' };
  if (mode === 'zeit') { const t = parseDur(s.t); return t > 0 && t <= 7200 ? null : { f: 't', text: 'Prüf bitte die Zeit, zum Beispiel 45 oder 1:30.' }; }
  if (mode === 'strecke') {
    const d = parseDist(s.d, targetKm(e.target.reps)), t = parseDur(s.t, 'min');
    if (!(d > 0 && d <= 400000)) return { f: 'd', text: 'Prüf bitte die Strecke.' };
    return t > 0 && t <= 86400 ? null : { f: 't', text: 'Prüf bitte die Zeit, zum Beispiel 25:30.' };
  }
  const r = num(s.r);
  if (!(r >= 1 && r <= 300) || r % 1) return { f: 'r', text: 'Trag ganze Wiederholungen ein, mindestens 1. Hast du keine geschafft, lass den Satz offen.' };
  const last = w > 0 && !ASSISTED.test(e.name) ? lastPerformance(e.name, null, mode) : null, top = last ? Math.max(0, ...last.sets.map((x) => x.weight || 0)) : 0;
  if (top && w > top * 2 && w > top + 15) return { f: 'w', soft: true, text: `${fmt(w, 2)} kg ist viel mehr als zuletzt (${fmt(top, 2)} kg). Stimmt das, hak einfach noch einmal ab.` };
  return null;
}
const findEx = (id) => S.active && S.active.exercises.find((e) => e.id === id);
function findPlanEx(planId, dayId, exId) { const p = planById(planId), d = p && p.days.find((x) => x.id === dayId); return d ? { p, d, ex: d.exercises.find((e) => e.id === exId) } : {}; }
/* default values for a set: what the app would fill in when you just tick it */
function setDefaults(e) {
  const sug = e.sug || {}, mode = e.mode || 'kraft', km = targetKm(e.target.reps);
  if (mode === 'zeit') { const rg = parseRangeSec(e.target.reps); const sec = sug.sec || (rg ? rg.lo : null); return { t: sec ? (sec < 60 ? String(sec) : fmtTime(sec)) : '', w: sug.weight ? fmt(sug.weight, 2) : '' }; }
  if (mode === 'strecke') { const d = parseDist(e.target.reps) || sug.dist; return { d: d ? (km ? fmt(d / 1000, 2) : String(d)) : '', t: sug.sec ? fmtTime(sug.sec) : '' }; }
  const r = parseRange(e.target.reps);
  return { w: sug.weight ? fmt(sug.weight, 2) : '', r: sug.reps ? String(sug.reps) : r ? String(r.lo) : '' };
}
/* returns the id of an input that still needs a value, or null when the set could be ticked */
function completeSet(e, i) {
  const s = e.sets[i], dv = setDefaults(e), mode = e.mode || 'kraft';
  const need = mode === 'zeit' ? ['t'] : mode === 'strecke' ? ['d', 't'] : ['r'];
  ['w', 'r', 't', 'd'].forEach((f) => { if (s[f] === '' && dv[f] && !(s.drop && f === 'r')) s[f] = dv[f]; }); // beim Dropsatz Wiederholungen selbst eintragen
  const miss = need.find((f) => str(s[f]) === '' || (f === 't' ? parseDur(s[f], mode === 'strecke' ? 'min' : null) == null : num(s[f]) == null));
  return miss ? `${miss}-${e.id}-${i}` : null;
}

/* ---------- beep ---------- */
let actx = null;
function ensureAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function beep() {
  try {
    if (actx) {
      const t = actx.currentTime;
      [0, 0.28].forEach((off) => {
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
  const cb = document.getElementById('ex-title-close'); if (cb) cb.focus();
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
  const pf = S.profile || {};
  x.swap = { running: true, items: [], error: null }; render();
  const prompt = `Nenne 5 gleichwertige Alternativen zur Übung "${x.name}". Kontext: ${p ? typeOf(p.type).label + '-Plan' : 'Trainingsplan'}${day ? ', Trainingstag ' + day : ''}, Level: ${labelOf(LEVELS, pf.level || 'leicht')}, Equipment: ${labelOf(EQUIP, pf.equipment || 'gym')}.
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
function renameEx(ex, name) { const old = modeOf(ex); ex.name = name; ex.mode = detectMode(name, ex.reps); if (ex.mode !== old) ex.reps = DEFAULT_TARGET[ex.mode]; }
function applySwap(newName) {
  const x = S.ui.exs; newName = str(newName); if (!x || !newName) return;
  const ctx = x.ctx;
  if (ctx.kind === 'plan') { const { ex } = findPlanEx(ctx.planId, ctx.dayId, ctx.exId); if (ex) renameEx(ex, newName); }
  else if (ctx.kind === 'session') {
    const e = findEx(ctx.exId);
    if (e) {
      const p = planById(S.active.planId), oldMode = e.mode;
      e.name = newName; e.mode = detectMode(newName, e.target.reps);
      if (e.mode !== oldMode) e.target = Object.assign({}, e.target, { reps: DEFAULT_TARGET[e.mode], label: intensity(e.target.rpe, p, e.mode) });
      e.sug = suggestion({ name: newName, mode: e.mode, reps: e.target.reps, sets: e.target.sets, rpe: e.target.rpe }, p);
      if (e.mode !== oldMode) e.sets.forEach((s) => { if (!s.done) Object.assign(s, { w: '', r: '', t: '', d: '' }); });
      if (x.scope === 'plan' && e.planExId && p) { p.days.forEach((d) => d.exercises.forEach((pe) => { if (pe.id === e.planExId) renameEx(pe, newName); })); }
    }
  }
  S.ui.exs = null; S.ui.flash = `Getauscht: ${x.name} → ${newName}`;
  save(); render();
}
function guideHtml(d) {
  const list = (items, tag) => `<${tag}>${items.map((v) => `<li>${esc(v)}</li>`).join('')}</${tag}>`;
  return `${d.setup ? `<section><h4>Ausgangsposition</h4><p>${esc(d.setup)}</p></section>` : ''}
    <section><h4>Ausführung</h4>${list(d.steps || [], 'ol')}</section>
    ${d.cues && d.cues.length ? `<section><h4>Darauf achten</h4>${list(d.cues, 'ul')}</section>` : ''}
    ${d.mistakes && d.mistakes.length ? `<section><h4>Häufige Fehler</h4>${list(d.mistakes, 'ul')}</section>` : ''}
    ${d.breathing ? `<section><h4>Atmung</h4><p>${esc(d.breathing)}</p></section>` : ''}
    ${d.extra ? `<section><h4>Intensitätstechnik</h4><p>${esc(d.extra)}</p></section>` : ''}`;
}
function renderSheet() {
  const el = $('#sheet'), x = S.ui.exs;
  if (!x) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); } return; }
  const scrollTop = el.querySelector('.sheet-body') ? el.querySelector('.sheet-body').scrollTop : 0;
  el.hidden = false; syncSheetLock();
  const g = guideFor(x.name), grp = CAT.groups[exGroup(x.name)] || null;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.name + ' richtige Ausführung');
  let body = '';
  if (x.tab === 'info') {
    body = `${x.hint ? `<p class="note">Dein Plan: ${esc(x.hint)}</p>` : ''}
      ${g ? guideHtml(g) : '<p class="muted">Das ist eine eigene Übung, dafür gibt es keine fertige Anleitung. Schau dir ein Video an oder lass sie dir von Claude erklären.</p>'}
      ${x.info && x.info.running ? '<div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div>' : ''}
      ${x.info && x.info.error ? `<p class="err">${esc(x.info.error)}</p>` : ''}
      <div class="btn-row"><a class="btn" href="${yt}" target="_blank" rel="noopener">Videos auf YouTube ↗</a>
      <button class="btn ${g ? 'ghost' : 'primary'}" type="button" data-act="ex-explain">${g ? 'Von Claude neu erklären lassen' : 'Von Claude erklären lassen'}</button></div>
      <p class="small muted">Bei Schmerzen abbrechen, und im Zweifel die Technik von einer Trainerin oder einem Trainer prüfen lassen.</p>`;
  } else if (x.tab === 'note') {
    body = `<label class="field" for="ex-note">Deine Notiz zu dieser Übung<textarea id="ex-note" rows="4" placeholder="z. B. Sitz auf Stufe 4, Griff eng, linke Schulter zwickt bei tiefen Wiederholungen" data-bind="exnote">${esc(noteOf(x.name))}</textarea></label>
      <p class="small muted">Wird automatisch gespeichert und erscheint bei dieser Übung in allen Plänen und im Training.</p>
      ${x.hint ? `<p class="note">Hinweis aus dem Plan: ${esc(x.hint)}</p>` : ''}
      ${detectMode(x.name, '') === 'kraft' && !ASSISTED.test(x.name) ? weightsForm(x) : ''}`;
  } else {
    const alts = catAlternatives(x.name);
    const sw = x.swap;
    body = `${x.ctx.kind === 'session' ? `<div class="seg" role="group" aria-label="Wie lange tauschen"><button type="button" aria-pressed="${x.scope === 'today'}" data-act="swap-scope" data-val="today">Nur heute</button><button type="button" aria-pressed="${x.scope === 'plan'}" data-act="swap-scope" data-val="plan">Auch im Plan</button></div>` : ''}
      ${alts.length ? `<section><h4>Gleiche Muskeln${grp ? ': ' + esc(grp.why) : ''}</h4><div class="swap">${alts.map((it) => `<button class="swap-item" type="button" data-act="swap-pick" data-name="${esc(it.name)}"><span>${esc(it.name)}</span>${it.why ? `<small>${esc(it.why)}</small>` : ''}</button>`).join('')}</div></section>`
        : '<p class="small muted">Für diese Übung kenne ich keine eingebauten Alternativen. Claude findet welche.</p>'}
      <section><h4>Vorschläge von Claude</h4>
        ${sw && sw.running ? '<div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div>' : ''}
        ${sw && sw.error ? `<p class="err">${esc(sw.error)}</p>` : ''}
        ${sw && sw.items.length ? `<div class="swap">${sw.items.map((it) => `<button class="swap-item" type="button" data-act="swap-pick" data-name="${esc(it.name)}"><span>${esc(it.name)}</span>${it.why ? `<small>${esc(it.why)}</small>` : ''}</button>`).join('')}</div>` : ''}
        ${sw && sw.running ? '' : `<button class="btn" type="button" data-act="swap-ai">${sw && sw.items.length ? 'Andere Vorschläge holen' : 'Claude nach passenden Übungen fragen'}</button>`}
        <p class="small muted">Claude berücksichtigt deine Trainingsart, dein Level und dein Equipment.</p>
      </section>
      <section><h4>Eigene Übung</h4><div class="add-ex"><input class="inp" id="swap-custom" autocomplete="off" data-ac="ex" placeholder="Name der Übung" value="${esc(x.custom)}" data-bind="exs" data-f="custom"><button class="btn" type="button" data-act="swap-custom">Tauschen</button></div></section>`;
  }
  el.innerHTML = `<div class="sheet-backdrop" data-act="ex-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="ex-title">
      ${sheetHead(esc(grp ? grp.label : 'Übung'), esc(x.name), 'ex-close', 'ex-title')}
      <div class="sheet-tabs seg three" role="tablist">${[['info', 'Anleitung'], ['note', noteOf(x.name) ? 'Notiz & kg •' : 'Notiz & kg'], ['swap', 'Tauschen']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${x.tab === k}" aria-pressed="${x.tab === k}" data-act="ex-tab" data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="sheet-body">${g && x.tab === 'info' && g.muscles ? `<p class="small muted">${esc(g.muscles)}</p>` : ''}${body}</div>
    </div>`;
  const b = el.querySelector('.sheet-body'); if (b && scrollTop) b.scrollTop = scrollTop;
}

/* Eigene Gewichte eines Geräts eintragen, z. B. für einen Kabelturm mit ungleichen Stufen */
function weightsText(x) {
  const own = ownWeights(x.name), raw = x.wtext, r = raw == null ? { list: own || [], error: '' } : parseWeights(raw);
  if (r.error) return `<span class="err">${esc(r.error)}</span>`;
  return r.list.length ? `<strong class="num">${r.list.length} Gewichte:</strong> <span class="num">${r.list.map((v) => fmt(v, 2)).join(' · ')} kg</span>` : '<span class="muted">Schreib alle Gewichte auf, die am Gerät stehen. Die Vorschläge nehmen dann nur noch diese.</span>';
}
const weightsForm = (x) => `<section><h4>Gewichte an diesem Gerät</h4>
    <label class="field">Vom leichtesten zum schwersten, in kg<input id="ex-weights" autocomplete="off" autocapitalize="off" placeholder="z. B. 5 7 9 14 18 23 30 36" value="${esc(x.wtext != null ? x.wtext : (ownWeights(x.name) || []).map((v) => fmt(v, 2)).join('  '))}" data-bind="exw"></label>
    <p class="small" id="ex-weights-out" aria-live="polite">${weightsText(x)}</p><div class="stack" id="ex-weights-more">${weightsMore(x)}</div></section>`;
/* Alles unter dem Feld, ändert sich beim Tippen mit: Liste übernehmen, entfernen, auf andere Übungen übertragen, sonst feste Schritte */
function weightsMore(x) {
  const own = ownWeights(x.name), seen = own || x.wtext ? [] : loggedWeights(x.name), key = sameKey(x.name), step = (S.exset[exSlug(x.name)] || {}).step;
  const others = own ? [...new Map(S.plans.flatMap((p) => p.days).flatMap((d) => d.exercises).filter((e) => sameKey(e.name) !== key && !ASSISTED.test(e.name) && modeOf(e) === 'kraft' && ((catEntry(e.name) || {}).e || 'gym') === 'gym').map((e) => [sameKey(e.name), e.name])).values()] : [];
  const same = (n) => JSON.stringify(ownWeights(n)) === JSON.stringify(own);
  return `${seen.length > 2 ? `<button class="btn sm" type="button" data-act="ex-w-seen">Meine bisherigen übernehmen: ${esc(seen.slice(0, 6).map((v) => fmt(v, 2)).join(' · '))}${seen.length > 6 ? ' …' : ''}</button>` : ''}
    ${others.length ? `<div class="field"><span>Gleiches Gerät? Tipp an, wofür die Liste auch gilt:</span><div class="chips">${others.map((n) => `<button class="chip" type="button" aria-pressed="${same(n)}" data-act="ex-w-copy" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>` : ''}
    ${own ? '<button class="btn sm ghost" type="button" data-act="ex-w-clear">Liste entfernen</button>' : `<h4>Oder gleichmäßige Schritte</h4>
    <div class="step-seg" role="group" aria-label="Gewichtsschritte">${[['auto', `Auto · ${fmt(stepAuto(x.name), 2)}`], ...STEPS.slice().reverse().map((v) => [String(v), fmt(v, 2)])].map(([v, l]) => `<button type="button" aria-pressed="${v === 'auto' ? !step : step === +v}" data-act="ex-step" data-val="${v}">${l}</button>`).join('')}</div>
    <p class="small muted">In welchen kg-Schritten das Gewicht an diesem Gerät hochgeht. Die Vorschläge runden darauf. „Auto“ richtet sich nach dem Gerät und deinen bisherigen Einträgen.</p>`}`;
}
/* Neue Gewichte oder Schritte: Vorschläge im laufenden Training neu rechnen */
function resuggest(name) {
  if (!S.active) return;
  const ap = planById(S.active.planId);
  S.active.exercises.forEach((e) => { if (sameKey(e.name) === sameKey(name)) e.sug = suggestion({ name: e.name, mode: e.mode, sets: e.target.sets, reps: e.target.reps, rpe: e.target.rpe }, ap); });
}
function setWeights(name, list) {
  const k = exSlug(name), o = Object.assign({}, S.exset[k]);
  if (list && list.length > 1) o.weights = list.slice(); else delete o.weights;
  if (Object.keys(o).length) S.exset[k] = o; else delete S.exset[k];
  resuggest(name);
}

/* ---------- small view parts ---------- */
const moreBtn = (name, hint, ctx) => `<button class="more-btn" type="button" aria-label="${esc(name)}: Anleitung, Notiz, Tauschen" data-act="ex-open" data-name="${esc(name)}" data-hint="${esc(hint || '')}" data-ctx="${esc(JSON.stringify(ctx))}">${svgI('more', 18)}</button>`;
const typeTag = (p) => `<span class="type-tag t-${esc(p.type)}">${esc(typeOf(p.type).label)}</span>`;
const myNote = (name) => { const n = noteOf(name); return n ? `<p class="my-note">${svgI('pen', 13)}<span>${esc(n)}</span></p>` : ''; };
function exDose(ex, p, raw) {
  const r = raw ? null : curRir(p);
  const sets = r && r.deload ? deloadSets(ex.sets) : ex.sets;
  return `${sets} × ${esc(ex.reps)}${raw ? (ex.rpe ? ' · RPE ' + fmt(ex.rpe) : '') : ' · ' + esc(targetLabel(ex, p))}`;
}
function exLi(ex, p, day, opts) {
  opts = opts || {};
  const n = noteOf(ex.name), g = ssInfo(day.exercises)[day.exercises.indexOf(ex)];
  return `<li class="${g ? 'ss-in' + (g.last ? ' ss-last' : '') : ''}"><div class="ex-main"><span class="ex-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}${g && g.first ? ' <span class="ss-tag">Supersatz</span>' : ''}</span>
    <span class="ex-dose">${exDose(ex, p, opts.raw)}${opts.rest && ex.rest ? ' · Pause ' + fmtTime(ex.rest) : ''}</span>
    ${ex.notes ? `<small class="ex-note">${esc(ex.notes)}</small>` : ''}${n ? `<small class="ex-mynote">${svgI('pen', 11)} ${esc(n)}</small>` : ''}</div>
    ${opts.raw ? '' : moreBtn(ex.name, ex.notes, { kind: 'plan', planId: p.id, dayId: day.id, exId: ex.id })}</li>`;
}
function planSwitch(withAdd) {
  if (S.plans.length < 2 && !withAdd) return '';
  return `<div class="plan-switch" role="group" aria-label="Pläne">${S.plans.map((p) => `<button class="pchip" type="button" aria-pressed="${p.id === S.sel}" data-act="plan-sel" data-id="${p.id}"><i class="tdot t-${esc(p.type)}"></i>${esc(p.name)}</button>`).join('')}
    ${withAdd ? `<button class="pchip add" type="button" data-act="go-create" data-tab="new">${svgI('plus', 14)} Neuer Plan</button>` : ''}</div>`;
}
function cycleBar(p) {
  const pos = cyclePos(p), wk = pos.week, n = cycleDef(p, pos.cycle).weeks, r = weekRir(p, wk, pos.cycle), ph = phaseOf(p, wk, pos.cycle);
  const cells = Array.from({ length: n }, (_, i) => `<span class="${i + 1 < wk ? 'on' : i + 1 === wk ? 'now' : ''}"></span>`).join('');
  const label = wk < 1 ? `Start am ${dateShort(planStart(p))}`
    : wk <= n ? `${p.repeat ? `Zyklus ${pos.cycle} · ` : ''}Woche ${wk}/${n}${ph ? ' · ' + esc(ph.name) : ''}${r ? (r.deload ? ' · Deload' : ` · ${esc(r.label)} im Tank`) : ''}`
    : `Zyklus beendet (${n} Wochen)`;
  return `<div class="cycle"><span class="small muted num">${label}</span><div class="cycle-track" style="grid-template-columns:repeat(${n},1fr)">${cells}</div></div>`;
}
const rirCells = (rir, n, now) => `<div class="rir-row"${n <= 8 ? ` style="grid-template-columns:repeat(${Math.max(n, 5)},minmax(0,1fr))"` : ''}>${Array.from({ length: n }, (_, i) => { const v = parseRir(rir[i]); return `<span class="rir-cell ${i + 1 === now ? 'now' : ''} ${v && v.deload ? 'dl' : ''}"><small>W${i + 1}</small><b>${!v ? '–' : v.deload ? 'D' : esc(v.label)}</b></span>`; }).join('')}</div>`;
const hasTank = (rir) => (rir || []).some((v) => { const r = parseRir(v); return r && !r.deload; });
function rirRow(p) {
  const pos = cyclePos(p), d = cycleDef(p, pos.cycle), wk = pos.week, nx = cycleDef(p, pos.cycle + 1), more = p.repeat && nx.from === pos.cycle + 1;
  if (!(d.rir || []).some((v) => v != null && v !== '')) return '';
  return `<div class="stack" style="gap:6px"><p class="small"><strong>${hasTank(d.rir) ? 'Wiederholungen im Tank pro Woche' : 'Deload im Zyklus'}${p.repeat && (pos.cycle > 1 || more) ? `, Zyklus ${pos.cycle}` : ''}</strong></p>${rirCells(d.rir, d.weeks, wk)}
    ${more ? `<p class="small"><strong>Danach, Zyklus ${pos.cycle + 1}</strong></p>${rirCells(nx.rir, nx.weeks, 0)}` : ''}
    ${d.from === 1 && Array.isArray(p.phases) && p.phases.length ? `<ul class="phase-list">${p.phases.map((ph) => `<li class="${wk >= ph.from && wk <= ph.to ? 'now' : ''}"><span class="num">W${ph.from}${ph.to !== ph.from ? '–' + ph.to : ''}</span><span><strong>${esc(ph.name)}.</strong> ${esc(ph.text)}</span></li>`).join('')}</ul>` : ''}
    ${p.repeat && !more ? '<p class="small muted">Danach beginnt der nächste Zyklus wieder bei Woche 1, mit höheren Gewichten als im letzten Zyklus.</p>' : ''}</div>`;
}
/* Vorschlag für den nächsten Zyklus, für Pläne ohne eigene Werte je Zyklus. Geändert wird nur, wenn der Nutzer zustimmt. */
function cycleOffer(p) {
  if (!p || !p.repeat || cycleOwn(p).length || !hasTank(p.rir) || !['bodybuilding', 'kraft'].includes(p.type) || gapInfo(p)) return null;
  const pos = cyclePos(p), d = cycleDef(p, pos.cycle), fresh = pos.cycle > 1 && pos.week === 1;
  if (!fresh && (pos.week < d.weeks || pos.week < 1)) return null;
  const c = fresh ? pos.cycle : pos.cycle + 1, rir = cycleRir(p.type, baseLevel(S.profile || {}), c);
  return p.cycAck === c || JSON.stringify(rir) === JSON.stringify(cycleVals(p, c)) ? null : { c, rir };
}
function cycleOfferPanel(p) {
  const o = cycleOffer(p); if (!o) return '';
  return `<section class="panel"><h3>Zyklus ${o.c} an dein Level anpassen?</h3>
    <p class="small">Du bist jetzt eingespielt und kannst näher ans Limit gehen als im ersten Zyklus. Vorschlag für „Im Tank“:</p>${rirCells(o.rir, o.rir.length, 0)}
    <div class="btn-row"><button class="btn primary" type="button" data-act="cyc-take" data-plan="${esc(p.id)}">Übernehmen</button><button class="btn" type="button" data-act="cyc-edit" data-plan="${esc(p.id)}">Selbst einstellen</button><button class="btn ghost" type="button" data-act="cyc-keep" data-plan="${esc(p.id)}">So lassen</button></div></section>`;
}
/* Plan-Einstellungen: laufender und nächster Zyklus getrennt einstellbar */
function cycleEdit(p) {
  const pos = cyclePos(p), now = Math.max(1, pos.cycle), c = p.repeat && S.ui.cycSel === 'next' ? now + 1 : now, vals = cycleVals(p, c), inherit = c > now && cycleDef(p, c).from !== c;
  const strength = ['bodybuilding', 'kraft'].includes(p.type), lvl = baseLevel(S.profile || {}), best = strength ? JSON.stringify(cycleRir(p.type, lvl, c)) : '';
  return `<section class="cyc-edit"><h4>Wiederholungen im Tank pro Woche</h4>
    ${p.repeat ? `<div class="seg" role="group" aria-label="Zyklus"><button type="button" aria-pressed="${c === now}" data-act="cyc-sel" data-val="now">Zyklus ${now} (jetzt)</button><button type="button" aria-pressed="${c !== now}" data-act="cyc-sel" data-val="next">Ab Zyklus ${now + 1}</button></div>` : ''}
    ${inherit ? `<p class="small muted">Zurzeit wie Zyklus ${now}. Sobald du hier etwas änderst, hat er eigene Werte.</p>` : ''}
    <div class="cyc-len"><span>Länge</span><button class="icon-btn" type="button" data-act="cyc-len" data-c="${c}" data-val="-1" aria-label="Eine Woche kürzer" ${vals.length < 2 ? 'disabled' : ''}>−</button><b class="num">${vals.length} ${vals.length === 1 ? 'Woche' : 'Wochen'}</b><button class="icon-btn" type="button" data-act="cyc-len" data-c="${c}" data-val="1" aria-label="Eine Woche länger">+</button></div>
    <div class="rir-edit">${vals.map((v, i) => `<label><small>W${i + 1}</small><input id="plan-rir-${i}" autocomplete="off" autocapitalize="characters" value="${esc(v == null ? '' : String(v))}" data-bind="rir" data-i="${i}" data-c="${c}"></label>`).join('')}</div>
    <p class="err" id="rir-msg" role="alert" hidden></p>
    <p class="small muted">Zahl, Bereich wie 0-1 oder D für Deload. Leer = Wert der Übung. Bei 0-1 gilt für große Übungen wie Kniebeuge 1, für kleine wie Curls 0.</p>
    ${strength ? `<div class="cyc-pre"><span class="small muted">Oder eine Vorlage nehmen:</span>${CYCLE_PRESETS[p.type].map((x, i) => `<button class="chip-card" type="button" aria-pressed="${JSON.stringify(x.rir) === JSON.stringify(vals)}" data-act="cyc-preset" data-c="${c}" data-val="${i}"><span>${esc(x.name)}${JSON.stringify(x.rir) === best ? ' <em>passt zu deinem Level</em>' : ''}</span><small class="num">${x.rir.map((v) => (v === 'D' ? 'Deload' : String(v).replace('-', '–'))).join(' · ')}</small></button>`).join('')}</div>` : ''}</section>`;
}
/* Hinweis zum Deload: Woche davor, Woche selbst und Start des neuen Zyklus. Nur versprechen, was belegt ist. */
function deloadNote(p) {
  if (!p || gapInfo(p)) return '';
  const pos = cyclePos(p), n = cycleDef(p, pos.cycle).weeks, dl = (w) => !!(weekRir(p, w, pos.cycle) || {}).deload, box = (t, x, more) => `<section class="panel deload-note"><strong>${t}</strong><p class="small muted">${x}</p>${more ? `<p class="small">${termBtn('deload', 'Was ist ein Deload?')}</p>` : ''}</section>`;
  if (pos.week < 1 || pos.week > n) return '';
  if (dl(pos.week)) return box('Deload-Woche', 'Diese Woche trainierst du leichter: weniger Sätze, weniger Gewicht, nie bis ans Limit. Geh trotzdem hin, denn eine ganz freie Woche kann etwas Kraft kosten.', true);
  if (dl(pos.week + 1)) return box('Nächste Woche ist Deload', 'Dann wird es eine Woche leichter, damit du dich erholst. Diese Woche trainierst du normal nach Plan.', true);
  const start = planStart(p) + (pos.abs - 1) * 7 * DAY;
  const before = pos.cycle > 1 ? cycleDef(p, pos.cycle - 1) : null;
  if (before && pos.week === 1 && (weekRir(p, before.weeks, pos.cycle - 1) || {}).deload && !S.workouts.some((w) => w.planId === p.id && w.startedAt >= start)) return box(`Zyklus ${pos.cycle} beginnt`, 'Der Deload ist vorbei. Ab jetzt trainierst du wieder normal und steigerst dich Woche für Woche.');
  return '';
}
const flash = () => { const f = S.ui.flash; S.ui.flash = null; return f ? `<p class="flash" role="status">${esc(f)}</p>` : ''; };

/* ---------- views ---------- */
function startChoices() {
  return `<div class="choices">
    <button class="choice primary" type="button" data-act="go-create" data-tab="new">Plan erstellen<small>In einer Minute, für Bodybuilding, Kraft, Hyrox, Ausdauer und mehr</small></button>
    <button class="choice" type="button" data-act="go-create" data-tab="import">Vorhandenen Plan einfügen<small>Zum Beispiel aus deinem Claude-Chat</small></button>
    <div class="choice-row"><button class="choice" type="button" data-act="manual-plan">Selbst zusammenstellen</button><button class="choice" type="button" data-act="example-load">Beispielplan</button></div>
  </div>`;
}
function viewWelcome() {
  return `<section class="hero"><p class="eyebrow">Dein Trainingsbuch</p><h2>Plan holen, eintragen, besser werden.</h2>
    <p>Ein paar Fragen, und du hast einen Plan für dein Ziel. Im Training trägst du Sätze, Gewicht, Zeit oder Strecke ein, und die App sagt dir, was du beim nächsten Mal anpeilen solltest.</p></section>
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
  const r = curRir(p), deload = !!(r && r.deload), rec = recoveryCheck(p, day), tired = rec ? rec.tired : [];
  return day.exercises.map((ex) => {
    const mode = modeOf(ex), s = suggestion(Object.assign({}, ex, { rpe: targetRpe(ex, p) }), p);
    const up = s && mode === 'kraft' && !deload && s.prev && s.weight > s.prev ? s.weight - s.prev : 0;
    const val = !s ? '' : mode === 'strecke' ? (s.sec ? '≤ ' + fmtTime(s.sec) : '') : mode === 'zeit' ? (s.sec ? fmtDur(s.sec) : '') : s.weight ? fmt(s.weight, 2) + ' kg' : s.reps ? s.reps + ' Wdh.' : '';
    return { ex, val, up, isNew: !s, hold: tired.some((m) => (loadOf(ex.name)[m] || 0) >= 0.5), sets: deload ? deloadSets(ex.sets) : ex.sets };
  });
}
// Dauer: wie beim letzten Mal an diesem Tag, sonst grob aus Sätzen und Pausen. Auf 5 Minuten gerundet.
function dayMinutes(rows, lastW, deload) {
  const real = !deload && lastW && !lastW.deload && minutesOf(lastW) || 0;
  if (real >= 15 && real <= 180) return Math.round(real / 5) * 5;
  return Math.max(5, Math.round(planSec(rows) / 300) * 5);
}
function planHead(p) {
  const pos = cyclePos(p), wk = pos.week, n = cycleDef(p, pos.cycle).weeks, r = weekRir(p, wk, pos.cycle);
  const label = wk < 1 ? `Start am ${dateShort(planStart(p))}` : wk > n ? 'Zyklus beendet' : `${p.repeat && pos.cycle > 1 ? `Zyklus ${pos.cycle} · ` : ''}Woche ${wk} von ${n}${r && r.deload ? ' · Deload' : ''}`;
  return `<button class="plan-line" type="button" data-act="go" data-to="plan" aria-label="${esc(p.name)}, ${label}. Plan ansehen"><strong>${esc(p.name)}</strong>${svgI('chev', 16)}<span class="small muted num">${label}</span></button>`;
}
// Umschalter für die Tage des Plans: angesehen wird sofort, gestartet erst mit dem Knopf unten.
// Haken = diese Woche schon trainiert, blauer Punkt = als Nächstes dran.
function dayChips(p, nd, sel) {
  if (p.days.length < 2) return '';
  const monday = weekStart(Date.now());
  return `<div class="day-chips" role="group" aria-label="Trainingstag">${p.days.map((d) => {
    const next = nd && d.id === nd.id, done = !next && S.workouts.some((w) => w.planId === p.id && w.dayId === d.id && weekStart(w.startedAt) === monday);
    return `<button type="button" aria-pressed="${d.id === sel.id}" data-act="day-sel" data-id="${esc(d.id)}">${next ? '<i class="dot"></i>' : done ? svgI('check', 15) : ''}<span>${esc(d.name)}</span>${d.week ? `<small>${esc(d.week)}</small>` : ''}${next || done ? `<span class="sr">${next ? ', ist dran' : ', diese Woche erledigt'}</span>` : ''}</button>`;
  }).join('')}</div>`;
}
function dayRow(r, p, day, g) {
  const ex = r.ex, ctx = { kind: 'plan', planId: p.id, dayId: day.id, exId: ex.id }, n = noteOf(ex.name);
  return `<li class="${g ? 'ss-in' : ''}"><button class="day-row" type="button" data-act="ex-open" data-name="${esc(ex.name)}" data-hint="${esc(ex.notes || '')}" data-ctx="${esc(JSON.stringify(ctx))}">
    <span class="ex-main"><span class="ex-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}</span><span class="ex-dose">${exDose(ex, p)}</span>${n ? `<small class="ex-mynote">${svgI('pen', 11)} ${esc(n)}</small>` : ''}</span>
    <span class="day-val num">${r.up ? `<span class="up${r.hold ? ' hold' : ''}">${svgI('up', 12)}<span class="sr">Steigerung </span>+${fmt(r.up, 2)}</span>` : ''}${r.val ? `<b>${r.val}</b>` : r.isNew ? '<small class="muted">neu</small>' : ''}</span></button></li>`;
}
function dayCard(p, day) {
  const r = curRir(p), deload = !!(r && r.deload), rows = dayPreview(p, day), ss = ssInfo(day.exercises);
  const lastW = S.workouts.find((w) => w.planId === p.id && w.dayId === day.id), sets = rows.reduce((a, x) => a + x.sets, 0), ups = rows.filter((x) => x.up && !x.hold).length;
  const pill = deload ? '<span class="pill-up calm">Deload-Woche</span>' : ups && !rows.some((x) => x.hold) ? `<span class="pill-up">${svgI('up', 12)}${ups} ${ups === 1 ? 'Steigerung' : 'Steigerungen'}</span>` : '';
  return `<article class="panel day-card">
    <div class="day-top"><div><h2 class="${day.name.length > 18 ? 'long xl' : day.name.length > 9 ? 'long' : ''}">${esc(day.name)}</h2>
      ${rows.length ? `<p class="small muted num">${sets} ${sets === 1 ? 'Satz' : 'Sätze'} · etwa ${dayMinutes(rows, lastW, deload)} min</p>` : ''}
      <p class="small muted num">${lastW ? `Zuletzt ${esc(new Date(lastW.startedAt).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }))}` : 'Noch nicht trainiert'}</p>${pill}</div>${muscleFigure(day)}</div>
    ${rows.length ? `<ul class="day-rows">${rows.map((x, i) => dayRow(x, p, day, ss[i])).join('')}</ul>` : '<p class="small muted">Dieser Tag hat noch keine Übungen.</p>'}
    ${rows.length && !deload && S.workouts.length < 10 ? `<p class="small">${termBtn(isRir(p) ? 'rir' : 'rpe', `Was heißt ${isRir(p) ? 'RIR' : 'RPE'}?`)}</p>` : ''}
  </article>`;
}
function viewTraining() {
  if (S.active) return viewSession();
  const p = curPlan();
  if (!p) return viewWelcome();
  const nd = nextDay(p), over = !p.repeat && planWeek(p) > (p.weeks || 6);
  const sel = p.days.find((d) => d.id === S.ui.trainDay) || nd;
  return `${flash()}${planSwitch(false)}${planHead(p)}
  ${over ? `<div class="panel"><h3>Dein Zyklus ist durch</h3><p class="small muted">Nach ${p.weeks} Wochen lohnt sich ein neuer Plan. Dein Verlauf bleibt erhalten.</p><button class="btn primary" type="button" data-act="go-create" data-tab="new" style="justify-self:start">Neuen Plan erstellen</button></div>` : ''}
  ${skipNote(p, nd)}
  ${gapPanel(p)}${deloadNote(p)}${cycleOfferPanel(p)}
  ${sel ? `${dayChips(p, nd, sel)}${recoveryHint(p, sel)}${dayCard(p, sel)}
  <div class="start-bar"><button class="btn primary big" type="button" data-act="start-day" data-plan="${esc(p.id)}" data-day="${esc(sel.id)}">${svgI('play', 18)} ${sel.id === nd.id ? 'Training' : sel.name.length > 18 ? 'Diesen Tag' : esc(sel.name)} starten</button></div>
  ${sel.id === nd.id ? `<button class="btn ghost skip-btn" type="button" data-act="skip-day" data-plan="${esc(p.id)}" data-day="${esc(nd.id)}">${esc(nd.name)} heute überspringen</button>` : ''}` : ''}`;
}
function rpeSelect(id, val, attrs, rir) {
  const opts = rir ? [['', '–'], ['10', '0'], ['9', '1'], ['8', '2'], ['7', '3'], ['6', '4'], ['5', '5']] : RPE_OPTS.map((o) => [o, o ? fmt(+o) : '–']);
  const cur = val === '' || val == null || !isFinite(+val) ? '' : String(Math.round(+val)); // alte ,5-Werte auf ganze runden
  return `<select id="${id}" ${attrs} aria-label="${rir ? 'Wiederholungen im Tank' : 'RPE'}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
}
function setCols(e) {
  const mode = e.mode || 'kraft', km = targetKm(e.target.reps);
  if (mode === 'zeit') return [['t', 'Zeit', 'Dauer'], ['w', 'kg', 'Gewicht']];
  if (mode === 'strecke') return [['d', km ? 'km' : 'm', 'Strecke'], ['t', 'Zeit', 'Zeit']];
  return [['w', 'kg', 'Gewicht'], ['r', 'Wdh.', 'Wiederholungen']];
}
/* Dropsatz: nur in harten Wochen (höchstens 1 im Tank), nur bei Isolationsübungen, nach dem letzten Satz */
function dropOk(e, p) {
  if ((e.mode || 'kraft') !== 'kraft' || !e.sets.length || e.sets.some((s) => s.drop) || !e.sets.every((s) => s.done)) return false;
  const c = catEntry(e.name), r = curRir(p);
  return !!(c && c.i && r && !r.deload && r.lo <= 1 && num(e.sets[e.sets.length - 1].w) > 0);
}
function viewSession() {
  const a = S.active, p = planById(a.planId);
  const rir = isRir(p);
  const total = a.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const c = S.ui.confirm, sph = phaseOf(p, a.week), ssGroups = ssInfo(a.exercises);
  // Aktuelle Übung: die erste mit offenen Sätzen, bei Supersätzen die ganze Gruppe
  const open = (x) => x.sets.some((s) => !s.done);
  const ci = a.exercises.findIndex(open), cg = ci >= 0 ? ssGroups[ci] : null;
  const isCur = (ei) => ci >= 0 && (ei === ci || (cg && ei >= cg.start && ei <= cg.end && open(a.exercises[ei])));
  const openDone = S.ui.openDone || {};
  const stale = isStale(a);
  return `${flash()}
  ${stale ? `<section class="panel stale-note"><strong>Dieses Training ist noch offen</strong><p class="small muted">Es ist vom ${esc(new Date(a.startedAt).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))}. ${done ? 'Schließ es ab, dann zählt es für diesen Tag.' : 'Du hast noch keinen Satz abgehakt.'}</p><div class="btn-row"><button class="btn" type="button" data-act="${done || openSets(a).length ? 'finish-ask' : 'discard-ask'}">${done || openSets(a).length ? 'Training abschließen' : 'Training verwerfen'}</button></div></section>` : ''}
  <section class="session-head">
    <div><p class="eyebrow">${stale ? 'Offenes Training' : 'Training läuft'}${p && S.plans.length > 1 ? ' · ' + esc(p.name) : ''}</p><h2 class="big-h">${esc(a.dayName)}</h2></div>
    <div style="text-align:right">${stale ? '' : `<span class="clock" id="elapsed">${fmtTime((Date.now() - a.startedAt) / 1000)}</span>`}<p class="small muted num">${done}/${total} Sätze</p></div>
  </section>
  <div class="progress-line" aria-hidden="true"><span style="width:${total ? (done / total) * 100 : 0}%"></span></div>
  ${sph ? `<p class="phase-note"><strong>${esc(sph.name)}:</strong> ${esc(sph.text)}</p>` : a.deload ? '<p class="phase-note"><strong>Deload:</strong> halbe Sätze, etwas leichter.</p>' : ''}
  ${sessionIntro(p)}
  ${a.exercises.map((e, ei) => {
    const mode = e.mode || 'kraft', cols = setCols(e), dv = setDefaults(e);
    const g = ssGroups[ei], grp = g ? a.exercises.slice(g.start, g.end + 1) : null;
    const d = e.sets.filter((s) => s.done).length;
    const sg = e.sug && sugText(e.sug, mode);
    const useRir = rir && mode === 'kraft';
    const complete = d === e.sets.length && d, cur = isCur(ei), nextI = cur ? e.sets.findIndex((s) => !s.done) : -1;
    const link = ei < a.exercises.length - 1 ? `<div class="ss-link${e.ss ? ' on' : ''}"><button class="ss-btn" type="button" aria-pressed="${!!e.ss}" data-act="ss-toggle" data-ex="${e.id}">${e.ss ? 'Supersatz lösen' : '+ Supersatz mit nächster'}</button></div>` : '';
    if (complete && !openDone[e.id]) {
      return `
    <article class="ex-card complete folded${g ? ' ss-in' : ''}"><button class="ex-fold" type="button" data-act="ex-unfold" data-ex="${e.id}" aria-expanded="false">
      <span class="fold-check">${ICON.check}</span><span class="fold-name">${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(e.name)}</span><span class="small muted num">${esc(setsText(e.sets.map((s) => savedSet(s, mode, targetKm(e.target.reps))).slice(0, 3), mode))}</span></button></article>
    ${link}`;
    }
    return `
    <article class="ex-card ${complete ? 'complete' : ''}${cur ? ' current' : ''}${g ? ' ss-in' : ''}">
      ${complete ? `<button class="btn ghost sm fold-btn" type="button" data-act="ex-fold" data-ex="${e.id}">Einklappen</button>` : ''}
      <header class="ex-head"><div><h3>${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(e.name)}</h3><p class="target">${e.target.sets} × ${esc(e.target.reps)} · ${esc(e.target.label || intensity(e.target.rpe, p, mode))}${e.target.rest ? ' · Pause ' + fmtTime(e.target.rest) : ''}</p></div>
        <div class="ex-head-r"><span class="count">${d}/${e.sets.length}</span>${moreBtn(e.name, e.notes, { kind: 'session', exId: e.id })}</div></header>
      ${e.sug && e.sug.lastText ? `<p class="sug"><span>Zuletzt ${dateShort(e.sug.date)}: ${esc(e.sug.lastText)}</span>${sg ? `<strong>Heute: ${esc(sg)}</strong>` : ''}${e.sug.reason ? `<em>${esc(e.sug.reason)}</em>` : ''}</p>` : ''}
      ${g && g.first ? `<p class="ss-line"><strong>Supersatz ${g.tag[0]}:</strong> je einen Satz ${grp.map((x) => esc(x.name)).join(' → ')}, ohne Pause dazwischen. Pause erst nach ${esc(grp[grp.length - 1].name)}.</p>` : ''}
      ${e.notes ? `<p class="note">${esc(e.notes)}</p>` : ''}${myNote(e.name)}
      <div class="sets">
        <div class="set-row head"><span>Satz</span><span>${cols[0][1]}</span><span>${cols[1][1]}</span><span><button class="term-h" type="button" data-act="term" data-id="${useRir ? 'rir' : 'rpe'}" aria-label="${useRir ? 'RIR' : 'RPE'} einfach erklärt">${useRir ? 'RIR' : 'RPE'}${svgI('info', 13)}</button></span><span></span></div>
        ${e.sets.map((s, i) => `
        <div class="set-row ${s.done ? 'done' : ''}${s.drop ? ' drop' : ''}${i === nextI ? ' next' : ''}">
          <span class="set-no" ${s.drop ? 'aria-label="Dropsatz"' : ''}>${s.drop ? 'D' : i + 1}</span>
          ${cols.map(([f, , aria]) => `<input id="${f}-${e.id}-${i}" inputmode="decimal" autocomplete="off" aria-label="${aria} Satz ${i + 1}" placeholder="${esc(s.drop && f === 'r' ? '' : dv[f] || (f === 't' ? 'm:ss' : ''))}" value="${esc(s[f])}" data-bind="set" data-ex="${e.id}" data-i="${i}" data-f="${f}">`).join('')}
          ${rpeSelect(`p-${e.id}-${i}`, s.rpe, `data-bind="set" data-ex="${e.id}" data-i="${i}" data-f="rpe"`, useRir)}
          <button class="tick" type="button" aria-pressed="${s.done}" aria-label="Satz ${i + 1} ${s.done ? 'nicht mehr abhaken' : 'abhaken'}" data-act="set-done" data-ex="${e.id}" data-i="${i}">${ICON.check}</button>
        </div>`).join('')}
      </div>
      ${S.ui.setAsk && S.ui.setAsk.ex === e.id ? `<p class="w-ask" role="alert">${esc(S.ui.setAsk.text)}</p>` : ''}
      ${firstWeight(e, cur, mode)}
      ${c && c.kind === 'set-del' && c.id === e.id ? `<div class="confirm"><strong>Letzten Satz löschen?</strong><p class="small">Er ist schon abgehakt, seine Werte gehen verloren.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="remove-set" data-ex="${e.id}">Satz löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
      <div class="ex-actions"><button class="btn sm" type="button" data-act="add-set" data-ex="${e.id}">+ Satz</button>${e.sets.length > 1 ? `<button class="btn sm" type="button" data-act="remove-set" data-ex="${e.id}">− Satz</button>` : ''}${dropOk(e, p) ? `<button class="btn sm drop-btn" type="button" data-act="add-drop" data-ex="${e.id}">+ Dropsatz</button>` : ''}</div>
      ${dropOk(e, p) ? '<p class="small muted">Harte Woche: Direkt nach dem letzten Satz etwa 25 % leichter und bis kurz vors Versagen weiter.</p>' : ''}
    </article>
    ${link}`;
  }).join('')}
  <div class="panel tight">
    <label class="field" for="new-ex">Übung hinzufügen</label>
    <div class="add-ex"><input class="inp" id="new-ex" autocomplete="off" data-ac="ex" placeholder="z. B. Bankdrücken" value="${esc(S.ui.newEx)}" data-bind="ui" data-f="newEx"><button class="btn" type="button" data-act="add-ex-session">Hinzufügen</button></div>
  </div>
  ${c && c.kind === 'finish' ? (() => {
    const add = done && p && p.days.some((d) => d.id === a.dayId) ? addedExercises(a) : [];
    return `${add.length ? '<div class="pop-backdrop" data-act="confirm-cancel"></div>' : ''}<div class="confirm ok${add.length ? ' pop' : ''}" role="dialog" aria-modal="${!!add.length}" aria-label="Training abschließen"><strong>Training abschließen?</strong><p class="small">${done ? `${done === 1 ? '1 Satz wird' : `${done} Sätze werden`} gespeichert.${total > done ? ` ${total - done === 1 ? '1 Satz ist' : `${total - done} Sätze sind`} noch offen und ${total - done === 1 ? 'zählt' : 'zählen'} nicht.` : ''}` : 'Du hast noch keinen Satz abgehakt. Es wird nichts gespeichert.'}</p>
    ${add.length ? `<div class="add-plan"><p><strong>Neue ${add.length === 1 ? 'Übung' : 'Übungen'} fest in deinen Plan übernehmen?</strong></p><ul>${add.map((e) => `<li>${esc(e.name)} <span class="muted">· ${(n => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`)(e.sets.filter((s) => s.done && !s.drop).length)}</span></li>`).join('')}</ul><p class="small muted">Dann ${add.length === 1 ? 'ist sie' : 'sind sie'} beim nächsten „${esc(a.dayName)}“ automatisch dabei.</p></div>
      <div class="btn-row"><button class="btn primary" type="button" data-act="finish-confirm" data-plan="1">Ja, in den Plan</button><button class="btn" type="button" data-act="finish-confirm">Nur heute</button></div>
      <button class="btn ghost" type="button" data-act="confirm-cancel" style="align-self:center">Weiter trainieren</button>`
    : `<div class="btn-row">${done ? '<button class="btn primary" type="button" data-act="finish-confirm">Speichern</button>' : ''}<button class="btn" type="button" data-act="confirm-cancel">Weiter trainieren</button></div>`}</div>`;
  })()
    : c && c.kind === 'finish-open' ? (() => {
      const os = openSets(a), n = os.length, ex = [...new Set(os.map((x) => x.e.name))];
      return `<div class="pop-backdrop" data-act="confirm-cancel"></div><div class="confirm ok pop" role="dialog" aria-modal="true" aria-label="Sätze ohne Haken"><strong>${n === 1 ? 'Ein Satz ist' : `${n} Sätze sind`} eingetragen, aber nicht abgehakt</strong>
        <p class="small">${esc(ex.slice(0, 3).join(', '))}${ex.length > 3 ? ` und ${ex.length - 3} weitere` : ''}. ${n === 1 ? 'Soll er' : 'Sollen sie'} mitzählen?</p>
        <div class="btn-row"><button class="btn primary" type="button" data-act="finish-open" data-take="1">Ja, mitspeichern</button><button class="btn" type="button" data-act="finish-open">Weglassen</button></div>
        <button class="btn ghost" type="button" data-act="confirm-cancel" style="align-self:center">Weiter trainieren</button></div>`;
    })()
    : c && c.kind === 'discard' ? `<div class="confirm"><strong>Training verwerfen?</strong><p class="small">Alle Einträge dieser Einheit gehen verloren.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="discard-confirm">Verwerfen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>`
    : `<button class="btn primary big" type="button" data-act="finish-ask">Training abschließen</button>
       <button class="btn ghost" type="button" data-act="discard-ask" style="align-self:center">Training verwerfen</button>`}`;
}

/* Plan bearbeiten: immer nur ein Tag und darin eine Übung aufgeklappt */
function planDayEdit(p, d) {
  const open = S.ui.editDay === d.id;
  const head = `<button class="day-toggle" type="button" aria-expanded="${open}" data-act="ed-day" data-day="${d.id}">
      <span><strong>${esc(d.name)}</strong><small class="muted">${esc(d.focus || d.exercises.slice(0, 3).map((e) => e.name).join(', ') || 'Noch keine Übungen')}</small></span>
      <span class="small muted num">${d.exercises.length} Üb.</span>${svgI('chev', 16)}</button>`;
  if (!open) return `<article class="day ed-day">${head}</article>`;
  const info = ssInfo(d.exercises);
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
      ${p.days.length > 1 ? `<button class="btn sm danger" type="button" data-act="day-del-ask" data-day="${d.id}">Tag entfernen</button>` : ''}
    </div>
    ${S.ui.confirm && S.ui.confirm.kind === 'day-del' && S.ui.confirm.id === d.id ? `<div class="confirm"><strong>„${esc(d.name)}“ löschen?</strong><p class="small">Der Tag mit ${d.exercises.length === 1 ? 'einer Übung' : `${d.exercises.length} Übungen`} verschwindet aus dem Plan. Deine bisherigen Trainings bleiben erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="day-del" data-day="${d.id}">Tag löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
  </article>`;
}
function exEditRow(p, d, ex, i, g) {
  return `<li><button class="ed-row" type="button" data-act="ed-ex" data-ex="${ex.id}">
    <span class="ed-no num">${i + 1}</span>
    <span class="ed-main"><strong>${g ? `<span class="ss-badge">${g.tag}</span>` : ''}${esc(ex.name)}</strong><small class="muted">${ex.sets} × ${esc(ex.reps)}${ex.rpe != null ? ' · ' + intensity(ex.rpe, p, modeOf(ex)) : ''}${ex.rest ? ' · Pause ' + fmtTime(ex.rest) : ''}</small></span>
    ${svgI('pen', 15)}</button></li>`;
}
function exEditor(p, d, ex, i, g) {
  const rir = isRir(p), mode = modeOf(ex), useRir = rir && mode === 'kraft', ml = MODES.find((m) => m.id === mode);
  const at = (f) => `data-bind="ex" data-day="${d.id}" data-ex="${ex.id}" data-f="${f}"`;
  return `<li class="ed-open">
    <div class="ed-open-head"><span class="small muted">Übung ${i + 1} von ${d.exercises.length}${g ? ' · Supersatz ' + g.tag : ''}</span><button class="btn sm primary" type="button" data-act="ed-ex" data-ex="${ex.id}">Fertig</button></div>
    <div class="day-fields wide"><label class="field">Übung<input id="en-${ex.id}" autocomplete="off" data-ac="ex" value="${esc(ex.name)}" ${at('name')}></label>
      <label class="field">Erfassung<select id="em-${ex.id}" ${at('mode')}>${MODES.map((m) => `<option value="${m.id}" ${m.id === mode ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label></div>
    <div class="edit-grid">
      <label class="field">Sätze<input id="es-${ex.id}" inputmode="numeric" value="${ex.sets}" ${at('sets')}></label>
      <label class="field">${ml.target}<input id="er-${ex.id}" value="${esc(ex.reps)}" placeholder="${mode === 'zeit' ? '45 s' : mode === 'strecke' ? '1000 m' : '8-10'}" ${at('reps')}></label>
      <label class="field">${useRir ? 'RIR' : 'RPE'}<input id="ep-${ex.id}" inputmode="decimal" value="${fmt(useRir ? 10 - ex.rpe : ex.rpe)}" ${at('rpe')}></label>
      <label class="field">Pause (s)<input id="et-${ex.id}" inputmode="numeric" value="${ex.rest}" ${at('rest')}></label>
    </div>
    <label class="field">Hinweis im Plan<input id="eh-${ex.id}" value="${esc(ex.notes)}" placeholder="optional, z. B. langsam absenken" ${at('notes')}></label>
    ${i < d.exercises.length - 1 ? `<label class="check"><input type="checkbox" id="ess-${ex.id}" ${ex.ss ? 'checked' : ''} ${at('ss')}>Supersatz mit nächster Übung (${esc(d.exercises[i + 1].name)})</label>` : ''}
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
const SOURCE = { example: 'Beispielplan', import: 'Eingefügt', manual: 'Eigener Plan', claude: 'Von Claude', regeln: 'Nach deinen Angaben' };
function viewPlan() {
  const p = curPlan();
  if (!p) return `<section class="hero"><h2>Noch kein Trainingsplan</h2></section>${startChoices()}`;
  const ed = S.ui.edit, c = S.ui.confirm;
  return `${flash()}${planSwitch(true)}
  <section class="plan-head">
    <div class="section-head"><div class="ph-top">${typeTag(p)}<span class="small muted">${SOURCE[p.source] || 'Plan'} · ${p.days.length} Tage</span></div>
      <button class="btn sm ${ed ? 'primary' : ''}" type="button" data-act="edit-toggle">${ed ? 'Fertig' : 'Bearbeiten'}</button></div>
    ${ed ? `<h2>${esc(p.name)}</h2>
            <article class="day ed-day${S.ui.editMeta ? ' open' : ''}"><button class="day-toggle" type="button" aria-expanded="${!!S.ui.editMeta}" data-act="ed-meta"><span><strong>Plan-Einstellungen</strong><small class="muted">Name, Zyklus, Intensität</small></span><span></span>${svgI('chev', 16)}</button>
            ${S.ui.editMeta ? `<div class="edit-ex ed-meta"><div class="row2"><label class="field">Name des Plans<input id="plan-name" value="${esc(p.name)}" data-bind="plan" data-f="name"></label>
            <label class="field">Trainingsart<select id="plan-type" data-bind="plan" data-f="type">${TYPES.map((t) => `<option value="${t.id}" ${t.id === p.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>
            <label class="field">Start von Zyklus 1<input id="plan-start" type="date" value="${dayKey(planStart(p))}" data-bind="plan" data-f="startDate"></label>
            <label class="field">Intensität bei Kraftübungen<select id="plan-scale" data-bind="plan" data-f="scale"><option value="rpe" ${p.scale !== 'rir' ? 'selected' : ''}>RPE (1–10, 10 = Versagen)</option><option value="rir" ${p.scale === 'rir' ? 'selected' : ''}>RIR (Wiederholungen im Tank)</option></select></label>
            ${cycleEdit(p)}
            <label class="check"><input type="checkbox" id="plan-repeat" ${p.repeat ? 'checked' : ''} data-bind="plan" data-f="repeat">Danach automatisch mit Zyklus 2 weitermachen</label></div>` : ''}</article>
            <p class="small muted">Tipp auf einen Tag, um ihn zu bearbeiten.</p>`
      : `<h2>${esc(p.name)}</h2>${cycleBar(p)}
         ${p.summary ? `<p class="small muted">${esc(p.summary)}</p>` : ''}
         ${p.progression || rirRow(p) ? `<details class="plan-more"><summary>Steigerung & Zyklus</summary><div class="stack" style="padding-top:8px">${p.progression ? `<p class="small">${esc(p.progression)}</p>` : ''}${rirRow(p)}</div></details>` : ''}`}
  </section>
  ${planGroups(p).map((g) => `${g.title ? `<p class="week-label">${esc(g.title)}</p>` : ''}${g.days.map((d) => (ed ? planDayEdit(p, d) : planDayCard(p, d))).join('')}`).join('')}
  ${ed ? `<button class="btn" type="button" data-act="day-add">+ Trainingstag</button>
    ${c && c.kind === 'plan-del' ? `<div class="confirm"><strong>„${esc(p.name)}“ löschen?</strong><p class="small">Der Plan wird entfernt. Dein Trainingsverlauf bleibt erhalten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="plan-del-confirm">Plan löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>`
      : '<button class="btn danger" type="button" data-act="plan-del-ask" style="align-self:flex-start">Plan löschen</button>'}`
  : `<p class="small muted">Tipp auf ${svgI('more', 14)} bei einer Übung für Anleitung, Notiz oder Tauschen.</p>`}`;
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
  const f = S.form, g = S.gen, tab = S.ui.tab, t = typeOf(f.type);
  const running = g && g.status === 'running';
  const strength = ['bodybuilding', 'kraft', 'functional'].includes(f.type);
  let status = '';
  if (running) status = `<div class="panel"><div class="gen-status"><span class="spinner"></span><span class="small">Warte auf Claudes Antwort …</span></div><p class="small muted">Folge den beiden Schritten im Fenster. Wenn du es geschlossen hast, starte einfach neu.</p><button class="btn" type="button" data-act="gen-stop" style="justify-self:start">Abbrechen</button></div>`;
  else if (g && g.status === 'error') status = `<div class="panel"><p class="err">${esc(g.error)}</p></div>`;
  else if (g && g.status === 'done') {
    const p = g.result;
    status = `<section class="stack" id="gen-result">
      <div class="panel"><div class="ph-top">${typeTag(p)}<span class="small muted">${p.days.length} Tage · ${p.weeks} Wochen</span></div><h2>${esc(p.name)}</h2>${p.summary ? `<p class="small muted">${esc(p.summary)}</p>` : ''}${p.progression ? `<p class="small"><strong>Steigerung:</strong> ${esc(p.progression)}</p>` : ''}</div>
      ${planGroups(p).map((gr) => `${gr.title ? `<p class="week-label">${esc(gr.title)}</p>` : ''}${gr.days.map((d) => `<article class="day"><div class="day-head"><div><h3>${esc(d.name)}</h3>${d.focus ? `<p class="small muted">${esc(d.focus)}</p>` : ''}</div></div><ul class="ex-list">${d.exercises.map((ex) => exLi(ex, p, d, { raw: true })).join('')}</ul></article>`).join('')}`).join('')}
      ${S.plans.length ? '<p class="small muted">Kommt zu deinen Plänen dazu. Alte Pläne kannst du unter Plan → Bearbeiten löschen.</p>' : ''}
      <button class="btn primary big" type="button" data-act="gen-accept">Plan übernehmen</button>
      ${g.kind === 'rules' ? `<div class="panel tight"><p class="small">${str(f.limits) || str(f.notes) || str(f.event) ? '<strong>Deine Beschwerden und weiteren Angaben sind noch nicht eingerechnet.</strong> Claude kann den Plan daraufhin prüfen und einzelne Übungen tauschen.' : 'Du kannst den Plan zusätzlich von Claude prüfen lassen. Nötig ist das nicht.'}</p>
        <button class="btn" type="button" data-act="gen-run" style="justify-self:start">Von Claude prüfen lassen</button></div>` : ''}
      <div class="btn-row">${g.kind === 'rules' ? '' : `<button class="btn" type="button" data-act="${g.kind === 'import' ? 'import-run' : 'gen-run'}">Noch einmal erstellen</button>`}<button class="btn ghost" type="button" data-act="gen-discard">${g.kind === 'rules' ? 'Angaben ändern' : 'Verwerfen'}</button></div>
    </section>`;
  }
  const typePick = `<fieldset><legend>Trainingsart</legend><div class="type-grid">${TYPES.map((x) => `<button class="chip-card" type="button" aria-pressed="${f.type === x.id}" data-act="set-type" data-val="${x.id}"><span><i class="tdot t-${x.id}"></i>${esc(x.label)}</span><small>${esc(x.hint)}</small></button>`).join('')}</div></fieldset>`;
  const equip = TYPE_EQUIP[f.type] || [];
  const body = tab === 'import'
    ? `<div class="panel">${typePick}
        <label class="field" for="f-import">Füge deinen Plan hier ein. Format egal, Claude liest Tage, Übungen, Sätze, Zeiten und Strecken heraus.</label>
        <textarea class="inp" id="f-import" rows="10" style="min-height:200px;resize:vertical" placeholder="Tag 1 – Push&#10;Bankdrücken 4×6–8&#10;…" data-bind="form" data-f="importText">${esc(f.importText)}</textarea>
        <button class="btn primary big" type="button" data-act="import-run" ${running ? 'disabled' : ''}>Plan einlesen</button>
      </div>`
    : `<div class="panel">${typePick}
        <fieldset><legend>Ziel</legend><div class="goal-grid">${chipGroup('goal', t.goals)}</div></fieldset>
        <fieldset><legend>Hast du schon ${esc(DID_WHAT[f.type])} gemacht?</legend><div class="goal-grid three">${chipGroup('did', DID)}</div></fieldset>
        ${!f.did || f.did === 'regel' ? `<fieldset><legend>Wie lange insgesamt?</legend><div class="goal-grid three">${chipGroup('level', LEVELS)}</div></fieldset>` : ''}
        ${f.did === 'regel' ? `<fieldset><legend>Wann zuletzt regelmäßig?</legend><div class="chips">${chipGroup('pause', PAUSES)}</div></fieldset>
        ${LIFTING.includes(f.type) ? `<fieldset><legend>Wie sicher bist du bei Kniebeuge, Bankdrücken und Rudern?</legend><div class="goal-grid three">${chipGroup('tech', TECHS)}</div></fieldset>` : ''}` : ''}
        ${f.did && levelNote(f) ? `<p class="small muted">${esc(levelNote(f))}</p>` : ''}
        <div class="row2">
          <label class="field">Tage pro Woche<select id="f-days" data-bind="form" data-f="days">${['1', '2', '3', '4', '5', '6'].map((v) => `<option ${f.days === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="field">Minuten pro Einheit<select id="f-minutes" data-bind="form" data-f="minutes">${['20', '30', '45', '60', '75', '90', '120'].map((v) => `<option ${f.minutes === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        ${equip.length ? `<fieldset><legend>Wo trainierst du?</legend><div class="chips">${chipGroup('equipment', EQUIP.filter((e) => equip.includes(e.id)))}</div></fieldset>` : ''}
        ${f.type === 'ausdauer' ? `<fieldset><legend>Sportarten</legend><div class="chips">${chipGroup('sports', SPORTS, true)}</div></fieldset>` : ''}
        ${strength ? `<fieldset><legend>Wochenrhythmus</legend><div class="goal-grid">
          <button class="chip-card" type="button" aria-pressed="${!f.ab}" data-act="set-ab" data-val="0">Jede Woche gleich<small>Feste Trainingstage</small></button>
          <button class="chip-card" type="button" aria-pressed="${!!f.ab}" data-act="set-ab" data-val="1">A/B-Wochen<small>Zwei Varianten im Wechsel</small></button></div></fieldset>
          <fieldset><legend>Schwerpunkte <span class="muted small">(optional)</span></legend><div class="chips">${chipGroup('focus', FOCUS, true)}</div></fieldset>` : ''}
        ${f.type === 'hyrox' || f.type === 'ausdauer' ? `<label class="field"><span>Wettkampf oder Zieltermin (optional)</span><input id="f-event" value="${esc(f.event)}" placeholder="${f.type === 'hyrox' ? 'z. B. Hyrox Hamburg am 14.03., Open-Klasse' : 'z. B. 10-km-Lauf am 12.04.'}" data-bind="form" data-f="event"></label>` : ''}
        <label class="field">Beschwerden oder Einschränkungen<input id="f-limits" value="${esc(f.limits)}" placeholder="z. B. Knie links, kein Überkopfdrücken" data-bind="form" data-f="limits"></label>
        <label class="field">Sonst noch etwas?<textarea id="f-notes" placeholder="z. B. 1,82 m, 84 kg, will Klimmzüge schaffen" data-bind="form" data-f="notes">${esc(f.notes)}</textarea></label>
        <button class="btn primary big" type="button" data-act="gen-rules" ${running ? 'disabled' : ''}>Plan erstellen</button>
        <button class="btn ghost" type="button" data-act="gen-run" ${running ? 'disabled' : ''}>Gleich von Claude anpassen lassen</button>
      </div>`;
  return `${S.plans.length ? '<p class="small muted">Du kannst mehrere Pläne gleichzeitig haben, z. B. einen für Kraft und einen für Hyrox.</p>' : ''}
  <div class="seg" role="group" aria-label="Art"><button type="button" aria-pressed="${tab === 'new'}" data-act="gen-tab" data-tab="new">Neu erstellen</button><button type="button" aria-pressed="${tab === 'import'}" data-act="gen-tab" data-tab="import">Plan einfügen</button></div>
  ${g && g.status === 'done' ? '' : body}
  ${status}
  ${g && g.status === 'done' ? '' : '<p class="small muted center">Ohne Claude: <button class="link" type="button" data-act="manual-plan">leeren Plan anlegen</button> oder <button class="link" type="button" data-act="example-load">Beispielplan laden</button></p>'}`;
}

function viewHistory() {
  if (!S.workouts.length) {
    return `<section class="hero"><h2>Noch keine Einheiten</h2></section>
    <div class="panel empty"><p>Hier erscheinen deine abgeschlossenen Trainings mit allen Sätzen.</p>${S.plans.length ? '<button class="btn primary" type="button" data-act="go" data-to="training">Zum Training</button>' : ''}</div>`;
  }
  const groups = [];
  S.workouts.forEach((w) => { const k = weekStart(w.startedAt); let g = groups.find((x) => x.k === k); if (!g) { g = { k, items: [] }; groups.push(g); } g.items.push(w); });
  const c = S.ui.confirm, multi = S.plans.length > 1;
  return `${flash()}
  ${groups.map((g) => `
    <p class="week-label num">KW ${isoWeek(g.k)} · ${dateShort(g.k)} – ${dateShort(g.k + 6 * DAY)} · ${g.items.length}×</p>
    ${g.items.map((w) => {
      const st = workoutStats(w), open = S.ui.openHist === w.id, p = planById(w.planId), rir = isRir(p);
      return `<article class="hist">
        <button class="hist-head" type="button" aria-expanded="${open}" data-act="hist-toggle" data-id="${w.id}">
          <span class="hist-date">${esc(weekday(w.startedAt))}<small>${dateShort(w.startedAt)}</small></span>
          <span class="hist-name">${p && multi ? `<i class="tdot t-${esc(p.type)}"></i>` : ''}${esc(w.dayName)}</span>
          <span class="hist-meta">${minutesOf(w) ? minutesOf(w) + ' min' : 'Dauer offen'} · ${st.sets} Sätze</span>
        </button>
        ${open && S.ui.hed && S.ui.hed.id === w.id ? `<div class="hist-body">${histEditForm(rir)}</div>` : open ? `<div class="hist-body">
          ${p && multi ? `<p class="small muted">${esc(p.name)}</p>` : ''}
          ${st.sets ? `<p class="small muted num">${minutesOf(w) ? 'Dauer ' + fmtTime(w.duration) : 'Dauer offen'}${st.vol ? ' · Volumen ' + fmt(st.vol, 0) + ' kg' : ''}${st.dist ? ' · ' + fmtDist(st.dist) : ''}</p>` : ''}
          ${w.exercises.map((e) => { const mode = e.mode || 'kraft'; return `<div class="hist-ex"><strong>${esc(e.name)}</strong><span class="hist-sets">${e.sets.map((s) => `${setText(s, mode)}${s.rpe != null ? (rir && mode === 'kraft' ? ' · RIR ' + fmt(10 - s.rpe) : ' @' + fmt(s.rpe)) : ''}`).join('  ·  ')}</span></div>`; }).join('')}
          <div class="btn-row"><button class="btn sm" type="button" data-act="hed-open" data-id="${w.id}">${svgI('pen', 14)} Bearbeiten</button>${w.exercises.length ? `<button class="btn sm" type="button" data-act="feedback-open" data-id="${w.id}">Auswertung</button>` : ''}
          ${c && c.kind === 'hist-del' && c.id === w.id ? '' : `<button class="btn sm danger" type="button" data-act="hist-del-ask" data-id="${w.id}">Löschen</button>`}</div>
          ${c && c.kind === 'hist-del' && c.id === w.id ? `<div class="confirm"><strong>Einheit löschen?</strong><p class="small">Das lässt sich nicht rückgängig machen.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="hist-del-confirm" data-id="${w.id}">Löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>` : ''}
        </div>` : ''}
      </article>`;
    }).join('')}`).join('')}`;
}

/* ---------- gespeichertes Training bearbeiten ---------- */
function draftSet(s, mode, km) {
  const rpe = s.rpe != null ? String(s.rpe) : '';
  if (mode === 'zeit') return { t: s.sec ? (s.sec < 60 ? String(s.sec) : fmtTime(s.sec)) : '', w: s.weight ? fmt(s.weight, 2) : '', rpe };
  if (mode === 'strecke') return { d: s.dist ? (km ? fmt(s.dist / 1000, 3) : String(s.dist)) : '', t: s.sec ? fmtTime(s.sec) : '', rpe };
  return Object.assign({ w: s.weight ? fmt(s.weight, 2) : '', r: s.reps ? String(s.reps) : '', rpe }, s.drop ? { drop: true } : {});
}
function histDraft(w) {
  return { id: w.id, date: dayKey(w.startedAt), newEx: '', exercises: (w.exercises || []).map((e) => {
    const mode = e.mode || 'kraft', target = e.target || { reps: '' }, km = targetKm(target.reps);
    return { id: uid(), name: e.name, mode, target, sets: e.sets.map((s) => draftSet(s, mode, km)) };
  }) };
}
const blankSet = (prev) => ({ w: prev ? prev.w || '' : '', r: '', t: '', d: prev ? prev.d || '' : '', rpe: '' });
function histSave() {
  const h = S.ui.hed, w = h && S.workouts.find((x) => x.id === h.id); if (!w) return true;
  h.error = null;
  h.exercises.forEach((e) => e.sets.forEach((s, i) => {
    const old = w.exercises.find((x) => x.name === e.name), was = old && old.sets[i], now = savedSet(s, e.mode, targetKm(e.target.reps));
    if (h.error || !['w', 'r', 't', 'd'].some((f) => str(s[f])) || (was && ['weight', 'reps', 'sec', 'dist'].every((k) => (was[k] || 0) === (now[k] || 0)))) return; // alte Werte bleiben, wie sie sind
    const bad = setProblem(s, e); if (bad && !bad.soft) h.error = `${str(e.name) || 'Übung'}, Satz ${i + 1}: ${bad.text}`;
  }));
  if (h.error) return false;
  w.exercises = h.exercises.map((e) => ({ name: str(e.name) || 'Übung', mode: e.mode, target: e.target,
    sets: e.sets.filter((s) => ['w', 'r', 't', 'd'].some((f) => str(s[f]))).map((s) => savedSet(s, e.mode, targetKm(e.target.reps))) })).filter((e) => e.sets.length);
  if (/^\d{4}-\d{2}-\d{2}$/.test(h.date) && h.date !== dayKey(w.startedAt)) {
    const o = new Date(w.startedAt), d = keyToDate(h.date); d.setHours(o.getHours(), o.getMinutes(), o.getSeconds());
    const shift = d.getTime() - w.startedAt; w.startedAt += shift; if (w.finishedAt) w.finishedAt += shift; sortWorkouts();
  }
  w.editedAt = Date.now();
  return true;
}
function histEditForm(rir) {
  const h = S.ui.hed;
  return `<div class="hed">
    ${h.error ? `<p class="err" role="alert">${esc(h.error)}</p>` : ''}
    <label class="field">Datum<input type="date" id="hed-date" value="${h.date}" max="${dayKey(Date.now())}" data-bind="hed" data-f="date"></label>
    ${h.exercises.map((e) => {
      const cols = setCols(e), useRir = rir && e.mode === 'kraft';
      return `<div class="hed-ex">
        <div class="hed-top"><label class="field">Übung<input id="hen-${e.id}" value="${esc(e.name)}" autocomplete="off" data-ac="ex" data-bind="hed" data-ex="${e.id}" data-f="name"></label>
          <button class="icon-btn" type="button" aria-label="${esc(e.name)} entfernen" data-act="hed-del-ex" data-ex="${e.id}">${ICON.trash}</button></div>
        <div class="sets">
          <div class="set-row hed-row head"><span>Satz</span><span>${cols[0][1]}</span><span>${cols[1][1]}</span><span>${useRir ? 'RIR' : 'RPE'}</span></div>
          ${e.sets.map((s, i) => `<div class="set-row hed-row"><span class="set-no">${s.drop ? 'D' : i + 1}</span>
            ${cols.map(([f, , aria]) => `<input id="h${f}-${e.id}-${i}" inputmode="decimal" autocomplete="off" aria-label="${aria} Satz ${i + 1}" placeholder="${f === 't' ? 'm:ss' : ''}" value="${esc(s[f] || '')}" data-bind="hed" data-ex="${e.id}" data-i="${i}" data-f="${f}">`).join('')}
            ${rpeSelect(`hp-${e.id}-${i}`, s.rpe, `data-bind="hed" data-ex="${e.id}" data-i="${i}" data-f="rpe"`, useRir)}</div>`).join('')}
        </div>
        <div class="ex-actions"><button class="btn sm" type="button" data-act="hed-add-set" data-ex="${e.id}">+ Satz</button>${e.sets.length > 1 ? `<button class="btn sm" type="button" data-act="hed-del-set" data-ex="${e.id}">− Satz</button>` : ''}</div>
      </div>`;
    }).join('')}
    <div class="add-ex"><input class="inp" id="hed-new" autocomplete="off" data-ac="ex" placeholder="Übung hinzufügen" value="${esc(h.newEx)}" data-bind="hed" data-f="newEx"><button class="btn" type="button" data-act="hed-add-ex">Hinzufügen</button></div>
    <p class="small muted">Leere Sätze fallen beim Speichern weg.</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="hed-save">Speichern</button><button class="btn" type="button" data-act="hed-cancel">Abbrechen</button></div>
  </div>`;
}

/* ---------- workout feedback ---------- */
function analyzeWorkout(w) {
  const earlier = (x) => x.id !== w.id && x.startedAt < w.startedAt;
  const p = planById(w.planId), rir = isRir(p);
  const planDay = p && p.days.find((d) => d.id === w.dayId);
  const isLatest = S.workouts[0] && S.workouts[0].id === w.id;
  const nextPos = nextPosFor(p, w), nextDeload = !w.deload && !!(nextPos && (weekRir(p, nextPos.week, nextPos.cycle) || {}).deload);
  const rows = (w.exercises || []).map((e) => {
    const mode = e.mode || 'kraft', lb = lowerBetter(mode);
    const prev = lastPerformance(e.name, earlier, mode);
    const pm = prev;
    const v = metricOf(e.sets, mode), pv = pm ? metricOf(pm.sets, mode) : 0;
    let best = 0;
    S.workouts.forEach((x) => { if (!earlier(x)) return; (x.exercises || []).forEach((y) => { if (sameKey(y.name) === sameKey(e.name) && (y.mode || 'kraft') === mode) { const m = metricOf(y.sets, mode); if (m > 0) best = best === 0 ? m : lb ? Math.min(best, m) : Math.max(best, m); } }); });
    let status = 'new';
    if (pm) {
      if (v === 0 || pv === 0) { const r = e.sets.reduce((a, s) => a + (s.reps || 0), 0), pr = pm.sets.reduce((a, s) => a + (s.reps || 0), 0); status = r > pr ? 'up' : r < pr ? 'down' : 'same'; }
      else if (lb) status = v < pv * 0.99 ? 'up' : v > pv * 1.02 ? 'down' : 'same';
      else status = v > pv * 1.005 ? 'up' : v < pv * 0.97 ? 'down' : 'same';
    }
    // Diese Woche war mehr im Tank geplant (z. B. Start eines Zyklus): weniger ist dann kein Rückschritt, solange die geschätzte Kraft stimmt
    const goal = e.target && e.target.rpe, was = pm && pm.target && pm.target.rpe;
    if (status === 'down' && mode === 'kraft' && goal != null && was != null && goal < was) {
      const kraft = (x) => effortOf(x, 0), now = kraft({ sets: e.sets, target: e.target }), old = kraft(pm);
      if (now.w && old.w ? now.e1 >= old.e1 * 0.95 : now.can >= old.can - 2) status = 'plan';
    }
    const zr = mode === 'zeit' && parseRangeSec(e.target && e.target.reps);
    if (status === 'down' && zr && v >= zr.hi) status = 'same'; // Zeitziel erreicht, länger ist nicht nötig
    if (w.deload) status = 'deload'; // leichter ist hier gewollt, also kein Vergleich
    const pr = !w.deload && v > 0 && best > 0 && (lb ? v < best * 0.995 : v > best + 0.05);
    const range = mode === 'kraft' ? parseRange(e.target && e.target.reps) : null;
    const planned = e.target && e.target.sets ? e.target.sets : e.sets.length;
    const below = range && !w.deload ? e.sets.filter((s) => !s.drop && s.reps < range.lo).length : 0;
    const rpes = e.sets.map((s) => s.rpe).filter((r) => r != null);
    const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
    const tr = e.target && e.target.rpe != null ? e.target.rpe : null;
    let effort = null;
    if (avgRpe != null && tr != null && !w.deload) { const dd = avgRpe - tr; effort = dd >= 1 ? 'hard' : dd <= -1.5 ? 'easy' : 'ok'; }
    const pex = planDay && planDay.exercises.find((x) => sameKey(x.name) === sameKey(e.name));
    const next = isLatest && pex ? suggestion(Object.assign({}, pex, { rpe: targetRpe(pex, p, nextPos) }), p, nextPos) : null;
    return { name: e.name, mode, sets: e.sets, prev, v, status, pr, planned, below, avgRpe, tr, effort, next, range };
  });
  const prevSame = S.workouts.find((x) => earlier(x) && x.dayId && x.dayId === w.dayId && !x.deload && (x.exercises || []).length);
  const vol = workoutStats(w).vol, pvol = prevSame ? workoutStats(prevSame).vol : 0;
  const ups = rows.filter((r) => r.status === 'up').length, downs = rows.filter((r) => r.status === 'down').length, light = rows.filter((r) => r.status === 'plan').length;
  const prs = rows.filter((r) => r.pr).length, compared = rows.filter((r) => r.status !== 'new').length;
  let headline;
  if (w.deload) headline = 'Deload-Training erledigt. Nach dieser Woche trainierst du wieder normal.';
  else if (!compared) headline = 'Einheit gespeichert. Ab dem nächsten Mal siehst du hier den Vergleich.';
  else if (prs) headline = prs === 1 ? 'Stark: ein neuer Bestwert!' : `Stark: ${prs} neue Bestwerte!`;
  else if (ups >= Math.ceil(compared / 2)) headline = `Gute Einheit: bei ${ups} von ${compared} Übungen besser.`;
  else if (light >= 2 && light >= downs) headline = 'Genau nach Plan: Diese Woche ist absichtlich etwas leichter.';
  else if (downs >= 2 && downs > ups) headline = 'Heute lief es zäher. Achte auf Schlaf, Essen und genug Pause.';
  else headline = 'Solide Einheit: Leistung gehalten.';
  const tips = [];
  const lab = (r, mode) => (rir && mode === 'kraft' ? `RIR ${fmt(10 - r)}` : `RPE ${fmt(r)}`);
  rows.forEach((r) => {
    if (r.effort === 'easy') tips.push(`${r.name}: Es war leichter als geplant (${lab(r.avgRpe, r.mode)} statt ${lab(r.tr, r.mode)}). ${nextDeload ? 'Nach dem Deload' : 'Nächstes Mal'} ${r.mode !== 'kraft' ? 'ruhig zügiger' : r.next && !(r.next.weight > r.next.prev) ? 'ruhig mehr Wiederholungen' : 'ruhig schwerer'}.`);
    if (r.effort === 'hard') tips.push(`${r.name}: Du warst näher am Limit als geplant (${lab(r.avgRpe, r.mode)} statt ${lab(r.tr, r.mode)}). ${r.mode === 'kraft' ? 'Gewicht halten und sauber bleiben.' : 'Tempo halten, nicht steigern.'}`);
    if (r.below) tips.push(`${r.name}: ${r.below} ${r.below === 1 ? 'Satz lag' : 'Sätze lagen'} unter ${r.range.lo} Wiederholungen.${!r.next || (r.next.weight && r.next.weight < r.next.prev) ? ' Gewicht etwas reduzieren.' : ''}`);
    if (r.sets.length < r.planned) tips.push(`${r.name}: ${r.sets.length} von ${r.planned} Sätzen gemacht.`);
  });
  if (!rows.some((r) => r.avgRpe != null) && rows.length && !w.deload) tips.push(`Trag pro Satz ${rir ? 'die Wiederholungen im Tank (RIR) bzw. die RPE' : 'die Intensität (RPE)'} ein, dann werden Auswertung und Vorschläge genauer.`);
  return { rows, vol, pvol, headline, tips, p, nextDeload, light };
}
const TREND = { up: ['up', '↑ Besser'], same: ['same', '= Gehalten'], down: ['down', '↓ Schwächer'], plan: ['same', 'Geplant leichter'], new: ['new', 'Neu'], deload: ['same', 'Deload'] };
const metricText = (r) => !r.v ? '' : r.mode === 'strecke' ? `Ø ${fmtPace(r.v)}` : r.mode === 'zeit' ? '' : Math.min(...r.sets.map((s) => s.reps || 99)) <= 12 ? `≈ ${fmt(r.v)} kg 1RM` : '';
function viewFeedback() {
  const w = S.workouts.find((x) => x.id === S.ui.feedbackId);
  if (!w) { S.view = 'verlauf'; return viewHistory(); }
  const A = analyzeWorkout(w), st = workoutStats(w);
  const dv = A.pvol ? Math.round(((A.vol - A.pvol) / A.pvol) * 100) : null;
  const cw = S.ui.coach && S.ui.coach.id === w.id ? S.ui.coach : null;
  const endurance = A.p && ['hyrox', 'ausdauer'].includes(A.p.type);
  const third = st.vol && !(endurance && st.dist) ? `<div class="tile"><b>${st.vol >= 10000 ? fmt(st.vol / 1000, 1) + ' t' : fmt(st.vol, 0)}</b><span>Volumen${st.vol >= 10000 ? '' : ' (kg)'}</span>${w.deload ? '<span class="muted" style="display:block">Deload: weniger ist gewollt</span>' : dv != null ? `<span class="${dv >= 0 ? 'pos' : A.light ? 'muted' : 'neg'}" style="display:block">${dv > 0 ? '+' : ''}${dv} % zu letztem Mal</span>` : ''}</div>`
    : `<div class="tile"><b>${st.dist ? fmt(st.dist / 1000, 1) : fmt(st.sec / 60, 0)}</b><span>${st.dist ? 'Kilometer' : 'Minuten aktiv'}</span></div>`;
  return `${flash()}
  <section class="hero"><p class="eyebrow">${esc(w.dayName)} · ${esc(weekday(w.startedAt))}, ${dateShort(w.startedAt)}</p><h2>${esc(A.headline)}</h2></section>
  <div class="tiles">
    <div class="tile"><b>${minutesOf(w) || '–'}</b><span>Minuten</span></div>
    <div class="tile"><b>${st.sets}</b><span>Sätze</span></div>
    ${third}
  </div>
  <section class="stack">
    ${A.rows.map((r) => `
    <article class="fb-ex">
      <div class="fb-head"><h3>${esc(r.name)}</h3><span class="trend ${TREND[r.status][0]}">${TREND[r.status][1]}</span>${r.pr ? '<span class="trend pr">Bestwert</span>' : ''}</div>
      <p class="small num"><strong>Heute:</strong> ${esc(setsText(r.sets, r.mode))}${!w.deload && metricText(r) ? ` <span class="muted">(${esc(metricText(r))})</span>` : ''}</p>
      ${r.prev ? `<p class="small muted num">${w.deload ? 'Vor dem Deload' : 'Letztes Mal'} (${dateShort(r.prev.date)}): ${esc(setsText(r.prev.sets, r.prev.mode))}</p>` : ''}
      ${r.next && sugText(r.next, r.mode) ? `<p class="fb-next num"><strong>${w.deload ? 'Nach dem Deload' : A.nextDeload ? 'Nächstes Mal (Deload)' : 'Nächstes Mal'}: ${esc(sugText(r.next, r.mode))}</strong>${r.next.reason ? `<span>${esc(r.next.reason)}</span>` : ''}</p>` : ''}
    </article>`).join('')}
  </section>
  ${A.tips.length ? `<section class="panel"><h3>Hinweise</h3><ul class="fb-tips">${A.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  <section class="panel">
    <h3>Feedback von Claude</h3>
    ${w.coach ? `<p>${esc(w.coach.summary)}</p>${w.coach.tips && w.coach.tips.length ? `<ul class="fb-tips">${w.coach.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`
      : '<p class="small muted">Claude schaut sich die Einheit im Vergleich zum Plan und zum letzten Mal an und gibt dir konkrete Tipps.</p>'}
    ${cw && cw.error ? `<p class="err">${esc(cw.error)}</p>` : ''}
    <button class="btn ${w.coach ? '' : 'primary'}" type="button" data-act="coach-run" data-id="${w.id}" style="justify-self:start" ${cw && cw.running ? 'disabled' : ''}>${cw && cw.running ? 'Warte auf Claude …' : w.coach ? 'Neues Feedback holen' : 'Feedback von Claude holen'}</button>
  </section>
  <div class="btn-row"><button class="btn primary" type="button" data-act="go" data-to="start">Fertig</button><button class="btn" type="button" data-act="go" data-to="fortschritt">Fortschritt ansehen</button></div>`;
}
async function runCoach(id) {
  const w = S.workouts.find((x) => x.id === id); if (!w) return;
  const A = analyzeWorkout(w), p = A.p, rir = isRir(p);
  const r = p ? weekRir(p, w.week, w.cycle || 1) : null, ph = p ? phaseOf(p, w.week, w.cycle || 1) : null;
  const lab = (v, mode) => (rir && mode === 'kraft' ? 'RIR ' + fmt(10 - v) : 'RPE ' + fmt(v));
  const tgt = (name) => { const e = w.exercises.find((x) => x.name === name); return e && e.target ? e.target.reps : '?'; };
  const lines = A.rows.map((row) => `- ${row.name} (Ziel ${row.planned} × ${tgt(row.name)}${row.tr != null ? ', ' + lab(row.tr, row.mode) : ''}): heute ${setsText(row.sets, row.mode)}${row.avgRpe != null ? ' (Ø ' + lab(row.avgRpe, row.mode) + ')' : ''}; letztes Mal ${row.prev ? setsText(row.prev.sets, row.prev.mode) : 'keine Daten'}`);
  const prompt = [
    `Du bist mein Coach (${p ? typeOf(p.type).label : 'Training'}). Gib mir ein kurzes, ehrliches Feedback zu meiner heutigen Einheit. Ich bin ${labelOf(LEVELS, (S.profile && S.profile.level) || 'leicht')}.`,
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
function lineChart(pts, fy, label) {
  fy = fy || ((v) => fmt(v, 0));
  const W = 380, H = 190, pl = 44, pr = 58, pt = 14, pb = 26;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(y1 - y0, 5);
  y0 = Math.max(0, Math.floor((y0 - span * 0.2) / 5) * 5); y1 = Math.ceil((y1 + span * 0.2) / 5) * 5;
  if (y1 === y0) y1 = y0 + 5;
  const sx = (x) => pl + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W - pl - pr);
  const sy = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const ticks = [0, 1, 2, 3, 4].map((i) => y0 + ((y1 - y0) * i) / 4);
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
    return `${flash()}<section class="hero"><h2>Noch keine Daten</h2></section>
    <div class="panel empty"><p>Nach deinem ersten Training siehst du hier Umfang pro Woche, deine Serie und wie sich jede Übung entwickelt.</p></div>
    <section class="panel links">${rowLink('body', 'Körper', 'Gewicht, Umfänge', 'koerper')}</section>`;
  }
  const now = weekStart(Date.now());
  const weeks = Array.from({ length: 8 }, (_, i) => ({ k: now - (7 - i) * 7 * DAY, v: 0, d: 0, n: 0 }));
  S.workouts.forEach((w) => { const wk = weeks.find((x) => x.k === weekStart(w.startedAt)); if (wk) { const st = workoutStats(w); wk.v += st.vol; wk.d += st.dist; wk.n++; } });
  const weekSet = new Set(S.workouts.map((w) => weekStart(w.startedAt)));
  let streak = 0, k = weekSet.has(now) ? now : now - 7 * DAY;
  while (weekSet.has(k)) { streak++; k -= 7 * DAY; }
  const tired = fatigueNow().f, nt = MUSCLES.filter((m) => fatigueState(tired[m.id] || 0) === 'tired').length, last = S.workouts[0];
  const anyVol = weeks.some((w) => w.v), anyDist = weeks.some((w) => w.d);
  return `${flash()}
  <div class="tiles">
    <div class="tile"><b>${weeks[7].n}</b><span>Einheiten diese Woche</span></div>
    <div class="tile"><b>${streak}</b><span>${streak === 1 ? 'Woche' : 'Wochen'} in Folge</span></div>
    <div class="tile"><b>${S.workouts.length}</b><span>Einheiten gesamt</span></div>
  </div>
  ${anyVol ? `<section class="panel"><div class="section-head"><h3>Volumen pro Woche</h3><span class="small muted">kg × Wdh.</span></div>${barChart(weeks.map((w, i) => ({ v: w.v, label: 'KW ' + isoWeek(w.k), cls: i === 7 ? 'now' : '' })), (v) => (v >= 1000 ? fmt(v / 1000) + ' t' : fmt(v, 0)), 'Trainingsvolumen pro Woche')}</section>` : ''}
  ${anyDist ? `<section class="panel"><div class="section-head"><h3>Strecke pro Woche</h3><span class="small muted">km</span></div>${barChart(weeks.map((w, i) => ({ v: w.d / 1000, label: 'KW ' + isoWeek(w.k), cls: i === 7 ? 'now' : '' })), (v) => fmt(v, 1), 'Strecke pro Woche')}</section>` : ''}
  ${bodyCard()}
  <section class="panel links">
    ${rowLink('cal', 'Verlauf', `zuletzt ${weekday(last.startedAt)} ${dateShort(last.startedAt)}`, 'verlauf')}
    ${rowLink('trend', 'Entwicklung pro Übung', '', 'uebung')}
    ${rowLink('bars', 'Sätze pro Muskel', 'diese Woche', 'muskeln')}
    ${rowLink('pulse', 'Erholung', nt ? `${nt} ${nt === 1 ? 'Muskel' : 'Muskeln'} müde` : 'alles bereit', 'erholung')}
    ${bodyLatest('weight') ? '' : rowLink('body', 'Körper', 'Gewicht, Umfänge', 'koerper')}
  </section>`;
}
function viewExercise() {
  const byEx = new Map();
  [...S.workouts].reverse().forEach((w) => (w.exercises || []).forEach((e) => {
    const mode = e.mode || 'kraft', key = e.name + '|' + mode;
    if (!byEx.has(key)) byEx.set(key, { name: e.name, mode, pts: [] });
    byEx.get(key).pts.push({ x: w.startedAt, y: Math.round(metricOf(e.sets, mode) * 10) / 10, sets: e.sets, deload: !!w.deload });
  }));
  const list = [...byEx.values()].filter((x) => x.pts.some((p) => p.y > 0)).sort((a, b) => b.pts.length - a.pts.length || a.name.localeCompare(b.name, 'de'));
  const keys = list.map((x) => x.name + '|' + x.mode);
  if (!S.ui.progEx || !keys.includes(S.ui.progEx)) S.ui.progEx = keys[0] || null;
  const cur = S.ui.progEx ? byEx.get(S.ui.progEx) : null;
  const allPts = cur ? cur.pts.filter((p) => p.y > 0) : [], pts = allPts.filter((p) => !p.deload); // Deload ist bewusst leichter und gehört nicht in die Kurve
  const lb = cur && lowerBetter(cur.mode);
  const fy = !cur ? null : cur.mode === 'strecke' ? (v) => fmtTime(v) : cur.mode === 'zeit' ? (v) => fmtDur(v) : (v) => fmt(v, 0) + ' kg';
  const bestP = pts.reduce((b, p) => (!b || (lb ? p.y < b.y : p.y > b.y) ? p : b), null);
  return `<section class="panel">
    <div class="section-head"><h3>${cur ? esc(cur.name) : 'Entwicklung pro Übung'}</h3><span class="small muted">${!cur ? '' : cur.mode === 'strecke' ? 'Pace pro km, niedriger ist besser' : cur.mode === 'zeit' ? 'längster Satz' : 'geschätztes 1RM'}</span></div>
    ${list.length ? `<label class="field">Übung<select id="prog-ex" data-bind="prog">${list.map((x) => { const key = x.name + '|' + x.mode; return `<option value="${esc(key)}" ${key === S.ui.progEx ? 'selected' : ''}>${esc(x.name)}</option>`; }).join('')}</select></label>
      ${pts.length >= 2 ? lineChart(pts, fy, 'Verlauf ' + cur.name) : '<p class="small muted">Ab zwei Einheiten mit dieser Übung siehst du hier eine Kurve.</p>'}
      ${bestP ? `<p class="small muted num">Bestwert ${esc(fy(bestP.y))} am ${dateShort(bestP.x)}</p>` : ''}
      ${allPts.length > pts.length ? '<p class="small muted">Deload-Einheiten zählen nicht in die Kurve.</p>' : ''}
      <ul class="pr-list">${allPts.slice(-6).reverse().map((p) => `<li><span>${esc(weekday(p.x))}, ${dateShort(p.x)}</span><span>${esc(setsText(p.sets.slice(0, 3), cur.mode))}</span><span class="muted">${p.deload ? 'Deload' : esc(fy(p.y))}</span></li>`).join('')}</ul>`
      : '<p class="small muted">Trag Werte ein, damit hier deine Entwicklung erscheint.</p>'}
  </section>`;
}
