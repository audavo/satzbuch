/* Satzbuch Einstieg: führt neue Nutzer in wenigen Seiten zu Plan und Kalorienziel.
   Alles liegt bis zum Schluss im Entwurf S.ui.ob und wird erst in obCommit() gespeichert.
   Im Test (ob.test) wird nie gespeichert, damit bestehende Nutzer gefahrlos zuschauen können. */
'use strict';

const OB_KEY = 'satzbuch.einstieg'; // 'fertig' oder der angefangene Entwurf, nur auf diesem Gerät, nicht im Backup
/* Seiten der Reihe nach. Welche Fragen auf einer Seite stehen, sagt planAsks() in fragen.js. Seiten ohne passende Frage fallen weg, zum Beispiel der Ort bei Mobilität. */
const OB_ORDER = ['start', 'ziel', 'ort', 'stand', 'lauf', 'achten', 'zeit', 'plan', 'koerper', 'fertig'], OB_ASK = OB_ORDER.slice(1, 7);
const obPages = (f) => OB_ORDER.filter((id) => !OB_ASK.includes(id) || planAsks(f).some((q) => q.page === id));
const obPos = (page) => OB_ORDER.indexOf(page);
const obRead = () => { try { return localStorage.getItem(OB_KEY); } catch (e) { return null; } };
const obWrite = (v) => { try { localStorage.setItem(OB_KEY, v); } catch (e) { /* storage blocked */ } };
const obEmpty = () => !S.plans.length && !S.workouts.length && !S.active && !S.profile && !S.body.length && !S.nut.goals && !Object.keys(S.nut.days).length && !Object.keys(S.me).length;
/* Safari und die App auf dem Home-Bildschirm speichern auf dem iPhone getrennt: erst hinzufügen, dann ausfüllen */
const inSafariTab = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches);

function obNew(test) {
  return { page: 'start', miss: '', test: !!test, gate: !!test && ACC_ON, note: '', error: null, safari: !test && !ACC_ON && inSafariTab(), // mit Konto kommen die Daten später mit, dann zuerst die App
    f: { type: '', goal: '', level: '', did: '', pause: '', tech: '', days: '3', minutes: '60', equipment: '', gear: [], khMax: '', focus: [], sports: [], run: '', best: '', bestD: '10000', hclass: '', eventAt: '', extra: '', care: [], ab: false, event: '', limits: '', notes: '' },
    b: { name: '', weight: '', height: '', age: '', sex: '', activity: '', target: '' }, plan: null, planKey: '' };
}
/* „Später“ im Einstieg: Der Entwurf bleibt liegen und lässt sich auf der Startseite fortsetzen */
const obLater = () => { try { const d = JSON.parse(obRead() || 'null'); return !!(d && d.later && d.f); } catch (e) { return false; } };
/* Beim Start der App: nur wer noch gar nichts eingetragen hat, bekommt den Einstieg */
function obBoot(resume) {
  const saved = obRead();
  if (saved === 'fertig' || accLost()) return; // accLost: Die Daten kommen gleich aus dem Konto zurück
  if (!obEmpty()) { obWrite('fertig'); return; }
  if (obLater() && !resume) return;
  const o = obNew(false);
  try {
    const d = JSON.parse(saved || 'null');
    if (d && d.f && d.b) {
      Object.assign(o.f, d.f); Object.assign(o.b, d.b);
      o.page = obPages(o.f).includes(d.page) ? d.page : ['start', 'ziel', 'ort', 'stand', 'zeit', 'plan', 'koerper', 'fertig'][d.step] || 'start'; // bis 2.21.0 waren die Seiten nummeriert
      const q = askOpen(o.f); if (q && obPos(q.page) < obPos(o.page)) o.page = q.page; // eine Frage ist inzwischen dazugekommen
      if (o.page !== 'start') o.safari = false;
    }
  } catch (e) { /* Entwurf unlesbar: von vorn */ }
  S.ui.ob = o;
}
function obKeep(later) { const o = S.ui.ob; if (o && !o.test && (o.page !== 'start' || later)) obWrite(JSON.stringify({ page: o.page, f: o.f, b: o.b, later: later ? 1 : undefined })); }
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
const obBody = (f) => f.equipment === 'bodyweight' && (TYPE_EQUIP[f.type] || []).includes('bodyweight'); // Plan ganz ohne Gewichte
const OB_TARGET = { muskel: 'aufbauen', definition: 'abnehmen', abnehmen: 'abnehmen' };
const obTarget = () => S.ui.ob.b.target || OB_TARGET[S.ui.ob.f.goal] || 'halten';
/* Alltag: solange nichts gewählt ist, nach den Trainings pro Woche */
const obActivity = () => S.ui.ob.b.activity || activityFor((S.ui.ob.f.type === 'mobility' ? 0 : +S.ui.ob.f.days || 0) + (+S.ui.ob.f.extra || 0));
function obGoals() {
  const b = S.ui.ob.b, w = num(b.weight), h = heightCm(b.height), age = num(b.age);
  return w && h && age && b.sex && !obBodyError() ? calcGoals(w, h, age, b.sex, obActivity(), obTarget(), S.ui.ob.f.care) : null;
}
function obNote() {
  const b = S.ui.ob.b, w = num(b.weight), h = heightCm(b.height), age = num(b.age);
  return w && h && age && b.sex && !obBodyError() ? goalNote(w, h, age, b.sex, obActivity(), obTarget(), S.ui.ob.f.care) : '';
}
function obBodyError() {
  return bodyCheck(S.ui.ob.b);
}
/* Am Ende alles auf einmal speichern */
function obCommit() {
  const o = S.ui.ob, p = obPlan(), b = o.b, g = obGoals(), w = num(b.weight), age = num(b.age) != null ? num(b.age) : num(o.f.age), height = heightCm(b.height);
  Object.assign(S.form, clone(o.f)); delete S.form.age; // das Alter steht im Profil und wächst dort mit
  S.profile = profileFrom(S.form);
  if (g) setGoals(Object.assign(g, { body: { weight: w, height, age: Math.floor(age), sex: b.sex, activity: obActivity(), target: safeTarget(w, height, obTarget(), o.f.care) } }));
  setMe({ name: str(b.name).slice(0, 40), sex: b.sex || '', age: age == null ? null : Math.floor(age), height, target: g ? undefined : obTarget() });
  if (w) { S.body.push({ id: uid(), at: new Date().setHours(12, 0, 0, 0), weight: Math.round(w * 10) / 10 }); sortBody(); }
  if (p) { p.createdAt = Date.now(); addPlan(p); }
  save();
  return p;
}

function obAct(a, ds) {
  if (a === 'ob-test') { S.ui.data = null; renderData(); S.ui.exs = null; S.ui.ob = obNew(true); render(); window.scrollTo(0, 0); return; }
  const o = S.ui.ob;
  if (a === 'ob-account') {
    if (o && o.test) { o.gate = false; o.note = 'Hier legt man sein Konto an. Im Test geht es gleich weiter.'; render(); window.scrollTo(0, 0); focusTop(); return; }
    S.ui.ob = null; accMode(ds.val); go('konto'); return;
  }
  if (a === 'ob-resume') { obBoot(true); if (S.ui.ob) go('start'); else { S.ui.tab = 'new'; go('erstellen'); } return; }
  if (!o) return;
  o.note = ''; o.error = null; o.miss = '';
  const step = (n) => { const l = obPages(o.f), i = l.indexOf(o.page) + n; if (i >= 0 && i < l.length) o.page = l[i]; };
  const show = () => { obKeep(); render(); window.scrollTo(0, 0); focusTop(); };
  switch (a) {
    case 'ob-here': o.safari = false; show(); break;
    case 'ob-set': {
      askSet(o.f, ds.k, ds.val); obKeep(); render();
      const el = app.querySelector(`[data-act="ob-set"][data-k="${ds.k}"][data-val="${CSS.escape(ds.val)}"]`); focusTo(el);
      const l = obShown(o.f, o.page), i = l.findIndex((q) => q.k === ds.k), next = l[i].multi ? null : l[i + 1]; if (next) obSee(next.k);
      break;
    }
    case 'ob-fit': { fitInstead(o.f); const q = askOpen(o.f); if (q) o.page = q.page; show(); break; }
    case 'ob-back': step(-1); show(); break;
    case 'ob-next': {
      const q = OB_ASK.includes(o.page) && askOpen(o.f, o.page); if (q) { o.miss = q.k; render(); obSee(q.k); break; }
      if (o.page === 'koerper' && obBodyError()) { o.error = obBodyError(); show(); break; }
      step(1); if (o.page === 'koerper' && !str(o.b.age)) o.b.age = str(o.f.age); show(); break;
    }
    case 'ob-skip-body': if (num(o.b.age) != null && num(o.b.age) < AGE_MIN) { o.error = obBodyError(); show(); break; } Object.assign(o.b, { weight: '', height: '', age: '', sex: '' }); step(1); show(); break;
    case 'ob-later': if (o.test || o.page === 'start') { obEnd('start'); break; } obKeep(true); S.ui.ob = null; S.ui.flash = 'Deine Antworten sind gemerkt. Du kannst jederzeit weitermachen.'; go('start'); break;
    case 'ob-import': case 'ob-backup':
      if (o.test) { o.note = 'Das geht nur im echten Einstieg. Im Test bleibt deine App unverändert.'; render(); break; }
      if (a === 'ob-import') { S.ui.tab = 'import'; obEnd('erstellen'); } else { S.ui.data = { msg: null, err: false, pending: null, at: 'backup' }; renderData(); }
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
  o.b[key] = v; if (key === 'age' && str(o.f.age)) o.f.age = v; // eine Person, ein Alter
  obKeep();
  const er = document.getElementById('ob-err'); if (er) { er.remove(); o.error = null; }
  const el = document.getElementById('ob-kcal'); if (el) el.innerHTML = obKcal();
}
/* Eingabefelder zu den Planfragen, zum Beispiel Bestzeit und Termin */
function obAskBind(key, v, left) { const o = S.ui.ob; if (!o) return; o.f[key] = v; obKeep(); if (left || !askBad(planAsks(o.f).find((q) => q.k === (key === 'bestD' ? 'best' : key)) || {}, o.f)) askCheck(o.f, key); }
/* Eine Frage ins Bild holen, mit Platz für den Knopf unten */
function obSee(k) { requestAnimationFrame(() => { const el = app.querySelector(`[data-q="${k}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }

/* ---------- Seiten ---------- */
const obCards = (k, list, cur, cls) => `<div class="ob-cards ${cls || ''}" role="group">${list.map((x) => `<button class="ob-card" type="button" aria-pressed="${Array.isArray(cur) ? cur.includes(x.id) : cur === x.id}" data-act="ob-set" data-k="${k}" data-val="${esc(x.id)}"><span><strong>${esc(x.label)}</strong>${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</span><i aria-hidden="true">${svgI('check', 16)}</i></button>`).join('')}</div>`;
const obPills = (k, list, cur, label) => `<div class="ob-pills" role="group" aria-label="${esc(label)}">${list.map((x) => `<button type="button" aria-pressed="${cur === x.id}" data-act="ob-set" data-k="${k}" data-val="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>`;
const obTitle = (t, sub) => `<header class="ob-title"><h2>${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</header>`;
const obDayMin = (d) => dayMinutes(d.exercises.map((ex) => ({ ex, sets: ex.sets })));
/* Weniger als 4 Sätze pro Woche für einen großen Muskel gelten als zu wenig, um sicher voranzukommen */
function obThin(p) {
  if (!['bodybuilding', 'kraft'].includes(p.type)) return false;
  const sets = {};
  p.days.forEach((d) => d.exercises.forEach((e) => Object.entries(loadOf(e.name)).forEach(([m, v]) => { sets[m] = (sets[m] || 0) + v * e.sets; })));
  return ['brust', 'ruecken', 'quads'].some((m) => (sets[m] || 0) < 4);
}
function obKcal() {
  const g = obGoals(), note = obNote(), txt = note ? `<small>${esc(note)}</small>` : '';
  return g ? `<strong class="num">${fmt(g.kcal, 0)} kcal am Tag</strong><small class="num">Eiweiß ${fmt(g.protein, 0)} g · Kohlenhydrate ${fmt(g.carbs, 0)} g · Fett ${fmt(g.fat, 0)} g</small>${txt}` : note ? `<strong>Dein Kalorienziel</strong>${txt}`
    : '<strong>Dein Kalorienziel</strong><small>Erscheint hier, sobald Gewicht, Größe, Alter und Geschlecht drinstehen.</small>';
}
/* Der Plan wächst mit: kleine Vorschau über dem Weiter-Knopf */
function obPreview() {
  const p = obPlan(); if (!p) return '';
  return `<div class="ob-preview" aria-live="polite"><span>${svgI('plan', 22)}</span><div><strong>${esc(p.name)}</strong><small>${esc(p.days.map((d) => d.name).join(' · '))}</small></div></div>`;
}
/* Fragen einer Seite: alles bis zur ersten offenen, die nächste erscheint nach der Antwort */
function obShown(f, page) { const l = planAsks(f).filter((q) => q.page === page), i = l.findIndex((q) => !askDone(q, f)); return i < 0 ? l : l.slice(0, i + 1); }
function obQuestions(o) {
  const f = o.f, l = obShown(f, o.page), note = (t) => (t ? `<p class="note">${esc(t)}</p>` : '');
  return l.map((q, i) => {
    const body = q.kind ? askInput(q, f, 'obf') : q.pill ? obPills(q.k, q.list, f[q.k], q.ask) : obCards(q.k, q.list, f[q.k], q.two ? 'two' : '');
    return `<div class="ob-q" data-q="${q.k}">${i ? `<h3>${esc(q.ask)}</h3>${q.sub ? `<p class="small muted">${esc(q.sub)}</p>` : ''}` : obTitle(esc(q.ask), q.sub ? esc(q.sub) : '')}${o.miss === q.k && !q.kind ? `<p class="err" role="alert">${esc(askMiss(q, f))}</p>` : ''}${body}${q.k === 'type' ? `<p class="small">${termBtn('trainingsarten', 'Welche passt zu mir?')}</p>` : q.k === 'days' ? note(daysNote(f)) : q.k === 'care' ? `${careStopBox(f, 'ob-fit')}<p class="small muted">${HEALTH_HINT}</p>` : ''}</div>`;
  }).join('') + (o.page === 'stand' && f.did && !askOpen(f, 'stand') ? note(levelNote(f)) : '');
}
const OB_PAGES = {
  start: () => `<section class="ob-hero">${figure({ brust: 'hi', schultern: 'hi', bizeps: 'mid', core: 'mid', quads: 'hi' }, false)}
      <h2>In einer Minute zu deinem Plan</h2><p class="muted">${ACC ? 'Dein Konto steht. ' : ''}Ein paar kurze Fragen, dann ist dein Trainingsplan fertig.${ACC_ON ? '' : ' Alles bleibt auf deinem Gerät.'}</p></section>
    <section class="panel links"><button class="row-link" type="button" data-act="ob-import">${svgI('plan', 24)}<strong>Ich habe schon einen Plan</strong>${svgI('chev', 16)}</button>
      <button class="row-link" type="button" data-act="ob-backup">${svgI('set', 24)}<strong>Backup laden</strong>${svgI('chev', 16)}</button></section>
    <p class="small muted">Ein Backup ist die Datei, die du in Satzbuch unter „Einstellungen und Backup“ gespeichert hast.</p>`,
  plan: (o) => {
    const p = obPlan(); if (!p) return `${obTitle('Das hat nicht geklappt', 'Geh einen Schritt zurück und ändere eine Angabe.')}`;
    return `${obTitle('Dein Plan ist fertig', esc(`${p.name}${/\d (Einheit|Tag)/.test(p.name) ? '' : `, ${nOf(p.days.length, 'Tag', 'Tage')}`}. Tipp auf einen Tag für die Übungen.`))}
      ${p.days.map((d, i) => `<details class="panel ob-day"${i ? '' : ' open'}><summary><span><strong>${brk(d.name)}</strong><small class="num">${nOf(d.exercises.length, 'Übung', 'Übungen')} · etwa ${obDayMin(d)} min</small></span>${svgI('chev', 18)}</summary>
        <div class="ob-day-in"><ul>${d.exercises.map((ex) => `<li><span>${esc(ex.name)}</span>${wordLine(ex.name, true)}<small class="num">${ex.sets} × ${esc(rangeTxt(ex.reps))}</small></li>`).join('')}</ul>${muscleFigure(d)}</div></details>`).join('')}
      ${planHints(o.f, p, true).map((t) => `<p class="small muted">${esc(t)}</p>`).join('')}
      <p class="small muted">Jede Übung kannst du später tauschen, zum Beispiel bei Beschwerden.</p>`;
  },
  koerper: (o) => {
    const b = o.b, inp = (k, l, mode, extra) => `<label class="field">${l}<input id="ob-${k}" autocomplete="off" inputmode="${mode}" value="${esc(b[k])}" ${extra || ''} data-bind="ob" data-f="${k}"></label>`;
    const sel = (k, l, list, cur) => `<label class="field">${l}<select id="ob-${k}" data-bind="ob" data-f="${k}">${optList(list, cur)}</select></label>`;
    return `${obTitle('Noch etwas über dich', 'Freiwillig. Damit berechnet die App dein Kalorienziel. Du kannst es auch später im Profil eintragen.')}
      <section class="panel">${inp('name', 'Name', 'text', 'maxlength="40" placeholder="Wie sollen wir dich nennen?"')}
        <div class="row2">${inp('weight', 'Gewicht (kg)', 'decimal')}${inp('height', 'Größe (cm)', 'decimal')}</div>
        <div class="row2">${inp('age', 'Alter', 'numeric')}${sel('sex', 'Geschlecht', [['', 'Keine Angabe'], ...SEXES], b.sex)}</div>
        ${sel('activity', 'Dein Alltag mit allem Sport', ACT_LONG, obActivity())}${sel('target', 'Ernährungsziel', NUT_TARGETS, obTarget())}</section>
      <div class="ob-preview" aria-live="polite"><span>${svgI('apple', 22)}</span><div id="ob-kcal">${obKcal()}</div></div>`;
  },
  fertig: (o) => {
    const p = obPlan(), d = p && p.days[0], g = obGoals(), n = str(o.b.name);
    return `${obTitle(n ? `Alles bereit, ${esc(n)}` : 'Alles bereit')}
      <section class="panel ob-sum">${p ? `<div>${svgI('plan', 24)}<span><strong>${brk(p.name)}</strong><small>${p.days.length} ${p.days.length === 1 ? 'Trainingstag' : 'Trainingstage'}</small></span></div>` : ''}
        ${d ? `<div>${svgI('dumb', 24)}<span><strong>${esc(d.name)}</strong><small class="num">Dein erstes Training, etwa ${obDayMin(d)} min</small></span></div>` : ''}
        <div>${svgI('apple', 24)}<span><strong class="num">${g ? `${fmt(g.kcal, 0)} kcal am Tag` : isPreg(o.f.care) ? 'Kein Kalorienziel' : 'Kalorienziel noch offen'}</strong><small>${g ? pairLabel(NUT_TARGETS, safeTarget(num(o.b.weight), heightCm(o.b.height), obTarget(), o.f.care)) : num(o.b.age) < 18 && o.b.age ? 'Berechnet die App erst ab 18' : isPreg(o.f.care) ? 'In der Schwangerschaft und beim Stillen brauchst du mehr Energie' : 'Im Profil jederzeit nachtragen'}</small></span></div></section>
      <p class="small muted">${{ ausdauer: 'Nach jeder Einheit trägst du Strecke und Zeit ein. So siehst du, wie du dich entwickelst.', mobility: 'Im Training hakst du ab, was du gemacht hast. Die App merkt sich deine Zeiten.' }[o.f.type] || `Im ersten Training trägst du ${obBody(o.f) ? 'ein, wie viele Wiederholungen du schaffst' : 'deine Gewichte ein'}. Ab dann schlägt dir die App vor, was du als Nächstes schaffen kannst.`}</p>`;
  }
};
const OB_STEPS_HOME = ['Tipp in Safari auf das Teilen-Symbol, bei manchen iPhones erst auf die drei Punkte.', 'Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“.', 'Öffne Satzbuch über das neue Symbol. Dort geht es weiter.'];
/* Auf den Home-Bildschirm: Seite im Profil und Hinweis nach den ersten Trainings */
const asApp = () => !!navigator.standalone || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
let installEv = null; // Android und Computer: Der Browser bietet das Installieren selbst an
window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installEv = ev; if (S.view === 'installieren') render(); });
const HOME_KEY = 'satzbuch.homehinweis';
function homeHint() {
  if (asApp() || accFlag(HOME_KEY) || !S.workouts.length || S.active || !/Android|iPhone|iPad|iPod/.test(navigator.userAgent)) return '';
  return `<section class="panel acc-note"><strong>Satzbuch als App</strong><p class="small muted">Leg dir Satzbuch auf den Home-Bildschirm. Dann öffnet es sich ohne Browserleiste${PUSH_ON ? ' und kann dir Bescheid geben, wenn deine Pause vorbei ist' : ' und läuft im Studio auch ohne Netz'}.</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="go" data-to="installieren">So geht’s</button><button class="btn" type="button" data-act="home-hint-off">Nicht jetzt</button></div></section>`;
}
function viewInstall() {
  // Auf dem iPhone hat die App vom Home-Bildschirm einen eigenen Speicher, ohne Konto wäre sie dort leer
  const login = !ACC_ON ? '' : ACC ? '<p class="small">Beim ersten Öffnen meldest du dich dort einmal mit E-Mail und Passwort an. Danach sind alle deine Daten da.</p>'
    : isIphone() ? '<p class="small"><strong>Leg dir vorher ein Konto an.</strong> Auf dem iPhone fängt die App auf dem Home-Bildschirm leer an. Deine Daten kommen nur über das Konto mit.</p><button class="btn" type="button" data-act="go" data-to="konto">Zum Konto</button>' : '';
  if (asApp()) return '<section class="panel"><h3>Schon erledigt</h3><p class="small">Du benutzt Satzbuch gerade als App vom Home-Bildschirm.</p></section>';
  const steps = isIphone() ? OB_STEPS_HOME.slice(0, 2).concat('Öffne Satzbuch ab jetzt über das neue Symbol.') : ['Öffne das Menü deines Browsers, meistens die drei Punkte oben rechts.', 'Wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Öffne Satzbuch ab jetzt über das neue Symbol.'];
  return `<section class="panel"><h3>${isIphone() ? 'So geht’s auf dem iPhone' : 'So geht’s'}</h3>${installEv ? '<button class="btn primary big" type="button" data-act="install-now">Jetzt installieren</button><p class="small muted">Klappt das nicht, geht es auch von Hand:</p>' : ''}
      <ol class="ob-home">${steps.map((t) => `<li>${t}</li>`).join('')}</ol>${login}</section>
    <section class="panel"><h3>Was du davon hast</h3><p class="small">Satzbuch startet ohne Browserleiste${PUSH_ON ? ', läuft im Studio auch ohne Netz und kann dir Bescheid geben, wenn deine Pause vorbei ist.' + (isIphone() ? ' Mitteilungen erlaubt das iPhone nur Apps vom Home-Bildschirm.' : '') : ' und läuft im Studio auch ohne Netz.'}</p></section>`;
}
/* Begrüßung auf einem neuen Handy: ohne Konto geht es nicht weiter */
function viewGate() {
  const o = S.ui.ob; if (o && o.safari) return viewOnboard();
  const out = !(o && o.test) && accFlag(OUT_KEY), btn = (val, label, main) => `<button class="btn${main ? ' primary' : ''} big" type="button" data-act="ob-account" data-val="${val}">${label}</button>`;
  return `<div class="ob">${o && o.test ? '<div class="ob-top"><span class="grow"></span><button class="link" type="button" data-act="ob-finish">Test beenden</button></div>' : ''}
    <div class="ob-body"><section class="ob-hero">${figure({ brust: 'hi', schultern: 'hi', bizeps: 'mid', core: 'mid', quads: 'hi' }, false)}
      ${out ? '<h2>Du bist abgemeldet</h2><p class="muted">Deine Daten sind sicher in deinem Konto. Nach dem Anmelden ist alles wieder da.</p>'
    : '<h2>Willkommen bei Satzbuch</h2><p class="muted">Dein Trainingsplan, deine Gewichte und deine Ernährung in einer App. Zum Start brauchst du ein Konto und deinen Einladungscode.</p>'}</section></div>
    <div class="ob-foot">${out ? `${btn('login', 'Anmelden', true)}${btn('signup', 'Neues Konto erstellen')}` : `${btn('signup', 'Konto erstellen', true)}${btn('login', 'Ich habe schon ein Konto')}`}${legalLinks()}</div></div>`;
}
function viewOnboard() {
  const o = S.ui.ob; if (o.gate) return viewGate();
  const s = o.page, last = OB_ORDER.length - 1, big = (act, label, val) => `<button class="btn primary big" type="button" data-act="${act}"${val ? ` data-val="${val}"` : ''}>${label}</button>`;
  if (o.safari) return `<div class="ob"><div class="ob-body">${obTitle('Hol dir die App auf den Home-Bildschirm', 'Mach das bitte zuerst. Was du hier in Safari einträgst, ist sonst in der App nicht da.')}
      <ol class="panel ob-home">${OB_STEPS_HOME.map((t) => `<li>${t}</li>`).join('')}</ol></div>
    <div class="ob-foot"><button class="btn big" type="button" data-act="ob-here">Trotzdem hier weitermachen</button></div></div>`;
  const foot = s === 'start' ? big('ob-next', 'Los geht’s') + '<button class="btn ghost" type="button" data-act="ob-later">Erst umschauen</button>'
    : s === 'koerper' ? big('ob-next', 'Weiter') + '<button class="btn ghost" type="button" data-act="ob-skip-body">Ohne Körperwerte weiter</button>'
      : s === 'fertig' ? big('ob-finish', 'Erstes Training starten', 'start') + '<button class="btn ghost" type="button" data-act="ob-finish" data-val="look">Erst umschauen</button>'
        : (OB_ASK.includes(s) && !askOpen(o.f) ? obPreview() : '') + big('ob-next', s === 'zeit' ? 'Plan ansehen' : s === 'plan' ? 'Plan übernehmen' : 'Weiter');
  return `<div class="ob">
    <div class="ob-top">${s !== 'start' ? `<button class="icon-btn" type="button" data-act="ob-back" aria-label="Zurück">${svgI('back', 20)}</button>` : '<span></span>'}
      <div class="ob-bar" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="${last}" aria-valuenow="${obPos(s)}"><i style="width:${Math.round((obPos(s) / last) * 100)}%"></i></div>
      ${o.test ? '<button class="link" type="button" data-act="ob-finish">Test beenden</button>' : s !== 'start' && obPos(s) < obPos('koerper') ? '<button class="link" type="button" data-act="ob-later">Später</button>' : '<span></span>'}</div>
    <div class="ob-body">${o.note ? `<p class="copied" role="status">${esc(o.note)}</p>` : ''}${o.error ? `<p class="err" id="ob-err" role="alert">${esc(o.error)}</p>` : ''}${OB_ASK.includes(s) ? obQuestions(o) : OB_PAGES[s](o)}</div>
    <div class="ob-foot">${foot}</div></div>`;
}
