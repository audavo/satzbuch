/* Satzbuch home: Startseite „Heute“, gemeinsame Bausteine (Ring, Kacheln, Karte „Als Nächstes“) und Titelzeile. */
'use strict';

/* Titel je Ansicht. Ansichten mit `up` sind Unterseiten: Sie haben einen Zurück-Knopf und gehören zu einem der vier Bereiche (`nav`). */
const PAGES = {
  start: { title: 'Heute', nav: 'start' },
  training: { title: 'Training', nav: 'training' },
  ernaehrung: { title: 'Ernährung', nav: 'ernaehrung' },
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
  datenschutz: { title: 'Datenschutz', nav: '', up: 'profil' }
};
function backTarget() {
  const pg = PAGES[S.view], from = (S.ui.back || {})[S.view];
  if (from && from !== S.view && !(from === 'plan' && !S.plans.length)) return from;
  return pg.up === 'plan' && !S.plans.length ? 'start' : pg.up;
}
function renderHead() {
  const pg = PAGES[S.view] || PAGES.start, now = new Date();
  $('#page-title').textContent = pg.title;
  $('#page-sub').textContent = pg.up ? (S.view === 'verlauf' && S.workouts.length ? `${S.workouts.length} ${S.workouts.length === 1 ? 'Einheit' : 'Einheiten'}` : '')
    : `${weekday(now)}, ${now.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}`;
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
  return `<button class="row-link" type="button" data-act="go" data-to="${to}">${svgI(icon, 24)}<strong>${esc(label)}</strong><small class="num">${esc(sub || '')}</small>${svgI('chev', 16)}</button>`;
}
/* Einheiten des Plans in dieser Kalenderwoche und wie viele Tage er pro Woche hat */
function weekCount(p) {
  const nd = nextDay(p), monday = weekStart(Date.now()), cur = weekLabels(p).length && nd && nd.week ? nd.week : '';
  return { n: S.workouts.filter((w) => w.planId === p.id && weekStart(w.startedAt) === monday).length, of: (cur ? p.days.filter((d) => d.week === cur) : p.days).length };
}
/* Gibt es vor dem Start etwas zu entscheiden (Pause, müde Muskeln, Zyklus zu Ende)? Dann führt die Startseite erst ins Training. */
function startHint(p, nd) {
  if (!p.repeat && planWeek(p) > (p.weeks || 6)) return 'Dein Zyklus ist durch';
  const g = gapInfo(p); if (g) return g.busy ? `${g.days} Tage nicht mit diesem Plan trainiert` : `${g.days} Tage Pause, willkommen zurück`;
  const r = recoveryCheck(p, nd); if (r) return `${r.tired.map(muscleLabel).join(', ')} noch müde`;
  return '';
}

/* ---------- Startseite ---------- */
function homeNext(p) {
  const a = S.active;
  if (a) {
    const sets = a.exercises.flatMap((e) => e.sets);
    return `<section class="panel home-next"><div><p class="next-tag">${isStale(a) ? `Noch offen vom ${dateShort(a.startedAt)}` : 'Training läuft'}</p><h2>${esc(a.dayName)}</h2><p class="small muted num">${sets.filter((s) => s.done).length} von ${sets.length} Sätzen</p></div>
      <button class="play-btn" type="button" data-act="go" data-to="training" aria-label="Training ${esc(a.dayName)} fortsetzen">${svgI('play', 26)}</button></section>`;
  }
  if (!p) return `<section class="panel home-next"><div><p class="next-tag">Training</p><h2>Noch kein Plan</h2><p class="small muted">In einer Minute erstellt</p></div>
      <button class="play-btn" type="button" data-act="go-create" data-tab="new" aria-label="Plan erstellen">${svgI('plus', 26)}</button></section>`;
  const nd = nextDay(p); if (!nd) return '';
  const hint = startHint(p, nd);
  return `<section class="panel home-next"><div><p class="next-tag">Als Nächstes</p><h2>${esc(nd.name)}</h2>
      ${hint ? `<p class="small home-hint">${esc(hint)}</p>` : `<p class="small muted num">${nd.exercises.length} Übungen${nd.focus ? ' · ' + esc(nd.focus) : ''}</p>`}</div>
      ${hint ? `<button class="play-btn soft" type="button" data-act="go" data-to="training" aria-label="${esc(nd.name)} ansehen">${svgI('chev', 24)}</button>`
        : `<button class="play-btn" type="button" data-act="start-day" data-plan="${esc(p.id)}" data-day="${esc(nd.id)}" aria-label="Training ${esc(nd.name)} starten">${svgI('play', 26)}</button>`}</section>`;
}
function viewStart() {
  const p = curPlan();
  if (!p && !S.workouts.length && !S.active) return viewWelcome();
  const wc = p ? weekCount(p) : null, g = goals(), tot = daySum(dayKey(Date.now())), left = g.kcal - tot.kcal;
  const body = bodyLatest('weight'), n = S.workouts.length, last = S.workouts[0];
  return `${flash()}${accNotice()}${weekStrip()}
  <div class="duo">
    <button class="sq" type="button" data-act="go" data-to="training"><span><strong>Training</strong><small class="num">${wc ? `${wc.n} von ${wc.of} diese Woche` : 'Plan auswählen'}</small></span>
      <span class="sq-foot">${ring(96, wc ? wc.n / wc.of : 0, 9, '', svgI('dumb', 38))}${svgI('chev', 18)}</span></button>
    <button class="sq" type="button" data-act="nut-open"><span><strong>Ernährung</strong><small class="num">${fmt(Math.abs(left), 0)} kcal ${left >= 0 ? 'übrig' : 'drüber'}</small></span>
      <span class="sq-foot">${ring(96, tot.kcal / g.kcal, 9, kcalState(tot, g) === 'high' ? 'warn' : 'good', svgI('apple', 38))}${svgI('chev', 18)}</span></button>
  </div>
  ${S.active ? '' : deloadNote(p)}${homeNext(p)}${chatRow()}
  <div class="duo">
    ${tileBtn('plan', 'Pläne', S.plans.length === 1 ? '1 Plan' : `${S.plans.length} Pläne`, 'data-act="go" data-to="plan"')}
    ${tileBtn('cal', 'Verlauf', n === 1 ? '1 Einheit' : `${n} Einheiten`, 'data-act="go" data-to="verlauf"')}
    ${tileBtn('body', 'Körper', body ? `${fmt(body.weight, 1)} kg` : 'Messen', 'data-act="go" data-to="koerper"')}
    ${tileBtn('bars', 'Auswertung', last ? `${last.dayName}, ${weekday(last.startedAt)}` : 'Nach dem Training', last ? `data-act="feedback-open" data-id="${esc(last.id)}"` : 'disabled')}
  </div>`;
}

/* ---------- Unterseiten des Fortschritts ---------- */
const viewBody = () => `${flash()}${bodyPanel()}`;
const viewMuscles = () => musclePanel();
const viewRecovery = () => recoveryPanel();
function bodyCard() {
  const e = bodyLatest('weight');
  if (!e) return '';
  const pts = S.body.filter((x) => x.weight != null).map((x) => ({ x: x.at, y: x.weight })).reverse().slice(-12), first = pts[0], lastP = pts[pts.length - 1];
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
