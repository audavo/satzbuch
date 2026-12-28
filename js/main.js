/* Satzbuch main: rendering, navigation, rest timer, event handling, backup, boot. */
'use strict';

const APP_VERSION = '2.24.0';
const VIEWS = { start: viewStart, training: viewTraining, plan: viewPlan, ernaehrung: viewNutrition, essensplan: viewMealPlan, verlauf: viewHistory, begriffe: viewTerms, fortschritt: viewProgress, erstellen: viewCreate, auswertung: viewFeedback, koerper: viewBody, uebung: viewExercise, muskeln: viewMuscles, erholung: viewRecovery, profil: viewProfile, chat: viewChat, konto: viewAccount, mitteilungen: viewPush, datenschutz: viewPrivacy, quellen: viewSources, installieren: viewInstall };
/* Lässt sich mit den Daten jede Seite bauen? Nur zur Probe nach dem Laden eines Backups, angezeigt wird nichts */
function viewsOk() {
  const ui = S.ui, view = S.view, sel = S.sel; S.ui = Object.assign({}, ui, { ob: null });
  try {
    Object.keys(VIEWS).forEach((v) => { S.view = v; VIEWS[v](); });
    S.view = 'training'; activePlans().forEach((p) => { S.sel = p.id; VIEWS.training(); VIEWS.plan(); });
    S.view = 'auswertung'; S.workouts.slice(0, 12).forEach((w) => { S.ui.feedbackId = w.id; VIEWS.auswertung(); });
    JSON.stringify(dataPayload()); return true;
  } catch (e) { return false; } finally { S.ui = ui; S.view = view; S.sel = sel; }
}
function render() {
  // Ohne Konto und ohne Daten gibt es nur Begrüßung, Anmeldung und Datenschutz
  const gate = accGate() && !(S.ui.ob && S.ui.ob.test), form = gate && GATE_VIEWS.includes(S.view);
  const fn = gate && !form ? viewGate : S.ui.ob && !form ? viewOnboard : VIEWS[S.view] || viewStart;
  document.body.classList.toggle('ob-on', (gate || !!S.ui.ob || epAsking()) && !form);
  document.body.classList.toggle('gate-on', form); document.body.classList.toggle('train-on', !!S.active); // Platz für die Pausenleiste
  const at = focusHold(app);
  app.innerHTML = fn(); app.dataset.view = fn === viewOnboard ? 'einstieg' : fn === viewGate ? 'willkommen' : S.view;
  const chip = app.querySelector('.day-chips [aria-pressed="true"]'); // gewählten Tag bei vielen Tagen ins Bild holen
  if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
  renderHead(); focusBack(at); renderRest(); renderSheet(); renderEntry(); picFill();
  const d = S.view !== 'training' ? null : S.active || (curPlan() || { days: [] }).days.find((x) => x.id === S.ui.trainDay) || (curPlan() && nextDay(curPlan())); if (d) picAhead(d.exercises.map((e) => e.name));
}
const REST_SOON = 10, REST_SHOW_OVER = 8000, REST_STAY = 15 * 60e3; // auf anderen Seiten bleibt die Leiste länger stehen, als Weg zurück zur Übung
const restGone = (r, view) => Date.now() >= r.end + (view === 'training' ? REST_SHOW_OVER : REST_STAY);
function renderRest() {
  const bar = $('#restbar');
  if (!restT || !S.active) { bar.hidden = true; bar.className = 'restbar'; return; }
  const left = Math.max(0, (restT.end - Date.now()) / 1000), h = restT.hold;
  bar.hidden = false;
  bar.className = 'restbar' + (h ? ` hold${h.go ? ' go' : ''}` : restT.over ? ' over' : left <= REST_SOON ? ' soon' : '');
  $('#rest-time').textContent = restT.over ? 'Los' : fmtTime(Math.ceil(left));
  const here = S.view === 'training'; // auf anderen Seiten sagt die Leiste, wohin ein Tipp führt
  const l = /^(.*), (Satz \d+|Dropsatz)$/.exec(restT.label) || ['', restT.label, ''], what = h ? (h.go ? 'Läuft:' : h.side > 1 ? 'Andere Seite:' : 'Mach dich bereit:') : !here ? 'Zurück zu:' : restT.over ? 'Pause vorbei:' : 'Danach:';
  $('#rest-what').textContent = !here && !h ? what : `${what} ${l[2]}`; $('#rest-ex').textContent = l[1];
  $('#rest-skip').textContent = h ? 'Stopp' : 'Weiter';
  $('#rest-fill').style.transform = `scaleX(${restT.over ? 1 : Math.max(0, Math.min(1, left / restT.total))})`;
}
function tick() {
  dayTurn(); pushTick();
  if (S.active) { const el = document.getElementById('elapsed'); if (el) el.textContent = fmtTime(trainSec(S.active)); }
  if (restT) {
    const now = Date.now();
    if (restT.hold) { if (now >= restT.end) holdNext(); }
    else if (!restT.over && now >= restT.end) { restT.over = true; beep(); say(`Pause vorbei. Weiter mit ${restT.label}.`); }
    else if (restT.over && restGone(restT, S.view)) { setRest(null); save(); }
    renderRest();
  }
}
/* Womit es nach einem Satz von e weitergeht. rest = false: Im Supersatz kommt ohne Pause die nächste Übung der Gruppe, erst nach der letzten gibt es Pause.
   next ist dieselbe Übung, die auf der Seite blau markiert ist */
function afterSet(e) {
  const a = S.active, at = a.exercises.indexOf(e), g = at < 0 ? null : ssInfo(a.exercises)[at], open = (x) => x.sets.some((y) => !y.done), cur = () => a.exercises[curExIdx(a)] || null;
  if (!g) return { rest: true, next: at >= 0 && open(e) ? e : cur() };
  const grp = a.exercises.slice(g.start, g.end + 1), after = grp.slice(at - g.start + 1).find(open);
  return after ? { rest: false, next: after } : { rest: true, next: (!g.zirkel && grp.find(open)) || cur() };
}
const restLabel = (e, next) => (next === e ? `${e.name}, ${setName(e.sets, e.sets.findIndex((x) => !x.done))}` : next.name);
/* Während die Pause läuft, hat sich an den Sätzen etwas geändert: Die Leiste nennt wieder, was wirklich als Nächstes kommt */
function restFresh() {
  if (!restT || !S.active) return;
  const e = findEx(restT.ex) || null; if (restT.hold) { if (!e || !e.sets[restT.hold.i] || e.sets[restT.hold.i].done) setRest(null); return; }
  const n = afterSet(e).next; if (n) setRest(Object.assign(restT, { label: restLabel(e, n) })); else setRest(null);
}
/* Aufwärmsatz: weit unter dem vorgeschlagenen Gewicht und noch kein schwerer Satz davor. Sein Gewicht gilt nicht für den nächsten Satz, und eine Minute Pause reicht */
const WARM_REST = 60;
function warmTick(e, i) {
  const s = e.sets[i], nx = e.sets[i + 1], sug = nx && !nx.done && (e.mode || 'kraft') === 'kraft' && !ASSISTED.test(e.name) ? num(setDefaults(e, i + 1).w) : 0;
  return sug > 0 && !s.drop && (num(s.w) || 0) < sug * 0.7 && !e.sets.slice(0, i).some((x) => x.done && num(x.w) >= sug * 0.7);
}
function setRestAfter(e, idx) {
  const a = S.active, at = a.exercises.indexOf(e), g = ssInfo(a.exercises)[at], { rest, next } = afterSet(e), warm = warmTick(e, idx), full = restOf(a.exercises, at, g), sec = warm && !g ? Math.min(WARM_REST, full) : full;
  setRest(rest && next && sec ? { end: Date.now() + sec * 1000, total: sec, label: restLabel(e, next), ex: e.id, i: idx } : null);
  const nx = e.sets[idx + 1];
  if (nx && !nx.done && !warm) ['w', 'd'].forEach((f) => { if ((nx[f] === '' || (nx.pre || '').includes(f)) && e.sets[idx][f] !== '') { nx[f] = e.sets[idx][f]; nx.pre = (nx.pre || '').replace(f, '') + f; } });
}
/* Uhr zum Halten: läuft in derselben Leiste wie die Pause. Erst 5 Sekunden, um in Position zu gehen, dann die Zeit, bei „pro Seite“ noch einmal für die andere Seite. Am Ende hakt sie den Satz ab, und die Pause beginnt */
const HOLD_READY = 5;
function holdStart(e, i) {
  const sec = holdSecs(e, i); if (!sec) return;
  setRest({ end: Date.now() + HOLD_READY * 1000, total: HOLD_READY, label: `${e.name}, ${setName(e.sets, i)}`, ex: e.id, hold: { i, sec, side: 1, sides: bothSides(e) ? 2 : 1, go: false } });
}
function holdNext() {
  const r = restT, h = r.hold, e = findEx(r.ex), more = (sec, o) => setRest(Object.assign(r, { end: r.end + sec * 1000, total: sec, hold: Object.assign(h, o) }));
  if (!h.go) { beep(1); more(h.sec, { go: true }); return; }
  beep();
  if (h.side < h.sides) { say('Andere Seite'); more(HOLD_READY, { go: false, side: h.side + 1 }); return; }
  setRest(null); say('Zeit ist um.');
  if (e && e.sets[h.i] && !e.sets[h.i].done) { flushField(); e.sets[h.i].t = secText(h.sec, e.target.reps); tickSet(e, h.i); }
}
/* Vorher aufgehört: Die gehaltene Zeit steht dann schon im Feld */
function holdStop() {
  const h = restT.hold, e = findEx(restT.ex), had = h.go ? Math.round(h.sec - (restT.end - Date.now()) / 1000) : 0; setRest(null);
  if (e && e.sets[h.i] && h.sides === 1 && had >= 5) e.sets[h.i].t = secText(had, e.target.reps);
}
/* Feld eines Satzes ändern. Was die App von hier in den nächsten Satz übernommen hat (pre), wird mit berichtigt */
function setField(e, i, f, v) {
  e.sets[i][f] = v; e.sets[i].pre = (e.sets[i].pre || '').replace(f, '');
  for (let j = i + 1; j < e.sets.length && !e.sets[j].done && (e.sets[j].pre || '').includes(f); j++) { e.sets[j][f] = v; const el = document.getElementById(`${f}-${e.id}-${j}`); if (el) el.value = v; }
}
/* Beim Nachtragen gilt Gewicht oder Strecke gleich für die folgenden leeren Sätze mit. Allein zählt das noch nicht als Satz (pre) */
function hedField(h, e, i, f, v) {
  const s = e.sets[i]; s[f] = v; s.pre = (s.pre || '').replace(f, ''); if (!(h.neu || e.added) || !['w', 'd'].includes(f)) return;
  for (let j = i + 1; j < e.sets.length; j++) { const n = e.sets[j]; if (str(n[f]) && !(n.pre || '').includes(f)) break; n[f] = v; n.pre = (n.pre || '').replace(f, '') + f; const el = document.getElementById(`h${f}-${e.id}-${j}`); if (el) el.value = v; }
}
/* Meldung zu einem Satz, steht direkt unter den Sätzen der Übung */
const setAskHtml = (id) => { const a = S.ui.setAsk; return a && a.ex === id ? `<div class="w-ask" role="alert"><p>${esc(a.text)}</p>${a.soft ? `<button class="btn" type="button" data-act="set-done" data-yes="1" data-ex="${id}" data-i="${a.i}">Ja, stimmt</button>` : ''}</div>` : ''; };
/* Einen schon abgehakten Satz geändert: Beim Verlassen des Feldes gilt dieselbe Prüfung wie beim Abhaken. Was nicht geht, wird nicht übernommen, der Haken bleibt.
   Ohne render(), denn das Feld verlässt man oft mit einem Tipp auf den nächsten Knopf */
function recheckSet(el) {
  const ds = el.dataset, e = findEx(ds.ex), i = +ds.i, s = e && e.sets[i]; if (!s || !s.done) return;
  const bad = setProblem(s, e), typed = str(el.value).slice(0, 14);
  if (bad && !bad.soft) setField(e, i, ds.f, el.defaultValue); else if (!bad) tidySet(s, e);
  el.value = s[ds.f]; el.defaultValue = s[ds.f];
  const a = S.ui.setAsk; if (bad) S.ui.setAsk = { ex: e.id, i, late: true, soft: !!bad.soft, key: bad.key, text: (!bad.soft && typed ? `„${typed}“ geht nicht. ` : '') + bad.text }; else if (a && a.ex === e.id && a.i === i) S.ui.setAsk = null;
  const box = el.closest('.sets'), old = box && box.parentElement.querySelector(':scope > .w-ask[role="alert"]'); if (old) old.remove();
  if (box && bad) box.insertAdjacentHTML('afterend', setAskHtml(e.id));
  saveSoon();
}
/* Haken an einem Satz setzen oder wegnehmen. Fehlt etwas oder sieht es nach einem Tippfehler aus, fragt die App erst nach (yes = bestätigt) */
function tickSet(e, i, yes) {
  const s = e.sets[i];
  if (s.done && yes) { // „Ja, stimmt“ zu einem Satz, der schon abgehakt war
    const a = S.ui.setAsk; if (a && a.key) e.ok = (e.ok || []).concat(a.key);
    S.ui.setAsk = null; tidySet(s, e); save(); render(); return;
  }
  if (!s.done) {
    if (weightMissing(e, i)) { // einmal nachfragen, beim zweiten Tippen geht es auch ohne Gewicht
      S.ui.noW = Object.assign({}, S.ui.noW, { [e.id]: true }); render();
      const inp = document.getElementById(`w-${e.id}-${i}`); if (inp) inp.focus(); return;
    }
    const missing = completeSet(e, i);
    if (missing) { // Feld leer oder nicht lesbar: sagen, was fehlt, und hinspringen
      const f = missing[0], what = { r: 'die Wiederholungen', t: 'die Zeit', d: 'die Strecke' }[f], sug = e.mode === 'strecke' && e.sug && e.sug.dist && e.sug.sec;
      S.ui.setAsk = { ex: e.id, text: str(s[f]) !== '' ? `Prüf bitte ${what}.` : sug && f === 't' ? 'Andere Strecke als vorgeschlagen: Trag bitte auch deine Zeit ein.' : sug && f === 'd' ? 'Andere Zeit als vorgeschlagen: Trag bitte auch deine Strecke ein.' : `Trag noch ${what} ein.` }; render();
      const inp = document.getElementById(missing); if (inp) inp.focus(); return;
    }
    let bad = setProblem(s, e); const sa = S.ui.setAsk;
    if (bad && bad.soft && yes && sa && sa.key === bad.key) { e.ok = (e.ok || []).concat(bad.key); bad = setProblem(s, e); } // bestätigt: bei dieser Übung nicht noch einmal fragen
    if (bad) {
      S.ui.setAsk = { ex: e.id, i, soft: !!bad.soft, key: bad.key, text: bad.text }; render();
      const inp = document.getElementById(`${bad.f}-${e.id}-${i}`); if (inp && !bad.soft) inp.focus(); return;
    }
    if (S.ui.setAsk && S.ui.setAsk.late) S.ui.setAsk.late = false; else S.ui.setAsk = null; // Meldung zu einem anderen Satz, die gerade erst kam
    tidySet(s, e);
    markSetAt(); s.done = true; S.ui.lastEx = e.id; setRestAfter(e, i);
    // Übung fertig: zur nächsten scrollen. Der Dropsatz bleibt direkt danach noch erreichbar
    S.ui.lastDone = e.sets.every((x) => x.done) ? e.id : null;
    const grp = ssInfo(S.active.exercises)[S.active.exercises.indexOf(e)];
    if (S.ui.lastDone || (grp && grp.zirkel)) { save(); render(); lockTaps(); toCurrentEx(true); return; }
  } else {
    s.done = false; if (S.ui.openDone) delete S.ui.openDone[e.id];
    if (restT && !restT.hold && restT.ex === e.id && restT.i === i) setRest(null); else restFresh(); // die Pause gehörte zu diesem Haken
  }
  save(); render();
  // Ein zweiter schneller Tipp auf denselben Haken nähme ihn wieder weg. Der nächste Satz darf sofort
  lockTaps((el) => { const t = el.closest('.tick'); return !!t && t.dataset.ex === e.id && +t.dataset.i !== i; });
}
/* Meldung für die Vorlesefunktion */
function say(t) { const el = $('#say'); if (!el) return; el.textContent = ''; setTimeout(() => { el.textContent = t; }, 60); }

/* aufgeklapptes Element in Sicht holen (unter der Kopfzeile) */
/* Meldung ins Bild holen, falls sie gerade nicht zu sehen ist */
function showErr(sel) { const el = document.querySelector(sel); if (!el) return; const r = el.getBoundingClientRect(), vh = (window.visualViewport || {}).height || window.innerHeight; if (r.top < 60 || r.bottom > vh - 90) el.scrollIntoView({ block: 'center' }); }
/* Nachfrage „Stimmt das?“ mit dem Knopf, der trotzdem speichert. Ändert jemand den Wert, verschwindet sie */
const askBox = (t, act, label) => (t ? `<div class="w-ask" role="alert"><p>${esc(t)}</p><button class="btn" type="button" data-act="${act}" data-yes="1">${label || 'Ja, stimmt'}</button></div>` : '');
function askGone(o, box) { if (!o || !(o.ask || o.error)) return; const had = o.ask; o.ask = null; const q = had && document.querySelector(`${box} .w-ask`); if (q) q.remove(); }
function scrollToOpen(sel) { requestAnimationFrame(() => { const el = document.querySelector(sel); if (!el) return; const top = pageOff(el); if (top < 11 || top > pageEl.clientHeight * 0.57) pageSee(el, true); }); }
const calmMotion = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- clicks ---------- */
document.addEventListener('click', (ev) => aroundTap(() => onTap(ev), ev));
function onTap(ev) {
  const nav = ev.target.closest('[data-nav]');
  flushField();
  if (nav) { // zweiter Tipp auf denselben Reiter: nach oben
    const same = nav.dataset.nav === S.view; if (nav.dataset.nav === 'ernaehrung') nutToday();
    go(nav.dataset.nav); if (same) pageTo(0, true); return;
  }
  const b = ev.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act, ds = b.dataset;
  const p = curPlan();
  switch (a) {
    case 'go': go(ds.to); break;
    case 'term': openTerm(ds.id); break;
    case 'term-close': closeTerm(); break;
    case 'intro-off': setMe({ intro: 1 }); save(); render(); break;
    case 'note-more': S.ui.noteOpen = Object.assign({}, S.ui.noteOpen, { [ds.key]: !(S.ui.noteOpen || {})[ds.key] }); render(); break;
    case 'swap-back': swapBack(); save(); render(); break;
    case 'mail-copy': navigator.clipboard.writeText(SERVER.contact).then(() => say('Adresse kopiert.'), () => say('Kopieren hat nicht geklappt. Halt die Adresse gedrückt, dann kannst du sie kopieren.')); break;
    case 'back': goBack(); break;
    case 'page-top': pageTo(0, true); break;
    case 'nut-open': nutToday(); S.ui.nutView = 'tag'; go('ernaehrung'); break;
    case 'day-sel': S.ui.trainDay = ds.id; render(); { const c = document.querySelector('.day-chips [aria-pressed="true"]'); focusTo(c); } break;
    case 'quick-scan': stopLiveScan(); nutOpen(ds.meal); startLiveScan(); break;
    case 'go-create': S.ui.tab = ds.tab || 'new'; if (S.gen && S.gen.status !== 'running') S.gen = null; S.ui.formMiss = ''; formFromProfile(); go('erstellen'); break;
    case 'gen-tab': S.ui.tab = ds.tab; if (S.gen && S.gen.status === 'error') S.gen = null; render(); break;
    case 'set-type': askSet(S.form, 'type', ds.val); S.ui.formDirty = true; S.ui.formMiss = ''; if (S.gen && S.gen.status === 'error') S.gen = null; render(); break;
    case 'chip': askSet(S.form, ds.group, ds.val); S.ui.formDirty = true; if (S.ui.formMiss === ds.group) S.ui.formMiss = ''; render(); break;
    case 'care-fit': { fitInstead(S.form); S.ui.formDirty = true; S.ui.formMiss = ''; render(); const q = askOpen(S.form); if (q) scrollToOpen(`[data-q="${q.k}"]`); break; }
    case 'train-chip': if (S.ui.trainEdit) { askSet(S.ui.trainEdit, ds.group, ds.val); render(); } break;
    case 'set-ab': S.form.ab = ds.val === '1'; S.ui.formDirty = true; render(); break;
    // Fehlt noch eine Antwort, geht es dorthin statt zu einem Plan mit geratenen Angaben
    case 'gen-rules': case 'gen-run': {
      const q = a === 'gen-run' && S.gen && S.gen.status === 'done' ? null : askOpen(S.form); S.ui.formMiss = q ? q.k : '';
      if (q) { S.gen = null; render(); scrollToOpen(`[data-q="${q.k}"]`); } else if (a === 'gen-rules') runRules(); else runGen('new');
      break;
    }
    case 'import-run': runGen('import'); break;
    case 'import-text': runImport(); break;
    case 'gen-stop': if (S.gen && S.gen.ctl) S.gen.ctl.abort(); S.gen = null; render(); break;
    case 'gen-discard': S.gen = null; claudeDrop(); render(); break;
    case 'gen-accept': {
      if (!S.gen || !S.gen.result) break;
      const np = S.gen.result; np.createdAt = Date.now();
      if (!['import', 'text'].includes(S.gen.kind)) S.profile = profileFrom(S.form);
      const { old, keep } = swapPlan(np), gone = !keep && old ? old : null;
      S.gen = null; claudeDrop(); S.ui.formDirty = false; S.ui.edit = false; addPlan(np, gone); S.ui.flash = `„${np.name}“ ist jetzt dein aktiver Plan.${gone ? ` „${gone.name}“ ist abgelegt, du findest ihn unter Pläne.` : ''}`; go('training'); break;
    }
    case 'gen-keep': if (S.gen) { S.gen.keep = ds.val === '1'; render(); } break;
    /* Abgelegte Pläne */
    case 'plan-off': if (p) { p.off = Date.now(); S.ui.flash = `„${p.name}“ ist abgelegt.`; S.ui.edit = false; S.ui.confirm = null; S.ui.planPick = null; S.sel = (activePlans()[0] || { id: null }).id; pickPlan(); save(); render(); pageTo(0); } break;
    case 'off-list': S.ui.offOpen = !S.ui.offOpen; S.ui.confirm = null; render(); break;
    case 'plan-on': { const q = planById(ds.plan); if (!q) break; delete q.off; S.sel = q.id; S.ui.planPick = { id: q.id, day: dayKey(Date.now()) }; S.ui.flash = `„${q.name}“ ist wieder da.`; save(); render(); pageTo(0); break; }
    case 'off-del-ask': S.ui.confirm = { kind: 'off-del', id: ds.plan }; render(); break;
    case 'off-del': S.plans = S.plans.filter((x) => x.id !== ds.plan || !x.off); S.ui.confirm = null; save(); render(); break;
    case 'half': { const h = S.ui.half, w = h && S.workouts.find((x) => x.id === h.id); S.ui.half = null; if (w && ds.val === '1') { w.again = true; S.ui.flash = `Alles klar, „${w.dayName}“ kommt noch einmal dran.`; pickPlan(); save(); } render(); break; }
    case 'day-fix': { const q = planById(ds.plan); if (!q) break; S.sel = q.id; S.ui.skipped = null; S.ui.edit = true; S.ui.editDay = ds.day; S.ui.editEx = null; go('plan'); scrollToOpen('.ed-day.open'); break; }
    /* Ablauf: mit Zyklus, ohne Wochen, immer gleich. Gilt in der Vorschau für den neuen Plan, sonst für den aktiven */
    case 'flow-set': {
      const g = S.view === 'erstellen' && S.gen && S.gen.result, q = g || p, v = +ds.val; if (!q || (q.flat || 0) === v) break;
      if (v) q.flat = v; else { delete q.flat; if (!q.rir && !q.repeat) withCycle(q, q.type); setPlanWeek(q, 1, 1); }
      if (!g) save(); render(); break;
    }
    case 'calm-set': { const q = planById(ds.plan); if (!q) break; startEasy(q, Math.min(4, Math.max(1, +ds.val || 1))); gapDone(q); S.ui.moved = null; save(); render(); pageTo(0); break; }
    case 'calm-off': { const q = planById(ds.plan); if (!q) break; endEasy(q); gapDone(q); save(); render(); break; }
    case 'share-open': if (p) { S.ui.share = { id: p.id, kg: false }; render(); scrollToOpen('.share'); } break;
    case 'share-close': S.ui.share = null; render(); break;
    case 'share-go': if (p) sharePlan(p); break;
    case 'example-load': { const np = normalizePlan(withCycle(clone(EXAMPLE_PLAN), 'bodybuilding'), 'example', 'bodybuilding'); addPlan(np); go('training'); break; }
    case 'manual-plan': { // leerer Tag statt einer Platzhalter-Übung, die sich sonst starten und abhaken ließe
      const type = typeOf(S.form.type).id, np = normalizePlan(withCycle({ name: 'Mein Trainingsplan', days: [{ name: 'Tag A', exercises: [{ name: NEW_NAME }] }] }, type), 'manual', type);
      np.days[0].exercises = []; addPlan(np); S.ui.edit = true; S.ui.editDay = np.days[0].id; S.ui.editEx = null; go('plan'); break;
    }
    case 'plan-copy': { // Kopie mit eigenen Kennungen, sie beginnt vorn. Merker wie „abgelegt“ oder „verschoben“ gehören nur zum Original
      if (!p) break; const np = clone(p); ['startDate', 'off', 'easy', 'skip', 'dl', 'cycAck', 'gapAck', 'gapAt', 'few'].forEach((k) => { delete np[k]; });
      if (S.workouts.some((w) => w.planId === p.id)) delete np.calm; // die ruhigen Wochen zum Einstieg sind schon vorbei
      Object.assign(np, { id: uid(), createdAt: Date.now(), name: /\(Kopie\)( \d+)?$/.test(p.name) ? p.name : `${p.name} (Kopie)` }); np.days.forEach((d) => { d.id = uid(); d.exercises.forEach((x) => { x.id = uid(); }); });
      addPlan(np); S.ui.editDay = S.ui.editEx = S.ui.exPick = null; S.ui.flash = `Das ist jetzt „${np.name}“. Beide Pläne laufen nebeneinander. Wechseln kannst du oben, und den alten kannst du ablegen.`; render(); pageTo(0); break;
    }
    case 'plan-sel': S.sel = ds.id; S.ui.planPick = { id: ds.id, day: dayKey(Date.now()) }; S.ui.edit = false; S.ui.confirm = null; save(); render(); break;
    case 'start-day': if (S.active) { S.ui.flash = 'Hier läuft noch ein Training. Schließ es zuerst ab oder verwirf es.'; go('training'); pageTo(0); break; } S.ui.skipped = S.ui.moved = null; S.ui.trainDay = null; startWorkout(ds.plan, ds.day); break;
    case 'week-open': S.ui.openHist = ds.id; S.ui.hed = null; delete parked.verlauf; go('verlauf'); scrollToOpen('.hist-head[aria-expanded="true"]'); break;
    case 'skip-day': { const p = planById(ds.plan); if (!p) break; skipDay(p, ds.day); S.ui.trainDay = null; save(); render(); pageTo(0); break; }
    case 'skip-undo': undoSkip(); S.ui.trainDay = null; save(); render(); break;
    case 'body-new': bodyOpen(null); render(); scrollToOpen('.body-form'); break;
    case 'body-edit': bodyOpen(ds.id); render(); scrollToOpen('.body-form'); break;
    case 'body-all': S.ui.bodyAll = !S.ui.bodyAll; render(); break;
    case 'body-cancel': S.ui.bodyEdit = null; S.ui.confirm = null; render(); break;
    case 'body-save': if (bodySave(ds.yes === '1')) { S.ui.flash = 'Messung gespeichert.'; guardGoal(); save(); } render(); if (S.ui.bodyEdit) showErr('.body-form .err, .body-form .w-ask'); break;
    case 'body-del-ask': S.ui.confirm = { kind: 'body-del' }; render(); break;
    case 'body-del': S.ui.confirm = null; bodyDelete(ds.id); save(); render(); break;
    case 'week-undo': undoWeek(); save(); render(); pageTo(0); break;
    case 'deload-now': {
      const p = planById(ds.plan), e = p && earlyDeload(p); if (!e) break;
      keepWeek(p); setPlanWeek(p, e.cycle, e.week); p.dl = e.cycle; gapDone(p); S.ui.moved.text = 'Ab heute ist Deload. Diese Woche trainierst du leichter, danach geht es normal weiter.'; save(); go('training'); pageTo(0); break;
    }
    case 'deload-skip': {
      const p = planById(ds.plan), a = p && posAfterDeload(p); if (!a) break;
      keepWeek(p); setPlanWeek(p, a.cycle, a.week); gapDone(p); S.ui.moved.text = `Deload ausgelassen.${planOver(p) ? '' : ` Weiter geht es mit ${cyclePos(p).cycle > 1 ? `Zyklus ${cyclePos(p).cycle}, ` : ''}Woche ${planWeek(p)}.`}`; save(); render(); pageTo(0); break;
    }
    case 'gap-week': {
      const p = planById(ds.plan); if (!p) break;
      keepWeek(p); setPlanWeek(p, +ds.cycle || 1, +ds.week || 1); gapDone(p);
      S.ui.moved.text = `Diese Woche ist jetzt ${cyclePos(p).cycle > 1 || p.repeat ? `${cycWord(p)} ${cyclePos(p).cycle}, ` : ''}Woche ${planWeek(p)}.`; save(); render(); pageTo(0); break;
    }
    case 'plan-repeat': {
      const p = planById(ds.plan); if (!p) break;
      p.repeat = true; setPlanWeek(p, 2, 1); gapDone(p);
      S.ui.flash = `Weiter geht es mit ${cycWord(p)} 2, Woche 1.`; save(); render(); pageTo(0); break;
    }
    case 'cyc-sel': S.ui.cycSel = ds.val; render(); break;
    case 'cyc-len': { const p = curPlan(); if (!p || (+ds.val < 0 && +ds.c === cyclePos(p).cycle && cycleVals(p, +ds.c).length <= planWeek(p))) break; cycleLen(p, +ds.c || 1, +ds.val); save(); render(); break; }
    case 'cyc-preset': { const p = curPlan(), x = p && (CYCLE_PRESETS[p.type] || [])[+ds.val]; if (!x) break; setCycle(p, +ds.c || 1, x.rir.slice()); p.scale = 'rir'; save(); render(); break; }
    case 'cyc-take': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!o) break; setCycle(p, o.c, o.rir.slice()); S.ui.flash = `Zyklus ${o.c} ist angepasst. Ändern kannst du ihn unter Pläne, „Bearbeiten“.`; save(); render(); pageTo(0); break; }
    case 'cyc-keep': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!o) break; p.cycAck = o.c; save(); render(); break; }
    case 'cyc-edit': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!p) break; S.sel = p.id; S.ui.cycSel = o && o.c > cyclePos(p).cycle ? 'next' : 'now'; S.ui.edit = true; S.ui.editMeta = true; go('plan'); const el = document.querySelector('.cyc-edit'); if (el) el.scrollIntoView({ block: 'center' }); break; }
    case 'gap-ok': { const p = planById(ds.plan); if (!p) break; gapDone(p); save(); render(); break; }
    case 'prog-all': S.ui.progAll = ds.key; render(); break;
    case 'mus-week': S.ui.musWeek = ds.val === '1'; render(); break;
    case 'day-toggle': S.ui.openDays[ds.day] = !S.ui.openDays[ds.day]; render(); break;
    case 'set-done': { ensureAudio(); requestWake(); const e = findEx(ds.ex); if (e && e.sets[+ds.i]) tickSet(e, +ds.i, ds.yes === '1'); break; }
    case 'theme': setTheme(ds.val); renderData(); break;
    case 'size-set': setSize(ds.val); renderData(); break;
    case 'mus-set': setMus(ds.val); renderData(); break;
    case 'film': filmTap(b.parentNode); break;
    case 'hide-set': setMe({ hide: ds.val === 'an' ? 1 : 0 }); save(); render(); renderData(); break;
    case 'ex-unfold': S.ui.openDone = Object.assign({}, S.ui.openDone, { [ds.ex]: true }); render(); break;
    case 'ex-fold': if (S.ui.openDone) delete S.ui.openDone[ds.ex]; render(); break;
    case 'set-more': { // vorgeschlagenes Gewicht für die offenen Sätze übernehmen
      const e = findEx(ds.ex); if (!e) break;
      e.sets.forEach((s) => { if (!s.done && !s.drop) { s.w = fmt(+ds.val, 2); s.pre = ''; } }); save(); render(); break;
    }
    case 'add-set': { const e = findEx(ds.ex); if (!e) break; const last = e.sets.filter((x) => !x.drop).pop(); e.sets.push({ w: last ? last.w : '', r: '', t: '', d: last ? last.d : '', rpe: '', done: false }); save(); render(); break; }
    case 'remove-set': { const e = findEx(ds.ex); if (!e || e.sets.length < 2) break; let i = e.sets.length - 1; for (let j = e.sets.length - 1; j >= 0; j--) if (!e.sets[j].done) { i = j; break; } const c = S.ui.confirm; if (e.sets[i].done && !(c && c.kind === 'set-del' && c.id === e.id)) { S.ui.confirm = { kind: 'set-del', id: e.id, i, last: true }; render(); showErr('.set-del'); break; } S.ui.confirm = null; e.sets.splice(i, 1); restFresh(); save(); render(); break; }
    case 'set-ask': { const e = findEx(ds.ex); if (!e) break; S.ui.confirm = { kind: 'set-del', id: e.id, i: +ds.i }; render(); showErr('.set-del'); break; }
    case 'set-del': { // ein bestimmter Satz, sein Dropsatz geht mit
      const e = findEx(ds.ex), i = +ds.i; if (!e || !e.sets[i]) break;
      let n = 1; if (!e.sets[i].drop) while (e.sets[i + n] && e.sets[i + n].drop) n++;
      e.sets.splice(i, n); if (!e.sets.length) e.sets.push({ w: '', r: '', t: '', d: '', rpe: '', done: false });
      const r = restT && restT.ex === e.id ? restT.hold || restT : null; // die laufende Uhr bleibt bei ihrem Satz
      if (r && r.i >= i) { if (r.i >= i + n) { r.i -= n; if (restT.hold) restT.label = `${e.name}, ${setName(e.sets, r.i)}`; } else if (restT.hold) setRest(null); else r.i = -1; }
      S.ui.confirm = null; if (S.ui.setAsk && S.ui.setAsk.ex === e.id) S.ui.setAsk = null; restFresh(); save(); render(); break;
    }
    case 'hold-start': { ensureAudio(); requestWake(); const e = findEx(ds.ex); if (e) holdStart(e, +ds.i); save(); render(); break; }
    case 'few-new': S.ui.tab = 'new'; S.gen = null; S.ui.formMiss = ''; formFromProfile(); { const q = planById(ds.plan); if (q && TYPES.some((x) => x.id === q.type)) askSet(S.form, 'type', q.type); } S.form.days = ds.n; go('erstellen'); break;
    case 'few-off': { const q = planById(ds.plan); if (!q) break; q.few = Date.now(); save(); render(); break; }
    case 'train-on': markSetAt(); save(); render(); break;
    case 'add-drop': {
      const e = findEx(ds.ex); if (!e) break;
      const lastW = num(e.sets[e.sets.length - 1].w) || 0, lad = ladder(e.name);
      let w = lad.round(lastW * 0.75); if (w >= lastW) w = lad.own ? lad.down(lastW) : Math.max(0, lastW - lad.step);
      e.sets.push({ w: w ? fmt(w, 2) : '', r: '', t: '', d: '', rpe: '', done: false, drop: true });
      setRest(null); renderRest(); save(); render();
      const inp = document.getElementById(`r-${e.id}-${e.sets.length - 1}`); if (inp) inp.focus();
      break;
    }
    case 'ex-step': {
      const x = S.ui.exs; if (!x) break;
      const k = exSlug(x.name), o = Object.assign({}, S.exset[k]);
      if (ds.val === 'auto') delete o.step; else o.step = +ds.val;
      if (Object.keys(o).length) S.exset[k] = o; else delete S.exset[k];
      resuggest(x.name); save(); render(); break;
    }
    case 'ex-w-seen': { const x = S.ui.exs; if (!x) break; x.wtext = null; setWeights(x.name, loggedWeights(x.name)); save(); render(); break; }
    case 'ex-w-clear': { const x = S.ui.exs; if (!x) break; x.wtext = null; setWeights(x.name, null); save(); render(); break; }
    case 'ex-w-copy': {
      const x = S.ui.exs, own = x && ownWeights(x.name); if (!own) break;
      setWeights(ds.name, String(listFor(ds.name)) === String(own) ? null : own); save(); render(); break;
    }
    case 'odd-list': case 'odd-ok': {
      const e = findEx(ds.ex); if (!e) break;
      const k = exSlug(e.name); S.exset[k] = Object.assign({}, S.exset[k], { asked: 1 }); save();
      if (a === 'odd-ok') { render(); break; }
      openEx(e.name, e.notes, { kind: 'session', exId: e.id }, 'note');
      const inp = document.getElementById('ex-weights'); if (inp) { inp.scrollIntoView({ block: 'center' }); inp.focus({ preventScroll: true }); }
      break;
    }
    case 'band-yes': { const e = findEx(ds.ex); if (!e) break; toBand(e.name); save(); render(); break; }
    case 'band-no': { const e = findEx(ds.ex); if (!e) break; const k = exSlug(e.name); S.exset[k] = Object.assign({}, S.exset[k], { noHelp: 1 }); save(); render(); break; }
    case 'ex-w-other': {
      const x = S.ui.exs; if (!x) break;
      const k = exSlug(x.name), o = Object.assign({}, S.exset[k]); x.wtext = null;
      if (ds.val === '1') o.other = 1; else delete o.other;
      if (Object.keys(o).length) S.exset[k] = o; else delete S.exset[k];
      resuggest(x.name); save(); render(); break;
    }
    case 'ss-toggle': {
      const e = findEx(ds.ex); if (!e) break;
      e.ss = !e.ss; e.ssSet = true; // in den Plan kommt es erst beim Speichern, siehe pairsToPlan()
      restFresh(); save(); render(); break;
    }
    case 'ss-off': { // Zirkel nur für heute auflösen, zum Beispiel im vollen Studio
      const e = findEx(ds.ex); if (!e) break;
      const ac = S.active, g = ssInfo(ac.exercises)[ac.exercises.indexOf(e)];
      if (g) ac.exercises.slice(g.start, g.end).forEach((x) => { x.ss = false; delete x.ssSet; });
      restFresh(); S.ui.flash = 'Heute geht es Satz für Satz, mit Pause nach jedem Satz. Im Plan bleibt es ein Zirkel.'; save(); render(); pageTo(0); break;
    }
    case 'add-ex-session': {
      const name = str(S.ui.newEx); if (!S.active) break; if (!name) { const inp = document.getElementById('new-ex'); if (inp) inp.focus(); break; }
      addAsk('session', name); save(); render(); if (S.ui.newAsk) showErr('.new-ask'); break;
    }
    case 'new-pick': { const q = S.ui.newAsk; if (q) addEx(q.where, Object.assign({}, q.x, { name: knownAs(ds.name, addPlanOf(q.where)) || ds.name })); save(); render(); break; }
    case 'new-own': if (S.ui.newAsk) S.ui.newAsk.own = true; render(); showErr('.new-ask'); break;
    case 'new-mode': if (S.ui.newAsk) S.ui.newAsk.mode = ds.val; render(); break;
    case 'new-go': addOwn(); save(); render(); break;
    case 'new-cancel': S.ui.newAsk = null; render(); break;
    case 'ex-out': exOut(ds.ex); save(); render(); break;
    case 'ex-back': exBack(); save(); render(); break;
    case 'start-free': if (S.active) { S.ui.flash = 'Hier läuft noch ein Training. Schließ es zuerst ab oder verwirf es.'; go('training'); pageTo(0); break; } S.ui.skipped = S.ui.moved = null; startFree(); break;
    case 'finish-ask': S.ui.confirm = { kind: openSets(S.active).length ? 'finish-open' : 'finish' }; render(); scrollToOpen('.confirm:not(.pop)'); break;
    case 'finish-open': { // Sätze mit Werten, aber ohne Haken: mitnehmen oder weglassen
      const a = S.active; if (!a) break;
      if (ds.take === '1') { openSets(a).forEach(({ e, s, i }) => { completeSet(e, i); s.done = true; }); save(); }
      if (a.exercises.some((e) => e.sets.some((s) => s.done)) && !(planById(a.planId) && addedExercises(a).length)) { finishWorkout(false); break; }
      S.ui.confirm = { kind: 'finish' }; render(); scrollToOpen('.confirm:not(.pop)'); break;
    }
    case 'discard-ask': S.ui.confirm = { kind: 'discard' }; render(); scrollToOpen('.confirm'); break;
    case 'finish-confirm': finishWorkout(ds.plan === '1'); break;
    case 'discard-confirm': setRest(null); S.active = null; S.ui.confirm = null; save(); releaseWake(); pageTo(0); render(); break;
    case 'confirm-cancel': S.ui.confirm = null; render(); break;
    case 'rest-plus': if (restT) { setRest(restT.over ? Object.assign(restT, { over: false, end: Date.now() + 15000, total: 15 }) : Object.assign(restT, { end: restT.end + 15000, total: restT.total + 15 })); save(); renderRest(); } break;
    case 'rest-less': if (restT && !restT.over && !restT.hold) { setRest(Object.assign(restT, { end: Math.max(Date.now(), restT.end - 15000), total: Math.max(15, restT.total - 15) })); save(); tick(); } break;
    case 'rest-skip': if (restT && restT.hold) { holdStop(); save(); render(); break; } setRest(null); save(); if (S.view === 'training') renderRest(); else goCurrentEx(); break;
    case 'rest-goto': goCurrentEx(); break;
    /* plan editing (selected plan) */
    case 'ed-day': S.ui.confirm = S.ui.exPick = null; S.ui.editDay = S.ui.editDay === ds.day ? null : ds.day; S.ui.editEx = null; render(); scrollToOpen('.ed-day.open'); break;
    case 'ed-ex': S.ui.confirm = S.ui.nameAsk = null; S.ui.editEx = S.ui.editEx === ds.ex ? null : ds.ex; if (dropBlank(p, S.ui.editEx)) save(); render(); scrollToOpen(S.ui.editEx ? '.ed-open' : '.ed-day.open'); break;
    case 'ed-meta': S.ui.editMeta = !S.ui.editMeta; render(); break;
    case 'edit-toggle': S.ui.edit = !S.ui.edit; S.ui.confirm = S.ui.exPick = null; S.ui.editDay = null; S.ui.editEx = null; S.ui.editMeta = false; if (!S.ui.edit && p) { const n = p.days.length; dropBlank(p, null, true); if (p.days.length < n) S.ui.flash = `${n - p.days.length === 1 ? 'Ein Tag' : `${n - p.days.length} Tage`} ohne Übungen ${n - p.days.length === 1 ? 'ist' : 'sind'} wieder weg.`; sortDays(p); save(); } render(); break;
    case 'ex-add': { const d = p && p.days.find((x) => x.id === ds.day); if (!d) break; dropBlank(p); d.exercises.push(normEx({ name: NEW_NAME })); S.ui.editDay = d.id; S.ui.editEx = d.exercises[d.exercises.length - 1].id; save(); render(); const inp = document.getElementById('en-' + d.exercises[d.exercises.length - 1].id); if (inp) { inp.focus(); inp.select(); } break; }
    case 'ex-named': { const { ex } = findPlanEx(p && p.id, ds.day, ds.ex); if (!ex) break; const was = ex.name, n = knownAs(ds.name, p) || ds.name, q = renameAsk(was, n); renameEx(ex, n, p); S.ui.nameWas = null; S.ui.nameAsk = q ? Object.assign(q, { id: ex.id }) : null; save(); render(); break; }
    case 'name-move': { const q = S.ui.nameAsk; if (q) moveName(q.from, q.to); S.ui.nameAsk = null; save(); render(); break; }
    case 'name-new': S.ui.nameAsk = null; render(); break;
    case 'ex-del-ask': S.ui.confirm = { kind: 'ex-del', id: ds.ex }; render(); break;
    case 'ex-del': { S.ui.confirm = null; const { d } = findPlanEx(p && p.id, ds.day, ds.ex); if (!d) break; const i = d.exercises.findIndex((e) => e.id === ds.ex); if (i > 0 && !d.exercises[i].ss) d.exercises[i - 1].ss = false; d.exercises = d.exercises.filter((e) => e.id !== ds.ex); save(); render(); break; }
    /* Mehrere Übungen auf einmal: antippen, dann ein Knopf */
    case 'ex-picks': S.ui.exPick = { day: ds.day, ids: [] }; S.ui.editEx = S.ui.confirm = null; render(); scrollToOpen('.ed-day.open'); break;
    case 'ex-pick': { const k = S.ui.exPick; if (!k) break; k.ids = k.ids.includes(ds.ex) ? k.ids.filter((x) => x !== ds.ex) : k.ids.concat(ds.ex); render(); break; }
    case 'ex-pick-end': S.ui.exPick = null; render(); break;
    case 'ex-pick-del': {
      const k = S.ui.exPick, d = k && p && p.days.find((x) => x.id === k.day); S.ui.exPick = null; if (!d) { render(); break; }
      const n = k.ids.filter((id) => { const i = d.exercises.findIndex((e) => e.id === id); if (i < 0) return false; if (i > 0 && !d.exercises[i].ss) d.exercises[i - 1].ss = false; d.exercises.splice(i, 1); return true; }).length;
      S.ui.flash = `${nOf(n, 'Übung', 'Übungen')} aus „${d.name}“ entfernt.`; save(); render(); break;
    }
    case 'ex-move': { const { d } = findPlanEx(p && p.id, ds.day, ds.ex); if (!d) break; const i = d.exercises.findIndex((e) => e.id === ds.ex), j = i + Number(ds.dir); if (j < 0 || j >= d.exercises.length) break; d.exercises = moveEx(d.exercises, i, j - i); save(); render(); scrollToOpen('.ed-open'); break; }
    case 'day-add': { if (!p) break; const lastDay = p.days[p.days.length - 1]; const nd = { id: uid(), name: 'Neuer Tag', week: lastDay ? lastDay.week || '' : '', focus: '', exercises: [] }; dropBlank(p); p.days.push(nd); S.ui.editDay = nd.id; S.ui.editEx = null; save(); render(); scrollToOpen('.ed-day.open'); break; }
    case 'day-copy': {
      const d = p && p.days.find((x) => x.id === ds.day); if (!d) break;
      const nd = Object.assign(clone(d), { id: uid(), exercises: d.exercises.map((x) => Object.assign(clone(x), { id: uid() })) }), base = d.name.replace(/ \d{1,2}$/, ''); let i = 2; while (p.days.some((x) => x.name === `${base} ${i}`)) i++;
      nd.name = `${base} ${i}`; p.days.splice(p.days.indexOf(d) + 1, 0, nd); S.ui.editDay = nd.id; S.ui.editEx = null; S.ui.confirm = null; S.ui.flash = `„${nd.name}“ ist eine Kopie von „${d.name}“.`; save(); render(); scrollToOpen('.ed-day.open'); break;
    }
    case 'day-move': {
      const d = p && p.days.find((x) => x.id === ds.day), o = d && dayNext(p, d, +ds.dir); if (!o) break;
      const i = p.days.indexOf(d), j = p.days.indexOf(o); p.days[i] = o; p.days[j] = d; save(); render(); scrollToOpen('.ed-day.open'); break;
    }
    case 'day-del-ask': S.ui.confirm = { kind: 'day-del', id: ds.day }; render(); break;
    case 'day-del': S.ui.confirm = null; if (p) { p.days = p.days.filter((d) => d.id !== ds.day); save(); render(); } break;
    case 'plan-del-ask': S.ui.confirm = { kind: 'plan-del' }; render(); break;
    case 'plan-del-confirm': if (p) { S.plans = S.plans.filter((x) => x.id !== p.id); S.ui.planPick = null; S.sel = (activePlans()[0] || { id: null }).id; pickPlan(); } S.ui.edit = false; S.ui.confirm = null; save(); render(); break;
    /* exercise sheet */
    case 'ex-alt': { const e = findEx(ds.ex); if (!e) break; openEx(e.name, e.notes, { kind: 'session', exId: e.id }, 'swap'); if (S.ui.exs) S.ui.exs.alt = (e.sug || {}).alt || ''; render(); break; }
    case 'ex-open': { let ctx = { kind: 'view' }; try { ctx = JSON.parse(ds.ctx || '{}'); } catch (e) { /* keep view */ } openEx(ds.name, ds.hint, ctx, ds.tab); break; }
    case 'ex-tab': if (S.ui.exs) { S.ui.exs.tab = ds.tab; render(); } break;
    case 'ex-close': S.ui.exs = null; render(); break;
    case 'ex-explain': explainAI(); break;
    case 'swap-ai': swapAI(); break;
    case 'swap-scope': if (S.ui.exs) { S.ui.exs.scope = ds.val; render(); } break;
    case 'swap-pick': applySwap(ds.name); break;
    case 'swap-custom': { const n = str(S.ui.exs && S.ui.exs.custom); applySwap(knownAs(n, curPlan()) || n); break; }
    /* nutrition */
    case 'nut-view': S.ui.nutView = ds.v; S.ui.nutAdd = null; S.ui.goalEdit = false; if (ds.v === 'woche') S.ui.nutWeek = weekStart(keyToDate(S.ui.nutDate).getTime()); if (ds.v === 'monat') S.ui.nutMonth = S.ui.nutDate.slice(0, 7); render(); break;
    case 'nut-day': { const nk = shiftKey(S.ui.nutDate, Number(ds.dir)); if (nk <= dayKey(Date.now())) { S.ui.nutDate = nk; S.ui.nutAdd = null; render(); } break; }
    case 'nut-today': S.ui.nutDate = dayKey(Date.now()); S.ui.nutAdd = null; render(); break;
    case 'nut-week': { const nw = weekStart(S.ui.nutWeek + Number(ds.dir) * 7 * DAY + 12 * 3600e3); if (nw <= weekStart(Date.now())) { S.ui.nutWeek = nw; render(); } break; }
    case 'nut-month': { const [y, m] = (S.ui.nutMonth || dayKey(Date.now()).slice(0, 7)).split('-').map(Number); const d = new Date(y, m - 1 + Number(ds.dir), 1); if (d.getTime() <= Date.now()) { S.ui.nutMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); } break; }
    case 'nut-goto': S.ui.nutDate = ds.k; S.ui.nutView = 'tag'; S.ui.nutAdd = null; pageTo(0); render(); break;
    case 'nut-add': nutOpen(ds.meal); scrollToOpen('.add-panel'); break;
    case 'nut-close': stopLiveScan(); if (S.ui.nutAdd && S.ui.nutAdd.ctl) S.ui.nutAdd.ctl.abort(); dishKeep(S.ui.nutAdd); S.ui.nutAdd = null; render(); break;
    case 'nut-step': {
      const na = S.ui.nutAdd; if (!na) break;
      na.step = ds.step; na.error = null; na.ask = null; na.note = null; na.via = ds.step === 'foods' ? 'foods' : null; S.ui.confirm = null;
      if (ds.step === 'menu' || ds.step === 'dish') na.pick = false;
      if (ds.step === 'manual') na.manual = na.manual || { name: '', amount: '', kcal: '', protein: '', carbs: '', fat: '' };
      if (ds.step === 'dish') na.dish = na.dish || dishDraft || { name: '', items: [], n: '' };
      render();
      // Feld nach oben holen, sonst liegen die Treffer unter der Tastatur
      const focusId = { describe: 'nut-text', foods: 'food-q', manual: 'mn-name' }[ds.step], el = focusId && document.getElementById(focusId);
      if (el) { pageSee(el.closest('.add-panel')); el.focus({ preventScroll: true }); }
      break;
    }
    case 'busy-cancel': { const na = S.ui.nutAdd; if (!na) break; if (na.ctl) na.ctl.abort(); backFromBusy(na, null); break; }
    case 'scan': startLiveScan(); break;
    case 'scan-cancel': stopLiveScan(); if (S.ui.nutAdd) { S.ui.nutAdd.step = nutHome(S.ui.nutAdd); render(); } break;
    case 'scan-manual': { stopLiveScan(); const na = S.ui.nutAdd; if (!na) break; na.step = 'scan-fail'; na.error = null; render(); const el = document.getElementById('ean-in'); if (el) el.focus(); break; }
    case 'scan-photo': { stopLiveScan(); const inp = $('#file-barcode'); inp.value = ''; inp.click(); break; }
    case 'label-photo': {
      const na = S.ui.nutAdd; if (!na) break; if (!labelOn()) { readLabel(true); break; }
      if (!S.me.label && !ds.yes) { na.labelAsk = 'Zum Ablesen geht dein Foto über unseren Server an Claude, eine KI der Firma Anthropic in den USA. Wir speichern es nicht. Fotografier bitte nur die Packung.'; render(); showErr('.add-panel .w-ask'); break; }
      if (ds.yes) { S.me.label = Date.now(); na.labelAsk = ''; save(); render(); } // nur beim ersten Mal
      const inp = $('#file-label'); inp.value = ''; inp.click(); break;
    }
    case 'meal-photo': estimateMeal(true); break;
    case 'ean-lookup': handleEan(S.ui.nutAdd && S.ui.nutAdd.eanInput, true); break;
    case 'barcode-ai': readBarcodeAI(); break;
    case 'product-new': { const na = S.ui.nutAdd; if (!na) break; na.draft = emptyDraft(''); na.draft.id = 'f' + uid(); na.labelRead = false; na.step = 'new-product'; render(); break; }
    case 'food-del-ask': S.ui.confirm = { kind: 'food-del' }; render(); showErr('.add-panel .confirm'); break;
    case 'food-del': foodDelete(); break;
    case 'food-reset': {
      const na = S.ui.nutAdd, f = na && na.draft && S.nut.foods[na.draft.id], o = f && foodOrig(f); if (!o) break;
      S.nut.foods[f.id] = Object.assign({}, o, { id: f.id, ean: f.ean || '', lastAmount: f.lastAmount || null, usedAt: Date.now(), uses: f.uses || 0 }); save(); openAmount(S.nut.foods[f.id]); break;
    }
    case 'food-edit': { const na = S.ui.nutAdd; if (!na || !na.food) break; if (na.food.parts) { dishKeep(na); na.dish = { id: na.food.id, name: na.food.name, items: na.food.parts.slice(), n: fmt(na.food.n || 1) }; na.pick = false; na.error = null; na.step = 'dish'; render(); break; } if (String(na.food.id).startsWith('bls-')) blsLoad(); na.error = null; na.draft = draftFrom(na.food); na.labelRead = false; na.share = !!na.food.shared; na.step = 'new-product'; render(); break; }
    case 'food-pick': { const f = S.nut.foods[ds.id]; if (f) openAmount(f); break; }
    case 'product-save': {
      const na = S.ui.nutAdd; if (!na || !na.draft) break;
      const d = na.draft, kcal = num(d.per100.kcal) ?? macroKcal(d.per100);
      if (!str(d.name)) { na.error = 'Gib dem Produkt einen Namen.'; render(); showErr('.add-panel .err'); break; }
      const pcs = d.unit === 'Portion';
      if (kcal == null) { na.error = `Trag die Nährwerte oder die Kalorien pro ${pcs ? 'Portion' : '100 ' + d.unit} ein.`; render(); showErr('.add-panel .err'); break; }
      const bad = nutProblem(d.per100, pcs ? null : 100, kcal) || (str(d.portion) !== '' && !(amountOf(d.portion) > 0 && amountOf(d.portion) <= 5000) ? `Prüf bitte die Portion, zum Beispiel 30. Sie darf auch leer bleiben.` : ''); if (bad) { na.error = bad; render(); showErr('.add-panel .err'); break; }
      const id = d.id || d.ean || 'f' + uid(), old = S.nut.foods[id] || {};
      const per100 = {}; NUTRIENTS.forEach(([nk]) => { per100[nk] = num(d.per100[nk]); }); per100.kcal = kcal;
      if (!noMacros(per100)) ['protein', 'carbs', 'fat'].forEach((nk) => { if (per100[nk] == null) per100[nk] = 0; });
      if (pcs) Object.keys(per100).forEach((nk) => { if (per100[nk] != null) per100[nk] = Math.round(per100[nk] * 10000) / 100; });
      const food = { id, ean: d.ean || '', name: str(d.name), brand: str(d.brand), unit: pcs ? 'Portion' : d.unit === 'ml' ? 'ml' : 'g', portion: pcs ? 1 : amountOf(d.portion), per100, lastAmount: old.lastAmount || null, usedAt: Date.now(), uses: old.uses || 0 };
      if (old.shared) food.shared = true;
      if (old.source && sameFood(old, food)) { na.labelRead = false; openAmount(old); break; } // nichts geändert, die Quelle bleibt stehen
      const orig = old.source ? { name: old.name, brand: old.brand || '', quantity: old.quantity || '', unit: old.unit, portion: old.portion || null, portions: old.portions, source: old.source, per100: old.per100 } : old.orig;
      if (orig) food.orig = orig; // für „Originalwerte wiederherstellen“
      if (old.portions) food.portions = old.portions;
      S.nut.foods[id] = food; save(); na.labelRead = false;
      if (food.ean && na.share && !noMacros(per100) && old.source !== 'shared' && old.source !== 'off') shareFood(food); // fremde Einträge bleiben, wie sie sind
      else if (old.shared && !na.share) unshareFood(food);
      openAmount(food); break;
    }
    case 'amount-quick': { const na = S.ui.nutAdd; if (!na) break; na.amount = fmt(Number(ds.val)); na.por = null; na.error = null; na.ask = null; render(); break; }
    /* übliche Portionen: „2 × Scheibe“ */
    case 'por-pick': { const na = S.ui.nutAdd, x = na && na.food && portionsOf(na.food)[Number(ds.i)]; if (!x) break; na.por = x; na.cnt = 1; na.amount = fmt(x[1]); na.error = null; na.ask = null; render(); break; }
    case 'por-step': { const na = S.ui.nutAdd; if (!na || !na.por) break; const c = na.cnt; na.cnt = Number(ds.d) > 0 ? (c < 1 ? 1 : Math.min(30, c + 1)) : c <= 1 ? 0.5 : c - 1; na.amount = fmt(na.por[1] * na.cnt); na.error = null; na.ask = null; render(); break; }
    case 'amount-add': {
      const na = S.ui.nutAdd; if (!na || !na.food) break;
      const amt = amountOf(na.amount), bad = amountProblem(amt); if (bad) { na.error = bad; na.ask = null; render(); break; }
      const f = na.food, v = scaleFood(f, amt); na.error = null; na.ask = ds.yes === '1' ? null : amountAsk(f.name, amt, f.unit, v.kcal); if (na.ask) { render(); break; }
      putFood(f, amt); break;
    }
    /* „+“ neben einem eigenen Produkt: dieselbe Menge wie zuletzt */
    case 'food-again': { const f = S.nut.foods[ds.id]; if (S.ui.nutAdd && f && f.lastAmount) putFood(f, f.lastAmount); break; }
    case 'meal-copy': {
      const na = S.ui.nutAdd; if (!na) break;
      const k = na.day || S.ui.nutDate, list = dayData(ds.k).entries.filter((e) => e.meal === na.meal).map((e) => Object.assign({}, e, { id: uid(), ts: Date.now() })); if (!list.length) break;
      ensureDay(k).entries.push(...list); list.forEach((e) => { const f = S.nut.foods[e.foodId]; if (f) { f.usedAt = Date.now(); f.uses = (f.uses || 0) + 1; } });
      S.ui.undoFood = { k, meal: na.meal, ids: list.map((e) => e.id), text: `${nOf(list.length, 'Eintrag', 'Einträge')} übernommen.` };
      S.ui.nutAdd = null; save(); render(); break;
    }
    case 'dish-item': { const na = S.ui.nutAdd; if (!na || !na.dish) break; Object.assign(na, { pick: true, step: 'foods', via: 'foods', error: null, note: null }); S.ui.foodQuery = ''; S.ui.offRes = null; render(); const el = document.getElementById('food-q'); if (el) { pageSee(el.closest('.add-panel')); el.focus({ preventScroll: true }); } break; }
    case 'dish-del': { const na = S.ui.nutAdd; if (!na || !na.dish) break; na.dish.items = na.dish.items.filter((x, i) => i !== Number(ds.i)); render(); break; }
    case 'dish-save': if (S.ui.nutAdd && S.ui.nutAdd.dish) dishSave(); break;
    case 'estimate-run': estimateMeal(null); break;
    case 'est-del': { const na = S.ui.nutAdd; if (!na || !na.items) break; na.items.splice(Number(ds.i), 1); render(); break; }
    case 'est-add': {
      const na = S.ui.nutAdd; if (!na || !na.items || !na.items.length) break;
      const day = ensureDay(na.day || S.ui.nutDate);
      na.items.forEach((it) => day.entries.push({ id: uid(), meal: na.meal, name: it.name, amount: it.grams || null, unit: 'g', kcal: it.kcal, protein: it.protein, carbs: it.carbs, fat: it.fat, estimated: true, ts: Date.now() }));
      nutNext(`${na.items.length === 1 ? na.items[0].name + ' ist' : na.items.length + ' Lebensmittel sind'} eingetragen.`); break;
    }
    case 'manual-add': {
      const na = S.ui.nutAdd; if (!na || !na.manual) break;
      const m = na.manual, kcal = num(m.kcal) ?? macroKcal(m);
      if (!str(m.name) || kcal == null) { na.error = 'Trag einen Namen und die Nährwerte oder Kalorien ein.'; na.ask = null; render(); showErr('.add-panel .err'); break; }
      const amt = amountOf(m.amount), bad = (str(m.amount) !== '' && amt == null ? amountProblem(amt) : '') || nutProblem(m, amt, kcal); if (bad) { na.error = bad; na.ask = null; render(); break; }
      na.error = null; na.ask = ds.yes === '1' ? null : amountAsk(str(m.name), amt, 'g', kcal); if (na.ask) { render(); break; }
      na.manual = null; putFood(manualFood(m, amt, kcal), amt || 1); break;
    }
    case 'entry-del': {
      const day = S.nut.days[S.ui.nutDate], i = day ? day.entries.findIndex((e) => e.id === ds.id) : -1; if (i < 0) break;
      { const e = day.entries.splice(i, 1)[0]; S.ui.undoFood = { k: S.ui.nutDate, i, e, meal: e.meal, text: `${e.name} ist entfernt.` }; }
      if (S.ui.entry && S.ui.entry.id === ds.id) S.ui.entry = null; save(); render(); break;
    }
    case 'entry-undo': {
      const u = S.ui.undoFood; if (!u) break;
      const l = ensureDay(u.k).entries;
      if (u.ids) S.nut.days[u.k].entries = l.filter((e) => !u.ids.includes(e.id)); // übernommene Mahlzeit wieder weg
      else if (!l.some((e) => e.id === u.e.id)) l.splice(Math.min(u.i, l.length), 0, u.e);
      S.ui.undoFood = null; save(); render(); break;
    }
    case 'entry-open': { const e = findEntry(ds.id); if (!e) break; S.ui.entry = { id: e.id, amount: e.amount ? fmt(e.amount, 2) : '', meal: e.meal, day: S.ui.nutDate }; render(); break; }
    case 'entry-close': S.ui.entry = null; render(); break;
    case 'entry-save': {
      const u = S.ui.entry, e = u && findEntry(u.id); if (!e) break;
      const food = entryFood(e), amt = amountOf(u.amount), from = S.ui.nutDate, to = /^\d{4}-\d{2}-\d{2}$/.test(u.day || '') ? u.day : '';
      const off = to && to <= dayKey(Date.now()) ? '' : to ? 'Dieser Tag kommt erst noch. Wähl heute oder einen Tag davor.' : 'Wähl bitte einen Tag.', bad = (food || e.amount ? amountProblem(amt) : '') || off;
      if (bad) { const m = document.getElementById('entry-err'), inp = document.getElementById(bad === off ? 'entry-day' : 'entry-amount'); if (m) { m.hidden = false; m.textContent = bad; } if (inp) { inp.focus(); if (bad !== off) inp.select(); } break; }
      u.ask = ds.yes === '1' || !amt || amt === e.amount ? null : amountAsk(e.name, amt, e.unit, (food ? scaleFood(food, amt) : scaleEntry(e, amt)).kcal); if (u.ask) { render(); break; }
      if (amt && amt !== e.amount) {
        if (food) Object.assign(e, scaleFood(food, amt)); else if (e.amount) Object.assign(e, scaleEntry(e, amt));
        e.amount = amt; if (food) food.lastAmount = amt;
      }
      e.meal = u.meal || e.meal;
      if (to !== from) { S.nut.days[from].entries = S.nut.days[from].entries.filter((x) => x.id !== e.id); ensureDay(to).entries.push(e); S.ui.flash = `${e.name} steht jetzt am ${keyToDate(to).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit' })}`; }
      save(); S.ui.entry = null; render(); if (to !== from) pageTo(0); break;
    }
    case 'off-search': offSearch(); break;
    case 'bls-pick': { const f = foodById(ds.id); if (f) openAmount(f); break; } // in die eigene Liste kommt es erst mit dem Eintragen
    case 'shared-pick': { const st = S.ui.offRes, f = st && st.shared && st.shared[Number(ds.i)]; if (!f) break; openAmount(S.nut.foods[f.id] || f); break; }
    case 'food-report': { const na = S.ui.nutAdd; if (na && na.food) reportFood(na.food); break; }
    case 'off-pick': { const st = S.ui.offRes, f = st && st.items[Number(ds.i)]; if (!f) break; openAmount(S.nut.foods[f.id] || f); break; }
    case 'water': { const day = ensureDay(S.ui.nutDate); day.water = Math.max(0, (day.water || 0) + Number(ds.ml)); saveSoon(); render(); break; }
    case 'kcal-auto': {
      const na = S.ui.nutAdd, o = ds.pre === 'gd' ? S.ui.goalDraft : ds.pre === 'mn' ? na && na.manual : na && na.draft && na.draft.per100;
      if (!o) break;
      o.own = false; o.kcal = String(macroKcal(o)); render(); break;
    }
    case 'me-edit': meOpen(); render(); pageTo(0); break;
    case 'me-cancel': S.ui.meEdit = null; render(); break;
    case 'me-save': meSave(); save(); render(); break;
    case 'bodyp-edit': bodyProfOpen(); render(); scrollToOpen('.body-prof'); break;
    case 'bodyp-cancel': S.ui.bodyProf = null; render(); break;
    case 'bodyp-save': if (bodyProfSave(ds.yes === '1')) { guardGoal(); save(); } render(); if (S.ui.bodyProf) showErr('.body-prof .err, .body-prof .w-ask'); break;
    case 'train-edit': trainOpen(); render(); break;
    case 'train-cancel': S.ui.trainEdit = null; render(); break;
    case 'train-save': if (trainSave()) { guardGoal(); save(); } render(); scrollToOpen('.train-form .err'); break;
    case 'goal-fresh': case 'goal-keep': case 'goal-later': case 'goal-same': case 'goal-shift': case 'goal-seen': case 'low-seen': goalAct(a, ds); break;
    case 'goal-weigh': bodyOpen(null); go('koerper'); scrollToOpen('.body-form'); break;
    case 'goal-edit': closeForms(); S.ui.goalDraft = initGoalDraft(); S.ui.goalEdit = true; render(); scrollToOpen('.goal-form'); break;
    case 'goal-cancel': S.ui.goalEdit = false; render(); break;
    case 'goal-save': if (goalSave(ds.yes === '1')) save(); render(); scrollToOpen('.goal-form .err'); if (S.ui.goalEdit) showErr('.goal-form .w-ask'); break;
    /* history & feedback */
    case 'feedback-open': S.ui.feedbackId = ds.id; go('auswertung'); break;
    case 'coach-run': runCoach(ds.id); break;
    case 'hist-toggle': S.ui.openHist = S.ui.openHist === ds.id ? null : ds.id; S.ui.confirm = null; S.ui.hed = null; render(); break;
    case 'hist-fix': { const w = S.workouts.find((x) => x.id === ds.id); if (!w) break; go('verlauf'); S.ui.openHist = w.id; S.ui.hed = histDraft(w); S.ui.confirm = null; render(); scrollToOpen('.hed'); break; }
    case 'hed-open': { const w = S.workouts.find((x) => x.id === ds.id); if (!w) break; S.ui.hed = histDraft(w); S.ui.confirm = null; render(); break; }
    case 'late-open': lateOpen(); S.ui.confirm = null; S.ui.openHist = null; render(); pageTo(0); break;
    case 'hed-cancel': S.ui.hed = null; render(); break;
    case 'hed-save': if (S.ui.hed) S.ui.hed.yes = ds.yes === '1'; if (!histSave()) { render(); scrollToOpen('.hed .err'); break; } S.ui.flash = S.ui.hed && S.ui.hed.neu ? 'Training nachgetragen.' : 'Training gespeichert.'; S.ui.hed = null; save(); render(); pageTo(0); break;
    case 'hed-add-set': { const e = S.ui.hed && S.ui.hed.exercises.find((x) => x.id === ds.ex); if (!e) break; e.sets.push(blankSet(e.sets.filter((x) => !x.drop).pop())); render(); break; }
    case 'hed-del-set': { const e = S.ui.hed && S.ui.hed.exercises.find((x) => x.id === ds.ex); if (!e || e.sets.length < 2) break; e.sets.pop(); render(); break; }
    case 'hed-del-ex': { const h = S.ui.hed; if (!h) break; h.exercises = h.exercises.filter((x) => x.id !== ds.ex); render(); break; }
    case 'hed-add-ex': {
      const h = S.ui.hed; if (!h) break;
      const name = str(h.newEx); if (!name) { const inp = document.getElementById('hed-new'); if (inp) inp.focus(); break; }
      addAsk('hed', name); render(); if (S.ui.newAsk) showErr('.new-ask'); break;
    }
    case 'hist-del-ask': S.ui.confirm = { kind: 'hist-del', id: ds.id }; render(); break;
    case 'hist-del-confirm': S.workouts = S.workouts.filter((w) => w.id !== ds.id); S.ui.confirm = null; save(); render(); break;
    /* Claude chat bridge */
    case 'bridge-copy': {
      const j = bridgeJob; if (!j) break;
      const done = () => { if (bridgeJob === j) { j.copied = true; claudeKeep(); renderBridge(); } };
      const fallback = () => { const det = document.querySelector('#bridge details'); if (det) det.open = true; const ta = document.getElementById('bridge-prompt'); if (ta) { ta.focus(); ta.select(); } };
      try { navigator.clipboard.writeText(j.prompt).then(done, fallback); } catch (e) { fallback(); }
      break;
    }
    case 'bridge-paste': {
      const j = bridgeJob; if (!j) break;
      const fail = () => { if (bridgeJob === j) { j.error = 'Einfügen ging nicht automatisch. Tipp lange ins Feld und wähle „Einfügen“.'; renderBridge(); } };
      try { navigator.clipboard.readText().then((t) => { if (bridgeJob === j) { j.answer = t; j.error = null; claudeKeep(); renderBridge(); } }, fail); } catch (e) { fail(); }
      break;
    }
    case 'bridge-apply': {
      const j = bridgeJob; if (!j) break;
      const v = parseLoose(j.answer);
      if (v == null || typeof v !== 'object') { j.error = 'In der Antwort sind keine lesbaren Daten. Kopiere Claudes ganze Antwort und füge sie noch einmal ein.'; renderBridge(); break; }
      bridgeJob = null; renderBridge(); j.resolve(v); break;
    }
    case 'bridge-cancel': closeBridge(); break;
    /* data & backup */
    case 'data-open': S.ui.data = { msg: null, err: false, pending: null, at: ds.val }; renderData(); break;
    case 'data-close': S.ui.data = null; renderData(); break;
    case 'backup-export': exportBackup(); break;
    case 'table-export': exportTable(); break;
    case 'sound-set': setMe({ sound: ds.val }); if (ds.val === 'an') { ensureAudio(); beep(); } save(); renderData(); break;
    case 'claude-set': setMe({ claude: ds.val }); save(); renderData(); render(); break;
    case 'wipe-ask': if (S.ui.data) { S.ui.data.wipe = ds.val === '1'; renderData(); } break;
    case 'wipe-all': if (!ACC) wipeDevice(); break;
    case 'home-hint-off': accFlag(HOME_KEY, true); render(); break;
    case 'install-now': if (installEv) { const ev = installEv; installEv = null; ev.prompt(); if (ev.userChoice) ev.userChoice.then(() => render()); } break;
    case 'backup-pick': { const inp = $('#file-backup'); inp.value = ''; inp.click(); break; }
    case 'backup-discard': if (S.ui.data) { S.ui.data.pending = null; renderData(); } break;
    case 'backup-apply': {
      const d = S.ui.data; if (!d || !d.pending) break;
      const was = JSON.stringify(dataPayload()), x = d.pending.data; d.pending = null;
      S.active = null; applyData(x);
      if (!viewsOk()) { applyData(JSON.parse(was)); d.msg = 'Dieses Backup ist beschädigt und lässt sich nicht laden. Deine Daten sind unverändert.'; d.err = true; render(); renderData(); break; }
      brokenSeen(); lsWrite(); lostWarn();
      if (S.ui.ob) { obEnd('start'); }
      d.msg = 'Backup geladen.'; d.err = false;
      render(); renderData(); break;
    }
    // Daten beim Start weg oder unlesbar (lostWarn)
    case 'lost-get': accMode('home'); go('konto'); syncNow(); break;
    case 'lost-hide': brokenSeen(); lostWarn(); break;
    case 'lost-save': { const b = brokenRead(); if (!b) break; S.ui.data = { msg: null, err: false, pending: null, at: 'backup' }; renderData(); giveFile(b.text, `satzbuch-unlesbar-${dayKey(b.at)}.txt`, 'text/plain', 'Unlesbare Daten'); break; }
    case 'lost-ask': if (S.ui.data) { S.ui.data.drop = ds.val === '1'; renderData(); } break;
    case 'lost-drop': brokenDrop(); lostWarn(); if (S.ui.data) { S.ui.data.drop = false; renderData(); } break;
    default: if (a.startsWith('ob-')) obAct(a, ds); else if (a.startsWith('acc-')) accAct(a, ds); else if (a.startsWith('chat-')) chatAct(a, ds); else if (a.startsWith('push-')) pushAct(a, ds); else if (a.startsWith('ep-')) epAct(a, ds);
  }
}

/* ---------- inputs ---------- */
/* Pause im Plan: „90“ sind Sekunden, „1:30“ und „1,30“ Minuten. Eine einzelne Ziffer sind auch Minuten, denn 2 Sekunden Pause will niemand. */
function restSec(v) {
  const s = str(v), n = /^\d([.,]\d?)?$/.test(s) ? Math.round(num(s) * 60) : parseDur(s);
  return n == null ? null : Math.min(900, n);
}
/* Ziel im Plan lesen: Wiederholungen, Zeit oder Strecke. Nur eine Zahl bekommt die passende Einheit. null = nicht lesbar */
function repsFor(ex, v) {
  // Ausgeschriebene Einheiten auf die kurzen bringen: „30 Sekunden“, „2 Min.“, „200 Meter“
  let s = [['sekunden?|sek|sec', 's'], ['minuten?|min', 'min'], ['kilometer', 'km'], ['meter', 'm']].reduce((t, [re, u]) => t.replace(new RegExp(`(\\d)\\s*(?:${re})\\.?(?![a-zäöü])`, 'gi'), `$1 ${u}`), str(v).replace(/\s*[–—-]\s*/g, '-')); const plain = () => /^\d+([.,]\d+)?(-\d+([.,]\d+)?)?$/.test(s), mode = modeOf(ex);
  if (mode === 'zeit') {
    // Steht das Ziel in Minuten, sind es die getippten Zahlen auch. „1:30“ bei 60 min sind Stunden
    const long = !!exKind(ex.name), goal = (parseRangeSec(ex.reps) || {}).hi || 0, hm = s.replace(/[.,]/, ':').match(/^(\d):([0-5]\d)$/);
    s = asMinutes(s); if (hm && long && goal >= 1800 && +hm[1] * 60 + +hm[2] < goal * 0.25) s = `${+hm[1] * 60 + +hm[2]} min`;
    s = s.replace(/^(\d+)[.,](\d{2})$/, '$1:$2'); if (plain()) s += long && goal >= 300 ? ' min' : ' s';
    const r = parseRangeSec(s); return r && r.lo > 0 && r.hi <= (long ? 12 : 2) * 3600 ? s : null;
  }
  // Nur eine Zahl: mit Komma oder unter 100 im km-Feld sind es Kilometer, alles ab 100 sind Meter
  if (mode === 'strecke') { if (plain()) s += (targetKm(ex.reps) ? num(s) < 100 : isCarry(ex.name) ? false : /[.,]/.test(s) || num(s) < 25) ? ' km' : ' m'; return /^[^a-z]*\d\s*(km|m)\b/i.test(s) && parseDist(s) > 0 ? s : null; }
  const l = repList(s), same = s.match(/^(\d{1,3})(?:\s*\/\s*\1)+$/); if (l || same) return l ? (Math.max(...l) <= 300 ? l.join('/') : null) : same[1]; // für jeden Satz ein eigenes Ziel
  const r = /^\d+(-\d+)?(\s+\D.*)?$/.test(s) ? parseRange(s) : null; return r && r.lo > 0 && r.hi <= 300 ? s : null;
}
/* Eine Übung im Plan bearbeiten, beim Verlassen des Feldes. Was nicht geht, wird nicht übernommen, dann steht wieder da, was gilt. */
function exInput(p, ex, f, el) {
  const v = el.value, mode = modeOf(ex), tank = isRir(p) && mode === 'kraft', n = num(v), list = mode === 'kraft' ? repList(ex.reps) : null, show = (id, x) => { const o = document.getElementById(`${id}-${ex.id}`); if (o) o.value = x; }; let bad = '';
  if (f === 'sets') {
    if (n >= 1 && n <= 20) ex.sets = Math.round(n); else bad = 'Möglich sind 1 bis 20 Sätze.';
    if (list && !bad) { const l = Array.from({ length: ex.sets }, (_, i) => listAt(list, i)); ex.reps = l.some((x) => x !== l[0]) ? l.join('/') : String(l[0]); show('er', ex.reps); }
  }
  else if (f === 'kg') { if (!str(v)) delete ex.kg; else if (n > 0 && n <= 700) ex.kg = n; else bad = 'Trag das Gewicht in kg ein, zum Beispiel 42,5.'; }
  else if (f === 'rpe') { const r = n == null ? null : tank ? 10 - n : n; if (r != null && r >= 1 && r <= 10) ex.rpe = r; else bad = tank ? 'Möglich sind 0 bis 9 im Tank.' : 'Möglich ist RPE 1 bis 10.'; }
  else if (f === 'rest') { const r = restSec(v); if (r != null) ex.rest = r; else bad = 'Schreib die Pause zum Beispiel als 90 oder 1,30.'; }
  else { // „3x8“ im Feld Wdh. heißt 3 Sätze mit 8
    const sx = mode === 'kraft' && str(v).match(/^(\d{1,2})\s*[x×*]\s*(\d.*)$/i); if (sx && +sx[1] >= 1 && +sx[1] <= 20 && repsFor(ex, sx[2])) { ex.sets = +sx[1]; show('es', ex.sets); el.value = sx[2]; return exInput(p, ex, f, el); }
    if (mode === 'kraft' && /^(max|maximal|amrap)\.?$/i.test(str(v))) {
      ex.reps = maxReps(ex.name); ex.notes = maxNote(ex.notes); show('eh', ex.notes); if (!weekRules(p, ex)) { ex.rpe = 9; show('ep', fmt(tank ? 1 : 9)); }
      const o = document.getElementById('ex-msg'); if (o) { o.hidden = false; o.className = 'small note'; o.textContent = `„max“ heißt: so viele, wie sauber gehen. Los geht es mit ${rangeTxt(ex.reps)}, danach schlägt dir die App etwas mehr vor als beim letzten Mal.`; }
      el.value = ex.reps; return;
    }
    // „30 s“ oder „200 m“ bei einer eigenen Übung: Dann ist eine Zeit oder Strecke gemeint
    const as = mode === 'kraft' && !catEntry(ex.name) ? (/\d\s*(s|sek|sekunden?|min|minuten?)\.?$/i.test(str(v)) ? 'zeit' : /\d\s*(k?m|(kilo)?meter)$/i.test(str(v)) ? 'strecke' : '') : '', other = as && repsFor(Object.assign({}, ex, { mode: as }), v);
    if (other) { ex.mode = as; ex.reps = other; render(); return; }
    const r = repsFor(ex, v), k = mode === 'kraft' && r && /^\d+(\s*[-–\/,;]\s*\d+){2,}$|^\d+\s*\/\s*\d+$/.test(str(v)) ? str(v).split(/\D+/).filter(Boolean).length : 0; if (r) { ex.reps = r; if (k) { ex.sets = Math.min(20, k); show('es', ex.sets); } } else bad = { kraft: 'Schreib Wiederholungen, zum Beispiel 10, 8-12 oder 12/10/8.', zeit: exKind(ex.name) ? 'Schreib eine Zeit, zum Beispiel 45 min oder 1:30 h.' : 'Schreib eine Zeit, zum Beispiel 45 s oder 1:30.', strecke: 'Schreib eine Strecke, zum Beispiel 400 m oder 5 km.' }[mode]; }
  const m = document.getElementById('ex-msg');
  if (m) { m.hidden = !bad; m.className = 'err'; m.textContent = bad ? `${str(v) ? `„${str(v).slice(0, 14)}“ geht nicht. ` : ''}${bad}` : ''; }
  el.value = exVals(p, ex)[f];
}
/* Was in den Feldern der Übung steht. exShow schreibt es hinein, ohne die Seite neu zu bauen, denn sonst ginge der Tipp auf den nächsten Knopf verloren */
const exVals = (p, ex) => ({ sets: ex.sets, rest: fmtTime(ex.rest || 0), rpe: ex.rpe == null ? '' : fmt(isRir(p) && modeOf(ex) === 'kraft' ? 10 - ex.rpe : ex.rpe), reps: ex.reps, kg: ex.kg > 0 ? fmt(ex.kg, 2) : '' });
function exShow(p, ex) { const v = exVals(p, ex); Object.entries({ sets: 'es', reps: 'er', rpe: 'ep', rest: 'et', kg: 'ekg' }).forEach(([k, id]) => { const o = document.getElementById(`${id}-${ex.id}`); if (o) o.value = v[k]; }); }
/* Wer direkt auf einen Knopf tippt, hat das Feld noch nicht verlassen. Seinen Wert vorher übernehmen */
function flushField() { const el = document.activeElement, d = el && el.dataset; if (d && el.tagName === 'INPUT' && (d.bind === 'rir' || d.bind === 'est' || (d.bind === 'set' && el.value !== el.defaultValue) || (d.bind === 'ex' && EX_LATE.includes(d.f)))) el.dispatchEvent(new Event('change', { bubbles: true })); }
const EX_LATE = ['sets', 'rest', 'rpe', 'reps', 'kg'];
function onBind(ev) {
  const el = ev.target; const kind = el.dataset && el.dataset.bind; if (!kind) return;
  const ds = el.dataset, v = el.type === 'checkbox' ? el.checked : el.value;
  const p = curPlan();
  if (kind === 'set') { const e = findEx(ds.ex); if (!e) return; setField(e, +ds.i, ds.f, v); saveSoon(); }
  else if (kind === 'hed') {
    const h = S.ui.hed; if (!h) return;
    askGone(h, '.hed'); // die Nachfrage galt dem alten Wert
    if (!ds.ex) { h[ds.f] = v; if (ds.f === 'newEx') newGone(); }
    else { const e = h.exercises.find((x) => x.id === ds.ex); if (!e) return; if (ds.i != null) hedField(h, e, +ds.i, ds.f, v); else e[ds.f] = v; }
  }
  else if (kind === 'late') { lateDay(v); render(); }
  else if (kind === 'wnote') { const w = S.workouts.find((x) => x.id === ds.id); if (!w) return; const t = str(v).slice(0, 300); if (t) w.note = t; else delete w.note; saveSoon(); }
  else if (kind === 'histq' || kind === 'histm') { S.ui.hq = Object.assign({}, S.ui.hq, { [kind === 'histq' ? 'q' : 'm']: v }); S.ui.openHist = null; const o = document.getElementById('hist-list'); if (o) o.innerHTML = histList(); }
  else if (kind === 'form') { S.form[ds.f] = v; S.ui.formDirty = true; if (ev.type === 'change') askCheck(S.form, ds.f); }
  else if (kind === 'push') pushBind(ds.f, v);
  else if (kind === 'ep') epBind(ds.f, v, ds);
  else if (kind === 'obf') obAskBind(ds.f, v, ev.type === 'change');
  else if (kind === 'nutf') { if (S.ui.nutAdd) S.ui.nutAdd[ds.f] = v; }
  else if (kind === 'bridge') { if (bridgeJob) { bridgeJob.answer = v; claudeKeep(); } }
  else if (kind === 'draft') { const na = S.ui.nutAdd; if (na && na.draft) { na.draft[ds.f] = v; if (ds.f === 'unit' && ev.type === 'change') render(); } }
  else if (kind === 'draft100') { const na = S.ui.nutAdd; if (na && na.draft) setMacro(na.draft.per100, ds.f, v, 'pd'); }
  else if (kind === 'manual') { const na = S.ui.nutAdd; if (na && na.manual) { askGone(na, '.add-panel'); setMacro(na.manual, ds.f, v, 'mn'); } }
  else if (kind === 'goal') goalBind(ds.f, v);
  else if (kind === 'dish') { const na = S.ui.nutAdd; if (!na || !na.dish) return; na.dish[ds.f] = v; const o = document.getElementById('dish-one'); if (o) o.textContent = dishLine(na.dish); }
  else if (kind === 'est') {
    const na = S.ui.nutAdd, it = na && na.items && na.items[+ds.i], amt = amountOf(v); if (!it || ev.type !== 'change') return;
    if (amt > 0 && amt <= AMOUNT_MAX && amt !== it.grams) { const b = it.base || (it.base = Object.assign({}, it)); if (b.grams > 0) { const x = amt / b.grams; it.kcal = Math.round(b.kcal * x); ['protein', 'carbs', 'fat'].forEach((q) => { it[q] = r1(b[q] * x); }); } it.grams = amt; }
    render();
  }
  else if (kind === 'foodq') { S.ui.foodQuery = v; refreshFoodResults(); }
  else if (kind === 'exs') { if (S.ui.exs) S.ui.exs[ds.f] = v; }
  else if (kind === 'body') { if (S.ui.bodyEdit) { askGone(S.ui.bodyEdit, '.body-form'); S.ui.bodyEdit[ds.f] = v; } }
  else if (kind === 'ob') obBind(ds.f, v);
  else if (kind === 'acc') { accForm().f[ds.f] = v; accFixed(ds.f, el); }
  else if (kind === 'me') { if (S.ui.meEdit) S.ui.meEdit[ds.f] = v; }
  else if (kind === 'bodyp') { if (S.ui.bodyProf) { askGone(S.ui.bodyProf, '.body-prof'); S.ui.bodyProf.v[ds.f] = v; } }
  else if (kind === 'trainp') { const d = S.ui.trainEdit; if (!d) return; if (el.tagName === 'SELECT') { askSet(d, ds.f, v); if (ev.type === 'change' && ds.f !== 'bestD') render(); } else { d[ds.f] = v; if (ev.type === 'change') askCheck(d, ds.f); } }
  else if (kind === 'bodyf') { if (ev.type === 'change') { S.ui.bodyField = v; render(); } }
  else if (kind === 'exw') {
    const x = S.ui.exs; if (!x) return;
    x.wtext = v; const r = parseWeights(v);
    if (!r.error) { setWeights(x.name, r.list); saveSoon(); }
    const out = document.getElementById('ex-weights-out'), more = document.getElementById('ex-weights-more');
    if (out) out.innerHTML = weightsText(x); if (more) more.innerHTML = weightsMore(x);
  }
  else if (kind === 'exnote') {
    const x = S.ui.exs; if (!x) return;
    const k = exSlug(x.name), t = String(v);
    if (str(t)) S.exnotes[k] = { name: x.name, text: t, at: Date.now() }; else delete S.exnotes[k];
    saveSoon();
  }
  else if (kind === 'entry') {
    if (!S.ui.entry) return;
    askGone(S.ui.entry, '#entrysheet'); S.ui.entry[ds.f] = v;
    if (ds.f === 'amount') { const e = findEntry(S.ui.entry.id), box = document.getElementById('entry-rows'), m = document.getElementById('entry-err'); if (m) m.hidden = true; if (e && box) box.innerHTML = entryRows(e, entryFood(e), v); }
  }
  else if (kind === 'nutAmount') {
    const na = S.ui.nutAdd; if (!na || !na.food) return;
    askGone(na, '.add-panel'); na.amount = v;
    if (na.por) { na.por = null; const q = document.querySelector('.add-panel .qty'); if (q) q.remove(); }
    document.querySelectorAll('.add-panel .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.act === 'amount-quick' && Number(c.dataset.val) === amountOf(v))));
    const pv = document.getElementById('amount-preview'), sv = scaleFood(na.food, amountOf(v) || 0);
    if (pv) pv.textContent = `= ${fmt(sv.kcal, 0)} kcal · ${macroText(sv)}`;
  }
  else if (kind === 'share') { if (S.ui.share) { S.ui.share[ds.f] = v; render(); } }
  else if (kind === 'ui') { S.ui[ds.f] = v; if (ds.f === 'newEx') newGone(); }
  else if (kind === 'newg') { if (S.ui.newAsk) S.ui.newAsk.g = v; }
  else if (kind === 'freename') { if (!S.active) return; S.active.dayName = str(v).slice(0, 60) || FREE_NAME; const o = document.querySelector('.session-head .big-h'); if (o) o.textContent = S.active.dayName; saveSoon(); }
  else if (kind === 'uichk') S.ui[ds.f] = ev.target.checked;
  else if (kind === 'chat') { S.ui.chatText = v; chatGrow(ev.target); }
  else if (kind === 'prog') { if (ev.type === 'change') { S.ui.progEx = v; render(); } }
  else if (kind === 'plan' && p) {
    if (ds.f === 'startDate') { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) p.startDate = keyToDate(v).getTime(); }
    else if (ds.f === 'scale') { p.scale = v === 'rir' ? 'rir' : 'rpe'; if (ev.type === 'change') render(); }
    else if (ds.f === 'type') { if (TYPES.some((t) => t.id === v)) p.type = v; if (ev.type === 'change') render(); }
    else if (ds.f === 'repeat') p.repeat = !!v;
    else p[ds.f] = v;
    saveSoon();
  } else if (kind === 'rir' && p) {
    if (ev.type !== 'change') return; // erst beim Verlassen, sonst wäre bei „0-1“ schon die 0 gespeichert
    const i = Number(ds.i), rpe = !isRir(p), typed = String(v).trim().replace(',', '.'), s = rpe ? swapScale(typed) : typed, c = Number(ds.c) || 1, vals = cycleVals(p, c), tank = parseRir(s), wrong = !!s && !(tank && tank.hi <= 5);
    if (!wrong) { vals[i] = !s ? null : /^\d+(\.\d+)?$/.test(s) ? Number(s) : /^d/i.test(s) ? 'D' : s.replace('–', '-'); setCycle(p, c, vals); saveSoon(); }
    else el.value = vals[i] == null ? '' : rpe ? swapScale(vals[i]) : String(vals[i]);
    { const m = document.getElementById('rir-msg'); m.hidden = !wrong; m.textContent = wrong ? `W${i + 1}: „${String(v).trim().slice(0, 12)}“ geht nicht. Nimm eine Zahl von ${rpe ? '5 bis 10, einen Bereich wie 9-10' : '0 bis 5, einen Bereich wie 0-1'} oder D.` : ''; }
  } else if (kind === 'day' && p) { const d = p.days.find((x) => x.id === ds.day); if (d) {
    if (ds.f === 'name' && !str(v)) { if (ev.type === 'change') el.value = d.name; return; } // leer: der alte Name bleibt
    if (ds.f !== 'week') d[ds.f] = v;
    else { // „Unterkörper 2 B“ in Woche A heißt danach „Unterkörper 2 A“
      const was = d.week || '', now = String(v).trim().toUpperCase().slice(0, 3); d.week = now;
      if (was && d.name.toUpperCase().endsWith(` ${was}`)) { d.name = `${d.name.slice(0, -was.length - 1)}${now ? ` ${now}` : ''}`; const o = document.getElementById(`dn-${d.id}`); if (o) o.value = d.name; }
    }
    saveSoon();
  } }
  else if (kind === 'exg' && p) { const { ex } = findPlanEx(p.id, ds.day, ds.ex); if (ex) { setOwnGroup(ex.name, v); saveSoon(); } }
  else if (kind === 'ex' && p) {
    const { d, ex } = findPlanEx(p.id, ds.day, ds.ex); if (!ex) return;
    if (EX_LATE.includes(ds.f)) { if (ev.type !== 'change') return; exInput(p, ex, ds.f, el); }
    else if (ds.f === 'mode') { if (MODES.some((m) => m.id === v)) { ex.mode = v; fitReps(ex); if (ev.type === 'change') render(); } }
    else if (ds.f === 'name') {
      if (!S.ui.nameWas || S.ui.nameWas.id !== ex.id) S.ui.nameWas = { id: ex.id, name: ex.name };
      ex.name = v;
      if (ev.type === 'change') {
        const was = S.ui.nameWas.name, a = catEntry(was), b = catEntry(v), q = renameAsk(was, v), m = ex.mode, n0 = normEx({ name: NEW_NAME }), blank = was === NEW_NAME && ['mode', 'sets', 'reps', 'rpe', 'rest'].every((k) => ex[k] === n0[k]); S.ui.nameWas = null; S.ui.nameAsk = q ? Object.assign(q, { id: ex.id }) : null;
        if (a !== b) { ex.notes = swapNote(ex.notes, was, v); if (a && b) { delete ex.keep; delete ex.kg; } const o = document.getElementById(`eh-${ex.id}`); if (o) o.value = ex.notes; }
        refit(ex, was, p, blank);
        if (m !== ex.mode || !sportOf(was) !== !sportOf(v)) render(); else { exShow(p, ex); const o = document.getElementById(`exn-${ex.id}`); if (o) o.innerHTML = nameMore(d, ex); }
      }
    }
    else if (ds.f === 'keep') { if (v) ex.keep = true; else delete ex.keep; render(); }
    else if (ds.f === 'toDay') { // Übung in einen anderen Trainingstag legen, dort ans Ende
      const to = p.days.find((x) => x.id === v); if (ev.type !== 'change' || !to || to === d) return;
      const i = d.exercises.indexOf(ex); if (i > 0 && !ex.ss) d.exercises[i - 1].ss = false; d.exercises.splice(i, 1); ex.ss = false; to.exercises.push(ex);
      S.ui.editDay = to.id; S.ui.flash = `„${ex.name}“ steht jetzt in „${to.name}“.`; save(); render(); scrollToOpen('.ed-open'); return;
    }
    else ex[ds.f] = v;
    saveSoon();
  }
}
document.addEventListener('input', onBind);
/* Ein Zahlenfeld antippen markiert die alte Zahl: Wer tippt, ersetzt sie, statt die neue anzuhängen. Das iPhone setzt den Cursor erst kurz nach dem Tipp, deshalb zweimal */
document.addEventListener('focusin', (ev) => {
  const t = ev.target; if (t.tagName !== 'INPUT' || !/^(decimal|numeric)$/.test(t.inputMode) || t.id === 'ean-in' || !t.value) return;
  const v = t.value; let typed = false; t.addEventListener('input', () => { typed = true; }, { once: true }); // „600“ über einer alten „60“: Nach den ersten beiden Ziffern stünde sonst wieder der alte Wert da
  [0, 80].forEach((ms) => setTimeout(() => { if (!typed && document.activeElement === t && t.value === v) try { t.setSelectionRange(0, v.length); } catch (e) { /* Feld ohne Markierung */ } }, ms));
});
document.addEventListener('change', (ev) => { const t = ev.target; if (t.tagName === 'INPUT' && t.dataset.bind === 'set') recheckSet(t); else if (t.tagName === 'SELECT' || (t.dataset && (['rir', 'day', 'form', 'obf', 'trainp', 'est'].includes(t.dataset.bind) || (t.dataset.bind === 'ex' && ['name', ...EX_LATE].includes(t.dataset.f))))) onBind(ev); });
/* Nur das Konto benutzt ein echtes Formular, damit der Passwortspeicher des iPhones mitmacht */
document.addEventListener('submit', (ev) => {
  if (!ev.target.dataset.acc) return;
  ev.preventDefault();
  ev.target.querySelectorAll('[data-bind="acc"]').forEach((el) => { accForm().f[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; });
  accSubmit();
});
document.addEventListener('keydown', (ev) => {
  if (acEl && acInput === ev.target && !ev.isComposing) { // Vorschläge: Pfeiltasten wählen, Enter übernimmt, Escape schließt
    const d = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (d) { ev.preventDefault(); acMove(d); return; }
    if (ev.key === 'Enter' && acAt >= 0) { ev.preventDefault(); acEl.children[acAt].click(); return; }
    if (ev.key === 'Escape') { ev.preventDefault(); acClose(); return; }
  }
  if (ev.key === 'Escape' && winOpen()) { ev.preventDefault(); closeLayer(); return; }
  if (ev.key === 'Escape' && ev.target.tagName === 'INPUT' && ev.target.type !== 'date') { // Messung, Name und Körperwerte: wie „Abbrechen“
    const f = ev.target.closest('.panel'), x = f && f.querySelector('[data-act="body-cancel"],[data-act="me-cancel"],[data-act="bodyp-cancel"]'); if (x) { ev.preventDefault(); x.click(); return; }
  }
  if (ev.key !== 'Enter' || ev.isComposing) return;
  const id = ev.target.id, save = ev.target.tagName === 'INPUT' && !/^(checkbox|radio)$/.test(ev.target.type) && ENTER[ev.target.dataset.bind];
  const clickAct = (act) => { ev.preventDefault(); const b = document.querySelector(`[data-act="${act}"]`); if (b) b.click(); };
  if (acEl && acInput === ev.target) acClose();
  if (id === 'chat-in' && !ev.shiftKey && !ev.isComposing) clickAct('chat-send');
  else if (id === 'new-ex') clickAct('add-ex-session');
  else if (id === 'hed-new') clickAct('hed-add-ex');
  else if (id === 'swap-custom') clickAct('swap-custom');
  else if (id === 'ean-in') { ev.preventDefault(); handleEan(ev.target.value, true); }
  else if (id === 'food-q') { ev.preventDefault(); ev.target.blur(); offSearch(); }
  else if (id === 'nut-amount') clickAct('amount-add');
  else if (save) clickAct(save);
});
/* Enter in einem dieser Formulare speichert */
const ENTER = { me: 'me-save', body: 'body-save', bodyp: 'bodyp-save', goal: 'goal-save', entry: 'entry-save', manual: 'manual-add', dish: 'dish-save' };
/* ---------- Übungsvorschläge beim Tippen ---------- */
let acEl = null, acInput = null, acAt = -1; // Liste, ihr Eingabefeld, gewählter Vorschlag
/* Der Name ändert sich: Die Nachfrage galt dem alten */
function newGone() { if (!S.ui.newAsk) return; S.ui.newAsk = null; const o = document.querySelector('.new-ask'); if (o) o.remove(); }
function acClose() {
  if (acEl) acEl.remove(); if (acInput) { acInput.setAttribute('aria-expanded', 'false'); acInput.removeAttribute('aria-activedescendant'); }
  acEl = null; acInput = null; acAt = -1; document.body.classList.remove('ac-on');
}
function acMove(d) {
  const l = [...acEl.children]; acAt = acAt < 0 && d < 0 ? l.length - 1 : (acAt + d + l.length) % l.length;
  l.forEach((o, i) => o.setAttribute('aria-selected', String(i === acAt)));
  acInput.setAttribute('aria-activedescendant', l[acAt].id); l[acAt].scrollIntoView({ block: 'nearest' });
}
function acShow(inp) {
  const list = exSearch(inp.value, 8);
  if (!list.length || (list.length === 1 && sameKey(list[0].name) === sameKey(inp.value))) { acClose(); return; }
  if (acInput !== inp) {
    acClose();
    acEl = document.createElement('div'); acEl.className = 'ac-list'; acEl.id = 'ac-list'; acEl.setAttribute('role', 'listbox'); acEl.setAttribute('aria-label', 'Vorschläge');
    (inp.closest('.day-fields.wide > label') || inp.closest('.add-ex, .day-fields, .hed-top') || inp).insertAdjacentElement('afterend', acEl); acInput = inp; document.body.classList.add('ac-on');
    Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': 'ac-list', 'aria-expanded': 'true' }).forEach(([k, v]) => inp.setAttribute(k, v));
  }
  acAt = -1; inp.removeAttribute('aria-activedescendant');
  acEl.innerHTML = list.map((x, i) => `<button class="ac-opt" id="ac-${i}" type="button" role="option" tabindex="-1" aria-selected="false" data-name="${esc(x.name)}">${picThumb(x.name)}<span class="sw-main"><span>${esc(x.name)}</span><small>${esc(x.hint)}</small></span></button>`).join('');
}
document.addEventListener('input', (ev) => { const t = ev.target; if (t.dataset && t.dataset.ac === 'ex') acShow(t); });
document.addEventListener('focusout', (ev) => { if (ev.target === acInput) setTimeout(() => { if (acInput && document.activeElement !== acInput) acClose(); }, 150); });
// Tippen auf einen Vorschlag soll das Eingabefeld nicht schließen
document.addEventListener('pointerdown', (ev) => { if (ev.target.closest && ev.target.closest('.ac-opt')) ev.preventDefault(); });
document.addEventListener('click', (ev) => {
  const o = ev.target.closest && ev.target.closest('.ac-opt'); if (!o || !acInput) return;
  const inp = acInput; acClose();
  inp.value = o.dataset.name;
  inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
  acClose();
});

const pickFile = (id, fn) => $(id).addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f && S.ui.nutAdd) fn(f); });
pickFile('#file-barcode', onBarcodeFile);
pickFile('#file-label', readLabel);
pickFile('#file-meal', estimateMeal);
$('#file-backup').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0]; if (!f || !S.ui.data) return;
  const d = S.ui.data;
  f.text().then((t) => {
    const obj = parseLoose(t), x = obj && obj.app === 'satzbuch' ? cleanData(obj.data) : null; // cleanData: Eine Datei kann von irgendwem kommen
    const bad = !x ? 'Das ist keine Satzbuch-Backup-Datei.' : x.rev > DATA_REV ? 'Dieses Backup kommt aus einer neueren Fassung. Schließ die App ganz, öffne sie neu und versuch es noch einmal.' : dataBare(x) ? 'In diesem Backup ist nichts drin. Deine Daten bleiben, wie sie sind.' : '';
    if (bad) { d.msg = bad; d.err = true; d.pending = null; renderData(); return; }
    const plans = Array.isArray(x.plans) ? x.plans : x.plan ? [x.plan] : [];
    const foods = x.nut && x.nut.foods ? Object.keys(x.nut.foods).length : 0;
    const at = Date.parse(obj.exportedAt), who = str((x.me || {}).name), nDays = Object.values((x.nut || {}).days || {}).filter((k) => k && k.entries && k.entries.length).length;
    d.pending = { data: x, title: `Backup${isFinite(at) ? ` vom ${new Date(at).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}${who ? ` von ${who}` : ''}`,
      summary: [nOf((x.workouts || []).length, 'Training', 'Trainings'), plans.length === 1 ? 'Plan „' + (str(plans[0].name) || 'ohne Namen') + '“' : plans.length + ' Pläne', nOf(nDays, 'Ernährungstag', 'Ernährungstage'), nOf((x.body || []).length, 'Messung', 'Messungen'), nOf(foods, 'Produkt', 'Produkte')].join(', ') };
    d.msg = null; d.err = false; renderData();
  }, () => { d.msg = 'Die Datei ließ sich nicht lesen.'; d.err = true; renderData(); });
});

/* ---------- data & backup sheet ---------- */
/* Ein Stand ganz ohne Inhalt. Ihn zu laden hieße nur, alles zu löschen */
const dataBare = (x) => { const n = x.nut || {}; return !['plans', 'workouts', 'body'].some((k) => (x[k] || []).length) && !x.plan && !x.profile && !n.goals && ![x.me, x.exnotes, x.exset, n.days, n.foods].some((o) => o && Object.keys(o).length); };
function exportPayload() { return { app: 'satzbuch', version: 2, exportedAt: new Date().toISOString(), data: dataPayload() }; }
/* Datei über das Teilen-Menü weitergeben, sonst herunterladen */
async function giveFile(text, name, type, title) {
  const d = S.ui.data; if (!d) return;
  const done = (t) => { d.msg = t; d.err = false; renderData(); };
  try {
    const file = new File([text], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); done(`${title} weitergegeben. Speicher es am besten in iCloud Drive („In Dateien sichern“).`); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  done(`${title} gespeichert: ${name}`);
}
const fileWho = () => { const n = exSlug(S.me.name || ''); return S.me.name && n !== 'uebung' ? `-${n.slice(0, 20)}` : ''; };
const exportBackup = () => giveFile(JSON.stringify(exportPayload()), `satzbuch-backup${fileWho()}-${dayKey(Date.now())}.json`, 'application/json', 'Backup');
/* Alle Sätze als Tabelle für Excel und Numbers: Semikolon, Komma als Dezimalzeichen, BOM für die Umlaute */
function exportTable() {
  const cell = (v) => { const t = v == null ? '' : typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : String(v); return /[;"\n]/.test(t) || /^[=+@-]/.test(t) ? `"${(/^[=+@-]/.test(t) ? "'" : '') + t.replace(/"/g, '""')}"` : t; };
  const rows = [['Datum', 'Uhrzeit', 'Training', 'Übung', 'Satz', 'Gewicht (kg)', 'Wiederholungen', 'Zeit (Sekunden)', 'Strecke (Meter)', 'Im Tank', 'Art']];
  S.workouts.slice().reverse().forEach((w) => { const t = new Date(w.startedAt); w.exercises.forEach((e) => e.sets.forEach((s, i) => rows.push([t.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), w.dayName, e.name, i + 1, s.weight, s.reps, s.sec, s.dist, s.rpe == null ? '' : Math.max(0, 10 - s.rpe), s.drop ? 'Dropsatz' : w.deload ? 'Deload' : '']))); });
  giveFile('\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n'), `satzbuch-trainings${fileWho()}-${dayKey(Date.now())}.csv`, 'text/csv', 'Tabelle');
}
/* Darstellung: wird pro Gerät gespeichert, nicht im Backup */
const THEMES = [['dark', 'Dunkel'], ['light', 'Hell'], ['auto', 'Automatisch']];
const SIZES = [['', 'Normal'], ['gross', 'Groß'], ['riesig', 'Sehr groß']], sizeNow = () => document.documentElement.getAttribute('data-size') || '';
function setSize(v) {
  if (v) document.documentElement.setAttribute('data-size', v); else document.documentElement.removeAttribute('data-size');
  try { if (v) localStorage.setItem('satzbuch.schrift', v); else localStorage.removeItem('satzbuch.schrift'); } catch (e) { /* storage blocked */ }
}
/* „Automatisch“: Schaltet das Handy abends um, muss auch der Rand oben mit */
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (themeNow() === 'auto') setTheme('auto'); }); } catch (e) { /* alter Browser */ }
function themeNow() { const t = document.documentElement.getAttribute('data-theme'); return THEMES.some(([id]) => id === t) ? t : 'dark'; }
function setTheme(t) {
  if (!THEMES.some(([id]) => id === t)) t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('satzbuch.theme', t); } catch (e) { /* storage blocked */ }
  const m = document.getElementById('theme-color'); if (m) m.setAttribute('content', isDark() ? '#11141A' : '#F1F3F6');
  picSwap();
}
/* Ein Stand, den die App beim Start nicht lesen konnte und beiseitegelegt hat (core.js) */
function brokenBox(d) {
  const b = brokenRead(); if (!b) return '';
  return `<section class="stack"><h4>Unlesbare Daten vom ${dayMon(b.at)}</h4><p class="small muted">Diesen Stand konnte die App nicht mehr lesen. Brauchst du ihn nicht, lösch ihn, dann ist wieder mehr Platz.</p>
    ${d.drop ? '<div class="confirm"><strong>Unlesbare Daten löschen?</strong><p class="small">Danach lässt sich daraus nichts mehr retten.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="lost-drop">Löschen</button><button class="btn" type="button" data-act="lost-ask" data-val="0">Abbrechen</button></div></div>'
    : '<div class="btn-row"><button class="btn" type="button" data-act="lost-save">Als Datei speichern</button><button class="btn danger" type="button" data-act="lost-ask" data-val="1">Löschen</button></div>'}</section>`;
}
function renderData() {
  const el = $('#datasheet'), d = S.ui.data;
  if (!d) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); return; }
  const was = el.querySelector('.sheet-body'), top = was ? was.scrollTop : 0; // beim Umschalten nicht nach oben springen
  el.hidden = false; syncSheetLock();
  const nDays = Object.values(S.nut.days).filter((x) => x && x.entries && x.entries.length).length, pos = focusHold(el);
  el.innerHTML = `<div class="sheet-backdrop" data-act="data-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="data-title">
      ${sheetHead('Auf diesem Gerät', 'Einstellungen und Backup', 'data-close', 'data-title')}
      <div class="sheet-body">
        <section class="stack"><h4>Darstellung</h4>
          <div class="seg three" role="group" aria-label="Darstellung">${THEMES.map(([id, label]) => `<button type="button" aria-pressed="${themeNow() === id}" data-act="theme" data-val="${id}">${label}</button>`).join('')}</div>
          <p class="small muted">„Automatisch“ richtet sich nach deinem Handy. Im hellen Studio ist „Hell“ oft besser lesbar.</p>
        </section>
        <section class="stack"><h4>Schrift</h4>
          <div class="seg three" role="group" aria-label="Schrift">${SIZES.map(([id, label]) => `<button type="button" aria-pressed="${sizeNow() === id}" data-act="size-set" data-val="${id}">${label}</button>`).join('')}</div>
        </section>
        <section class="stack"><h4>Farbe der Muskeln</h4>
          <div class="mus-pick">${picThumb('Klimmzüge')}<div class="seg" role="group" aria-label="Farbe der Muskeln">${MUS_COLORS.map(([id, label]) => `<button type="button" aria-pressed="${musNow() === id}" data-act="mus-set" data-val="${id}">${label}</button>`).join('')}</div></div>
          <p class="small muted">So leuchten die trainierten Muskeln in den Übungsvideos und in der Figur beim Trainingstag.</p>
        </section>
        <section class="stack"><h4>Ton am Ende der Pause</h4>
          <div class="seg" role="group" aria-label="Ton am Ende der Pause"><button type="button" aria-pressed="${soundOn()}" data-act="sound-set" data-val="an">An</button><button type="button" aria-pressed="${!soundOn()}" data-act="sound-set" data-val="aus">Aus</button></div>
          <p class="small muted">Gilt auch für die Uhr beim Halten und Dehnen. Ohne Ton siehst du das Ende der Pause an der Farbe der Leiste.</p>
        </section>
        <section class="stack"><h4>Gewicht und Kalorien auf der Startseite</h4>
          <div class="seg" role="group" aria-label="Gewicht und Kalorien auf der Startseite"><button type="button" aria-pressed="${!S.me.hide}" data-act="hide-set" data-val="aus">Zeigen</button><button type="button" aria-pressed="${!!S.me.hide}" data-act="hide-set" data-val="an">Verbergen</button></div>
          <p class="small muted">Verbergen passt, wenn andere im Studio mit aufs Handy schauen.</p>
        </section>
        <section class="stack" id="data-backup"><h4>Backup</h4>
        <p class="small muted">${ACC ? 'Deine Daten werden in deinem Konto gesichert. Ein Backup brauchst du nur, wenn du sie als Datei haben willst.' : 'Alle Daten liegen nur auf diesem Gerät. Speicher ab und zu ein Backup, zum Beispiel in deiner Cloud, damit nichts verloren geht, falls du die App löschst.'}</p>
        <div class="tiles">
          <div class="tile"><b>${S.plans.length}</b><span>${S.plans.length === 1 ? 'Plan' : 'Pläne'}</span></div>
          <div class="tile"><b>${S.workouts.length}</b><span>${S.workouts.length === 1 ? 'Training' : 'Trainings'}</span></div>
          <div class="tile"><b>${nDays}</b><span>${nDays === 1 ? 'Tag' : 'Tage'} Essen</span></div>
        </div>
        ${d.msg ? `<p class="${d.err ? 'err' : 'copied'}" id="data-msg">${esc(d.msg)}</p>` : ''}
        <button class="btn primary" type="button" data-act="backup-export">Backup speichern</button>
        ${S.workouts.length ? '<button class="btn" type="button" data-act="table-export">Trainings als Tabelle speichern</button>' : ''}</section>
        <section class="stack"><h4>Aus Backup wiederherstellen</h4>
          <p class="small muted">Ersetzt die Daten auf diesem Gerät${ACC ? ' und in deinem Konto' : ''}.</p>
          ${d.pending ? `<div class="confirm"><strong>${esc(d.pending.title)}</strong><p class="small">Darin: ${esc(d.pending.summary)}. Was jetzt auf diesem Gerät${ACC ? ' und in deinem Konto' : ''} gespeichert ist, wird überschrieben.</p>${S.active ? '<p class="small"><strong>Dein laufendes Training geht dabei verloren.</strong></p>' : ''}
            <div class="btn-row"><button class="btn danger solid" type="button" data-act="backup-apply">Ersetzen</button><button class="btn" type="button" data-act="backup-discard">Abbrechen</button></div></div>`
          : '<button class="btn" type="button" data-act="backup-pick">Backup-Datei auswählen</button>'}
        </section>
        ${brokenBox(d)}
        <section class="stack"><h4>Hilfe von Claude</h4>
          <div class="seg" role="group" aria-label="Hilfe von Claude"><button type="button" aria-pressed="${claudeOn()}" data-act="claude-set" data-val="an">Anzeigen</button><button type="button" aria-pressed="${!claudeOn()}" data-act="claude-set" data-val="aus">Ausblenden</button></div>
          <p class="small muted">Zeigt Knöpfe, mit denen du deinen eigenen Claude-Chat fragst, zum Beispiel zu einem Training oder einem Etikett. Dafür brauchst du ein Konto bei claude.ai.</p>
        </section>
        <section class="stack"><h4>Einstieg für neue Nutzer</h4>
          <p class="small muted">So sieht die App beim ersten Öffnen aus. Nur zum Ansehen, deine Daten ändern sich nicht.</p>
          <button class="btn" type="button" data-act="ob-test">Einstieg ansehen</button>
        </section>
        ${ACC ? '' : `<section class="stack"><h4>Daten löschen</h4>${d.wipe ? '<div class="confirm"><strong>Alle Daten auf diesem Gerät löschen?</strong><p class="small">Pläne, Trainings, Ernährung und Körperwerte sind danach weg. Das lässt sich nicht rückgängig machen. Speicher vorher ein Backup, wenn du sie noch brauchst.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="wipe-all">Alles löschen</button><button class="btn" type="button" data-act="wipe-ask" data-val="0">Abbrechen</button></div></div>' : '<button class="btn danger" type="button" data-act="wipe-ask" data-val="1">Alle Daten auf diesem Gerät löschen</button>'}</section>`}
        <p class="small muted">Satzbuch ${APP_VERSION} · Produktdaten von Open Food Facts (ODbL)</p>
      </div>
    </div>`;
  const body = el.querySelector('.sheet-body'), at = d.at && $('#data-' + d.at), msg = $('#data-msg'); d.at = null;
  body.scrollTop = at ? at.offsetTop - body.offsetTop - 12 : top;
  if (msg && !at) msg.scrollIntoView({ block: 'nearest' });
  focusBack(pos);
}

/* ---------- boot ---------- */
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* not supported */ }
/* Neuer Tag, auch wenn die App über Mitternacht offen bleibt: Datum, Wochenleiste und Ernährung umstellen. Nicht, solange jemand tippt oder einen Eintrag offen hat. */
let shownDay = dayKey(Date.now());
function dayTurn() {
  if (nutIdle(S.ui.nutAdd) && Date.now() - S.ui.nutAdd.at > 600e3) { S.ui.nutAdd = null; if (S.view === 'ernaehrung') render(); } // längst fertig, nur nicht zugemacht
  const k = dayKey(Date.now()); if (k === shownDay || S.ui.entry || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) return;
  if (S.ui.nutDate === shownDay) S.ui.nutDate = k;
  shownDay = k; if (!S.ui.edit) pickPlan(); renderHead();
  if (S.view === 'start' || S.view === 'ernaehrung' || S.view === 'essensplan' || (S.view === 'training' && !S.active)) render();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { dayTurn(); if (themeNow() === 'auto') setTheme('auto'); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.active) requestWake(); });
/* Trainingsprofil als Vorgabe für neue Pläne */
/* Formular „Neuer Plan“ aus dem Profil vorbelegen. Angefangene Eingaben bleiben stehen */
function formFromProfile() {
  if (S.ui.formDirty) return;
  const f = S.form;
  if (S.profile) FORM_KEYS.forEach((k) => { if (S.profile[k] != null) f[k] = clone(S.profile[k]); });
  if (f.level === 'erfahren') f.level = 'fortgeschritten';
  ['focus', 'sports', 'gear', 'care'].forEach((k) => { if (!Array.isArray(f[k])) f[k] = []; });
  if (S.me.preg && !f.care.includes('schwanger')) f.care.push('schwanger'); // im Zielrechner angegeben, bevor es ein Trainingsprofil gab
  if (!TYPES.some((t) => t.id === f.type)) f.type = 'bodybuilding';
  if (!goalsOf(f).some((g) => g.id === f.goal)) f.goal = goalsOf(f)[0].id;
  Object.assign(f, grown(f));
}
(function boot() {
  applyData(lsRead()); pickPlan();
  if (S.active && S.active.rest) { // laufende Pause nach einem Neuladen wieder aufnehmen
    const r = S.active.rest, over = Date.now() >= r.end;
    if (!r.hold && !restGone(r, 'training')) setRest(Object.assign(r, { over })); else setRest(null);
  }
  if (S.active) requestWake();
  formFromProfile();
  const h0 = (location.hash || '').slice(1);
  S.view = VIEWS[h0] && h0 !== 'erstellen' && h0 !== 'auswertung' ? h0 : S.active ? 'training' : 'start'; // laufendes Training geht vor
  navBoot(S.view);
  obBoot();
  accBoot();
  lostWarn();
  if (!accGate() && !S.ui.ob) claudeBack();
  render();
  if (S.active && S.view === 'training') toCurrentEx();
  pushBoot();
  setInterval(tick, 500);
  booted = true;
})();
