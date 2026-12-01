/* Feste Plan-Vorgaben. Aus den Angaben (Trainingsart, Ziel, Erfahrung, Tage, Minuten, Equipment, Schwerpunkte)
   entsteht immer dasselbe Gerüst: Aufteilung, Länge, Übungszahl, Sätze, Wiederholungen und Übungen aus dem Katalog.
   Claude prüft den Entwurf nur noch und passt ihn bei Beschwerden oder besonderen Wünschen an. */

const EQ_ALLOW = {
  gym: ['gym', 'lh', 'kh', 'kg', 'frei'],
  'gym-hyrox': ['gym', 'lh', 'kh', 'kg', 'frei', 'hyrox'],
  'home-rack': ['lh', 'kh', 'kg', 'frei'],
  'home-db': ['kh', 'kg', 'frei'],
  bodyweight: ['kg', 'frei']
};
// Welches Equipment zuerst gewählt wird: Anfänger geführt, Fortgeschrittene frei.
const EQ_PREF = {
  anfaenger: ['gym', 'kh', 'kg', 'lh', 'frei', 'hyrox'],
  leicht: ['kh', 'gym', 'lh', 'kg', 'frei', 'hyrox'],
  fortgeschritten: ['lh', 'kh', 'gym', 'kg', 'frei', 'hyrox'],
  kraft: ['lh', 'kh', 'gym', 'kg', 'frei', 'hyrox']
};
const MAIN_LIFTS = ['Kniebeuge', 'Bankdrücken (Langhantel)', 'Kreuzheben (Langhantel)', 'Trap-Bar-Kreuzheben', 'Military Press (Langhantel)'];
// Gibt es für eine Muskelgruppe mit dem Equipment keine Übung, wird diese Gruppe genommen.
const SLOT_FALLBACK = { lat: ['rudern'], hintere: ['rudern'], seitheben: ['schulter'], strecker: ['beine'], beuger: ['hinge'], po: ['hinge'], adduktoren: ['po'], trizeps: ['brust'], bizeps: ['rudern'], skierg: ['cardio', 'rudern'], cardio: ['laufen'], sledpull: ['rudern'], sledpush: ['beine'], carry: ['core'], wallballs: ['beine'], lunges: ['beine'] };
// Gruppen, die standardmäßig als Isolationsübung gefüllt werden.
const ISO_DEFAULT = ['seitheben', 'hintere', 'bizeps', 'trizeps', 'strecker', 'beuger', 'waden', 'adduktoren'];
// Strecke, wenn eine Übung nach Strecke erfasst wird, die Vorlage aber Wiederholungen vorsieht.
const DIST_DEFAULT = { carry: '40 m', lunges: '20 m', sledpush: '25 m', sledpull: '25 m', burpee: '20 m', laufen: '500 m', cardio: '500 m', skierg: '500 m', wallballs: '20 m' };
const FOCUS_GROUPS = { 'Brust': ['brust'], 'Rücken': ['rudern', 'lat'], 'Schultern': ['seitheben', 'schulter'], 'Arme': ['bizeps', 'trizeps'], 'Bauch & Core': ['core'], 'Beine': ['beine', 'strecker', 'beuger'], 'Po': ['po', 'hinge'], 'Haltung': ['hintere', 'rudern'] };
const COUNT_BY_MIN = { 20: 3, 30: 4, 45: 5, 60: 6, 75: 7, 90: 8, 120: 8 };

/* ---------- Tagesvorlagen (Krafttraining) ---------- */
const DAY_T = {
  gkA: ['Ganzkörper', ['beine', 'brust', 'rudern', 'hinge', 'seitheben', 'trizeps', 'bizeps', 'core']],
  gkB: ['Ganzkörper', ['hinge', 'schulter', 'lat', 'beine', 'brust:iso', 'hintere', 'core', 'waden']],
  gkC: ['Ganzkörper', ['beine', 'rudern', 'brust', 'po', 'lat', 'seitheben', 'bizeps', 'trizeps']],
  push: ['Push', ['brust', 'schulter', 'brust', 'seitheben', 'trizeps', 'brust:iso', 'trizeps', 'core']],
  pull: ['Pull', ['lat', 'rudern', 'rudern', 'hintere', 'bizeps', 'lat:iso', 'bizeps', 'core']],
  beine: ['Beine', ['beine', 'hinge', 'beine', 'strecker', 'beuger', 'waden', 'po', 'core']],
  ok: ['Oberkörper', ['brust', 'rudern', 'schulter', 'lat', 'seitheben', 'trizeps', 'bizeps', 'hintere']],
  uk: ['Unterkörper', ['beine', 'hinge', 'strecker', 'beuger', 'po', 'waden', 'adduktoren', 'core']],
  kA: ['Kraft A', ['beine:main', 'brust:main', 'rudern', 'beuger', 'trizeps', 'core', 'hintere', 'waden']],
  kB: ['Kraft B', ['hinge:main', 'schulter:main', 'lat', 'beine', 'bizeps', 'core', 'rudern', 'seitheben']],
  kC: ['Kraft C', ['beine:main', 'brust:main', 'rudern', 'hinge', 'hintere', 'core', 'trizeps', 'bizeps']],
  kSq: ['Kniebeuge', ['beine:main', 'beine', 'beuger', 'po', 'waden', 'core', 'adduktoren', 'strecker']],
  kBp: ['Bankdrücken', ['brust:main', 'lat', 'schulter', 'rudern', 'trizeps', 'hintere', 'bizeps', 'core']],
  kDl: ['Kreuzheben', ['hinge:main', 'beine', 'rudern', 'beuger', 'po', 'core', 'waden', 'lat']],
  kOhp: ['Schulterdrücken', ['schulter:main', 'brust', 'lat', 'rudern', 'seitheben', 'trizeps', 'bizeps', 'hintere']],
  fA: ['Zirkel', ['beine', 'brust', 'rudern', 'wallballs', 'hinge', 'cardio', 'core', 'burpee']],
  fB: ['Zirkel', ['lunges', 'schulter', 'lat', 'carry', 'po', 'cardio', 'core', 'burpee']],
  fC: ['Zirkel', ['hinge', 'brust', 'rudern', 'beine', 'wallballs', 'cardio', 'core', 'carry']]
};
const SPLITS = {
  bodybuilding: (n, lvl) => ({ 1: ['gkA'], 2: ['gkA', 'gkB'], 3: lvl === 'anfaenger' ? ['gkA', 'gkB', 'gkC'] : ['push', 'pull', 'beine'], 4: ['ok', 'uk', 'ok', 'uk'], 5: ['push', 'pull', 'beine', 'ok', 'uk'], 6: ['push', 'pull', 'beine', 'push', 'pull', 'beine'] })[n],
  kraft: (n) => ({ 1: ['kA'], 2: ['kA', 'kB'], 3: ['kA', 'kB', 'kC'], 4: ['kSq', 'kBp', 'kDl', 'kOhp'], 5: ['kSq', 'kBp', 'kDl', 'kOhp', 'kA'], 6: ['kSq', 'kBp', 'kDl', 'kOhp', 'kA', 'kB'] })[n],
  functional: (n) => ['fA', 'fB', 'fC', 'fA', 'fB', 'fC'].slice(0, n)
};
const SPLIT_NAME = {
  bodybuilding: (n, lvl) => ({ 1: 'Ganzkörper', 2: 'Ganzkörper A/B', 3: lvl === 'anfaenger' ? 'Ganzkörper A/B/C' : 'Push/Pull/Beine', 4: 'Oberkörper/Unterkörper', 5: 'Push/Pull/Beine + Ober/Unter', 6: 'Push/Pull/Beine 2×' })[n],
  kraft: (n) => (n <= 3 ? 'Kraft Ganzkörper' : 'Kraft nach Grundübungen'),
  functional: () => 'Functional Zirkel'
};

/* ---------- Übungsauswahl ---------- */
function slotList(group, want, ctx) {
  const allow = EQ_ALLOW[ctx.equipment] || EQ_ALLOW.gym;
  let list = CAT.exercises.filter((e) => e.g === group && allow.includes(e.e || 'gym') && !(group === 'cardio' && e.e === 'frei'));
  if (!want && ISO_DEFAULT.includes(group)) want = 'iso';
  if (want === 'iso') { const iso = list.filter((e) => e.i); if (iso.length) list = iso; }
  else if (group !== 'core') { const comp = list.filter((e) => !e.i); if (comp.length) list = comp; }
  if (ctx.level === 'anfaenger' || (ctx.level === 'leicht' && want !== 'main')) { const easy = list.filter((e) => !e.d); if (easy.length) list = easy; }
  const pref = ctx.pref;
  if (pref) list = list.map((e, i) => ({ e, i })).sort((a, b) => (pref.indexOf(a.e.e) - pref.indexOf(b.e.e)) || (a.i - b.i)).map((x) => x.e);
  if (want === 'main') {
    const mains = MAIN_LIFTS.map((n) => list.find((e) => e.n === n)).filter(Boolean);
    list = mains.concat(list.filter((e) => !mains.includes(e)));
  }
  return list;
}
function pickSlot(slot, ctx) {
  const [group, want] = slot.split(':');
  const groups = [group].concat(SLOT_FALLBACK[group] || []);
  for (const g of groups) {
    const list = slotList(g, want, ctx);
    if (!list.length) continue;
    const free = list.filter((e) => !ctx.dayUsed.has(e.n));
    if (!free.length) continue;
    // Hauptübungen dürfen sich über die Woche wiederholen, alle anderen möglichst nicht.
    const fresh = want === 'main' ? free : free.filter((e) => !ctx.used.has(e.n));
    const e = (fresh.length ? fresh : free)[0];
    ctx.used.add(e.n); ctx.dayUsed.add(e.n);
    const alts = list.filter((x) => x !== e).map((x) => x.n).slice(0, 4);
    return { e, want, alts };
  }
  return null;
}

/* ---------- Sätze, Wiederholungen, Intensität ---------- */
function dose(type, level, role, e, mode) {
  const L = level === 'anfaenger' ? 0 : level === 'leicht' ? 1 : 2;
  const heavyFree = e.e === 'lh' || e.e === 'kh';
  if (mode === 'zeit') return { sets: L ? 3 : 2, reps: L === 2 ? '45-60 s' : '30-45 s', rpe: 7, rest: 60 };
  if (role === 'core') return { sets: L ? 3 : 2, reps: '10-15', rpe: 8, rest: 60 };
  if (type === 'functional') return { sets: 3, reps: role === 'iso' ? '12-15' : '10-12', rpe: 7.5, rest: 45 };
  if (type === 'kraft') {
    if (role === 'main') return [{ sets: 3, reps: '5', rpe: 8, rest: 180 }, { sets: 4, reps: '4-6', rpe: 8, rest: 180 }, { sets: 5, reps: '3-5', rpe: 8, rest: 180 }][L];
    if (role === 'iso') return { sets: 3, reps: '10-12', rpe: 8.5, rest: 75 };
    return { sets: 3, reps: '6-10', rpe: 8, rest: heavyFree ? 150 : 120 };
  }
  // Bodybuilding
  if (role === 'iso') return { sets: L ? 3 : 2, reps: L ? '10-15' : '12-15', rpe: L ? 8.5 : 8, rest: 75 };
  return { sets: L === 2 ? 4 : 3, reps: L ? '6-10' : '10-12', rpe: L ? 8 : 7.5, rest: heavyFree ? 150 : 120 };
}
// Die erste Grundübung des Tages bekommt bei Fortgeschrittenen 4 Sätze, die übrigen 3.
function cycleFor(type, level) {
  if (type === 'bodybuilding' || type === 'kraft') {
    if (level === 'anfaenger') return { weeks: 6, scale: 'rir', rir: [3, 3, 2, 2, 2, 'D'], repeat: true };
    if (level === 'leicht') return { weeks: 7, scale: 'rir', rir: [3, 3, 2, 2, 1, 1, 'D'], repeat: true };
    return { weeks: 8, scale: 'rir', rir: [3, 2, 2, 1, 1, '0-1', '0-1', 'D'], repeat: true };
  }
  return { weeks: level === 'anfaenger' ? 6 : 8, scale: 'rpe', rir: [], repeat: false };
}

/* ---------- Ausdauer und Hyrox: Einheiten mit festen Inhalten ---------- */
const PACE = { anfaenger: 7, leicht: 6.25, fortgeschritten: 5.5 }; // Minuten pro km, lockeres Laufen
const SPORT_EX = { Laufen: 'Lockerer Dauerlauf', Radfahren: 'Radfahren', Rudern: 'Rudergerät', Schwimmen: 'Schwimmen' };
const WARM = { Laufen: ['Einlaufen', 'Auslaufen'], Radfahren: ['Einrollen', 'Ausrollen'], Rudern: ['Einrudern', 'Ausrudern'], Schwimmen: ['Einschwimmen', 'Ausschwimmen'] };
const SPORT_INT = { Laufen: ['Intervall-Läufe', [[6, '400 m'], [6, '800 m'], [8, '800 m']]], Radfahren: ['Radfahren', [[5, '2 km'], [6, '3 km'], [6, '4 km']]], Rudern: ['Rudergerät', [[5, '250 m'], [6, '500 m'], [8, '500 m']]], Schwimmen: ['Schwimmen', [[6, '50 m'], [8, '50 m'], [8, '100 m']]] };
function easyDist(sport, minutes, level, factor) {
  const m = minutes * 0.85 * (factor || 1);
  if (sport === 'Radfahren') return Math.max(10, Math.round(m * (level === 'anfaenger' ? 0.35 : 0.42))) + ' km';
  if (sport === 'Rudern') return (Math.max(2, Math.round((m * (level === 'anfaenger' ? 200 : 230)) / 500) * 500) / 1000).toString().replace('.', ',') + ' km';
  if (sport === 'Schwimmen') return Math.max(400, Math.round((m * (level === 'anfaenger' ? 30 : 40)) / 100) * 100) + ' m';
  const km = m / PACE[level || 'leicht'];
  return Math.max(2, Math.round(km * 2) / 2).toString().replace('.', ',') + ' km';
}
function ex(name, sets, reps, rpe, rest, notes) { return { name, sets, reps, rpe, rest, notes: notes || '' }; }
function enduranceDay(kind, sport, f, lvlIdx) {
  const min = Number(f.minutes) || 45, lvl = f.level, longF = { hm: 1.8, k10: 1.5, k5: 1.3 }[f.goal] || 1.5;
  const [wIn, wOut] = WARM[sport] || WARM.Laufen;
  const wu = sport === 'Schwimmen' ? '200 m' : sport === 'Radfahren' ? '5 km' : '1 km';
  if (kind === 'locker') return { name: 'Locker' + (sport !== 'Laufen' ? ' · ' + sport : ''), focus: 'Grundlage, Zone 2', exercises: [ex(SPORT_EX[sport], 1, easyDist(sport, min, lvl), 6, 0, 'Ruhiges Tempo, du kannst dich unterhalten (Zone 2).')] };
  if (kind === 'lang') return { name: 'Lange Einheit' + (sport !== 'Laufen' ? ' · ' + sport : ''), focus: 'Ausdauer verlängern', exercises: [ex(SPORT_EX[sport], 1, easyDist(sport, min, lvl, longF), 6, 0, 'Sehr locker, lieber langsamer als zu schnell.')] };
  if (kind === 'tempo') return { name: 'Tempo' + (sport !== 'Laufen' ? ' · ' + sport : ''), focus: 'Zügig und gleichmäßig', exercises: [ex(wIn, 1, wu, 5, 0, ''), ex(sport === 'Laufen' ? 'Tempolauf' : SPORT_EX[sport], 1, easyDist(sport, min * 0.6, lvl), 7.5, 0, 'Zügig, aber gleichmäßig (Zone 3–4).'), ex(wOut, 1, wu, 5, 0, '')] };
  if (kind === 'intervall') { const [n, d] = SPORT_INT[sport][1][lvlIdx]; return { name: 'Intervalle' + (sport !== 'Laufen' ? ' · ' + sport : ''), focus: 'Tempo und Herz-Kreislauf', exercises: [ex(wIn, 1, wu, 5, 0, ''), ex(SPORT_INT[sport][0], n, d, 8.5, 90, 'Schnelle Abschnitte, dazwischen locker traben bzw. rollen.'), ex(wOut, 1, wu, 5, 0, '')] }; }
  // stabi
  return { name: 'Locker + Stabi', focus: 'Grundlage und Rumpf', exercises: [ex(SPORT_EX[sport], 1, easyDist(sport, min * 0.7, lvl), 6, 0, 'Zone 2.'), { slot: 'core' }, { slot: 'po' }, { slot: 'hinge' }] };
}
const ENDURANCE_SPLIT = { 1: ['locker'], 2: ['locker', 'intervall'], 3: ['locker', 'intervall', 'lang'], 4: ['locker', 'intervall', 'stabi', 'lang'], 5: ['locker', 'intervall', 'stabi', 'tempo', 'lang'], 6: ['locker', 'intervall', 'locker', 'tempo', 'stabi', 'lang'] };

// Hyrox-Stationen: Strecke bzw. Wiederholungen je Erfahrung [Anfänger, leicht, fortgeschritten]
function hyroxDay(kind, f, L) {
  const st = (g, sets, reps, repsK, notes) => ({ slot: g, sets, reps, repsK, notes: notes || '' });
  if (kind === 'kraft') return { name: 'Kraft', focus: 'Beine, Rücken, Griffkraft', strength: ['beine', 'hinge', 'rudern', 'brust', 'lunges', 'carry', 'core', 'schulter'] };
  if (kind === 'kraft2') return { name: 'Kraft 2', focus: 'Ganzkörper', strength: ['hinge', 'beine', 'lat', 'schulter', 'carry', 'core', 'lunges', 'rudern'] };
  if (kind === 'intervall') { const [n, d] = SPORT_INT.Laufen[1][L]; return { name: 'Lauf-Intervalle', focus: 'Lauftempo', exercises: [ex('Einlaufen', 1, '1 km', 5, 0, ''), ex('Intervall-Läufe', n, d, 8.5, 90, 'Im angepeilten Wettkampftempo oder etwas schneller.'), ex('Auslaufen', 1, '1 km', 5, 0, '')] }; }
  if (kind === 'locker') return { name: 'Lockerer Lauf', focus: 'Grundlage, Zone 2', exercises: [ex('Lockerer Dauerlauf', 1, easyDist('Laufen', Number(f.minutes) || 45, f.level), 6, 0, 'Ruhiges Tempo (Zone 2).')] };
  if (kind === 'stationen') return { name: 'Stationen', focus: 'Technik und Kraftausdauer', exercises: [
    st('sledpull', [3, 4, 4][L], '25 m', '12', 'Kurze Pausen, saubere Technik.'), st('cardio', 2, '500 m', '500 m'), st('carry', [3, 4, 4][L], '50 m', '50 m'),
    st('lunges', [3, 4, 4][L], '25 m', '10', 'Pro Bein bzw. Strecke.'), st('wallballs', [3, 4, 5][L], ['10', '15', '20'][L], ['10', '15', '20'][L]), st('burpee', 3, '20 m', '10')] };
  // Compromised Running: Laufen im Wechsel mit Stationen
  return { name: 'Compromised Running', focus: 'Laufen im Wechsel mit Stationen', exercises: [
    ex('Laufen', [3, 4, 4][L], ['500 m', '1000 m', '1000 m'][L], 7.5, 0, 'Nach jedem Lauf direkt eine der folgenden Stationen.'),
    st('skierg', 2, ['250 m', '500 m', '500 m'][L], '15'), st('sledpush', 2, '25 m', '12'), st('wallballs', 2, ['10', '20', '25'][L], ['10', '20', '25'][L]), st('burpee', 2, ['10 m', '20 m', '20 m'][L], '10')] };
}
const HYROX_SPLIT = { 1: ['comp'], 2: ['kraft', 'comp'], 3: ['kraft', 'intervall', 'comp'], 4: ['kraft', 'intervall', 'locker', 'comp'], 5: ['kraft', 'intervall', 'stationen', 'locker', 'comp'], 6: ['kraft', 'intervall', 'stationen', 'kraft2', 'locker', 'comp'] };

const MOBIL_DAYS = [['Mobilität Ganzkörper', 'Beweglichkeit', 0], ['Hüfte & Rücken', 'Hüfte, Wirbelsäule', 2], ['Schultern & Brustwirbelsäule', 'Schultern, oberer Rücken', 4]];

/* ---------- Gerüst bauen ---------- */
function buildSkeleton(f) {
  const type = TYPES.some((t) => t.id === f.type) ? f.type : 'bodybuilding';
  const level = LEVELS.some((l) => l.id === f.level) ? f.level : 'leicht';
  const L = level === 'anfaenger' ? 0 : level === 'leicht' ? 1 : 2;
  const nDays = Math.min(6, Math.max(1, Number(f.days) || 3));
  const minutes = Number(f.minutes) || 60;
  const count = Math.min(level === 'anfaenger' ? 6 : 8, COUNT_BY_MIN[minutes] || 6);
  const equipment = type === 'ausdauer' || type === 'mobility' ? 'bodyweight' : (EQ_ALLOW[f.equipment] ? f.equipment : 'gym');
  const strengthPref = type === 'kraft' ? EQ_PREF.kraft : EQ_PREF[level];
  const ctx = { equipment, level, pref: strengthPref, used: new Set(), dayUsed: new Set() };
  const cyc = cycleFor(type, level);
  const days = [];

  const fromSlot = (slot, role0, over) => {
    const p = pickSlot(slot, ctx); if (!p) return null;
    const e = p.e, mode = detectMode(e.n, over && over.reps);
    const role = p.want === 'main' ? 'main' : e.g === 'core' ? 'core' : e.i || p.want === 'iso' ? 'iso' : 'comp';
    const d = Object.assign(dose(type, level, role0 || role, e, mode), over || {});
    if (mode === 'strecke' && !/\d\s*(m|km)/.test(String(d.reps))) { d.reps = DIST_DEFAULT[e.g] || '500 m'; d.rest = 90; }
    return { name: e.n, mode, sets: d.sets, reps: d.reps, rpe: d.rpe, rest: d.rest, ss: false, notes: d.notes || '', alt: p.alts };
  };
  const strengthDay = (name, focus, slots, week) => {
    ctx.dayUsed = new Set();
    let list = slots.slice();
    (f.focus || []).forEach((fo) => {
      const fg = FOCUS_GROUPS[fo]; if (!fg) return;
      if (list.some((s) => fg.includes(s.split(':')[0]))) list.splice(2, 0, fg[0]);
    });
    const exs = [];
    for (const s of list) { if (exs.length >= count) break; const x = fromSlot(s); if (x) exs.push(x); }
    if (L === 2 && exs[0] && type === 'bodybuilding' && !(catEntry(exs[0].name) || {}).i) exs[0].sets = 4;
    return { name, week: week || '', focus, exercises: exs };
  };
  const nameDays = (keys, labelOf) => {
    const totals = {}, seen = {};
    keys.forEach((k) => { const n = labelOf(k); totals[n] = (totals[n] || 0) + 1; });
    return keys.map((k) => { const n = labelOf(k); seen[n] = (seen[n] || 0) + 1; return totals[n] > 1 ? n + ' ' + seen[n] : n; });
  };
  const FOCUS_TXT = { gkA: 'Ganzer Körper', gkB: 'Ganzer Körper', gkC: 'Ganzer Körper', push: 'Brust, Schultern, Trizeps', pull: 'Rücken, hintere Schulter, Bizeps', beine: 'Beine, Po', ok: 'Brust, Rücken, Schultern, Arme', uk: 'Beine, Po, Rumpf', kA: 'Kniebeuge, Bankdrücken', kB: 'Kreuzheben, Schulterdrücken', kC: 'Kniebeuge, Bankdrücken', kSq: 'Kniebeuge, Beine', kBp: 'Bankdrücken, Oberkörper', kDl: 'Kreuzheben, hintere Kette', kOhp: 'Schulterdrücken, Oberkörper', fA: 'Ganzkörper-Zirkel', fB: 'Ganzkörper-Zirkel', fC: 'Ganzkörper-Zirkel' };
  let planName = '';

  if (type === 'bodybuilding' || type === 'kraft' || type === 'functional') {
    const keys = SPLITS[type](nDays, level);
    const names = nameDays(keys, (k) => DAY_T[k][0]);
    planName = SPLIT_NAME[type](nDays, level);
    const weeks = f.ab && type !== 'functional' ? ['A', 'B'] : [''];
    weeks.forEach((w) => keys.forEach((k, i) => days.push(strengthDay(names[i] + (w ? ' ' + w : ''), FOCUS_TXT[k], DAY_T[k][1], w))));
    if (type === 'functional') days.forEach((d) => d.exercises.forEach((x, i) => { if (i === 0) x.notes = 'Als Zirkel: alle Übungen nacheinander, dann 90 s Pause. 3 Runden.'; }));
  } else if (type === 'ausdauer') {
    const sports = (f.sports && f.sports.length ? f.sports : ['Laufen']).filter((s) => SPORT_EX[s]);
    const main = sports[0] || 'Laufen';
    let rot = 0;
    const kinds = ENDURANCE_SPLIT[nDays];
    kinds.forEach((k) => {
      const sport = k === 'locker' ? sports[rot++ % sports.length] : main;
      const d = enduranceDay(k, sport, f, L);
      ctx.dayUsed = new Set();
      const exs = d.exercises.map((x) => (x.slot ? fromSlot(x.slot, null, null) : Object.assign(x, { mode: detectMode(x.name, x.reps), ss: false, alt: [] }))).filter(Boolean);
      days.push({ name: d.name, week: '', focus: d.focus, exercises: exs });
    });
    const dn = nameDays(days.map((d) => d.name), (n) => n); days.forEach((d, i) => { d.name = dn[i]; });
    planName = 'Ausdauer · ' + sports.join(', ');
  } else if (type === 'hyrox') {
    ctx.pref = null; // Stationen in Katalog-Reihenfolge: Original zuerst, sonst Ersatz
    HYROX_SPLIT[nDays].forEach((k) => {
      const d = hyroxDay(k, f, L);
      ctx.dayUsed = new Set();
      let exs;
      if (d.strength) { ctx.pref = EQ_PREF[level]; exs = strengthDay(d.name, d.focus, d.strength).exercises; ctx.pref = null; }
      else exs = d.exercises.map((x) => {
        if (!x.slot) return Object.assign(x, { mode: detectMode(x.name, x.reps), ss: false, alt: [] });
        const p = pickSlot(x.slot, ctx); if (!p) return null;
        // Erfassungsart aus dem Katalog, nicht aus der Vorlage: Ersatzübungen werden oft nach Wiederholungen erfasst.
        const mode = detectMode(p.e.n, '');
        const reps = mode === 'strecke' ? x.reps : mode === 'zeit' ? '30-45 s' : (/\d\s*(m|km)/.test(x.repsK) ? '12' : x.repsK);
        return { name: p.e.n, mode, sets: x.sets, reps, rpe: 8, rest: 0, ss: false, notes: x.notes, alt: p.alts };
      }).filter(Boolean);
      days.push({ name: d.name, week: '', focus: d.focus, exercises: exs });
    });
    planName = 'Hyrox · ' + nDays + ' Einheiten';
  } else {
    const mobil = CAT.exercises.filter((e) => e.g === 'mobil');
    const core = slotList('core', '', { equipment: 'bodyweight', level, pref: null });
    for (let i = 0; i < nDays; i++) {
      const [nm, fo, off] = MOBIL_DAYS[i % 3];
      const n = Math.min(count, mobil.length + 1);
      const exs = [];
      for (let j = 0; j < n - 1; j++) { const e = mobil[(off + j) % mobil.length]; exs.push({ name: e.n, mode: 'zeit', sets: 2, reps: '45 s', rpe: 5, rest: 15, ss: false, notes: '', alt: [] }); }
      const c = core[i % core.length];
      if (c) exs.push({ name: c.n, mode: detectMode(c.n, ''), sets: 2, reps: detectMode(c.n, '') === 'zeit' ? '30 s' : '10', rpe: 6, rest: 30, ss: false, notes: '', alt: [] });
      days.push({ name: nDays > 3 ? nm + ' ' + (Math.floor(i / 3) + 1) : nm, week: '', focus: fo, exercises: exs });
    }
    planName = 'Mobilität · ' + nDays + '× pro Woche';
  }

  const t = typeOf(type);
  return {
    name: planName,
    summary: summaryFor(type, level, nDays, planName, f),
    progression: progressionFor(type, level, cyc),
    weeks: cyc.weeks, scale: cyc.scale, rir: cyc.rir, repeat: cyc.repeat,
    type: t.id, days
  };
}
function summaryFor(type, level, n, planName, f) {
  const lv = labelOf(LEVELS, level), goal = labelOf(typeOf(type).goals, f.goal);
  return `${planName} mit ${n} Trainingstag${n === 1 ? '' : 'en'} pro Woche für das Ziel „${goal}“. Ausgelegt für ${lv}: ${level === 'anfaenger' ? 'gut erlernbare, meist geführte Übungen' : 'Grund- und Isolationsübungen gemischt'}.`;
}
function progressionFor(type, level, cyc) {
  if (cyc.scale === 'rir') return `Steigere Gewicht oder Wiederholungen, sobald du das obere Ende des Bereichs schaffst. Die Wochen werden härter (weniger Wiederholungen im Tank), in Woche ${cyc.weeks} ist Deload: Gewicht etwa 10 % runter, halbe Sätze. Danach beginnt der Zyklus von vorn.`;
  if (type === 'ausdauer' || type === 'hyrox') return 'Steigere den Umfang um höchstens etwa 10 % pro Woche. Jede vierte Woche etwas leichter. Lockere Einheiten wirklich locker halten.';
  return 'Steigere langsam: erst mehr Wiederholungen oder Zeit, dann mehr Gewicht. Jede vierte Woche etwas leichter.';
}
function skeletonJSON(sk) {
  return JSON.stringify({ name: sk.name, summary: sk.summary, weeks: sk.weeks, progression: sk.progression, scale: sk.scale, rir: sk.rir, repeat: sk.repeat, days: sk.days.map((d) => ({ name: d.name, week: d.week, focus: d.focus, exercises: d.exercises.map((e) => ({ name: e.name, mode: e.mode, sets: e.sets, reps: e.reps, rpe: e.rpe, rest: e.rest, ss: e.ss, notes: e.notes, alt: e.alt })) })) });
}
