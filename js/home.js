/* Satzbuch home: Startseite „Heute“, gemeinsame Bausteine (Ring, Kacheln, Karte „Als Nächstes“) und Titelzeile. */
'use strict';

/* Titel je Ansicht. Ansichten mit `up` sind Unterseiten: Sie haben einen Zurück-Knopf und gehören zu einem der vier Bereiche (`nav`). */
const PAGES = {
  start: { title: 'Heute', nav: 'start' },
  training: { title: 'Training', nav: 'training' },
  ernaehrung: { title: 'Ernährung', nav: 'ernaehrung' },
  essensplan: { title: 'Essensplan', nav: 'ernaehrung', up: 'ernaehrung' },
  fortschritt: { title: 'Fortschritt', nav: 'fortschritt' },
  plan: { title: 'Pläne', nav: 'training', up: 'training' },
  erstellen: { title: 'Neuer Plan', nav: 'training', up: 'plan' },
  verlauf: { title: 'Verlauf', nav: 'fortschritt', up: 'fortschritt' },
  auswertung: { title: 'Auswertung', nav: 'fortschritt', up: 'verlauf' },
  koerper: { title: 'Körper', nav: 'fortschritt', up: 'fortschritt' },
  uebung: { title: 'Entwicklung', nav: 'fortschritt', up: 'fortschritt' },
  muskeln: { title: 'Sätze pro Muskel', nav: 'fortschritt', up: 'fortschritt' },
  erholung: { title: 'Erholung', nav: 'fortschritt', up: 'fortschritt' },
  profil: { title: 'Profil', nav: '', up: 'start' },
  begriffe: { title: 'Begriffe', nav: '', up: 'profil' },
  chat: { title: 'Coach', nav: '', up: 'start' },
  konto: { title: 'Konto', nav: '', up: 'profil' },
  mitteilungen: { title: 'Mitteilungen', nav: '', up: 'profil' },
  datenschutz: { title: 'Datenschutz', nav: '', up: 'profil' },
  quellen: { title: 'Quellen', nav: '', up: 'profil' },
  installieren: { title: 'Als App', nav: '', up: 'profil' }
};
function backTarget() {
  const pg = PAGES[S.view], from = (S.ui.back || {})[S.view];
  if (from && from !== S.view && !(from === 'plan' && !S.plans.length)) return from;
  return pg.up === 'plan' && !S.plans.length ? 'start' : pg.up;
}
function renderHead() {
  const pg = PAGES[S.view] || PAGES.start, now = new Date();
  $('#page-title').textContent = pg.title;
  $('#page-sub').textContent = pg.up ? (S.view === 'verlauf' && S.workouts.length ? `${S.workouts.length} ${S.workouts.length === 1 ? 'Training' : 'Trainings'}` : '')
    : dayFull(now.getTime());
  $('#nav-back').hidden = !pg.up;
  // Oben rechts: überall das Profil, auf der Profilseite die Einstellungen
  const me = $('#head-me'), onProfile = S.view === 'profil';
  me.dataset.act = onProfile ? 'data-open' : 'go';
  me.setAttribute('aria-label', onProfile ? 'Einstellungen und Backup' : 'Profil');
  me.innerHTML = onProfile ? svgI('set', 22) : avatar();
  document.querySelectorAll('[data-nav]').forEach((b) => { if (b.dataset.nav === pg.nav) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}

/* ---------- Bausteine ---------- */
function ring(size, pct, width, cls, inner) {
  const r = (size - width) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
  const circle = (k, extra) => `<circle class="${k}" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${width}"${extra || ''}/>`;
  return `<span class="ring ${cls || ''}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true">${circle('ring-bg')}${p > 0 ? circle('ring-fg', ` stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"`) : ''}</svg>${inner ? `<span class="ring-in">${inner}</span>` : ''}</span>`;
}
function tileBtn(icon, label, sub, attrs) {
  return `<button class="tile-btn" type="button" ${attrs}>${svgI(icon, 27)}<span><strong>${esc(label)}</strong>${sub ? `<small class="num">${esc(sub)}</small>` : ''}</span></button>`;
}
function rowLink(icon, label, sub, to) {
  return `<button class="row-link" type="button" data-act="go" data-to="${to}">${svgI(icon, 24)}<strong>${brk(label)}</strong><small class="num">${esc(sub || '')}</small>${svgI('chev', 16)}</button>`;
}
/* Einheiten des Plans in dieser Kalenderwoche und wie viele Tage er pro Woche hat */
function weekCount(p) {
  const nd = nextDay(p), monday = weekStart(Date.now()), labels = weekLabels(p), cur = labels.length ? (nd && nd.week) || labels[0] : '';
  return { n: S.workouts.filter((w) => w.planId === p.id && !w.again && weekStart(w.startedAt) === monday).length, of: p.days.filter((d) => (!cur || !d.week || d.week === cur) && d.exercises.length).length };
}
/* Pläne, die gerade wirklich laufen: der gewählte und jeder, der in letzter Zeit dran war. Nach acht Tagen ohne Training zählt einer nur noch mit, wenn er sich vorher mit einem anderen abgewechselt hat */
function usedPlans() {
  const cur = curPlan(), l = activePlans(); if (l.length < 2) return cur ? [cur] : [];
  return l.filter((p) => {
    if (p === cur) return true;
    const i = S.workouts.findIndex((w) => w.planId === p.id); if (i < 0 || planOver(p)) return false;
    const days = (Date.now() - S.workouts[i].startedAt) / DAY, newer = S.workouts.slice(0, i).map((w) => w.planId);
    return days < 8 || (days < 14 && S.workouts.slice(i + 1).some((w) => newer.includes(w.planId)));
  });
}
/* Diese Woche über alle laufenden Pläne. Ein Training zu viel im einen gleicht den anderen nicht aus */
function weekAll() {
  const l = usedPlans().map(weekCount);
  return l.length < 2 ? l[0] || null : { n: l.reduce((a, x) => a + Math.min(x.n, x.of), 0), of: l.reduce((a, x) => a + x.of, 0) };
}
/* Welcher Plan ist dran? Der diese Woche am weitesten zurückliegt, bei Gleichstand der, der sonst an diesem Wochentag dran war, dann der länger nicht benutzte. Dehnen drängelt sich nicht vor. Wer heute selbst umgeschaltet hat, bleibt dabei */
function duePlan() {
  const l = usedPlans(), pick = S.ui.planPick; if (l.length < 2) return curPlan();
  const own = pick && pick.day === dayKey(Date.now()) && activePlans().find((p) => p.id === pick.id); if (own) return own;
  const rate = (p) => { const x = weekCount(p), r = Math.min(1, x.n / Math.max(1, x.of)); return p.type === 'mobility' ? Math.max(0.99, r) : r; }, last = (p) => (S.workouts.find((w) => w.planId === p.id) || { startedAt: 0 }).startedAt;
  const wd = new Date().getDay(), usual = (p) => S.workouts.filter((w) => w.planId === p.id && Date.now() - w.startedAt < 29 * DAY && new Date(w.startedAt).getDay() === wd).length;
  return l.map((p) => ({ p, r: rate(p), d: usual(p), t: last(p) })).sort((a, b) => a.r - b.r || b.d - a.d || a.t - b.t)[0].p;
}
/* Beim Öffnen, an einem neuen Tag und nach dem Training: den Plan zeigen, der als Nächstes dran ist */
function pickPlan() { if (S.active) return; const p = duePlan(); if (p) S.sel = p.id; }
/* Gibt es vor dem Start etwas zu entscheiden (Pause, müde Muskeln, Zyklus zu Ende)? Dann führt die Startseite erst ins Training. */
function startHint(p, nd) {
  const g = gapInfo(p); if (!g && planOver(p)) return overTitle(p);
  if (g) return g.busy ? `${g.days} Tage nicht mit diesem Plan trainiert` : `${g.idle} Tage Pause, willkommen zurück`;
  if (tooMany(p)) return 'Heute ist frei das Beste';
  const r = recoveryCheck(p, nd); if (r) return `${r.tired.map(muscleLabel).join(', ')} noch müde`;
  return '';
}

/* ---------- Startseite ---------- */
function homeNext(p) {
  const a = S.active;
  if (a) {
    const sets = a.exercises.flatMap((e) => e.sets);
    return `<section class="panel home-next"><div><p class="next-tag">${isStale(a) ? `Noch offen vom ${dateShort(a.startedAt)}` : 'Training läuft'}</p><h2>${brk(a.dayName)}</h2><p class="small muted num">${sets.filter((s) => s.done).length} von ${sets.length} Sätzen</p></div>
      <button class="play-btn" type="button" data-act="go" data-to="training" aria-label="Training ${esc(a.dayName)} fortsetzen">${svgI('play', 26)}</button></section>`;
  }
  if (!p) return `<section class="panel home-next"><div><p class="next-tag">Training</p><h2>${S.plans.length ? 'Gerade kein Plan aktiv' : 'Noch kein Plan'}</h2><p class="small muted">${S.plans.length ? 'Neuen erstellen oder einen alten zurückholen' : 'In einer Minute erstellt'}</p></div>
      <button class="play-btn" type="button" data-act="go-create" data-tab="new" aria-label="Plan erstellen">${svgI('plus', 26)}</button></section>`;
  const nd = nextDay(p); if (!nd) return '';
  const hint = startHint(p, nd);
  return `<section class="panel home-next"><div><p class="next-tag">Als Nächstes${usedPlans().length > 1 ? ` · ${esc(p.name)}` : ''}</p><h2>${brk(nd.name)}</h2>
      ${hint ? `<p class="small home-hint">${esc(hint)}</p>` : `<p class="small muted num">${nOf(nd.exercises.length, 'Übung', 'Übungen')}${nd.focus ? ' · ' + esc(nd.focus) : ''}</p>`}</div>
      ${hint ? `<button class="play-btn soft" type="button" data-act="go" data-to="training" aria-label="${esc(nd.name)} ansehen">${svgI('chev', 24)}</button>`
        : `<button class="play-btn" type="button" data-act="start-day" data-plan="${esc(p.id)}" data-day="${esc(nd.id)}" aria-label="Training ${esc(nd.name)} starten">${svgI('play', 26)}</button>`}</section>`;
}
function viewStart() {
  const p = curPlan();
  // Ohne Plan erst die Begrüßung. Wer schon Essen oder Gewicht einträgt, bekommt die normale Startseite
  if (!p && !S.workouts.length && !S.active && !S.body.length && !S.nut.goals && !Object.keys(S.nut.days).length) return viewWelcome();
  const wc = p ? weekAll() : null, g = goals(), tot = daySum(dayKey(Date.now())), left = g.kcal - tot.kcal;
  const body = bodyLatest('weight'), n = S.workouts.length, last = S.workouts[0];
  return `${flash()}${accNotice()}${homeHint()}${pushHint()}${weekStrip()}
  <div class="duo">
    <button class="sq" type="button" data-act="go" data-to="training"><span><strong>Training</strong><small class="num">${wc ? (wc.n > wc.of ? `${nOf(wc.n, 'Training', 'Trainings')} diese Woche` : `${wc.n} von ${wc.of} diese Woche`) : S.plans.length ? 'Plan auswählen' : 'Plan erstellen'}</small></span>
      <span class="sq-foot">${ring(96, wc ? wc.n / wc.of : 0, 9, '', svgI('dumb', 38))}${svgI('chev', 18)}</span></button>
    <button class="sq" type="button" data-act="nut-open"><span><strong>Ernährung</strong><small class="num">${S.me.hide ? 'Heute ansehen' : g.kcal ? `${fmt(Math.abs(left), 0)} kcal ${left >= 0 ? 'übrig' : 'drüber'}` : `${fmt(tot.kcal, 0)} kcal heute`}</small></span>
      <span class="sq-foot">${ring(96, g.kcal ? tot.kcal / g.kcal : 0, 9, kcalMark(tot, g).cls, svgI('apple', 38))}${svgI('chev', 18)}</span></button>
  </div>
  ${S.active ? '' : deloadNote(p)}${homeNext(p)}${chatRow()}
  <div class="duo links4">
    ${tileBtn('plan', 'Pläne', S.plans.length && !p ? 'Keiner aktiv' : nOf(activePlans().length, 'Plan', 'Pläne'), 'data-act="go" data-to="plan"')}
    ${tileBtn('cal', 'Verlauf', n === 1 ? '1 Training' : `${n} Trainings`, 'data-act="go" data-to="verlauf"')}
    ${tileBtn('body', 'Körper', body ? (S.me.hide ? 'Ansehen' : `${fmt(body.weight, 1)} kg`) : 'Messen', 'data-act="go" data-to="koerper"')}
    ${tileBtn('bars', 'Auswertung', last ? `${last.dayName}, ${Date.now() - last.startedAt > 6 * DAY ? dateShort(last.startedAt) : weekday(last.startedAt)}` : 'Nach dem Training', last ? `data-act="feedback-open" data-id="${esc(last.id)}"` : 'disabled')}
  </div>`;
}

/* ---------- Unterseiten des Fortschritts ---------- */
const viewBody = () => `${flash()}${S.ui.bodyEdit ? '' : goalHint('koerper')}${bodyPanel()}`;
const viewMuscles = () => musclePanel();
const viewRecovery = () => recoveryPanel();
function bodyCard() {
  const e = bodyLatest('weight');
  if (!e) return '';
  const pts = S.body.filter((x) => x.weight != null).map((x) => ({ x: x.at, y: x.weight })).reverse(), first = pts[0], lastP = pts[pts.length - 1];
  const diff = Math.round((lastP.y - first.y) * 10) / 10, days = Math.floor((Date.now() - S.body[0].at) / DAY);
  let spark = '';
  if (pts.length >= 2 && lastP.x > first.x) {
    const ys = pts.map((p) => p.y), lo = Math.min(...ys), span = Math.max(Math.max(...ys) - lo, 1);
    const at = (p) => [6 + ((p.x - first.x) / (lastP.x - first.x)) * 108, 50 - ((p.y - lo) / span) * 40].map((v) => v.toFixed(1));
    spark = `<svg class="spark" viewBox="0 0 120 60" aria-hidden="true"><path d="M${pts.map((p) => at(p).join(' ')).join('L')}"/><circle cx="${at(lastP)[0]}" cy="${at(lastP)[1]}" r="4.5"/></svg>`;
  }
  return `<button class="panel body-card" type="button" data-act="go" data-to="koerper"><span><strong>Körper</strong><b class="num">${esc(fmt(e.weight, 1))} kg</b>
    ${days >= BODY_REMIND_DAYS ? `<small class="body-remind">Letzte Messung vor ${days} Tagen</small>` : `<small class="num">${pts.length >= 2 ? `${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${esc(fmt(Math.abs(diff), 1))} kg seit ${dateShort(first.x)}` : `gemessen am ${dateShort(e.at)}`}</small>`}</span>${spark}${svgI('chev', 18)}</button>`;
}
