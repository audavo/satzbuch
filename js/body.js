/* Satzbuch Körper: Gewicht und Umfänge mit Datum, Verlauf pro Maß. Daten in S.body, neueste zuerst. */
'use strict';

// r = von bis, was als Umfang möglich ist. Fängt Tippfehler wie 10,4 statt 104 ab
const BODY_FIELDS = [
  { id: 'weight', label: 'Körpergewicht', short: 'Gewicht', unit: 'kg' },
  { id: 'shoulders', label: 'Schultern', unit: 'cm', r: [30, 220], how: 'Breiteste Stelle, Arme hängen' },
  { id: 'chest', label: 'Brust', unit: 'cm', r: [50, 220], how: 'Auf Höhe der Brustwarzen' },
  { id: 'waist', label: 'Bauch', unit: 'cm', r: [45, 250], how: 'Auf Höhe des Bauchnabels' },
  { id: 'hips', label: 'Hüfte', unit: 'cm', r: [45, 250], how: 'Auf Höhe der Hüftknochen' },
  { id: 'glutes', label: 'Po', unit: 'cm', r: [45, 250], how: 'Breiteste Stelle am Po' },
  { id: 'neck', label: 'Hals', unit: 'cm', r: [20, 80], how: 'Unter dem Kehlkopf' },
  { id: 'armL', label: 'Arm links', unit: 'cm', r: [12, 80], how: 'Dickste Stelle, angespannt' },
  { id: 'armR', label: 'Arm rechts', unit: 'cm', r: [12, 80], how: 'Dickste Stelle, angespannt' },
  { id: 'legL', label: 'Bein links', unit: 'cm', r: [20, 120], how: 'Dickste Stelle am Oberschenkel' },
  { id: 'legR', label: 'Bein rechts', unit: 'cm', r: [20, 120], how: 'Dickste Stelle am Oberschenkel' }
];
const BODY_REMIND_DAYS = 21;
const bodyField = (id) => BODY_FIELDS.find((f) => f.id === id) || BODY_FIELDS[0];
const bodyFmt = (f, v) => `${fmt(v, 1)} ${f.unit}`;
function sortBody() { S.body.sort((a, b) => b.at - a.at); }
// Neuester Eintrag, der dieses Maß enthält
const bodyLatest = (id) => S.body.find((e) => e[id] != null) || null;

/* Körpergewicht zu einem Zeitpunkt: Schnitt der letzten 14 Tage, sonst die letzte Messung davor, sonst die erste danach, sonst die Angabe beim Tagesziel, sonst 75 kg */
function bodyWeightAt(ts) {
  const ms = S.body.filter((e) => e.weight > 0), near = ms.filter((e) => e.at <= ts + DAY && e.at > ts - 14 * DAY);
  if (near.length) return near.reduce((a, e) => a + e.weight, 0) / near.length;
  const e = ms.find((x) => x.at <= ts) || ms[ms.length - 1], g = S.nut.goals && S.nut.goals.body;
  return e ? e.weight : (g && num(g.weight)) || 75;
}

function bodyOpen(id) {
  const e = id ? S.body.find((x) => x.id === id) : null;
  const draft = { id: e ? e.id : null, date: dayKey(e ? e.at : Date.now()) };
  BODY_FIELDS.forEach((f) => { draft[f.id] = e && e[f.id] != null ? fmt(e[f.id], 1) : ''; });
  draft.note = (e && e.note) || '';
  S.ui.bodyEdit = draft;
}
function sizeProblem(v) {
  const f = BODY_FIELDS.slice(1).find((x) => str(v[x.id]) !== '' && !(num(v[x.id]) >= x.r[0] && num(v[x.id]) <= x.r[1]));
  return f ? `Prüf bitte den Wert bei „${f.label}“ in Zentimetern.` : '';
}
/* Sprung gegenüber der nächstgelegenen Messung: meist ein Tippfehler, deshalb einmal nachfragen. Leer = passt */
function weightAsk(w, at, skip) {
  const near = S.body.filter((e) => e.weight > 0 && e.id !== skip).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0], old = near ? near.weight : about().weight;
  if (!(w > 0) || !old || Math.abs(w - old) <= Math.max(4, old * (near && Math.abs(near.at - at) > 120 * DAY ? 0.25 : 0.1))) return '';
  return `${fmt(w, 1)} kg? ${near ? `Am ${dateShort(near.at)} waren es` : 'Bisher waren es'} ${fmt(old, 1)} kg. Stimmt das?`;
}
function bodySave(yes) {
  const d = S.ui.bodyEdit; if (!d) return false; d.ask = null;
  const wrongDay = d.date && d.date > dayKey(Date.now()) ? 'Das Datum liegt in der Zukunft.' : d.date && d.date < '2000' ? 'Prüf bitte das Datum.' : '';
  d.error = wrongDay || bodyCheck({ weight: d.weight }) || sizeProblem(d) || null; if (d.error) return false;
  const vals = {};
  BODY_FIELDS.forEach((f) => { const n = num(d[f.id]); if (n != null && n > 0 && n < 1000) vals[f.id] = Math.round(n * 10) / 10; });
  if (str(d.note)) vals.note = str(d.note).slice(0, 200);
  if (!Object.keys(vals).length) { d.error = 'Trag mindestens einen Wert oder eine Notiz ein.'; return false; }
  const [y, m, dd] = String(d.date || '').split('-').map(Number);
  const at = y && m && dd ? new Date(y, m - 1, dd, 12).getTime() : Date.now();
  if (!yes && (d.ask = weightAsk(vals.weight, at, d.id))) return false;
  // Eine Messung pro Tag: Gibt es für den Tag schon eine, kommen die neuen Werte dazu
  const old = d.id ? S.body.find((x) => x.id === d.id) : null, same = S.body.find((x) => x !== old && dayKey(x.at) === dayKey(at));
  const entry = Object.assign({ id: old ? old.id : uid(), at }, vals);
  if (same) { Object.assign(same, vals); if (old) S.body = S.body.filter((x) => x !== old); } else if (old) S.body[S.body.indexOf(old)] = entry; else S.body.push(entry);
  sortBody();
  S.ui.bodyEdit = null;
  return true;
}
function bodyDelete(id) { S.body = S.body.filter((x) => x.id !== id); S.ui.bodyEdit = null; }

function bodyForm() {
  const d = S.ui.bodyEdit;
  const inp = (f) => `<label class="field"><span>${esc(f.label)} (${f.unit})</span>${f.how ? `<small class="muted">${esc(f.how)}</small>` : ''}<input id="body-${f.id}" inputmode="decimal" autocomplete="off" value="${esc(d[f.id])}" data-bind="body" data-f="${f.id}"></label>`;
  const [w, ...rest] = BODY_FIELDS;
  const pairs = [];
  for (let i = 0; i < rest.length; i += 2) pairs.push(`<div class="row2">${rest.slice(i, i + 2).map(inp).join('')}</div>`);
  return `<section class="panel body-form">
    <div class="section-head"><h3>${d.id ? 'Messung bearbeiten' : 'Neue Messung'}</h3></div>
    <p class="small muted">Alles ist freiwillig. Miss am besten immer morgens vor dem Frühstück und immer an derselben Stelle, das Maßband liegt an, ohne einzuschneiden.</p>
    <div class="row2"><label class="field">Datum<input id="body-date" type="date" value="${esc(d.date)}" max="${dayKey(Date.now())}" data-bind="body" data-f="date"></label>${inp(w)}</div>
    ${pairs.join('')}
    <label class="field"><span>Notiz</span><small class="muted">Zum Beispiel Blutdruck, Ruhepuls oder Schlaf</small><input id="body-note" autocomplete="off" maxlength="200" value="${esc(d.note)}" data-bind="body" data-f="note"></label>
    ${d.error ? `<p class="err" role="alert">${esc(d.error)}</p>` : ''}${askBox(d.ask, 'body-save')}
    <div class="btn-row"><button class="btn primary" type="button" data-act="body-save">Speichern</button><button class="btn ghost" type="button" data-act="body-cancel">Abbrechen</button>${!d.id ? '' : S.ui.confirm && S.ui.confirm.kind === 'body-del' ? `<button class="btn danger solid" type="button" data-act="body-del" data-id="${esc(d.id)}">Wirklich löschen</button>` : '<button class="btn danger" type="button" data-act="body-del-ask">Löschen</button>'}</div>
  </section>`;
}

/* Tempo der letzten Wochen und der Weg zum Wunschgewicht */
function weightLine() {
  const t = weightTrend(), now = bodyLatest('weight'), wish = S.me.wish, left = wish && now ? Math.round((now.weight - wish) * 10) / 10 : null, out = [];
  const fast = t && now && Math.abs(t.week) >= now.weight * 0.01 && !(S.nut.goals || {}).body; // mit Kalorienziel steht das schon im Hinweis darüber
  if (t) out.push(Math.abs(t.week) < 0.05 ? 'In den letzten Wochen bleibt dein Gewicht gleich.' : `In den letzten Wochen: ${t.week > 0 ? '+' : '−'}${esc(fmt(Math.abs(t.week), 1))} kg pro Woche.`);
  if (fast) out.push(t.week < 0 ? 'Das ist schnell, dabei gehen auch Muskeln verloren. Nimmst du ab, ohne es zu wollen, lass das bitte ärztlich abklären.' : 'Das ist schnell. Langsamer kommt mehr Muskel und weniger Fett dazu.');
  if (left === 0) out.push(`Du hast dein Wunschgewicht von ${esc(fmt(wish, 1))} kg erreicht.`);
  else if (left != null) { const wks = t && Math.sign(t.week) === -Math.sign(left) && Math.abs(t.week) >= 0.1 ? Math.round(Math.abs(left / t.week)) : 0; out.push(`Noch ${esc(fmt(Math.abs(left), 1))} kg bis zu deinem Wunschgewicht von ${esc(fmt(wish, 1))} kg${wks && wks <= 104 ? `, in diesem Tempo etwa ${nOf(wks, 'Woche', 'Wochen')}` : ''}.`); }
  return out.length ? `<p class="small">${out.join(' ')}</p>` : wish ? '' : '<p class="small muted">Dein Wunschgewicht trägst du im Profil unter „Körper“ ein.</p>';
}
function bodyPanel() {
  if (S.ui.bodyEdit) return bodyForm();
  const add = '<button class="btn" type="button" data-act="body-new">Messen</button>';
  if (!S.body.length) {
    return `<section class="panel"><div class="section-head"><h3>Gewicht und Umfänge</h3>${add}</div>
      <p class="small muted">Trag Gewicht und Umfänge ein, zum Beispiel alle zwei bis vier Wochen. Dann siehst du hier, wie sich dein Körper verändert.</p></section>`;
  }
  const used = BODY_FIELDS.filter((f) => bodyLatest(f.id));
  const rows = `<ul class="pr-list">${S.body.slice(0, S.ui.bodyAll ? S.body.length : 6).map((e) => {
      const n = BODY_FIELDS.filter((x) => e[x.id] != null).length, f = used.find((x) => x.id === S.ui.bodyField) || used[0];
      return `<li><button class="link-row" type="button" data-act="body-edit" data-id="${esc(e.id)}"><span>${esc(weekday(e.at))}, ${dateShort(e.at)}${e.note ? `<small class="muted">${esc(e.note)}</small>` : ''}</span><span>${f && e[f.id] != null ? esc(bodyFmt(f, e[f.id])) : '–'}</span><span class="muted">${n ? nOf(n, 'Wert', 'Werte') : 'Notiz'}</span></button></li>`;
    }).join('')}</ul>
    ${S.body.length > 6 ? `<button class="link" type="button" data-act="body-all">${S.ui.bodyAll ? 'Weniger anzeigen' : `Alle ${S.body.length} Messungen anzeigen`}</button>` : ''}`;
  if (!used.length) return `<section class="panel"><div class="section-head"><h3>Gewicht und Umfänge</h3>${add}</div>${rows}</section>`; // bisher nur Notizen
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
    ${pts.length >= 2 ? lineChart(pts, (v) => bodyFmt(f, v), 'Verlauf ' + f.label, 0.5) : '<p class="small muted">Ab zwei Messungen siehst du hier eine Kurve.</p>'}
    ${diff != null ? `<p class="small muted num">Seit ${dateShort(first.x)}: ${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${esc(fmt(Math.abs(diff), 1))} ${f.unit}</p>` : ''}
    ${f.id === 'weight' ? weightLine() : ''}
    ${rows}
  </section>`;
}
