/* Satzbuch push: Benachrichtigungen aufs Handy. Im Hintergrund schläft die App, deshalb schickt sie der Server
   (server/schema_push.sql, server/functions/push). Einrichten: server/ANLEITUNG.md, Abschnitt „Benachrichtigungen“.
   Die Einstellungen gehören zu diesem Gerät. Sie stehen in satzbuch.push, nicht in den Daten, im Konto oder im Backup. */
'use strict';

const PUSH_ON = ACC_ON && !!SERVER.push, PUSH_KEY = 'satzbuch.push';
let PUSH = { on: false, asked: false, pause: true, list: {} }; // dazu ep, dh, sec (Adresse und Schlüssel dieses Geräts), key, sent, sentAt
try { Object.assign(PUSH, JSON.parse(localStorage.getItem(PUSH_KEY) || '{}')); } catch (e) { /* storage blocked */ }
function pushWrite() { try { localStorage.setItem(PUSH_KEY, JSON.stringify(PUSH)); } catch (e) { /* storage blocked */ } }

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], WD_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
/* Erinnerungen. done: heute schon erledigt, dann fällt sie für heute aus */
const PUSH_KINDS = [
  { k: 'training', name: 'Training', hint: 'Fällt aus, wenn du an dem Tag schon trainiert hast.', title: 'Heute ist Training', view: 'training', start: pushGuess,
    text: () => { const p = curPlan(), d = p && nextDay(p); return d ? `Als Nächstes: ${d.name}.` : 'Zeit für dein Training.'; }, done: (t) => !!S.active || S.workouts.some((w) => dayKey(w.startedAt) === t) },
  { k: 'wiegen', name: 'Wiegen', hint: 'Am besten morgens nach dem Aufstehen, vor dem Frühstück.', title: 'Kurz auf die Waage', view: 'koerper', start: () => ({ days: [1], at: '07:00' }),
    text: () => 'Am besten vor dem Frühstück.', done: (t) => S.body.some((b) => b.weight != null && dayKey(b.at) === t) },
  { k: 'essen', name: 'Essen eintragen', hint: 'Fällt aus, wenn du dein Abendessen schon eingetragen hast.', title: 'Schon alles eingetragen?', view: 'ernaehrung', start: () => ({ days: [1, 2, 3, 4, 5, 6, 7], at: '20:30' }),
    text: () => 'Trag dein Essen von heute ein, solange du es noch weißt.', done: (t) => ((S.nut.days[t] || {}).entries || []).some((e) => e.meal === 'abend') }
];
/* Vorschlag für Tage und Uhrzeit: so, wie du zuletzt trainiert hast, sonst nach der Zahl der Trainingstage im Plan */
function pushGuess() {
  const p = curPlan(), n = Math.max(1, Math.min(7, (p && weekCount(p).of) || 3)), w = S.workouts.filter((x) => x.startedAt > Date.now() - 42 * DAY), hits = {};
  if (w.length < 6) return { days: [[1], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 7]][n - 1], at: '17:00' };
  w.forEach((x) => { const d = new Date(x.startedAt).getDay() || 7; hits[d] = (hits[d] || 0) + 1; });
  const min = w.map((x) => new Date(x.startedAt)).map((d) => d.getHours() * 60 + d.getMinutes()).sort((a, b) => a - b)[w.length >> 1], t = Math.max(300, Math.floor((min - 60) / 15) * 15), two = (x) => String(x).padStart(2, '0');
  return { days: Object.keys(hits).map(Number).sort((a, b) => hits[b] - hits[a]).slice(0, n).sort((a, b) => a - b), at: `${two(Math.floor(t / 60))}:${two(t % 60)}` };
}

/* ---------- Einschalten und ausschalten ---------- */
const pushApi = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/* Warum es hier nicht geht. Leer = es geht */
const pushBlock = () => (!ACC || ACC.expired ? 'konto' : isIphone() && !asApp() ? 'home' : !pushApi() ? 'alt' : Notification.permission === 'denied' ? 'nein' : '');
const pushReg = () => Promise.race([navigator.serviceWorker.ready, new Promise((ok, no) => setTimeout(() => no({ text: 'Lade die App einmal neu und versuch es noch einmal.' }), 8000))]);
const pushClean = (s) => str(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pushSubscribe() {
  const key = await srvMe('/rest/v1/rpc/push_key', { body: {} });
  if (!key) throw { text: 'Der Server kann gerade keine Benachrichtigungen schicken. Versuch es später noch einmal.' };
  const reg = await pushReg(); let sub = await reg.pushManager.getSubscription();
  if (sub && PUSH.key !== key) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) });
  const j = sub.toJSON();
  if (PUSH.ep && PUSH.ep !== j.endpoint) srvMe('/rest/v1/rpc/push_off', { body: { p_endpoint: PUSH.ep } }).catch(() => {}); // sonst käme jede Nachricht doppelt
  Object.assign(PUSH, { key, ep: j.endpoint, dh: pushClean(j.keys.p256dh), sec: pushClean(j.keys.auth) });
}
async function pushStart() {
  const u = S.ui.push = { busy: true };
  try {
    const ask = Notification.requestPermission(); render(); // die Frage muss direkt aus dem Tipp kommen, sonst zeigt das iPhone sie nicht
    if (await ask !== 'granted') throw { text: Notification.permission === 'denied' ? '' : 'Ohne deine Erlaubnis kann dein Handy nichts anzeigen.' };
    await pushSubscribe(); PUSH.on = true; await pushSync(true);
    PUSH.asked = true; pushWrite(); u.ok = true;
  } catch (e) { PUSH.on = false; u.err = e && e.text !== undefined ? e.text : e && (e.net || e.status) ? accError(e) : 'Das hat auf diesem Gerät nicht geklappt. Lade die App neu und versuch es noch einmal.'; }
  u.busy = false; render();
}
/* Adresse auf dem Server und beim Push-Dienst löschen. Welche Erinnerungen gewählt waren, bleibt gemerkt */
async function pushOff() {
  if (!PUSH.on && !PUSH.ep) return;
  const ep = PUSH.ep, jobs = [];
  Object.assign(PUSH, { on: false, ep: '', dh: '', sec: '', key: '', sent: '' }); pushWrite(); pushJob = 0;
  if (ep && ACC) jobs.push(srvMe('/rest/v1/rpc/push_off', { body: { p_endpoint: ep } }));
  if (pushApi()) jobs.push(navigator.serviceWorker.getRegistration().then((r) => r && r.pushManager.getSubscription()).then((s) => s && s.unsubscribe()));
  await Promise.race([Promise.allSettled(jobs), new Promise((ok) => setTimeout(ok, 5000))]);
}
/* Beim Start: Das Handy vergibt manchmal eine neue Adresse, und die Erlaubnis kann inzwischen weg sein */
async function pushBoot() {
  if (!PUSH_ON || !PUSH.on || !ACC || ACC.expired) return;
  if (!pushApi() || Notification.permission !== 'granted') { pushOff(); return; }
  try { await pushSubscribe(); pushWrite(); await pushSync(); } catch (e) { /* offline: tick() versucht es weiter */ }
}

/* ---------- Was der Server wissen muss ---------- */
function pushList() {
  const t = dayKey(Date.now());
  return PUSH_KINDS.filter((x) => { const r = PUSH.list[x.k]; return r && r.on && r.days.length; })
    .map((x) => ({ kind: x.k, days: PUSH.list[x.k].days, at: PUSH.list[x.k].at, title: x.title, body: x.text(), view: x.view, skip: x.done(t) ? t : null }));
}
let pushSyncing = null, pushErr = '', pushNext = 0;
function pushSync(force) {
  if (!PUSH.on || !PUSH.ep || !ACC || ACC.expired) return Promise.resolve();
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* dann gilt Berlin */ }
  const list = pushList(), sent = JSON.stringify([PUSH.ep, ACC.uid, tz, list]);
  if (!force && sent === PUSH.sent && Date.now() - PUSH.sentAt < DAY) return Promise.resolve();
  if (pushSyncing) return pushSyncing;
  const was = pushErr;
  return pushSyncing = srvMe('/rest/v1/rpc/push_save', { body: { p_endpoint: PUSH.ep, p_dh: PUSH.dh, p_secret: PUSH.sec, p_tz: tz, p_list: list } })
    .then((r) => { if (r !== 'ok') throw { text: 'Dein Handy hat eine Adresse gemeldet, die der Server nicht kennt.' }; PUSH.sent = sent; PUSH.sentAt = Date.now(); pushWrite(); pushErr = ''; })
    .catch((e) => { pushErr = e && e.net ? 'Gerade keine Verbindung. Deine Änderung wird gespeichert, sobald du online bist.' : accError(e); throw e; })
    .finally(() => { pushSyncing = null; if (was !== pushErr && S.view === 'mitteilungen' && !S.ui.push) render(); });
}
/* Pausenende: Der Auftrag geht sofort mit dem Abhaken raus, denn oft wird das Handy gleich danach gesperrt.
   Ist die App am Ende der Pause offen, nimmt sie ihn kurz vorher zurück und piept selbst. */
let pushJob = 0, pushText = '', pushBusy = false, pushWait = 0; // Ende der Pause und Übung, die beim Server stehen
function pushRest() {
  if (!PUSH.on || !ACC || ACC.expired || pushBusy || Date.now() < pushWait) return;
  const now = Date.now(), end = PUSH.pause && restT && !restT.over && !restT.hold ? restT.end : 0, left = end - now;
  const want = left > (document.visibilityState === 'visible' ? 6000 : pushJob === end ? 0 : 3000) ? end : 0; // gesperrt bleibt ein Auftrag bis zum Schluss stehen
  const text = want ? `Weiter mit ${restT.label}.` : '';
  if (want === pushJob && (!want || text === pushText)) return;
  if (!want && pushJob <= now + 500) { pushJob = 0; return; } // ist schon unterwegs
  pushBusy = true;
  srvMe('/rest/v1/rpc/push_rest', { keep: true, body: { p_endpoint: PUSH.ep, p_sec: want ? Math.round(left / 1000) : 0, p_body: text } })
    .then((r) => { pushJob = want; pushText = text; if (r === 'gone') { pushJob = 0; pushWait = Date.now() + 3000; pushSync(true).catch(() => {}); } }, () => { pushWait = Date.now() + 4000; })
    .finally(() => { pushBusy = false; });
}
function pushTick() {
  if (!PUSH.on) return;
  pushRest();
  if (Date.now() < pushNext || document.visibilityState !== 'visible') return;
  pushNext = Date.now() + 5000; pushSync().catch(() => { pushNext = Date.now() + 30000; });
}
document.addEventListener('visibilitychange', () => {
  if (!PUSH.on) return;
  pushRest();
  // Wieder in der App: die Nachricht über die Pause hat sich erledigt
  if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r && r.getNotifications && r.getNotifications({ tag: 'pause' })).then((l) => (l || []).forEach((n) => n.close())).catch(() => {});
});
/* Auf eine Nachricht getippt: die passende Seite öffnen, bei laufendem Training die aktuelle Übung */
function pushOpen(view) {
  if (accGate() || S.ui.ob || !VIEWS[view]) return;
  if (view === 'training' && S.active) { goCurrentEx(); return; }
  while (winOpen() && closeLayer()); go(view);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (ev) => { if (booted && ev.data && ev.data.type === 'oeffnen') pushOpen(ev.data.view); });

/* ---------- Seite und Hinweis ---------- */
function pushAct(a, ds) {
  const r = PUSH.list[ds.k];
  switch (a) {
    case 'push-on': pushStart(); return;
    case 'push-no': PUSH.asked = true; S.ui.push = null; break;
    case 'push-off': S.ui.push = null; pushOff(); break;
    case 'push-pause': PUSH.pause = !PUSH.pause; pushRest(); break;
    case 'push-kind': PUSH.list[ds.k] = r ? Object.assign(r, { on: !r.on }) : Object.assign({ on: true }, PUSH_KINDS.find((x) => x.k === ds.k).start()); if (!PUSH.list[ds.k].days.length) PUSH.list[ds.k].days = [1]; break;
    case 'push-day': { const d = +ds.d; r.days = r.days.includes(d) ? r.days.filter((x) => x !== d) : r.days.concat(d).sort((x, y) => x - y); if (!r.days.length) r.on = false; break; }
    case 'push-test':
      S.ui.push = { note: 'Kommt in etwa 10 Sekunden. Sperr dein Handy, dann siehst du sie so wie im Training.' };
      srvMe('/rest/v1/rpc/push_rest', { body: { p_endpoint: PUSH.ep, p_sec: 8, p_body: 'So meldet sich Satzbuch bei dir.', p_title: 'Es klappt' } }).then((x) => { if (x === 'gone') return pushSync(true).then(() => { throw { text: 'Bitte tipp noch einmal.' }; }); }).catch((e) => { S.ui.push = { err: accError(e) }; render(); });
      break;
  }
  pushWrite(); if (a !== 'push-off') pushSync().catch(() => {}); render();
}
function pushBind(k, v) { const r = PUSH.list[k]; if (!r || !/^\d\d:\d\d$/.test(v)) return; r.at = v; pushWrite(); }
const pushSwitch = (on, act, k, label) => `<button class="switch" type="button" role="switch" aria-checked="${!!on}" aria-label="${label}" data-act="${act}"${k ? ` data-k="${k}"` : ''}><i></i></button>`;
const pushRow = (name, hint, sw, more) => `<div class="push-row"><div class="push-head"><div><strong>${name}</strong><p class="small muted">${hint}</p></div>${sw}</div>${more || ''}</div>`;
const pushWhy = () => ({
  konto: ['Dafür brauchst du ein Konto, denn unser Server schickt dir die Nachrichten.', '<button class="btn primary" type="button" data-act="go" data-to="konto">Anmelden</button>'],
  home: ['Das iPhone erlaubt Mitteilungen nur für Apps auf dem Home-Bildschirm. Leg Satzbuch dort ab und öffne es über das neue Symbol.', '<button class="btn primary" type="button" data-act="go" data-to="installieren">So geht’s</button>'],
  alt: [isIphone() ? 'Dafür braucht dein iPhone mindestens iOS 16.4. Du findest das Update unter Einstellungen → Allgemein → Softwareupdate.' : 'Dieser Browser kann keine Benachrichtigungen empfangen.', ''],
  nein: [isIphone() ? 'Dein iPhone lässt gerade keine Mitteilungen von Satzbuch zu. So änderst du das: Einstellungen → Mitteilungen → Satzbuch → „Mitteilungen erlauben“. Danach kommst du hierher zurück.' : 'Dein Handy lässt gerade keine Benachrichtigungen von Satzbuch zu. Halte das Satzbuch-Symbol lange gedrückt, öffne die App-Info und schalte sie dort ein. Danach kommst du hierher zurück.', '']
})[pushBlock()];
function viewPush() {
  const why = pushWhy(), u = S.ui.push || {}, err = u.err || pushErr;
  if (why) return `<section class="panel"><h3>Gerade nicht möglich</h3><p class="small">${why[0]}</p>${why[1]}</section>`;
  if (!PUSH.on) return `<section class="panel"><h3>Dein Handy sagt Bescheid</h3><p class="small">Wenn deine Pause vorbei ist, auch wenn das Handy gesperrt in der Tasche steckt. Auf Wunsch erinnert es dich auch ans Training, ans Wiegen oder ans Essen eintragen.</p>
    ${u.err ? `<p class="err" role="alert">${esc(u.err)}</p>` : ''}<button class="btn primary big" type="button" data-act="push-on" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Einen Moment …' : 'Einschalten'}</button>
    <p class="small muted">Dein Handy fragt dich gleich, ob es das darf. Tipp dort auf „Erlauben“.</p></section>`;
  return `<section class="panel">${pushRow('Pause vorbei', 'Kommt nur, wenn die App gerade nicht offen ist. Sonst piept sie selbst.', pushSwitch(PUSH.pause, 'push-pause', '', 'Pause vorbei'))}</section>
  <section class="panel"><h3>Erinnerungen</h3>${PUSH_KINDS.map((x) => { const r = PUSH.list[x.k], on = r && r.on; return pushRow(x.name, x.hint, pushSwitch(on, 'push-kind', x.k, x.name), !on ? '' : `<div class="wd" role="group" aria-label="Tage">${WD.map((d, i) => `<button type="button" aria-pressed="${r.days.includes(i + 1)}" aria-label="${WD_LONG[i]}" data-act="push-day" data-k="${x.k}" data-d="${i + 1}">${d}</button>`).join('')}</div>
      <label class="push-time">Uhrzeit<input class="inp" type="time" id="push-${x.k}" value="${esc(r.at)}" data-bind="push" data-f="${x.k}"></label>`); }).join('')}</section>
  <section class="panel">${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}${u.note ? `<p class="small" role="status">${esc(u.note)}</p>` : ''}
    <button class="btn" type="button" data-act="push-test" ${restT ? 'disabled' : ''}>Probe schicken</button><button class="btn ghost" type="button" data-act="push-off">Alle ausschalten</button>
    <p class="small muted">Gilt nur für dieses Gerät. Kommt nichts an, schau in den Einstellungen deines Handys nach Mitteilungen, Ton und Fokus.</p></section>`;
}
/* Einmal fragen, auf der Startseite und vor dem Training */
function pushHint() {
  const u = S.ui.push || {};
  if (!PUSH_ON || pushBlock()) return '';
  if (u.ok && PUSH.on) return `<section class="panel push-hint"><strong>Eingeschaltet</strong><p class="small muted">Dein Handy meldet sich, wenn deine Pause vorbei ist. Möchtest du auch ans Training erinnert werden?</p><div class="btn-row"><button class="btn primary" type="button" data-act="go" data-to="mitteilungen">Erinnerung einstellen</button><button class="btn" type="button" data-act="push-no">Nein danke</button></div></section>`;
  if (PUSH.on || PUSH.asked || !S.workouts.length) return '';
  return `<section class="panel push-hint"><strong>Soll dein Handy sich melden, wenn deine Pause vorbei ist?</strong><p class="small muted">Auch wenn es gesperrt in der Tasche steckt.</p>${u.err ? `<p class="err" role="alert">${esc(u.err)}</p>` : ''}
    <div class="btn-row"><button class="btn primary" type="button" data-act="push-on" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Einen Moment …' : 'Ja, einschalten'}</button><button class="btn" type="button" data-act="push-no">Nein danke</button></div></section>`;
}
