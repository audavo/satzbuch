/* Satzbuch Körper: Gewicht und Umfänge mit Datum, Verlauf pro Maß. Daten in S.body, neueste zuerst. */
'use strict';

const BODY_FIELDS = [
  { id: 'weight', label: 'Körpergewicht', short: 'Gewicht', unit: 'kg' },
  { id: 'shoulders', label: 'Schultern', unit: 'cm' },
  { id: 'chest', label: 'Brust', unit: 'cm' },
  { id: 'hips', label: 'Hüfte', unit: 'cm' },
  { id: 'glutes', label: 'Po', unit: 'cm' },
  { id: 'armL', label: 'Arm links', unit: 'cm' },
  { id: 'armR', label: 'Arm rechts', unit: 'cm' },
  { id: 'legL', label: 'Bein links', unit: 'cm' },
  { id: 'legR', label: 'Bein rechts', unit: 'cm' },
  { id: 'neck', label: 'Hals', unit: 'cm' }
];
const BODY_REMIND_DAYS = 21;
const bodyField = (id) => BODY_FIELDS.find((f) => f.id === id) || BODY_FIELDS[0];
const bodyFmt = (f, v) => `${fmt(v, 1)} ${f.unit}`;
function sortBody() { S.body.sort((a, b) => b.at - a.at); }
// Neuester Eintrag, der dieses Maß enthält
const bodyLatest = (id) => S.body.find((e) => e[id] != null) || null;

function bodyOpen(id) {
  const e = id ? S.body.find((x) => x.id === id) : null;
  const draft = { id: e ? e.id : null, date: dayKey(e ? e.at : Date.now()) };
  BODY_FIELDS.forEach((f) => { draft[f.id] = e && e[f.id] != null ? fmt(e[f.id], 1) : ''; });
  S.ui.bodyEdit = draft;
}
function sizeProblem(v) {
  const f = BODY_FIELDS.slice(1).find((x) => str(v[x.id]) !== '' && !(num(v[x.id]) >= 10 && num(v[x.id]) <= 300));
  return f ? `Prüf bitte den Wert bei „${f.label}“ in Zentimetern.` : '';
}
function bodySave() {
  const d = S.ui.bodyEdit; if (!d) return false;
  d.error = bodyProblem(num(d.weight)) || sizeProblem(d) || null; if (d.error) return false;
  const vals = {};
  BODY_FIELDS.forEach((f) => { const n = num(d[f.id]); if (n != null && n > 0 && n < 1000) vals[f.id] = Math.round(n * 10) / 10; });
  if (!Object.keys(vals).length) { d.error = 'Trag mindestens einen Wert ein.'; return false; }
  const [y, m, dd] = String(d.date || '').split('-').map(Number);
  const at = y && m && dd ? new Date(y, m - 1, dd, 12).getTime() : Date.now();
  const old = d.id ? S.body.find((x) => x.id === d.id) : null;
  const entry = Object.assign({ id: old ? old.id : uid(), at }, vals);
  if (old) S.body[S.body.indexOf(old)] = entry; else S.body.push(entry);
  sortBody();
  S.ui.bodyEdit = null;
  return true;
}
function bodyDelete(id) { S.body = S.body.filter((x) => x.id !== id); S.ui.bodyEdit = null; }

function bodyForm() {
  const d = S.ui.bodyEdit;
  const inp = (f) => `<label class="field"><span>${esc(f.label)} (${f.unit})</span><input id="body-${f.id}" inputmode="decimal" autocomplete="off" value="${esc(d[f.id])}" data-bind="body" data-f="${f.id}"></label>`;
  const [w, ...rest] = BODY_FIELDS;
  const pairs = [];
  for (let i = 0; i < rest.length; i += 2) pairs.push(`<div class="row2">${rest.slice(i, i + 2).map(inp).join('')}</div>`);
  return `<section class="panel body-form">
    <div class="section-head"><h3>${d.id ? 'Messung bearbeiten' : 'Neue Messung'}</h3></div>
    <p class="small muted">Alles ist freiwillig. Miss am besten immer zur gleichen Zeit, zum Beispiel morgens vor dem Frühstück.</p>
    <div class="row2"><label class="field">Datum<input id="body-date" type="date" value="${esc(d.date)}" data-bind="body" data-f="date"></label>${inp(w)}</div>
    ${pairs.join('')}
    ${d.error ? `<p class="small" style="color:var(--bad)">${esc(d.error)}</p>` : ''}
    <div class="btn-row"><button class="btn primary" type="button" data-act="body-save">Speichern</button><button class="btn ghost" type="button" data-act="body-cancel">Abbrechen</button>${!d.id ? '' : S.ui.confirm && S.ui.confirm.kind === 'body-del' ? `<button class="btn danger solid" type="button" data-act="body-del" data-id="${esc(d.id)}">Wirklich löschen</button>` : '<button class="btn danger" type="button" data-act="body-del-ask">Löschen</button>'}</div>
  </section>`;
}

function bodyPanel() {
  if (S.ui.bodyEdit) return bodyForm();
  const add = '<button class="btn" type="button" data-act="body-new">Messen</button>';
  if (!S.body.length) {
    return `<section class="panel"><div class="section-head"><h3>Gewicht und Umfänge</h3>${add}</div>
      <p class="small muted">Trag Gewicht und Umfänge ein, zum Beispiel alle zwei bis vier Wochen. Dann siehst du hier, wie sich dein Körper verändert.</p></section>`;
  }
  const used = BODY_FIELDS.filter((f) => bodyLatest(f.id));
  if (!used.some((f) => f.id === S.ui.bodyField)) S.ui.bodyField = used[0].id;
  const f = bodyField(S.ui.bodyField);
  const pts = S.body.filter((e) => e[f.id] != null).map((e) => ({ x: e.at, y: e[f.id] })).reverse();
  const first = pts[0], last = pts[pts.length - 1];
  const diff = pts.length >= 2 ? Math.round((last.y - first.y) * 10) / 10 : null;
  const days = Math.floor((Date.now() - S.body[0].at) / DAY);
  const tiles = used.slice(0, 3).map((x) => `<div class="tile"><b>${esc(fmt(bodyLatest(x.id)[x.id], 1))}</b><span>${esc(x.short || x.label)} (${x.unit})</span></div>`).join('');
  return `<section class="panel">
    <div class="section-head"><h3>Gewicht und Umfänge</h3>${add}</div>
    ${days >= BODY_REMIND_DAYS ? `<p class="small body-remind">Deine letzte Messung ist ${days} Tage her. Zeit für eine neue.</p>` : ''}
    <div class="tiles">${tiles}</div>
    <label class="field">Maß<select id="body-field" data-bind="bodyf">${used.map((x) => `<option value="${x.id}" ${x.id === f.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>
    ${pts.length >= 2 ? lineChart(pts, (v) => bodyFmt(f, v), 'Verlauf ' + f.label) : '<p class="small muted">Ab zwei Messungen siehst du hier eine Kurve.</p>'}
    ${diff != null ? `<p class="small muted num">Seit ${dateShort(first.x)}: ${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${esc(fmt(Math.abs(diff), 1))} ${f.unit}</p>` : ''}
    <ul class="pr-list">${S.body.slice(0, 6).map((e) => {
      const n = BODY_FIELDS.filter((x) => e[x.id] != null).length;
      return `<li><button class="link-row" type="button" data-act="body-edit" data-id="${esc(e.id)}"><span>${esc(weekday(e.at))}, ${dateShort(e.at)}</span><span>${e[f.id] != null ? esc(bodyFmt(f, e[f.id])) : '–'}</span><span class="muted">${n} ${n === 1 ? 'Wert' : 'Werte'}</span></button></li>`;
    }).join('')}</ul>
  </section>`;
}
