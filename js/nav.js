/* Satzbuch nav: Scrollen, Seitenwechsel, Zurück-Geste, liegen gelassene Formulare, der Weg zurück zur laufenden Übung, der Schutz vor doppelten Tipps und die Bedienung mit Tastatur und Vorlesefunktion. */
'use strict';

/* ---------- Scrollen ---------- */
/* Es scrollt nur der Kasten #page zwischen Kopfzeile und unterer Leiste, nie das Dokument. Sonst rutscht die Leiste ins Bild, wenn das iPhone die Tastatur noch für offen hält */
const pageEl = $('#page') || document.scrollingElement;
function pageTo(y, smooth) { if (smooth && !calmMotion()) pageEl.scrollTo({ top: y, behavior: 'smooth' }); else pageEl.scrollTop = y; }
const pageOff = (el) => el.getBoundingClientRect().top - pageEl.getBoundingClientRect().top; // Abstand zur Kopfzeile
function pageSee(el, smooth) { pageTo(pageEl.scrollTop + pageOff(el) - 13, smooth); } // holt el direkt unter die Kopfzeile
/* Beim Tippen schiebt das iPhone das ganze Dokument über die Tastatur, und mit zwei Fingern lässt es sich vergrößern. Sonst gehört es immer an seinen Platz, das vergisst das iPhone manchmal */
const pageFree = () => FIELD.test((document.activeElement || document.body).tagName) || ((window.visualViewport || {}).scale || 1) > 1.01;
let homeT = 0;
function pageHome() {
  document.body.classList.toggle('page-free', pageFree()); clearTimeout(homeT);
  homeT = setTimeout(() => { if (!pageFree() && (window.visualViewport ? window.visualViewport.pageTop : window.scrollY) > 0.5) window.scrollTo(0, 0); }, 350);
}
['focusin', 'focusout', 'visibilitychange'].forEach((t) => document.addEventListener(t, pageHome)); window.addEventListener('scroll', pageHome);
if (window.visualViewport) ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, pageHome));
/* Tastatur: Pfeile, Bild auf und ab blättern auch dann, wenn die Auswahl gerade in der Kopfzeile oder der Leiste steht */
document.addEventListener('keydown', (ev) => {
  const a = document.activeElement || document.body, h = pageEl.clientHeight * 0.9, by = { ArrowDown: 60, ArrowUp: -60, PageDown: h, PageUp: -h, ' ': ev.shiftKey ? -h : h, Home: -1e6, End: 1e6 }[ev.key];
  if (!by || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || sheetNow || pageEl.contains(a) || FIELD.test(a.tagName) || (ev.key === ' ' && a.matches(FOCUSABLE))) return;
  ev.preventDefault(); pageTo(pageEl.scrollTop + by);
});

/* ---------- Angefangene Formulare ---------- */
/* Sie gehören zu ihrer Seite. Wer kurz woandershin geht, findet sie beim Zurückkommen wieder. Den Abgleich mit dem Konto halten sie dort nicht auf */
const FORMS = ['nutAdd', 'goalEdit', 'goalDraft', 'bodyEdit', 'meEdit', 'trainEdit', 'bodyProf', 'hed', 'epEdit'], PARK_MAX = 3 * 3600e3;
let parked = {}; // {Ansicht: {at, y, ui}}
function parkForms(view) {
  const ui = {}, na = S.ui.nutAdd;
  if (na && na.ctl) na.ctl.abort(); // laufende Suche beenden, das Formular geht einen Schritt zurück
  if (na && na.step === 'busy') { na.step = na.back || 'menu'; na.ctl = null; na.error = null; }
  if (nutIdle(na)) S.ui.nutAdd = null; // alles eingetragen, da ist nichts angefangen
  FORMS.forEach((k) => { if (S.ui[k]) ui[k] = S.ui[k]; S.ui[k] = null; });
  parked[view] = { at: Date.now(), y: pageEl.scrollTop, ui };
}
/* Holt die Formulare einer Seite zurück und sagt, wohin gescrollt wird */
function takeForms(view, back) {
  const k = parked[view]; delete parked[view];
  if (!k || Date.now() - k.at > PARK_MAX) return 0;
  if (k.ui.nutAdd && k.ui.nutAdd.day && k.ui.nutAdd.day !== S.ui.nutDate) delete k.ui.nutAdd; // inzwischen ist ein anderer Tag offen
  Object.assign(S.ui, k.ui);
  return back || Object.keys(k.ui).length ? k.y : 0;
}

/* ---------- Verlauf für die Zurück-Geste ---------- */
/* Jeder Eintrag kennt seine Nummer und seine Ansicht. Ein Platzhalter (g) liegt über der Seite, solange ein Fenster offen ist: So schließt „Zurück“ das Fenster, statt die Seite zu wechseln */
let navPos = 0, navG = false;
const navLog = [];
function navSet(mode, view, g) {
  if (mode === 'push') navPos++;
  navLog[navPos] = view; navLog.length = navPos + 1; navG = !!g;
  try { history[mode === 'push' ? 'pushState' : 'replaceState']({ i: navPos, v: view, g: g ? 1 : 0 }, '', '#' + view); } catch (e) { /* Verlauf gesperrt */ }
}
function navBoot(view) { const st = history.state; navPos = st && st.i > 0 ? st.i : 0; navSet('replace', view); }
function show(view, back) {
  closeTerm();
  if (S.view === view) { render(); return; }
  stopLiveScan(); parkForms(S.view);
  S.view = view;
  ['confirm', 'undoFood', 'exs', 'entry', 'skipped', 'trainDay', 'push', 'epUndo'].forEach((k) => { S.ui[k] = null; });
  const y = takeForms(view, back);
  render(); pageTo(y);
  if (!seen(curEl())) focusTop(); // der Knopf hierher ist weg: mit der Überschrift der neuen Seite weitermachen
}
function go(view) {
  if (S.view !== view) { S.ui.cameFrom = S.view; S.ui.swapped = null; }
  // merken, woher man auf eine Unterseite kam, damit „Zurück“ dorthin führt
  if (S.view !== view && PAGES[view] && PAGES[view].up) S.ui.back = Object.assign({}, S.ui.back, { [view]: S.view });
  if (navLog[navPos] !== view) navSet(navG ? 'replace' : 'push', view);
  show(view, false);
}
/* Pfeil oben links: Er geht denselben Weg wie die Wischgeste, sonst stünde man danach wieder auf der verlassenen Seite */
let navWait = -1500; // bis der Browser einen Schritt zurück gegangen ist, zählt ein zweiter Tipp nicht, sonst ginge es zwei Seiten zurück
function goBack() {
  const to = backTarget(), at = navPos - (navG ? 1 : 0);
  if (performance.now() < navWait) return;
  if (at > 0 && navLog[at - 1] === to) { navWait = performance.now() + 500; history.go(at - 1 - navPos); return; }
  navSet('replace', to); show(to, true);
}
const obStep = () => (S.ui.ob && !(accGate() && !S.ui.ob.test) && !GATE_VIEWS.includes(S.view) ? obPos(S.ui.ob.page) : epAsking() ? S.ui.epEdit.step + 1 : 0); // offene Frage im Einstieg oder im Essensplan
const winOpen = () => !!(bridgeJob || !$('#scanner').hidden || S.ui.term || S.ui.entry || S.ui.data || S.ui.exs || S.ui.confirm);
const layerOpen = () => winOpen() || obStep() > 0;
/* Schließt das oberste offene Fenster. false = es war keins offen */
function closeLayer() {
  if (bridgeJob) closeBridge();
  else if (!$('#scanner').hidden) { stopLiveScan(); if (S.ui.nutAdd) { S.ui.nutAdd.step = nutHome(S.ui.nutAdd); render(); } }
  else if (S.ui.term) closeTerm();
  else if (S.ui.entry) { S.ui.entry = null; render(); }
  else if (S.ui.data) { S.ui.data = null; renderData(); }
  else if (S.ui.exs) { const b = $('#ex-title-close'); if (b) b.click(); else { S.ui.exs = null; render(); } }
  else if (S.ui.confirm) { S.ui.confirm = null; render(); }
  else if (obStep() > 0) { if (epAsking()) epAct('ep-back', {}); else obAct('ob-back', {}); }
  else return false;
  return true;
}
function navGuard(more) { if (layerOpen() && (!navG || more)) navSet('push', S.view, true); }
window.addEventListener('popstate', (ev) => {
  const st = ev.state, jump = performance.now() < navWait + 1500; navWait = -1500; // jump = der Pfeil oben hat das Ziel schon genannt
  if (!st || st.i == null) { // Adresse von Hand geändert
    const h = location.hash.slice(1); navPos++; navSet('replace', VIEWS[h] ? h : S.view); show(navLog[navPos], false); return;
  }
  const back = st.i < navPos, idle = navG; navPos = st.i; navG = !!st.g; navLog[navPos] = st.v;
  if (back && !jump && layerOpen()) { closeLayer(); if (!idle && st.v !== S.view) navSet('push', S.view); navGuard(); return; }
  if (back && !jump && (idle || navG)) { history.back(); return; } // leerer Platzhalter: gleich weiter
  if (navG && !jump) return;
  if (VIEWS[st.v] && st.v !== S.view) show(st.v, back);
});

/* ---------- Zurück zur laufenden Übung ---------- */
/* Von der Pausenleiste oder aus einer Benachrichtigung: alles schließen, was darüber liegt, und zur Übung springen, die gerade dran ist */
function goCurrentEx() {
  while (winOpen() && closeLayer());
  if (S.ui.ob) return;
  const here = S.view === 'training';
  go('training');
  toCurrentEx(here);
}
function toCurrentEx(smooth) { const el = document.querySelector('.ex-card.current'); if (!el) return; pageSee(el, smooth); focusTo(el.querySelector('h3')); }

/* ---------- Doppelte Tipps ---------- */
/* Nach einem Wechsel liegt unter dem Finger etwas anderes als eben. Ein schneller zweiter Tipp trifft dann den falschen Knopf und zählt deshalb kurz nicht */
const TAP_LOCK = 450;
let tapUntil = 0, tapOk = null;
function lockTaps(ok) { tapUntil = performance.now() + TAP_LOCK; tapOk = ok || null; }
document.addEventListener('click', (ev) => {
  if (!ev.isTrusted || performance.now() >= tapUntil || (tapOk && tapOk(ev.target))) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
}, true);
const scene = () => { const u = S.ui, p = u.ep || {}; return [S.view, u.ob ? u.ob.page : '', u.epEdit ? u.epEdit.step : '', p.tab, p.day, p.open, p.swap, p.ing, u.confirm ? u.confirm.kind : '', !!u.exs, !!u.entry, !!u.data, !!u.term, !!bridgeJob, $('#scanner').hidden, u.nutAdd ? u.nutAdd.step : '', !!u.goalEdit, !!u.bodyEdit, !!u.bodyProf, !!u.meEdit, !!u.trainEdit, !!u.hed, !!S.active, S.gen ? S.gen.status : ''].join('|'); };
/* Um jeden Tipp herum: Hat sich etwas geöffnet oder gewechselt, gelten beide Regeln von oben */
function aroundTap(run, ev) {
  const was = scene(), step = obStep(), nav = ev.target.closest('[data-nav]'), locked = tapUntil, outer = tapEl;
  if (ev.isTrusted) tapEl = ev.target.closest(FOCUSABLE);
  run(); tapEl = outer;
  if (tapUntil === locked && scene() !== was) lockTaps(nav ? (el) => el.closest('[data-nav]') : null);
  navGuard(obStep() > step);
}

/* ---------- Tastatur und Vorlesefunktion ---------- */
/* Jeder Neuaufbau ersetzt die Knöpfe der Seite. Wer mit der Tastatur oder der Vorlesefunktion bedient, stünde danach wieder ganz oben. Deshalb: merken, was angetippt oder angewählt war, und es danach wieder anwählen.
   Nach einem Tipp mit dem Finger geht das ohne Rahmen, und nie in ein Eingabefeld, sonst ginge die Tastatur auf */
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([type="file"]), select, textarea, summary', FIELD = /^(INPUT|SELECT|TEXTAREA)$/;
/* Was sich auf einer Seite öffnet. In die ersten beiden springt die Auswahl immer, sonst nur, wenn der Knopf dafür verschwindet */
const PANELS = ['.confirm', '.new-ask', '.add-panel', '.body-form', '.body-prof', '.train-form', '.goal-form', '.hed', '.share', '.ed-day.open'], ASKS = 2;
let tabbing = false, tapEl = null, canStay = false; // Tastatur benutzt? · gerade angetippter Knopf · kann der Browser anwählen, ohne zu scrollen?
try { document.createElement('div').focus({ get preventScroll() { canStay = true; return true; } }); } catch (e) { /* alter Browser */ }
const seen = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
function curEl() { const a = document.activeElement; return tapEl && tapEl.isConnected ? tapEl : a && a !== document.body ? a : null; }
function focusTo(el) {
  if (!el || (!tabbing && !canStay)) return;
  if (!el.matches(FOCUSABLE)) el.tabIndex = -1;
  el.classList.toggle('quiet', !tabbing); el.focus({ preventScroll: true });
}
/* Neue Seite: weiter mit ihrer Überschrift. Im Einstieg gibt es keine Kopfzeile, dort zählt die Überschrift darunter */
function focusTop() { const t = $('#page-title'); focusTo(seen(t) ? t : app.querySelector('h1, h2')); }
/* Womit ein Bereich anfängt: Überschrift oder erster Knopf, mit der Tastatur auch ein Eingabefeld */
const headOf = (box) => (box && [...box.querySelectorAll(`h2, h3, h4, strong, ${FOCUSABLE}`)].find((x) => seen(x) && !(x.tagName === 'STRONG' && x.closest('button, a')) && (tabbing || !FIELD.test(x.tagName)))) || box;
/* Nachfrage und Frage nach dem Namen werden als Ganzes angewählt und vorgelesen, sonst der Anfang des Bereichs */
function focusPanel(p, box) {
  if (PANELS.indexOf(p) >= ASKS) { focusTo(headOf(box)); return; }
  const q = [...box.querySelectorAll('strong, p')].slice(0, 2).map((x) => x.textContent.trim()).join(' ');
  if (!box.getAttribute('role')) box.setAttribute('role', 'alertdialog');
  if (!box.getAttribute('aria-label')) box.setAttribute('aria-label', q);
  focusTo(box);
}
/* Die Stelle eines Elements, so beschrieben, dass sie nach dem Neuaufbau wiederzufinden ist */
function focusMark(el) {
  if (!seen(el)) return null;
  const root = el.closest('#app, .sheet') || document.body, all = [...root.querySelectorAll(FOCUSABLE)].filter(seen), own = el.matches(FOCUSABLE);
  const sel = el.id ? `#${CSS.escape(el.id)}` : el.tagName.toLowerCase() + [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  return { root, sel, act: el.dataset.act || '', text: own ? '' : el.textContent, n: own ? all.filter((x) => x.matches(sel)).indexOf(el) : 0, view: app.dataset.view,
    at: all.filter((x) => x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && !x.contains(el)).length, caret: tabbing && el.selectionStart != null ? [el.selectionStart, el.selectionEnd] : null,
    panel: PANELS.find((p) => el.closest(p)) || '', open: PANELS.filter((p) => root.querySelector(p)) };
}
const panelFrom = {}; // Formular oder Nachfrage: von wo sie geöffnet wurde
function focusBack(m) {
  const a = document.activeElement; if (!m || (a !== document.body && seen(a))) return; // inzwischen ist etwas anderes angewählt
  if (m.view !== app.dataset.view) { focusTop(); return; }
  const box = (p) => m.root.querySelector(p), all = [...m.root.querySelectorAll(FOCUSABLE)].filter(seen);
  const near = (l) => l.reduce((x, y) => (!x || Math.abs(all.indexOf(y) - m.at) < Math.abs(all.indexOf(x) - m.at) ? y : x), null);
  const same = m.text ? [...m.root.querySelectorAll(m.sel)].filter((x) => x.textContent === m.text) : all.filter((x) => x.matches(m.sel));
  const fresh = PANELS.find((p) => !m.open.includes(p) && box(p)), from = panelFrom[m.panel];
  if (fresh) panelFrom[fresh] = m;
  if (fresh && (PANELS.indexOf(fresh) < ASKS || !same.length)) { focusPanel(fresh, box(fresh)); return; }
  let el = same[Math.min(Math.max(m.n, 0), same.length - 1)];
  if (!el && m.panel && box(m.panel)) { focusPanel(m.panel, box(m.panel)); return; } // dasselbe Formular, nächster Schritt
  if (!el && m.panel && from && from.root === m.root) { delete panelFrom[m.panel]; focusBack(Object.assign({}, from, { panel: '', open: PANELS, view: app.dataset.view })); return; } // Formular zu: zurück zum Knopf, der es geöffnet hat
  if (!el) el = near(m.act ? all.filter((x) => x.dataset.act === m.act) : []) || all[Math.min(m.at, all.length - 1)];
  if (!el) return;
  if (!tabbing && FIELD.test(el.tagName)) el = headOf(el.closest(PANELS.join()) || el.closest('.panel, section'));
  focusTo(el);
  if (m.caret && el === same[0] && el.setSelectionRange) try { el.setSelectionRange(...m.caret); } catch (e) { /* Feld ohne Markierung */ }
}
/* Vor dem Neuaufbau von root aufrufen, das Ergebnis danach an focusBack geben */
function focusHold(root) { const el = curEl(); return el && root.contains(el) ? focusMark(el) : null; }
/* Offenes Fenster: Dahinter geht für Tastatur und Vorlesefunktion nichts mehr. Beim Öffnen springt die Auswahl hinein, beim Schließen zurück auf den Knopf, der es geöffnet hat */
let sheetNow = null; const sheetFrom = new Map();
function sheetFocus(top) {
  if (top === sheetNow) return;
  const was = sheetNow, back = was && was.hidden ? sheetFrom.get(was) : null, fresh = !!top && !sheetFrom.has(top); sheetNow = top;
  if (was && was.hidden) sheetFrom.delete(was);
  if (fresh) sheetFrom.set(top, back || focusMark(curEl()));
  ['.appbar', '#savewarn', '#lostwarn', '#app', '#restbar', '.tabbar', ...SHEETS].forEach((q) => { const el = $(q); if (el) el.toggleAttribute('inert', !!top && el !== top); });
  queueMicrotask(() => {
    if (sheetNow !== top) return;
    if (fresh) { if (!top.contains(document.activeElement)) focusTo(top.querySelector('.sheet-head .icon-btn') || top.querySelector('button')); } else focusBack(back);
  });
}
document.addEventListener('pointerdown', () => { tabbing = false; }, true);
document.addEventListener('keydown', (ev) => {
  const a = document.activeElement;
  if (/^(Tab|Arrow)/.test(ev.key) || (/^( |Enter)$/.test(ev.key) && a !== document.body && !FIELD.test(a.tagName))) { tabbing = true; a.classList.remove('quiet'); }
  const pop = ev.key === 'Tab' && document.querySelector('.confirm.pop'); if (!pop) return; // die Nachfrage liegt über der Seite: darin bleiben
  const l = [...pop.querySelectorAll(FOCUSABLE)].filter(seen), end = ev.shiftKey ? l[0] : l[l.length - 1];
  if (l.length && (!pop.contains(a) || a === end || (ev.shiftKey && a === pop))) { ev.preventDefault(); focusTo(ev.shiftKey ? l[l.length - 1] : l[0]); }
}, true);
