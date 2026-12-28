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
  push: true, // Benachrichtigungen, laufen auf dem Server (server/ANLEITUNG.md, Abschnitt „Benachrichtigungen“). false blendet sie überall aus
  label: false, // true, sobald der Server die Nährwerttabelle vom Foto liest (server/ANLEITUNG.md, Abschnitt „Nährwerttabelle vom Foto“)
  chat: false // true, sobald der Coach auf dem Server läuft (server/ANLEITUNG.md, Abschnitt „Coach“)
};
(function () { // nur beim Entwickeln auf dem eigenen Rechner: Testserver aus satzbuch.testserver
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  try { Object.assign(SERVER, JSON.parse(localStorage.getItem('satzbuch.testserver') || '{}')); } catch (e) { /* kein Testserver */ }
})();
const ACC_ON = !!(SERVER.url && SERVER.key && SERVER.operator);
const FONTS_LOCAL = !document.querySelector('link[href*="fonts.googleapis.com"]'); // Schriften in der App oder noch von Google

/* ---------- Anmeldung auf diesem Gerät ----------
   ACC = {uid, email, at, rt, exp, rev, hash, last, fresh, foreign, choice, expired, lost}
   rev/hash = Stand, den Handy und Server zuletzt gemeinsam hatten. Weicht der Hash ab, gibt es Änderungen auf dem Handy.
   lost = die Daten auf dem Handy waren beim Start weg oder unlesbar. Dann gilt das Konto, und nichts Leeres geht dorthin. */
const ACC_KEY = 'satzbuch.konto';
let ACC = null;
function accRead() { try { const a = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); return a && a.uid ? a : null; } catch (e) { return null; } }
/* Merker auf dem Gerät: „vorher“ = die Daten hier gehörten schon zu einem Konto, „ab“ = gerade abgemeldet */
const PAST_KEY = 'satzbuch.vorher', OUT_KEY = 'satzbuch.abgemeldet';
const accFlag = (k, on) => { try { if (on === undefined) return localStorage.getItem(k) === '1'; if (on) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) { /* storage blocked */ } return false; };
/* Fehlt beim Start hier alles, was schon im Konto lag? Dann beginnt kein Einstieg, und das Konto gilt (accBoot) */
const accLost = () => { const a = accRead(); return !!a && (!!a.lost || (a.rev > 0 && !a.fresh && (!!lsLost || (accEmpty() && syncHash(syncText()) !== a.hash)))); };
function accSave() { try { if (ACC) localStorage.setItem(ACC_KEY, JSON.stringify(ACC)); else localStorage.removeItem(ACC_KEY); } catch (e) { /* storage blocked */ } }

/* ---------- Anfragen ---------- */
async function srv(path, opts) {
  const o = opts || {}, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
  let res, text;
  try {
    res = await fetch(SERVER.url + path, {
      method: o.method || 'POST', cache: 'no-store', signal: ctl.signal, keepalive: !!o.keep, // keep: soll auch noch raus, wenn das Handy gerade gesperrt wird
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
      if (ACC === who && [400, 401, 403].includes(e.status)) { who.expired = true; who.gone = /user_not_found/.test(e.code); accSave(); throw { expired: true, text: 'Bitte melde dich neu an.' }; }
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
/* Fingerabdruck eines Eintrags. Die Felder werden sortiert, weil der Server sie in anderer Reihenfolge zurückgibt. */
const syncCanon = (x) => (Array.isArray(x) ? `[${x.map(syncCanon).join()}]` : x && typeof x === 'object' ? `{${Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + syncCanon(x[k])).join()}}` : JSON.stringify(x === undefined ? null : x));
const syncPrint = (x) => syncHash(syncCanon(x));
const SYNC_LISTS = { plans: (x) => x.id, workouts: (x) => x.id || x.startedAt, body: (x) => x.id || x.at }, SYNC_MAPS = ['me', 'exinfo', 'exnotes', 'exset'], SYNC_ONE = ['profile', 'sel'];
/* Verzeichnis des letzten gemeinsamen Stands: pro Eintrag ein Fingerabdruck. Damit weiß die App, wer etwas geändert oder gelöscht hat.
   Die letzten Wochen Ernährung stehen einzeln drin, ältere Tage als Ganzes, damit das Verzeichnis klein bleibt. */
function syncIndex(d) {
  const ix = {}, put = (k, x) => { if (x != null) ix[k] = syncPrint(x); }, nut = d.nut || {}, recent = shiftKey(dayKey(Date.now()), -42);
  Object.entries(SYNC_LISTS).forEach(([l, key]) => (d[l] || []).forEach((x) => put(`${l}:${key(x)}`, x)));
  SYNC_MAPS.concat('foods').forEach((m) => Object.entries((m === 'foods' ? nut.foods : d[m]) || {}).forEach(([k, x]) => put(`${m}:${k}`, x)));
  SYNC_ONE.forEach((k) => put(k, d[k])); put('goals', nut.goals); put('meals', d.meals);
  Object.entries(nut.days || {}).forEach(([k, x]) => { if (!x) return; if (k < recent) { put('day:' + k, x); return; } (x.entries || []).forEach((e) => put(`e:${k}:${e.id}`, e)); ix['w:' + k] = x.water || 0; });
  return ix;
}
const BASE_KEY = 'satzbuch.abgleich';
function syncBase() { try { const b = JSON.parse(localStorage.getItem(BASE_KEY) || 'null'); return b && b.uid === ACC.uid && b.rev === ACC.rev ? b.ix : null; } catch (e) { return null; } }
const accEmpty = () => obEmpty() && !Object.keys(S.nut.foods).length && !Object.keys(S.exnotes).length && !Object.keys(S.exset).length;
/* Den gemeinsamen Stand nur merken, wenn die Daten wirklich auf dem Handy stehen. Sonst (Speicher voll) würde nach
   dem Neustart ein alter Stand als neuer gelten und das Konto überschreiben. */
function syncMark(rev, hash, ix) {
  ACC.rev = rev; ACC.hash = hash; ACC.fresh = false; ACC.foreign = false; ACC.choice = false; ACC.lost = false;
  let ok = false; try { ok = localStorage.getItem(LS_KEY) === JSON.stringify(dataPayload()); } catch (e) { /* storage blocked */ }
  if (!ok) return;
  accSave();
  if (ix) try { localStorage.setItem(BASE_KEY, JSON.stringify({ uid: ACC.uid, rev, ix })); } catch (e) { localStorage.removeItem(BASE_KEY); }
}
/* Beide Seiten haben sich geändert. ix = Verzeichnis des letzten gemeinsamen Stands:
   nur dort geändert → das von dort, hier oder auf beiden geändert → dieses Handy, auf einer Seite gelöscht und auf der anderen unberührt → weg.
   Ohne Verzeichnis (erste Anmeldung, alte Version) bleibt alles, dann kann Gelöschtes wieder auftauchen. Verloren geht nichts. */
function syncPick(key, a, b, ix) {
  const was = ix && ix[key];
  if (a == null || b == null) { const x = a == null ? b : a; return x == null || (was && syncPrint(x) === was) ? null : x; }
  return was && syncPrint(a) === was ? b : a;
}
function syncMerge(here, there, ix) {
  const list = (name, key, a, b) => {
    const A = new Map((a || []).filter(Boolean).map((x) => [String(key(x)), x])), B = new Map((b || []).filter(Boolean).map((x) => [String(key(x)), x]));
    return [...A.keys(), ...[...B.keys()].filter((k) => !A.has(k))].map((k) => syncPick(`${name}:${k}`, A.get(k), B.get(k), ix)).filter((x) => x != null);
  };
  const map = (name, a, b) => { const out = {}; new Set(Object.keys(a || {}).concat(Object.keys(b || {}))).forEach((k) => { const x = syncPick(`${name}:${k}`, (a || {})[k], (b || {})[k], ix); if (x != null) out[k] = x; }); return out; };
  const n = here.nut || {}, m = there.nut || {}, days = {}, res = Object.assign({}, there, here);
  new Set(Object.keys(n.days || {}).concat(Object.keys(m.days || {}))).forEach((k) => {
    const x = (n.days || {})[k], y = (m.days || {})[k], old = ix && ix['day:' + k], w = ix && ix['w:' + k];
    if (old && (!x || !y || syncPrint(x) === old || syncPrint(y) === old)) { days[k] = !x ? y : !y || syncPrint(x) !== old ? x : y; return; }
    const hw = (x && x.water) || 0, tw = (y && y.water) || 0; // Wasser von beiden Geräten zählt zusammen
    days[k] = Object.assign({}, y, x, { entries: list('e:' + k, (e) => e.id, x && x.entries, y && y.entries), water: w == null || !x || !y ? Math.max(hw, tw) : Math.max(0, hw + tw - w) });
  });
  Object.entries(SYNC_LISTS).forEach(([l, key]) => { res[l] = list(l, key, here[l], there[l]); });
  SYNC_MAPS.forEach((k) => { res[k] = map(k, here[k], there[k]); });
  SYNC_ONE.forEach((k) => { res[k] = syncPick(k, here[k], there[k], ix); });
  res.meals = here.meals && there.meals ? syncPick('meals', here.meals, there.meals, ix) : here.meals || there.meals || undefined; // fehlt er auf einer Seite, war dort eine alte Fassung der App. Gelöscht heißt { off }
  res.nut = { days, foods: map('foods', n.foods, m.foods), goals: syncPick('goals', n.goals, m.goals, ix) };
  return res;
}
/* Während jemand tippt oder ein Formular offen hat, werden keine Daten ausgetauscht */
function syncHeld() {
  const f = document.activeElement, u = S.ui;
  return !!((f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !(f.form && f.form.dataset.acc)) || u.ob || u.hed || u.bodyEdit || u.meEdit || u.trainEdit || u.bodyProf || u.goalEdit || u.epEdit || (u.nutAdd && !nutIdle(u.nutAdd)) || u.entry || u.exs || u.edit || u.confirm || (u.data && u.data.pending) || bridgeJob || (S.gen && S.gen.status === 'running'));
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
  syncRun = syncLoop(decide).then((r) => { syncErr = ''; if (r === 'ok' && ACC) { ACC.last = Date.now(); if (!syncDirty()) syncMark(ACC.rev, ACC.hash, syncBase() ? null : syncIndex(dataPayload())); } if (r === 'held') { clearTimeout(syncT); syncT = setTimeout(syncNow, 15000); } return r; },
    (e) => { syncErr = accError(e); if (ACC && !ACC.expired && !e.net) { clearTimeout(syncT); syncT = setTimeout(syncNow, 120000); } return 'error'; }) // ohne Internet meldet sich das Handy selbst ('online')
    .finally(() => { syncRun = null; if (syncAgain) { syncAgain = false; accChanged(); } lostWarn(); accRefreshView(); });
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
      const d = row && row.data, lost = ACC.lost, b = brokenRead(), back = lost || (!!b && !b.seen); // back: Nach einem leeren Start sind die Daten jetzt wieder da
      if (row && (!isRow(d) || !Array.isArray(d.workouts) || !Array.isArray(d.plans))) throw { text: 'Die Daten im Konto sind nicht lesbar. Auf diesem Handy wurde nichts geändert.' };
      if (d && d.rev > DATA_REV) throw { text: 'Im Konto liegen Daten einer neueren Version. Schließ die App ganz und öffne sie neu.' };
      if (row) cleanData(d); // vor dem Vergleich, damit auch das Verzeichnis zum geprüften Stand passt
      if (row && back) brokenSeen(); // ersetzt: macht notfalls Platz zum Speichern (lsWrite)
      const empty = accEmpty();
      let how = empty || !syncDirty() ? 'take' : 'merge';
      if (ACC.fresh) {
        if (lost && syncHeld()) return 'held';
        if (!empty && (row || ACC.foreign) && !decide && !lost) { ACC.choice = row ? 'voll' : 'leer'; accSave(); return 'choice'; }
        how = decide || (empty ? 'take' : 'merge');
      } else if (syncHeld()) return 'held';
      if (how === 'take' && !decide && d && !d.meals && S.meals) how = 'merge'; // ein Gerät mit alter Fassung kennt den Essensplan nicht und lässt ihn weg. So bleibt er und geht gleich wieder ins Konto
      if (how === 'take' && (row || decide)) { // Stand aus dem Konto übernehmen. Ist dort nichts, fängt das Handy leer an.
        syncApply(d || {}, decide ? null : S.active);
        syncMark(row ? Number(row.rev) : 0, row ? syncHash(syncText()) : '', row ? syncIndex(dataPayload()) : {});
        if (row && back) lostBack(); syncShow(); return 'ok';
      }
      if (row) { syncApply(syncMerge(dataPayload(), d, ACC.fresh ? null : syncBase()), S.active); syncMark(Number(row.rev), '', syncIndex(d)); if (back) lostBack(); syncShow(); } else { syncMark(0, '', {}); lostWarn(); }
      decide = null;
    } else if (!rev && ACC.rev) { ACC.rev = 0; ACC.hash = ''; }
    const text = syncText(), hash = syncHash(text), ix = syncIndex(dataPayload());
    if (hash === ACC.hash || (!ACC.rev && accEmpty())) return 'ok';
    let next;
    try { next = await srvMe('/rest/v1/rpc/save_state', { body: `{"p_data":${text},"p_base":${ACC.rev || 0}}` }); }
    catch (e) {
      if (e.code === '23503') { ACC.expired = true; ACC.gone = true; accSave(); throw { text: accGoneText() }; }
      if (e.code === '23514' || e.status === 413) throw { text: 'Deine Daten sind zu groß fürs Konto. Speicher bitte ein Backup.' };
      throw e;
    }
    if (gone()) return 'error';
    if (next != null) { save(); syncMark(Number(next), hash, ix); return 'ok'; }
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
  // Sonst ginge der leere Stand gleich nach oben, und die letzte Kopie wäre auch weg
  if (ACC && !ACC.lost && accLost()) { Object.assign(ACC, { fresh: true, lost: true, foreign: false, choice: false, rev: 0, hash: '' }); accSave(); }
  const old = brokenRead(); if (old && old.seen && ACC && !ACC.lost && Date.now() - old.at > 30 * DAY) brokenDrop(); // längst ersetzt, nimmt nur noch Platz weg
  // Nach dem Update aus einer Version ohne Verzeichnis: Ist seit dem letzten Abgleich nichts neu, ist dieser Stand der gemeinsame
  if (ACC && ACC.rev && !ACC.fresh && !ACC.choice && !syncDirty() && !syncBase()) syncMark(ACC.rev, ACC.hash, syncIndex(dataPayload()));
  if (ACC) syncNow();
}

/* ---------- Aktionen ---------- */
const accStill = () => (ACC && ACC.lost ? '' : ' Deine Daten auf diesem Handy sind noch da.'), accGoneText = () => 'Dieses Konto gibt es nicht mehr.' + accStill();
function accForm() { if (!S.ui.acc) S.ui.acc = { mode: ACC ? (ACC.gone ? 'signup' : 'home') : 'login', f: { email: (ACC && ACC.email) || '', password: '', repeat: '', old: '', invite: '', code: '', age16: false, consent: false, wipe: false }, busy: false, error: '', note: '', show: false, guess: '', kept: '' }; return S.ui.acc; }
/* Häufige Vertipper bei der Adresse: ein Zeichen neben einem bekannten Anbieter */
const MAIL_HOSTS = ['gmail.com', 'googlemail.com', 'gmx.de', 'gmx.net', 'web.de', 't-online.de', 'outlook.com', 'outlook.de', 'hotmail.com', 'hotmail.de', 'icloud.com', 'yahoo.de', 'yahoo.com', 'freenet.de', 'posteo.de'];
function nearWord(a, b) { // genau ein Zeichen zu viel, zu wenig, falsch oder zwei vertauscht
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
function mailGuess(mail) {
  const [who, host] = str(mail).toLowerCase().split('@'); if (!host || MAIL_HOSTS.includes(host) || ['gmx.at', 'gmx.ch', 'yahoo.at'].includes(host)) return '';
  const hit = host === 'gmail.de' ? 'gmail.com' : MAIL_HOSTS.find((h) => nearWord(host, h) || (h.split('.')[0] === host.split('.')[0] && nearWord(host.split('.')[1] || '', h.split('.')[1])));
  return hit ? `${who}@${hit}` : '';
}
/* Neues Handy: erst das Konto, dann der Einstieg. Wer schon Daten auf dem Handy hat, wird nie ausgesperrt. */
const GATE_VIEWS = ['konto', 'datenschutz', 'quellen'];
const accGate = () => ACC_ON && !ACC && obEmpty();
function accMode(mode) { const a = accForm(); a.mode = mode; a.error = ''; a.note = ''; a.busy = false; a.guess = ''; Object.assign(a.f, { code: '', old: '', repeat: '', wipe: false }); if (['password', 'delete', 'home'].includes(mode)) a.f.password = ''; }
async function accEnter(s) {
  const gate = accGate(), old = ACC || accRead(), same = old && old.uid === s.user.id;
  ACC = Object.assign({ uid: s.user.id, email: s.user.email || '', last: 0 }, accTokens(s), same ? { rev: old.rev, hash: old.hash, last: old.last, fresh: old.fresh, foreign: old.foreign, lost: old.lost } : { rev: 0, hash: '', fresh: true, foreign: (!!old && (!old.fresh || old.foreign)) || accFlag(PAST_KEY) });
  accFlag(OUT_KEY, false); accSave(); S.ui.acc = null; accForm().busy = true;
  return accAfter(await syncNow(), gate);
}
function accAfter(r, gate, clean) { // clean = gerade alles vom Handy genommen
  const a = accForm(); a.busy = false; a.mode = 'home'; parked = {};
  if (r === 'choice') { a.mode = 'choice'; render(); return; }
  if (r === 'ok') accFlag(PAST_KEY, false); // ab hier gehören die Daten auf dem Handy zu diesem Konto
  const hello = str(S.me.name) ? `Hallo ${str(S.me.name)}. ` : '';
  if (!accEmpty()) obWrite('fertig');
  if (r === 'error') { a.error = syncErr; render(); return; }
  if (accEmpty()) { // neues Konto, noch nichts eingetragen: weiter mit dem Einstieg
    if ((gate || clean) && obRead() === 'fertig') obWrite('');
    obBoot(); if (S.ui.ob) { S.ui.ob.safari = false; S.ui.acc = null; go('start'); return; }
  }
  if (gate) { S.ui.ob = null; S.ui.acc = null; S.ui.flash = `${hello}Du bist angemeldet. Deine Daten sind da.`; go('start'); return; }
  a.note = `${hello}Du bist angemeldet. Deine Daten sind im Konto gesichert.`; S.ui.confirm = null; pageTo(0); go('konto');
}
async function accSubmit() {
  const a = accForm(), f = a.f; if (a.busy) return;
  const email = str(f.email).toLowerCase(), fail = (t, k) => { a.error = t; a.bad = k || ''; a.busy = false; render(); showErr('.acc-form .err'); };
  a.error = ''; a.note = ''; a.bad = '';
  if (['login', 'signup', 'forgot'].includes(a.mode) && !/^\S+@\S+\.\S+$/.test(email)) return fail(email ? 'Prüf bitte deine E-Mail-Adresse.' : 'Trag deine E-Mail-Adresse ein.', 'email');
  if (a.mode === 'login' && !f.password) return fail('Trag dein Passwort ein.', 'password');
  if (['password', 'delete'].includes(a.mode) && !(a.mode === 'delete' ? f.password : f.old)) return fail('Trag dein jetziges Passwort ein.', a.mode === 'delete' ? 'password' : 'old');
  if (['signup', 'reset', 'password'].includes(a.mode) && f.password.length < 8) return fail('Das Passwort braucht mindestens 8 Zeichen.', 'password');
  if (['signup', 'reset', 'password'].includes(a.mode) && !a.show && f.repeat !== f.password) return fail('Die beiden Passwörter sind nicht gleich. Mit „Anzeigen“ siehst du, was du getippt hast.', 'repeat');
  if (a.mode === 'signup' && !str(f.invite)) return fail('Trag deinen Einladungscode ein.', 'invite');
  if (a.mode === 'signup' && !f.age16) return fail(`Ein Konto geht erst ab ${AGE_MIN} Jahren. Setz den Haken, wenn du alt genug bist.`, 'age16');
  if (a.mode === 'signup' && !f.consent) return fail('Bitte stimm der Speicherung deiner Daten zu.', 'consent');
  if (a.mode === 'signup' && a.kept !== email) { a.guess = mailGuess(email); if (a.guess) { a.busy = false; render(); return; } }
  if (['reset', 'confirm'].includes(a.mode) && !/^\d{6,10}$/.test(str(f.code).replace(/\s/g, ''))) return fail('Trag den Code aus der E-Mail ein.', 'code');
  const code = str(f.code).replace(/\s/g, '');
  a.busy = true; render();
  try {
    if (a.mode === 'login') await accEnter(await srv('/auth/v1/token?grant_type=password', { body: { email, password: f.password } }));
    else if (a.mode === 'signup') {
      const s = await srv('/auth/v1/signup', { body: { email, password: f.password, data: { invite: str(f.invite), consent_at: new Date().toISOString(), consent_v: PRIVACY_V } } });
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
    else if (a.mode === 'password') { await accProof(f.old); await srvMe('/auth/v1/user', { method: 'PUT', body: { password: f.password } }); S.ui.acc = null; accForm().note = 'Dein Passwort ist geändert.'; render(); }
    else if (a.mode === 'delete') { await accProof(f.password); await accDelete(f.wipe); }
  } catch (e) {
    if (e instanceof Error) throw e;
    if (e.code === 'email_not_confirmed') { accMode('confirm'); render(); return; }
    const wrong = e.code === 'invalid_credentials' || e.code === 'invalid_grant';
    if (wrong && ['password', 'delete'].includes(a.mode)) { fail('Das jetzige Passwort stimmt nicht.', a.mode === 'delete' ? 'password' : 'old'); return; }
    if (wrong && a.mode === 'login' && ACC && ACC.expired && email === ACC.email) { fail('E-Mail oder Passwort stimmt nicht. Hast du das Konto auf einem anderen Gerät gelöscht, gibt es das Konto nicht mehr.' + accStill()); return; }
    fail(accError(e));
  }
}
/* Passwort noch einmal prüfen, bevor etwas Wichtiges passiert */
const accProof = (password) => srv('/auth/v1/token?grant_type=password', { body: { email: ACC.email, password } });
/* Alles von diesem Gerät entfernen. Danach startet die App wie neu. */
function wipeDevice(keep) {
  clearTimeout(saveTimer); clearTimeout(syncT); ACC = null; chatForget(); claudeDrop(); parked = {};
  try { Object.keys(localStorage).filter((k) => /^satzbuch\./.test(k) && !['satzbuch.theme', 'satzbuch.schrift', 'satzbuch.testserver'].concat(keep || []).includes(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
  location.replace(location.pathname);
}
/* Warum Abmelden gerade nicht geht, sonst leer. Wird gefragt, bevor „Abmelden?“ etwas verspricht */
const LOGOUT_SYNC = 'Deine letzten Änderungen sind noch nicht im Konto. Geh online und versuch es noch einmal, sonst gingen sie verloren.';
const logoutStop = () => (S.active ? 'Schließ erst dein laufendes Training ab. Es wird erst danach im Konto gesichert.' : navigator.onLine === false && syncDirty() ? LOGOUT_SYNC : '');
async function accLogout() {
  const a = accForm(); S.ui.confirm = null; a.note = ''; a.stop = logoutStop();
  if (a.stop) { render(); return; }
  a.busy = true; render();
  const r = await syncNow(); a.busy = false;
  if (r !== 'ok' || syncDirty()) { a.stop = LOGOUT_SYNC; render(); showErr('#acc-stop'); return; }
  await pushOff();
  try { await srvMe('/auth/v1/logout?scope=local', {}); } catch (e) { /* offline: die Anmeldung läuft von selbst ab */ }
  accFlag(OUT_KEY, true); wipeDevice([OUT_KEY]);
}
async function accDelete(wipe) {
  await pushOff();
  await srvMe('/rest/v1/rpc/delete_me', { body: {} });
  if (wipe) { wipeDevice(); return; }
  accLeave(); S.ui.acc = null; accForm().note = 'Dein Konto ist gelöscht. Deine Daten sind nur noch auf diesem Handy.'; render();
}
/* Konto vom Gerät lösen, die Daten bleiben. Der Merker sorgt dafür, dass ein anderes Konto sie nie ohne Nachfrage bekommt. */
function accLeave() { clearTimeout(syncT); chatForget(); claudeDrop(); pushOff(); ACC = null; accSave(); syncErr = ''; accFlag(PAST_KEY, !accEmpty()); try { localStorage.removeItem(BASE_KEY); } catch (e) { /* storage blocked */ } }
function accAct(act, ds) {
  const a = accForm();
  switch (act) {
    case 'acc-mode': a.session = null; accMode(ds.val); render(); pageTo(0); break;
    case 'acc-show': a.show = !a.show; render(); break;
    case 'acc-sync': a.note = ''; a.error = ''; a.stop = ''; syncNow(); break;
    case 'acc-ask':
      a.note = ''; a.error = ''; a.stop = ds.val === 'acc-logout' ? logoutStop() : ''; if (a.stop) { render(); showErr('#acc-stop'); break; }
      S.ui.confirm = { kind: ds.val }; render(); scrollToOpen('.confirm'); break;
    case 'acc-ask-no': S.ui.confirm = null; render(); break;
    case 'acc-logout': accLogout(); break;
    case 'acc-guess': a.f.email = ds.val === 'ja' ? a.guess : a.f.email; a.kept = str(a.f.email).toLowerCase(); a.guess = ''; accSubmit(); break;
    case 'acc-detach': { const other = ACC && (ACC.foreign || accFlag(PAST_KEY)); accLeave(); if (!other) accFlag(PAST_KEY, false); S.ui.confirm = null; S.ui.acc = null; render(); break; }
    case 'acc-merge': case 'acc-take': S.ui.confirm = null; a.busy = true; render(); syncNow(act === 'acc-take' ? 'take' : 'merge').then((r) => accAfter(r, false, act === 'acc-take')); break;
  }
}

/* ---------- Seiten ---------- */
const accWhen = (t) => (!t ? 'noch nie' : dayKey(t) === dayKey(Date.now()) ? `heute um ${new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}` : `am ${dateShort(t)}`);
const accRow = () => (ACC_ON ? rowLink('user', 'Konto', !ACC ? 'Anmelden' : ACC.expired ? 'Neu anmelden' : ACC.choice ? 'Auswahl offen' : 'Angemeldet', 'konto') : '');
function accNotice() {
  if (!ACC || !(ACC.expired || ACC.choice) || (ACC.lost && !ACC.gone)) return ''; // lost: Das sagt schon der Streifen ganz oben
  return `<section class="panel acc-note"><strong>${ACC.gone ? 'Dein Konto gibt es nicht mehr' : ACC.expired ? 'Du bist abgemeldet' : 'Deine Anmeldung ist noch nicht fertig'}</strong><p class="small muted">Deine Daten ${ACC.lost ? 'werden' : 'sind auf diesem Handy, werden aber'} gerade nicht im Konto gesichert.</p>
    <button class="btn" type="button" data-act="go" data-to="konto">${ACC.gone ? 'Ansehen' : ACC.expired ? 'Neu anmelden' : 'Weiter'}</button></section>`;
}
/* Streifen ganz oben: Die Daten auf diesem Handy waren beim Start weg oder unlesbar */
function lostWarn() {
  const el = $('#lostwarn'), b = brokenRead(), acc = !!ACC && !!ACC.lost && !ACC.gone, on = acc || (!!b && !b.seen); if (!el) return;
  el.hidden = !on; if (!on) { el.innerHTML = ''; return; }
  const [t, btn] = acc ? [`<strong>Deine Daten fehlen gerade auf diesem Handy.</strong> ${ACC.expired ? 'Melde dich neu an, dann kommen sie aus deinem Konto zurück.' : 'Sie kommen aus deinem Konto zurück, sobald du wieder Verbindung hast.'}`,
    ACC.expired ? '<button class="btn" type="button" data-act="go" data-to="konto">Neu anmelden</button>' : '<button class="btn" type="button" data-act="lost-get">Jetzt holen</button>']
    : ['<strong>Deine Daten auf diesem Handy lassen sich nicht mehr lesen.</strong> Speicher sie als Datei und schreib uns, vielleicht ist noch etwas zu retten. Hast du ein Konto oder ein Backup, holst du sie damit zurück.',
      '<button class="btn" type="button" data-act="lost-save">Als Datei speichern</button><button class="btn" type="button" data-act="lost-hide">Ausblenden</button>'];
  el.innerHTML = `<div class="wrap"><p>${t}</p><div class="btn-row">${btn}</div></div>`;
}
/* Der Stand aus dem Konto ist da. Der unlesbare Rest bleibt noch eine Weile unter „Einstellungen und Backup“ */
function lostBack() { lostWarn(); S.ui.flash = 'Deine Daten sind wieder da. Sie kommen aus deinem Konto.'; }
const accBad = (k) => (S.ui.acc.bad === k ? ' bad' : ''), badAttr = (k) => (S.ui.acc.bad === k ? 'aria-invalid="true"' : '');
/* Berichtigt: Rahmen und Meldung verschwinden sofort */
function accFixed(k, el) { const a = accForm(); if (a.bad !== k) return; a.bad = ''; a.error = ''; el.removeAttribute('aria-invalid'); const l = el.closest('.bad'), e = document.querySelector('.acc-form .err'); if (l) l.classList.remove('bad'); if (e) e.remove(); }
function accInput(k, label, type, attrs) { const a = S.ui.acc; return `<label class="field${accBad(k)}">${label}<input id="acc-${k}" ${badAttr(k)} type="${type}" value="${esc(a.f[k])}" autocapitalize="none" autocorrect="off" spellcheck="false" ${attrs || ''} data-bind="acc" data-f="${k}"></label>`; }
function accPass(label, isNew, k) {
  const a = S.ui.acc, type = a.show ? 'text' : 'password';
  return `<div class="acc-pass">${accInput(k || 'password', label, type, `autocomplete="${isNew ? 'new-password' : 'current-password'}"`)}<button class="link" type="button" data-act="acc-show" aria-pressed="${a.show}">${a.show ? 'Verbergen' : 'Anzeigen'}</button></div>${isNew && !a.show ? accInput('repeat', 'Passwort wiederholen', type, 'autocomplete="new-password"') : ''}`;
}
const accMail = () => accInput('email', 'E-Mail', 'email', 'autocomplete="username" inputmode="email"');
const accCode = () => accInput('code', 'Code aus der E-Mail', 'text', 'autocomplete="one-time-code" inputmode="numeric" maxlength="12"');
const accLink = (mode, label) => `<button class="link" type="button" data-act="acc-mode" data-val="${mode}">${label}</button>`;
/* Formulare: [Titel, Text, Felder, Knopf, Verweise] */
const ACC_FORMS = {
  login: () => ['Anmelden', ACC && ACC.expired ? (ACC.lost ? 'Melde dich neu an, dann kommen deine Daten aus deinem Konto zurück.' : 'Melde dich neu an, damit deine Daten wieder im Konto gesichert werden.') : 'Dann sind deine Pläne und Trainings auf jedem Handy da.', accMail() + accPass('Passwort'), 'Anmelden', accLink('forgot', 'Passwort vergessen?') + accLink('signup', 'Konto erstellen')],
  signup: () => ['Konto erstellen', ACC && ACC.gone ? `${accGoneText()} Du kannst ein neues Konto anlegen${ACC.lost ? '' : ' und sie mitnehmen'}.` : 'Deine Daten werden gesichert und sind nach einem Handywechsel wieder da. Satzbuch ist kostenlos und noch im Test: Es kann mal haken, sag dann einfach Bescheid.', `${accInput('invite', 'Einladungscode', 'text', 'autocomplete="off" maxlength="20"')}${accMail()}${accPass('Passwort (mindestens 8 Zeichen)', true)}
    <label class="acc-check${accBad('age16')}"><input type="checkbox" id="acc-age16" ${badAttr('age16')} ${S.ui.acc.f.age16 ? 'checked' : ''} data-bind="acc" data-f="age16"><span>Ich bin mindestens ${AGE_MIN} Jahre alt.</span></label>
    <label class="acc-check${accBad('consent')}"><input type="checkbox" id="acc-consent" ${badAttr('consent')} ${S.ui.acc.f.consent ? 'checked' : ''} data-bind="acc" data-f="consent"><span>Ich stimme zu, dass meine Trainings-, Ernährungs- und Körperdaten in meinem Konto gespeichert werden. Darunter sind auch Gesundheitsdaten, zum Beispiel Gewicht, Umfänge, Beschwerden, Allergien, eine Schwangerschaft und Notizen, wenn ich sie eintrage. Das kann ich jederzeit beenden, indem ich das Konto lösche.</span></label>
    ${accGuess()}`, 'Konto erstellen', accLink('login', 'Ich habe schon ein Konto')],
  confirm: () => ['E-Mail bestätigen', `Wir haben dir einen Code an ${esc(S.ui.acc.f.email)} geschickt. Schau auch im Spam-Ordner nach.`, accCode(), 'Bestätigen', accLink('login', 'Zurück zur Anmeldung')],
  forgot: () => (SERVER.mail ? ['Passwort vergessen', 'Wir schicken dir einen Code, mit dem du ein neues Passwort setzt.', accMail(), 'Code schicken', accLink('login', 'Zurück zur Anmeldung')]
    : ['Passwort vergessen', 'In der Testphase geht das noch nicht von allein. Melde dich bei der Person, die dich eingeladen hat. Sie kann dir ein neues Passwort setzen.', '', '', accLink('login', 'Zurück zur Anmeldung')]),
  reset: () => ['Neues Passwort', `Gibt es ein Konto zu ${esc(S.ui.acc.f.email)}, ist jetzt ein Code unterwegs. Schau auch im Spam-Ordner nach.`, (S.ui.acc.session ? '' : accCode()) + accPass('Neues Passwort (mindestens 8 Zeichen)', true), 'Passwort speichern', accLink('forgot', 'Code neu anfordern') + accLink('login', 'Zurück zur Anmeldung')],
  password: () => ['Passwort ändern', '', `<input type="email" autocomplete="username" value="${esc(ACC ? ACC.email : '')}" hidden>${accInput('old', 'Jetziges Passwort', S.ui.acc.show ? 'text' : 'password', 'autocomplete="current-password"')}${accPass('Neues Passwort (mindestens 8 Zeichen)', true)}`, 'Passwort speichern', accLink('home', 'Abbrechen')],
  delete: () => ['Konto löschen', 'Dein Konto und alle Daten darin werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.', `<input type="email" autocomplete="username" value="${esc(ACC ? ACC.email : '')}" hidden>${accPass('Dein Passwort')}
    <label class="acc-check"><input type="checkbox" id="acc-wipe" ${S.ui.acc.f.wipe ? 'checked' : ''} data-bind="acc" data-f="wipe"><span>Auch die Daten auf diesem Handy löschen. Ohne Haken bleiben sie hier, zum Beispiel für ein Backup.</span></label>`, 'Konto endgültig löschen', accLink('home', 'Abbrechen')]
};
const accGuess = () => (S.ui.acc.guess ? `<div class="confirm" role="alert"><strong>Meinst du ${esc(S.ui.acc.guess)}?</strong><p class="small">Mit einer falschen Adresse kommst du später nicht mehr in dein Konto.</p><div class="btn-row"><button class="btn primary" type="button" data-act="acc-guess" data-val="ja">Ja, ändern</button><button class="btn" type="button" data-act="acc-guess" data-val="nein">Nein, so lassen</button></div></div>` : '');
const legalLinks = () => `<p class="legal"><button class="link" type="button" data-act="go" data-to="datenschutz">Datenschutz</button>${SERVER.imprint ? `<a class="link" href="${esc(SERVER.imprint)}" target="_blank" rel="noopener">Impressum</a>` : ''}</p>`;
function viewAccount() {
  if (!ACC_ON) return '<section class="panel"><p>Konten gibt es in dieser Version noch nicht.</p></section>';
  const a = accForm();
  if (ACC && ACC.choice) a.mode = 'choice';
  else if (ACC && !ACC.expired && !['password', 'delete', 'home'].includes(a.mode)) a.mode = 'home';
  else if ((!ACC || ACC.expired) && ['home', 'choice', 'password', 'delete'].includes(a.mode)) a.mode = ACC && ACC.gone ? 'signup' : 'login';
  const msg = `${a.note ? `<p class="copied" role="status">${esc(a.note)}</p>` : ''}${a.error ? `<p class="err" role="alert">${esc(a.error)}</p>` : ''}`, off = a.busy ? ' disabled' : '', ask = S.ui.confirm && S.ui.confirm.kind;
  const none = ACC && ACC.choice === 'leer', name = str(S.me.name); // neues Konto, noch nichts drin
  if (a.mode === 'choice') return `<section class="panel"><h2>${none ? 'Daten mitnehmen?' : 'Welche Daten sollen gelten?'}</h2>
      <p class="small muted">${ACC.foreign ? 'Auf diesem Handy liegen Daten aus einem anderen Konto.' : 'Auf diesem Handy und in deinem Konto liegen schon Daten.'}${none ? ' Dein neues Konto ist noch leer.' : ''}${ACC.foreign ? ' Gehören sie nicht dir, nimm sie nicht mit.' : ''}</p>${msg}
      <p class="small">Auf diesem Handy: <span class="num">${name ? `${esc(name)}, ` : ''}${nOf(S.workouts.length, 'Training', 'Trainings')}, ${nOf(S.plans.length, 'Plan', 'Pläne')}</span></p>
      <button class="btn${ACC.foreign ? '' : ' primary'} big" type="button" data-act="acc-merge"${off}>${none ? 'Ins neue Konto mitnehmen' : 'Beides zusammenführen'}</button>
      ${ask === 'acc-take' ? `<div class="confirm"><strong>Daten auf diesem Handy ${none ? 'löschen' : 'ersetzen'}?</strong><p class="small">Was nur auf diesem Handy ist, wird gelöscht, auch ein laufendes Training. Speicher vorher ein Backup, wenn du es noch brauchst.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="acc-take">${none ? 'Löschen und leer anfangen' : 'Ersetzen'}</button><button class="btn" type="button" data-act="data-open">Backup speichern</button><button class="btn" type="button" data-act="acc-ask-no">Abbrechen</button></div></div>`
    : `<button class="btn big" type="button" data-act="acc-ask" data-val="acc-take"${off}>${none ? 'Leer anfangen' : 'Nur die Daten aus dem Konto nehmen'}</button>`}
      <button class="btn ghost" type="button" data-act="acc-detach"${off}>Anmeldung abbrechen</button></section>`;
  if (a.mode === 'home') {
    const open = syncDirty();
    if (a.stop && !S.active && !open && !syncErr) a.stop = ''; // inzwischen gesichert, die Absage gilt nicht mehr
    return `${msg}<section class="panel"><h2 class="acc-mail">${esc(ACC.email)}</h2>
      <p class="small ${syncErr ? 'err' : 'muted'}" role="status">${syncRun ? 'Wird gerade gesichert …' : syncErr ? esc(syncErr) : open ? 'Es gibt Änderungen, die noch nicht gesichert sind.' : `Alles gesichert, zuletzt ${endDot(accWhen(ACC.last))}`}</p>
      <p class="small muted">Die App gleicht deine Daten von allein ab, sobald du Internet hast. Ohne Internet trainierst du ganz normal weiter. Ein laufendes Training wird gesichert, wenn du es abschließt.</p>
      <button class="btn" type="button" data-act="acc-sync"${syncRun ? ' disabled' : ''}>Jetzt abgleichen</button></section>
    <section class="panel links"><button class="row-link" type="button" data-act="acc-mode" data-val="password">${svgI('pen', 24)}<strong>Passwort ändern</strong>${svgI('chev', 16)}</button>${rowLink('info', 'Datenschutz', '', 'datenschutz')}</section>
    ${a.stop ? `<p class="err" id="acc-stop" role="alert">${esc(a.stop)}</p>` : ''}
    ${ask === 'acc-logout' ? `<div class="confirm calm"><strong>Abmelden?</strong><p class="small">Deine Daten bleiben im Konto und werden von diesem Handy entfernt. Nach dem Anmelden sind sie wieder da.</p><div class="btn-row"><button class="btn primary" type="button" data-act="acc-logout">Abmelden</button><button class="btn" type="button" data-act="acc-ask-no">Abbrechen</button></div></div>`
    : `<button class="btn big" type="button" data-act="acc-ask" data-val="acc-logout"${off}>${a.busy ? 'Einen Moment …' : 'Abmelden'}</button>`}
    <button class="btn ghost danger acc-del" type="button" data-act="acc-mode" data-val="delete"${off}>Konto löschen …</button>`;
  }
  const [title, sub, fields, button, links] = ACC_FORMS[a.mode]();
  return `<form class="panel acc-form" data-acc="1" novalidate><h2>${title}</h2>${sub ? `<p class="small muted">${sub}</p>` : ''}${button ? '' : msg}${fields}${button ? msg : ''}
    ${button ? `<button class="btn ${a.mode === 'delete' ? 'danger solid' : 'primary'} big" type="submit"${off}>${a.busy ? 'Einen Moment …' : button}</button>` : ''}<div class="acc-links">${links}</div>
    ${ACC && ACC.expired && !ACC.gone && !ACC.lost ? `<p class="small muted">${accStill().trim()}</p>` : ''}</form>${['login', 'signup'].includes(a.mode) ? legalLinks() : ''}
  ${a.mode === 'login' && !ACC && !obEmpty() ? '<p class="small muted">Ohne Anmeldung liegen deine Daten nur auf diesem Handy.</p>' : ''}`;
}
const PRIVACY_V = '2026-12-28'; // Fassung von Zustimmung und Datenschutztext, bei jeder Änderung daran hochsetzen. Der Server merkt sie sich beim Anlegen des Kontos
const textPanel = (h, t) => `<section class="panel"><h3>${h}</h3>${t.filter(Boolean).map((x) => `<p class="small">${x}</p>`).join('')}</section>`;
const extLink = (url, label) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
function viewPrivacy() {
  const p = textPanel;
  return p('Anbieter und Verantwortlicher', [[SERVER.operator, SERVER.address, SERVER.contact].filter(Boolean).map(esc).join('<br>') || 'Noch offen', SERVER.imprint ? extLink(SERVER.imprint, 'Vollständiges Impressum') : ''])
    + p('Ohne Konto', ['Deine Pläne, Trainings, Ernährung und Körperwerte liegen nur auf deinem Handy. Wir können sie nicht sehen.'])
    + p('Mit Konto', [`Ein Konto geht erst ab ${AGE_MIN} Jahren.`, 'Wir speichern deine E-Mail-Adresse, dein Passwort in verschlüsselter Form, deinen Einladungscode, wann du welcher Fassung dieses Textes zugestimmt hast, und deine Daten aus der App: Pläne, Trainings, Ernährung, Gewicht, Umfänge, Größe, Alter, Geschlecht, Name, Notizen und worauf dein Plan Rücksicht nehmen soll (zum Beispiel Knie, Blutdruck oder Schwangerschaft), dazu dein Essensplan mit Allergien, Unverträglichkeiten und dem, was du nicht isst, soweit du das einträgst.',
      'Ein Teil davon sind Gesundheitsdaten, zum Beispiel Gewicht, Beschwerden, Allergien oder eine Schwangerschaft. Wir speichern sie nur, weil du beim Erstellen des Kontos zugestimmt hast, und nur, um deine Daten zu sichern und auf deinen Geräten anzuzeigen. Keine Werbung, kein Verkauf, keine Auswertung.',
      'Die Daten liegen beim Dienst Supabase in einem Rechenzentrum in der EU. Supabase ist eine Firma aus den USA und arbeitet dabei in unserem Auftrag. Andere Nutzer sehen deine Daten nicht. Der Betreiber könnte sie technisch einsehen und tut das nur, wenn es für Hilfe oder Sicherheit nötig ist.'])
    + p('Rechtsgrundlage und Dauer', ['Dein Konto verwalten wir, damit du die App nutzen kannst (Art. 6 Abs. 1 b DSGVO). Gesundheitsdaten speichern wir nur mit deiner Zustimmung (Art. 9 Abs. 2 a DSGVO). Du kannst sie jederzeit zurücknehmen, indem du dein Konto löschst.', 'Wir speichern alles, solange dein Konto besteht. Damit nichts verloren geht, heben wir auch die letzten fünf Stände auf. Löschst du dein Konto, ist alles sofort weg. Sicherungskopien beim Dienst verschwinden danach von selbst.'])
    + p('Gemeinsame Produktliste', ['Suchst du mit Konto ein Lebensmittel, schaut die App auch in dieser Liste nach. Dein Suchwort oder der Barcode geht dafür an unseren Server.', 'Legst du ein Produkt mit Barcode selbst an, kannst du es für alle Satzbuch-Nutzer teilen. Das passiert nur, wenn du den Haken setzt. Andere sehen dann Barcode, Name, Marke und Nährwerte, aber nicht, von wem es kommt. Nimmst du den Haken wieder weg, verschwindet das Produkt aus der Liste.', 'Wir speichern intern, wer es angelegt hat, um Missbrauch zu verhindern. Löschst du dein Konto, wird diese Verbindung entfernt, ein geteiltes Produkt bleibt in der Liste.', 'Meldest du ein Produkt als falsch, speichern wir das zusammen mit deinem Konto, damit jeder nur einmal melden kann.'])
    + (PUSH_ON ? p('Benachrichtigungen', ['Schaltest du Benachrichtigungen ein, speichern wir eine technische Adresse deines Handys, deine Zeitzone und wann du woran erinnert werden willst. Während einer Trainingspause steht auf dem Server auch, wann sie endet und welche Übung danach kommt. Das wird gleich danach gelöscht.', 'Zugestellt werden die Nachrichten über den Dienst deines Geräts, zum Beispiel von Apple oder Google, beides Firmen aus den USA. Der Inhalt ist verschlüsselt, lesen kann ihn nur dein Handy. Der Dienst sieht aber, dass und wann Satzbuch dir etwas schickt.', 'Schaltest du sie aus oder meldest du dich ab, löschen wir die Adresse sofort.']) : '')
    + p('Löschen und mitnehmen', ['Unter „Konto“ löschst du dein Konto mit allen Daten sofort und auf Wunsch auch die Daten auf deinem Handy.', 'Unter „Einstellungen und Backup“ speicherst du alles, was du in der App eingetragen hast, als Datei. E-Mail-Adresse und Zeitpunkt der Zustimmung sind nicht darin, die nennen wir dir auf Anfrage.'])
    + p('Andere Dienste', [`Die App wird über GitHub Pages ausgeliefert${FONTS_LOCAL ? '' : ', die Schriften kommen von Google Fonts'}. ${FONTS_LOCAL ? 'GitHub ist eine Firma' : 'Beides sind Firmen'} aus den USA. Suchst du ein Lebensmittel oder scannst du einen Barcode, fragt die App Open Food Facts in Frankreich. Diese Dienste sehen dabei deine IP-Adresse, aber nicht deine Trainingsdaten.`, `An Claude geht${SERVER.label || CHAT_ON ? ' sonst' : ''} nur, was du selbst kopierst und dort einfügst.`])
    + (SERVER.label ? p('Foto der Nährwerttabelle', ['Fotografierst du die Nährwerttabelle einer Packung, geht das Foto über unseren Server an Claude, eine KI der Firma Anthropic in den USA. Sie liest die Werte ab. Dein Name, deine E-Mail und deine Daten aus der App gehen nicht mit.', 'Wir speichern das Foto nicht, nur wie viele Fotos du am Tag machst. Anthropic löscht es in der Regel innerhalb von 30 Tagen, bei Verdacht auf Missbrauch später.', 'Das passiert nur, wenn du selbst auf „Nährwerttabelle fotografieren“ tippst. Du kannst die Werte auch immer von Hand eintragen.']) : '')
    + (CHAT_ON ? p('Coach', [`Den Coach gibt es ab ${CHAT_AGE} Jahren und erst, wenn du ihn einschaltest. Stellst du eine Frage, gehen sie, der letzte Teil des Gesprächs und eine Zusammenfassung deiner Daten über unseren Server an Anthropic in den USA: Ziel, Erfahrung, Alter, Geschlecht, Größe, Gewicht, Beschwerden, Plan, letzte Trainings und Ernährung. Dein Name und deine E-Mail gehen nicht mit.`, 'Wir speichern deine Fragen und die Antworten nicht, nur wie viele Fragen du am Tag stellst. Anthropic löscht sie in der Regel nach 30 Tagen, bei Verdacht auf Missbrauch später. Der Verlauf liegt nur auf deinem Handy.', 'Deine Zustimmung beendest du im Coach unter „Löschen oder ausschalten“. Danach geht nichts mehr dorthin.']) : '')
    + p('Deine Rechte', ['Du kannst Auskunft, Berichtigung, Löschung und Einschränkung verlangen und deine Daten mitnehmen. Schreib dafür an die Adresse oben. Du kannst dich auch bei einer Datenschutzbehörde beschweren.', `Stand: ${keyToDate(PRIVACY_V).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}`]);
}
function viewSources() {
  const p = textPanel;
  return p('Lebensmittel', [`Produkte mit Barcode: ${extLink('https://de.openfoodfacts.org', 'Open Food Facts')}, eine offene Datenbank, veröffentlicht unter der ${extLink('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL')}.`, `Grundlebensmittel: Bundeslebensmittelschlüssel 4.0 des Max Rubner-Instituts, ${extLink('https://creativecommons.org/licenses/by/4.0/deed.de', 'CC BY 4.0')}. Die Werte liegen in der App, die Namen sind teils gekürzt.`])
    + p('Trainingsregeln', ['Wiederholungen, Sätze, Pausen, Zyklen und Deload folgen Übersichtsarbeiten und Leitlinien aus der Sportwissenschaft. Wo die Forschung keine genaue Zahl hergibt, nimmt die App bewährte Werte aus der Praxis.', 'Gut belegt ist zum Beispiel, wie viele Sätze pro Muskel sich lohnen. Wann eine leichte Woche kommt und in welchen Schritten das Gewicht steigt, ist vor allem Erfahrung.', 'Die App ersetzt keinen Arzt und keinen Trainer, der dir zusieht.'])
    + p('Kalorien und Körper', ['Grundumsatz nach Mifflin und St Jeor, Eiweiß nach Übersichtsarbeiten zu Krafttraining. Alle Werte sind Schätzungen. Dein Gewicht über mehrere Wochen zeigt, ob sie zu dir passen.'])
    + p('Essensplan', [`Was wie oft vorkommt, orientiert sich am ${extLink('https://www.dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis/', 'Ernährungskreis der DGE')}. „Wenig Fleisch“ kommt ihm am nächsten. Damit genug Eiweiß zusammenkommt, gibt es mehr Eier und Fisch, als dort empfohlen wird, bei „Alles“ auch mehr Fleisch.`, `Bei Allergien fallen Zutaten nach den ${extLink('https://www.verbraucherzentrale.nrw/kennzeichnung-von-allergenen-und-zusatzstoffen-94938', '14 Allergenen')} weg, die in der EU auf der Packung stehen müssen. Bei Histamin folgt die Auswahl einem ${extLink('https://www.mri.tum.de/sites/default/files/2023-07/histaminintoleranz_essen_und_trinken.pdf', 'Merkblatt des Klinikums rechts der Isar')}.`, 'Die Rezepte sind selbst geschrieben. Ihre Nährwerte sind aus dem Bundeslebensmittelschlüssel gerechnet.'])
    + p('Software', [`Barcode-Erkennung: ${extLink('https://github.com/zxing-js/library', 'ZXing')}, Apache-Lizenz 2.0.`, `Schriften: Barlow Condensed und Inter, ${extLink('https://openfontlicense.org', 'SIL Open Font License 1.1')}.`]);
}
