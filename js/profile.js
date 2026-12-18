/* Satzbuch Profil: Name und Grunddaten, Trainingsprofil, Ernährungsprofil, Körperwerte, Weg zu Einstellungen und Backup. */
'use strict';

const SEXES = [['m', 'männlich'], ['w', 'weiblich']];
const ACTIVITIES = [['1.375', 'Wenig aktiv'], ['1.55', 'Aktiv'], ['1.725', 'Sehr aktiv'], ['1.9', 'Körperlicher Job']];
const NUT_TARGETS = [['abnehmen', 'Fett verlieren'], ['halten', 'Gewicht halten'], ['aufbauen', 'Muskeln aufbauen']];
const pairLabel = (list, id) => (list.find(([v]) => v === id) || [])[1] || '';

/* Grunddaten: eigene Angaben im Profil (S.me), sonst die aus der Zielberechnung der Ernährung */
function about() {
  const b = (S.nut.goals && S.nut.goals.body) || {}, m = S.me, w = bodyLatest('weight');
  return { name: m.name || '', sex: m.sex || b.sex || '', age: m.age || b.age || null, height: m.height || b.height || null, weight: w ? w.weight : b.weight || null, weightAt: w ? w.at : null };
}
const initials = (name) => str(name).split(/\s+/).filter(Boolean).map((x) => [...x][0]).filter((c, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();
const avatar = (cls) => { const i = initials(S.me.name); return `<span class="avatar ${cls || ''}" aria-hidden="true">${i ? esc(i) : svgI('user', cls ? 30 : 22)}</span>`; };

function meOpen() { const a = about(); S.ui.meEdit = { name: a.name, sex: a.sex, age: a.age ? String(a.age) : '', height: a.height ? fmt(a.height) : '', error: null }; S.ui.trainEdit = null; S.ui.goalEdit = false; }
function meSave() {
  const d = S.ui.meEdit; if (!d) return false;
  const age = num(d.age), height = num(d.height);
  if (age != null && (age < 10 || age > 110)) { d.error = 'Prüf bitte dein Alter.'; return false; }
  if (height != null && (height < 100 || height > 250)) { d.error = 'Trag deine Größe in Zentimetern ein, zum Beispiel 180.'; return false; }
  setMe({ name: str(d.name).slice(0, 40), sex: d.sex || '', age: age == null ? null : Math.round(age), height });
  S.ui.meEdit = null;
  return true;
}
// Alter, Größe und Geschlecht stehen auch in der Zielberechnung: beide Stellen gleich halten
function setMe(v) {
  Object.assign(S.me, v);
  const b = S.nut.goals && S.nut.goals.body;
  if (b) ['sex', 'age', 'height'].forEach((k) => { if (k in v && (v[k] || k !== 'sex')) b[k] = v[k]; });
}
function trainOpen() {
  const f = S.form;
  S.ui.trainEdit = { type: f.type, goal: f.goal, level: f.level, days: f.days, minutes: f.minutes, equipment: f.equipment, limits: f.limits }; S.ui.meEdit = null; S.ui.goalEdit = false;
}
function trainSet(key, val) {
  const d = S.ui.trainEdit; if (!d) return;
  d[key] = val;
  if (key !== 'type') return;
  const t = typeOf(val), eq = TYPE_EQUIP[t.id] || [];
  if (!t.goals.some((g) => g.id === d.goal)) d.goal = t.goals[0].id;
  if (eq.length && !eq.includes(d.equipment)) d.equipment = eq[0];
}
function trainSave() {
  const d = S.ui.trainEdit; if (!d) return;
  Object.assign(S.form, d);
  S.profile = clone(Object.assign({}, S.form, S.profile || {}, d, { importText: undefined, updatedAt: Date.now() }));
  S.ui.trainEdit = null;
}

const facts = (rows) => `<dl class="facts">${rows.filter(([, v]) => v).map(([l, v, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${esc(l)}</dt><dd class="num">${esc(v)}</dd></div>`).join('')}</dl>`;
const cardHead = (icon, title, act, label) => `<div class="card-head">${svgI(icon, 22)}<h3>${esc(title)}</h3><button class="link" type="button" data-act="${act}" aria-label="${esc(title)}: ${esc(label)}">${esc(label)}</button></div>`;
const optList = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('');

function meCard() {
  const a = about(), d = S.ui.meEdit;
  if (d) {
    const f = (k, l, extra) => `<label class="field">${l}<input id="me-${k}" autocomplete="off" value="${esc(d[k])}" ${extra || ''} data-bind="me" data-f="${k}"></label>`;
    return `<section class="panel"><h3>Über dich</h3>
      ${d.error ? `<p class="err">${esc(d.error)}</p>` : ''}
      ${f('name', 'Name', 'maxlength="40" placeholder="Wie sollen wir dich nennen?"')}
      <div class="row2">${f('age', 'Alter', 'inputmode="numeric"')}${f('height', 'Größe (cm)', 'inputmode="decimal"')}</div>
      <label class="field">Geschlecht<select id="me-sex" data-bind="me" data-f="sex">${optList([['', 'Keine Angabe'], ...SEXES], d.sex)}</select></label>
      <p class="small muted">Alles ist freiwillig und bleibt auf diesem Gerät. Alter, Größe und Geschlecht braucht die App nur, um deine Kalorien zu berechnen.</p>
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
    const t = typeOf(d.type), eq = (TYPE_EQUIP[t.id] || []).map((id) => [id, labelOf(EQUIP, id)]);
    const sel = (k, l, list) => `<label class="field">${l}<select id="tp-${k}" data-bind="trainp" data-f="${k}">${optList(list, d[k])}</select></label>`;
    const ids = (list) => list.map((x) => [x.id, x.label]);
    return `<section class="panel"><h3>Trainingsprofil</h3>
      <div class="row2">${sel('type', 'Trainingsart', ids(TYPES))}${sel('goal', 'Ziel', ids(t.goals))}</div>
      ${sel('level', 'Erfahrung', ids(LEVELS))}
      <div class="row2">${sel('days', 'Tage pro Woche', ['1', '2', '3', '4', '5', '6'].map((v) => [v, v]))}${sel('minutes', 'Minuten pro Einheit', ['20', '30', '45', '60', '75', '90', '120'].map((v) => [v, v]))}</div>
      ${eq.length ? sel('equipment', 'Ausrüstung', eq) : ''}
      <label class="field">Beschwerden oder Einschränkungen<input id="tp-limits" value="${esc(d.limits)}" placeholder="z. B. Knie links" data-bind="trainp" data-f="limits"></label>
      <p class="small muted">Gilt für deinen nächsten neuen Plan. Dein jetziger Plan bleibt, wie er ist.</p>
      <div class="btn-row"><button class="btn primary" type="button" data-act="train-save">Speichern</button><button class="btn" type="button" data-act="train-cancel">Abbrechen</button></div></section>`;
  }
  const f = S.profile, t = f && typeOf(f.type);
  return `<section class="panel">${cardHead('dumb', 'Trainingsprofil', 'train-edit', f ? 'Ändern' : 'Ausfüllen')}
    ${f ? facts([['Trainingsart', t.label], ['Ziel', labelOf(t.goals, f.goal)], ['Erfahrung', labelOf(LEVELS, f.level)], ['Tage pro Woche', f.days], ['Pro Einheit', `${f.minutes} min`], ['Ausrüstung', (TYPE_EQUIP[t.id] || []).length ? labelOf(EQUIP, f.equipment) : ''], ['Beschwerden', str(f.limits), true]])
      : '<p class="small muted">Trag ein, was du erreichen willst und wie oft du trainierst. Neue Pläne sind dann schon passend voreingestellt.</p>'}
    ${p ? rowLink('plan', p.name, 'Aktiver Plan', 'plan') : `<button class="row-link" type="button" data-act="go-create" data-tab="new">${svgI('plus', 22)}<strong>Plan erstellen</strong>${svgI('chev', 16)}</button>`}</section>`;
}
function nutCard() {
  if (S.ui.goalEdit) return viewGoals();
  const g = goals(), b = g.body || {}, calc = b.weight && b.height && b.age;
  return `<section class="panel">${cardHead('apple', 'Ernährungsprofil', 'goal-edit', 'Ändern')}
    ${facts([['Ziel', calc ? pairLabel(NUT_TARGETS, b.target) : ''], ['Aktivität', calc ? pairLabel(ACTIVITIES, b.activity) : ''], ['Kalorienziel', `${fmt(g.kcal, 0)} kcal`], ['Wasser', `${fmt(g.water / 1000)} l`], ['Nährwerte', `Eiweiß ${fmt(g.protein, 0)} g · KH ${fmt(g.carbs, 0)} g · Fett ${fmt(g.fat, 0)} g`, true]])}
    ${g.isDefault ? '<p class="small muted">Das sind Standardwerte. Mit „Ändern“ berechnest du deine eigenen.</p>' : ''}</section>`;
}
function bodyFacts() {
  const a = about();
  return `<section class="panel">${cardHead('trend', 'Körper', 'me-edit', 'Ändern')}
    ${facts([['Gewicht', a.weight ? `${fmt(a.weight)} kg` : 'Noch offen'], ['Größe', a.height ? `${fmt(a.height)} cm` : 'Noch offen'], ['Alter', a.age ? `${a.age} Jahre` : 'Noch offen'], ['Geschlecht', pairLabel(SEXES, a.sex)]])}
    ${rowLink('pen', 'Messungen', a.weightAt ? `zuletzt ${dateShort(a.weightAt)}` : 'Messen', 'koerper')}</section>`;
}
function viewProfile() {
  return `${meCard()}${trainCard()}${nutCard()}${bodyFacts()}
  <section class="panel links">${rowLink('cal', 'Verlauf', S.workouts.length ? `${S.workouts.length} Trainings` : '', 'verlauf')}
    <button class="row-link" type="button" data-act="data-open">${svgI('set', 22)}<strong>Einstellungen und Backup</strong>${svgI('chev', 16)}</button></section>`;
}
