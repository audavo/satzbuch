/* Satzbuch Profil: Name und Grunddaten, Trainingsprofil, Ernährungsprofil, Körperwerte, Weg zu Einstellungen und Backup. */
'use strict';

const SEXES = [['m', 'männlich'], ['w', 'weiblich'], ['d', 'divers oder keine Angabe']];
const ACTIVITIES = [['1.2', 'Sitze fast nur'], ['1.375', 'Wenig aktiv'], ['1.55', 'Aktiv'], ['1.725', 'Sehr aktiv'], ['1.9', 'Körperlicher Job']];
const NUT_TARGETS = [['abnehmen', 'Fett verlieren'], ['halten', 'Gewicht halten'], ['aufbauen', 'Zunehmen und Muskeln aufbauen']];
const pairLabel = (list, id) => (list.find(([v]) => v === id) || [])[1] || '';

/* Grunddaten: eigene Angaben im Profil (S.me), sonst die aus der Zielberechnung der Ernährung. Das Alter wächst ab dem Eintragen (ageAt) von allein mit */
const ageNow = (m) => (m.age ? m.age + (m.ageAt ? Math.max(0, Math.floor((Date.now() - m.ageAt) / (365.25 * DAY))) : 0) : null);
function about() {
  const b = (S.nut.goals && S.nut.goals.body) || {}, m = S.me, w = bodyLatest('weight');
  return { name: m.name || '', sex: m.sex || b.sex || '', age: ageNow(m) || b.age || null, height: m.height || b.height || null, weight: w ? w.weight : b.weight || null, weightAt: w ? w.at : null };
}
const initials = (name) => str(name).split(/\s+/).filter(Boolean).map((x) => [...x][0]).filter((c, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();
const avatar = (cls) => { const i = initials(S.me.name); return `<span class="avatar ${cls || ''}" aria-hidden="true">${i ? esc(i) : svgI('user', cls ? 30 : 22)}</span>`; };

function closeForms() { S.ui.meEdit = null; S.ui.trainEdit = null; S.ui.bodyProf = null; S.ui.goalEdit = false; }
function meOpen() { closeForms(); S.ui.meEdit = { name: S.me.name || '' }; }
function meSave() { const d = S.ui.meEdit; if (!d) return; setMe({ name: str(d.name).slice(0, 40) }); S.ui.meEdit = null; }
/* Körperwerte im Profil: Größe, Alter, Geschlecht sind Grunddaten. Gewicht und Umfänge sind Messungen mit Datum,
   darum wird nur gespeichert, was sich geändert hat, und zwar als Messung von heute. */
function bodyProfOpen() {
  closeForms();
  const a = about(), v = { weight: a.weight ? fmt(a.weight) : '', height: a.height ? fmt(a.height) : '', age: a.age ? String(a.age) : '', sex: a.sex, wish: S.me.wish ? fmt(S.me.wish, 1) : '' };
  BODY_FIELDS.slice(1).forEach((f) => { const e = bodyLatest(f.id); v[f.id] = e ? fmt(e[f.id], 1) : ''; });
  S.ui.bodyProf = { v, old: Object.assign({}, v), error: null };
}
function bodyProfSave(yes) {
  const d = S.ui.bodyProf; if (!d) return false; d.ask = null; d.error = null;
  const v = d.v, age = num(v.age), height = heightCm(v.height), weight = num(v.weight);
  const bad = (t) => { d.error = t; return false; };
  const wrong = bodyCheck(v) || sizeProblem(v), wish = num(v.wish); if (wrong) return bad(wrong);
  if (str(v.wish) && !(wish >= 30 && wish <= 300)) return bad('Prüf bitte dein Wunschgewicht.');
  if (wish && height && bmiOf(wish, height) < 18.5) return bad('Dieses Wunschgewicht wäre für deine Größe zu niedrig.');
  const vals = {};
  BODY_FIELDS.forEach((f) => { const n = num(v[f.id]); if (v[f.id] !== d.old[f.id] && n > 0 && n < 1000) vals[f.id] = Math.round(n * 10) / 10; });
  if (!yes && vals.weight && (d.ask = weightAsk(vals.weight, Date.now()))) return false;
  if (Object.keys(vals).length) {
    const t = new Date(), at = new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12).getTime(), today = S.body.find((e) => dayKey(e.at) === dayKey(at));
    if (today) Object.assign(today, vals); else S.body.push(Object.assign({ id: uid(), at }, vals));
    sortBody();
  }
  setMe({ sex: v.sex || '', age: age == null ? null : Math.floor(age), height, wish: wish || undefined });
  S.ui.bodyProf = null;
  return true;
}
// Alter, Größe und Geschlecht stehen auch in der Zielberechnung: beide Stellen gleich halten
function setMe(v) {
  if ('age' in v && v.age !== ageNow(S.me)) v.ageAt = v.age ? Date.now() : undefined; else if ('age' in v && v.age) v.age = S.me.age; // unverändert: das alte Datum behalten
  Object.assign(S.me, v);
  const b = S.nut.goals && S.nut.goals.body;
  if (b) ['sex', 'age', 'height'].forEach((k) => { if (k in v && (v[k] || k !== 'sex')) b[k] = k === 'age' ? ageNow(S.me) : v[k]; });
}
function trainOpen() {
  closeForms(); S.ui.formDirty = false; formFromProfile();
  S.ui.trainEdit = FORM_KEYS.reduce((o, k) => Object.assign(o, { [k]: clone(S.form[k]) }), {});
}
function trainSave() {
  const d = S.ui.trainEdit; if (!d) return true;
  const q = planAsks(d).find((x) => askBad(x, d)); if (q) { d.error = askBad(q, d); return false; }
  delete d.error;
  Object.assign(S.form, d);
  S.profile = profileFrom(S.form);
  S.ui.trainEdit = null; return true;
}

const facts = (rows) => `<dl class="facts">${rows.filter(([, v]) => v).map(([l, v, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${esc(l)}</dt><dd class="num">${esc(v)}</dd></div>`).join('')}</dl>`;
const cardHead = (icon, title, act, label) => `<div class="card-head">${svgI(icon, 24)}<h3>${esc(title)}</h3><button class="link" type="button" data-act="${act}" aria-label="${esc(title)}: ${esc(label)}">${esc(label)}</button></div>`;
const optList = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('');

function meCard() {
  const a = about(), d = S.ui.meEdit;
  if (d) {
    return `<section class="panel"><h3>Dein Name</h3>
      <label class="field">Name<input id="me-name" autocomplete="off" maxlength="40" placeholder="Wie sollen wir dich nennen?" value="${esc(d.name)}" data-bind="me" data-f="name"></label>
      ${ACC ? '' : '<p class="small muted">Der Name bleibt auf diesem Gerät.</p>'}
      <div class="btn-row"><button class="btn primary" type="button" data-act="me-save">Speichern</button><button class="btn" type="button" data-act="me-cancel">Abbrechen</button></div></section>`;
  }
  const n = S.workouts.length, first = n ? S.workouts[n - 1].startedAt : null, now = new Date();
  const month = S.workouts.filter((w) => { const t = new Date(w.startedAt); return t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear(); }).length;
  const weeks = new Set(S.workouts.map((w) => weekStart(w.startedAt))).size;
  return `<section class="panel me-card"><div class="me-top">${avatar('big')}<div><h2>${a.name ? esc(a.name) : 'Dein Profil'}</h2>
      <p class="small muted">${first ? `Dabei seit ${esc(new Date(first).toLocaleDateString('de-DE', { month: 'short', year: 'numeric' }))}` : 'Noch kein Training eingetragen'}</p></div>
      <button class="link" type="button" data-act="me-edit">${a.name ? 'Ändern' : 'Ausfüllen'}</button></div>
    <div class="tiles"><div class="tile"><b>${n}</b><span>${n === 1 ? 'Training' : 'Trainings'}</span></div><div class="tile"><b>${month}</b><span>diesen Monat</span></div><div class="tile"><b>${weeks}</b><span>${weeks === 1 ? 'Woche' : 'Wochen'} trainiert</span></div></div></section>`;
}
function trainCard() {
  const d = S.ui.trainEdit, p = curPlan();
  if (d) {
    const all = planAsks(d).filter((q) => q.only !== 'ob'), box = (q) => askSelect(q, d), wide = (q) => q.kind === 'best' || q.multi, out = [];
    for (let i = 0; i < all.length; i++) { const x = all[i], y = all[i + 1]; if (['goal', 'days', 'pause'].includes(x.k) && y && !wide(y) && ['minutes'].includes(y.k)) { out.push(`<div class="row2">${box(x)}${box(y)}</div>`); i++; } else out.push(box(x)); }
    return `<section class="panel train-form"><h3>Trainingsprofil</h3>
      ${d.error ? `<p class="err" role="alert">${esc(d.error)}</p>` : ''}
      ${out.join('')}
      ${claudeOn() ? `<label class="field">Beschwerden in eigenen Worten (liest nur Claude)<input id="tp-limits" value="${esc(d.limits)}" placeholder="z. B. Knie links" data-bind="trainp" data-f="limits"></label>` : ''}
      <p class="small muted">Gilt für deinen nächsten neuen Plan. Dein jetziger Plan bleibt, wie er ist.</p>
      <div class="btn-row"><button class="btn primary" type="button" data-act="train-save">Speichern</button><button class="btn" type="button" data-act="train-cancel">Abbrechen</button></div></section>`;
  }
  const f = S.profile, t = f && typeOf(f.type);
  return `<section class="panel">${cardHead('dumb', 'Trainingsprofil', 'train-edit', f ? 'Ändern' : 'Ausfüllen')}
    ${f ? facts([['Trainingsart', t.label], ['Trainingsziel', labelOf(t.goals, f.goal)], ['Erfahrung', labelOf(LEVELS, baseLevel(f))], ['Tage pro Woche', f.days], ['Pro Training', `${f.minutes} min`], ['Ausrüstung', (TYPE_EQUIP[t.id] || []).length ? labelOf(EQUIP, f.equipment) : ''],
      ['Zu Hause vorhanden', ((TYPE_EQUIP[t.id] || []).length ? gearList(f.equipment) : []).filter((g) => (f.gear || []).includes(g.id)).map((g) => g.label).join(', '), true], ['Laufstrecke am Stück', runsIn(f) && f.run ? labelOf(RUNS, f.run) : ''], ['Termin', f.eventAt ? keyToDate(f.eventAt).toLocaleDateString('de-DE') : ''],
      ['Rücksicht auf', careList(t.id).filter((c) => (f.care || []).includes(c.id)).map((c) => c.label).join(', '), true], ['Beschwerden', str(f.limits), true]])
      : '<p class="small muted">Trag ein, was du erreichen willst und wie oft du trainierst. Neue Pläne sind dann schon passend voreingestellt.</p>'}
    ${f && p && expKey(f.type) !== expKey(p.type) ? `<p class="small muted">Diese Angaben gelten für deinen nächsten neuen Plan. Dein jetziger Plan ist für ${esc(typeOf(p.type).label)}.</p>` : ''}
    ${p ? rowLink('plan', p.name, 'Aktiver Plan', 'plan') : `<button class="row-link" type="button" data-act="go-create" data-tab="new">${svgI('plus', 24)}<strong>Plan erstellen</strong>${svgI('chev', 16)}</button>`}</section>`;
}
function nutCard() {
  if (S.ui.goalEdit) return viewGoals();
  const g = goals(), b = g.body || {}, calc = b.weight && b.height && b.age;
  if (g.none) return `<section class="panel">${cardHead('apple', 'Ernährungsprofil', 'goal-edit', 'Eigene Werte')}<p class="small muted">${noGoalNote()}</p>${termBtn('essen', 'Sorgen rund ums Essen?')}</section>${goalHint()}`;
  return `<section class="panel">${cardHead('apple', 'Ernährungsprofil', 'goal-edit', 'Ändern')}
    ${facts([['Ziel beim Essen', calc ? pairLabel(NUT_TARGETS, b.target) : ''], ['Aktivität', calc ? pairLabel(ACTIVITIES, b.activity) : ''], ['Kalorienziel', `${fmt(g.kcal, 0)} kcal`], ['Wasser', `${fmt(g.water / 1000)} l`], ['Nährwerte', `Eiweiß ${fmt(g.protein, 0)} g · Kohlenhydrate ${fmt(g.carbs, 0)} g · Fett ${fmt(g.fat, 0)} g`, true]])}
    ${g.isDefault ? '<p class="small muted">Das sind Standardwerte. Mit „Ändern“ berechnest du deine eigenen.</p>' : ''}${termBtn('essen', 'Sorgen rund ums Essen?')}</section>${goalHint()}`;
}
function bodyProfForm() {
  const { v, error } = S.ui.bodyProf;
  const f = (k, l, mode, how) => `<label class="field"><span>${l}</span>${how ? `<small class="muted">${esc(how)}</small>` : ''}<input id="bp-${k}" inputmode="${mode || 'decimal'}" autocomplete="off" value="${esc(v[k])}" data-bind="bodyp" data-f="${k}"></label>`;
  const rest = BODY_FIELDS.slice(1), pairs = [];
  for (let i = 0; i < rest.length; i += 2) pairs.push(`<div class="row2">${rest.slice(i, i + 2).map((x) => f(x.id, `${esc(x.label)} (${x.unit})`, '', x.how)).join('')}</div>`);
  return `<section class="panel body-prof"><h3>Körper</h3>
    <div class="row2">${f('weight', 'Gewicht (kg)')}${f('height', 'Größe (cm)')}</div>
    <div class="row2">${f('age', 'Alter', 'numeric')}<label class="field">Geschlecht<select id="bp-sex" data-bind="bodyp" data-f="sex">${optList([['', 'Auswählen'], ...SEXES], v.sex)}</select></label></div>
    <label class="field" style="max-width:12rem"><span>Wunschgewicht (kg)</span><input id="bp-wish" inputmode="decimal" autocomplete="off" value="${esc(v.wish)}" data-bind="bodyp" data-f="wish"></label>
    <h4>Umfänge</h4>${pairs.join('')}
    <p class="small muted">Alles ist freiwillig. Geändertes Gewicht und geänderte Umfänge speichert die App als Messung von heute, ältere Messungen bleiben erhalten.</p>
    ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}${askBox(S.ui.bodyProf.ask, 'bodyp-save')}
    <div class="btn-row"><button class="btn primary" type="button" data-act="bodyp-save">Speichern</button><button class="btn" type="button" data-act="bodyp-cancel">Abbrechen</button></div></section>`;
}
function bodyFacts() {
  if (S.ui.bodyProf) return bodyProfForm();
  const a = about(), sizes = BODY_FIELDS.slice(1).map((f) => [f.label, bodyLatest(f.id) && bodyFmt(f, bodyLatest(f.id)[f.id])]);
  return `<section class="panel">${cardHead('body', 'Körper', 'bodyp-edit', 'Ändern')}
    ${facts([['Gewicht', a.weight ? `${fmt(a.weight)} kg` : 'Noch offen'], ['Größe', a.height ? `${fmt(a.height)} cm` : 'Noch offen'], ['Alter', a.age ? `${a.age} Jahre` : 'Noch offen'], ['Geschlecht', pairLabel(SEXES, a.sex) || 'Noch offen'], ['Wunschgewicht', S.me.wish ? `${fmt(S.me.wish, 1)} kg` : ''], ...sizes])}
    ${rowLink('pen', 'Messungen', S.body.length ? `zuletzt ${dateShort(S.body[0].at)}` : 'Verlauf', 'koerper')}</section>`;
}
function viewProfile() {
  return `${meCard()}${trainCard()}${nutCard()}${bodyFacts()}
  <section class="panel links">${accRow()}${rowLink('cal', 'Verlauf', S.workouts.length ? nOf(S.workouts.length, 'Training', 'Trainings') : '', 'verlauf')}
    <button class="row-link" type="button" data-act="data-open">${svgI('set', 24)}<strong>Einstellungen und Backup</strong>${svgI('chev', 16)}</button>
    <button class="row-link" type="button" data-act="data-open">${svgI('eye', 24)}<strong>Darstellung und Schrift</strong><small>${(THEMES.find(([id]) => id === themeNow()) || THEMES[0])[1]}</small>${svgI('chev', 16)}</button>
    ${PUSH_ON ? rowLink('bell', 'Mitteilungen aufs Handy', PUSH.on ? 'An' : 'Aus', 'mitteilungen') : ''}
    ${asApp() ? '' : rowLink('plus', 'Auf den Home-Bildschirm', '', 'installieren')}
    ${rowLink('book', 'Begriffe einfach erklärt', '', 'begriffe')}${feedbackRow()}
    ${ACC_ON ? rowLink('info', 'Datenschutz und Impressum', '', 'datenschutz') : ''}${rowLink('info', 'Quellen und Lizenzen', '', 'quellen')}</section>`;
}
