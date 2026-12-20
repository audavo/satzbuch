/* Satzbuch core: helpers, reference data, state, storage, Claude chat bridge, exercise catalog.
   The app is split into classic scripts (core, training, nutrition, main) that share top-level names. */
'use strict';

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
/* "1.250" ist in deutschen Eingaben ein Tausenderpunkt, so schreibt auch fmt() die Werte in die Felder */
const THOUSANDS = /^\s*-?[1-9]\d{0,2}(\.\d{3})+(?!\d)/;
const num = (v) => { if (v === '' || v == null) return null; if (typeof v === 'string' && THOUSANDS.test(v)) v = v.replace(/\./g, ''); const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const numApi = (v) => num(typeof v === 'string' && isFinite(Number(v)) && v.trim() ? Number(v) : v); // fremde Daten: Punkt ist immer ein Komma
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
const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 30) / 30) : 0);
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
  home: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M4.5 11.2a2 2 0 0 1 .7-1.5l5.5-4.7a2 2 0 0 1 2.6 0l5.5 4.7a2 2 0 0 1 .7 1.5v6.6a2.2 2.2 0 0 1-2.2 2.2H6.7a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M9.7 20v-3.7a2.3 2.3 0 0 1 4.6 0V20"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="12" cy="8" r="3.7"/><path class="ic-t" d="M4.8 20.2c.5-3.7 3.4-5.9 7.2-5.9s6.7 2.2 7.2 5.9z"/></svg>',
  set: '<svg viewBox="0 0 24 24"><path d="M4 7.5h8.6M17.4 7.5H20M4 16.5h2.6M11.4 16.5H20"/><circle class="ic-t" cx="15" cy="7.5" r="2.4"/><circle class="ic-t" cx="9" cy="16.5" r="2.4"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M6.5 7l.8 11a2.2 2.2 0 0 0 2.2 2h5a2.2 2.2 0 0 0 2.2-2l.8-11z"/><path d="M4.5 7h15M9.3 7V5.6A1.6 1.6 0 0 1 10.9 4h2.2a1.6 1.6 0 0 1 1.6 1.6V7"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  barcode: '<svg viewBox="0 0 24 24"><path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H8M16 4h1.5A2.5 2.5 0 0 1 20 6.5V8M20 16v1.5a2.5 2.5 0 0 1-2.5 2.5H16M8 20H6.5A2.5 2.5 0 0 1 4 17.5V16M8 8.5v7M10.7 8.5v7M13.3 8.5v7M16 8.5v7"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M3.5 9.7A2.5 2.5 0 0 1 6 7.2h1.5l1.2-1.9a1.8 1.8 0 0 1 1.5-.8h3.6a1.8 1.8 0 0 1 1.5.8l1.2 1.9H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M4.5 19.5l.9-4L15.6 5.3a2.2 2.2 0 0 1 3.1 3.1L8.5 18.6z"/><path d="M13.7 7.2l3.1 3.1"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8.5 6.5v11a1 1 0 0 0 1.5.9l8.7-5.5a1 1 0 0 0 0-1.8L10 5.6a1 1 0 0 0-1.5.9z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><path class="ic-a" d="M4 10V8.2A3.2 3.2 0 0 1 7.2 5h9.6A3.2 3.2 0 0 1 20 8.2V10z"/><rect x="4" y="5" width="16" height="15.5" rx="3.2"/><path d="M4 10h16M8.3 3v3.6M15.7 3v3.6"/><circle class="ic-f" cx="15.4" cy="15.5" r="1"/></svg>',
  dumb: '<svg viewBox="0 0 24 24"><rect class="ic-t" x="5.2" y="6" width="3.6" height="12" rx="1.5"/><rect class="ic-t" x="15.2" y="6" width="3.6" height="12" rx="1.5"/><path d="M2.6 10.2v3.6M21.4 10.2v3.6M8.8 12h6.4"/></svg>',
  apple: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M12 8.7c-1.1-.8-2.4-1.2-3.7-1.2-2.6 0-4.2 2.2-4.2 5.2 0 4.1 2.7 8.3 5.3 8.3 1.1 0 1.6-.5 2.6-.5s1.5.5 2.6.5c2.6 0 5.3-4.2 5.3-8.3 0-3-1.6-5.2-4.2-5.2-1.3 0-2.6.4-3.7 1.2z"/><path class="ic-f" d="M12.2 6.3c-.1-2.2 1.3-3.9 3.6-4.1.1 2.3-1.3 4-3.6 4.1z"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path class="ic-a" d="M4 15.8l4.6-4.6 3.7 3.2 7.5-8V20H4z"/><path d="M4 15.8l4.6-4.6 3.7 3.2 7.5-8M15.6 6.2h4.3v4.3M4 20h16"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M9 4.7H7.8A2.8 2.8 0 0 0 5 7.5v10.7A2.8 2.8 0 0 0 7.8 21h8.4a2.8 2.8 0 0 0 2.8-2.8V7.5a2.8 2.8 0 0 0-2.8-2.8H15"/><rect x="9" y="3" width="6" height="3.4" rx="1.5"/><path d="M8.8 11.5h6.4M8.8 15.5h4"/></svg>',
  body: '<svg viewBox="0 0 24 24"><rect class="ic-t" x="4" y="4" width="16" height="16" rx="4.6"/><path d="M7.4 12a4.6 4.6 0 0 1 9.2 0zM12 12l1.7-2.5"/></svg>',
  bars: '<svg viewBox="0 0 24 24"><rect class="ic-t" x="3.8" y="12" width="4" height="8" rx="1.5"/><rect class="ic-t" x="10" y="4" width="4" height="16" rx="1.5"/><rect class="ic-t" x="16.2" y="8.5" width="4" height="11.5" rx="1.5"/></svg>',
  pulse: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M12 20.2s-8-4.5-8-10.6a4.4 4.4 0 0 1 8-2.5 4.4 4.4 0 0 1 8 2.5c0 6.1-8 10.6-8 10.6z"/><path d="M7.3 12.4h2.2l1.5-2.7 2 4.6 1.3-1.9h2.4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M12 6.6C10.2 5.2 7.6 4.6 4.6 4.7a1 1 0 0 0-1 1v11.6a1 1 0 0 0 1 1c3-.1 5.6.5 7.4 1.9 1.8-1.4 4.4-2 7.4-1.9a1 1 0 0 0 1-1V5.7a1 1 0 0 0-1-1c-3-.1-5.6.5-7.4 1.9z"/><path d="M12 6.6v13.6"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M12 4.4c-4.8 0-8.4 3-8.4 7 0 2.2 1.1 4.1 2.9 5.4L6 20.2l3.9-1.9c.7.1 1.4.2 2.1.2 4.8 0 8.4-3 8.4-7.1 0-4-3.6-7-8.4-7z"/><path d="M8.6 11.5v.1M12 11.5v.1M15.4 11.5v.1"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="12" cy="12" r="8.8"/><path d="M12 11.2v5M12 7.8v.1"/></svg>'
};
// Große Symbole bekommen eine feinere Linie, kleine bleiben kräftig genug zum Erkennen
const svgI = (name, size) => ICON[name].replace('<svg', `<svg width="${size || 16}" height="${size || 16}" fill="none" stroke="currentColor" stroke-width="${(size || 16) >= 20 ? 1.6 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`);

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
/* Fragen zum Stand: did = Sportart schon gemacht, pause = letzte regelmäßige Zeit, tech = Sicherheit bei freien Übungen */
const DID = [
  { id: 'nie', label: 'Noch nie', hint: 'Ich fange ganz neu an' },
  { id: 'etwas', label: 'Ein bisschen', hint: 'Mal ausprobiert, nie regelmäßig' },
  { id: 'regel', label: 'Ja, regelmäßig', hint: 'Mindestens ein paar Monate am Stück' }
];
const PAUSES = [
  { id: 'keine', label: 'Ich trainiere gerade' }, { id: 'kurz', label: 'Vor 1 bis 3 Monaten' },
  { id: 'lang', label: 'Vor 3 bis 12 Monaten' }, { id: 'jahr', label: 'Vor über einem Jahr' }
];
const TECHS = [
  { id: 'unsicher', label: 'Unsicher', hint: 'Da brauche ich noch Hilfe' }, { id: 'geht', label: 'Geht so', hint: 'Mit leichtem Gewicht klappt es' }, { id: 'sicher', label: 'Sicher', hint: 'Auch wenn es schwer wird' }
];
const DID_WHAT = { bodybuilding: 'Krafttraining', kraft: 'Krafttraining', hyrox: 'Hyrox oder etwas Ähnliches', ausdauer: 'Ausdauertraining', functional: 'Functional Training', mobility: 'Mobilitätstraining' };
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
  form: { type: 'bodybuilding', goal: 'muskel', level: 'leicht', did: '', pause: '', tech: '', days: '3', minutes: '60', equipment: 'gym', focus: [], sports: ['Laufen'], ab: false, event: '', limits: '', notes: '', importText: '' },
  ui: { tab: 'new', edit: false, confirm: null, openHist: null, openDays: {}, progEx: null, newEx: '', nutDate: dayKey(Date.now()), nutView: 'tag', nutWeek: weekStart(Date.now()), nutMonth: null, nutAdd: null, goalEdit: false, goalDraft: null, foodQuery: '' },
  gen: null
};
const curPlan = () => S.plans.find((p) => p.id === S.sel) || S.plans[0] || null;
const planById = (id) => S.plans.find((p) => p.id === id) || null;
let restT = null; // {end, total, label}, steht auch in S.active.rest, damit die Pause ein Neuladen übersteht
function setRest(v) { restT = v; if (!S.active) return; if (v) S.active.rest = v; else delete S.active.rest; }

/* ---------- storage: everything stays on this device ---------- */
const LS_KEY = 'satzbuch.v1';
const DATA_REV = 1; // Stand der gespeicherten Daten, siehe migrateData()
function dataPayload() { return { rev: DATA_REV, profile: S.profile, plans: S.plans, sel: S.sel, workouts: S.workouts, active: S.active, nut: S.nut, exinfo: S.exinfo, exnotes: S.exnotes, exset: S.exset, body: S.body, me: S.me }; }
function lsRead() { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; } }
function lsWrite() { let ok = true; try { localStorage.setItem(LS_KEY, JSON.stringify(dataPayload())); } catch (e) { ok = false; } saveWarn(!ok); accChanged(); } // accChanged: Abgleich mit dem Konto (account.js)
/* Speicher voll oder gesperrt: sichtbar melden, bis das Speichern wieder klappt */
function saveWarn(on) { const el = $('#savewarn'); if (el && el.hidden === on) el.hidden = !on; }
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
const SHEETS = ['#sheet', '#bridge', '#datasheet', '#entrysheet', '#termsheet'];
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
/* Eigene Gewichte eines Geräts, z. B. Kabelturm 5, 7, 9, 14, 18 …: aufsteigend, mindestens zwei. Gehen vor jedem festen Schritt. */
const ownWeights = (name) => { const o = S.exset[exSlug(name)]; return o && Array.isArray(o.weights) && o.weights.length > 1 ? o.weights : null; };
/* Alle Gewichte, die es für die Übung gibt: nächstliegendes, nächst schwereres, nächst leichteres. Am Ende der Liste bleibt es beim letzten. */
function ladder(name) {
  const l = ownWeights(name), stp = stepFor(name);
  if (!l) return { own: null, step: stp, min: stp, round: (x) => roundStep(x, stp), up: (x) => roundStep(x + stp, stp), down: (x) => roundStep(x - stp, stp) };
  return { own: l, step: 0, min: l[0], round: (x) => l.reduce((a, v) => (Math.abs(v - x) < Math.abs(a - x) - 1e-9 ? v : a), l[0]),
    up: (x) => { const v = l.find((y) => y > x + 1e-9); return v == null ? l[l.length - 1] : v; }, down: (x) => { const v = l.filter((y) => y < x - 1e-9); return v.length ? v[v.length - 1] : l[0]; } };
}
/* "5,7,9,14" oder "2,5 5 7,5": Stehen Leerzeichen oder Semikolons dazwischen, ist das Komma ein Dezimalkomma. Ergebnis {list, error} */
function parseWeights(text) {
  const raw = String(text || '').replace(/kg/gi, ' ').replace(/,(?=\s|;|$)/g, ' ').trim();
  if (!raw) return { list: [], error: '' };
  const tok = raw.split(/[\s;/|]+/).filter(Boolean).flatMap((t) => (t.split(',').length > 2 ? t.split(',') : [t])), nums = tok.map((t) => (/^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN));
  const wrong = tok.filter((t, i) => !(nums[i] > 0 && nums[i] <= 500));
  if (wrong.length) return { list: [], error: `„${wrong[0]}“ ist kein Gewicht.` };
  if (nums.some((v, i) => i && v <= nums[i - 1])) return { list: [], error: 'Schreib die Gewichte vom leichtesten zum schwersten. Bei Kommazahlen setz Leerzeichen dazwischen, zum Beispiel 2,5 5 7,5.' };
  return nums.length < 2 ? { list: [], error: 'Trag mindestens zwei Gewichte ein.' } : { list: nums.slice(0, 80), error: '' };
}
/* Bisher eingetragene Gewichte einer Übung, aufsteigend */
function loggedWeights(name) {
  const key = String(name || '').trim().toLowerCase(), ws = new Set();
  for (const w of S.workouts) (w.exercises || []).forEach((x) => { if (String(x.name || '').trim().toLowerCase() === key) x.sets.forEach((s) => { if (s.weight > 0) ws.add(s.weight); }); });
  return [...ws].sort((a, b) => a - b);
}
const noteOf = (name) => { const n = S.exnotes[exSlug(name)]; return n && n.text ? n.text : ''; };
