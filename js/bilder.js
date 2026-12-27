'use strict';

/* ---------- Übungsbilder: eigene 3D-Figur, zu jeder Übung ein kurzes Video in Dauerschleife ---------- */
// Alles selbst gebaut (Figur, Geräte, Bewegungen), keine fremden Bildrechte. Die Dateien sind zu groß für die App selbst und liegen daneben in satzbuch-bilder/:
// <dunkel|hell>-<blau|rot>/<exSlug vom Katalognamen>.mp4, dazu .jpg (erstes Bild) und -k.jpg (klein, für Listen). Was einmal geladen war, hebt der Service Worker auf.
const PIC_DIR = '../satzbuch-bilder/', PIC_V = 1; // hochzählen, wenn Dateien ersetzt werden
const MUS_COLORS = [['', 'Blau'], ['rot', 'Rot']], musNow = () => document.documentElement.getAttribute('data-muskel') || '';
/* Farbe der trainierten Muskeln: gilt wie Darstellung und Schrift nur auf diesem Gerät. Gesetzt wird sie beim Start in js/anfang.js */
function setMus(v) {
  if (v) document.documentElement.setAttribute('data-muskel', v); else document.documentElement.removeAttribute('data-muskel');
  try { if (v) localStorage.setItem('satzbuch.muskel', v); else localStorage.removeItem('satzbuch.muskel'); } catch (e) { /* storage blocked */ }
  picSwap();
}
const isDark = () => themeNow() === 'dark' || (themeNow() === 'auto' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
/* Bilder gibt es für jede Übung im Katalog. „Dips mit Band“ gehen wie Dips */
const picSlug = (name) => { const e = catEntry(name) || (ASSISTED.test(name) && catEntry(String(name).replace(/\s+mit band$/i, ''))); return e ? exSlug(e.n) : ''; };
const picSet = () => `${isDark() ? 'dunkel' : 'hell'}-${musNow() || 'blau'}`, picSrc = (slug, end) => `${PIC_DIR}${picSet()}/${slug}${end}?${PIC_V}`;
/* Kleines Bild für Listen. Bei eigenen Übungen oder ohne Netz bleibt die Hantel stehen. Was gerade nicht zu laden war, fragt die App erst nach einer halben Minute wieder an, nicht bei jedem Neuzeichnen */
const picBad = new Map(), picOk = (src) => Date.now() - (picBad.get(src) || 0) > 3e4;
const picIn = (name) => { const s = picSlug(name), src = s && picSrc(s, '-k.jpg'); return `${svgI('dumb', 22)}${s && picOk(src) ? `<img src="${src}" alt="" decoding="async" draggable="false">` : ''}`; };
const picThumb = (name) => `<span class="pic">${picIn(name)}</span>`;
/* Großes Video in der Anleitung */
const filmBox = (name) => { const s = picSlug(name); return s ? `<div class="film" data-film="${s}" data-at="blatt" data-name="${esc(name)}"><button type="button" data-act="film"></button></div>` : ''; };

/* Es gibt höchstens zwei Videos: eins in der Anleitung, eins bei der Übung, die gerade dran ist. Sie werden nach jedem Neuzeichnen wieder eingesetzt und laufen dabei weiter */
const FILMS = {}, filmBlobs = new Map();
/* iPhones holen Videos in Teilstücken, und die kann der Service Worker nicht aus seinem Speicher liefern. Einmal ganz geladen, läuft es immer, auch ohne Netz */
function filmLoad(src) {
  const old = filmBlobs.get(src); if (old) return old;
  const p = fetch(src).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => URL.createObjectURL(new Blob([b], { type: 'video/mp4' })));
  filmBlobs.set(src, p); p.catch(() => filmBlobs.delete(src));
  if (filmBlobs.size > 8) for (const [k, q] of filmBlobs) if (k !== src && !Object.values(FILMS).some((v) => v.dataset.src === k)) { filmBlobs.delete(k); q.then((u) => URL.revokeObjectURL(u), () => {}); break; }
  return p;
}
function filmState(v) {
  const b = v.parentNode && v.parentNode.querySelector('[data-act="film"]'); if (!b) return;
  b.innerHTML = svgI(v.paused ? 'play' : 'pause', 20); b.setAttribute('aria-label', v.paused ? 'Video abspielen' : 'Video anhalten');
}
const filmPlay = (v) => { if (v.src && !v.dataset.halt) { const p = v.play(); if (p) p.catch(() => {}); } }; // im Stromsparmodus erlaubt das iPhone kein Abspielen von allein, dann zeigt der Knopf „Abspielen“
function filmIn(box) {
  const at = box.dataset.at, src = picSrc(box.dataset.film, '.mp4'); let v = FILMS[at]; if (!picOk(src)) { box.classList.add('leer'); return; }
  if (!v) {
    v = FILMS[at] = document.createElement('video'); v.muted = v.loop = v.playsInline = true; ['muted', 'loop', 'playsinline'].forEach((k) => v.setAttribute(k, '')); v.preload = 'auto'; v.tabIndex = -1;
    v.onplay = v.onpause = () => filmState(v);
  }
  if (v.dataset.src !== src) {
    v.dataset.src = src; v.dataset.halt = calmMotion() ? '1' : ''; v.poster = picSrc(box.dataset.film, '.jpg'); if (v.src) { v.removeAttribute('src'); v.load(); }
    filmLoad(src).then((u) => { if (v.dataset.src === src) { v.src = u; filmPlay(v); } }, () => { picBad.set(src, Date.now()); if (v.dataset.src === src) { v.dataset.src = ''; if (v.parentNode) v.parentNode.classList.add('leer'); v.remove(); } });
  }
  v.setAttribute('aria-label', `${box.dataset.name}: So geht die Bewegung`);
  if (v.parentNode !== box) box.insertBefore(v, box.querySelector('[data-act="film"]')); // null = ans Ende
  if (v.paused) filmPlay(v);
  filmState(v);
}
const picFill = () => document.querySelectorAll('[data-film]').forEach(filmIn);
/* Andere Farbe oder Darstellung gewählt: dieselben Bilder und Videos in der neuen Fassung */
function picSwap() {
  document.querySelectorAll('.pic img').forEach((i) => { const a = i.getAttribute('src'), n = a.replace(/(?:dunkel|hell)-[a-z]+(?=\/[^/]*$)/, picSet()); if (n !== a) i.src = n; });
  picFill();
}
function filmTap(box) { const v = box.querySelector('video'); if (!v) return; v.dataset.halt = v.paused ? '' : '1'; if (v.paused) filmPlay(v); else v.pause(); }
document.addEventListener('error', (ev) => { const t = ev.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.pic')) { picBad.set(t.getAttribute('src'), Date.now()); t.remove(); } }, true);

/* Im Studio ist der Empfang oft schlecht: Die Videos des gewählten Trainingstags lädt die App nach und nach schon vorher */
let picDay = '';
function picAhead(names) {
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller, net = navigator.connection || {}; if (!sw || !navigator.onLine || net.saveData) return;
  const l = [...new Set(names.map(picSlug).filter(Boolean))].flatMap((s) => ['-k.jpg', '.jpg', '.mp4'].map((end) => picSrc(s, end))), key = l.join(); if (!key || key === picDay) return;
  picDay = key; l.reduce((p, u) => p.then(() => (picDay === key ? fetch(u).then((r) => r.arrayBuffer()).catch(() => {}) : 0)), new Promise((r) => setTimeout(r, 1500)));
}
