/* Satzbuch main: rendering, navigation, rest timer, event handling, backup, boot. */
'use strict';

const APP_VERSION = '2.20.1';
const VIEWS = { start: viewStart, training: viewTraining, plan: viewPlan, ernaehrung: viewNutrition, verlauf: viewHistory, begriffe: viewTerms, fortschritt: viewProgress, erstellen: viewCreate, auswertung: viewFeedback, koerper: viewBody, uebung: viewExercise, muskeln: viewMuscles, erholung: viewRecovery, profil: viewProfile, chat: viewChat, konto: viewAccount, datenschutz: viewPrivacy };
function render() {
  // Ohne Konto und ohne Daten gibt es nur Begrüßung, Anmeldung und Datenschutz
  const gate = accGate() && !(S.ui.ob && S.ui.ob.test), form = gate && GATE_VIEWS.includes(S.view);
  const fn = gate && !form ? viewGate : S.ui.ob && !form ? viewOnboard : VIEWS[S.view] || viewStart;
  document.body.classList.toggle('ob-on', (gate || !!S.ui.ob) && !form);
  document.body.classList.toggle('gate-on', form);
  app.innerHTML = fn();
  const chip = app.querySelector('.day-chips [aria-pressed="true"]'); // gewählten Tag bei vielen Tagen ins Bild holen
  if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
  renderHead(); renderRest(); renderSheet(); renderEntry();
}
function go(view, isBack) {
  closeTerm();
  if (S.view !== view) {
    // merken, woher man auf eine Unterseite kam, damit „Zurück“ dorthin führt
    if (!isBack && PAGES[view] && PAGES[view].up) S.ui.back = Object.assign({}, S.ui.back, { [view]: S.view });
    stopLiveScan();
    if (S.ui.nutAdd && S.ui.nutAdd.ctl) S.ui.nutAdd.ctl.abort();
    S.view = view; S.ui.confirm = null; S.ui.nutAdd = null; S.ui.goalEdit = false; S.ui.exs = null; S.ui.skipped = null; S.ui.trainDay = null; S.ui.bodyEdit = null; S.ui.meEdit = null; S.ui.trainEdit = null; S.ui.bodyProf = null; window.scrollTo(0, 0);
  }
  try { if (location.hash !== '#' + view) location.hash = view; } catch (e) { /* hash not available */ }
  render();
}
const REST_SOON = 10, REST_SHOW_OVER = 8000;
function renderRest() {
  const bar = $('#restbar');
  if (!restT || !S.active) { bar.hidden = true; bar.className = 'restbar'; return; }
  const left = (restT.end - Date.now()) / 1000;
  bar.hidden = false;
  bar.className = 'restbar' + (restT.over ? ' over' : left <= REST_SOON ? ' soon' : '');
  $('#rest-time').textContent = restT.over ? 'Los' : fmtTime(Math.ceil(left));
  $('#rest-label').textContent = restT.over ? 'Pause vorbei · ' + restT.label : 'Pause · danach ' + restT.label;
  $('#rest-fill').style.transform = `scaleX(${restT.over ? 1 : Math.max(0, Math.min(1, left / restT.total))})`;
}
function tick() {
  if (S.active) { const el = document.getElementById('elapsed'); if (el) el.textContent = fmtTime((Date.now() - S.active.startedAt) / 1000); }
  if (restT) {
    const now = Date.now();
    if (!restT.over && now >= restT.end) { restT.over = true; beep(); }
    else if (restT.over && now >= restT.end + REST_SHOW_OVER) setRest(null);
    renderRest();
  }
}
function setRestAfter(e, idx) {
  const a = S.active, exIdx = a.exercises.indexOf(e), g = ssInfo(a.exercises)[exIdx];
  const open = (x) => x && x.sets.some((y) => !y.done);
  let nextEx, rest = true;
  if (g) {
    // Supersatz: ohne Pause zur nächsten Übung der Gruppe, nach der letzten Pause und wieder von vorn
    const grp = a.exercises.slice(g.start, g.end + 1), after = grp.slice(exIdx - g.start + 1).find(open);
    if (after) { rest = false; nextEx = after; } else nextEx = grp.find(open) || a.exercises.slice(g.end + 1).find(open);
  } else nextEx = open(e) ? e : a.exercises.slice(exIdx + 1).find(open);
  if (!rest) setRest(null);
  else if (nextEx && e.target.rest) setRest({ end: Date.now() + e.target.rest * 1000, total: e.target.rest, label: nextEx === e ? `${e.name}, Satz ${e.sets.findIndex((x) => !x.done) + 1}` : nextEx.name });
  else setRest(null);
  const nx = e.sets[idx + 1];
  if (nx && !nx.done) ['w', 'd'].forEach((f) => { if (nx[f] === '' && e.sets[idx][f] !== '') nx[f] = e.sets[idx][f]; });
}

/* aufgeklapptes Element in Sicht holen (unter der Kopfzeile) */
function scrollToOpen(sel) { requestAnimationFrame(() => { const el = document.querySelector(sel); if (!el) return; const top = el.getBoundingClientRect().top; if (top < 70 || top > window.innerHeight * 0.6) window.scrollBy({ top: top - 72, behavior: 'smooth' }); }); }
/* ---------- clicks ---------- */
document.addEventListener('click', (ev) => {
  const nav = ev.target.closest('[data-nav]');
  if (nav) { go(nav.dataset.nav); return; }
  const b = ev.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act, ds = b.dataset;
  const p = curPlan();
  switch (a) {
    case 'go': go(ds.to); break;
    case 'term': openTerm(ds.id, b); break;
    case 'term-close': closeTerm(); break;
    case 'intro-off': S.ui.introOff = true; render(); break;
    case 'back': go(backTarget(), true); break;
    case 'nut-open': S.ui.nutDate = dayKey(Date.now()); S.ui.nutView = 'tag'; go('ernaehrung'); break;
    case 'day-sel': S.ui.trainDay = ds.id; render(); { const c = document.querySelector('.day-chips [aria-pressed="true"]'); if (c) c.focus({ preventScroll: true }); } break;
    case 'quick-scan': stopLiveScan(); if (S.ui.nutAdd && S.ui.nutAdd.ctl) S.ui.nutAdd.ctl.abort(); S.ui.nutAdd = { meal: ds.meal, step: 'menu' }; render(); startLiveScan(); break;
    case 'go-create': S.ui.tab = ds.tab || 'new'; if (S.gen && S.gen.status !== 'running') S.gen = null; go('erstellen'); break;
    case 'gen-tab': S.ui.tab = ds.tab; if (S.gen && S.gen.status === 'error') S.gen = null; render(); break;
    case 'set-type': { const t = typeOf(ds.val); S.form.type = t.id; S.form.goal = t.goals[0].id; const eq = TYPE_EQUIP[t.id] || []; if (eq.length && !eq.includes(S.form.equipment)) S.form.equipment = eq[0]; if (S.gen && S.gen.status === 'error') S.gen = null; render(); break; }
    case 'chip': {
      const g = ds.group;
      if (ds.multi) { const arr = S.form[g]; const i = arr.indexOf(ds.val); if (i >= 0) arr.splice(i, 1); else arr.push(ds.val); } else S.form[g] = ds.val;
      if (g === 'did') didDefaults(S.form);
      render(); break;
    }
    case 'set-ab': S.form.ab = ds.val === '1'; render(); break;
    case 'gen-rules': runRules(); break;
    case 'gen-run': runGen('new'); break;
    case 'import-run': runGen('import'); break;
    case 'gen-stop': if (S.gen && S.gen.ctl) S.gen.ctl.abort(); S.gen = null; render(); break;
    case 'gen-discard': S.gen = null; render(); break;
    case 'gen-accept': {
      if (!S.gen || !S.gen.result) break;
      const np = S.gen.result; np.createdAt = Date.now();
      if (S.gen.kind !== 'import') S.profile = clone(Object.assign({}, S.form, { importText: undefined, updatedAt: Date.now() }));
      S.gen = null; S.ui.edit = false; addPlan(np); S.ui.flash = `„${np.name}“ ist jetzt dein aktiver Plan.`; go('training'); break;
    }
    case 'example-load': { const np = normalizePlan(clone(EXAMPLE_PLAN), 'example', 'bodybuilding'); addPlan(np); go('training'); break; }
    case 'manual-plan': {
      const np = { id: uid(), source: 'manual', type: S.form.type || 'bodybuilding', createdAt: Date.now(), name: 'Mein Trainingsplan', summary: '', progression: '', weeks: 6, days: [{ id: uid(), name: 'Tag A', week: '', focus: '', exercises: [normEx({ name: 'Übung 1' })] }] };
      addPlan(np); S.ui.edit = true; go('plan'); break;
    }
    case 'plan-sel': S.sel = ds.id; S.ui.edit = false; S.ui.confirm = null; save(); render(); break;
    case 'start-day': if (S.active) { S.ui.flash = 'Hier läuft noch ein Training. Schließ es zuerst ab oder verwirf es.'; go('training'); window.scrollTo(0, 0); break; } S.ui.skipped = null; S.ui.trainDay = null; startWorkout(ds.plan, ds.day); break;
    case 'week-open': S.ui.openHist = ds.id; S.ui.hed = null; go('verlauf'); scrollToOpen('.hist-head[aria-expanded="true"]'); break;
    case 'skip-day': { const p = planById(ds.plan); if (!p) break; skipDay(p, ds.day); S.ui.trainDay = null; save(); render(); window.scrollTo(0, 0); break; }
    case 'skip-undo': undoSkip(); S.ui.trainDay = null; save(); render(); break;
    case 'body-new': bodyOpen(null); render(); scrollToOpen('.body-form'); break;
    case 'body-edit': bodyOpen(ds.id); render(); scrollToOpen('.body-form'); break;
    case 'body-cancel': S.ui.bodyEdit = null; S.ui.confirm = null; render(); break;
    case 'body-save': if (bodySave()) { S.ui.flash = 'Messung gespeichert.'; save(); } render(); break;
    case 'body-del-ask': S.ui.confirm = { kind: 'body-del' }; render(); break;
    case 'body-del': S.ui.confirm = null; bodyDelete(ds.id); save(); render(); break;
    case 'gap-week': {
      const p = planById(ds.plan); if (!p) break;
      const last = S.workouts.find((w) => w.planId === p.id);
      setPlanWeek(p, +ds.cycle || 1, +ds.week || 1); p.gapAck = last ? last.id : null;
      S.ui.flash = `Alles klar: Diese Woche ist jetzt Woche ${planWeek(p)}.`; save(); render(); window.scrollTo(0, 0); break;
    }
    case 'cyc-sel': S.ui.cycSel = ds.val; render(); break;
    case 'cyc-len': { const p = curPlan(); if (!p) break; cycleLen(p, +ds.c || 1, +ds.val); save(); render(); break; }
    case 'cyc-preset': { const p = curPlan(), x = p && (CYCLE_PRESETS[p.type] || [])[+ds.val]; if (!x) break; setCycle(p, +ds.c || 1, x.rir.slice()); p.scale = 'rir'; save(); render(); break; }
    case 'cyc-take': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!o) break; setCycle(p, o.c, o.rir.slice()); S.ui.flash = `Zyklus ${o.c} ist angepasst. Ändern kannst du ihn unter Pläne, „Bearbeiten“.`; save(); render(); window.scrollTo(0, 0); break; }
    case 'cyc-keep': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!o) break; p.cycAck = o.c; save(); render(); break; }
    case 'cyc-edit': { const p = planById(ds.plan), o = p && cycleOffer(p); if (!p) break; S.sel = p.id; S.ui.cycSel = o && o.c > cyclePos(p).cycle ? 'next' : 'now'; S.ui.edit = true; S.ui.editMeta = true; go('plan'); const el = document.querySelector('.cyc-edit'); if (el) el.scrollIntoView({ block: 'center' }); break; }
    case 'gap-ok': { const p = planById(ds.plan); if (!p) break; const last = S.workouts.find((w) => w.planId === p.id); p.gapAck = last ? last.id : null; save(); render(); break; }
    case 'mus-week': S.ui.musWeek = ds.val === '1'; render(); break;
    case 'day-toggle': S.ui.openDays[ds.day] = !S.ui.openDays[ds.day]; render(); break;
    case 'set-done': {
      ensureAudio(); requestWake();
      const e = findEx(ds.ex); if (!e) break;
      const i = +ds.i, s = e.sets[i];
      if (!s.done) {
        if (weightMissing(e, i)) { // einmal nachfragen, beim zweiten Tippen geht es auch ohne Gewicht
          S.ui.noW = Object.assign({}, S.ui.noW, { [e.id]: true }); render();
          const inp = document.getElementById(`w-${e.id}-${i}`); if (inp) inp.focus(); break;
        }
        const missing = completeSet(e, i);
        if (missing) { render(); const inp = document.getElementById(missing); if (inp) inp.focus(); break; }
        const bad = setProblem(s, e), ask = S.ui.setAsk;
        if (bad && !(bad.soft && ask && ask.ex === e.id && ask.text === bad.text)) {
          S.ui.setAsk = { ex: e.id, text: bad.text }; render();
          const inp = document.getElementById(`${bad.f}-${e.id}-${i}`); if (inp) inp.focus(); break;
        }
        S.ui.setAsk = null;
        markSetAt(); s.done = true; setRestAfter(e, i);
        // Übung fertig: zur nächsten scrollen
        if (e.sets.every((x) => x.done)) { save(); render(); requestAnimationFrame(() => { const el = document.querySelector('.ex-card.current'); if (el) window.scrollBy({ top: el.getBoundingClientRect().top - 72, behavior: 'smooth' }); }); break; }
      } else { s.done = false; if (S.ui.openDone) delete S.ui.openDone[e.id]; }
      save(); render(); break;
    }
    case 'theme': setTheme(ds.val); renderData(); break;
    case 'ex-unfold': S.ui.openDone = Object.assign({}, S.ui.openDone, { [ds.ex]: true }); render(); break;
    case 'ex-fold': if (S.ui.openDone) delete S.ui.openDone[ds.ex]; render(); break;
    case 'add-set': { const e = findEx(ds.ex); if (!e) break; const last = e.sets[e.sets.length - 1]; e.sets.push({ w: last ? last.w : '', r: '', t: '', d: last ? last.d : '', rpe: '', done: false }); save(); render(); break; }
    case 'remove-set': { const e = findEx(ds.ex); if (!e || e.sets.length < 2) break; let i = e.sets.length - 1; for (let j = e.sets.length - 1; j >= 0; j--) if (!e.sets[j].done) { i = j; break; } const c = S.ui.confirm; if (e.sets[i].done && !(c && c.kind === 'set-del' && c.id === e.id)) { S.ui.confirm = { kind: 'set-del', id: e.id }; render(); break; } S.ui.confirm = null; e.sets.splice(i, 1); save(); render(); break; }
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
      setWeights(ds.name, JSON.stringify(ownWeights(ds.name)) === JSON.stringify(own) ? null : own); save(); render(); break;
    }
    case 'ss-toggle': {
      const e = findEx(ds.ex); if (!e) break;
      const ac = S.active, nx = ac.exercises[ac.exercises.indexOf(e) + 1];
      e.ss = !e.ss;
      // auch im Plan merken, wenn beide Übungen dort direkt hintereinander stehen
      const pl = planById(ac.planId), d = pl && pl.days.find((x) => x.id === ac.dayId);
      const pi = d && e.planExId ? d.exercises.findIndex((x) => x.id === e.planExId) : -1;
      if (pi >= 0 && nx && d.exercises[pi + 1] && d.exercises[pi + 1].id === nx.planExId) d.exercises[pi].ss = e.ss;
      save(); render(); break;
    }
    case 'add-ex-session': {
      const name = str(S.ui.newEx); if (!name) { const inp = document.getElementById('new-ex'); if (inp) inp.focus(); break; }
      const mode = detectMode(name, ''), reps = mode === 'zeit' ? '45 s' : mode === 'strecke' ? '1000 m' : '8-12';
      S.active.exercises.push(Object.assign(buildActiveEx({ name, mode, sets: mode === 'strecke' ? 1 : 3, reps, rpe: 8, rest: 90, notes: '' }, planById(S.active.planId)), { added: true }));
      S.ui.newEx = ''; save(); render(); break;
    }
    case 'finish-ask': S.ui.confirm = { kind: openSets(S.active).length ? 'finish-open' : 'finish' }; render(); scrollToOpen('.confirm:not(.pop)'); break;
    case 'finish-open': { // Sätze mit Werten, aber ohne Haken: mitnehmen oder weglassen
      const a = S.active; if (!a) break;
      if (ds.take === '1') { openSets(a).forEach(({ e, s, i }) => { completeSet(e, i); s.done = true; }); save(); }
      if (a.exercises.some((e) => e.sets.some((s) => s.done)) && !(planById(a.planId) && addedExercises(a).length)) { finishWorkout(false); break; }
      S.ui.confirm = { kind: 'finish' }; render(); scrollToOpen('.confirm:not(.pop)'); break;
    }
    case 'discard-ask': S.ui.confirm = { kind: 'discard' }; render(); scrollToOpen('.confirm'); break;
    case 'finish-confirm': finishWorkout(ds.plan === '1'); break;
    case 'discard-confirm': S.active = null; restT = null; S.ui.confirm = null; save(); releaseWake(); window.scrollTo(0, 0); render(); break;
    case 'confirm-cancel': S.ui.confirm = null; render(); break;
    case 'rest-plus': if (restT) { if (restT.over) { restT.over = false; restT.end = Date.now() + 15000; restT.total = 15; } else { restT.end += 15000; restT.total += 15; } save(); renderRest(); } break;
    case 'rest-skip': setRest(null); save(); renderRest(); break;
    /* plan editing (selected plan) */
    case 'ed-day': S.ui.confirm = null; S.ui.editDay = S.ui.editDay === ds.day ? null : ds.day; S.ui.editEx = null; render(); scrollToOpen('.ed-day.open'); break;
    case 'ed-ex': S.ui.confirm = null; S.ui.editEx = S.ui.editEx === ds.ex ? null : ds.ex; render(); scrollToOpen(S.ui.editEx ? '.ed-open' : '.ed-day.open'); break;
    case 'ed-meta': S.ui.editMeta = !S.ui.editMeta; render(); break;
    case 'edit-toggle': S.ui.edit = !S.ui.edit; S.ui.confirm = null; S.ui.editDay = null; S.ui.editEx = null; S.ui.editMeta = false; if (!S.ui.edit && p) { sortDays(p); save(); } render(); break;
    case 'ex-add': { const d = p && p.days.find((x) => x.id === ds.day); if (!d) break; d.exercises.push(normEx({ name: 'Neue Übung' })); S.ui.editDay = d.id; S.ui.editEx = d.exercises[d.exercises.length - 1].id; save(); render(); const inp = document.getElementById('en-' + d.exercises[d.exercises.length - 1].id); if (inp) { inp.focus(); inp.select(); } break; }
    case 'ex-del-ask': S.ui.confirm = { kind: 'ex-del', id: ds.ex }; render(); break;
    case 'ex-del': { S.ui.confirm = null; const { d } = findPlanEx(p && p.id, ds.day, ds.ex); if (!d) break; d.exercises = d.exercises.filter((e) => e.id !== ds.ex); save(); render(); break; }
    case 'ex-move': { const { d } = findPlanEx(p && p.id, ds.day, ds.ex); if (!d) break; const i = d.exercises.findIndex((e) => e.id === ds.ex), j = i + Number(ds.dir); if (j < 0 || j >= d.exercises.length) break; const [m] = d.exercises.splice(i, 1); d.exercises.splice(j, 0, m); save(); render(); scrollToOpen('.ed-open'); break; }
    case 'day-add': { if (!p) break; const lastDay = p.days[p.days.length - 1]; const nd = { id: uid(), name: 'Neuer Tag', week: lastDay ? lastDay.week || '' : '', focus: '', exercises: [normEx({ name: 'Neue Übung' })] }; p.days.push(nd); S.ui.editDay = nd.id; S.ui.editEx = null; save(); render(); scrollToOpen('.ed-day.open'); break; }
    case 'day-del-ask': S.ui.confirm = { kind: 'day-del', id: ds.day }; render(); break;
    case 'day-del': S.ui.confirm = null; if (p) { p.days = p.days.filter((d) => d.id !== ds.day); save(); render(); } break;
    case 'plan-del-ask': S.ui.confirm = { kind: 'plan-del' }; render(); break;
    case 'plan-del-confirm': if (p) { S.plans = S.plans.filter((x) => x.id !== p.id); S.sel = S.plans[0] ? S.plans[0].id : null; } S.ui.edit = false; S.ui.confirm = null; save(); render(); break;
    /* exercise sheet */
    case 'ex-open': { let ctx = { kind: 'view' }; try { ctx = JSON.parse(ds.ctx || '{}'); } catch (e) { /* keep view */ } openEx(ds.name, ds.hint, ctx, ds.tab); break; }
    case 'ex-tab': if (S.ui.exs) { S.ui.exs.tab = ds.tab; render(); } break;
    case 'ex-close': { const nm = S.ui.exs && S.ui.exs.name; S.ui.exs = null; render(); const back = nm && [...document.querySelectorAll('[data-act="ex-open"]')].find((x) => x.dataset.name === nm); if (back) back.focus(); break; }
    case 'ex-explain': explainAI(); break;
    case 'swap-ai': swapAI(); break;
    case 'swap-scope': if (S.ui.exs) { S.ui.exs.scope = ds.val; render(); } break;
    case 'swap-pick': applySwap(ds.name); break;
    case 'swap-custom': applySwap(S.ui.exs && S.ui.exs.custom); break;
    /* nutrition */
    case 'nut-view': S.ui.nutView = ds.v; S.ui.nutAdd = null; S.ui.goalEdit = false; if (ds.v === 'woche') S.ui.nutWeek = weekStart(keyToDate(S.ui.nutDate).getTime()); if (ds.v === 'monat') S.ui.nutMonth = S.ui.nutDate.slice(0, 7); render(); break;
    case 'nut-day': { const nk = shiftKey(S.ui.nutDate, Number(ds.dir)); if (nk <= dayKey(Date.now())) { S.ui.nutDate = nk; S.ui.nutAdd = null; render(); } break; }
    case 'nut-today': S.ui.nutDate = dayKey(Date.now()); S.ui.nutAdd = null; render(); break;
    case 'nut-week': { const nw = weekStart(S.ui.nutWeek + Number(ds.dir) * 7 * DAY + 12 * 3600e3); if (nw <= weekStart(Date.now())) { S.ui.nutWeek = nw; render(); } break; }
    case 'nut-month': { const [y, m] = (S.ui.nutMonth || dayKey(Date.now()).slice(0, 7)).split('-').map(Number); const d = new Date(y, m - 1 + Number(ds.dir), 1); if (d.getTime() <= Date.now()) { S.ui.nutMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); } break; }
    case 'nut-goto': S.ui.nutDate = ds.k; S.ui.nutView = 'tag'; S.ui.nutAdd = null; window.scrollTo(0, 0); render(); break;
    case 'nut-add': if (S.ui.nutAdd && S.ui.nutAdd.ctl) S.ui.nutAdd.ctl.abort(); S.ui.nutAdd = { meal: ds.meal, step: 'menu' }; render(); break;
    case 'nut-close': stopLiveScan(); if (S.ui.nutAdd && S.ui.nutAdd.ctl) S.ui.nutAdd.ctl.abort(); S.ui.nutAdd = null; render(); break;
    case 'nut-step': {
      const na = S.ui.nutAdd; if (!na) break;
      na.step = ds.step; na.error = null;
      if (ds.step === 'manual') na.manual = na.manual || { name: '', amount: '100', kcal: '', protein: '', carbs: '', fat: '' };
      render();
      const focusId = { describe: 'nut-text', foods: 'food-q', manual: 'mn-name' }[ds.step];
      if (focusId) { const el = document.getElementById(focusId); if (el) el.focus(); }
      break;
    }
    case 'busy-cancel': { const na = S.ui.nutAdd; if (!na) break; if (na.ctl) na.ctl.abort(); backFromBusy(na, null); break; }
    case 'scan': startLiveScan(); break;
    case 'scan-cancel': stopLiveScan(); if (S.ui.nutAdd) { S.ui.nutAdd.step = 'menu'; render(); } break;
    case 'scan-manual': { stopLiveScan(); const na = S.ui.nutAdd; if (!na) break; na.step = 'scan-fail'; na.error = null; render(); const el = document.getElementById('ean-in'); if (el) el.focus(); break; }
    case 'scan-photo': { stopLiveScan(); const inp = $('#file-barcode'); inp.value = ''; inp.click(); break; }
    case 'label-photo': readLabel(true); break;
    case 'meal-photo': estimateMeal(true); break;
    case 'ean-lookup': handleEan(S.ui.nutAdd && S.ui.nutAdd.eanInput); break;
    case 'barcode-ai': readBarcodeAI(); break;
    case 'product-new': { const na = S.ui.nutAdd; if (!na) break; na.draft = emptyDraft(''); na.draft.id = 'f' + uid(); na.labelRead = false; na.step = 'new-product'; render(); break; }
    case 'food-edit': { const na = S.ui.nutAdd; if (!na || !na.food) break; na.draft = draftFrom(na.food); na.labelRead = false; na.step = 'new-product'; render(); break; }
    case 'food-pick': { const f = S.nut.foods[ds.id]; if (f) openAmount(f); break; }
    case 'product-save': {
      const na = S.ui.nutAdd; if (!na || !na.draft) break;
      const d = na.draft, kcal = num(d.per100.kcal) ?? macroKcal(d.per100);
      if (kcal == null) { na.error = 'Trag die Nährwerte oder die Kalorien pro 100 ' + d.unit + ' ein.'; render(); break; }
      const bad = nutProblem(d.per100, 100, kcal); if (bad) { na.error = bad; render(); break; }
      const id = d.id || d.ean || 'f' + uid(), old = S.nut.foods[id] || {};
      const per100 = {}; NUTRIENTS.forEach(([nk]) => { per100[nk] = num(d.per100[nk]); }); per100.kcal = kcal;
      ['protein', 'carbs', 'fat'].forEach((nk) => { if (per100[nk] == null) per100[nk] = 0; });
      const food = { id, ean: d.ean || '', name: str(d.name) || (d.ean ? 'Produkt ' + d.ean : 'Lebensmittel'), brand: str(d.brand), unit: d.unit === 'ml' ? 'ml' : 'g', portion: num(d.portion), per100, lastAmount: old.lastAmount || null, usedAt: Date.now(), uses: old.uses || 0 };
      if (old.shared) food.shared = true;
      S.nut.foods[id] = food; save(); na.labelRead = false;
      if (food.ean && na.share !== false && old.source !== 'shared' && old.source !== 'off') shareFood(food); // fremde Einträge bleiben, wie sie sind
      openAmount(food); break;
    }
    case 'amount-quick': { const na = S.ui.nutAdd; if (!na) break; na.amount = fmt(Number(ds.val)); render(); break; }
    case 'amount-add': {
      const na = S.ui.nutAdd; if (!na || !na.food) break;
      const amt = num(na.amount); if (!amt || amt <= 0 || amt > AMOUNT_MAX) { na.error = amt > AMOUNT_MAX ? 'So viel auf einmal? Prüf bitte die Menge.' : 'Gib eine Menge größer als 0 ein.'; render(); break; }
      const f = na.food, v = scaleFood(f, amt), day = ensureDay(S.ui.nutDate);
      day.entries.push(Object.assign({ id: uid(), meal: na.meal, name: f.name, amount: amt, unit: f.unit || 'g', foodId: f.id, ts: Date.now() }, v));
      f.lastAmount = amt; f.usedAt = Date.now(); f.uses = (f.uses || 0) + 1;
      save(); S.ui.nutAdd = null; render(); break;
    }
    case 'estimate-run': estimateMeal(null); break;
    case 'est-del': { const na = S.ui.nutAdd; if (!na || !na.items) break; na.items.splice(Number(ds.i), 1); render(); break; }
    case 'est-add': {
      const na = S.ui.nutAdd; if (!na || !na.items || !na.items.length) break;
      const day = ensureDay(S.ui.nutDate);
      na.items.forEach((it) => day.entries.push({ id: uid(), meal: na.meal, name: it.name, amount: it.grams || null, unit: 'g', kcal: it.kcal, protein: it.protein, carbs: it.carbs, fat: it.fat, estimated: true, ts: Date.now() }));
      save(); S.ui.nutAdd = null; render(); break;
    }
    case 'manual-add': {
      const na = S.ui.nutAdd; if (!na || !na.manual) break;
      const m = na.manual, kcal = num(m.kcal) ?? macroKcal(m);
      if (!str(m.name) || kcal == null) { na.error = 'Trag einen Namen und die Nährwerte oder Kalorien ein.'; render(); break; }
      const bad = nutProblem(m, num(m.amount), kcal); if (bad) { na.error = bad; render(); break; }
      ensureDay(S.ui.nutDate).entries.push({ id: uid(), meal: na.meal, name: str(m.name), amount: num(m.amount), unit: 'g', kcal: Math.round(kcal), protein: r1(num(m.protein) || 0), carbs: r1(num(m.carbs) || 0), fat: r1(num(m.fat) || 0), ts: Date.now() });
      save(); S.ui.nutAdd = null; render(); break;
    }
    case 'entry-del': { const day = S.nut.days[S.ui.nutDate]; if (!day) break; day.entries = day.entries.filter((e) => e.id !== ds.id); if (S.ui.entry && S.ui.entry.id === ds.id) S.ui.entry = null; save(); render(); break; }
    case 'entry-open': { const e = findEntry(ds.id); if (!e) break; S.ui.entry = { id: e.id, amount: e.amount ? fmt(e.amount) : '', meal: e.meal }; render(); break; }
    case 'entry-close': S.ui.entry = null; render(); break;
    case 'entry-save': {
      const u = S.ui.entry, e = u && findEntry(u.id); if (!e) break;
      const food = e.foodId ? S.nut.foods[e.foodId] : null, amt = num(u.amount);
      if ((food || e.amount) && (!amt || amt <= 0 || amt > AMOUNT_MAX)) { const inp = document.querySelector('#entrysheet [data-f="amount"]'); if (inp) { inp.focus(); inp.select(); } break; }
      if (amt && amt !== e.amount) {
        if (food) Object.assign(e, scaleFood(food, amt)); else if (e.amount) Object.assign(e, scaleEntry(e, amt));
        e.amount = amt; if (food) food.lastAmount = amt;
      }
      e.meal = u.meal || e.meal;
      save(); S.ui.entry = null; render(); break;
    }
    case 'off-search': offSearch(); break;
    case 'bls-pick': { const f = blsByCode(ds.id); if (!f) break; const food = S.nut.foods['bls-' + f[0]] || blsFood(f); food.usedAt = Date.now(); S.nut.foods[food.id] = food; save(); openAmount(food); break; }
    case 'shared-pick': { const st = S.ui.offRes, f = st && st.shared && st.shared[Number(ds.i)]; if (!f) break; const food = S.nut.foods[f.id] || f; food.usedAt = Date.now(); S.nut.foods[food.id] = food; save(); openAmount(food); break; }
    case 'food-report': { const na = S.ui.nutAdd; if (na && na.food) reportFood(na.food); break; }
    case 'off-pick': { const st = S.ui.offRes, f = st && st.items[Number(ds.i)]; if (!f) break; const food = S.nut.foods[f.id] || f; food.usedAt = Date.now(); S.nut.foods[food.id] = food; save(); openAmount(food); break; }
    case 'water': { const day = ensureDay(S.ui.nutDate); day.water = Math.max(0, (day.water || 0) + Number(ds.ml)); saveSoon(); render(); break; }
    case 'kcal-auto': {
      const na = S.ui.nutAdd, o = ds.pre === 'gd' ? S.ui.goalDraft : ds.pre === 'mn' ? na && na.manual : na && na.draft && na.draft.per100;
      if (!o) break;
      o.own = false; o.kcal = String(macroKcal(o)); render(); break;
    }
    case 'me-edit': meOpen(); render(); window.scrollTo(0, 0); break;
    case 'me-cancel': S.ui.meEdit = null; render(); break;
    case 'me-save': meSave(); save(); render(); break;
    case 'bodyp-edit': bodyProfOpen(); render(); scrollToOpen('.body-prof'); break;
    case 'bodyp-cancel': S.ui.bodyProf = null; render(); break;
    case 'bodyp-save': if (bodyProfSave()) save(); render(); if (S.ui.bodyProf) scrollToOpen('.body-prof'); break;
    case 'train-edit': trainOpen(); render(); break;
    case 'train-cancel': S.ui.trainEdit = null; render(); break;
    case 'train-save': trainSave(); save(); render(); break;
    case 'goal-edit': closeForms(); S.ui.goalDraft = initGoalDraft(); S.ui.goalEdit = true; render(); break;
    case 'goal-cancel': S.ui.goalEdit = false; render(); break;
    case 'goal-calc': {
      const d = S.ui.goalDraft; if (!d) break;
      const w = num(d.weight), h = num(d.height), age = num(d.age);
      d.open = true;
      d.note = '';
      if (!w || !h || !age || !d.sex) { d.error = 'Für die Berechnung brauche ich Gewicht, Größe, Alter und Geschlecht.'; render(); break; }
      d.error = bodyProblem(w, h, age) || null; if (d.error) { render(); break; }
      const c = calcGoals(w, h, age, d.sex, d.activity, d.target);
      d.note = goalNote(w, h, age, d.sex, d.activity, d.target);
      if (!c) { render(); break; }
      d.target = safeTarget(w, h, d.target);
      Object.keys(c).forEach((k) => { d[k] = String(c[k]); });
      d.own = false; render(); break;
    }
    case 'goal-save': {
      const d = S.ui.goalDraft; if (!d) break;
      const vals = { kcal: num(d.kcal) ?? macroKcal(d), protein: num(d.protein), carbs: num(d.carbs), fat: num(d.fat), water: num(d.water) };
      if (!vals.kcal || vals.kcal < KCAL_MIN.w) { d.error = `Trag ein Kalorienziel von mindestens ${fmt(KCAL_MIN.w, 0)} kcal ein. Weniger nur mit ärztlicher Begleitung.`; render(); break; }
      if (vals.kcal > 10000 || ['protein', 'carbs', 'fat'].some((nk) => vals[nk] > 1500) || vals.water > 15000) { d.error = 'Prüf bitte deine Ziele, ein Wert ist zu hoch.'; render(); break; }
      d.error = bodyProblem(num(d.weight), num(d.height), num(d.age)) || null; if (d.error) { render(); break; }
      ['protein', 'carbs', 'fat'].forEach((nk) => { vals[nk] = Math.max(0, Math.round(vals[nk] || 0)); });
      vals.water = Math.max(500, Math.round(vals.water || 3000)); vals.kcal = Math.round(vals.kcal);
      vals.body = { weight: num(d.weight), height: num(d.height), age: num(d.age), sex: d.sex, activity: d.activity, target: d.target };
      S.nut.goals = vals; setMe({ sex: num(d.weight) && num(d.height) && num(d.age) ? d.sex : S.me.sex || '', age: vals.body.age, height: vals.body.height }); save(); S.ui.goalEdit = false; render(); break;
    }
    /* history & feedback */
    case 'feedback-open': S.ui.feedbackId = ds.id; go('auswertung'); break;
    case 'coach-run': runCoach(ds.id); break;
    case 'hist-toggle': S.ui.openHist = S.ui.openHist === ds.id ? null : ds.id; S.ui.confirm = null; S.ui.hed = null; render(); break;
    case 'hed-open': { const w = S.workouts.find((x) => x.id === ds.id); if (!w) break; S.ui.hed = histDraft(w); S.ui.confirm = null; render(); break; }
    case 'hed-cancel': S.ui.hed = null; render(); break;
    case 'hed-save': if (!histSave()) { render(); scrollToOpen('.hed .err'); break; } S.ui.hed = null; S.ui.flash = 'Training gespeichert.'; save(); render(); window.scrollTo(0, 0); break;
    case 'hed-add-set': { const e = S.ui.hed && S.ui.hed.exercises.find((x) => x.id === ds.ex); if (!e) break; e.sets.push(blankSet(e.sets[e.sets.length - 1])); render(); break; }
    case 'hed-del-set': { const e = S.ui.hed && S.ui.hed.exercises.find((x) => x.id === ds.ex); if (!e || e.sets.length < 2) break; e.sets.pop(); render(); break; }
    case 'hed-del-ex': { const h = S.ui.hed; if (!h) break; h.exercises = h.exercises.filter((x) => x.id !== ds.ex); render(); break; }
    case 'hed-add-ex': {
      const h = S.ui.hed; if (!h) break;
      const name = str(h.newEx); if (!name) { const inp = document.getElementById('hed-new'); if (inp) inp.focus(); break; }
      const mode = detectMode(name, ''), n = mode === 'strecke' ? 1 : 3;
      h.exercises.push({ id: uid(), name, mode, target: { sets: n, reps: DEFAULT_TARGET[mode], rpe: null }, sets: Array.from({ length: n }, () => blankSet()) });
      h.newEx = ''; render(); break;
    }
    case 'hist-del-ask': S.ui.confirm = { kind: 'hist-del', id: ds.id }; render(); break;
    case 'hist-del-confirm': S.workouts = S.workouts.filter((w) => w.id !== ds.id); S.ui.confirm = null; save(); render(); break;
    /* Claude chat bridge */
    case 'bridge-copy': {
      const j = bridgeJob; if (!j) break;
      const done = () => { if (bridgeJob === j) { j.copied = true; renderBridge(); } };
      const fallback = () => { const det = document.querySelector('#bridge details'); if (det) det.open = true; const ta = document.getElementById('bridge-prompt'); if (ta) { ta.focus(); ta.select(); } };
      try { navigator.clipboard.writeText(j.prompt).then(done, fallback); } catch (e) { fallback(); }
      break;
    }
    case 'bridge-paste': {
      const j = bridgeJob; if (!j) break;
      const fail = () => { if (bridgeJob === j) { j.error = 'Einfügen ging nicht automatisch. Tipp lange ins Feld und wähle „Einfügen“.'; renderBridge(); } };
      try { navigator.clipboard.readText().then((t) => { if (bridgeJob === j) { j.answer = t; j.error = null; renderBridge(); } }, fail); } catch (e) { fail(); }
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
    case 'data-open': S.ui.data = { msg: null, err: false, pending: null }; renderData(); break;
    case 'data-close': S.ui.data = null; renderData(); break;
    case 'backup-export': exportBackup(); break;
    case 'backup-pick': { const inp = $('#file-backup'); inp.value = ''; inp.click(); break; }
    case 'backup-discard': if (S.ui.data) { S.ui.data.pending = null; renderData(); } break;
    case 'backup-apply': {
      const d = S.ui.data; if (!d || !d.pending) break;
      applyData(d.pending.data); lsWrite();
      if (S.ui.ob) { obEnd('start'); }
      d.pending = null; d.msg = 'Backup geladen.'; d.err = false;
      render(); renderData(); break;
    }
    default: if (a.startsWith('ob-')) obAct(a, ds); else if (a.startsWith('acc-')) accAct(a, ds); else if (a.startsWith('chat-')) chatAct(a, ds);
  }
});

/* ---------- inputs ---------- */
function onBind(ev) {
  const el = ev.target; const kind = el.dataset && el.dataset.bind; if (!kind) return;
  const ds = el.dataset, v = el.type === 'checkbox' ? el.checked : el.value;
  const p = curPlan();
  if (kind === 'set') { const e = findEx(ds.ex); if (!e) return; e.sets[+ds.i][ds.f] = v; saveSoon(); }
  else if (kind === 'hed') {
    const h = S.ui.hed; if (!h) return;
    if (!ds.ex) h[ds.f] = v;
    else { const e = h.exercises.find((x) => x.id === ds.ex); if (!e) return; if (ds.i != null) e.sets[+ds.i][ds.f] = v; else e[ds.f] = v; }
  }
  else if (kind === 'form') S.form[ds.f] = v;
  else if (kind === 'nutf') { if (S.ui.nutAdd) S.ui.nutAdd[ds.f] = v; }
  else if (kind === 'bridge') { if (bridgeJob) bridgeJob.answer = v; }
  else if (kind === 'draft') { const na = S.ui.nutAdd; if (na && na.draft) { na.draft[ds.f] = v; if (ds.f === 'unit' && ev.type === 'change') render(); } }
  else if (kind === 'draft100') { const na = S.ui.nutAdd; if (na && na.draft) setMacro(na.draft.per100, ds.f, v, 'pd'); }
  else if (kind === 'manual') { const na = S.ui.nutAdd; if (na && na.manual) setMacro(na.manual, ds.f, v, 'mn'); }
  else if (kind === 'goal') { if (S.ui.goalDraft) setMacro(S.ui.goalDraft, ds.f, v, 'gd'); }
  else if (kind === 'foodq') { S.ui.foodQuery = v; refreshFoodResults(); }
  else if (kind === 'exs') { if (S.ui.exs) S.ui.exs[ds.f] = v; }
  else if (kind === 'body') { if (S.ui.bodyEdit) S.ui.bodyEdit[ds.f] = v; }
  else if (kind === 'ob') obBind(ds.f, v);
  else if (kind === 'acc') accForm().f[ds.f] = v;
  else if (kind === 'me') { if (S.ui.meEdit) S.ui.meEdit[ds.f] = v; }
  else if (kind === 'bodyp') { if (S.ui.bodyProf) S.ui.bodyProf.v[ds.f] = v; }
  else if (kind === 'trainp') { trainSet(ds.f, v); if ((ds.f === 'type' || ds.f === 'did') && ev.type === 'change') render(); }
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
    S.ui.entry[ds.f] = v;
    if (ds.f === 'amount') { const e = findEntry(S.ui.entry.id), box = document.getElementById('entry-rows'); if (e && box) box.innerHTML = entryRows(e, e.foodId ? S.nut.foods[e.foodId] : null, v); }
  }
  else if (kind === 'nutAmount') {
    const na = S.ui.nutAdd; if (!na || !na.food) return;
    na.amount = v;
    const pv = document.getElementById('amount-preview'), sv = scaleFood(na.food, num(v) || 0);
    if (pv) pv.textContent = `= ${fmt(sv.kcal, 0)} kcal · ${macroText(sv)}`;
  }
  else if (kind === 'ui') S.ui[ds.f] = v;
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
    const i = Number(ds.i), s = String(v).trim().replace(',', '.'), c = Number(ds.c) || 1, vals = cycleVals(p, c);
    vals[i] = !parseRir(s) ? null : /^\d+(\.\d+)?$/.test(s) ? Number(s) : /^d/i.test(s) ? 'D' : s.replace('–', '-');
    setCycle(p, c, vals); saveSoon();
    if (ev.type === 'change') { const m = document.getElementById('rir-msg'), wrong = String(v).trim() && !parseRir(s); m.hidden = !wrong; m.textContent = wrong ? `W${i + 1}: „${String(v).trim().slice(0, 12)}“ geht nicht. Nimm eine Zahl, einen Bereich wie 0-1 oder D.` : ''; }
  } else if (kind === 'day' && p) { const d = p.days.find((x) => x.id === ds.day); if (d) { d[ds.f] = ds.f === 'week' ? String(v).trim().toUpperCase().slice(0, 3) : v; saveSoon(); } }
  else if (kind === 'ex' && p) {
    const { ex } = findPlanEx(p.id, ds.day, ds.ex); if (!ex) return;
    if (ds.f === 'sets') { const n = parseInt(v, 10); if (n >= 1 && n <= 20) ex.sets = n; }
    else if (ds.f === 'rest') { const n = parseInt(v, 10); if (n >= 0 && n <= 900) ex.rest = n; }
    else if (ds.f === 'rpe') { const n = num(v); const r = n == null ? null : isRir(p) && modeOf(ex) === 'kraft' ? 10 - n : n; if (r != null && r >= 1 && r <= 10) ex.rpe = r; }
    else if (ds.f === 'mode') { if (MODES.some((m) => m.id === v)) { ex.mode = v; if (ev.type === 'change') render(); } }
    else if (ds.f === 'name') { ex.name = v; if (ev.type === 'change') { const m = detectMode(v, ex.reps); if (m !== ex.mode) { ex.mode = m; render(); } } }
    else ex[ds.f] = v;
    saveSoon();
  }
}
document.addEventListener('input', onBind);
document.addEventListener('change', (ev) => { const t = ev.target; if (t.tagName === 'SELECT' || (t.dataset && (t.dataset.bind === 'rir' || (t.dataset.bind === 'ex' && t.dataset.f === 'name')))) onBind(ev); });
/* Nur das Konto benutzt ein echtes Formular, damit der Passwortspeicher des iPhones mitmacht */
document.addEventListener('submit', (ev) => {
  if (!ev.target.dataset.acc) return;
  ev.preventDefault();
  ev.target.querySelectorAll('[data-bind="acc"]').forEach((el) => { accForm().f[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; });
  accSubmit();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (bridgeJob) { ev.preventDefault(); closeBridge(); return; }
    if (S.ui.data) { ev.preventDefault(); S.ui.data = null; renderData(); return; }
    if (scanReader) { ev.preventDefault(); stopLiveScan(); return; }
    if (S.ui.term) { ev.preventDefault(); closeTerm(); return; }
    if (S.ui.exs) { ev.preventDefault(); const b = document.getElementById('ex-title-close'); if (b) b.click(); return; }
    if (S.ui.entry) { ev.preventDefault(); S.ui.entry = null; render(); return; }
  }
  if (ev.key !== 'Enter') return;
  const id = ev.target.id;
  const clickAct = (act) => { ev.preventDefault(); const b = document.querySelector(`[data-act="${act}"]`); if (b) b.click(); };
  if (acEl && acInput === ev.target) acClose();
  if (id === 'chat-in' && !ev.shiftKey && !ev.isComposing) clickAct('chat-send');
  else if (id === 'new-ex') clickAct('add-ex-session');
  else if (id === 'hed-new') clickAct('hed-add-ex');
  else if (id === 'swap-custom') clickAct('swap-custom');
  else if (id === 'ean-in') { ev.preventDefault(); handleEan(ev.target.value); }
  else if (id === 'food-q') { ev.preventDefault(); ev.target.blur(); offSearch(); }
  else if (id === 'nut-amount') clickAct('amount-add');
});
/* ---------- Übungsvorschläge beim Tippen ---------- */
let acEl = null, acInput = null;
function acClose() { if (acEl) acEl.remove(); acEl = null; acInput = null; }
function acShow(inp) {
  const list = exSearch(inp.value, 8);
  if (!list.length || (list.length === 1 && sameKey(list[0].name) === sameKey(inp.value))) { acClose(); return; }
  if (acInput !== inp) {
    acClose();
    acEl = document.createElement('div'); acEl.className = 'ac-list'; acEl.setAttribute('role', 'listbox');
    (inp.closest('.add-ex') || inp).insertAdjacentElement('afterend', acEl); acInput = inp;
  }
  acEl.innerHTML = list.map((x) => `<button class="ac-opt" type="button" role="option" data-name="${esc(x.name)}"><span>${esc(x.name)}</span><small>${esc(x.hint)}</small></button>`).join('');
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
    const obj = parseLoose(t);
    if (!obj || obj.app !== 'satzbuch' || !obj.data) { d.msg = 'Das ist keine Satzbuch-Backup-Datei.'; d.err = true; d.pending = null; renderData(); return; }
    const x = obj.data, plans = Array.isArray(x.plans) ? x.plans : x.plan ? [x.plan] : [];
    const foods = x.nut && x.nut.foods ? Object.keys(x.nut.foods).length : 0;
    d.pending = { data: x, summary: `${(x.workouts || []).length} Einheiten, ${plans.length === 1 ? 'Plan „' + plans[0].name + '“' : plans.length + ' Pläne'}, ${foods} Produkte` };
    d.msg = null; d.err = false; renderData();
  }, () => { d.msg = 'Die Datei ließ sich nicht lesen.'; d.err = true; renderData(); });
});

/* ---------- data & backup sheet ---------- */
function exportPayload() { return { app: 'satzbuch', version: 2, exportedAt: new Date().toISOString(), data: dataPayload() }; }
async function exportBackup() {
  const d = S.ui.data; if (!d) return;
  const name = `satzbuch-backup-${dayKey(Date.now())}.json`, text = JSON.stringify(exportPayload());
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Satzbuch-Backup' });
      d.msg = 'Backup weitergegeben. Speicher es am besten in iCloud Drive („In Dateien sichern“).'; d.err = false; renderData(); return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  d.msg = 'Backup gespeichert: ' + name; d.err = false; renderData();
}
/* Darstellung: wird pro Gerät gespeichert, nicht im Backup */
const THEMES = [['dark', 'Dunkel'], ['light', 'Hell'], ['auto', 'Wie iPhone']];
function themeNow() { const t = document.documentElement.getAttribute('data-theme'); return THEMES.some(([id]) => id === t) ? t : 'dark'; }
function setTheme(t) {
  if (!THEMES.some(([id]) => id === t)) t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('satzbuch.theme', t); } catch (e) { /* storage blocked */ }
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.getElementById('theme-color'); if (m) m.setAttribute('content', dark ? '#11141A' : '#F1F3F6');
}
function renderData() {
  const el = $('#datasheet'), d = S.ui.data;
  if (!d) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); return; }
  el.hidden = false; syncSheetLock();
  const nDays = Object.values(S.nut.days).filter((x) => x && x.entries && x.entries.length).length;
  el.innerHTML = `<div class="sheet-backdrop" data-act="data-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="data-title">
      ${sheetHead('Auf diesem Gerät', 'Einstellungen und Backup', 'data-close', 'data-title')}
      <div class="sheet-body">
        <p class="small muted">${ACC ? 'Deine Daten werden in deinem Konto gesichert. Ein Backup brauchst du nur, wenn du sie als Datei haben willst.' : 'Alle Daten liegen nur auf diesem iPhone. Speicher ab und zu ein Backup in iCloud Drive, damit nichts verloren geht, falls du die App löschst.'}</p>
        <div class="tiles">
          <div class="tile"><b>${S.plans.length}</b><span>${S.plans.length === 1 ? 'Plan' : 'Pläne'}</span></div>
          <div class="tile"><b>${S.workouts.length}</b><span>Einheiten</span></div>
          <div class="tile"><b>${nDays}</b><span>Ernährungstage</span></div>
        </div>
        ${d.msg ? `<p class="${d.err ? 'err' : 'copied'}">${esc(d.msg)}</p>` : ''}
        <button class="btn primary" type="button" data-act="backup-export">Backup speichern</button>
        <section class="stack"><h4>Backup laden</h4>
          <p class="small muted">Ersetzt die Daten auf diesem Gerät${ACC ? ' und in deinem Konto' : ''}.</p>
          ${d.pending ? `<div class="confirm"><strong>Daten ersetzen?</strong><p class="small">${esc(d.pending.summary)}. Was jetzt auf diesem Gerät${ACC ? ' und in deinem Konto' : ''} gespeichert ist, wird überschrieben.</p>
            <div class="btn-row"><button class="btn danger solid" type="button" data-act="backup-apply">Ersetzen</button><button class="btn" type="button" data-act="backup-discard">Abbrechen</button></div></div>`
          : '<button class="btn" type="button" data-act="backup-pick">Backup-Datei auswählen</button>'}
        </section>
        <section class="stack"><h4>Darstellung</h4>
          <div class="seg three" role="group" aria-label="Darstellung">${THEMES.map(([id, label]) => `<button type="button" aria-pressed="${themeNow() === id}" data-act="theme" data-val="${id}">${label}</button>`).join('')}</div>
          <p class="small muted">Im hellen Studio ist „Hell“ oft besser lesbar.</p>
        </section>
        <section class="stack"><h4>Einstieg für neue Nutzer</h4>
          <p class="small muted">So sieht die App beim ersten Öffnen aus. Nur zum Ansehen, deine Daten ändern sich nicht.</p>
          <button class="btn" type="button" data-act="ob-test">Einstieg ansehen</button>
        </section>
        <p class="small muted">Satzbuch ${APP_VERSION} · Produktdaten von Open Food Facts (ODbL)</p>
      </div>
    </div>`;
}

/* ---------- boot ---------- */
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* not supported */ }
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS[h] && h !== S.view) { closeTerm(); S.view = h; S.ui.confirm = null; S.ui.exs = null; render(); } });
// Über Nacht offen gelassen: Wochenleiste und Datum auf den neuen Tag bringen
let shownDay = dayKey(Date.now());
document.addEventListener('visibilitychange', () => { const k = dayKey(Date.now()); if (document.visibilityState === 'visible' && k !== shownDay) { if (S.ui.nutDate === shownDay) S.ui.nutDate = k; shownDay = k; if (S.view === 'start' || (S.view === 'training' && !S.active)) render(); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.active) requestWake(); });
/* Trainingsprofil als Vorgabe für neue Pläne */
function formFromProfile() {
  if (S.profile) ['type', 'goal', 'level', 'did', 'pause', 'tech', 'days', 'minutes', 'equipment', 'focus', 'ab', 'limits', 'notes'].forEach((k) => { if (S.profile[k] != null) S.form[k] = clone(S.profile[k]); });
  if (S.form.level === 'erfahren') S.form.level = 'fortgeschritten';
  // Wer inzwischen regelmäßig trainiert, ist kein Neuling und hat auch keine Pause mehr
  const lately = S.workouts.filter((w) => Date.now() - w.startedAt < 42 * DAY).length;
  if (lately >= 8 && S.form.did) { if (S.form.did !== 'regel') S.form.level = 'anfaenger'; S.form.did = 'regel'; S.form.pause = 'keine'; S.form.tech = S.form.tech || 'geht'; }
  if (!TYPES.some((t) => t.id === S.form.type)) S.form.type = 'bodybuilding';
  if (!typeOf(S.form.type).goals.some((g) => g.id === S.form.goal)) S.form.goal = typeOf(S.form.type).goals[0].id;
  if (!Array.isArray(S.form.focus)) S.form.focus = [];
}
(function boot() {
  applyData(lsRead());
  if (S.active) S.active.exercises.forEach((e) => { e.mode = e.mode || 'kraft'; e.sets.forEach((s) => { ['w', 'r', 't', 'd', 'rpe'].forEach((f) => { if (s[f] == null) s[f] = ''; }); }); });
  if (S.active && S.active.rest) { // laufende Pause nach einem Neuladen wieder aufnehmen
    const r = S.active.rest, over = Date.now() >= r.end;
    if (Date.now() < r.end + REST_SHOW_OVER) setRest(Object.assign(r, { over })); else setRest(null);
  }
  if (S.active) requestWake();
  formFromProfile();
  const h0 = (location.hash || '').slice(1);
  S.view = VIEWS[h0] && h0 !== 'erstellen' && h0 !== 'auswertung' ? h0 : S.active ? 'training' : 'start'; // laufendes Training geht vor
  obBoot();
  accBoot();
  render();
  setInterval(tick, 500);
})();
