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
// Liegt der Tag fast ein Jahr zurück, steht das Jahr dabei
const dateShort = (ts) => new Date(ts).toLocaleDateString('de-DE', Object.assign({ day: '2-digit', month: '2-digit' }, Math.abs(Date.now() - ts) > 330 * 864e5 ? { year: '2-digit' } : null));
const weekday = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'short' });
/* „14. Dez.“ und „Mo, 14. Dez.“, überall gleich */
const dayMon = (ts) => new Date(ts).toLocaleDateString('de-DE', Object.assign({ day: 'numeric', month: 'short' }, Math.abs(Date.now() - ts) > 330 * 864e5 ? { year: 'numeric' } : null)), dayFull = (ts) => `${weekday(ts)}, ${dayMon(ts)}`;
/* Nur in der Anzeige: „8-12“ wird zu „8–12“, und „Oberkörper/Unterkörper“ bricht nach dem Schrägstrich um statt mitten im Wort */
const rangeTxt = (v) => String(v == null ? '' : v).replace(/(\d)\s*-\s*(?=\d)/g, '$1–'), brk = (v) => esc(v).replace(/\//g, '/<wbr>');
function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
/* n Wochen später oder früher. Nie mit 7 × 24 Stunden rechnen, bei der Zeitumstellung landet man sonst in der falschen Woche. */
const weekShift = (ws, n) => weekStart(ws + n * 7 * DAY + 12 * 3600e3);
function isoWeek(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7); }
function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function keyToDate(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function shiftKey(k, n) { const d = keyToDate(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); }
const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 30) / 30) : 0);
/* Nur zum Anzeigen: geschätzte Maximalkraft, r = Wiederholungen samt denen, die noch im Tank waren. Bis 10 nach Brzycki, darüber nach Epley, beide treffen sich genau bei 10.
   Einmal gehoben und nichts mehr im Tank ergibt so genau das gehobene Gewicht */
const oneRm = (w, r) => (w > 0 && r > 0 ? (r <= 10 ? (w * 36) / (37 - r) : e1rm(w, r)) : 0);
const labelOf = (list, id) => (list.find((x) => x.id === id) || {}).label || id;
const endDot = (s) => (/[.!?]$/.test(s) ? s : s + '.'); // „24.12.“ hat seinen Punkt am Satzende schon
const nOf = (n, one, many) => `${n} ${n === 1 ? one : many}`; // „1 Satz“, „3 Sätze“

/* Größe in cm. Viele schreiben sie in Metern: 1,82 heißt 182 */
const heightCm = (v) => { const n = num(v); return n > 0 && n < 3 ? Math.round(n * 100) : n; };

const REP_LEAD = /^(?:\d{1,2}\s*[x×]|je|ca\.?|etwa|mind\.?|max\.?|bis zu|bis)\s*(?=\d)/i, timeOrDist = (s) => /\d\s*(s|sek|sec|min|m|km)\b/i.test(s) || /\d:\d\d/.test(s);
/* Eigene Vorgabe je Satz: „12/10/8“, „8/8/6/6“, auch „12-10-8“ und „12, 10, 8“ → [12, 10, 8]. null = alle Sätze haben dasselbe Ziel */
function repList(reps) {
  const s = str(reps).replace(REP_LEAD, ''); if (timeOrDist(s)) return null;
  const m = s.match(/^\d{1,3}(?:\s*\/\s*\d{1,3})+(?![\d/–-])|^\d{1,3}(?:\s*[-–—,;]\s*\d{1,3}){2,}(?![\d/–-])/), l = m ? m[0].split(/\D+/).map(Number).filter((n) => n > 0).slice(0, 20) : [];
  return l.some((n) => n !== l[0]) ? l : null;
}
const listAt = (l, i) => l[Math.min(l.length - 1, Math.max(0, i))]; // mehr Sätze als Vorgaben: Die letzte gilt weiter
/* reps text like "8-10" → {lo, hi}; time or distance texts → null. Es zählt nur, was vorn steht: „8 Tempo 3-1-1“ sind 8. Hat jeder Satz sein eigenes Ziel, gilt das kleinste, also das vom schwersten Satz */
function parseRange(reps) {
  const s = str(reps).replace(REP_LEAD, ''), l = repList(s);
  if (l) return { lo: Math.min(...l), hi: Math.min(...l) };
  if (timeOrDist(s)) return null;
  const m = s.match(/^(\d+)\s*(?:[-–—]|bis)\s*(\d+)/) || (/^\d/.test(s) ? null : s.match(/(\d+)\s*[-–—]\s*(\d+)/));
  if (m) return { lo: Math.min(+m[1], +m[2]), hi: Math.max(+m[1], +m[2]) }; // auch „12-8“
  const one = s.match(/^(\d+)/);
  return one ? { lo: +one[1], hi: +one[1] } : null;
}
/* "1:30", "90", "45 s", "2 min" → seconds. Plain numbers count as seconds, or minutes when plainAs === 'min'. */
function parseDur(v, plainAs) {
  const s = asMinutes(str(v)).toLowerCase().replace(/^(\d+)[.,](\d{1,2})[.,](\d{2})$/, '$1:$2:$3').replace(',', '.'); // „1,02,10“ auf der Zahlentastatur ist 1:02:10
  if (!s) return null;
  const parts = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (parts) return parts[3] != null ? +parts[1] * 3600 + +parts[2] * 60 + +parts[3] : +parts[1] * 60 + +parts[2];
  const n = parseFloat(s); if (!isFinite(n) || n < 0) return null;
  if (/min/.test(s)) return Math.round(n * 60);
  if (/s|sek/.test(s)) return Math.round(n);
  const ms = s.match(/^(\d+)\.(\d{2})$/); // "4,32" typed on the number pad means 4:32
  if (ms && +ms[2] < 60) return +ms[1] * 60 + +ms[2];
  return Math.round(plainAs === 'min' ? n * 60 : n);
}
/* „2 h“, „1,5 Std.“, „1:30 h“, „1 h 30 min“ und „1-2 Stunden“ in Minuten, damit rechnet der Rest der App */
function asMinutes(v) {
  const U = '\\s*(?:h|std\\.?|stunden?)', H = U + '(?![a-zäöüß])', N = '(\\d{1,2}(?:[.,]\\d{1,2})?)', m = (x) => Math.round(Number(x.replace(',', '.')) * 60);
  return String(v == null ? '' : v).replace(new RegExp(`(\\d{1,2})${U}\\s*(?:und\\s*)?([0-5]?\\d)\\s*(?:min(?:uten|\\.)?(?![a-zäöüß])|$)`, 'gi'), (_, a, b) => `${+a * 60 + +b} min`)
    .replace(new RegExp(`(\\d{1,2}):(\\d\\d)${H}`, 'gi'), (_, a, b) => `${+a * 60 + +b} min`).replace(new RegExp(`${N}\\s*[-–]\\s*${N}${H}`, 'gi'), (_, a, b) => `${m(a)}-${m(b)} min`).replace(new RegExp(N + H, 'gi'), (_, a) => `${m(a)} min`);
}
function parseRangeSec(reps) {
  const s = asMinutes(str(reps)).toLowerCase().replace(',', '.');
  const unit = /min/.test(s) ? 60 : 1;
  const m = s.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*(s|sek|sec|min)/);
  if (m) return { lo: Math.round(Math.min(+m[1], +m[2]) * unit), hi: Math.round(Math.max(+m[1], +m[2]) * unit) };
  const one = s.match(/(\d+(?:\.\d+)?)\s*(s|sek|sec|min)\b/);
  if (one) { const v = Math.round(+one[1] * unit); return { lo: v, hi: v }; }
  const t = s.match(/(\d+:\d\d)/); if (t) { const v = parseDur(t[1]); return { lo: v, hi: v }; }
  return null;
}
/* "1000 m", "5 km", "5000" → meters */
function parseDist(v, plainKm) {
  const s = str(v).toLowerCase().replace(/\b(\d{1,3})\.(\d{3})(?=\s*(m\b|$))/, '$1$2').replace(',', '.'); // „1.500 m“ sind 1500 m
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
/* Tempo so, wie man es vom Gerät kennt: Laufen pro km, Rudern und SkiErg pro 500 m, Schwimmen pro 100 m, Rad in km/h */
const catName = (name) => (catEntry(name) || {}).n || String(name || ''); // „Rennrad“ ist im Katalog Radfahren, „Concept2“ das Rudergerät
const isBike = (name) => { const n = catName(name); return /rad(fahren|$|-)|bike|rollen|zwift|spinning|ergometer|cycling|heimtrainer/i.test(n) && !/ruder|arm|hand/i.test(n); };
const paceBase = (name) => { const n = catName(name); return /schwimm|kraul/i.test(n) ? 100 : /ruder|rowing|ski-?erg/i.test(n) ? 500 : 1000; };
const fmtPace = (secPerKm, name) => { const b = paceBase(name); return !secPerKm ? '' : isBike(name) ? `${fmt(3600 / secPerKm, 1)} km/h` : `${fmtTime((secPerKm * b) / 1000)} /${b === 1000 ? 'km' : b + ' m'}`; };
const isBall = (name) => (catEntry(name) || {}).n === 'Wall Balls';

const ICON = {
  home: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M4.5 11.2a2 2 0 0 1 .7-1.5l5.5-4.7a2 2 0 0 1 2.6 0l5.5 4.7a2 2 0 0 1 .7 1.5v6.6a2.2 2.2 0 0 1-2.2 2.2H6.7a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M9.7 20v-3.7a2.3 2.3 0 0 1 4.6 0V20"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="12" cy="8" r="3.7"/><path class="ic-t" d="M4.8 20.2c.5-3.7 3.4-5.9 7.2-5.9s6.7 2.2 7.2 5.9z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M6.2 10.4a5.8 5.8 0 0 1 11.6 0c0 4.4 1.9 5.8 1.9 5.8H4.3s1.9-1.4 1.9-5.8z"/><path d="M12 4.6V3.2M9.9 19.4a2.2 2.2 0 0 0 4.2 0"/></svg>',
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
  pot: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M4.5 11h15v4.8a3.7 3.7 0 0 1-3.7 3.7H8.2a3.7 3.7 0 0 1-3.7-3.7z"/><path d="M2.8 12.8h1.7M19.5 12.8h1.7M9.500 7.800c0-1.400 1-1.400 1-2.8M13.500 7.800c0-1.400 1-1.400 1-2.8"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path class="ic-t" d="M4.5 19.5l.9-4L15.6 5.3a2.2 2.2 0 0 1 3.1 3.1L8.5 18.6z"/><path d="M13.7 7.2l3.1 3.1"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><circle class="ic-t" cx="12" cy="12" r="8.2"/><path class="ic-f" d="M12 3.8a8.2 8.2 0 0 1 0 16.4z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8.5 6.5v11a1 1 0 0 0 1.5.9l8.7-5.5a1 1 0 0 0 0-1.8L10 5.6a1 1 0 0 0-1.5.9z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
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
    { id: 'muskel', label: 'Muskelaufbau', hint: 'Mehr Muskelmasse' }, { id: 'definition', label: 'Fett verlieren', hint: 'Und die Muskeln behalten' }, { id: 'form', label: 'Körper formen', hint: 'Straffer, bessere Proportionen' }, { id: 'gesund', label: 'Gesund und fit', hint: 'Kräftig und beweglich bleiben' }] },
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
  { id: 'home-rack', label: 'Zuhause mit Langhantel', hint: 'Mit Ständer und Kurzhanteln' },
  { id: 'home-db', label: 'Zuhause mit Kurzhanteln', hint: 'Kettlebells zählen auch' },
  { id: 'bodyweight', label: 'Ohne Geräte', hint: 'Nur mit deinem Körper' }
];
/* \u00ad = hier darf das Wort in schmalen Kacheln getrennt werden. */
/* Was es zu Hause sonst noch gibt (Feld q im Katalog). Im Studio ist alles da. Alte Profile haben kein `gear`: Dann stehen solche Übungen beim Tauschen nur weiter hinten */
const GEAR = [
  { id: 'bank', label: 'Hantelbank', at: ['home-rack', 'home-db'] }, { id: 'stange', label: 'Klimmzug\u00adstange' }, { id: 'barren', label: 'Barren für Dips' },
  { id: 'band', label: 'Widerstands\u00adband' }, { id: 'sz', label: 'SZ-Stange', at: ['home-rack'] }, { id: 'trap', label: 'Trap-Bar', at: ['home-rack'] }
];
const isHome = (eq) => !!eq && !/^gym/.test(eq), gearList = (eq) => (isHome(eq) ? GEAR.filter((g) => !g.at || g.at.includes(eq)) : []);
function hasGear(e, f) {
  if (!e.q || !isHome(f.equipment)) return true;
  const g = f.gear || [];
  return e.q.split('+').every((x) => (x === 'tief' ? f.equipment === 'home-rack' || g.includes('barren') : g.includes(x)));
}
/* Geht die Übung am angegebenen Ort? f = Formular, Profil oder Plan-Ort {equipment, gear} */
const canDo = (e, f) => (!EQ_ALLOW[f.equipment] || EQ_ALLOW[f.equipment].includes(e.e || 'gym')) && hasGear(e, f);
/* Worauf der Plan Rücksicht nimmt. Welche Übungen dann wegfallen, steht in CARE_OFF (planrules.js) */
const CARE = [
  { id: 'knie', label: 'Knie' }, { id: 'ruecken', label: 'Unterer Rücken' }, { id: 'schulter', label: 'Schulter' },
  { id: 'beine', label: 'Ohne Beine', hint: 'Zum Beispiel im Rollstuhl oder nach einer OP' }, { id: 'schonend', label: 'Schonend trainieren', hint: 'Nie bis ans Limit' },
  { id: 'schwanger', label: 'Schwanger oder stillend' }, { id: 'herz', label: 'Herz oder Blutdruck' }
];
const careList = (type) => CARE.filter((c) => (type === 'ausdauer' ? !['ruecken', 'schulter', 'beine'].includes(c.id) : type === 'hyrox' ? c.id !== 'beine' : type === 'mobility' ? !['beine', 'schonend'].includes(c.id) : true));
const HEALTH_HINT = 'Herz, Blutdruck, Diabetes, Nieren, Gelenke, frisch operiert oder schwanger? Klär Training und Ernährung vorher ärztlich ab. Hör sofort auf bei Schmerz oder Druck in der Brust, Schwindel oder ungewohnter Atemnot.';
/* So weit läuft jemand zurzeit am Stück (km). Entscheidet, ob es mit Gehpausen losgeht und wie lang die Läufe werden */
const RUNS = [{ id: '0', label: 'Noch gar nicht' }, { id: '3', label: '2 bis 3 km' }, { id: '5', label: 'Etwa 5 km' }, { id: '8', label: 'Etwa 8 km' }, { id: '10', label: 'Etwa 10 km' }, { id: '15', label: '15 km oder mehr' }];
const HCLASS = [{ id: 'w', label: 'Frauen' }, { id: 'wp', label: 'Frauen Pro' }, { id: 'm', label: 'Männer' }, { id: 'mp', label: 'Männer Pro' }];
const BEST_D = [['5000', '5 km'], ['10000', '10 km'], ['21100', 'Halbmarathon']];
const SPORTS = ['Laufen', 'Radfahren', 'Rudern', 'Schwimmen', 'Gehen'];
const FOCUS = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Bauch & Core', 'Beine', 'Po', 'Haltung'];
const MODES = [
  { id: 'kraft', label: 'kg × Wdh.', target: 'Wdh.' },
  { id: 'zeit', label: 'Auf Zeit', target: 'Dauer' },
  { id: 'strecke', label: 'Strecke', target: 'Strecke' }
];
const RPE_OPTS = ['', '5', '6', '7', '8', '9', '10'];

/* ---------- state ---------- */
const S = {
  profile: null, plans: [], sel: null, workouts: [], active: null,
  nut: { days: {}, foods: {}, goals: null },
  exinfo: {}, exnotes: {}, exset: {}, body: [], me: {}, meals: null,
  view: 'training',
  form: { type: 'bodybuilding', goal: 'muskel', level: '', did: '', pause: '', tech: '', days: '3', minutes: '60', equipment: 'gym', gear: [], khMax: '', focus: [], sports: [], run: '', bestD: '10000', best: '', hclass: '', eventAt: '', extra: '', care: [], ab: false, event: '', limits: '', notes: '', importText: '' },
  ui: { tab: 'new', edit: false, confirm: null, openHist: null, openDays: {}, progEx: null, newEx: '', nutDate: dayKey(Date.now()), nutView: 'tag', nutWeek: weekStart(Date.now()), nutMonth: null, nutAdd: null, goalEdit: false, goalDraft: null, foodQuery: '' },
  gen: null
};
/* Pläne zum Trainieren. Abgelegte (off = Zeitpunkt) bleiben für den Verlauf erhalten und lassen sich zurückholen */
const activePlans = () => S.plans.filter((p) => !p.off);
const curPlan = () => { const l = activePlans(); return l.find((p) => p.id === S.sel) || l[0] || null; };
const planById = (id) => S.plans.find((p) => p.id === id) || null;
let restT = null; // {end, total, label}, steht auch in S.active.rest, damit die Pause ein Neuladen übersteht
function setRest(v) { restT = v; if (S.active) { if (v) S.active.rest = v; else delete S.active.rest; } pushRest(); }

/* ---------- storage: everything stays on this device ---------- */
const LS_KEY = 'satzbuch.v1';
const DATA_REV = 1; // Stand der gespeicherten Daten, siehe migrateData()
function dataPayload() { return { rev: DATA_REV, profile: S.profile, plans: S.plans, sel: S.sel, workouts: S.workouts, active: S.active, nut: S.nut, exinfo: S.exinfo, exnotes: S.exnotes, exset: S.exset, body: S.body, me: S.me, meals: S.meals || undefined }; }
let lsLast = null; // was dieses Fenster zuletzt gelesen oder geschrieben hat
let lsLost = ''; // beim letzten Lesen: '' = Daten da, 'weg' = nichts gespeichert, 'defekt' = nicht lesbar. Wichtig fürs Konto (accBoot): Ein leerer Start darf es nie leeren
function lsRead() {
  lsLost = '';
  try { lsLast = localStorage.getItem(LS_KEY); } catch (e) { return null; } // Speicher gesperrt, dann gibt es auch keine Anmeldung
  if (!lsLast || lsLast === 'null') { lsLost = 'weg'; return null; }
  let d = null; try { d = JSON.parse(lsLast); } catch (e) { /* abgeschnitten oder beschädigt */ }
  if (isRow(d)) return d;
  lsLost = 'defekt'; brokenKeep(lsLast); return null;
}
/* Was sich nicht lesen lässt, kommt zur Seite, bevor etwas Neues gespeichert wird. Vielleicht ist daraus noch etwas zu retten.
   Gespeichert als „Zeitpunkt|gesehen|Text“. Passt es nicht doppelt in den Speicher, wird es verschoben, sonst bleibt es wenigstens, solange die App offen ist */
const BROKEN_KEY = 'satzbuch.defekt';
let brokenMem = null;
function brokenRead() {
  let t = null; try { t = localStorage.getItem(BROKEN_KEY); } catch (e) { /* storage blocked */ }
  const m = /^(\d+)\|([01])\|/.exec(t || ''); return m ? { at: +m[1], seen: m[2] === '1', text: t.slice(m[0].length) } : brokenMem;
}
function brokenKeep(text) {
  const old = brokenRead(); if (old && old.text.length > text.length) return;
  brokenMem = { at: Date.now(), seen: false, text }; const v = `${brokenMem.at}|0|${text}`;
  try { localStorage.setItem(BROKEN_KEY, v); return; } catch (e) { /* zu groß für zweimal */ }
  try { localStorage.removeItem(LS_KEY); localStorage.setItem(BROKEN_KEY, v); lsLast = null; } catch (e) { try { localStorage.setItem(LS_KEY, text); } catch (e2) { /* nur noch im Arbeitsspeicher */ } }
}
function brokenSeen() { const b = brokenRead(); if (!b || b.seen) return; b.seen = true; try { if (localStorage.getItem(BROKEN_KEY)) localStorage.setItem(BROKEN_KEY, `${b.at}|1|${b.text}`); } catch (e) { /* storage blocked */ } }
function brokenDrop() { brokenMem = null; try { localStorage.removeItem(BROKEN_KEY); } catch (e) { /* storage blocked */ } }
function lsWrite() {
  let ok = true;
  try { const now = localStorage.getItem(LS_KEY); if (now && lsLast && now !== lsLast) lsOther(JSON.parse(now), JSON.parse(lsLast)); } catch (e) { /* nicht lesbar: dann gilt dieses Fenster */ } // ein zweites Fenster hat inzwischen gespeichert
  try {
    const text = JSON.stringify(dataPayload());
    try { localStorage.setItem(LS_KEY, text); } catch (e) { // voll: Der aktuelle Stand geht vor, ein schon ersetzter unlesbarer macht Platz
      const b = brokenRead(); if (!b || !b.seen) throw e;
      brokenDrop(); brokenMem = b; localStorage.setItem(LS_KEY, text);
    }
    lsLast = text;
  } catch (e) { ok = false; }
  saveWarn(!ok); accChanged(); // accChanged: Abgleich mit dem Konto (account.js)
}
/* Beide Fenster haben etwas geändert: zusammenführen wie beim Abgleich zwischen zwei Handys. Ein Training, das dort beendet wurde, läuft hier nicht weiter. */
function lsOther(there, was) {
  const d = syncMerge(dataPayload(), there, syncIndex(was)), same = JSON.stringify(S.active) === JSON.stringify(was.active || null);
  d.active = same ? there.active || null : S.active; if (d.active && d.workouts.some((w) => w.id === d.active.id)) d.active = null;
  applyData(d);
}
let booted = false; // setzt boot() in main.js. Vorher fehlen noch Dateien, und beim Start liest die App den Stand sowieso neu
window.addEventListener('storage', (ev) => {
  if (!booted || (ev.key !== LS_KEY && ev.key !== ACC_KEY)) return;
  if (!ev.newValue && (ev.key === LS_KEY || ACC)) { location.reload(); return; } // dort abgemeldet oder alles gelöscht
  if (ev.key === ACC_KEY) { const a = accRead(); if (a && ACC && a.uid === ACC.uid) Object.assign(ACC, a); else if (a) location.reload(); return; }
  if (syncHeld()) return; // wer gerade tippt, bekommt den anderen Stand beim nächsten Speichern
  applyData(lsRead()); formFromProfile(); render();
});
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
  d = cleanData(d); if (!d) return; // pruefen.js
  S.profile = d.profile || null;
  const plans = Array.isArray(d.plans) ? d.plans : d.plan ? [d.plan] : [];
  S.plans = plans.map(fixPlan).filter(Boolean);
  S.sel = d.sel && activePlans().some((p) => p.id === d.sel) ? d.sel : (activePlans()[0] || { id: null }).id;
  S.active = d.active || null;
  if (S.active) S.active.exercises.forEach((e) => { e.mode = e.mode || 'kraft'; e.sets.forEach((s) => { SET_TEXTS.forEach((f) => { if (s[f] == null) s[f] = ''; }); }); });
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
  S.meals = d.meals || null;
}
function sortWorkouts() { S.workouts.sort((a, b) => b.startedAt - a.startedAt); }

/* ---------- Claude chat bridge: prompts go through the user's own Claude chat ---------- */
const CLAUDE_URL = 'https://claude.ai/new';
/* Hilfe über den eigenen Claude-Chat braucht ein Konto bei Claude. Wer sie nie benutzt hat, sieht die Knöpfe nicht (Einstellungen, S.me.claude). */
const claudeOn = () => (S.me.claude ? S.me.claude === 'an' : S.workouts.some((w) => w.coach) || S.plans.some((p) => p.source === 'claude' || p.source === 'import') || Object.keys(S.exinfo).length > 0);
let bridgeJob = null;
function bridgeMeta(p, photo) {
  if (/^Wandle den folgenden Trainingsplan/.test(p)) return ['Plan einlesen', ''];
  if (/Erstelle einen individuellen Trainingsplan|bereits einen Trainingsplan erstellt/.test(p)) return ['Plan anpassen', ''];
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
      const job = { title, hint, photo, kind: opts.kind || '', prompt: prompt + '\n\nGib die Antwort nur als JSON in einem einzigen Code-Block aus, ohne weitere Erklärung.', resolve, reject, error: null, copied: false, answer: '' };
      bridgeJob = job;
      if (opts.signal) opts.signal.addEventListener('abort', () => { if (bridgeJob === job) closeBridge(); });
      renderBridge(); claudeKeep();
    });
  }
};
function closeBridge() { const j = bridgeJob; bridgeJob = null; if (j && j.kind) claudeDrop(); renderBridge(); if (j) j.reject({ code: 'cancelled' }); }
/* Wer zu Claude wechselt, kommt manchmal in eine neu geladene App zurück, das iPhone räumt den Speicher auf. Beim Plan (kind) bleibt der Auftrag deshalb gemerkt, bis er übernommen oder verworfen ist */
const CLAUDE_KEY = 'satzbuch.claude', CLAUDE_KEEP = 3 * 3600e3;
function claudeKeep() { const j = bridgeJob; if (!j || !j.kind) return; try { localStorage.setItem(CLAUDE_KEY, JSON.stringify({ at: Date.now(), kind: j.kind, form: S.form, answer: j.answer, copied: j.copied })); } catch (e) { /* voll */ } }
function claudeDrop() { try { localStorage.removeItem(CLAUDE_KEY); } catch (e) { /* gesperrt */ } }
function claudeBack() {
  let x = null; try { x = JSON.parse(localStorage.getItem(CLAUDE_KEY) || 'null'); } catch (e) { /* unlesbar */ }
  if (!x || S.active) return; if (!x.form || !(Date.now() - x.at < CLAUDE_KEEP)) { claudeDrop(); return; }
  Object.assign(S.form, x.form); S.ui.tab = x.kind === 'import' ? 'import' : 'new'; S.view = 'erstellen'; runGen(x.kind);
  if (bridgeJob) { bridgeJob.answer = x.answer || ''; bridgeJob.copied = !!x.copied; renderBridge(); claudeKeep(); }
}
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
/* Fenster über der Seite, das oberste zuletzt */
const SHEETS = ['#sheet', '#datasheet', '#entrysheet', '#termsheet', '#bridge', '#scanner'];
function syncSheetLock() { sheetFocus(SHEETS.map((s) => $(s)).filter((el) => el && !el.hidden).pop() || null); }
function sheetHead(eyebrow, title, closeAct, id) {
  return `<div class="sheet-head"><div><p class="eyebrow">${eyebrow}</p><h2 id="${id}">${title}</h2></div>
    <button class="icon-btn" type="button" data-act="${closeAct}" aria-label="Schließen" id="${id}-close">${ICON.x}</button></div>`;
}
function renderBridge() {
  const el = $('#bridge'), j = bridgeJob;
  if (!j) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); return; }
  el.hidden = false; syncSheetLock(); const pos = focusHold(el);
  el.innerHTML = `<div class="sheet-backdrop" data-act="bridge-cancel"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="bridge-title">
      ${sheetHead('Über deinen Claude-Chat', esc(j.title), 'bridge-cancel', 'bridge-title')}
      <div class="sheet-body">
        <p class="small muted">Dafür brauchst du ein eigenes Konto bei claude.ai.</p>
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
  focusBack(pos);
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
/* Der Zusatz in der Klammer macht oft eine andere Übung daraus („Kreuzheben (Trap-Bar)“). Kennt der Katalog sie so nicht, gibt es lieber keine Anleitung als die falsche */
const BRACKET_OTHER = /trap|multi|smith|bank|seit|einarm|einbein|assist|hilfe|band|maschine|kabel|kurzhantel|\bkh\b|sitz|steh|lieg|eng|breit|schr[aä]g|negativ|front|sumo|hack/i;
function catEntry(name) {
  const e = CAT_BY[exSlug(name)] || CAT_BY[exSlug(plainName(name))]; if (e) return e;
  const s = String(name || ''), extra = (s.match(/\(([^)]*)\)/) || [])[1];
  return extra && !BRACKET_OTHER.test(extra) ? CAT_BY[exSlug(s.replace(/\(.*?\)/g, ''))] || null : null;
}
/* Andere Sportarten, die jemand neben dem Plan macht. Eingetragen wird die Dauer, bei der Erholung zählt, welche Muskeln sie müde machen (grob geschätzt, 1 = so wie die Hauptübung für den Muskel).
   Der dritte Wert ist die Gruppe, sonst Ausdauer. Was nach einer Kraftübung klingt („Dips an Ringen“), ist kein Sport, und ein selbst gewählter Muskel geht vor */
const SPORT_LOAD = [
  [/tischtennis|billard|bowling|^(mini)?golf(en)?$/, { quads: 0.25 }],
  [/fussball|futsal|handball|basketball|eishockey|^(feld|hallen)?hockey|rugby|lacrosse|american-football/, { quads: 1, hams: 1, waden: 0.75, po: 0.5 }],
  [/tennis(?!ball|arm)|(^|-)squash(-|$)|badminton|(^|-)padel|volleyball/, { quads: 0.75, waden: 0.75, po: 0.5, schultern: 0.25 }],
  [/(^|-)klettern(-|$)|kletter(halle|steig|training)|boulder/, { ruecken: 1, bizeps: 1, core: 0.5, schultern: 0.25 }],
  [/^ski$|(^|-)ski(fahren|tour(en)?|langlauf)(-|$)|snowboard|inlin|rollschuh|(^|-)skaten(-|$)|eislauf|schlittschuh/, { quads: 1, po: 0.5, waden: 0.25 }],
  [/^(kick|thai|sand)?box(en|training)(-|$)|kampfsport|karate|^judo|taekwondo|^ringen$|jiu-jitsu|krav-maga|^mma(-|$)/, { quads: 0.5, schultern: 0.5, core: 0.5, ruecken: 0.25 }],
  [/(^|-)tanz(en)?(-|$)|tanz(kurs|stunde|training)|zumba|aerobic|ballett/, { quads: 0.5, waden: 0.5, po: 0.25 }],
  [/(^|-)(berg)?wander(n|ung)(-|$)|trekking|hiking/, { quads: 0.5, waden: 0.5, po: 0.25 }],
  [/^reiten$|reitstunde|trampolin|aqua-?(fit|gym|jogg)|wassergym|reha-?sport/, { quads: 0.25, core: 0.25, po: 0.25 }],
  [/kajak|kanu|(^|-)padd(eln|ling)(-|$)|(^|-)(wind|kite)?surfen(-|$)|^segeln$|rudern-im-boot/, { ruecken: 0.5, schultern: 0.5, core: 0.5, bizeps: 0.25 }],
  [/^([a-z]+-)?yoga(-?(kurs|stunde|einheit))?$|^pilates(-?(kurs|stunde))?$|^(dehnen|stretching|gymnastik|rueckenschule|qi-?gong|tai-?chi)$/, {}, 'mobil'],
  [/crossfit|(^|-)hiit(-|$)|body-?pump|bootcamp|^bauch-beine-po$|kurs$/, { quads: 0.75, po: 0.5, brust: 0.5, ruecken: 0.5, schultern: 0.5, core: 0.5 }]
];
const nameRule = (k) => (CAT.rules.find(([re]) => re.test(k)) || [])[1] || '';
function sportRow(name) {
  const k = exSlug(name); if (catEntry(name) || (S.exset[k] || {}).g || (!/kurs$|^bauch-beine-po$/.test(k) && !['', 'laufen', 'cardio', 'mobil'].includes(nameRule(k)))) return null;
  return SPORT_LOAD.find(([re]) => re.test(k)) || null;
}
const sportOf = (name) => (sportRow(name) || [])[1] || null;
function exGroup(name) {
  const e = catEntry(name); if (e) return e.g; const sp = sportRow(name); if (sp) return sp[2] || 'cardio';
  const k = exSlug(name), own = (S.exset[k] || {}).g; if (own && CAT.groups[own]) return own; // selbst gewählter Muskel einer eigenen Übung
  const r = CAT.rules.find(([re]) => re.test(k));
  return r ? r[1] : null;
}
/* Tragen, Schlitten und Ausfallschritte auf Strecke: Dort zählt das Gewicht, nicht die Zeit. Ebenso bei jeder Kraftübung, die jemand in Metern macht („Monster Walk 20 m“) */
const CARRY_GROUPS = ['carry', 'sledpush', 'sledpull', 'lunges'], CARRY_NOT = /laufband|sprint|rope/i, TIME_GROUPS = ['laufen', 'cardio', 'skierg', 'burpee', 'wallballs', 'mobil'];
const isCarry = (name) => { const g = exGroup(name); return !!g && !TIME_GROUPS.includes(g) && !CARRY_NOT.test(name); };
/* Gehen, Walken, Spazieren. „Laufen und Gehen im Wechsel“ zählt zum Laufen */
const isWalk = (name) => { const n = catName(name); return exGroup(name) === 'laufen' && /gehen|walk|spazier|wander/i.test(n) && !/wechsel|(^|\W)run/i.test(n); };
/* Dehnen: kein Gewicht, keine Anstrengung. Hampelmänner und Seilspringen: kein Gewicht */
const wordLine = (name, fresh) => { const w = fresh ? plainWords(name) : ''; return w ? `<small class="ex-word">${esc(w)}</small>` : ''; };
/* Ein deutscher Satz zu Namen wie „Dead Bug“, leer bei Namen, die für sich sprechen */
const plainWords = (name) => { const e = catEntry(name); return (e && (CAT.words || {})[e.n]) || ''; };
const isStretch = (name) => exGroup(name) === 'mobil', isBand = (name) => (catEntry(name) || {}).e === 'band', isSteady = (name) => (catEntry(name) || {}).n === 'Einbeinstand', noKg = (name) => ['mobil', 'cardio', 'laufen'].includes(exGroup(name)) || isBand(name) || isSteady(name);
function guideFor(name) {
  const k = exSlug(name);
  if (S.exinfo[k]) return S.exinfo[k];
  if (GUIDES[k]) return GUIDES[k];
  const e = catEntry(name), bare = String(name || '').replace(/\s+mit band$/i, '');
  if (!e) return bare !== name && ASSISTED.test(name) ? guideFor(bare) : null; // „Dips mit Band“ gehen wie Dips
  return GUIDES[exSlug(e.n)] || [e.n].concat(e.a || []).map((n) => GUIDES[exSlug(n)]).find(Boolean) || null;
}
/* Dieselbe Bewegung zuerst: Fly für Fly, Bein nach hinten für Bein nach hinten */
const MOVES = [/fly|pec deck|fliegende/i, /kickback/i, /abdukt/i, /thrust|bridge/i, /crunch|bauchmaschine|sit-up|twist/i, /beinheben/i, /stütz|plank|dead bug|pallof|wheel/i, /gehen/i, /trizepsdrücken|trizepsmaschine/i, /über kopf|overhead|french/i, /scott|schrägbank-curls|bayesian/i];
const moveOf = (n) => MOVES.findIndex((re) => re.test(n));
/* Alternativen beim Tauschen: erst dieselbe Bewegung und Gruppe, dann verwandte. Nur was es am Trainingsort gibt (Plan oder Profil).
   Zuletzt kommt, was für Anfänger anspruchsvoll ist, zu Hause selten da ist oder zu den Beschwerden nicht passt. */
function catAlternatives(name, plan) {
  const g = exGroup(name); if (!g) return [];
  const self = exSlug(name), selfE = catEntry(name), seen = new Set([self]);
  const fresh = (e) => { const k = exSlug(e.n); if (e === selfE || seen.has(k)) return false; seen.add(k); return true; };
  const from = (gs) => (gs || []).flatMap((ag) => CAT.exercises.filter((e) => e.g === ag)).filter(fresh);
  const pf = withAge(S.profile || {}), at = plan && plan.place ? { equipment: plan.place, gear: plan.gear } : pf, known = Array.isArray(at.gear), home = isHome(at.equipment);
  const can = (e) => (known ? canDo(e, at) : !EQ_ALLOW[at.equipment] || EQ_ALLOW[at.equipment].includes(e.e || 'gym')), all = from([g].concat((CAT.groups[g] || {}).alt || [])).filter((e) => !isSteady(e.n) || careOf(pf).includes('alter')); // Einbeinstand ersetzt nur ab 60 etwas
  let fit = all.filter(can);
  if (fit.length < 2) fit = fit.concat(from(SLOT_FALLBACK[g] || (g === 'schulter' ? ['brust'] : [])).filter(can)); // ohne Geräte zum Beispiel Liegestütze statt Trizeps am Kabel
  // Gibt es die bisherige Übung dort selbst nicht, trainiert man offenbar woanders: dann alles zeigen
  const list = selfE && !can(selfE) ? all : fit, begin = (plan && !LIFTING.includes(plan.type) ? levelFor(plan.type) : liftLevel(plan || curPlan())) === 'anfaenger', pref = begin ? EQ_PREF.anfaenger : null;
  const hard = (e) => (e.d && begin) || (home && !known && !!e.q) || !careOk(e, pf) || (e.e === 'band' && !home) ? 1 : 0;
  const area = (n) => Object.keys(MOBIL).find((k) => MOBIL[k].includes(n)) || '';
  const far = (e) => (!selfE ? 0 : (e.g !== g ? 2 : 0) + (g === 'mobil' ? +(area(e.n) !== area(selfE.n)) : g === 'cardio' ? +((e.m || '') !== (selfE.m || '')) : +(moveOf(e.n) !== moveOf(selfE.n)) + +(!!e.i !== !!selfE.i)));
  return list.map((e, i) => ({ e, i })).sort((a, b) => hard(a.e) - hard(b.e) || far(a.e) - far(b.e) || (pref ? pref.indexOf(a.e.e) - pref.indexOf(b.e.e) : 0) || +!!a.e.x - +!!b.e.x || a.i - b.i).slice(0, 9).map(({ e }) => ({ name: e.n, why: e.t || '' }));
}
/* Nächste leichtere (dir -1) oder schwerere (dir 1) Variante, die mit der Ausstattung geht, sonst '' */
function variantOf(name, dir) {
  const e = catEntry(name), l = e && (CAT.steps || []).find((x) => x.includes(e.n)), pf = withAge(S.profile || {}); if (!l) return '';
  for (let i = l.indexOf(e.n) + dir; i >= 0 && i < l.length; i += dir) { const x = catEntry(l[i]); if (x && canDo(x, pf) && careOk(x, pf)) return x.n; }
  return '';
}
/* Übungssuche beim Tippen: findet "Bank" in Bankdrücken, Flachbank KH, Schrägbankdrücken … und bei „Bizeps“ alle Übungen dafür */
const EQ_LABEL = { lh: 'Langhantel', kh: 'Kurzhantel', kg: 'Eigengewicht', gym: 'Gerät oder Kabel', band: 'Band', frei: 'Ohne Gerät', hyrox: 'Hyrox' };
const EQ_SYN = { lh: ['lh', 'langhantel'], kh: ['kh', 'kurzhantel'], kabel: ['kabel', 'seil'] };
const MUSCLE_WORDS = [[/^(brust|chest)$/, ['brust']], [/^(ruecken|lat|latissimus|back)$/, ['lat', 'rudern']], [/^schultern?$/, ['schulter', 'seitheben', 'hintere']], [/^(bizeps|biceps)$/, ['bizeps']], [/^(trizeps|triceps)$/, ['trizeps']], [/^arme?$/, ['bizeps', 'trizeps']],
  [/^(beine?|oberschenkel|legs?)$/, ['beine', 'strecker', 'beuger', 'lunges']], [/^(po|gesaess|glutes?)$/, ['po', 'hinge']], [/^(waden?|calves)$/, ['waden']], [/^(bauch|core|rumpf|abs)$/, ['core']], [/^nacken$/, ['nacken', 'mobil']], [/^(cardio|ausdauer)$/, ['cardio', 'laufen']], [/^(dehnen|mobilitaet|stretching)$/, ['mobil']]];
const normQ = (v) => exSlug(v).replace(/-/g, ' ');
/* Abstand zweier Wörter in Tippfehlern (Levenshtein), bricht ab `max` ab */
function typos(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = row; if (Math.min(...row) > max) return max + 1; }
  return prev[b.length];
}
/* „Kniebeugn“ → Kniebeuge. Nur wenn genau eine Übung klar am nächsten ist */
function nearEntry(name) {
  const q = exSlug(name); if (q.length < 4 || catEntry(name)) return null;
  const max = q.length < 7 ? 1 : 2; let best = null, d0 = max + 1;
  Object.keys(CAT_BY).forEach((k) => { const d = typos(q, k, max); if (d < d0) { d0 = d; best = CAT_BY[k]; } });
  return best;
}
function exSearch(q, limit) {
  const toks = normQ(q).split(' ').filter(Boolean), pf = S.profile || {};
  if (!toks.length || (toks.length === 1 && toks[0].length < 2)) return [];
  const groups = toks.length === 1 ? (MUSCLE_WORDS.find(([re]) => re.test(toks[0])) || [])[1] : null;
  // „Rücken“ steckt in „Bankdrücken“: Mitten im Wort zählt ein Treffer nur, wenn nicht nach einem Muskel gesucht wird
  const inWord = (txt, t) => (groups ? txt.split(' ').some((w) => w.startsWith(t)) : txt.includes(t));
  const hasTok = (txt, eq, t) => inWord(txt, t) || (t.length > 4 && /[ens]$/.test(t) && inWord(txt, t.replace(/(en|n|s|e)$/, ''))) || (EQ_SYN[t] || []).some((y) => txt.includes(y)) || (EQ_SYN[eq] && EQ_SYN[eq].includes(t));
  const score = (names, eq) => {
    let best = 0;
    names.forEach((n, ai) => {
      const txt = normQ(n);
      if (!toks.every((t) => hasTok(txt, eq, t))) return;
      const sc = (txt === toks.join(' ') ? 5 : txt.startsWith(toks[0]) ? 4 : txt.split(' ').some((w) => w.startsWith(toks[0])) ? 3 : 2) - (ai ? 0.5 : 0);
      best = Math.max(best, sc);
    });
    return best;
  };
  const out = [], hint = (e) => [EQ_LABEL[e.e], (CAT.groups[e.g] || {}).label].filter(Boolean).join(' · ');
  CAT.exercises.forEach((e) => {
    let sc = Math.max(score([e.n].concat(e.a || []), e.e), groups && groups.includes(e.g) ? 3 - groups.indexOf(e.g) * 0.1 : 0); if (!sc) return;
    if (!canDo(e, pf)) sc -= 1.2; // das passende Gerät zuerst
    if (e.x) sc -= 0.3;
    const twin = out.find((o) => o.name === e.n); // manche Übung steht in zwei Gruppen, in der Suche nur einmal
    if (!twin) out.push({ name: e.n, hint: hint(e), sc }); else if (sc > twin.sc) Object.assign(twin, { hint: hint(e), sc });
  });
  // eigene Übungen aus Plänen und Verlauf, die nicht im Katalog stehen. Was gerade getippt wird, steht schon im Plan und zählt nicht
  const own = new Set();
  S.plans.forEach((p) => p.days.forEach((d) => d.exercises.forEach((x) => own.add(x.name))));
  S.workouts.slice(0, 200).forEach((w) => (w.exercises || []).forEach((x) => own.add(x.name)));
  own.forEach((n) => { if (!n || catEntry(n) || normQ(q).startsWith(normQ(n))) return; const sc = score([n], null); if (sc) out.push({ name: n, hint: 'Eigene Übung', sc: sc + 0.25 }); });
  if (!out.length) { const e = nearEntry(q); if (e) out.push({ name: e.n, hint: hint(e), sc: 1 }); }
  return out.sort((a, b) => b.sc - a.sc || (groups ? 0 : a.name.length - b.name.length || a.name.localeCompare(b.name, 'de'))).slice(0, limit || 8);
}
/* Supersätze: aufeinanderfolgende Übungen, bei denen die vorige "ss" hat, bilden eine Gruppe (A1, A2, …). Ab drei Übungen ist es ein Zirkel, bei nur einem reichen Zahlen */
function ssInfo(list) {
  const info = list.map(() => null); let g = 0;
  for (let i = 0; i < list.length - 1; i++) {
    if (!list[i].ss || (i > 0 && list[i - 1].ss)) continue;
    let j = i; while (j + 1 < list.length && list[j].ss) j++;
    const L = String.fromCharCode(65 + (g++ % 26));
    for (let k = i; k <= j; k++) info[k] = { tag: L + (k - i + 1), start: i, end: j, first: k === i, last: k === j, zirkel: j - i >= 2 };
  }
  if (g === 1) info.forEach((x) => { if (x && x.zirkel) x.tag = x.tag.slice(1); });
  return info;
}
function detectMode(name, reps) {
  const e = catEntry(name), grp = CAT.groups[e ? e.g : exGroup(name)] || {};
  if (e && e.m) return e.m;
  const cm = grp.m || null, r = str(reps).toLowerCase();
  if (sportOf(name)) return /\d\s*(km|m)\b/.test(r) ? 'strecke' : 'zeit';
  if (cm === 'strecke' && !(!e && /\d\s*(s|sek|sec|min)\b/.test(r))) return 'strecke';
  if (/\d\s*(km|m)\b/.test(r)) return 'strecke';
  if (/\d\s*(s|sek|sec|min)\b/.test(r) || /\d:\d\d/.test(r)) return 'zeit';
  return cm || 'kraft';
}
const modeOf = (ex) => (ex && MODES.some((m) => m.id === ex.mode) ? ex.mode : detectMode(ex && ex.name, ex && ex.reps));
/* Gewichtsschritte: was an Gerät oder Hantel wirklich geht. Eigene Einstellung > aus Einträgen gelernt > nach Gerät.
   Kurzhanteln gibt es bis 10 kg meist in 1-kg-Schritten (KH_FINE), darüber in 2-kg-Schritten */
const STEP_EQ = { lh: 2.5, kh: 2, gym: 2.5, kg: 2.5, frei: 2.5, hyrox: 2.5 };
const STEPS = [5, 2.5, 2, 1.25, 1], KH_FINE = 10;
function stepAuto(name) {
  const e = catEntry(name), kh = !!e && e.e === 'kh', base = STEP_EQ[e && e.e] || 2.5, key = String(name || '').trim().toLowerCase(), ws = new Set(), tops = new Set(), recent = new Set();
  let n = 0;
  for (const w of S.workouts.slice(0, 80)) (w.exercises || []).forEach((x) => {
    if (String(x.name || '').trim().toLowerCase() !== key) return;
    const v = x.sets.filter((st) => st.weight > 0 && !st.drop && !(kh && st.weight <= KH_FINE && st.weight % 1 === 0)).map((st) => st.weight);
    v.forEach((k) => { ws.add(k); if (n < 3) recent.add(k); }); if (v.length) { tops.add(Math.max(...v)); n++; }
  });
  if (ws.size < 3) return base;
  const fits = (set, stp) => [...set].every((v) => Math.abs(v / stp - Math.round(v / stp)) < 1e-6);
  // Ein einzelner krummer Eintrag von früher macht aus 2,5-kg-Scheiben keine 1-kg-Schritte
  if (n > 3 && fits(recent, base) && !fits(ws, base)) return base;
  // Passt gar kein Schritt (18, 20 und 22,5 kg), ist an der Langhantel ein Eintrag krumm. Am Gerät gibt es solche Stapel wirklich
  if (!fits(ws, base)) return STEPS.find((stp) => fits(ws, stp)) || (e && e.e === 'lh' ? base : 1);
  // Größere Schritte als üblich nur an Geräten und erst nach drei verschiedenen Arbeitsgewichten: Drei Aufwärmsätze mit 40, 50 und 60 kg heißen nicht, dass es dazwischen nichts gibt
  return (!e || e.e === 'gym') && tops.size > 2 && fits(ws, 5) ? 5 : base;
}
const stepFor = (name) => { const o = S.exset[exSlug(name)]; return o && o.step > 0 ? o.step : stepAuto(name); };
const roundStep = (x, stp) => Math.max(stp, Math.round(x / stp + 1e-9) * stp);
/* Eigene Gewichte eines Geräts, z. B. Kabelturm 5, 7, 9, 14, 18 …: aufsteigend, auch ein einziges geht (nur ein Paar Hanteln). Gehen vor jedem festen Schritt. */
/* Leerstange: Unter 20 kg gibt es an der Langhantel nichts, außer man hat selbst schon weniger eingetragen (leichtere Stange, nur Scheiben gezählt) */
const BAR_KG = 20, LIGHT_BAR = /curl|french|sz|landmine|t-bar/i;
function barMin(name) {
  const e = catEntry(name); if (e ? e.e !== 'lh' || LIGHT_BAR.test(e.n) : !/langhantel|\blh\b/i.test(name) || LIGHT_BAR.test(name)) return 0;
  const seen = loggedWeights(name); return seen.length && seen[0] < BAR_KG ? seen[0] : BAR_KG;
}
const ownWeights = (name) => { const o = S.exset[exSlug(name)]; return o && Array.isArray(o.weights) && o.weights.length ? o.weights : null; };
/* Kabelturm: Nur dort hängen verschiedene Übungen am selben Gewicht. Eine Maschine hat ihr eigenes */
const onCable = (n) => /kabel|cable|seil|pull-?down|push-?down|latzug|latzieh|face.?pull|pallof|rope.?pull|bayesian|crossover/i.test(`${n} ${catName(n)}`);
const onStep = (v, stp) => Math.abs(v / stp - Math.round(v / stp)) < 1e-6;
/* Gewichte der letzten drei normalen Trainings einer Übung, mit all die der letzten sechs samt Deload */
function lateWeights(name, all) {
  const key = String(name || '').trim().toLowerCase(), ws = new Set(); let n = 0;
  for (const w of S.workouts) {
    if (w.deload && !all) continue;
    const l = (w.exercises || []).filter((x) => String(x.name || '').trim().toLowerCase() === key).flatMap((x) => x.sets.filter((s) => s.weight > 0 && (all || !s.drop)).map((s) => s.weight));
    l.forEach((v) => ws.add(v)); if (l.length && ++n >= (all ? 6 : 3)) break;
  }
  return [...ws].sort((a, b) => a - b);
}
/* Steht die Liste vom Kabelturm schon bei einer anderen Übung und passt alles dazu, was hier zuletzt eingetragen wurde, gilt sie auch hier. Mindestens ein Gewicht muss
   krumm sein (18 oder 23 kg), denn 30 kg gibt es fast überall. Ein eigener Schritt geht vor, solange er zu den Einträgen passt. exset.other = anderes Gerät, selbst gesagt */
function likeWeights(name, any) {
  const o = S.exset[exSlug(name)] || {}; if ((o.other && !any) || (o.weights || []).length || !onCable(name)) return null;
  const lists = Object.entries(S.exset).filter(([k, v]) => v && Array.isArray(v.weights) && v.weights.length > 3 && onCable(k)); if (!lists.length) return null;
  const seen = lateWeights(name), late = lateWeights(name, true); if (!seen.length || (o.step > 0 && late.every((v) => onStep(v, o.step)))) return null;
  const fit = lists.filter(([, v]) => seen.every((x) => v.weights.includes(x)) && late.some((x) => !onStep(x, 2.5) && v.weights.includes(x))), same = (a) => fit.filter(([, v]) => String(v.weights) === String(a[1].weights)).length;
  const best = fit.sort((a, b) => same(b) - same(a))[0]; return best ? { list: best[1].weights, key: best[0] } : null;
}
const listFor = (name) => ownWeights(name) || (likeWeights(name) || {}).list || null;
/* Kurzhanteln stehen für alle Übungen im selben Ständer: Wer zuletzt irgendwo 6, 7, 8 oder 9 kg hatte, hat unter 10 kg auch mit 2,5-kg-Schritten die kleinen */
const khSmall = (stp) => S.workouts.slice(0, 40).some((w) => !w.deload && (w.exercises || []).some((x) => (catEntry(x.name) || {}).e === 'kh' && x.sets.some((s) => s.weight > 0 && s.weight < KH_FINE && s.weight % 1 === 0 && !onStep(s.weight, stp))));
/* „Meine Hanteln gehen bis … kg“ im Profil. Wer schon schwerer trainiert hat, wird nicht gebremst */
function khTop(name) {
  const pf = S.profile || {}, v = num(pf.khMax), e = catEntry(name); if (!(v > 0) || !isHome(pf.equipment) || !(e ? e.e === 'kh' : /kurzhantel|\bkh\b/i.test(name))) return Infinity;
  const seen = loggedWeights(name); return Math.max(v, seen.length ? seen[seen.length - 1] : 0);
}
/* Alle Gewichte, die es für die Übung gibt: nächstliegendes, nächst schwereres, nächst leichteres. Am Ende der Liste bleibt es beim letzten. */
function ladder(name) {
  const l = listFor(name), stp = stepFor(name);
  if (!l) {
    const fine = stp >= STEP_EQ.kh && (catEntry(name) || {}).e === 'kh' && ((stp === STEP_EQ.kh && !((S.exset[exSlug(name)] || {}).step > 0)) || khSmall(stp)) ? KH_FINE : 0; // leichte Kurzhanteln in 1-kg-Schritten
    const min = Math.max(fine ? 1 : stp, barMin(name)), top = khTop(name), r = (x) => Math.min(top, Math.max(min, !fine || x >= fine + 1 ? roundStep(x, stp) : Math.min(fine, Math.round(x + 1e-9))));
    return { own: null, step: stp, min, round: r, up: (x) => (x >= top ? x : x < fine - 1e-9 ? Math.min(top, Math.floor(x + 1e-9) + 1) : r(x + stp)), down: (x) => (x <= fine + 1e-9 ? Math.max(min, Math.ceil(x - 1e-9) - 1) : r(x - stp)) };
  }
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
  return { list: nums.slice(0, 80), error: '' };
}
/* Bisher eingetragene Gewichte einer Übung, aufsteigend */
function loggedWeights(name) {
  const key = String(name || '').trim().toLowerCase(), ws = new Set();
  for (const w of S.workouts) (w.exercises || []).forEach((x) => { if (String(x.name || '').trim().toLowerCase() === key) x.sets.forEach((s) => { if (s.weight > 0) ws.add(s.weight); }); });
  return [...ws].sort((a, b) => a - b);
}
/* Körpergewicht zählt bei manchen Übungen mit (Anteil `b` im Katalog): Klimmzüge mit 10 kg sind bei 80 kg Körpergewicht in Wahrheit 90 kg */
function bodyShare(name) {
  const e = catEntry(name); if (e) return e.b || 0;
  const k = exSlug(name), r = (CAT.body || []).find(([re]) => re.test(k)); return r ? r[1] : 0;
}
const noteOf = (name) => { const n = S.exnotes[exSlug(name)]; return n && n.text ? n.text : ''; };
