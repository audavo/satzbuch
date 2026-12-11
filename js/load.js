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
  adduktoren: { quads: 0.5 },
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
// Einzelne Übungen, die anders arbeiten als ihre Gruppe
const EX_LOAD = {
  'rudergeraet': { ruecken: 0.5, quads: 0.5, bizeps: 0.25 }, 'rudergeraet-hyrox': { ruecken: 0.5, quads: 0.5, bizeps: 0.25 },
  'schwimmen': { schultern: 0.5, hinten: 0.25, ruecken: 0.5 }, 'assault-bike': { quads: 0.5, schultern: 0.25 },
  'enges-bankdruecken': { trizeps: 1, brust: 0.5 }, 'dips': { brust: 1, trizeps: 1 }, 'klimmzuege': { ruecken: 1, bizeps: 0.5, hinten: 0.25 },
  'kreuzheben-langhantel': { hams: 1, po: 1, ruecken: 1 }, 'front-squats': { quads: 1, core: 0.5 }, 'thrusters-kh': { quads: 1, schultern: 1 }
};
const ENDURANCE_GROUPS = ['laufen', 'cardio'];

function loadOf(name) {
  const k = exSlug(name);
  if (EX_LOAD[k]) return EX_LOAD[k];
  const e = catEntry(name);
  if (e && EX_LOAD[exSlug(e.n)]) return EX_LOAD[exSlug(e.n)];
  return GROUP_LOAD[exGroup(name)] || {};
}
// Wie viele "harte Sätze" ein Satz zählt. Laufen und Ausdauergeräte: nach Strecke (für die Erholung),
// sie zählen aber nicht zu den Kraft-Sätzen pro Woche.
function setUnits(s, mode, group) {
  if (mode === 'strecke' && ENDURANCE_GROUPS.includes(group)) {
    const km = (s.dist || 0) / 1000;
    return { fatigue: Math.min(8, km * 0.5 * (s.rpe != null && s.rpe >= 8 ? 1.5 : 1)), sets: 0 };
  }
  if (mode === 'kraft' && !(s.reps || s.weight)) return { fatigue: 0, sets: 0 };
  return s.drop ? { fatigue: 0.5, sets: 0.5 } : { fatigue: 1, sets: 1 }; // Dropsatz zählt halb
}
// Belastung einer gespeicherten Einheit pro Muskel
function workoutLoad(w) {
  const fatigue = {}, sets = {};
  if (w.deload) return { fatigue, sets }; // Deload belastet kaum
  (w.exercises || []).forEach((e) => {
    const mode = e.mode || 'kraft', group = exGroup(e.name), map = loadOf(e.name);
    (e.sets || []).forEach((s) => {
      const u = setUnits(s, mode, group);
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
    const per = mode === 'strecke' && ENDURANCE_GROUPS.includes(group) ? Math.min(8, ((parseDist(ex.reps) || 1000) / 1000) * 0.5) : 1;
    Object.entries(map).forEach(([m, f]) => { d[m] = (d[m] || 0) + (ex.sets || 1) * per * f; });
  });
  return d;
}

/* ---------- Erholung ---------- */
const RECOVERY_H = 72; // nach etwa drei Tagen gilt eine Belastung als abgebaut
const TIRED = 5, RECOVERING = 2.5;
function fatigueNow(now) {
  now = now || Date.now();
  const f = {}, src = {};
  S.workouts.forEach((w) => {
    const end = w.finishedAt || w.startedAt, h = (now - end) / 3600000;
    if (h < 0 || h >= RECOVERY_H) return;
    const k = 1 - h / RECOVERY_H, L = workoutLoad(w).fatigue;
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
  if (!day) return null;
  const { f, src } = fatigueNow(), dem = dayDemand(day);
  const tired = Object.keys(dem).filter((m) => dem[m] >= 3 && fatigueState(f[m] || 0) === 'tired');
  if (!tired.length) return null;
  const score = (d) => { const x = dayDemand(d); return Object.keys(x).reduce((a, m) => a + x[m] * (f[m] || 0), 0); };
  const conflicts = (d) => { const x = dayDemand(d); return Object.keys(x).some((m) => x[m] >= 3 && fatigueState(f[m] || 0) === 'tired'); };
  const base = score(day);
  let best = null;
  S.plans.forEach((p) => p.days.forEach((d) => {
    if (d.id === day.id || !d.exercises.length || conflicts(d)) return;
    // Bei A/B-Wochen nur Tage der aktuellen Woche des eigenen Plans vorschlagen
    if (p.id === plan.id && day.week && d.week && d.week !== day.week) return;
    const s = score(d);
    if (s < base * 0.5 && (!best || s < best.s || (s === best.s && p.id === plan.id && best.p.id !== plan.id))) best = { p, d, s };
  }));
  const from = [...new Set(tired.map((m) => src[m] && src[m].w).filter(Boolean))].slice(0, 2)
    .map((w) => `${relDay(w.startedAt)} „${w.dayName}“`);
  return { tired, from, alt: best };
}

/* ---------- Wochenpensum ---------- */
// Zielbereich harter Sätze pro Muskel und Woche, je nach Erfahrung
const SET_BAND = { anfaenger: [6, 12], leicht: [10, 16], fortgeschritten: [12, 20] };
function setBand() {
  const strength = S.plans.some((p) => p.type === 'bodybuilding' || p.type === 'kraft');
  const mixed = S.plans.some((p) => p.type === 'functional' || p.type === 'hyrox');
  if (!strength && !mixed) return null;
  if (!strength) return SET_BAND.anfaenger;
  return SET_BAND[(S.profile && S.profile.level) || 'leicht'] || SET_BAND.leicht;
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
function gapInfo(p) {
  const last = S.workouts.find((w) => w.planId === p.id);
  if (!last || p.gapAck === last.id) return null;
  const days = Math.floor((Date.now() - last.startedAt) / DAY);
  if (days < GAP_DAYS) return null;
  const busy = S.workouts.some((w) => w.planId !== p.id && Date.now() - w.startedAt < GAP_DAYS * DAY);
  return { last, days, busy, week: last.week || null, cycle: last.cycle || 1 };
}
// Verschiebt den Zyklusstart so, dass heute die gewünschte Woche ist.
function setPlanWeek(p, cycle, week) {
  const n = p.weeks || 6, abs = p.repeat ? (cycle - 1) * n + week : week;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  p.startDate = t.getTime() - (abs - 1) * 7 * DAY;
}

/* ---------- Anzeige ---------- */
function recoveryHint(p, nd) {
  const r = recoveryCheck(p, nd);
  if (!r) return '';
  const names = r.tired.map(muscleLabel), plural = r.tired.length > 1 || MUSCLES.some((m) => m.id === r.tired[0] && m.pl);
  // Übungen des Tages, die die müden Muskeln deutlich treffen
  const hit = nd.exercises.filter((ex) => r.tired.some((m) => (loadOf(ex.name)[m] || 0) >= 0.5)).map((ex) => ex.name);
  const txt = names.length > 1 ? names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1] : names[0];
  return `<section class="panel recov" role="status">
    <div class="recov-head">${svgI('info', 18)}<h3>${esc(txt)} ${plural ? 'sind' : 'ist'} noch müde</h3></div>
    <p class="small">${r.from.length ? 'Noch von ' + esc(r.from.join(' und ')) + '. ' : ''}${r.alt ? 'Heute passt besser:' : hit.length ? `Bei ${esc(hit.slice(0, 3).join(', '))} heute das Gewicht halten, nicht steigern.` : 'Heute das Gewicht halten, nicht steigern.'}</p>
    ${r.alt ? `<button class="row-btn" type="button" data-act="start-day" data-plan="${r.alt.p.id}" data-day="${r.alt.d.id}"><span><strong>${esc(r.alt.d.name)}</strong><small class="muted">${r.alt.p.id !== p.id ? esc(r.alt.p.name) + ' · ' : ''}${esc(r.alt.d.focus || r.alt.d.exercises.slice(0, 3).map((e) => e.name).join(', '))}</small></span>${svgI('play', 16)}</button>
    <p class="small muted">Oder starte ${esc(nd.name)} trotzdem und halte die Gewichte.</p>` : ''}
  </section>`;
}
function gapPanel(p) {
  const g = gapInfo(p);
  if (!g) return '';
  return `<section class="panel recov">
    <div class="recov-head">${svgI('info', 18)}<h3>${g.busy ? `${g.days} Tage nicht mit diesem Plan trainiert` : `${g.days} Tage Pause, willkommen zurück`}</h3></div>
    <p class="small">Der Zyklus läuft nach Kalender weiter. ${g.busy ? 'Damit die Steigerung passt, mach am besten da weiter, wo du aufgehört hast.' : 'Nach einer Pause ist ein sanfter Einstieg besser.'}</p>
    <div class="row-list">
      ${g.week ? `<button class="row-btn" type="button" data-act="gap-week" data-plan="${p.id}" data-cycle="${g.cycle}" data-week="${g.week}"><span><strong>Woche ${g.week} wiederholen</strong><small class="muted">Da, wo du aufgehört hast</small></span>${svgI('chev', 16)}</button>` : ''}
      <button class="row-btn" type="button" data-act="gap-week" data-plan="${p.id}" data-cycle="1" data-week="1"><span><strong>Mit Woche 1 neu starten</strong><small class="muted">Leichtester Einstieg</small></span>${svgI('chev', 16)}</button>
      <button class="row-btn" type="button" data-act="gap-ok" data-plan="${p.id}"><span><strong>Einfach weitermachen</strong><small class="muted">Woche ${planWeek(p)} wie geplant</small></span>${svgI('chev', 16)}</button>
    </div>
  </section>`;
}
function recoveryPanel() {
  const { f } = fatigueNow();
  const any = MUSCLES.some((m) => (f[m.id] || 0) >= 1);
  return `<section class="panel">
    <div class="section-head"><h3>Erholung jetzt</h3><span class="small muted">aus den letzten 3 Tagen</span></div>
    ${any ? `<div class="rec-chips">${MUSCLES.map((m) => { const st = fatigueState(f[m.id] || 0); return `<span class="rc ${st}"><b>${esc(m.label)}</b><small>${FATIGUE_TXT[st]}</small></span>`; }).join('')}</div>`
      : '<p class="small muted">Alles erholt. Du kannst jeden Trainingstag machen.</p>'}
  </section>`;
}
function musclePanel() {
  const off = S.ui.musWeek ? 1 : 0, ws = weekStart(Date.now()) - off * 7 * DAY;
  const { sets, km } = weekLoad(ws), band = setBand();
  const max = Math.max(band ? band[1] * 1.25 : 0, 8, ...Object.values(sets));
  const rows = MUSCLES.map((m) => {
    const v = Math.round((sets[m.id] || 0) * 2) / 2;
    let st = '', cls = '';
    if (band) {
      if (v > band[1]) { st = 'viel'; cls = 'hi'; }
      else if (v >= band[0]) { st = 'im Ziel'; cls = 'ok'; }
      else if (off) { st = 'zu wenig'; cls = 'lo'; }
    }
    return `<div class="mus-row">
      <div class="mus-top"><span>${esc(m.label)}</span><span class="num">${fmt(v)} ${v === 1 ? 'Satz' : 'Sätze'}${st ? ` <em class="${cls}">${st}</em>` : ''}</span></div>
      <div class="mus-track">${band ? `<span class="band" style="left:${(band[0] / max) * 100}%;width:${((band[1] - band[0]) / max) * 100}%"></span>` : ''}<span class="fill ${cls}" style="width:${Math.min(100, (v / max) * 100)}%"></span></div>
    </div>`;
  }).join('');
  return `<section class="panel">
    <div class="section-head"><h3>Sätze pro Muskel</h3><span class="small muted">alle Pläne zusammen</span></div>
    <div class="seg"><button type="button" data-act="mus-week" data-val="0" aria-pressed="${!off}">Diese Woche</button><button type="button" data-act="mus-week" data-val="1" aria-pressed="${!!off}">Letzte Woche</button></div>
    ${Object.keys(sets).length ? `<div class="mus-list">${rows}</div>` : `<p class="small muted">${off ? 'Letzte Woche' : 'Diese Woche'} ist noch kein Krafttraining eingetragen.</p>`}
    <p class="small muted">${band ? `Grüner Bereich: ${band[0]}–${band[1]} harte Sätze pro Woche. ` : ''}Ein Satz zählt voll für den Hauptmuskel und halb für mitarbeitende Muskeln.${km ? ` Dazu ${fmt(km, 1)} km Strecke.` : ''}</p>
  </section>`;
}
