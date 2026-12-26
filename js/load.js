/* Belastung über alle Tage und Pläne hinweg: welche Muskeln wie stark trainiert wurden,
   wie erholt sie gerade sind und wie viele harte Sätze pro Woche zusammenkommen.
   Ein Satz zählt voll für den Hauptmuskel und halb (oder weniger) für mitarbeitende Muskeln. */

const MUSCLES = [
  { id: 'brust', label: 'Brust' }, { id: 'ruecken', label: 'Rücken' }, { id: 'schultern', label: 'Schultern', pl: 1 }, { id: 'hinten', label: 'Hintere Schulter' },
  { id: 'bizeps', label: 'Bizeps' }, { id: 'trizeps', label: 'Trizeps' }, { id: 'quads', label: 'Beine vorn', pl: 1 },
  { id: 'hams', label: 'Beine hinten', pl: 1 }, { id: 'po', label: 'Po' }, { id: 'waden', label: 'Waden', pl: 1 }, { id: 'core', label: 'Bauch & Core' }
];
const muscleLabel = (id) => (MUSCLES.find((m) => m.id === id) || {}).label || id;

// Katalog-Gruppe -> Muskeln (1 = Hauptmuskel, 0.5 = arbeitet deutlich mit, 0.25 = etwas)
const GROUP_LOAD = {
  brust: { brust: 1, schultern: 0.5, trizeps: 0.5 },
  schulter: { schultern: 1, trizeps: 0.5 },
  seitheben: { schultern: 1 },
  hintere: { hinten: 1, ruecken: 0.25 },
  lat: { ruecken: 1, bizeps: 0.5 },
  rudern: { ruecken: 1, bizeps: 0.5, hinten: 0.5 },
  bizeps: { bizeps: 1 },
  trizeps: { trizeps: 1 },
  beine: { quads: 1, po: 0.5 },
  strecker: { quads: 1 },
  beuger: { hams: 1 },
  hinge: { hams: 1, po: 1, ruecken: 0.5 },
  po: { po: 1, hams: 0.25 },
  adduktoren: {}, // Innenseite der Beine, dafür gibt es hier keinen eigenen Muskel
  nacken: { ruecken: 0.5 },
  waden: { waden: 1 },
  core: { core: 1 },
  laufen: { quads: 0.5, hams: 0.25, waden: 0.5 },
  cardio: { quads: 0.5, waden: 0.25 },
  skierg: { ruecken: 0.5, trizeps: 0.25, core: 0.25 },
  sledpush: { quads: 1, po: 0.5, waden: 0.5 },
  sledpull: { ruecken: 0.5, hams: 0.5, bizeps: 0.25 },
  burpee: { quads: 0.5, brust: 0.25, core: 0.25 },
  carry: { core: 0.5, ruecken: 0.25, hinten: 0.25 },
  lunges: { quads: 1, po: 1 },
  wallballs: { quads: 1, schultern: 0.5 },
  mobil: {}
};
// Einzelne Übungen, die anders arbeiten als ihre Gruppe. Dieselben Muskeln wie in den Anleitungen (guides.js)
const FLY = { brust: 1, schultern: 0.25 }, ROWER = { ruecken: 0.5, quads: 0.5, po: 0.25, hams: 0.25, bizeps: 0.25 }, SWIM = { schultern: 0.5, ruecken: 0.5, brust: 0.25, trizeps: 0.25, core: 0.25, hinten: 0.25 }, BIKE = { quads: 0.5, po: 0.25, waden: 0.25 };
const EX_LOAD = {
  'rudergeraet': ROWER, 'rudergeraet-hyrox': ROWER, 'einrudern': ROWER, 'schwimmen': SWIM, 'einschwimmen': SWIM, 'radfahren': BIKE, 'spinning-bike': BIKE, 'einrollen': BIKE,
  'assault-bike': { quads: 0.5, po: 0.25, schultern: 0.25 }, 'crosstrainer': { quads: 0.5, po: 0.25 }, 'treppensteiger': { quads: 0.5, po: 0.5, waden: 0.25 },
  'armkurbel-ergometer': { schultern: 0.5, ruecken: 0.25, bizeps: 0.25, trizeps: 0.25 }, 'battle-ropes': { schultern: 0.5, ruecken: 0.25, core: 0.25 }, 'schattenboxen': { schultern: 0.5, core: 0.25 },
  'marschieren-auf-der-stelle': { quads: 0.25, waden: 0.25 }, 'mountain-climbers': { core: 0.5, quads: 0.25, schultern: 0.25 }, 'hampelmaenner': { waden: 0.5, quads: 0.25 }, 'seilspringen': { waden: 0.5, quads: 0.25 },
  'pec-deck': FLY, 'cable-fly': FLY, 'fliegende-kh': FLY, 'straight-arm-pulldown': { ruecken: 1 }, 'ueberzuege-kh': { ruecken: 1, brust: 0.5 },
  'superman': { ruecken: 0.5, po: 0.5, hams: 0.25 }, 'enges-bankdruecken': { trizeps: 1, brust: 0.5 }, 'dips': { brust: 1, trizeps: 1, schultern: 0.5 }, 'klimmzuege': { ruecken: 1, bizeps: 0.5, hinten: 0.25 },
  'kreuzheben-langhantel': { hams: 1, po: 1, ruecken: 1 }, 'trap-bar-kreuzheben': { quads: 1, po: 1, hams: 0.5, ruecken: 0.5 }, 'rack-pulls': { ruecken: 1, po: 0.5, hams: 0.5 }, 'kettlebell-swings': { hams: 1, po: 1, core: 0.25 },
  'front-squats': { quads: 1, po: 0.5, core: 0.5 }, 'step-ups': { quads: 1, po: 1 }, 'wandsitz': { quads: 1 }, 'thrusters-kh': { quads: 1, schultern: 1 }, 'push-press': { schultern: 1, trizeps: 0.5, quads: 0.25 }, 'frontheben-kh': { schultern: 1 },
  'aussenrotation-am-kabel': { hinten: 0.5 }, 'copenhagen-plank': { core: 0.5 }, 'einbeinstand': {}, 'rope-pull': { ruecken: 1, bizeps: 0.5 },
  'broad-jumps': { quads: 1, po: 1, hams: 0.5, waden: 0.5 }, 'box-jumps': { quads: 1, po: 0.5, waden: 0.5 }, 'slam-balls': { core: 0.5, ruecken: 0.5, schultern: 0.25 }, 'burpee-broad-jumps': { quads: 0.5, po: 0.5, brust: 0.25, waden: 0.25, core: 0.25 }
};
const ENDURANCE_GROUPS = ['laufen', 'cardio'];

function loadOf(name) {
  const k = exSlug(name);
  if (EX_LOAD[k]) return EX_LOAD[k];
  const e = catEntry(name), sport = !e && sportOf(name);
  if (sport) return sport;
  if (e && EX_LOAD[exSlug(e.n)]) return EX_LOAD[exSlug(e.n)];
  return GROUP_LOAD[exGroup(name)] || {};
}
/* Trifft die Übung einen müden Muskel deutlich? Dann heute halten statt steigern. rec = Ergebnis von recoveryCheck() */
const holdEx = (rec, name) => !!rec && rec.tired.some((m) => (loadOf(name)[m] || 0) >= 0.5);
// Wie viele "harte Sätze" ein Satz zählt. Laufen und Ausdauergeräte: nach Strecke (für die Erholung),
// sie zählen aber nicht zu den Kraft-Sätzen pro Woche.
/* Schnelle Kilometer kosten die Beine viel mehr als lockere */
const hardRun = (rpe) => (rpe >= 9 ? 3 : rpe >= 8 ? 2.5 : rpe >= 7 ? 1.5 : 1);
function setUnits(s, mode, group, rpe) {
  if (mode === 'strecke' && ENDURANCE_GROUPS.includes(group)) return { fatigue: Math.min(16, ((s.dist || 0) / 1000) * 0.5 * hardRun(s.rpe != null ? s.rpe : rpe)), sets: 0 };
  if (mode === 'zeit' && ENDURANCE_GROUPS.includes(group)) return { fatigue: Math.min(8, Math.max(0.5, (s.sec || 0) / 720)), sets: 0 }; // Hampelmänner 45 s, Crosstrainer 30 min
  if (mode === 'kraft' && !(s.reps || s.weight)) return { fatigue: 0, sets: 0 };
  return s.drop ? { fatigue: 0.5, sets: 0.5 } : { fatigue: 1, sets: 1 }; // Dropsatz zählt halb
}
/* Aufwärmsätze: vor dem schwersten Satz und leichter als 70 % davon. Sie zählen nicht als harte Sätze und machen kaum müde */
function isWarmSet(sets, i) {
  const s = sets[i], ws = sets.map((x) => (x.drop ? 0 : x.weight || 0)), top = Math.max(0, ...ws);
  return !s.drop && s.weight > 0 && i < ws.indexOf(top) && s.weight < top * 0.7;
}
// Belastung einer gespeicherten Einheit pro Muskel
function workoutLoad(w) {
  const fatigue = {}, sets = {};
  if (w.deload) return { fatigue, sets }; // Deload belastet kaum
  (w.exercises || []).forEach((e) => {
    const mode = e.mode || 'kraft', group = exGroup(e.name), map = loadOf(e.name);
    (e.sets || []).forEach((s, i) => {
      if (mode === 'kraft' && !ASSISTED.test(e.name) && isWarmSet(e.sets, i)) return;
      const u = setUnits(s, mode, group, (e.target || {}).rpe);
      Object.entries(map).forEach(([m, f]) => {
        if (u.fatigue) fatigue[m] = (fatigue[m] || 0) + u.fatigue * f;
        if (u.sets) sets[m] = (sets[m] || 0) + u.sets * f;
      });
    });
  });
  return { fatigue, sets };
}
// Geplante Belastung eines Trainingstags (für den Erholungs-Check vor dem Start)
function dayDemand(day) {
  const d = {};
  (day.exercises || []).forEach((ex) => {
    const mode = modeOf(ex), group = exGroup(ex.name), map = loadOf(ex.name);
    const per = mode === 'strecke' && ENDURANCE_GROUPS.includes(group) ? Math.min(16, ((parseDist(ex.reps) || 1000) / 1000) * 0.5 * hardRun(ex.rpe)) : mode === 'zeit' && ENDURANCE_GROUPS.includes(group) ? Math.min(8, Math.max(0.5, ((parseRangeSec(ex.reps) || {}).hi || 0) / 720)) : 1;
    Object.entries(map).forEach(([m, f]) => { d[m] = (d[m] || 0) + (ex.sets || 1) * per * f; });
  });
  return d;
}

/* ---------- Erholung ---------- */
const RECOVERY_H = 72; // nach etwa drei Tagen gilt eine Belastung als abgebaut
/* Sehr lange Läufe brauchen länger: nach einem Marathon sind Kraft und Muskeln erst nach etwa zehn Tagen wieder da */
const recoveryHours = (w) => { const km = runDist(w) / 1000; return km >= 30 ? 240 : km >= 20 ? 120 : RECOVERY_H; };
const TIRED = 5, RECOVERING = 2.5;
function fatigueNow(now) {
  now = now || Date.now();
  const f = {}, src = {};
  S.workouts.forEach((w) => {
    const end = w.finishedAt || w.startedAt, h = (now - end) / 3600000, R = h < 240 ? recoveryHours(w) : RECOVERY_H;
    if (h < 0 || h >= R) return;
    const k = 1 - h / R, L = workoutLoad(w).fatigue;
    Object.entries(L).forEach(([m, v]) => {
      f[m] = (f[m] || 0) + v * k;
      if (v * k >= 1 && (!src[m] || src[m].v < v * k)) src[m] = { v: v * k, w };
    });
  });
  return { f, src };
}
const fatigueState = (v) => (v >= TIRED ? 'tired' : v >= RECOVERING ? 'mid' : 'fresh');
const FATIGUE_TXT = { tired: 'Noch müde', mid: 'Erholt sich', fresh: 'Frisch' };
function relDay(t) {
  const a = new Date(t); a.setHours(0, 0, 0, 0);
  const b = new Date(); b.setHours(0, 0, 0, 0);
  const d = Math.round((b - a) / DAY);
  return d === 0 ? 'heute' : d === 1 ? 'gestern' : d === 2 ? 'vorgestern' : weekday(t);
}
// Prüft den geplanten Tag gegen die aktuelle Erholung und sucht ggf. einen besser passenden Tag.
function recoveryCheck(plan, day) {
  if (!day || (curRir(plan) || {}).deload) return null; // im Deload ist ohnehin alles leichter
  const { f, src } = fatigueNow(), dem = dayDemand(day);
  const tired = Object.keys(dem).filter((m) => dem[m] >= 3 && fatigueState(f[m] || 0) === 'tired');
  if (!tired.length) return null;
  const score = (d) => { const x = dayDemand(d); return Object.keys(x).reduce((a, m) => a + x[m] * (f[m] || 0), 0); };
  // Schnelle Läufe sind für müde Beine auch dann zu hart, wenn sie kurz sind
  const worn = Object.keys(f).filter((m) => fatigueState(f[m] || 0) === 'tired'), conflicts = (d) => { const x = dayDemand(d); return worn.some((m) => x[m] >= 3) || d.exercises.some((ex) => isEndur(ex) && (ex.rpe || 0) >= 8 && holdEx({ tired: worn }, ex.name)); };
  const base = score(day);
  let best = null;
  const look = (p) => p.days.forEach((d) => {
    if (d.id === day.id || !d.exercises.length || conflicts(d)) return;
    // Bei A/B-Wochen nur Tage der aktuellen Woche des eigenen Plans vorschlagen
    if (p.id === plan.id && day.week && d.week && d.week !== day.week) return;
    const s = score(d);
    if (s < base * 0.5 && (!best || s < best.s)) best = { p, d, s };
  });
  // Erst im gewählten Plan suchen, sonst in einem anderen, der gerade auch läuft
  look(plan);
  if (!best) usedPlans().forEach((p) => { if (p.id !== plan.id && !planOver(p)) look(p); });
  const from = [...new Set(tired.map((m) => src[m] && src[m].w).filter(Boolean))].slice(0, 2)
    .map((w) => `„${w.dayName}“ (${relDay(w.startedAt)})`);
  return { tired, from, alt: best };
}

/* ---------- Wochenpensum ---------- */
// Zielbereich harter Sätze pro Muskel und Woche, je nach Erfahrung
const SET_BAND = { anfaenger: [6, 12], leicht: [10, 16], fortgeschritten: [12, 20] };
/* Waden, hintere Schulter und Bauch arbeiten bei vielen Übungen mit, dort reichen weniger eigene Sätze */
const SMALL_MUSCLE = ['waden', 'hinten', 'core'], bandFor = (band, m) => (band && SMALL_MUSCLE.includes(m) ? [Math.round(band[0] / 3), band[1]] : band);
function setBand() {
  const strength = activePlans().find((p) => p.type === 'bodybuilding' || p.type === 'kraft');
  const mixed = activePlans().some((p) => p.type === 'functional' || p.type === 'hyrox');
  if (!strength && !mixed) return null;
  if (!strength) return SET_BAND.anfaenger;
  return SET_BAND[levelFor(strength.type)];
}
function weekLoad(ws) {
  const sets = {}; let km = 0;
  S.workouts.forEach((w) => {
    if (weekStart(w.startedAt) !== ws) return;
    const L = workoutLoad(w).sets;
    Object.entries(L).forEach(([m, v]) => { sets[m] = (sets[m] || 0) + v; });
    km += workoutStats(w).dist / 1000;
  });
  return { sets, km };
}

/* ---------- Pause erkannt ---------- */
const GAP_DAYS = 10;
const gapDone = (p) => { const last = S.workouts.find((w) => w.planId === p.id); p.gapAck = last ? last.id : null; p.gapAt = Date.now(); };
function gapInfo(p) {
  if (p.flat || easyNow(p)) return null; // ohne Wochen gibt es keine Woche, bei der man weitermachen müsste
  const last = S.workouts.find((w) => w.planId === p.id);
  if (!last || (p.gapAck === last.id && !(p.gapAt && Date.now() - p.gapAt >= GAP_DAYS * DAY))) return null; // schon entschieden, außer es ist danach wieder nichts passiert
  if (planOver(p) && !(last.week < (p.weeks || 6))) return null; // bis zum Ende trainiert, dafür gibt es einen eigenen Hinweis
  const days = Math.floor((Date.now() - last.startedAt) / DAY);
  if (days < GAP_DAYS) return null;
  const busy = S.workouts.some((w) => w.planId !== p.id && Date.now() - w.startedAt < GAP_DAYS * DAY);
  const cycle = last.cycle || 1; // nach dem Ende des Plans weitertrainiert: höchstens die letzte Woche anbieten
  return { last, days, busy, idle: Math.floor((Date.now() - S.workouts[0].startedAt) / DAY), week: last.week ? Math.min(last.week, cycleDef(p, cycle).weeks) : null, cycle };
}
// Verschiebt den Zyklusstart so, dass heute die gewünschte Woche ist.
function setPlanWeek(p, cycle, week) {
  let abs = week; delete p.easy;
  if (p.repeat) for (let c = 1; c < cycle; c++) abs += cycleDef(p, c).weeks;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  t.setDate(t.getDate() - (abs - 1) * 7); // über den Kalender, wegen der Zeitumstellung
  p.startDate = t.getTime();
}

/* Zykluswoche verschoben: Der alte Stand bleibt gemerkt, damit sich ein Fehltipp zurücknehmen lässt */
const keepWeek = (p) => { S.ui.moved = { planId: p.id, text: '', old: ['startDate', 'repeat', 'gapAck', 'gapAt', 'easy'].map((k) => [k, p[k]]) }; };
function undoWeek() { const u = S.ui.moved, p = u && planById(u.planId); if (p) u.old.forEach(([k, v]) => { if (v === undefined) delete p[k]; else p[k] = v; }); S.ui.moved = null; }
function movedNote(p) {
  const u = S.ui.moved; if (!u || u.planId !== p.id) return '';
  return `<section class="panel skip-note" role="status"><p><strong>${esc(u.text)}</strong></p><button class="btn ghost" type="button" data-act="week-undo">Rückgängig</button></section>`;
}
/* Deload vorziehen: die nächste leichte Woche dieses Zyklus. null = gibt es nicht, läuft schon oder kommt ohnehin nächste Woche */
function earlyDeload(p) {
  if (!p || noLift(p) || planOver(p) || gapInfo(p) || easyNow(p)) return null;
  const pos = cyclePos(p), n = cycleDef(p, pos.cycle).weeks, light = (w) => !!(weekRir(p, w, pos.cycle) || {}).deload;
  if (pos.week < 1 || light(pos.week)) return null;
  for (let w = pos.week + 1; w <= n; w++) if (light(w)) return w > pos.week + 1 ? { cycle: pos.cycle, week: w } : null;
  return null;
}
/* Deutlich mehr Trainingstage in den letzten sieben Tagen als geplant: dann ist ein freier Tag besser. null = passt. Dehnen darf täglich sein */
function tooMany(p) {
  const last = S.workouts[0]; if (!p || p.type === 'mobility' || !last || shiftKey(dayKey(last.startedAt), 1) < dayKey(Date.now())) return null;
  const soft = (w) => (w.exercises || []).every((e) => isStretch(e.name)), n = new Set(S.workouts.filter((w) => Date.now() - w.startedAt < 7 * DAY && !soft(w)).map((w) => dayKey(w.startedAt))).size, of = weekAll().of;
  return n >= Math.min(7, of + 2) ? { n, of } : null;
}

/* Drei volle Wochen hintereinander mindestens zwei Trainings weniger als geplant: Dann bringt ein Plan mit weniger Tagen mehr. n = so viele waren es meist, null = passt */
function tooFew(p) {
  const of = (weekAll() || {}).of || 0, mon = weekStart(Date.now());
  if (!p || of < 3 || (p.createdAt || 0) > mon - 20 * DAY || (p.few && Date.now() - p.few < 56 * DAY) || gapInfo(p) || easyNow(p) || planOver(p)) return null;
  const l = [1, 2, 3].map((k) => { const ws = weekStart(mon - k * 7 * DAY + DAY / 2); return S.workouts.filter((w) => weekStart(w.startedAt) === ws).length; }).sort((a, b) => a - b);
  return l[0] >= 1 && l[2] <= of - 2 ? { n: l[1], of } : null;
}
function fewNote(p) {
  const r = tooFew(p); if (!r) return '';
  return `<section class="panel"><h3>Geplant sind ${r.of} Tage, meist schaffst du ${r.n === 1 ? 'einen' : r.n}</h3><p class="small">${noLift(p) ? 'Das ist in Ordnung.' : 'So kommt mancher Muskel zu selten dran.'} Ein Plan mit ${nOf(r.n, 'Tag', 'Tagen')} passt besser zu deiner Woche und bringt dir mehr.</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="few-new" data-plan="${esc(p.id)}" data-n="${r.n}">Plan mit ${nOf(r.n, 'Tag', 'Tagen')} erstellen</button><button class="btn" type="button" data-act="few-off" data-plan="${esc(p.id)}">So lassen</button></div></section>`;
}

/* ---------- Anzeige ---------- */
function restHint(p) {
  const r = tooMany(p); if (!r) return '';
  return `<section class="panel recov" role="status"><div class="recov-head">${svgI('info', 18)}<h3>Heute ist frei das Beste</h3></div>
    <p class="small">Du hast in den letzten 7 Tagen an ${r.n === 7 ? 'jedem Tag' : `${r.n} Tagen`} trainiert, geplant ${r.of === 1 ? 'ist einer' : `sind ${r.of}`}. Stärker wirst du in der Erholung, nicht im Training selbst.</p></section>`;
}
function recoveryHint(p, nd) {
  if (tooMany(p)) return restHint(p);
  const r = recoveryCheck(p, nd);
  if (!r) return '';
  const names = r.tired.map(muscleLabel), plural = r.tired.length > 1 || MUSCLES.some((m) => m.id === r.tired[0] && m.pl);
  // Übungen des Tages, die die müden Muskeln deutlich treffen, und davon die, bei denen die App heute wirklich bremst
  const hit = nd.exercises.filter((ex) => holdEx(r, ex.name)), known = hit.filter((ex) => (suggestion(Object.assign({}, ex, { rpe: targetRpe(ex, p) }), p, null, true) || {}).held).map((ex) => ex.name), rest = known.length - 3, first = hit.length > 0 && hit.every((ex) => !lastPerformance(ex.name));
  const und = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0]), txt = und(names);
  return `<section class="panel recov" role="status">
    <div class="recov-head">${svgI('info', 18)}<h3>${esc(txt)} ${plural ? 'sind' : 'ist'} noch müde</h3></div>
    <p class="small">${r.from.length ? 'Das kommt noch von ' + esc(r.from.join(' und ')) + '. ' : ''}${r.alt ? 'Heute passt besser:' : known.length ? `Heute wie letztes Mal: ${esc(und(rest > 0 ? [...known.slice(0, 3), `${rest} weitere`] : known))}. Beim nächsten Mal geht es weiter nach oben.` : first ? 'Fang mit den Übungen dafür heute leicht an.' : 'Fällt es dir schwerer als sonst, bleib beim Gewicht vom letzten Mal.'}</p>
    ${r.alt ? `<button class="row-btn" type="button" data-act="start-day" data-plan="${r.alt.p.id}" data-day="${r.alt.d.id}"><span><strong>${esc(r.alt.d.name)}</strong><small class="muted">${r.alt.p.id !== p.id ? esc(r.alt.p.name) + ' · ' : ''}${esc(r.alt.d.focus || r.alt.d.exercises.slice(0, 3).map((e) => e.name).join(', '))}</small></span>${svgI('play', 16)}</button>
    <p class="small muted">Oder starte ${esc(nd.name)} trotzdem${known.length ? ', dann ohne Steigerung' : ''}.</p>` : ''}
  </section>`;
}
function gapPanel(p) {
  const g = gapInfo(p);
  if (!g) return '';
  const row = (cycle, week, title, sub) => `<button class="row-btn" type="button" data-act="gap-week" data-plan="${p.id}" data-cycle="${cycle}" data-week="${week}"><span><strong>${title}</strong><small class="muted">${sub}</small></span>${svgI('chev', 16)}</button>`;
  const long = !g.busy && g.idle >= BREAK_DAYS, rested = g.week && p.repeat && (weekRir(p, g.week, g.cycle) || {}).deload; // nach einem Deload nicht noch eine leichte Woche
  const back = !g.week ? '' : rested ? row(g.cycle + 1, 1, `${cycWord(p)} ${g.cycle + 1} beginnen`, 'Der Deload war schon dran') : row(g.cycle, g.week, `Woche ${g.week} wiederholen`, `${g.cycle > 1 ? `${cycWord(p)} ${g.cycle}, da` : 'Da'}, wo du aufgehört hast`);
  // War die letzte Woche schon die erste, wäre beides dasselbe. Wer mit einem anderen Plan trainiert hat, ist nicht raus und muss nicht von vorn anfangen
  const fresh = g.busy || (g.cycle === 1 && g.week === 1) ? '' : row(1, 1, g.cycle > 1 ? `Wieder mit ${cycWord(p)} 1 anfangen` : 'Mit Woche 1 neu starten', long ? 'Empfohlen nach so langer Pause' : 'Ganz von vorn');
  // Nach einer Pause steht der leichtere Weg oben: Mehr im Tank heißt leichter
  const tank = (c, w) => (weekRir(p, w, c) || { hi: 2 }).hi, now = cyclePos(p), over = planOver(p), softer = !g.busy && !long && !over && back && tank(now.cycle, now.week) > (rested ? tank(g.cycle + 1, 1) : tank(g.cycle, g.week));
  const on = long && !over && back + fresh ? '' : `<button class="row-btn" type="button" data-act="gap-ok" data-plan="${p.id}"><span><strong>${over ? 'Mit diesem Plan aufhören' : 'Einfach weitermachen'}</strong><small class="muted">${over ? 'Danach kannst du einen neuen erstellen' : `${softer ? 'Empfohlen, dort ist es leichter: ' : ''}${now.cycle > 1 ? `${cycWord(p)} ${now.cycle}, ` : ''}Woche ${now.week}${softer ? '' : ' wie geplant'}`}</small></span>${svgI('chev', 16)}</button>`;
  return `<section class="panel recov">
    <div class="recov-head">${svgI('info', 18)}<h3>${g.busy ? `${g.days} Tage nicht mit diesem Plan trainiert` : `${g.idle} Tage Pause, willkommen zurück`}</h3></div>
    <p class="small">${noLift(p) ? 'Der Plan' : 'Der Zyklus'} läuft nach Kalender weiter. ${g.busy ? 'Damit die Steigerung passt, mach am besten da weiter, wo du aufgehört hast.' : 'Nach einer Pause ist ein sanfter Einstieg besser.'}</p>
    <div class="row-list">
      ${long ? fresh + back + on : softer ? on + back + fresh : back + fresh + on}
    </div>
  </section>`;
}
function recoveryPanel() {
  const { f } = fatigueNow();
  const any = MUSCLES.some((m) => (f[m.id] || 0) >= 1);
  return `<section class="panel">
    <div class="section-head"><h3>Erholung jetzt</h3><span class="small muted">aus deinen letzten Trainings</span></div>
    ${any ? `<div class="rec-chips">${MUSCLES.map((m) => { const st = fatigueState(f[m.id] || 0); return `<span class="rc ${st}"><b>${esc(m.label)}</b><small>${FATIGUE_TXT[st]}</small></span>`; }).join('')}</div>`
      : '<p class="small muted">Alles erholt. Du kannst jeden Trainingstag machen.</p>'}
  </section>`;
}
/* Sätze pro Muskel, die der eigene Plan in einer Woche vorsieht: {Muskel: [wenigste, meiste]}, bei A- und B-Woche beide. Nur Pläne, nach denen gerade trainiert wird.
   Der Zielbereich passt nicht zu jeder Zahl von Tagen: Zweimal pro Woche liegt darunter, sechsmal darüber. Wer seinen Plan schafft, liest deshalb „wie im Plan“ statt „wenig“ oder „viel“ */
function planSets() {
  const out = {};
  usedPlans().filter((p) => !planOver(p)).forEach((p) => {
    const wk = [...new Set(p.days.map((d) => d.week || ''))].filter(Boolean), per = (wk.length ? wk : ['']).map((k) => {
      const c = {}; p.days.filter((d) => !d.week || d.week === k).forEach((d) => d.exercises.forEach((ex) => { if (!ENDURANCE_GROUPS.includes(exGroup(ex.name))) Object.entries(loadOf(ex.name)).forEach(([m, f]) => { c[m] = (c[m] || 0) + (ex.sets || 1) * f; }); })); return c;
    });
    MUSCLES.forEach(({ id }) => { const v = per.map((c) => c[id] || 0), o = out[id] || [0, 0]; out[id] = [o[0] + Math.min(...v), o[1] + Math.max(...v)]; });
  });
  return out;
}
function musclePanel() {
  const off = S.ui.musWeek ? 1 : 0, ws = weekShift(weekStart(Date.now()), -off), own = planSets(); let asPlan = false;
  const { sets, km } = weekLoad(ws), all = setBand(), inWk = S.workouts.filter((w) => weekStart(w.startedAt) === ws), light = inWk.some((w) => w.deload), pulled = inWk.some((w) => (w.exercises || []).some((e) => isStretch(e.name)));
  const max = Math.max(all ? all[1] * 1.25 : 0, 8, ...Object.values(sets));
  const rows = MUSCLES.map((m) => {
    const v = Math.round((sets[m.id] || 0) * 2) / 2, band = bandFor(all, m.id), pl = own[m.id] || [0, 0], calm = inWk.some((w) => w.easy) ? 0.6 : 1; // ruhige Wochen haben weniger Sätze
    let st = '', cls = '';
    if (band) {
      if (v >= band[0] && v <= band[1]) { st = 'im Ziel'; cls = 'ok'; }
      else if (v > 0 && pl[1] > 0 && v >= pl[0] * calm - 0.5 && v <= pl[1] + 1) { st = 'wie im Plan'; cls = 'plan'; asPlan = true; }
      else if (v > band[1]) { st = 'viel'; cls = 'hi'; }
      else if (off) { st = !v && own[m.id] && !pl[1] ? 'nicht im Plan' : v >= band[0] - 2 ? 'knapp drunter' : 'wenig'; cls = 'lo'; }
    }
    return `<div class="mus-row">
      <div class="mus-top"><span>${esc(m.label)}</span><span class="num">${fmt(v)} ${v === 1 ? 'Satz' : 'Sätze'}${st ? ` <em class="${cls}">${st}</em>` : ''}</span></div>
      <div class="mus-track">${band ? `<span class="band" style="left:${(band[0] / max) * 100}%;width:${((band[1] - band[0]) / max) * 100}%"></span>` : ''}<span class="fill ${cls}" style="width:${Math.min(100, (v / max) * 100)}%"></span></div>
    </div>`;
  }).join('');
  return `<section class="panel">
    <div class="section-head"><h3>Sätze pro Muskel</h3><span class="small muted">alle Pläne zusammen</span></div>
    <div class="seg"><button type="button" data-act="mus-week" data-val="0" aria-pressed="${!off}">Diese Woche</button><button type="button" data-act="mus-week" data-val="1" aria-pressed="${!!off}">Letzte Woche</button></div>
    ${Object.keys(sets).length ? `<div class="mus-list">${rows}</div>` : `<p class="small muted">${light ? `${off ? 'Letzte Woche war' : 'Diese Woche ist'} deine leichte Woche. Ihre Sätze zählen hier nicht mit, sie sind zum Erholen da.` : off ? 'Letzte Woche war kein Krafttraining.' : 'Diese Woche ist noch kein Krafttraining eingetragen.'}</p>`}
    <p class="small muted">${all ? `Grüner Bereich: ${all[0]}–${all[1]} harte Sätze pro Woche, für Waden, hintere Schulter und Bauch reichen weniger. Auch mit weniger baust du auf, nur etwas langsamer. ${asPlan ? '„Wie im Plan“ heißt: So viele Sätze sieht dein Plan bei deinen Trainingstagen vor. ' : ''}` : ''}Ein Satz zählt voll für den Hauptmuskel und halb für mitarbeitende Muskeln.${pulled ? ' Dehnen zählt hier nicht mit.' : ''}${light && Object.keys(sets).length ? ' Leichte Trainings (Deload) auch nicht.' : ''}${km ? ` Dazu ${fmt(km, 1)} km Strecke.` : ''}</p>
  </section>`;
}
