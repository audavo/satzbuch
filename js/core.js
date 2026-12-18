/* Satzbuch core: helpers, reference data, state, storage, Claude chat bridge, exercise catalog.
   The app is split into classic scripts (core, training, nutrition, main) that share top-level names. */
'use strict';

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const num = (v) => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = (n, d = 1) => (n == null || !isFinite(n) ? '' : Number(n).toLocaleString('de-DE', { maximumFractionDigits: d }));
const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
const str = (v) => (v == null ? '' : String(v).trim());
const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const clampNum = (v, lo, hi, d) => { const n = Number(String(v).replace(',', '.')); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 864e5;
const r1 = (x) => Math.round(x * 10) / 10;
const dateShort = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const weekday = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'short' });
function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function isoWeek(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7); }
function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function keyToDate(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function shiftKey(k, n) { const d = keyToDate(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); }
const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);
const labelOf = (list, id) => (list.find((x) => x.id === id) || {}).label || id;

/* reps text like "8-10" → {lo, hi}; time or distance texts → null */
function parseRange(reps) {
  const s = str(reps);
  if (/\d\s*(s|sek|sec|min|m|km)\b/i.test(s) || /\d:\d\d/.test(s)) return null;
  const m = s.match(/(\d+)\s*[-–—]\s*(\d+)/);
  if (m) return { lo: +m[1], hi: +m[2] };
  const one = s.match(/^(\d+)/);
  return one ? { lo: +one[1], hi: +one[1] } : null;
}
/* "1:30", "90", "45 s", "2 min" → seconds. Plain numbers count as seconds, or minutes when plainAs === 'min'. */
function parseDur(v, plainAs) {
  const s = str(v).toLowerCase().replace(',', '.');
  if (!s) return null;
  const parts = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (parts) return parts[3] != null ? +parts[1] * 3600 + +parts[2] * 60 + +parts[3] : +parts[1] * 60 + +parts[2];
  const n = parseFloat(s); if (!isFinite(n) || n < 0) return null;
  if (/min/.test(s)) return Math.round(n * 60);
  if (/\bh\b|std/.test(s)) return Math.round(n * 3600);
  if (/s|sek/.test(s)) return Math.round(n);
  const ms = s.match(/^(\d+)\.(\d{2})$/); // "4,32" typed on the number pad means 4:32
  if (ms && +ms[2] < 60) return +ms[1] * 60 + +ms[2];
  return Math.round(plainAs === 'min' ? n * 60 : n);
}
function parseRangeSec(reps) {
  const s = str(reps).toLowerCase().replace(',', '.');
  const unit = /min/.test(s) ? 60 : 1;
  const m = s.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*(s|sek|sec|min)/);
  if (m) return { lo: Math.round(+m[1] * unit), hi: Math.round(+m[2] * unit) };
  const one = s.match(/(\d+(?:\.\d+)?)\s*(s|sek|sec|min)\b/);
  if (one) { const v = Math.round(+one[1] * unit); return { lo: v, hi: v }; }
  const t = s.match(/(\d+:\d\d)/); if (t) { const v = parseDur(t[1]); return { lo: v, hi: v }; }
  return null;
}
/* "1000 m", "5 km", "5000" → meters */
function parseDist(v, plainKm) {
  const s = str(v).toLowerCase().replace(',', '.');
  if (!s) return null;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(km|m)\b/);
  if (m) return Math.round(+m[1] * (m[2] === 'km' ? 1000 : 1));
  const n = parseFloat(s);
  // Im km-Feld ist "5" gemeint als 5 km; große Zahlen sind trotzdem Meter
  return isFinite(n) && n > 0 ? Math.round(plainKm && n < 200 ? n * 1000 : n) : null;
}
const targetKm = (reps) => /\d\s*km\b/i.test(str(reps));
const fmtDur = (sec) => (sec == null ? '' : sec < 60 ? `${Math.round(sec)} s` : fmtTime(sec));
const fmtDist = (m) => (m == null ? '' : m >= 1000 ? `${fmt(m / 1000, 2)} km` : `${fmt(m, 0)} m`);
const fmtPace = (secPerKm) => (secPerKm ? fmtTime(secPerKm) + ' /km' : '');

const ICON = {
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.9-3.9 3.7-5.8 7.2-5.8s6.3 1.900 7.2 5.800"/></svg>',
  set: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  barcode: '<svg viewBox="0 0 24 24"><path d="M4 5v14M7 5v14M10.5 5v14M13 5v14M16.5 5v14M20 5v14"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
  dumb: '<svg viewBox="0 0 24 24"><path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/></svg>',
  apple: '<svg viewBox="0 0 24 24"><path d="M12 7.5c0-2.2 1.2-3.8 3.2-4.5"/><path d="M12 8.2c-1.2-.8-2.6-1.2-4-1.2C5.3 7 4 9.6 4 12.6 4 16.8 6.9 21 9.6 21c1.1 0 1.5-.5 2.4-.5s1.3.5 2.4.5c2.7 0 5.6-4.2 5.6-8.4C20 9.6 18.7 7 16 7c-1.4 0-2.8.4-4 1.2z"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="M4 19h16M6 15l4-4 3 3 5-6"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>',
  body: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.500" r="2.500"/><path d="M6 10.500h12M9.500 10.500v10M14.500 10.500v10M9.500 15h5"/></svg>',
  bars: '<svg viewBox="0 0 24 24"><path d="M5 19v-7M12 19V5M19 19v-10"/></svg>',
  pulse: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2.500-6 4 12 2.500-6h5"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg>'
};
const svgI = (name, size) => ICON[name].replace('<svg', `<svg width="${size || 16}" height="${size || 16}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`);

/* ---------- reference data ---------- */
const TYPES = [
  { id: 'bodybuilding', label: 'Bodybuilding', hint: 'Muskeln aufbauen und formen', goals: [
    { id: 'muskel', label: 'Muskelaufbau', hint: 'Mehr Muskelmasse' }, { id: 'definition', label: 'Definition', hint: 'Fett verlieren, Muskeln halten' }, { id: 'form', label: 'Körper formen', hint: 'Straffer, bessere Proportionen' }] },
  { id: 'kraft', label: 'Kraft', hint: 'Schwerer heben, Grundübungen', goals: [
    { id: 'maxkraft', label: 'Maximalkraft', hint: 'Mehr Gewicht bei den Grundübungen' }, { id: 'powerlifting', label: 'Powerlifting', hint: 'Kniebeuge, Bankdrücken, Kreuzheben' }, { id: 'allkraft', label: 'Allgemeine Kraft', hint: 'Stark und belastbar im Alltag' }] },
  { id: 'hyrox', label: 'Hyrox', hint: 'Laufen plus 8 Stationen', goals: [
    { id: 'finish', label: 'Ersten Hyrox schaffen', hint: 'Gut ins Ziel kommen' }, { id: 'zeit', label: 'Zeit verbessern', hint: 'Schneller ins Ziel' }, { id: 'doubles', label: 'Doubles oder Staffel', hint: 'Mit Partner oder Team' }] },
  { id: 'ausdauer', label: 'Ausdauer', hint: 'Laufen, Rad, Rudern, Schwimmen', goals: [
    { id: 'grundlage', label: 'Grundlagenausdauer', hint: 'Länger durchhalten' }, { id: 'k5', label: '5 km', hint: 'Schaffen oder schneller laufen' }, { id: 'k10', label: '10 km', hint: 'Schaffen oder schneller laufen' }, { id: 'hm', label: 'Halbmarathon', hint: '21,1 km' }, { id: 'abnehmen', label: 'Abnehmen', hint: 'Fett verbrennen' }] },
  { id: 'functional', label: 'Functional', hint: 'Zirkel, Kraftausdauer, Crossfit-Stil', goals: [
    { id: 'fit', label: 'Allgemeine Fitness', hint: 'Fit und leistungsfähig' }, { id: 'kraftausdauer', label: 'Kraftausdauer', hint: 'Lange durchziehen können' }, { id: 'abnehmen', label: 'Fett verlieren', hint: 'Viel Bewegung, viel Verbrauch' }] },
  { id: 'mobility', label: 'Mobilität', hint: 'Beweglichkeit und Haltung', goals: [
    { id: 'beweglich', label: 'Beweglicher werden', hint: 'Mehr Bewegungsumfang' }, { id: 'ruecken', label: 'Rücken & Haltung', hint: 'Weniger Verspannungen' }, { id: 'regeneration', label: 'Regeneration', hint: 'Ergänzung zum Training' }] }
];
const typeOf = (id) => TYPES.find((t) => t.id === id) || TYPES[0];
const LEVELS = [
  { id: 'anfaenger', label: 'Anfänger', hint: 'unter 1 Jahr' },
  { id: 'leicht', label: 'Leicht fortgeschritten', hint: '1 bis 2 Jahre' },
  { id: 'fortgeschritten', label: 'Fortgeschritten', hint: 'über 2 Jahre' }
];
const EQUIP = [
  { id: 'gym', label: 'Fitnessstudio' },
  { id: 'gym-hyrox', label: 'Gym mit Hyrox-Geräten' },
  { id: 'home-rack', label: 'Zuhause mit Langhantel' },
  { id: 'home-db', label: 'Zuhause mit Kurzhanteln' },
  { id: 'bodyweight', label: 'Ohne Geräte' }
];
const SPORTS = ['Laufen', 'Radfahren', 'Rudern', 'Schwimmen'];
const FOCUS = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Bauch & Core', 'Beine', 'Po', 'Haltung'];
const MODES = [
  { id: 'kraft', label: 'Gewicht × Wdh.', target: 'Wdh.' },
  { id: 'zeit', label: 'Auf Zeit', target: 'Dauer' },
  { id: 'strecke', label: 'Strecke + Zeit', target: 'Strecke' }
];
const RPE_OPTS = ['', '5', '6', '7', '8', '9', '10'];

/* ---------- state ---------- */
const S = {
  profile: null, plans: [], sel: null, workouts: [], active: null,
  nut: { days: {}, foods: {}, goals: null },
  exinfo: {}, exnotes: {}, exset: {}, body: [], me: {},
  view: 'training',
  form: { type: 'bodybuilding', goal: 'muskel', level: 'leicht', days: '3', minutes: '60', equipment: 'gym', focus: [], sports: ['Laufen'], ab: false, event: '', limits: '', notes: '', importText: '' },
  ui: { tab: 'new', edit: false, confirm: null, openHist: null, openDays: {}, progEx: null, newEx: '', nutDate: dayKey(Date.now()), nutView: 'tag', nutWeek: weekStart(Date.now()), nutMonth: null, nutAdd: null, goalEdit: false, goalDraft: null, foodQuery: '' },
  gen: null
};
const curPlan = () => S.plans.find((p) => p.id === S.sel) || S.plans[0] || null;
const planById = (id) => S.plans.find((p) => p.id === id) || null;
let restT = null; // {end, total, label}

/* ---------- storage: everything stays on this device ---------- */
const LS_KEY = 'satzbuch.v1';
const DATA_REV = 1; // Stand der gespeicherten Daten, siehe migrateData()
function dataPayload() { return { rev: DATA_REV, profile: S.profile, plans: S.plans, sel: S.sel, workouts: S.workouts, active: S.active, nut: S.nut, exinfo: S.exinfo, exnotes: S.exnotes, exset: S.exset, body: S.body, me: S.me }; }
function lsRead() { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; } }
function lsWrite() { try { localStorage.setItem(LS_KEY, JSON.stringify(dataPayload())); } catch (e) { /* storage blocked */ } }
let saveTimer = null;
function save() { clearTimeout(saveTimer); lsWrite(); }
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(lsWrite, 600); }
function fixPlan(p) {
  if (!p || !Array.isArray(p.days)) return null;
  p.id = p.id || uid();
  if (!TYPES.some((t) => t.id === p.type)) p.type = 'bodybuilding';
  p.days.forEach((d) => { d.id = d.id || uid(); d.exercises = (d.exercises || []).map((ex) => { ex.id = ex.id || uid(); if (!MODES.some((m) => m.id === ex.mode)) ex.mode = detectMode(ex.name, ex.reps); return ex; }); });
  return p;
}
/* Läuft genau einmal pro Datenbestand (auch bei alten Backups), danach steht rev in den Daten.
   Bis 2.2.1 wurde "5" im km-Feld als 5 m gespeichert: auf km korrigieren, aber nur Einheiten aus dieser Zeit.
   Bis 2.6.0 lief das bei jedem Start und machte aus echten 100 m 100 km: an der unmöglichen Pace erkennen und zurückrechnen. */
const KM_FIX_UNTIL = new Date(2026, 11, 4).getTime();
function migrateData(workouts) {
  workouts.forEach((w) => (w.exercises || []).forEach((e) => {
    if (e.mode !== 'strecke' || !e.target || !targetKm(e.target.reps)) return;
    (e.sets || []).forEach((x) => {
      if (x.dist > 0 && x.dist < 200 && w.startedAt < KM_FIX_UNTIL) x.dist = Math.round(x.dist * 1000);
      else if (x.dist >= 20000 && x.dist < 200000 && x.sec > 0 && x.sec / (x.dist / 1000) < 5) x.dist = Math.round(x.dist / 1000);
    });
  }));
}
function applyData(d) {
  if (!d) return;
  S.profile = d.profile || null;
  const plans = Array.isArray(d.plans) ? d.plans : d.plan ? [d.plan] : [];
  S.plans = plans.map(fixPlan).filter(Boolean);
  S.sel = d.sel && S.plans.some((p) => p.id === d.sel) ? d.sel : (S.plans[0] ? S.plans[0].id : null);
  S.active = d.active || null;
  S.nut = { days: (d.nut && d.nut.days) || {}, foods: (d.nut && d.nut.foods) || {}, goals: (d.nut && d.nut.goals) || null };
  S.exinfo = d.exinfo && typeof d.exinfo === 'object' ? d.exinfo : {};
  S.exnotes = d.exnotes && typeof d.exnotes === 'object' ? d.exnotes : {};
  S.exset = d.exset && typeof d.exset === 'object' ? d.exset : {};
  S.workouts = Array.isArray(d.workouts) ? d.workouts.slice() : [];
  if (!(d.rev >= 1)) migrateData(S.workouts);
  sortWorkouts();
  S.body = Array.isArray(d.body) ? d.body.filter((e) => e && e.at).slice() : [];
  S.body.sort((a, b) => b.at - a.at);
  S.me = d.me && typeof d.me === 'object' ? d.me : {};
}
function sortWorkouts() { S.workouts.sort((a, b) => b.startedAt - a.startedAt); }

/* ---------- Claude chat bridge: prompts go through the user's own Claude chat ---------- */
const CLAUDE_URL = 'https://claude.ai/new';
let bridgeJob = null;
function bridgeMeta(p, photo) {
  if (/^Wandle den folgenden Trainingsplan/.test(p)) return ['Plan einlesen', ''];
  if (/Erstelle einen individuellen Trainingsplan|bereits einen Trainingsplan erstellt/.test(p)) return ['Plan prüfen', ''];
  if (/Alternativen zur Übung/.test(p)) return ['Alternativen finden', ''];
  if (/Strichcode/.test(p)) return ['Barcode lesen', 'Füge in Claude zuerst ein Foto des Barcodes hinzu, dann den Text.'];
  if (/Nährwerttabelle/.test(p)) return ['Nährwerttabelle lesen', 'Fotografiere in Claude die Nährwerttabelle (über das Plus- bzw. Kamera-Symbol) und schick das Foto zusammen mit dem Text.'];
  if (/Schätze die Nährwerte/.test(p)) return ['Nährwerte schätzen', photo ? 'Füge in Claude ein Foto deines Essens hinzu und schick es zusammen mit dem Text.' : ''];
  if (/Erkläre die Übung/.test(p)) return ['Übung erklären', ''];
  if (/mein Coach/.test(p)) return ['Feedback holen', ''];
  return ['Claude fragen', photo ? 'Füge in Claude das passende Foto hinzu.' : ''];
}
const AI = {
  json(prompt, opts) {
    opts = opts || {};
    if (opts.signal && opts.signal.aborted) return Promise.reject({ code: 'cancelled' });
    if (bridgeJob) closeBridge();
    const photo = !!opts.images;
    const [title, hint] = bridgeMeta(prompt, photo);
    return new Promise((resolve, reject) => {
      const job = { title, hint, photo, prompt: prompt + '\n\nGib die Antwort nur als JSON in einem einzigen Code-Block aus, ohne weitere Erklärung.', resolve, reject, error: null, copied: false, answer: '' };
      bridgeJob = job;
      if (opts.signal) opts.signal.addEventListener('abort', () => { if (bridgeJob === job) closeBridge(); });
      renderBridge();
    });
  }
};
function closeBridge() { const j = bridgeJob; bridgeJob = null; renderBridge(); if (j) j.reject({ code: 'cancelled' }); }
function parseLoose(t) {
  t = String(t || '').trim(); if (!t) return null;
  const tryP = (s) => { try { return JSON.parse(s); } catch (e) { return undefined; } };
  let v = tryP(t); if (v !== undefined) return v;
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) { v = tryP(fence[1].trim()); if (v !== undefined) return v; }
  const i = t.search(/[[{]/), j = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (i >= 0 && j > i) { v = tryP(t.slice(i, j + 1)); if (v !== undefined) return v; }
  const fixed = t.replace(/[“”„]/g, '"');
  return fixed !== t ? parseLoose(fixed) : null;
}
const SHEETS = ['#sheet', '#bridge', '#datasheet', '#entrysheet'];
function syncSheetLock() { const open = SHEETS.some((s) => { const el = $(s); return el && !el.hidden; }); document.body.classList.toggle('sheet-open', open); }
function sheetHead(eyebrow, title, closeAct, id) {
  return `<div class="sheet-head"><div><p class="eyebrow">${eyebrow}</p><h2 id="${id}">${title}</h2></div>
    <button class="icon-btn" type="button" data-act="${closeAct}" aria-label="Schließen" id="${id}-close">${ICON.x}</button></div>`;
}
function renderBridge() {
  const el = $('#bridge'), j = bridgeJob;
  if (!j) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); return; }
  el.hidden = false; syncSheetLock();
  el.innerHTML = `<div class="sheet-backdrop" data-act="bridge-cancel"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="bridge-title">
      ${sheetHead('Über deinen Claude-Chat', esc(j.title), 'bridge-cancel', 'bridge-title')}
      <div class="sheet-body">
        <div class="bridge-step"><h4><span>1</span>Text an Claude schicken</h4>
          ${j.hint ? `<p class="small">${esc(j.hint)}</p>` : ''}
          <a class="btn primary" href="${CLAUDE_URL}" target="_blank" rel="noopener" data-act="bridge-copy">Text kopieren und Claude öffnen</a>
          ${j.copied ? '<p class="copied">Kopiert. In Claude einfügen und abschicken.</p>' : '<p class="small muted">Der Text kommt in die Zwischenablage. In Claude einfügen und abschicken.</p>'}
          <details><summary>Text anzeigen</summary><textarea readonly id="bridge-prompt" aria-label="Text für Claude">${esc(j.prompt)}</textarea></details>
        </div>
        <div class="bridge-step"><h4><span>2</span>Antwort hier einfügen</h4>
          <p class="small muted">Kopiere Claudes Antwort (am einfachsten über das Kopieren-Symbol am Code-Block) und füge sie hier ein.</p>
          <textarea id="bridge-answer" placeholder="Antwort von Claude …" data-bind="bridge">${esc(j.answer)}</textarea>
          ${j.error ? `<p class="err">${esc(j.error)}</p>` : ''}
          <div class="btn-row"><button class="btn" type="button" data-act="bridge-paste">Einfügen</button><button class="btn primary" type="button" data-act="bridge-apply">Übernehmen</button></div>
        </div>
      </div>
    </div>`;
}
function aiErr(e) {
  const c = e && e.code;
  if (c === 'cancelled') return null;
  if (!c && e && e.message) return e.message;
  return 'Das hat nicht geklappt. Versuch es noch einmal.';
}

/* ---------- exercise catalog, guides, modes ---------- */
function exSlug(name) {
  return String(name || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'uebung';
}
const CAT = window.SATZ_CATALOG || { groups: {}, exercises: [], rules: [] };
const CAT_BY = {};
CAT.exercises.forEach((e) => [e.n].concat(e.a || []).forEach((n) => { const k = exSlug(n); if (!CAT_BY[k]) CAT_BY[k] = e; }));
const GUIDES = {};
(window.SATZ_GUIDES || []).forEach((g) => { GUIDES[exSlug(g.name)] = g; (g.aliases || []).forEach((al) => { GUIDES[exSlug(al)] = g; }); });
const plainName = (name) => String(name || '').replace(/\(([^)]*)\)/g, ' $1 ').replace(/\bkurzhantel\b/gi, 'KH').replace(/\blanghantel\b/gi, '');
function catEntry(name) {
  return CAT_BY[exSlug(name)] || CAT_BY[exSlug(plainName(name))] || CAT_BY[exSlug(String(name || '').replace(/\(.*?\)/g, ''))] || null;
}
function exGroup(name) {
  const e = catEntry(name); if (e) return e.g;
  const k = exSlug(name), r = CAT.rules.find(([re]) => re.test(k));
  return r ? r[1] : null;
}
function guideFor(name) {
  const k = exSlug(name);
  if (S.exinfo[k]) return S.exinfo[k];
  if (GUIDES[k]) return GUIDES[k];
  const e = catEntry(name);
  return e ? GUIDES[exSlug(e.n)] || [e.n].concat(e.a || []).map((n) => GUIDES[exSlug(n)]).find(Boolean) || null : null;
}
function catAlternatives(name) {
  const g = exGroup(name); if (!g) return [];
  const self = exSlug(name), selfE = catEntry(name), seen = new Set([self]);
  const fresh = (e) => { const k = exSlug(e.n); if (e === selfE || seen.has(k)) return false; seen.add(k); return true; };
  const own = CAT.exercises.filter((e) => e.g === g).filter(fresh);
  const more = ((CAT.groups[g] || {}).alt || []).flatMap((ag) => CAT.exercises.filter((e) => e.g === ag)).filter(fresh);
  return own.concat(more).slice(0, 9).map((e) => ({ name: e.n, why: e.t || '' }));
}
/* Übungssuche beim Tippen: findet "Bank" in Bankdrücken, Flachbank KH, Schrägbankdrücken … */
const EQ_LABEL = { lh: 'Langhantel', kh: 'Kurzhantel', kg: 'Eigengewicht', gym: 'Gerät oder Kabel', frei: 'Ohne Gerät', hyrox: 'Hyrox' };
const EQ_SYN = { lh: ['lh', 'langhantel'], kh: ['kh', 'kurzhantel'], kabel: ['kabel', 'seil'] };
const normQ = (v) => exSlug(v).replace(/-/g, ' ');
function exSearch(q, limit) {
  const toks = normQ(q).split(' ').filter(Boolean);
  if (!toks.length || (toks.length === 1 && toks[0].length < 2)) return [];
  const hasTok = (txt, eq, t) => txt.includes(t) || (EQ_SYN[t] || []).some((y) => txt.includes(y)) || (EQ_SYN[eq] && EQ_SYN[eq].includes(t));
  const score = (names, eq) => {
    let best = 0;
    names.forEach((n, ai) => {
      const txt = normQ(n);
      if (!toks.every((t) => hasTok(txt, eq, t))) return;
      const sc = (txt.startsWith(toks[0]) ? 4 : txt.split(' ').some((w) => w.startsWith(toks[0])) ? 3 : 2) - (ai ? 0.5 : 0);
      best = Math.max(best, sc);
    });
    return best;
  };
  const out = [];
  CAT.exercises.forEach((e) => { const sc = score([e.n].concat(e.a || []), e.e); if (sc) out.push({ name: e.n, hint: [EQ_LABEL[e.e], (CAT.groups[e.g] || {}).label].filter(Boolean).join(' · '), sc }); });
  // eigene Übungen aus Plänen und Verlauf, die nicht im Katalog stehen
  const own = new Set();
  S.plans.forEach((p) => p.days.forEach((d) => d.exercises.forEach((x) => own.add(x.name))));
  S.workouts.slice(0, 200).forEach((w) => (w.exercises || []).forEach((x) => own.add(x.name)));
  own.forEach((n) => { if (!n || catEntry(n)) return; const sc = score([n], null); if (sc) out.push({ name: n, hint: 'Eigene Übung', sc: sc + 0.25 }); });
  return out.sort((a, b) => b.sc - a.sc || a.name.length - b.name.length || a.name.localeCompare(b.name, 'de')).slice(0, limit || 6);
}
/* Supersätze: aufeinanderfolgende Übungen, bei denen die vorige "ss" hat, bilden eine Gruppe (A1, A2, …) */
function ssInfo(list) {
  const info = list.map(() => null); let g = 0;
  for (let i = 0; i < list.length - 1; i++) {
    if (!list[i].ss || (i > 0 && list[i - 1].ss)) continue;
    let j = i; while (j + 1 < list.length && list[j].ss) j++;
    const L = String.fromCharCode(65 + (g++ % 26));
    for (let k = i; k <= j; k++) info[k] = { tag: L + (k - i + 1), start: i, end: j, first: k === i, last: k === j };
  }
  return info;
}
function detectMode(name, reps) {
  const e = catEntry(name), grp = CAT.groups[e ? e.g : exGroup(name)] || {};
  if (e && e.m) return e.m;
  const cm = grp.m || null;
  if (cm === 'strecke') return 'strecke';
  const r = str(reps).toLowerCase();
  if (/\d\s*(km|m)\b/.test(r)) return 'strecke';
  if (/\d\s*(s|sek|sec|min)\b/.test(r) || /\d:\d\d/.test(r)) return 'zeit';
  return cm || 'kraft';
}
const DEFAULT_TARGET = { kraft: '10-12', zeit: '45 s', strecke: '1000 m' };
const modeOf = (ex) => (ex && MODES.some((m) => m.id === ex.mode) ? ex.mode : detectMode(ex && ex.name, ex && ex.reps));
/* Gewichtsschritte: was an Gerät oder Hantel wirklich geht. Eigene Einstellung > aus Einträgen gelernt > nach Gerät */
const STEP_EQ = { lh: 2.5, kh: 2, gym: 2.5, kg: 2.5, frei: 2.5, hyrox: 2.5 };
const STEPS = [5, 2.5, 2, 1.25, 1];
function stepAuto(name) {
  const e = catEntry(name), base = STEP_EQ[e && e.e] || 2.5, key = String(name || '').trim().toLowerCase(), ws = new Set();
  for (const w of S.workouts.slice(0, 80)) (w.exercises || []).forEach((x) => { if (String(x.name || '').trim().toLowerCase() === key) x.sets.forEach((st) => { if (st.weight > 0 && !st.drop) ws.add(st.weight); }); });
  if (ws.size < 3) return base;
  const fits = (stp) => [...ws].every((v) => Math.abs(v / stp - Math.round(v / stp)) < 1e-6);
  return STEPS.find(fits) || 1;
}
const stepFor = (name) => { const o = S.exset[exSlug(name)]; return o && o.step > 0 ? o.step : stepAuto(name); };
const roundStep = (x, stp) => Math.max(stp, Math.round(x / stp + 1e-9) * stp);
const noteOf = (name) => { const n = S.exnotes[exSlug(name)]; return n && n.text ? n.text : ''; };
