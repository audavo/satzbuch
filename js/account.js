/* Satzbuch Konto: Anmelden mit E-Mail und Passwort, Abgleich der Daten mit dem eigenen Server (Supabase).
   Das Handy bleibt der Hauptspeicher, die App läuft ohne Konto und ohne Internet wie bisher.
   Regeln auf dem Server: server/schema.sql. Einrichten: server/ANLEITUNG.md. */
'use strict';

/* url und key sind öffentlich und dürfen hier stehen: Was jemand lesen darf, entscheiden die Regeln auf dem Server.
   Nie den geheimen Schlüssel (sb_secret_…, service_role) eintragen. Solange url, key oder operator fehlen, gibt es kein Konto in der App. */
const SERVER = {
  url: 'https://vdxwnwswvbtmbwfofpsd.supabase.co',
  key: 'sb_publishable_kUHykvG9FPb8Dcs8FpR-Kw_cjAkGqFA', // öffentlicher Schlüssel
  mail: false, // true, sobald der eigene Mailversand eingerichtet ist („Passwort vergessen“)
  operator: 'JW Media, Jan Krebs', address: 'Steinbeisstraße 12, 73037 Göppingen, Deutschland', contact: 'jan@jw-cc.de', // steht öffentlich auf der Datenschutzseite
  imprint: 'https://jw-cc.de/impressum.html',
  chat: false // true, sobald der Coach auf dem Server läuft (server/ANLEITUNG.md, Abschnitt „Coach“)
};
(function () { // nur beim Entwickeln auf dem eigenen Rechner: Testserver aus satzbuch.testserver
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  try { Object.assign(SERVER, JSON.parse(localStorage.getItem('satzbuch.testserver') || '{}')); } catch (e) { /* kein Testserver */ }
})();
const ACC_ON = !!(SERVER.url && SERVER.key && SERVER.operator);

/* ---------- Anmeldung auf diesem Gerät ----------
   ACC = {uid, email, at, rt, exp, rev, hash, last, fresh, foreign, choice, expired}
   rev/hash = Stand, den Handy und Server zuletzt gemeinsam hatten. Weicht der Hash ab, gibt es Änderungen auf dem Handy. */
const ACC_KEY = 'satzbuch.konto';
let ACC = null;
function accRead() { try { const a = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); return a && a.uid ? a : null; } catch (e) { return null; } }
function accSave() { try { if (ACC) localStorage.setItem(ACC_KEY, JSON.stringify(ACC)); else localStorage.removeItem(ACC_KEY); } catch (e) { /* storage blocked */ } }

/* ---------- Anfragen ---------- */
async function srv(path, opts) {
  const o = opts || {}, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
  let res, text;
  try {
    res = await fetch(SERVER.url + path, {
      method: o.method || 'POST', cache: 'no-store', signal: ctl.signal,
      headers: Object.assign({ apikey: SERVER.key, 'Content-Type': 'application/json' }, o.token ? { Authorization: 'Bearer ' + o.token } : {}),
      body: o.body === undefined ? undefined : typeof o.body === 'string' ? o.body : JSON.stringify(o.body)
    });
    text = await res.text();
  } catch (e) { throw { net: true }; } finally { clearTimeout(t); }
  let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) { /* keine lesbare Antwort */ }
  if (!res.ok) throw { status: res.status, code: String((j && (j.error_code || j.code || j.error)) || ''), msg: String((j && (j.msg || j.message || j.error_description)) || '') };
  return j;
}
function accError(e) {
  if (e && e.text) return e.text;
  if (!e || e.net) return 'Keine Verbindung. Prüf dein Internet und versuch es noch einmal.';
  const c = e.code, m = e.msg;
  if (c === 'invalid_credentials' || c === 'invalid_grant') return 'E-Mail oder Passwort stimmt nicht.';
  if (c === 'user_already_exists' || c === 'email_exists') return 'Zu dieser E-Mail gibt es schon ein Konto. Melde dich damit an.';
  if (/invite_invalid|Database error saving new user/i.test(m)) return 'Der Einladungscode stimmt nicht oder wurde schon benutzt.';
  if (c === 'weak_password') return 'Das Passwort ist zu einfach. Nimm ein längeres.';
  if (c === 'same_password') return 'Das ist dein bisheriges Passwort. Nimm ein anderes.';
  if (c === 'otp_expired') return 'Der Code stimmt nicht oder ist abgelaufen.';
  if (c === 'email_address_invalid' || c === 'validation_failed') return 'Prüf bitte deine E-Mail-Adresse.';
  if (e.status === 429) return 'Zu viele Versuche. Warte ein paar Minuten und probier es noch einmal.';
  if (e.status >= 500) return 'Der Server ist gerade nicht erreichbar. Versuch es später noch einmal.';
  return 'Das hat gerade nicht geklappt. Versuch es später noch einmal.';
}
const accTokens = (s) => ({ at: s.access_token, rt: s.refresh_token, exp: Date.now() + (Number(s.expires_in) || 3600) * 1000 });
let accRefreshing = null;
async function accToken(force) {
  const disk = accRead(); // ein zweiter Tab kann schon verlängert haben
  if (disk && disk.uid === ACC.uid && disk.exp > ACC.exp) Object.assign(ACC, { at: disk.at, rt: disk.rt, exp: disk.exp });
  if (!force && ACC.exp - 60000 > Date.now()) return ACC.at;
  if (!accRefreshing) {
    const who = ACC;
    accRefreshing = srv('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: who.rt } }).then((s) => {
      Object.assign(who, accTokens(s)); if (ACC === who) accSave();
    }, (e) => {
      if (ACC === who && [400, 401, 403].includes(e.status)) { who.expired = true; accSave(); throw { expired: true, text: 'Bitte melde dich neu an.' }; }
      throw e;
    }).finally(() => { accRefreshing = null; });
  }
  await accRefreshing;
  return ACC ? ACC.at : '';
}
async function srvMe(path, opts) {
  try { return await srv(path, Object.assign({}, opts, { token: await accToken() })); }
  catch (e) { if (e.status !== 401 || !ACC) throw e; return srv(path, Object.assign({}, opts, { token: await accToken(true) })); }
}

/* ---------- Abgleich ----------
   Das laufende Training bleibt auf dem Gerät, sonst würde jeder Satz alles neu hochladen. */
const syncText = () => JSON.stringify(Object.assign(dataPayload(), { active: null }));
function syncHash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return s.length + '-' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const syncDirty = () => !!ACC && syncHash(syncText()) !== ACC.hash;
const accEmpty = () => obEmpty() && !Object.keys(S.nut.foods).length && !Object.keys(S.exnotes).length && !Object.keys(S.exset).length;
/* Den gemeinsamen Stand nur merken, wenn die Daten wirklich auf dem Handy stehen. Sonst (Speicher voll) würde nach
   dem Neustart ein alter Stand als neuer gelten und das Konto überschreiben. */
function syncMark(rev, hash) {
  ACC.rev = rev; ACC.hash = hash; ACC.fresh = false; ACC.foreign = false; ACC.choice = false;
  let ok = false; try { ok = localStorage.getItem(LS_KEY) === JSON.stringify(dataPayload()); } catch (e) { /* storage blocked */ }
  if (ok) accSave();
}
/* Beide Seiten haben sich geändert: alles behalten. Gibt es denselben Eintrag doppelt, gilt der von diesem Handy.
   Folge: Was auf einem Gerät gelöscht wurde, kann in diesem seltenen Fall wieder auftauchen. Verloren geht nichts. */
function syncMerge(here, there) {
  const list = (a, b, key) => { const l = Array.isArray(a) ? a : [], have = new Set(l.map(key)); return l.concat((Array.isArray(b) ? b : []).filter((x) => x && !have.has(key(x)))); };
  const map = (a, b) => Object.assign({}, b, a), byId = (x) => x.id, byStart = (x) => x.id || x.startedAt || x.at, n = here.nut || {}, m = there.nut || {}, days = map(n.days, m.days);
  Object.keys(days).forEach((k) => {
    const x = (n.days || {})[k], y = (m.days || {})[k];
    if (x && y) days[k] = Object.assign({}, y, x, { entries: list(x.entries, y.entries, byId), water: Math.max(x.water || 0, y.water || 0) });
  });
  return Object.assign({}, there, here, {
    profile: here.profile || there.profile, plans: list(here.plans, there.plans, byId), sel: here.sel || there.sel,
    workouts: list(here.workouts, there.workouts, byStart), body: list(here.body, there.body, byStart), me: map(here.me, there.me),
    nut: { days, foods: map(n.foods, m.foods), goals: n.goals || m.goals || null },
    exinfo: map(here.exinfo, there.exinfo), exnotes: map(here.exnotes, there.exnotes), exset: map(here.exset, there.exset)
  });
}
/* Während jemand tippt oder ein Formular offen hat, werden keine Daten ausgetauscht */
function syncHeld() {
  const f = document.activeElement, u = S.ui;
  return !!((f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !(f.form && f.form.dataset.acc)) || u.ob || u.hed || u.bodyEdit || u.meEdit || u.trainEdit || u.bodyProf || u.goalEdit || u.nutAdd || u.entry || u.exs || u.edit || u.confirm || (u.data && u.data.pending) || bridgeJob || (S.gen && S.gen.status === 'running'));
}
function syncApply(data, active) {
  applyData(Object.assign({}, data, { active: active || null }));
  formFromProfile(); save();
}
let syncT = null, syncRun = null, syncAgain = false, syncErr = '';
/* Aufruf nach jedem Speichern (core.js) */
function accChanged() { if (!ACC || ACC.expired || ACC.choice) return; clearTimeout(syncT); syncT = setTimeout(() => { if (ACC && (ACC.fresh || syncDirty())) syncNow(); }, 4000); }
/* Ergebnis: 'ok' | 'choice' | 'held' | 'error' */
function syncNow(decide) {
  if (!ACC || ACC.expired) return Promise.resolve('error');
  if (syncRun) { syncAgain = true; return syncRun; }
  clearTimeout(syncT);
  syncRun = syncLoop(decide).then((r) => { syncErr = ''; if (r === 'ok' && ACC) { ACC.last = Date.now(); if (!syncDirty()) syncMark(ACC.rev, ACC.hash); } if (r === 'held') { clearTimeout(syncT); syncT = setTimeout(syncNow, 15000); } return r; },
    (e) => { syncErr = accError(e); if (ACC && !ACC.expired && !e.net) { clearTimeout(syncT); syncT = setTimeout(syncNow, 120000); } return 'error'; }) // ohne Internet meldet sich das Handy selbst ('online')
    .finally(() => { syncRun = null; if (syncAgain) { syncAgain = false; accChanged(); } accRefreshView(); });
  accRefreshView();
  return syncRun;
}
async function syncLoop(decide) {
  const who = ACC, gone = () => ACC !== who;
  if (ACC.choice && !decide) return 'choice';
  for (let i = 0; i < 5; i++) {
    const head = await srvMe('/rest/v1/app_state?select=rev', { method: 'GET' }); if (gone()) return 'error';
    const rev = head && head[0] ? Number(head[0].rev) : 0;
    if (ACC.fresh || (rev && rev !== ACC.rev)) {
      const row = rev ? (await srvMe('/rest/v1/app_state?select=rev,data', { method: 'GET' }))[0] : null; if (gone()) return 'error';
      const d = row && row.data;
      if (row && (!d || typeof d !== 'object' || !Array.isArray(d.workouts) || !Array.isArray(d.plans))) throw { text: 'Die Daten im Konto sind nicht lesbar. Auf diesem Handy wurde nichts geändert.' };
      if (d && d.rev > DATA_REV) throw { text: 'Im Konto liegen Daten einer neueren Version. Schließ die App ganz und öffne sie neu.' };
      const empty = accEmpty();
      let how = empty || !syncDirty() ? 'take' : 'merge';
      if (ACC.fresh) {
        if (!empty && (row || ACC.foreign) && !decide) { ACC.choice = true; accSave(); return 'choice'; }
        how = decide || (empty ? 'take' : 'merge');
      } else if (syncHeld()) return 'held';
      if (how === 'take' && (row || decide)) { // Stand aus dem Konto übernehmen. Ist dort nichts, fängt das Handy leer an.
        syncApply(d || {}, decide ? null : S.active);
        syncMark(row ? Number(row.rev) : 0, row ? syncHash(syncText()) : '');
        syncShow(); return 'ok';
      }
      if (row) { syncApply(syncMerge(dataPayload(), d), S.active); syncMark(Number(row.rev), ''); syncShow(); } else syncMark(0, '');
      decide = null;
    } else if (!rev && ACC.rev) { ACC.rev = 0; ACC.hash = ''; }
    const text = syncText(), hash = syncHash(text);
    if (hash === ACC.hash || (!ACC.rev && accEmpty())) return 'ok';
    let next;
    try { next = await srvMe('/rest/v1/rpc/save_state', { body: `{"p_data":${text},"p_base":${ACC.rev || 0}}` }); }
    catch (e) {
      if (e.code === '23503') { ACC.expired = true; accSave(); throw { text: 'Dieses Konto gibt es nicht mehr. Deine Daten auf diesem Handy sind noch da.' }; }
      if (e.code === '23514' || e.status === 413) throw { text: 'Deine Daten sind zu groß fürs Konto. Speicher bitte ein Backup.' };
      throw e;
    }
    if (gone()) return 'error';
    if (next != null) { save(); syncMark(Number(next), hash); return 'ok'; }
    // null: ein anderes Gerät war schneller, also den neuen Stand holen und noch einmal
  }
  throw { text: 'Gerade speichert ein anderes Gerät. Die App versucht es gleich noch einmal.' };
}
/* Neue Daten sind da: Ansicht erneuern, aber niemandem das Feld unter den Fingern wegziehen */
function syncShow() { if (!S.ui.ob && S.view !== 'konto') render(); }
function accRefreshView() { if ((S.view === 'konto' || S.view === 'profil') && !S.ui.ob && !syncHeld() && !(S.ui.acc && S.ui.acc.mode !== 'home')) render(); }
function accBoot() {
  if (!ACC_ON) return;
  ACC = accRead();
  document.addEventListener('visibilitychange', () => {
    if (!ACC || ACC.expired) return;
    if (document.visibilityState === 'visible') syncNow(); else if (syncDirty() && !ACC.fresh) syncNow(); // beim Weglegen noch schnell sichern
  });
  window.addEventListener('online', () => syncNow());
  if (ACC) syncNow();
}

/* ---------- Aktionen ---------- */
function accForm() { if (!S.ui.acc) S.ui.acc = { mode: ACC ? 'home' : 'login', f: { email: (ACC && ACC.email) || '', password: '', invite: '', code: '', age16: false, consent: false }, busy: false, error: '', note: '', show: false }; return S.ui.acc; }
/* Neues Handy: erst das Konto, dann der Einstieg. Wer schon Daten auf dem Handy hat, wird nie ausgesperrt. */
const GATE_VIEWS = ['konto', 'datenschutz'];
const accGate = () => ACC_ON && !ACC && obEmpty();
function accMode(mode) { const a = accForm(); a.mode = mode; a.error = ''; a.note = ''; a.busy = false; a.f.code = ''; }
async function accEnter(s) {
  const gate = accGate(), old = ACC || accRead(), same = old && old.uid === s.user.id;
  ACC = Object.assign({ uid: s.user.id, email: s.user.email || '', last: 0 }, accTokens(s), same ? { rev: old.rev, hash: old.hash, last: old.last, fresh: old.fresh, foreign: old.foreign } : { rev: 0, hash: '', fresh: true, foreign: !!old && !old.fresh });
  accSave(); S.ui.acc = null; accForm().busy = true;
  return accAfter(await syncNow(), gate);
}
function accAfter(r, gate) {
  const a = accForm(); a.busy = false; a.mode = 'home';
  if (r === 'choice') { a.mode = 'choice'; render(); return; }
  if (!accEmpty()) obWrite('fertig');
  if (r === 'error') { a.error = syncErr; render(); return; }
  if (accEmpty()) { // neues Konto, noch nichts eingetragen: weiter mit dem Einstieg
    if (gate && obRead() === 'fertig') obWrite('');
    obBoot(); if (S.ui.ob) { S.ui.ob.safari = false; S.ui.acc = null; go('start'); return; }
  }
  if (gate) { S.ui.ob = null; S.ui.acc = null; S.ui.flash = 'Du bist angemeldet. Deine Daten sind da.'; go('start'); return; }
  a.note = 'Du bist angemeldet. Deine Daten sind im Konto gesichert.'; S.ui.confirm = null; window.scrollTo(0, 0); go('konto');
}
async function accSubmit() {
  const a = accForm(), f = a.f; if (a.busy) return;
  const email = str(f.email).toLowerCase(), fail = (t) => { a.error = t; a.busy = false; render(); };
  a.error = ''; a.note = '';
  if (['login', 'signup', 'forgot'].includes(a.mode) && !/^\S+@\S+\.\S+$/.test(email)) return fail('Trag deine E-Mail-Adresse ein.');
  if (a.mode === 'login' && !f.password) return fail('Trag dein Passwort ein.');
  if (['signup', 'reset', 'password'].includes(a.mode) && f.password.length < 8) return fail('Das Passwort braucht mindestens 8 Zeichen.');
  if (a.mode === 'signup' && !str(f.invite)) return fail('Trag deinen Einladungscode ein.');
  if (a.mode === 'signup' && !f.age16) return fail(`Ein Konto geht erst ab ${AGE_MIN} Jahren. Setz den Haken, wenn du alt genug bist.`);
  if (a.mode === 'signup' && !f.consent) return fail('Bitte stimm der Speicherung deiner Daten zu.');
  if (['reset', 'confirm'].includes(a.mode) && !/^\d{6,10}$/.test(str(f.code).replace(/\s/g, ''))) return fail('Trag den Code aus der E-Mail ein.');
  const code = str(f.code).replace(/\s/g, '');
  a.busy = true; render();
  try {
    if (a.mode === 'login') await accEnter(await srv('/auth/v1/token?grant_type=password', { body: { email, password: f.password } }));
    else if (a.mode === 'signup') {
      const s = await srv('/auth/v1/signup', { body: { email, password: f.password, data: { invite: str(f.invite), consent_at: new Date().toISOString() } } });
      if (s && s.access_token) await accEnter(s); else { accMode('confirm'); render(); } // nur wenn auf dem Server die Bestätigung per E-Mail an ist
    }
    else if (a.mode === 'confirm') await accEnter(await srv('/auth/v1/verify', { body: { type: 'signup', email, token: code } }));
    else if (a.mode === 'forgot') { await srv('/auth/v1/recover', { body: { email } }); accMode('reset'); f.password = ''; render(); }
    else if (a.mode === 'reset') {
      const s = a.session || await srv('/auth/v1/verify', { body: { type: 'recovery', email, token: code } });
      a.session = s; // der Code gilt nur einmal, auch wenn das neue Passwort noch abgelehnt wird
      await srv('/auth/v1/user', { method: 'PUT', token: s.access_token, body: { password: f.password } });
      a.session = null; await accEnter(s);
    }
    else if (a.mode === 'password') { await srvMe('/auth/v1/user', { method: 'PUT', body: { password: f.password } }); S.ui.acc = null; accForm().note = 'Dein Passwort ist geändert.'; render(); }
  } catch (e) {
    if (e instanceof Error) throw e;
    if (e.code === 'email_not_confirmed') { accMode('confirm'); render(); return; }
    fail(accError(e));
  }
}
async function accLogout() {
  const a = accForm(); S.ui.confirm = null; a.note = ''; a.error = '';
  if (S.active) { a.error = 'Schließ erst dein laufendes Training ab. Es wird erst danach im Konto gesichert.'; render(); return; }
  a.busy = true; a.error = ''; render();
  const r = await syncNow(); a.busy = false;
  if (r !== 'ok' || syncDirty()) { a.error = 'Deine letzten Änderungen sind noch nicht im Konto. Geh online und versuch es noch einmal, sonst gingen sie verloren.'; render(); return; }
  try { await srvMe('/auth/v1/logout?scope=local', {}); } catch (e) { /* offline: die Anmeldung läuft von selbst ab */ }
  clearTimeout(saveTimer); clearTimeout(syncT); ACC = null;
  chatForget();
  try { [ACC_KEY, LS_KEY, OB_KEY].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
  location.replace(location.pathname);
}
async function accDelete() {
  const a = accForm(); S.ui.confirm = null; a.busy = true; a.note = ''; a.error = ''; render();
  try { await srvMe('/rest/v1/rpc/delete_me', { body: {} }); }
  catch (e) { a.busy = false; a.error = accError(e); render(); return; }
  clearTimeout(syncT); chatForget(); ACC = null; accSave(); S.ui.acc = null; accForm().note = 'Dein Konto ist gelöscht. Deine Daten sind nur noch auf diesem Handy.'; render();
}
function accAct(act, ds) {
  const a = accForm();
  switch (act) {
    case 'acc-mode': a.session = null; accMode(ds.val); render(); window.scrollTo(0, 0); break;
    case 'acc-show': a.show = !a.show; render(); break;
    case 'acc-sync': a.note = ''; a.error = ''; syncNow(); break;
    case 'acc-ask': a.note = ''; a.error = ''; S.ui.confirm = { kind: ds.val }; render(); scrollToOpen('.confirm'); break;
    case 'acc-ask-no': S.ui.confirm = null; render(); break;
    case 'acc-logout': accLogout(); break;
    case 'acc-delete': accDelete(); break;
    case 'acc-detach': ACC = null; accSave(); S.ui.confirm = null; S.ui.acc = null; render(); break;
    case 'acc-merge': case 'acc-take': S.ui.confirm = null; a.busy = true; render(); syncNow(act === 'acc-take' ? 'take' : 'merge').then(accAfter); break;
  }
}

/* ---------- Seiten ---------- */
const accWhen = (t) => (!t ? 'noch nie' : dayKey(t) === dayKey(Date.now()) ? `heute um ${new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}` : `am ${dateShort(t)}`);
const accRow = () => (ACC_ON ? rowLink('user', 'Konto', !ACC ? 'Anmelden' : ACC.expired ? 'Neu anmelden' : ACC.choice ? 'Auswahl offen' : 'Angemeldet', 'konto') : '');
function accNotice() {
  if (!ACC || !(ACC.expired || ACC.choice)) return '';
  return `<section class="panel acc-note"><strong>${ACC.expired ? 'Du bist abgemeldet' : 'Deine Anmeldung ist noch nicht fertig'}</strong><p class="small muted">Deine Daten sind auf diesem Handy, werden aber gerade nicht im Konto gesichert.</p>
    <button class="btn" type="button" data-act="go" data-to="konto">${ACC.expired ? 'Neu anmelden' : 'Weiter'}</button></section>`;
}
function accInput(k, label, type, attrs) { const a = S.ui.acc; return `<label class="field">${label}<input id="acc-${k}" type="${type}" value="${esc(a.f[k])}" autocapitalize="none" autocorrect="off" spellcheck="false" ${attrs || ''} data-bind="acc" data-f="${k}"></label>`; }
function accPass(label, isNew) {
  const a = S.ui.acc;
  return `<div class="acc-pass">${accInput('password', label, a.show ? 'text' : 'password', `autocomplete="${isNew ? 'new-password' : 'current-password'}"`)}<button class="link" type="button" data-act="acc-show" aria-pressed="${a.show}">${a.show ? 'Verbergen' : 'Anzeigen'}</button></div>`;
}
const accMail = () => accInput('email', 'E-Mail', 'email', 'autocomplete="username" inputmode="email"');
const accCode = () => accInput('code', 'Code aus der E-Mail', 'text', 'autocomplete="one-time-code" inputmode="numeric" maxlength="12"');
const accLink = (mode, label) => `<button class="link" type="button" data-act="acc-mode" data-val="${mode}">${label}</button>`;
/* Formulare: [Titel, Text, Felder, Knopf, Verweise] */
const ACC_FORMS = {
  login: () => ['Anmelden', ACC && ACC.expired ? 'Melde dich neu an, damit deine Daten wieder im Konto gesichert werden.' : 'Dann sind deine Pläne und Trainings auf jedem Handy da.', accMail() + accPass('Passwort'), 'Anmelden', accLink('forgot', 'Passwort vergessen?') + accLink('signup', 'Konto erstellen')],
  signup: () => ['Konto erstellen', 'Deine Daten werden gesichert und sind nach einem Handywechsel wieder da.', `${accInput('invite', 'Einladungscode', 'text', 'autocomplete="off" maxlength="20"')}${accMail()}${accPass('Passwort (mindestens 8 Zeichen)', true)}
    <label class="acc-check"><input type="checkbox" id="acc-age16" ${S.ui.acc.f.age16 ? 'checked' : ''} data-bind="acc" data-f="age16"><span>Ich bin mindestens ${AGE_MIN} Jahre alt.</span></label>
    <label class="acc-check"><input type="checkbox" id="acc-consent" ${S.ui.acc.f.consent ? 'checked' : ''} data-bind="acc" data-f="consent"><span>Ich stimme zu, dass meine Trainings-, Ernährungs- und Körperdaten in meinem Konto gespeichert werden. Das kann ich jederzeit beenden, indem ich das Konto lösche.</span></label>
    <button class="link" type="button" data-act="go" data-to="datenschutz">Datenschutz lesen</button>`, 'Konto erstellen', accLink('login', 'Ich habe schon ein Konto')],
  confirm: () => ['E-Mail bestätigen', `Wir haben dir einen Code an ${esc(S.ui.acc.f.email)} geschickt. Schau auch im Spam-Ordner nach.`, accCode(), 'Bestätigen', accLink('login', 'Zurück zur Anmeldung')],
  forgot: () => (SERVER.mail ? ['Passwort vergessen', 'Wir schicken dir einen Code, mit dem du ein neues Passwort setzt.', accMail(), 'Code schicken', accLink('login', 'Zurück zur Anmeldung')]
    : ['Passwort vergessen', 'In der Testphase geht das noch nicht von allein. Melde dich bei der Person, die dich eingeladen hat. Sie kann dir ein neues Passwort setzen.', '', '', accLink('login', 'Zurück zur Anmeldung')]),
  reset: () => ['Neues Passwort', `Gibt es ein Konto zu ${esc(S.ui.acc.f.email)}, ist jetzt ein Code unterwegs. Schau auch im Spam-Ordner nach.`, (S.ui.acc.session ? '' : accCode()) + accPass('Neues Passwort (mindestens 8 Zeichen)', true), 'Passwort speichern', accLink('forgot', 'Code neu anfordern') + accLink('login', 'Zurück zur Anmeldung')],
  password: () => ['Passwort ändern', '', `<input type="email" autocomplete="username" value="${esc(ACC ? ACC.email : '')}" hidden>${accPass('Neues Passwort (mindestens 8 Zeichen)', true)}`, 'Passwort speichern', accLink('home', 'Abbrechen')]
};
function viewAccount() {
  if (!ACC_ON) return '<section class="panel"><p>Konten gibt es in dieser Version noch nicht.</p></section>';
  const a = accForm();
  if (ACC && ACC.choice) a.mode = 'choice';
  else if (ACC && !ACC.expired && !['password', 'home'].includes(a.mode)) a.mode = 'home';
  else if ((!ACC || ACC.expired) && ['home', 'choice', 'password'].includes(a.mode)) a.mode = 'login';
  const msg = `${a.note ? `<p class="copied" role="status">${esc(a.note)}</p>` : ''}${a.error ? `<p class="err" role="alert">${esc(a.error)}</p>` : ''}`, off = a.busy ? ' disabled' : '', ask = S.ui.confirm && S.ui.confirm.kind;
  if (a.mode === 'choice') return `<section class="panel"><h2>Welche Daten sollen gelten?</h2>
      <p class="small muted">${ACC.foreign ? 'Auf diesem Handy liegen Daten aus einem anderen Konto.' : 'Auf diesem Handy und in deinem Konto liegen schon Daten.'}</p>${msg}
      <p class="small">Auf diesem Handy: <span class="num">${S.workouts.length} ${S.workouts.length === 1 ? 'Training' : 'Trainings'}, ${S.plans.length} ${S.plans.length === 1 ? 'Plan' : 'Pläne'}</span></p>
      <button class="btn primary big" type="button" data-act="acc-merge"${off}>Beides zusammenführen</button>
      ${ask === 'acc-take' ? `<div class="confirm"><strong>Daten auf diesem Handy ersetzen?</strong><p class="small">Was nur auf diesem Handy ist, wird gelöscht, auch ein laufendes Training. Speicher vorher ein Backup, wenn du es noch brauchst.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="acc-take">Ersetzen</button><button class="btn" type="button" data-act="data-open">Backup speichern</button><button class="btn" type="button" data-act="acc-ask-no">Abbrechen</button></div></div>`
    : `<button class="btn big" type="button" data-act="acc-ask" data-val="acc-take"${off}>Nur die Daten aus dem Konto nehmen</button>`}
      <button class="btn ghost" type="button" data-act="acc-detach"${off}>Anmeldung abbrechen</button></section>`;
  if (a.mode === 'home') {
    const open = syncDirty();
    return `${msg}<section class="panel"><h2 class="acc-mail">${esc(ACC.email)}</h2>
      <p class="small ${syncErr ? 'err' : 'muted'}" role="status">${syncRun ? 'Wird gerade gesichert …' : syncErr ? esc(syncErr) : open ? 'Es gibt Änderungen, die noch nicht gesichert sind.' : `Alles gesichert, zuletzt ${accWhen(ACC.last)}.`}</p>
      <p class="small muted">Die App gleicht deine Daten von allein ab, sobald du Internet hast. Ohne Internet trainierst du ganz normal weiter. Ein laufendes Training wird gesichert, wenn du es abschließt.</p>
      <button class="btn" type="button" data-act="acc-sync"${syncRun ? ' disabled' : ''}>Jetzt abgleichen</button></section>
    <section class="panel links"><button class="row-link" type="button" data-act="acc-mode" data-val="password">${svgI('pen', 24)}<strong>Passwort ändern</strong>${svgI('chev', 16)}</button>${rowLink('info', 'Datenschutz', '', 'datenschutz')}</section>
    ${ask === 'acc-logout' ? `<div class="confirm"><strong>Abmelden?</strong><p class="small">Deine Daten bleiben im Konto und werden von diesem Handy entfernt. Nach dem Anmelden sind sie wieder da.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="acc-logout">Abmelden</button><button class="btn" type="button" data-act="acc-ask-no">Abbrechen</button></div></div>`
    : `<button class="btn big" type="button" data-act="acc-ask" data-val="acc-logout"${off}>${a.busy ? 'Einen Moment …' : 'Abmelden'}</button>`}
    ${ask === 'acc-delete' ? `<div class="confirm"><strong>Konto endgültig löschen?</strong><p class="small">Dein Konto und alle Daten darin werden gelöscht. Das lässt sich nicht rückgängig machen. Was auf diesem Handy ist, bleibt hier.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="acc-delete">Konto löschen</button><button class="btn" type="button" data-act="acc-ask-no">Abbrechen</button></div></div>`
    : `<button class="btn danger big" type="button" data-act="acc-ask" data-val="acc-delete"${off}>Konto löschen</button>`}`;
  }
  const [title, sub, fields, button, links] = ACC_FORMS[a.mode]();
  return `<form class="panel acc-form" data-acc="1" novalidate><h2>${title}</h2>${sub ? `<p class="small muted">${sub}</p>` : ''}${msg}${fields}
    ${button ? `<button class="btn primary big" type="submit"${off}>${a.busy ? 'Einen Moment …' : button}</button>` : ''}<div class="acc-links">${links}</div>
    ${ACC && ACC.expired ? '<p class="small muted">Deine Daten auf diesem Handy sind noch da.</p>' : ''}</form>
  ${a.mode === 'login' && !ACC && !obEmpty() ? '<p class="small muted">Ohne Anmeldung liegen deine Daten nur auf diesem Handy.</p>' : ''}`;
}
function viewPrivacy() {
  const p = (h, t) => `<section class="panel"><h3>${h}</h3>${t.map((x) => `<p class="small">${x}</p>`).join('')}</section>`;
  return p('Anbieter und Verantwortlicher', [[SERVER.operator, SERVER.address, SERVER.contact].filter(Boolean).map(esc).join('<br>') || 'Noch offen', ...(SERVER.imprint ? [`<a class="link" href="${esc(SERVER.imprint)}" target="_blank" rel="noopener">Vollständiges Impressum</a>`] : [])])
    + p('Ohne Konto', ['Deine Pläne, Trainings, Ernährung und Körperwerte liegen nur auf deinem Handy. Wir können sie nicht sehen.'])
    + p('Mit Konto', [`Ein Konto geht erst ab ${AGE_MIN} Jahren.`, 'Wir speichern deine E-Mail-Adresse, dein Passwort in verschlüsselter Form, den Zeitpunkt deiner Zustimmung und deine Daten aus der App: Pläne, Trainings, Ernährung, Gewicht, Umfänge, Größe, Alter, Geschlecht, Name, Notizen und Beschwerden, soweit du sie einträgst.',
      'Ein Teil davon kann etwas über deine Gesundheit aussagen. Wir speichern ihn nur, weil du beim Erstellen des Kontos zugestimmt hast, und nur, um deine Daten zu sichern und auf deinen Geräten anzuzeigen. Keine Werbung, kein Verkauf, keine Auswertung.',
      'Die Daten liegen beim Dienst Supabase in einem Rechenzentrum in der EU. Andere Nutzer sehen sie nicht. Der Betreiber könnte sie technisch einsehen und tut das nur, wenn es für Hilfe oder Sicherheit nötig ist.'])
    + p('Gemeinsame Produktliste', ['Legst du ein Produkt mit Barcode selbst an, kannst du es für alle Satzbuch-Nutzer teilen. Sie sehen dann Barcode, Name, Marke und Nährwerte, aber nicht, von wem es kommt. Wir speichern intern, wer es angelegt hat, um Missbrauch zu verhindern. Löschst du dein Konto, wird diese Verbindung entfernt, das Produkt bleibt in der Liste.', 'Meldest du ein Produkt als falsch, speichern wir das zusammen mit deinem Konto, damit jeder nur einmal melden kann.'])
    + p('Löschen und mitnehmen', ['Unter „Konto“ löschst du dein Konto mit allen Daten sofort. Sicherungskopien beim Dienst verschwinden danach von selbst. Deine Zustimmung endet damit auch.', 'Unter „Einstellungen und Backup“ lädst du alle Daten als Datei herunter.'])
    + p('Andere Dienste', ['Die App wird über GitHub Pages ausgeliefert, die Schriften kommen von Google Fonts. Suchst du ein Lebensmittel oder scannst du einen Barcode, fragt die App Open Food Facts. Die Nährwerte der Grundlebensmittel stammen aus dem Bundeslebensmittelschlüssel 4.0 des Max Rubner-Instituts (CC BY 4.0) und liegen in der App. Diese Dienste sehen dabei deine IP-Adresse, aber nicht deine Trainingsdaten.', CHAT_ON ? 'Ohne den Coach geht an Claude nur, was du selbst kopierst und dort einfügst.' : 'An Claude geht nur, was du selbst kopierst und dort einfügst.'])
    + (CHAT_ON ? p('Coach', [`Den Coach gibt es ab ${CHAT_AGE} Jahren und erst, wenn du ihn einschaltest. Stellst du eine Frage, gehen sie, der letzte Teil des Gesprächs und eine Zusammenfassung deiner Daten über unseren Server an Anthropic in den USA: Ziel, Erfahrung, Alter, Geschlecht, Größe, Gewicht, Beschwerden, Plan, letzte Trainings und Ernährung. Dein Name und deine E-Mail gehen nicht mit.`, 'Wir speichern deine Fragen und die Antworten nicht, nur wie viele Fragen du am Tag stellst. Anthropic löscht sie in der Regel nach 30 Tagen, bei Verdacht auf Missbrauch später. Der Verlauf liegt nur auf deinem Handy.', 'Deine Zustimmung beendest du im Coach unter „Löschen oder ausschalten“. Danach geht nichts mehr dorthin.']) : '')
    + p('Deine Rechte', ['Du kannst Auskunft, Berichtigung, Löschung und Einschränkung verlangen und deine Daten mitnehmen. Schreib dafür an die Adresse oben. Du kannst dich auch bei einer Datenschutzbehörde beschweren.']);
}
