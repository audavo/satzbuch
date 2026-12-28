/* Satzbuch Prüfung: Alles, was von außen in die App kommt (Backup-Datei, Konto, Speicher, zweites Fenster), läuft hier durch, bevor es benutzt wird.
   Echte Daten bleiben Zeichen für Zeichen gleich. Angefasst wird nur, was nicht zur App passt: Text, wo eine Zahl hingehört, kaputte Listen und Zeichen in Kennungen,
   mit denen sich Befehle einschmuggeln ließen. Freie Texte wie Namen und Notizen bleiben immer, wie sie sind. Die macht erst esc() bei der Anzeige sicher.
   Zweite Sicherung: Die Regel im Kopf von index.html (Content-Security-Policy) führt fremde Befehle gar nicht erst aus. */
'use strict';

const isRow = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/* Liste von Einträgen: Was keiner ist, fällt weg */
const rowsOf = (l) => (!Array.isArray(l) ? [] : l.every(isRow) ? l : l.filter(isRow));
const HTML_SIGNS = /[<>"'`\\\u0000-\u001f]/g; // ein „&“ allein kann nichts anrichten und kommt in echten Namen vor
const safeWord = (v) => (typeof v === 'string' ? v.replace(HTML_SIGNS, '') : typeof v === 'object' ? '' : v);
/* Kennungen und feste Wörter. Dieselbe Kennung wird überall gleich berichtigt, Verweise stimmen also weiter */
const fixWord = (o, keys) => keys.forEach((k) => { if (o[k] != null) o[k] = safeWord(o[k]); });
const fixNum = (o, keys) => keys.forEach((k) => { const v = o[k]; if (v == null || typeof v === 'number') return; const n = typeof v === 'string' && v.trim() ? Number(v) : NaN; o[k] = isFinite(n) ? n : null; });
const fixText = (o, keys) => keys.forEach((k) => { const v = o[k]; if (v != null && typeof v !== 'string') o[k] = typeof v === 'number' ? String(v) : ''; });
/* Namen sind immer Text, zur Not ein leerer */
const needText = (o, k) => { if (typeof o[k] !== 'string') o[k] = typeof o[k] === 'number' ? String(o[k]) : ''; };
/* Tage im Format 2027-05-01 */
const fixDay = (o, k) => { if (o[k] != null && !(typeof o[k] === 'string' && /^(\d{4}-\d\d-\d\d)?$/.test(o[k]))) o[k] = ''; };
/* Liste aus Wörtern oder Zahlen */
const fixList = (o, k) => { if (o[k] == null) return; o[k] = Array.isArray(o[k]) ? o[k].map((v) => (v == null ? v : safeWord(v))) : []; };
/* Liste aus freien Texten */
const fixLines = (o, k) => { if (o[k] != null) o[k] = Array.isArray(o[k]) ? o[k].filter((v) => typeof v === 'string') : []; };
/* Unterpunkt, der ein Eintrag sein muss, sonst fällt er weg. Zurück kommt er selbst oder ein leerer, damit man gleich weiterprüfen kann */
const fixRow = (o, k) => { if (o[k] == null) return {}; if (!isRow(o[k])) { delete o[k]; return {}; } return o[k]; };
/* Verzeichnis mit eigenen Schlüsseln: ok(Schlüssel, Eintrag) sagt, ob ein Eintrag bleibt */
function fixMap(o, ok) {
  if (!isRow(o)) return {};
  Object.keys(o).forEach((k) => {
    const s = safeWord(k), x = o[k];
    if (['__proto__', 'constructor', 'prototype'].includes(k) || !ok(s, x)) { delete o[k]; return; }
    if (s !== k) { delete o[k]; o[s] = x; }
  });
  return o;
}

const SET_NUMS = ['weight', 'reps', 'rpe', 'sec', 'dist'], SET_TEXTS = ['w', 'r', 't', 'd', 'rpe'], NUT_NUMS = ['kcal', 'protein', 'carbs', 'sugar', 'fat', 'fiber', 'salt'];
const BODY_NUMS = ['weight', 'waist', 'shoulders', 'chest', 'hips', 'glutes', 'armL', 'armR', 'legL', 'legR', 'neck'];
function cleanPlan(p) {
  fixWord(p, ['id', 'gapAck', 'type', 'source', 'scale', 'goal', 'place']); needText(p, 'name'); fixText(p, ['summary', 'progression']); fixDay(p, 'eventAt');
  fixNum(p, ['createdAt', 'startDate', 'weeks', 'calm', 'flat', 'off', 'gapAt', 'cycAck', 'dl', 'few']); fixList(p, 'rir'); fixList(p, 'gear');
  if (p.cycles != null) p.cycles = rowsOf(p.cycles).filter((c) => { fixNum(c, ['from']); fixList(c, 'rir'); return c.rir && c.rir.length; });
  const skip = fixRow(p, 'skip'); [skip].concat(skip.also == null ? [] : (skip.also = rowsOf(skip.also))).forEach((s) => { fixWord(s, ['dayId']); fixNum(s, ['at']); });
  fixNum(fixRow(p, 'easy'), ['at', 'until']);
  p.days = rowsOf(p.days);
  p.days.forEach((d) => {
    fixWord(d, ['id', 'week']); needText(d, 'name'); fixText(d, ['focus']); d.exercises = rowsOf(d.exercises);
    d.exercises.forEach((e) => { fixWord(e, ['id', 'mode']); needText(e, 'name'); fixText(e, ['reps', 'notes']); fixNum(e, ['sets', 'rpe', 'rest', 'kg']); });
  });
}
/* live = laufendes Training: Dort stehen in den Sätzen noch die Texte aus den Feldern */
function cleanWorkout(w, live) {
  fixNum(w, ['startedAt', 'finishedAt', 'duration', 'cycle', 'editedAt', 'lastAt', 'away']); if (!(w.startedAt > 0)) return false;
  fixWord(w, ['id', 'planId', 'dayId', 'week', 'scale']); fixText(w, ['dayName', 'planName', 'note']); fixList(w, 'tired');
  const coach = fixRow(w, 'coach'); fixText(coach, ['summary']); fixLines(coach, 'tips');
  if (w.out != null) w.out = (Array.isArray(w.out) ? w.out : []).filter((x) => Array.isArray(x) && typeof x[0] === 'string' && (x[1] == null || typeof x[1] === 'number'));
  const rest = fixRow(w, 'rest'); fixNum(rest, ['end', 'total']); fixText(rest, ['label']);
  w.exercises = rowsOf(w.exercises);
  w.exercises.forEach((e) => {
    fixWord(e, ['id', 'planExId', 'mode']); needText(e, 'name'); fixText(e, ['notes']); fixNum(e, ['aim', 'kg']);
    if (!isRow(e.target)) e.target = {}; fixNum(e.target, ['sets', 'rpe', 'rest']); fixText(e.target, ['reps', 'label']);
    const rec = fixRow(e, 'rec'); fixNum(rec, ['w', 'r', 'd', 's', 'n']); if (rec.l != null) rec.l = (Array.isArray(rec.l) ? rec.l : []).filter((x) => Array.isArray(x) && x.every((n) => typeof n === 'number'));
    e.sets = rowsOf(e.sets); e.sets.forEach((s) => (live ? fixText : fixNum)(s, live ? SET_TEXTS : SET_NUMS));
    if (live) cleanSug(fixRow(e, 'sug'));
  });
  return true;
}
function cleanSug(s) { fixNum(s, ['weight', 'reps', 'sec', 'dist', 'n']); fixText(s, ['reason', 'lastText']); if (s.sets != null) { s.sets = rowsOf(s.sets); s.sets.forEach((x) => fixNum(x, ['w', 'r'])); } }
function cleanEntry(e) { fixWord(e, ['id', 'foodId', 'meal', 'source', 'unit', 'plan']); needText(e, 'name'); fixText(e, ['brand']); fixNum(e, NUT_NUMS.concat('amount', 'ts')); }
function cleanFood(f) {
  fixWord(f, ['id', 'ean', 'source', 'unit']); needText(f, 'name'); fixText(f, ['brand', 'quantity']); fixNum(f, ['portion', 'lastAmount', 'usedAt', 'uses', 'n']);
  if (!isRow(f.per100)) f.per100 = {}; fixNum(f.per100, NUT_NUMS);
  if (f.portions != null) f.portions = (Array.isArray(f.portions) ? f.portions : []).filter((x) => Array.isArray(x) && typeof x[0] === 'string' && x[1] > 0 && typeof x[1] === 'number');
  if (f.parts != null) { f.parts = rowsOf(f.parts); f.parts.forEach(cleanEntry); }
  const o = fixRow(f, 'orig'); if (f.orig) cleanFood(o);
}
/* Essensplan: hier nur Form und Zeichen. Ob es die Gerichte und Zutaten gibt, prüft auspacken() in essensplan.js */
function cleanMeals(m) {
  if (!isRow(m)) return null; fixNum(m, ['v', 'off', 'start']); if (m.off) return { off: m.off }; const a = m.ask; if (!isRow(a)) return null;
  fixWord(a, ['stil', 'mahl', 'mittag']); ['kein', 'allergie', 'unv', 'nicht', 'lieb'].forEach((k) => { a[k] = a[k] || []; fixList(a, k); a[k] = a[k].filter((x) => typeof x === 'string'); });
  a.nie = rowsOf(a.nie).filter((x) => { fixWord(x, ['r']); return typeof x.t === 'string'; }); fixNum(a, ['zeit', 'pers']); if (!(a.pers >= 1 && a.pers <= 6)) a.pers = 1; a.pulver = a.pulver === true;
  if (m.week != null && !isRow(m.week)) m.week = null; fixDay(m, 'from'); fixList(m, 'goal'); m.got = fixMap(m.got, (_, x) => typeof x === 'number'); return m;
}
/* Alle Daten auf einmal, so wie dataPayload() sie liefert. Ändert den übergebenen Stand direkt und gibt ihn zurück, null = das sind keine Daten */
function cleanData(d) {
  if (!isRow(d)) return null;
  if (d.plans != null) d.plans = rowsOf(d.plans); (d.plans || rowsOf([d.plan])).forEach(cleanPlan);
  fixWord(d, ['sel']);
  if (d.workouts != null) d.workouts = rowsOf(d.workouts).filter((w) => cleanWorkout(w));
  if (d.active != null && !(isRow(d.active) && cleanWorkout(d.active, true))) d.active = null;
  if (d.profile != null) { if (!isRow(d.profile)) d.profile = null; else { ['focus', 'sports', 'gear', 'care'].forEach((k) => fixList(d.profile, k)); fixText(d.profile, ['limits', 'notes', 'event']); fixDay(d.profile, 'eventAt'); } }
  if (d.body != null) d.body = rowsOf(d.body).filter((e) => { fixNum(e, BODY_NUMS.concat('at')); fixWord(e, ['id']); fixText(e, ['note']); return e.at > 0; });
  if (d.me != null) { if (!isRow(d.me)) d.me = {}; fixText(d.me, ['name', 'wish']); fixNum(d.me, ['age', 'ageAt', 'height', 'lowAt']); }
  ['exinfo', 'exnotes', 'exset'].forEach((k) => { if (d[k] != null) d[k] = fixMap(d[k], (_, x) => x != null); });
  Object.entries(d.exinfo || {}).forEach(([k, x]) => { if (!isRow(x)) { delete d.exinfo[k]; return; } fixText(x, ['name', 'muscles', 'setup', 'breathing']); ['steps', 'cues', 'mistakes'].forEach((l) => fixLines(x, l)); });
  Object.values(d.exset || {}).forEach((x) => { if (!isRow(x)) return; fixNum(x, ['step']); if (x.weights != null) x.weights = (Array.isArray(x.weights) ? x.weights : []).filter((v) => typeof v === 'number'); fixWord(x, ['g']); });
  if (d.meals != null) d.meals = cleanMeals(d.meals);
  const nut = fixRow(d, 'nut');
  if (nut.days != null) nut.days = fixMap(nut.days, (k, x) => /^\d{4}-\d\d-\d\d$/.test(k) && isRow(x));
  Object.values(nut.days || {}).forEach((x) => { fixWord(x, ['date']); fixNum(x, ['water']); x.entries = rowsOf(x.entries); x.entries.forEach(cleanEntry); });
  if (nut.foods != null) nut.foods = fixMap(nut.foods, (_, x) => isRow(x));
  Object.values(nut.foods || {}).forEach(cleanFood);
  const g = fixRow(nut, 'goals'), G = ['kcal', 'protein', 'carbs', 'fat', 'water']; fixNum(g, G.concat('at')); fixNum(fixRow(g, 'body'), ['weight', 'height', 'age']);
  if (g.was != null) { g.was = rowsOf(g.was); g.was.forEach((x) => { fixNum(x, G); fixWord(x, ['until', 'target']); }); }
  return d;
}
