/* Satzbuch Einstieg: führt neue Nutzer in wenigen Seiten zu Plan und Kalorienziel.
   Alles liegt bis zum Schluss im Entwurf S.ui.ob und wird erst in obCommit() gespeichert.
   Im Test (ob.test) wird nie gespeichert, damit bestehende Nutzer gefahrlos zuschauen können. */
'use strict';

const OB_KEY = 'satzbuch.einstieg'; // 'fertig' oder der angefangene Entwurf, nur auf diesem Gerät, nicht im Backup
const OB_LAST = 7;
const obRead = () => { try { return localStorage.getItem(OB_KEY); } catch (e) { return null; } };
const obWrite = (v) => { try { localStorage.setItem(OB_KEY, v); } catch (e) { /* storage blocked */ } };
const obEmpty = () => !S.plans.length && !S.workouts.length && !S.active && !S.profile && !S.body.length && !S.nut.goals && !Object.keys(S.nut.days).length && !Object.keys(S.me).length;
/* Safari und die App auf dem Home-Bildschirm speichern auf dem iPhone getrennt: erst hinzufügen, dann ausfüllen */
const inSafariTab = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches);

function obNew(test) {
  return { step: 0, test: !!test, gate: !!test && ACC_ON, note: '', error: null, safari: !test && inSafariTab(),
    f: { type: 'bodybuilding', goal: 'muskel', level: 'anfaenger', did: '', pause: '', tech: '', days: '3', minutes: '60', equipment: 'gym', focus: [], sports: ['Laufen'], ab: false, event: '', limits: '', notes: '' },
    b: { name: '', weight: '', height: '', age: '', sex: '', activity: '1.375', target: '' }, plan: null, planKey: '' };
}
/* Beim Start der App: nur wer noch gar nichts eingetragen hat, bekommt den Einstieg */
function obBoot() {
  const saved = obRead();
  if (saved === 'fertig') return;
  if (!obEmpty()) { obWrite('fertig'); return; }
  const o = obNew(false);
  try { const d = JSON.parse(saved || 'null'); if (d && d.f && d.b) { Object.assign(o.f, d.f); Object.assign(o.b, d.b); o.step = clampInt(d.step, 0, o.f.did ? OB_LAST : 3, 0); if (o.step) o.safari = false; } } catch (e) { /* Entwurf unlesbar: von vorn */ }
  S.ui.ob = o;
}
function obKeep() { const o = S.ui.ob; if (o && !o.test && o.step) obWrite(JSON.stringify({ step: o.step, f: o.f, b: o.b })); }
function obEnd(view) { const o = S.ui.ob; S.ui.ob = null; if (o && !o.test) obWrite('fertig'); window.scrollTo(0, 0); go(view || 'start'); }

/* Plan aus den Antworten, neu gebaut nur wenn sich etwas geändert hat */
function obPlan() {
  const o = S.ui.ob, key = JSON.stringify(o.f);
  if (o.planKey !== key) {
    try { o.plan = normalizePlan(buildSkeleton(clone(o.f)), 'regeln', o.f.type); } catch (e) { o.plan = null; }
    o.planKey = key;
  }
  return o.plan;
}
const OB_TARGET = { muskel: 'aufbauen', definition: 'abnehmen', form: 'abnehmen', abnehmen: 'abnehmen' };
const obTarget = () => S.ui.ob.b.target || OB_TARGET[S.ui.ob.f.goal] || 'halten';
function obGoals() {
  const b = S.ui.ob.b, w = num(b.weight), h = num(b.height), age = num(b.age);
  return w && h && age && b.sex && !obBodyError() ? calcGoals(w, h, age, b.sex, b.activity, obTarget()) : null;
}
function obNote() {
  const b = S.ui.ob.b, w = num(b.weight), h = num(b.height), age = num(b.age);
  return w && h && age && b.sex && !obBodyError() ? goalNote(w, h, age, b.sex, b.activity, obTarget()) : '';
}
function obBodyError() {
  const b = S.ui.ob.b, w = num(b.weight), h = num(b.height), age = num(b.age);
  return bodyProblem(w, h, age);
}
/* Am Ende alles auf einmal speichern */
function obCommit() {
  const o = S.ui.ob, p = obPlan(), b = o.b, g = obGoals(), w = num(b.weight), age = num(b.age), height = num(b.height);
  Object.assign(S.form, clone(o.f));
  S.profile = clone(Object.assign({}, S.form, { importText: undefined, updatedAt: Date.now() }));
  if (g) S.nut.goals = Object.assign(g, { body: { weight: w, height, age: Math.round(age), sex: b.sex, activity: b.activity, target: safeTarget(w, height, obTarget()) } });
  setMe({ name: str(b.name).slice(0, 40), sex: b.sex || '', age: age == null ? null : Math.round(age), height });
  if (w) { S.body.push({ id: uid(), at: new Date().setHours(12, 0, 0, 0), weight: Math.round(w * 10) / 10 }); sortBody(); }
  if (p) { p.createdAt = Date.now(); addPlan(p); }
  save();
  return p;
}

function obAct(a, ds) {
  if (a === 'ob-test') { S.ui.data = null; renderData(); S.ui.exs = null; S.ui.ob = obNew(true); render(); window.scrollTo(0, 0); return; }
  const o = S.ui.ob;
  if (a === 'ob-account') {
    if (o && o.test) { o.gate = false; o.note = 'Hier legt man sein Konto an. Im Test geht es gleich weiter.'; render(); window.scrollTo(0, 0); return; }
    S.ui.ob = null; accMode(ds.val); go('konto'); return;
  }
  if (!o) return;
  o.note = ''; o.error = null;
  const show = () => { obKeep(); render(); window.scrollTo(0, 0); const h = app.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  switch (a) {
    case 'ob-here': o.safari = false; show(); break;
    case 'ob-set': {
      const f = o.f; f[ds.k] = ds.val; if (ds.k === 'did') didDefaults(f);
      if (ds.k === 'type') {
        const t = typeOf(ds.val), eq = TYPE_EQUIP[t.id] || [];
        f.goal = t.goals[0].id; if (eq.length && !eq.includes(f.equipment)) f.equipment = eq[0];
      }
      obKeep(); render();
      const el = app.querySelector(`[data-act="ob-set"][data-k="${ds.k}"][aria-pressed="true"]`); if (el) el.focus({ preventScroll: true });
      break;
    }
    case 'ob-sport': { const l = o.f.sports, i = l.indexOf(ds.val); if (i < 0) l.push(ds.val); else if (l.length > 1) l.splice(i, 1); obKeep(); render(); break; }
    // Mobilität braucht keine Frage nach dem Ort
    case 'ob-back': if (o.step) { o.step -= o.step === 3 && o.f.type === 'mobility' ? 2 : 1; show(); } break;
    case 'ob-next':
      if (o.step === 3 && !o.f.did) { o.note = 'Wähl bitte zuerst eine Antwort aus.'; show(); break; }
      if (o.step === 6 && obBodyError()) { o.error = obBodyError(); show(); break; }
      if (o.step < OB_LAST) { o.step += o.step === 1 && o.f.type === 'mobility' ? 2 : 1; show(); }
      break;
    case 'ob-skip-body': Object.assign(o.b, { weight: '', height: '', age: '', sex: '' }); o.step++; show(); break;
    case 'ob-later': obEnd('start'); break;
    case 'ob-import': case 'ob-backup':
      if (o.test) { o.note = 'Das geht nur im echten Einstieg. Im Test bleibt deine App unverändert.'; render(); break; }
      if (a === 'ob-import') { S.ui.tab = 'import'; obEnd('erstellen'); } else { S.ui.data = { msg: null, err: false, pending: null }; renderData(); }
      break;
    case 'ob-finish': {
      if (o.test) { S.ui.flash = 'Test beendet. An deinen Daten hat sich nichts geändert.'; obEnd('start'); break; }
      const p = obCommit(), d = p && p.days[0];
      obEnd('start');
      if (ds.val === 'start' && d) startWorkout(p.id, d.id);
      break;
    }
  }
}
function obBind(key, v) {
  const o = S.ui.ob; if (!o) return;
  o.b[key] = v; obKeep();
  const el = document.getElementById('ob-kcal'); if (el) el.innerHTML = obKcal();
}

/* ---------- Seiten ---------- */
const obCards = (k, list, cur, cls) => `<div class="ob-cards ${cls || ''}" role="group">${list.map((x) => `<button class="ob-card" type="button" aria-pressed="${cur === x.id}" data-act="ob-set" data-k="${k}" data-val="${esc(x.id)}"><span><strong>${esc(x.label)}</strong>${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</span><i aria-hidden="true">${svgI('check', 16)}</i></button>`).join('')}</div>`;
const obPills = (k, list, cur, label) => `<div class="ob-pills" role="group" aria-label="${esc(label)}">${list.map((v) => `<button type="button" aria-pressed="${cur === v}" data-act="ob-set" data-k="${k}" data-val="${v}">${v}</button>`).join('')}</div>`;
const obTitle = (t, sub) => `<header class="ob-title"><h2>${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</header>`;
const obDayMin = (d) => dayMinutes(d.exercises.map((ex) => ({ ex, sets: ex.sets })), null, false);
/* Weniger als 4 Sätze pro Woche für einen großen Muskel gelten als zu wenig, um sicher voranzukommen */
function obThin(p) {
  if (!['bodybuilding', 'kraft'].includes(p.type)) return false;
  const sets = {};
  p.days.forEach((d) => d.exercises.forEach((e) => Object.entries(loadOf(e.name)).forEach(([m, v]) => { sets[m] = (sets[m] || 0) + v * e.sets; })));
  return ['brust', 'ruecken', 'quads'].some((m) => (sets[m] || 0) < 4);
}
function obKcal() {
  const g = obGoals(), note = obNote();
  return note ? `<strong class="num">${g ? `${fmt(g.kcal, 0)} kcal am Tag` : 'Dein Kalorienziel'}</strong><small>${esc(note)}</small>` : g ? `<strong class="num">${fmt(g.kcal, 0)} kcal am Tag</strong><small class="num">Eiweiß ${fmt(g.protein, 0)} g · KH ${fmt(g.carbs, 0)} g · Fett ${fmt(g.fat, 0)} g</small>`
    : '<strong>Dein Kalorienziel</strong><small>Erscheint hier, sobald Gewicht, Größe, Alter und Geschlecht drinstehen.</small>';
}
/* Der Plan wächst mit: kleine Vorschau über dem Weiter-Knopf */
function obPreview() {
  const p = obPlan(); if (!p) return '';
  return `<div class="ob-preview" aria-live="polite"><span>${svgI('plan', 22)}</span><div><strong>${esc(p.name)}</strong><small>${esc(p.days.map((d) => d.name).join(' · '))}</small></div></div>`;
}
const OB_PAGES = [
  () => `<section class="ob-hero">${figure({ brust: 'hi', schultern: 'hi', bizeps: 'mid', core: 'mid', quads: 'hi' }, false)}
      <h2>In einer Minute zu deinem Plan</h2><p class="muted">${ACC ? 'Dein Konto steht. ' : ''}Ein paar kurze Fragen, dann ist dein Trainingsplan fertig.${ACC_ON ? '' : ' Alles bleibt auf deinem Gerät.'}</p></section>
    <section class="panel links"><button class="row-link" type="button" data-act="ob-import">${svgI('plan', 24)}<strong>Ich habe schon einen Plan</strong>${svgI('chev', 16)}</button>
      <button class="row-link" type="button" data-act="ob-backup">${svgI('set', 24)}<strong>Backup laden</strong>${svgI('chev', 16)}</button></section>`,
  (o) => `${obTitle('Was willst du trainieren?')}${obCards('type', TYPES, o.f.type, 'two')}
    <h3>Und dein Ziel?</h3>${obCards('goal', typeOf(o.f.type).goals, o.f.goal)}`,
  (o) => {
    const eq = TYPE_EQUIP[o.f.type] || [];
    return `${obTitle(eq.length ? 'Wo trainierst du?' : 'Welche Sportarten?', eq.length ? 'Fehlt dir später ein Gerät, tauschst du die Übung einfach im Plan.' : '')}
      ${eq.length ? obCards('equipment', eq.map((id) => EQUIP.find((e) => e.id === id)), o.f.equipment) : ''}
      ${o.f.type === 'ausdauer' ? `<div class="ob-cards two" role="group">${SPORTS.map((x) => `<button class="ob-card" type="button" aria-pressed="${o.f.sports.includes(x)}" data-act="ob-sport" data-val="${x}"><span><strong>${x}</strong></span><i aria-hidden="true">${svgI('check', 16)}</i></button>`).join('')}</div>` : ''}`;
  },
  (o) => { // Stand: davon hängen Übungen, Sätze und die Härte der ersten Wochen ab
    const f = o.f, n = f.did ? levelNote(f) : '';
    return `${obTitle(`Hast du schon ${esc(DID_WHAT[f.type])} gemacht?`, 'Davon hängt ab, wie hart deine ersten Wochen werden. Sei ruhig ehrlich.')}${obCards('did', DID, f.did)}
      ${f.did === 'regel' ? `<h3>Wie lange insgesamt?</h3>${obCards('level', [['anfaenger', 'Unter 1 Jahr'], ['leicht', '1 bis 2 Jahre'], ['fortgeschritten', 'Über 2 Jahre']].map(([id, label]) => ({ id, label })), f.level)}
      <h3>Wann zuletzt regelmäßig?</h3>${obCards('pause', PAUSES, f.pause)}
      ${LIFTING.includes(f.type) ? `<h3>Wie sicher bist du bei Kniebeuge, Bankdrücken und Rudern?</h3>${obCards('tech', TECHS, f.tech)}` : ''}` : ''}
      ${n ? `<p class="note">${esc(n)}</p>` : ''}`;
  },
  (o) => `${obTitle('Wie oft in der Woche?', 'Feste Wochentage brauchst du nicht. Es ist immer das nächste Training dran, auch wenn du mal einen Tag auslässt.')}${obPills('days', ['1', '2', '3', '4', '5', '6'], o.f.days, 'Tage pro Woche')}
    <h3>Wie viele Minuten pro Training?</h3>${obPills('minutes', ['20', '30', '45', '60', '75', '90'], o.f.minutes, 'Minuten pro Training')}`,
  (o) => {
    const p = obPlan(); if (!p) return `${obTitle('Das hat nicht geklappt', 'Geh einen Schritt zurück und ändere eine Angabe.')}`;
    return `${obTitle('Dein Plan steht', esc(`${p.name}, ${p.days.length} ${p.days.length === 1 ? 'Tag' : 'Tage'}. Tipp auf einen Tag für die Übungen.`))}
      ${p.days.map((d, i) => `<details class="panel ob-day"${i ? '' : ' open'}><summary><span><strong>${esc(d.name)}</strong><small class="num">${d.exercises.length} Übungen · ca. ${obDayMin(d)} min</small></span>${svgI('chev', 18)}</summary>
        <div class="ob-day-in"><ul>${d.exercises.map((ex) => `<li><span>${esc(ex.name)}</span><small class="num">${ex.sets} × ${esc(ex.reps)}</small></li>`).join('')}</ul>${muscleFigure(d)}</div></details>`).join('')}
      ${Number(o.f.minutes) - Math.max(...p.days.map(obDayMin)) >= 15 ? `<p class="small muted">Die Einheiten sind kürzer als ${esc(o.f.minutes)} Minuten. Für deinen Stand reicht das.</p>` : ''}${obThin(p) ? '<p class="small muted">In dieser Zeit schafft die App nur wenige Sätze pro Muskel. Ein Tag oder 10 Minuten mehr bringen dir deutlich mehr.</p>' : ''}
      <p class="small muted">Jede Übung kannst du später tauschen, zum Beispiel bei Beschwerden.</p>`;
  },
  (o) => {
    const b = o.b, inp = (k, l, mode, extra) => `<label class="field">${l}<input id="ob-${k}" autocomplete="off" inputmode="${mode}" value="${esc(b[k])}" ${extra || ''} data-bind="ob" data-f="${k}"></label>`;
    const sel = (k, l, list, cur) => `<label class="field">${l}<select id="ob-${k}" data-bind="ob" data-f="${k}">${optList(list, cur)}</select></label>`;
    return `${obTitle('Noch etwas über dich', 'Freiwillig. Damit berechnet die App dein Kalorienziel. Du kannst es auch später im Profil eintragen.')}
      ${o.error ? `<p class="err" role="alert">${esc(o.error)}</p>` : ''}
      <section class="panel">${inp('name', 'Name', 'text', 'maxlength="40" placeholder="Wie sollen wir dich nennen?"')}
        <div class="row2">${inp('weight', 'Gewicht (kg)', 'decimal')}${inp('height', 'Größe (cm)', 'decimal')}</div>
        <div class="row2">${inp('age', 'Alter', 'numeric')}${sel('sex', 'Geschlecht', [['', 'Keine Angabe'], ...SEXES], b.sex)}</div>
        <div class="row2">${sel('activity', 'Dein Alltag', ACTIVITIES, b.activity)}${sel('target', 'Ernährungsziel', NUT_TARGETS, obTarget())}</div></section>
      <div class="ob-preview" aria-live="polite"><span>${svgI('apple', 22)}</span><div id="ob-kcal">${obKcal()}</div></div>`;
  },
  (o) => {
    const p = obPlan(), d = p && p.days[0], g = obGoals(), n = str(o.b.name);
    return `${obTitle(n ? `Alles bereit, ${esc(n)}` : 'Alles bereit')}
      <section class="panel ob-sum">${p ? `<div>${svgI('plan', 24)}<span><strong>${esc(p.name)}</strong><small>${p.days.length} ${p.days.length === 1 ? 'Trainingstag' : 'Trainingstage'}</small></span></div>` : ''}
        ${d ? `<div>${svgI('dumb', 24)}<span><strong>${esc(d.name)}</strong><small class="num">Dein erstes Training, ca. ${obDayMin(d)} min</small></span></div>` : ''}
        <div>${svgI('apple', 24)}<span><strong class="num">${g ? `${fmt(g.kcal, 0)} kcal am Tag` : 'Kalorienziel noch offen'}</strong><small>${g ? pairLabel(NUT_TARGETS, safeTarget(num(o.b.weight), num(o.b.height), obTarget())) : num(o.b.age) < 18 && o.b.age ? 'Berechnet die App erst ab 18' : 'Im Profil jederzeit nachtragen'}</small></span></div></section>
      <p class="small muted">Im ersten Training trägst du deine Gewichte ein. Ab dann schlägt dir die App vor, was du als Nächstes anpeilen kannst.</p>`;
  }
];
const OB_STEPS_HOME = ['Tipp in Safari auf das Teilen-Symbol, bei manchen iPhones erst auf die drei Punkte.', 'Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“.', 'Öffne Satzbuch über das neue Symbol. Dort geht es weiter.'];
/* Begrüßung auf einem neuen Handy: ohne Konto geht es nicht weiter */
function viewGate() {
  const o = S.ui.ob; if (o && o.safari) return viewOnboard();
  return `<div class="ob">${o && o.test ? '<div class="ob-top"><span class="grow"></span><button class="link" type="button" data-act="ob-finish">Test beenden</button></div>' : ''}
    <div class="ob-body"><section class="ob-hero">${figure({ brust: 'hi', schultern: 'hi', bizeps: 'mid', core: 'mid', quads: 'hi' }, false)}
      <h2>Willkommen bei Satzbuch</h2><p class="muted">Dein Trainingsplan, deine Gewichte und deine Ernährung in einer App. Zum Start brauchst du ein Konto und deinen Einladungscode.</p></section></div>
    <div class="ob-foot"><button class="btn primary big" type="button" data-act="ob-account" data-val="signup">Konto erstellen</button><button class="btn big" type="button" data-act="ob-account" data-val="login">Ich habe schon ein Konto</button></div></div>`;
}
function viewOnboard() {
  const o = S.ui.ob; if (o.gate) return viewGate();
  const s = o.step, big = (act, label, val) => `<button class="btn primary big" type="button" data-act="${act}"${val ? ` data-val="${val}"` : ''}>${label}</button>`;
  if (o.safari) return `<div class="ob"><div class="ob-body">${obTitle('Hol dir die App auf den Home-Bildschirm', 'Mach das bitte zuerst. Was du hier in Safari einträgst, ist sonst in der App nicht da.')}
      <ol class="panel ob-home">${OB_STEPS_HOME.map((t) => `<li>${t}</li>`).join('')}</ol></div>
    <div class="ob-foot"><button class="btn big" type="button" data-act="ob-here">Trotzdem hier weitermachen</button></div></div>`;
  const foot = s === 0 ? big('ob-next', 'Los geht’s') + '<button class="btn ghost" type="button" data-act="ob-later">Erst umschauen</button>'
    : s === 6 ? big('ob-next', 'Weiter') + '<button class="btn ghost" type="button" data-act="ob-skip-body">Ohne Körperwerte weiter</button>'
      : s === OB_LAST ? big('ob-finish', 'Erstes Training starten', 'start') + '<button class="btn ghost" type="button" data-act="ob-finish" data-val="look">Erst umschauen</button>'
        : (s < 5 && (s !== 3 || o.f.did) ? obPreview() : '') + big('ob-next', s === 4 ? 'Plan ansehen' : s === 5 ? 'Plan übernehmen' : 'Weiter');
  return `<div class="ob">
    <div class="ob-top">${s ? `<button class="icon-btn" type="button" data-act="ob-back" aria-label="Zurück">${svgI('back', 20)}</button>` : '<span></span>'}
      <div class="ob-bar" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="${OB_LAST}" aria-valuenow="${s}"><i style="width:${Math.round((s / OB_LAST) * 100)}%"></i></div>
      ${o.test ? '<button class="link" type="button" data-act="ob-finish">Test beenden</button>' : s && s < 6 ? '<button class="link" type="button" data-act="ob-later">Später</button>' : '<span></span>'}</div>
    <div class="ob-body">${o.note ? `<p class="copied" role="status">${esc(o.note)}</p>` : ''}${OB_PAGES[s](o)}</div>
    <div class="ob-foot">${foot}</div></div>`;
}
