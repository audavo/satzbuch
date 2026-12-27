/* Satzbuch Fragen: Angaben für einen Plan. Einstieg, „Neuer Plan“ und Trainingsprofil stellen dieselben Fragen und prüfen sie gleich.
   Eine neue Angabe kommt hier in planAsks() dazu, dazu das Feld in S.form (core.js) und in FORM_KEYS. */
'use strict';

const FORM_KEYS = ['type', 'goal', 'level', 'did', 'pause', 'tech', 'days', 'minutes', 'equipment', 'gear', 'khMax', 'focus', 'sports', 'run', 'best', 'bestD', 'hclass', 'eventAt', 'extra', 'care', 'ab', 'limits', 'notes'];
const EXTRAS = [{ id: '0', label: 'Nein' }, { id: '1', label: '1×' }, { id: '2', label: '2×' }, { id: '3', label: '3×' }, { id: '4', label: '4× +' }];
const RUN_GOALS = ['k5', 'k10', 'hm'];
/* Gehört Laufen zum Plan? */
const runsIn = (f) => f.type === 'hyrox' || (f.type === 'ausdauer' && (f.sports || []).includes('Laufen'));
/* 5 km, 10 km und Halbmarathon gibt es nur mit Laufen */
const goalsOf = (f) => typeOf(f.type).goals.filter((g) => f.type !== 'ausdauer' || !RUN_GOALS.includes(g.id) || !(f.sports || []).length || f.sports.includes('Laufen'));

/* Alle Fragen, die zu den bisherigen Antworten passen, in dieser Reihenfolge. page = Seite im Einstieg, multi = mehrere Antworten, opt = freiwillig */
function planAsks(f) {
  const t = typeOf(f.type), eq = f.type ? TYPE_EQUIP[t.id] || [] : [], out = [], q = (k, page, ask, list, o) => out.push(Object.assign({ k, page, ask, list }, o));
  q('type', 'ziel', 'Was willst du trainieren?', TYPES, { two: 1 });
  if (!f.type) return out;
  if (t.id === 'ausdauer') q('sports', 'ziel', 'Welche Sportarten?', SPORTS.map((x) => ({ id: x, label: x })), { multi: 1, two: 1, sub: 'Die erste, die du antippst, kommt am häufigsten vor.' });
  q('goal', 'ziel', 'Und dein Ziel?', goalsOf(f));
  if (eq.length) q('equipment', 'ort', 'Wo trainierst du?', eq.map((id) => EQUIP.find((e) => e.id === id)), { sub: 'Fehlt dir später ein Gerät, tauschst du die Übung einfach im Plan.' });
  if (eq.length && gearList(f.equipment).length) q('gear', 'ort', 'Was hast du davon da?', gearList(f.equipment), { multi: 1, two: 1, opt: 1, sub: 'Der Plan nutzt nur, was du antippst. Hast du nichts davon, geh einfach weiter.' });
  if (eq.length && ['home-rack', 'home-db'].includes(f.equipment)) q('khMax', 'ort', 'Wie schwer ist deine schwerste Kurzhantel?', null, { kind: 'kg', opt: 1, sub: 'Freiwillig. Die App schlägt dann nie mehr vor.' });
  q('did', 'stand', `Hast du schon ${DID_WHAT[t.id]} gemacht?`, DID, { sub: 'Danach richtet sich, wie leicht oder schwer deine ersten Wochen werden. „Noch nie“ ist völlig in Ordnung.' });
  if (f.did === 'regel') {
    q('level', 'stand', 'Wie lange insgesamt?', [['anfaenger', 'Unter 1 Jahr'], ['leicht', '1 bis 2 Jahre'], ['fortgeschritten', 'Über 2 Jahre']].map(([id, label]) => ({ id, label })));
    q('pause', 'stand', 'Wann zuletzt regelmäßig?', PAUSES);
    if (LIFTING.includes(t.id)) q('tech', 'stand', 'Wie sicher bist du bei Kniebeuge, Bankdrücken und Rudern?', TECHS);
  }
  q('age', 'stand', 'Wie alt bist du?', null, { kind: 'age', opt: 1, only: 'ob', sub: 'Freiwillig. Wer ab 60 neu anfängt, bekommt geführte Geräte und eine Übung fürs Gleichgewicht.' }); // später kommt das Alter aus dem Profil
  if (runsIn(f) && !(t.id === 'ausdauer' && f.did === 'nie')) q('run', 'lauf', 'Wie weit läufst du zurzeit am Stück?', RUNS, { two: 1 });
  if (runsIn(f) && +f.run >= 5) q('best', 'lauf', 'Kennst du eine Bestzeit?', null, { kind: 'best', opt: 1, sub: 'Freiwillig. Dann nennt dir der Plan ein Tempo für die schnellen Läufe.' });
  if (t.id === 'hyrox') q('hclass', 'lauf', 'In welcher Klasse startest du?', HCLASS, { two: 1, opt: 1, sub: 'Danach richten sich die Gewichte an den Stationen. Weißt du es noch nicht, geh einfach weiter.' });
  if (t.id === 'hyrox' || t.id === 'ausdauer') q('eventAt', 'lauf', 'Hast du schon einen Termin?', null, { kind: 'date', opt: 1, sub: 'Freiwillig. Der Plan endet dann in dieser Woche, und sie wird leichter.' });
  q('care', 'achten', 'Gibt es etwas zu beachten?', careList(t.id), { multi: 1, two: 1, opt: 1, sub: 'Der Plan lässt dann weg, was dafür nicht passt. Trifft nichts zu, geh einfach weiter.' });
  q('days', 'zeit', 'Wie oft in der Woche?', ['1', '2', '3', '4', '5', '6'].map((id) => ({ id, label: id })), { pill: 1, sub: 'Gemeint ist nur dieser Plan. Feste Wochentage brauchst du nicht, es ist immer das nächste Training dran.' });
  q('minutes', 'zeit', 'Wie viele Minuten pro Training?', (f.minutes === '120' || (LIFTING.includes(t.id) && f.did === 'regel' && f.level === 'fortgeschritten') ? ['30', '45', '60', '75', '90', '120'] : ['20', '30', '45', '60', '75', '90']).map((id) => ({ id, label: id })), { pill: 1 });
  q('extra', 'zeit', 'Machst du noch anderen Sport?', EXTRAS, { pill: 1, opt: 1, only: 'ob', sub: 'Zum Beispiel Fußball oder Radfahren. Wie oft in der Woche? Das zählt für dein Kalorienziel.' });
  return out;
}
/* Eine Bestzeit muss zur Strecke passen, sonst ist es ein Tippfehler */
function askBad(q, f) {
  if (q.kind === 'best' && str(f.best)) { const t = bestSec(f), d = +f.bestD || 0; return !t || t / d < 0.15 || t / d > 0.72 ? 'Schreib die Zeit zum Beispiel als 52:30.' : ''; }
  if (q.kind === 'kg' && str(f.khMax)) { const v = num(f.khMax); return v == null || v < 1 || v > 100 ? 'Schreib nur eine Zahl von 1 bis 100, zum Beispiel 20.' : ''; }
  if (q.kind === 'age' && str(f.age)) return num(f.age) == null ? 'Schreib nur eine Zahl, zum Beispiel 45.' : bodyProblem(null, null, num(f.age));
  if (q.kind === 'date' && f.eventAt && f.eventAt < dayKey(Date.now())) return 'Dieser Tag ist schon vorbei.';
  return '';
}
/* Hyrox passt nicht in die Schwangerschaft: Statt des Plans gibt es den Wechsel zu „Gesund und fit“. act = Knopf im Einstieg oder unter „Neuer Plan“ */
const careStop = (f) => f.type === 'hyrox' && (f.care || []).includes('schwanger');
const careStopBox = (f, act) => (careStop(f) ? `<div class="note care-stop"><p>In der Schwangerschaft und in der ersten Zeit danach passt ein Hyrox-Plan nicht. Besser ist „Gesund und fit“, abgesprochen mit deiner Ärztin, deinem Arzt oder deiner Hebamme.</p><button class="btn" type="button" data-act="${act}">Zu „Gesund und fit“ wechseln</button></div>` : '');
function fitInstead(f) { const gym = /^gym/.test(f.equipment); askSet(f, 'type', 'bodybuilding'); f.goal = 'gesund'; if (gym) f.equipment = 'gym'; }
const askDone = (q, f) => (askBad(q, f) || (q.k === 'care' && careStop(f)) ? false : !!q.opt || (q.multi ? (f[q.k] || []).length > 0 : q.list.some((x) => x.id === f[q.k])));
/* Erste Frage ohne Antwort, sonst null. page = nur auf dieser Seite */
const askOpen = (f, page) => planAsks(f).find((q) => (!page || q.page === page) && !askDone(q, f)) || null;
const askMiss = (q, f) => askBad(q, f) || (q.k === 'care' && careStop(f) ? 'Damit gibt es keinen Hyrox-Plan. Wechsle zu „Gesund und fit“ oder wähl eine andere Trainingsart.' : '') || (q.multi ? 'Wähl bitte mindestens eine Antwort aus.' : 'Hier fehlt noch deine Antwort.');

/* Erfahrung gehört zur Sportart: Wer Krafttraining kennt, kann beim Laufen neu sein. Gemerkt in profile.exp */
const EXP_KEYS = ['did', 'level', 'pause', 'tech'], expKey = (type) => DID_WHAT[type] || type;
const expOf = (f) => EXP_KEYS.reduce((o, k) => Object.assign(o, { [k]: f[k] || '' }), {});
/* Antwort eintragen und alles anpassen, was davon abhängt */
function askSet(f, k, val) {
  const q = planAsks(f).find((x) => x.k === k), was = f[k];
  if ((q && q.multi) || k === 'focus') { const l = (Array.isArray(f[k]) ? f[k] : []).slice(), i = l.indexOf(val); if (i >= 0) l.splice(i, 1); else l.push(val); f[k] = l; } else f[k] = q && q.opt && was === val ? '' : val;
  if (k === 'type' && was !== val) {
    const pf = S.profile || {}, eq = TYPE_EQUIP[val] || [];
    f.goal = pf.type === val && goalsOf(f).some((g) => g.id === pf.goal) ? pf.goal : '';
    if (eq.length && !eq.includes(f.equipment)) f.equipment = eq.includes(pf.equipment) ? pf.equipment : '';
    if (expKey(was) !== expKey(val)) Object.assign(f, expOf((pf.exp || {})[expKey(val)] || (pf.type && expKey(pf.type) === expKey(val) ? pf : {})));
  }
  if (k === 'sports' && !goalsOf(f).some((g) => g.id === f.goal)) f.goal = '';
  if (k === 'equipment') f.gear = (f.gear || []).filter((x) => gearList(val).some((g) => g.id === x));
}
/* Angaben ins Profil übernehmen, die Erfahrung der anderen Sportarten bleibt gemerkt */
function profileFrom(f) {
  delete S.me.preg; // steht ab jetzt unter „care“
  const old = S.profile || {}, exp = Object.assign({}, old.exp); if (old.type && !exp[expKey(old.type)] && old.did) exp[expKey(old.type)] = expOf(old);
  if (f.did) exp[expKey(f.type)] = expOf(f);
  return clone(Object.assign({}, f, { importText: undefined, exp, updatedAt: Date.now() }));
}
/* Level für eine Sportart, auch wenn die letzten Angaben im Profil zu einer anderen gehören: Wer sich Hyrox als Anfänger ansieht, ist im Krafttraining keiner.
   Erst zählt die gemerkte Erfahrung, dann die Trainingsjahre von früher. Galten die der anderen Sportart, bleibt die Mitte */
function levelFor(type) {
  const pf = S.profile || {}, k = expKey(type), x = (pf.exp || {})[k]; if (!pf.type || expKey(pf.type) === k) return baseLevel(pf);
  return baseLevel(Object.assign({ type }, x && x.did ? x : { level: pf.did === 'regel' ? '' : pf.level }));
}
/* Level im Krafttraining: für den Kraftplan, nach dem gerade trainiert wird, sonst aus dem Profil, auch wenn der letzte Plan ein Laufplan war */
function liftLevel(p = curPlan()) {
  const pf = S.profile || {}; if (p && LIFTING.includes(p.type)) return levelFor(p.type);
  const t = LIFTING.includes(pf.type) ? '' : ['bodybuilding', 'functional', 'hyrox'].find((x) => ((pf.exp || {})[expKey(x)] || {}).did);
  return t ? levelFor(t) : baseLevel(pf);
}

/* Level in der Ausdauer, auch wenn der letzte Plan ein Kraftplan war. Im Einstieg zählen die Antworten von dort */
function enduLevel() { const pf = (S.ui.ob && S.ui.ob.f) || S.profile || {}; return planLevel(pf.type === 'ausdauer' ? pf : Object.assign({ type: 'ausdauer' }, (pf.exp || {})[expKey('ausdauer')])); }

/* Was sich seit den letzten Angaben getan hat: Wer drei Monate dabei ist, ist kein Neuling mehr, und die Laufstrecke kommt aus dem Verlauf */
function grown(f) {
  const o = Object.assign({}, f), mine = S.workouts.filter((w) => { const p = planById(w.planId); return !p || expKey(p.type) === expKey(o.type); }), first = mine[mine.length - 1];
  const lately = mine.filter((w) => Date.now() - w.startedAt < 42 * DAY).length, days = first ? (Date.now() - first.startedAt) / DAY : 0;
  if (o.did && o.did !== 'regel') { if (days >= 75 && mine.length >= 20) { o.did = 'regel'; o.level = 'anfaenger'; o.pause = 'keine'; o.tech = o.tech || 'geht'; } else if (o.did === 'nie' && mine.length >= 6) o.did = 'etwas'; }
  if (o.did === 'regel' && lately >= 8) o.pause = 'keine';
  const months = new Set(mine.map((w) => dayKey(w.startedAt).slice(0, 7))).size; // Monate mit Training in der App
  if (o.did === 'regel') { if (o.level === 'anfaenger' && months >= 12) o.level = 'leicht'; if (o.level === 'leicht' && months >= 24) o.level = 'fortgeschritten'; }
  const far = Math.max(0, ...S.workouts.filter((w) => Date.now() - w.startedAt < 30 * DAY).map(runDist)) / 1000, now = RUNS.filter((r) => +r.id > 0 && far >= +r.id * 0.93).pop();
  if (now && +now.id > +(o.run || 0)) o.run = now.id;
  if (o.eventAt && o.eventAt < dayKey(Date.now())) o.eventAt = '';
  return o;
}

/* ---------- Anzeige ---------- */
/* Frage mit Eingabefeld statt Auswahl. bind = Ziel der Eingabe (main.js) */
function askInput(q, f, bind) {
  const at = `data-bind="${bind}" data-f=`, bad = askBad(q, f), err = `<p class="err small" id="ask-${q.k}-err" role="alert" ${bad ? '' : 'hidden'}>${esc(bad)}</p>`;
  if (q.kind === 'best') return `<div class="row2"><label class="field">Strecke<select id="ask-bestD" ${at}"bestD">${optList(BEST_D, f.bestD || '10000')}</select></label><label class="field">Zeit<input id="ask-best" autocomplete="off" inputmode="numeric" placeholder="z. B. 52:30" value="${esc(f.best || '')}" ${at}"best"></label></div>${err}`;
  if (q.kind === 'date') return `<label class="field"><span class="sr">${esc(q.ask)}</span><input id="ask-eventAt" type="date" min="${dayKey(Date.now())}" value="${esc(f.eventAt || '')}" ${at}"eventAt"></label>${err}`;
  if (q.kind === 'age') return `<label class="field ask-kg"><span class="sr">${esc(q.ask)}</span><input id="ask-age" autocomplete="off" inputmode="numeric" placeholder="z. B. 45" value="${esc(f.age || '')}" ${at}"age"><span aria-hidden="true">Jahre</span></label>${err}`;
  return `<label class="field ask-kg"><span class="sr">${esc(q.ask)}</span><input id="ask-khMax" autocomplete="off" inputmode="decimal" placeholder="z. B. 20" value="${esc(f.khMax || '')}" ${at}"khMax"><span aria-hidden="true">kg</span></label>${err}`;
}
/* Nach dem Verlassen eines Feldes: Hinweis zeigen oder wegnehmen */
function askCheck(f, k) { const q = planAsks(f).find((x) => x.k === (k === 'bestD' ? 'best' : k)), el = q && document.getElementById(`ask-${q.k}-err`); if (!el) return; const bad = askBad(q, f); el.textContent = bad; el.hidden = !bad; }
/* Fragen als Formular („Neuer Plan“). miss = Frage, die beim Erstellen noch offen war */
function askForm(q, f, miss) {
  const on = (v) => (q.multi ? (f[q.k] || []).includes(v) : f[q.k] === v), small = !q.list || q.list.every((x) => !x.hint);
  const body = q.kind ? askInput(q, f, 'form') : q.pill ? `<div class="ob-pills" role="group" aria-label="${esc(q.ask)}">${q.list.map((x) => `<button type="button" aria-pressed="${on(x.id)}" data-act="chip" data-group="${q.k}" data-val="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>`
    : `<div class="${small ? 'chips' : `goal-grid${q.list.length === 3 ? ' three' : ''}`}">${q.list.map((x) => `<button class="${small ? 'chip' : 'chip-card'}" type="button" aria-pressed="${on(x.id)}" data-act="chip" data-group="${q.k}" data-val="${esc(x.id)}">${esc(x.label)}${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</button>`).join('')}</div>`;
  return `<fieldset data-q="${q.k}"><legend>${esc(q.ask)}${q.opt ? ' <span class="muted small">(freiwillig)</span>' : ''}</legend>${body}${miss === q.k ? `<p class="err small" role="alert">${esc(askMiss(q, f))}</p>` : ''}${q.k === 'care' ? `${careStopBox(f, 'care-fit')}<p class="small muted">${HEALTH_HINT}</p>` : q.k === 'did' && f.did && !askOpen(f, 'stand') && levelNote(f) ? `<p class="small muted">${esc(levelNote(f))}</p>` : ''}</fieldset>`;
}
/* Fragen als Auswahllisten (Trainingsprofil) */
function askSelect(q, d) {
  const lab = { type: 'Trainingsart', goal: 'Ziel', level: 'Erfahrung insgesamt', pause: 'Zuletzt regelmäßig trainiert', tech: 'Sicherheit bei freien Übungen', days: 'Tage pro Woche', minutes: 'Minuten pro Training', equipment: 'Ausrüstung', run: 'Laufstrecke am Stück', hclass: 'Klasse beim Hyrox', best: 'Bestzeit', eventAt: 'Termin', khMax: 'Schwerste Kurzhantel', gear: 'Vorhandene Geräte', care: 'Darauf Rücksicht nehmen', sports: 'Sportarten' }[q.k] || q.ask;
  if (q.kind) return `<div class="field"><span>${esc(lab)}</span>${askInput(q, d, 'trainp')}</div>`;
  if (q.multi) return `<div class="field"><span>${esc(lab)}</span><div class="chips">${q.list.map((x) => `<button class="chip" type="button" aria-pressed="${(d[q.k] || []).includes(x.id)}" data-act="train-chip" data-group="${q.k}" data-val="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div></div>`;
  const has = q.list.some((x) => x.id === d[q.k]), list = q.list.map((x) => [x.id, x.label]);
  return `<label class="field">${esc(lab)}<select id="tp-${q.k}" data-bind="trainp" data-f="${q.k}">${optList((has && !q.opt ? [] : [['', q.opt ? 'Keine Angabe' : 'Bitte wählen']]).concat(list), d[q.k])}</select></label>`;
}
/* Hinweise zum fertigen Plan, im Einstieg und unter „Neuer Plan“ gleich. all = auch das, was sonst in der Beschreibung des Plans steht */
function planHints(f, p, all) {
  const max = Math.max(...p.days.map(obDayMin)), out = [all && aimNote(f), all && careNote(f), all && ageNote(f), all && eventNote(f), all && longNote(f, p.days)].filter(Boolean);
  if (Number(f.minutes) - max >= 15) out.push(`Die Trainings sind kürzer als ${f.minutes} Minuten. ${f.type === 'mobility' ? 'Länger zu dehnen bringt kaum etwas extra.' : `${+f.days >= 4 ? 'Bei so vielen Tagen' : 'Für deinen Stand'} reicht das.`}`);
  if (obThin(p)) out.push('In dieser Zeit schafft die App nur wenige Sätze pro Muskel. Ein Tag oder 10 Minuten mehr bringen dir deutlich mehr.');
  return out;
}
