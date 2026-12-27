/* Satzbuch Coach: Fragen zum eigenen Training, beantwortet von Claude über den eigenen Server (server/functions/chat).
   Sichtbar nur, wenn in SERVER `chat: true` steht. Der Verlauf bleibt auf diesem Handy und geht weder ins Backup noch ins Konto. */
'use strict';

const CHAT_ON = ACC_ON && !!SERVER.chat;
const CHAT_KEY = 'satzbuch.chat'; // {uid, ok: Zeitpunkt der Zustimmung, msgs: [{r: 'u'|'a', t, at}]}
const CHAT_AGE = 18, CHAT_MAX = 1500;
let chat = null, chatRun = null; // chatRun = {ctl, text} während einer Antwort
function chatData() {
  if (chat && ACC && chat.uid === ACC.uid) return chat;
  try { chat = JSON.parse(localStorage.getItem(CHAT_KEY) || 'null'); } catch (e) { chat = null; }
  if (!chat || !ACC || chat.uid !== ACC.uid || !Array.isArray(chat.msgs)) chat = { uid: ACC ? ACC.uid : '', ok: 0, msgs: [] };
  return chat;
}
function chatSave() { const c = chatData(); c.msgs = c.msgs.slice(-40); try { localStorage.setItem(CHAT_KEY, JSON.stringify(c)); } catch (e) { /* storage blocked */ } }
function chatForget() { if (chatRun) chatRun.ctl.abort(); chat = null; try { localStorage.removeItem(CHAT_KEY); } catch (e) { /* storage blocked */ } }

/* ---------- Was der Coach über dich weiß ----------
   Nur was für Antworten nötig ist. Name, E-Mail und Notizen mit persönlichem Inhalt bleiben draußen. */
function chatContext() {
  const L = [], f = S.profile, a = about(), p = curPlan(), day = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  L.push(`Heute: ${day(Date.now())}`);
  if (f) {
    const t = typeOf(f.type);
    L.push(`Ziel: ${t.label}, ${labelOf(t.goals, f.goal)}. Erfahrung: ${labelOf(LEVELS, baseLevel(f))}${f.did ? `, vorher gemacht: ${labelOf(DID, f.did)}` : ''}${pauseOf(f) !== 'keine' ? `, beim Start letzte regelmäßige Zeit: ${labelOf(PAUSES, f.pause)}` : ''}. ${f.days} Tage pro Woche, ${f.minutes} Minuten.${str(f.limits) ? ` Beschwerden: ${str(f.limits).slice(0, 300)}.` : ''}`);
  }
  const body = bodyLatest('weight');
  const me = [a.age ? `${a.age} Jahre` : '', a.sex ? pairLabel(SEXES, a.sex) : '', a.height ? `${fmt(a.height)} cm` : '', body ? `${fmt(body.weight, 1)} kg (${day(body.at)})` : ''].filter(Boolean); if (me.length) L.push(`Körper: ${me.join(', ')}`);
  if (p) {
    const pos = cyclePos(p), d = cycleDef(p, pos.cycle), r = weekRir(p, pos.week, pos.cycle), nd = nextDay(p);
    L.push('', p.flat ? `Plan „${p.name}“: ${p.flat === 2 ? 'ohne Wochen, alles bleibt gleich, nicht steigern' : 'ohne Wochen, jede Woche gleich'}.` : `Plan „${p.name}“: Zyklus ${pos.cycle}, Woche ${pos.week} von ${d.weeks}${pos.easy ? ', gerade ruhige Wochen zum Halten' : ''}${r ? (r.deload ? ', Deload' : `, Ziel ${r.label} im Tank`) : ''}.${d.rir && d.rir.length ? ` Im Tank pro Woche: ${d.rir.map((v) => (v == null ? '-' : v)).join(', ')} (D = Deload).` : ''}`);
    const rec = recoveryCheck(p, nd);
    p.days.forEach((x) => L.push(`- ${x.name}${nd && nd.id === x.id ? ' (als Nächstes dran)' : ''}: ${x.exercises.map((e) => { const s = nd && nd.id === x.id ? suggestion(Object.assign({}, e, { rpe: targetRpe(e, p) }), p, null, holdEx(rec, e.name)) : null; return `${e.name} ${e.sets}×${e.reps}${s && (s.weight || s.reps) ? ` [Vorschlag ${sugText(s, modeOf(e))}]` : ''}`; }).join('; ')}`));
  }
  if (S.workouts.length) {
    L.push('', 'Letzte Trainings (Gewicht×Wiederholungen, T = im Tank, bei assistierten Übungen ist das Gewicht die Hilfe):');
    S.workouts.slice(0, 8).forEach((w) => L.push(`- ${day(w.startedAt)} ${w.dayName}${w.deload ? ' (Deload)' : ''}${minutesOf(w) ? `, ${minutesOf(w)} min` : ''}: ${(w.exercises || []).map((e) => `${e.name} ${e.sets.map((s) => setShort(s, e.mode || 'kraft') + (s.rpe != null && (e.mode || 'kraft') === 'kraft' ? ` T${fmt(10 - s.rpe)}` : '')).join(', ')}`).join('; ')}`));
  }
  if (S.active) L.push('', `Läuft gerade: ${S.active.dayName}. ${S.active.exercises.map((e) => `${e.name} ${e.sets.filter((s) => s.done).map((s) => [s.w ? `${s.w} kg` : '', s.r ? `${s.r} Wdh.` : '', s.t, s.d].filter(Boolean).join(' ')).join(', ') || 'noch offen'}`).join('; ')}`);
  const own = Object.keys(S.exset).filter((k) => (S.exset[k].weights || []).length).slice(0, 12);
  if (own.length) L.push('', 'Vorhandene Gewichte am Gerät (kg):', ...own.map((k) => `- ${k}: ${S.exset[k].weights.map((v) => fmt(v, 2)).join(' / ')}`));
  const g = goals(), days = Array.from({ length: 7 }, (_, i) => daySum(shiftKey(dayKey(Date.now()), -1 - i))).filter((x) => x.n);
  L.push('', `Ernährung: ${g.none ? 'Kein Kalorienziel' : `Ziel ${fmt(g.kcal, 0)} kcal, Eiweiß ${fmt(g.protein, 0)} g${g.isDefault ? ' (Standardwert, nicht berechnet)' : ''}`}.${days.length ? ` Schnitt der letzten ${days.length} eingetragenen Tage: ${fmt(days.reduce((x, y) => x + y.kcal, 0) / days.length, 0)} kcal, ${fmt(days.reduce((x, y) => x + y.protein, 0) / days.length, 0)} g Eiweiß.` : ' Nichts eingetragen.'}`);
  return L.join('\n').slice(0, 13500);
}

/* ---------- Fragen ---------- */
const CHAT_ERR = {
  limit_user: 'Für heute hast du alle Fragen gestellt. Morgen geht es weiter.', limit_all: 'Heute haben schon sehr viele gefragt. Morgen geht es weiter.',
  not_set_up: 'Der Coach ist gerade nicht eingerichtet. Versuch es später noch einmal.', not_signed_in: 'Bitte melde dich neu an.', too_long: 'Das war zu viel auf einmal. Stell die Frage kürzer.'
};
async function chatAsk(text) {
  const c = chatData(), q = str(text).slice(0, CHAT_MAX); if (!q || chatRun || !c.ok) return;
  c.msgs.push({ r: 'u', t: q, at: Date.now() }); S.ui.chatText = ''; S.ui.chatErr = '';
  const run = chatRun = { ctl: new AbortController(), text: '' }; chatSave(); chatPaint(); chatDown();
  let end = '', err = '';
  try {
    const send = async (force) => fetch(SERVER.url + '/functions/v1/chat', { method: 'POST', signal: run.ctl.signal, cache: 'no-store', headers: { apikey: SERVER.key, 'Content-Type': 'application/json', Authorization: 'Bearer ' + await accToken(force) },
      body: JSON.stringify({ context: chatContext(), messages: c.msgs.slice(-13).map((m) => ({ role: m.r === 'a' ? 'assistant' : 'user', text: m.t })) }) });
    let res = await send(); if (res.status === 401) res = await send(true);
    if (!res.ok) { const j = await res.json().catch(() => null); throw { text: CHAT_ERR[j && j.code] || CHAT_ERR.not_set_up }; }
    const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); buf += done ? dec.decode() : dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = done ? '' : lines.pop();
      lines.filter(Boolean).forEach((l) => { let o; try { o = JSON.parse(l); } catch (e) { return; } if (o.t) run.text += o.t; if (o.end) { end = o.end; if (o.left != null) S.ui.chatLeft = o.left; } });
      const el = document.getElementById('chat-live'); if (el && run.text) { el.innerHTML = chatHtml(run.text); chatDown(true); }
      if (done) break;
    }
    if (end === 'refusal') { run.text = ''; err = 'Darauf kann der Coach nicht antworten. Stell die Frage anders.'; }
    else if (end === 'cut') run.text += ' …';
    else if (end !== 'ok') err = 'Die Antwort ist abgebrochen. Versuch es noch einmal.';
  } catch (e) {
    if (!(e && e.name === 'AbortError')) err = (e && e.text) || (e && e.expired ? CHAT_ERR.not_signed_in : 'Keine Verbindung. Prüf dein Internet und versuch es noch einmal.');
  }
  if (chatRun !== run) return;
  chatRun = null;
  if (chat !== c) return; // inzwischen abgemeldet oder gelöscht
  if (run.text.trim()) c.msgs.push({ r: 'a', t: run.text.trim(), at: Date.now() });
  else { c.msgs.pop(); if (!S.ui.chatText) S.ui.chatText = q; } // ohne Antwort steht die Frage wieder im Feld
  S.ui.chatErr = err; chatSave();
  if (S.view === 'chat') { chatPaint(); chatDown(); }
}
/* Nur Verlauf und Knopf neu zeichnen. Das Eingabefeld bleibt stehen, sonst ginge beim Tippen die Tastatur zu. */
function chatPaint() {
  const top = document.getElementById('chat-top'), btn = document.getElementById('chat-btn'), inp = document.getElementById('chat-in');
  if (S.view !== 'chat') return; if (!top || !btn || !inp) { render(); return; }
  top.innerHTML = chatTop(); btn.innerHTML = chatBtn(); if (inp.value !== (S.ui.chatText || '')) inp.value = S.ui.chatText || ''; chatGrow(inp);
}
/* Nach unten scrollen. Beim Mitlesen nur, wenn man schon unten ist. */
function chatDown(soft) {
  const el = document.scrollingElement; if (!el || S.view !== 'chat') return;
  if (!soft || el.scrollHeight - el.scrollTop - window.innerHeight < 160) window.scrollTo(0, el.scrollHeight);
}
/* Eingabefeld wächst mit dem Text */
function chatGrow(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight + 2, 132) + 'px'; }
/* Antwort mit fett und Aufzählungen, alles andere als Text */
function chatHtml(t) {
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); let out = '', list = false;
  String(t).split('\n').forEach((l) => {
    const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (m) { out += (list ? '' : '<ul>') + `<li>${inl(m[1])}</li>`; list = true; return; }
    if (list) { out += '</ul>'; list = false; }
    if (l.trim()) out += `<p>${inl(l.replace(/^#+\s*/, ''))}</p>`;
  });
  return out + (list ? '</ul>' : '');
}
function chatAct(a, ds) {
  const c = chatData();
  if (a === 'chat-ok') { if (!S.ui.chatAdult || !S.ui.chatYes) { S.ui.chatErr = 'Setz bitte beide Haken.'; render(); return; } S.ui.chatErr = ''; c.ok = Date.now(); chatSave(); render(); window.scrollTo(0, 0); }
  else if (a === 'chat-q') chatAsk(ds.val);
  else if (a === 'chat-send') chatAsk(S.ui.chatText);
  else if (a === 'chat-stop') { if (chatRun) chatRun.ctl.abort(); }
  else if (a === 'chat-del') { S.ui.confirm = { kind: 'chat-del' }; render(); chatDown(); }
  else if (a === 'chat-del-yes') { if (chatRun) chatRun.ctl.abort(); chatRun = null; S.ui.confirm = null; c.msgs = []; S.ui.chatErr = ''; chatSave(); render(); }
  else if (a === 'chat-off') { chatForget(); S.ui.confirm = null; S.ui.chatAdult = S.ui.chatYes = false; S.ui.flash = 'Der Coach ist ausgeschaltet, der Verlauf ist gelöscht.'; go('start'); }
}
const chatAsks = () => [S.workouts.length ? 'Wie lief mein letztes Training?' : 'Wie finde ich mein erstes Gewicht?', curPlan() ? 'Warum steigert die App mein Gewicht nicht schneller?' : 'Welcher Plan passt zu mir?', 'Wie viel Eiweiß brauche ich wirklich?', 'Ich habe heute nur 30 Minuten. Was lasse ich weg?'];

function viewChat() {
  if (!CHAT_ON) return '<section class="panel"><p>Den Coach gibt es in dieser Version noch nicht.</p></section>';
  if (!ACC || ACC.expired) return `<section class="panel"><h2>Dein Coach</h2><p class="small">Für den Coach brauchst du ein Konto.</p><button class="btn primary" type="button" data-act="go" data-to="konto">${ACC ? 'Neu anmelden' : 'Anmelden'}</button></section>`;
  const age = about().age, c = chatData(), err = S.ui.chatErr ? `<p class="err" role="alert">${esc(S.ui.chatErr)}</p>` : '';
  if (age && age < CHAT_AGE) return `<section class="panel"><h2>Dein Coach</h2><p class="small">Den Coach gibt es erst ab ${CHAT_AGE} Jahren.</p></section>`;
  const seen = `<details class="plan-more"><summary>Diese Daten sieht der Coach</summary><pre class="chat-data">${esc(chatContext())}</pre></details>`;
  if (!c.ok) return `<section class="panel"><h2>Frag deinen Coach</h2><p class="small">Er kennt deinen Plan und deine letzten Trainings und beantwortet Fragen zu Training und Ernährung. Die Antworten schreibt Claude, eine künstliche Intelligenz. Sie kann sich irren und ersetzt keinen Arzt.</p></section>
    <section class="panel"><h3>Bevor es losgeht</h3><p class="small">Damit er antworten kann, gehen deine Fragen und die Daten unten an Anthropic in den USA. Dein Name und deine E-Mail gehen nicht mit.</p>${seen}
      <label class="acc-check"><input type="checkbox" id="chat-adult" ${S.ui.chatAdult ? 'checked' : ''} data-bind="uichk" data-f="chatAdult"><span>Ich bin mindestens ${CHAT_AGE} Jahre alt.</span></label>
      <label class="acc-check"><input type="checkbox" id="chat-yes" ${S.ui.chatYes ? 'checked' : ''} data-bind="uichk" data-f="chatYes"><span>Ich stimme zu, dass meine Fragen und diese Daten, auch zu Körper und Gesundheit, dafür an Anthropic gehen. Das kann ich jederzeit beenden.</span></label>${err}
      <button class="btn primary big" type="button" data-act="chat-ok">Coach einschalten</button><button class="link" type="button" data-act="go" data-to="datenschutz">Datenschutz lesen</button></section>`;
  return `<div class="chat"><div class="chat-top" id="chat-top">${chatTop()}</div>
    <div class="chat-bar"><textarea id="chat-in" rows="1" maxlength="${CHAT_MAX}" enterkeyhint="send" aria-label="Deine Frage" placeholder="Deine Frage" data-bind="chat">${esc(S.ui.chatText || '')}</textarea><span id="chat-btn">${chatBtn()}</span></div></div>`;
}
const chatBtn = () => (chatRun ? `<button class="chat-go" type="button" data-act="chat-stop" aria-label="Antwort stoppen">${svgI('x', 20)}</button>` : `<button class="chat-go" type="button" data-act="chat-send" aria-label="Frage senden">${svgI('up', 22)}</button>`);
function chatTop() {
  const c = chatData(), err = S.ui.chatErr ? `<p class="err" role="alert">${esc(S.ui.chatErr)}</p>` : '', ask = S.ui.confirm && S.ui.confirm.kind === 'chat-del';
  return `<div class="chat-log" aria-live="polite">
      ${c.msgs.length ? '' : `<section class="panel"><h2>Was willst du wissen?</h2><p class="small muted">Die Antworten schreibt eine künstliche Intelligenz. Sie kann sich irren und ersetzt keinen Arzt.</p><div class="chat-asks">${chatAsks().map((q) => `<button class="row-btn" type="button" data-act="chat-q" data-val="${esc(q)}"><span>${esc(q)}</span>${svgI('chev', 16)}</button>`).join('')}</div></section>`}
      ${c.msgs.map((m) => (m.r === 'u' ? `<div class="bub me"><p>${esc(m.t).replace(/\n/g, '<br>')}</p></div>` : `<div class="bub">${chatHtml(m.t)}</div>`)).join('')}
      ${chatRun ? `<div class="bub" id="chat-live">${chatRun.text ? chatHtml(chatRun.text) : '<span class="spinner"></span><span class="sr">Der Coach schreibt</span>'}</div>` : ''}${err}</div>
    ${!chatRun ? (ask ? '<div class="confirm"><strong>Verlauf löschen?</strong><p class="small">Alle Fragen und Antworten auf diesem Handy werden gelöscht.</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="chat-del-yes">Löschen</button><button class="btn" type="button" data-act="chat-off">Coach ganz ausschalten</button><button class="btn ghost" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>'
    : `<p class="chat-foot small muted">${S.ui.chatLeft != null ? `Heute noch ${S.ui.chatLeft} ${S.ui.chatLeft === 1 ? 'Frage' : 'Fragen'}. ` : ''}<button class="link" type="button" data-act="chat-del">Löschen oder ausschalten</button></p>`) : ''}`;
}
const chatRow = () => (CHAT_ON ? `<section class="panel links">${rowLink('chat', 'Frag deinen Coach', '', 'chat')}</section>` : '');
