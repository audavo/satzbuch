/* Satzbuch nutrition: day log, week and month overview, barcode scanner, Open Food Facts, Claude estimates. */
'use strict';

const MEALS = [{ id: 'fruehstueck', label: 'Frühstück' }, { id: 'mittag', label: 'Mittagessen' }, { id: 'abend', label: 'Abendessen' }, { id: 'snack', label: 'Snacks' }];
const NUTRIENTS = [['kcal', 'kcal'], ['protein', 'Eiweiß (g)'], ['carbs', 'Kohlenhydrate (g)'], ['sugar', 'davon Zucker (g)'], ['fat', 'Fett (g)'], ['fiber', 'Ballaststoffe (g)'], ['salt', 'Salz (g)']];
const dayData = (k) => S.nut.days[k] || { date: k, entries: [], water: 0 };
function ensureDay(k) { if (!S.nut.days[k]) S.nut.days[k] = { date: k, entries: [], water: 0 }; return S.nut.days[k]; }

/* Kalorien aus den Nährwerten (EU-Nährwertkennzeichnung, kcal je Gramm) */
const MACRO_KCAL = { protein: 4, carbs: 4, fat: 9, fiber: 2 };
function macroKcal(o) {
  const ks = Object.keys(MACRO_KCAL).filter((k) => num(o[k]) != null);
  return ks.length && ks.every((k) => num(o[k]) >= 0) ? Math.round(ks.reduce((a, k) => a + num(o[k]) * MACRO_KCAL[k], 0)) : null;
}
// Eingabe in ein Formular übernehmen. Eiweiß, Kohlenhydrate oder Fett rechnen die Kalorien neu aus,
// außer sie wurden von Hand eingetragen oder stammen von der Packung (o.own). Leeres Kalorienfeld = wieder automatisch.
function setMacro(o, key, val, pre) {
  if (key === 'kcal') o.own = num(val) != null; // auch eine bewusst eingetragene 0 bleibt
  else if (key in MACRO_KCAL && o.own == null) { const k = num(o.kcal); o.own = !!k && k !== macroKcal(o); }
  o[key] = val;
  if (key in MACRO_KCAL && !o.own) {
    const k = macroKcal(o), inp = document.getElementById(pre + '-kcal');
    o.kcal = k == null ? '' : String(k);
    if (inp) inp.value = o.kcal;
  }
  const h = document.getElementById(pre + '-hint');
  if (h && (key === 'kcal' || key in MACRO_KCAL)) h.innerHTML = kcalHint(o, pre);
}
function kcalHint(o, pre) {
  const c = macroKcal(o), k = num(o.kcal);
  if (c == null) return 'Die Kalorien werden aus Eiweiß, Kohlenhydraten und Fett berechnet.';
  if (k != null && pre !== 'gd' && k > c * 1.25 + 15) return `Deine Nährwerte allein ergeben nur <strong class="num">${fmt(c, 0)} kcal</strong>. Ist Alkohol drin, lass die Zahl von der Packung stehen, denn Alkohol hat selbst Kalorien. Sonst: <button class="link" type="button" data-act="kcal-auto" data-pre="${pre}">${fmt(c, 0)} kcal übernehmen</button>${pre === 'pd' && k > c * 1.5 + 40 && ((S.ui.nutAdd || {}).draft || {}).ean && shareOn() ? '. In die gemeinsame Liste kommt so ein Produkt nicht, bei dir bleibt es gespeichert.' : ''}`;
  if (k != null && Math.abs(k - c) > Math.max(5, c * 0.05)) return `Deine Nährwerte ergeben <strong class="num">${fmt(c, 0)} kcal</strong>. <button class="link" type="button" data-act="kcal-auto" data-pre="${pre}">Übernehmen</button>`;
  return 'Kalorien passen zu den Nährwerten.';
}
/* Eine Portion als Einheit (Gerichte, schnelle Einträge): per100 meint dann 100 Portionen, damit überall dieselbe Rechnung gilt */
const isPcs = (o) => !!o && o.unit === 'Portion';
const unitOf = (o, amt) => (isPcs(o) ? (amt === 1 ? 'Portion' : 'Portionen') : (o && o.unit) || 'g');
const amtText = (o, amt) => `${fmt(amt, isPcs(o) ? 2 : 1)} ${unitOf(o, amt)}`;
const perBase = (f) => (isPcs(f) ? scaleFood(f, 1) : f.per100 || {}), perName = (f) => (isPcs(f) ? 'Portion' : `100 ${f.unit || 'g'}`);
const kcalHintP = (o, pre) => `<p class="small muted kcal-hint" id="${pre}-hint" role="status">${kcalHint(o, pre)}</p>`;
const SUM_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'sugar', 'fiber', 'salt'];
function sumEntries(list) { const s = {}; SUM_KEYS.forEach((k) => { s[k] = list.reduce((a, e) => a + (e[k] || 0), 0); }); return s; }
function scaleFood(food, amount) {
  const f = (amount || 0) / 100, p = food.per100 || {}, g = (k) => (noMacros(p) ? null : r1((p[k] || 0) * f));
  const o = { kcal: Math.round((p.kcal || 0) * f), protein: g('protein'), carbs: g('carbs'), fat: g('fat') };
  if (p.sugar != null) o.sugar = r1(p.sugar * f);
  if (p.fiber != null) o.fiber = r1(p.fiber * f);
  if (p.salt != null) o.salt = Math.round(p.salt * f * 100) / 100;
  return o;
}
const noMacros = (v) => v.protein == null && v.carbs == null && v.fat == null; // nur die Kalorien bekannt
const macroText = (v) => (noMacros(v) ? 'ohne Nährwerte' : `E\u00a0${fmt(v.protein || 0)} · K\u00a0${fmt(v.carbs || 0)} · F\u00a0${fmt(v.fat || 0)}`);
function dateLabel(k) {
  const t = dayKey(Date.now());
  const ts = keyToDate(k).getTime();
  return k === t ? 'Heute, ' + dayMon(ts) : k === shiftKey(t, -1) ? 'Gestern, ' + dayMon(ts) : dayFull(ts);
}

/* ---------- entry detail sheet ---------- */
const ENTRY_ROWS = [['kcal', 'Kalorien', 'kcal', 0], ['protein', 'Eiweiß', 'g', 1], ['carbs', 'Kohlenhydrate', 'g', 1], ['sugar', 'davon Zucker', 'g', 1], ['fat', 'Fett', 'g', 1], ['fiber', 'Ballaststoffe', 'g', 1], ['salt', 'Salz', 'g', 2]];
function findEntry(id) { const day = S.nut.days[S.ui.nutDate]; return day ? day.entries.find((e) => e.id === id) || null : null; }
function entrySource(e, food) { return food && food.source === 'off' ? 'Open Food Facts' : food && food.source === 'bls' ? 'Bundeslebensmittelschlüssel' : food && food.source === 'est' ? 'Typischer Schätzwert' : food && food.source === 'shared' ? 'Von anderen Nutzern' : food && food.parts ? 'Eigenes Gericht' : food && /^m-/.test(food.id) ? 'Von dir eingetragen' : food ? 'Eigenes Produkt' : e.plan ? 'Aus deinem Essensplan' : e.estimated ? 'Geschätzt von Claude' : e.foodId && !S.nut.foods[e.foodId] ? 'Steht nicht mehr in deiner Liste' : 'Manuell eingetragen'; }
function scaleEntry(e, amt) { const k = amt / e.amount, now = {}; ENTRY_ROWS.forEach(([key]) => { if (e[key] != null) now[key] = key === 'kcal' ? Math.round(e[key] * k) : key === 'salt' ? Math.round(e[key] * k * 100) / 100 : r1(e[key] * k); }); return now; }
function entryRows(e, food, amountStr) {
  const amt = amountOf(amountStr);
  let now = e;
  if (amt && amt > 0 && amt !== e.amount) { if (food) now = scaleFood(food, amt); else if (e.amount) now = scaleEntry(e, amt); }
  const cell = (v, d) => (v == null ? '<span class="muted">–</span>' : fmt(v, d)), base = food ? perBase(food) : {};
  return ENTRY_ROWS.map(([k, l, un, d]) => `<tr><td>${l}${un === 'kcal' ? '' : ' (' + un + ')'}</td><td class="num">${cell(now[k], d)}</td>${food ? `<td class="num muted">${cell(base[k], d)}</td>` : ''}</tr>`).join('');
}
function renderEntry() {
  const el = $('#entrysheet'), u = S.ui.entry;
  const e = u ? findEntry(u.id) : null;
  if (!u || !e) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); } if (u && !e) S.ui.entry = null; return; }
  el.hidden = false; syncSheetLock();
  const food = entryFood(e), unit = e.unit || (food && food.unit) || 'g';
  const mealName = (MEALS.find((m) => m.id === e.meal) || {}).label || '';
  const pos = focusHold(el);
  el.innerHTML = `<div class="sheet-backdrop" data-act="entry-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="entry-title">
      ${sheetHead(esc(mealName) + ' · ' + esc(dateLabel(S.ui.nutDate)), esc(e.name), 'entry-close', 'entry-title')}
      <div class="sheet-body">
        <p class="small muted">${food && food.brand ? esc(food.brand) + ' · ' : ''}${esc(entrySource(e, food))}${food && food.ean ? ' · EAN ' + esc(food.ean) : ''}</p>
        <div class="row2">
          <label class="field">${unit === 'Portion' ? 'Portionen' : `Menge (${esc(unit)})`}<input id="entry-amount" inputmode="decimal" value="${esc(u.amount)}" ${!food && !e.amount ? 'disabled' : ''} data-bind="entry" data-f="amount"></label>
          <label class="field">Mahlzeit<select id="entry-meal" data-bind="entry" data-f="meal">${MEALS.map((m) => `<option value="${m.id}" ${u.meal === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label>
        </div>
        <label class="field">Tag<input id="entry-day" type="date" value="${esc(u.day || S.ui.nutDate)}" max="${dayKey(Date.now())}" data-bind="entry" data-f="day"></label>
        <p class="err" id="entry-err" role="alert" hidden></p>
        <div class="nut-table-wrap"><table class="nut-table">
          <thead><tr><th>Nährwert</th><th>Deine Portion</th>${food ? `<th>pro ${esc(perName(food))}</th>` : ''}</tr></thead>
          <tbody id="entry-rows">${entryRows(e, food, u.amount)}</tbody>
        </table></div>
        ${food && food.source === 'off' ? '<p class="off-note">Nährwerte von Open Food Facts (ODbL). Bei Abweichungen die Werte auf der Packung nehmen.</p>' : ''}
        ${e.estimated ? '<p class="small muted">Diese Werte hat Claude geschätzt.</p>' : ''}
        ${askBox(u.ask, 'entry-save')}
        <div class="btn-row"><button class="btn primary" type="button" data-act="entry-save">Speichern</button><button class="btn danger" type="button" data-act="entry-del" data-id="${e.id}">Entfernen</button></div>
      </div>
    </div>`;
  focusBack(pos);
}

/* ---------- barcode decoding from a photo: native BarcodeDetector, else ZXing ---------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => res({ img, url }); img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
function toCanvas(img, maxSide) {
  const sc = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
async function decodeBarcode(file) {
  const { img, url } = await loadImage(file);
  try {
    if ('BarcodeDetector' in window) {
      try { const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); const r = await det.detect(img); if (r && r.length) return r[0].rawValue; } catch (e) { /* fall back */ }
    }
    const Z = window.ZXing; if (!Z) return null;
    const hints = new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    const reader = new Z.MultiFormatReader(); reader.setHints(hints);
    for (const side of [1600, 1000, 640]) {
      try { const res = reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(toCanvas(img, side))))); if (res) return res.getText(); } catch (e) { /* try next size */ }
      await sleep(0);
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

function emptyDraft(ean) { return { id: ean || '', ean: ean || '', name: '', brand: '', unit: 'g', portion: '', per100: { kcal: '', protein: '', carbs: '', sugar: '', fat: '', fiber: '', salt: '' } }; }
function draftFrom(food) {
  const base = perBase(food), d = emptyDraft(food.ean); d.id = food.id; d.name = food.name || ''; d.brand = food.brand || ''; d.unit = food.unit || 'g'; d.portion = food.portion ? fmt(food.portion) : '';
  NUTRIENTS.forEach(([k]) => { d.per100[k] = base[k] == null ? '' : fmt(base[k], 2); });
  return d;
}
function setBusy(a, msg) { a.back = a.step === 'busy' ? a.back : a.step; a.step = 'busy'; a.msg = msg; a.error = null; a.ctl = new AbortController(); render(); return a.ctl; }
function backFromBusy(a, err) { a.step = a.back || nutHome(a); a.error = err || null; a.ctl = null; render(); }
async function onBarcodeFile(file) {
  const a = S.ui.nutAdd; if (!a) return;
  a.lastFile = file; setBusy(a, 'Barcode wird gelesen …');
  let code = null;
  try { code = await decodeBarcode(file); } catch (e) { code = null; }
  if (S.ui.nutAdd !== a || a.step !== 'busy') return;
  a.ctl = null;
  if (code) handleEan(code);
  else { a.step = 'scan-fail'; a.error = 'Kein Barcode erkannt. Fotografiere ihn gerade, nah und scharf, oder tippe die Nummer ein.'; render(); }
}
/* Prüfziffer eines Barcodes (8, 12, 13 oder 14 Ziffern): fängt Tippfehler ab, bevor ein falsches Produkt angelegt und geteilt wird */
function eanOk(ean) {
  if (!/^(\d{8}|\d{12,14})$/.test(ean)) return false;
  const d = [...ean].reverse().map(Number), sum = d.slice(1).reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === d[0];
}
// typed = von Hand eingetippt. Passt die Prüfziffer nicht, fragt die App einmal nach, beim zweiten Tippen geht es trotzdem
function handleEan(code, typed) {
  const a = S.ui.nutAdd; if (!a) return;
  const ean = String(code || '').replace(/\D/g, '');
  if (ean.length < 6) { a.step = 'scan-fail'; a.error = 'Diese Nummer sieht nicht wie ein Barcode aus.'; render(); return; }
  if (typed && !S.nut.foods[ean] && !eanOk(ean) && a.eanAsked !== ean) {
    a.step = 'scan-fail'; a.eanAsked = ean; a.eanInput = ean; a.error = 'Bei dieser Nummer passt etwas nicht. Prüf bitte die Ziffern. Steht sie genau so auf der Packung, tipp noch einmal auf „Weiter“.'; render(); return;
  }
  a.ean = ean; a.error = null;
  const food = S.nut.foods[ean];
  if (food) openAmount(food); else lookupOff(ean);
}

/* ---------- Bundeslebensmittelschlüssel (BLS 4.0): Grundlebensmittel ohne Marke, liegt als data/bls.json in der App ----------
   Neu erzeugen mit tools/make-bls.py. Quelle muss in der App genannt werden (CC BY 4.0). */
const BLS_NOTE = 'Nährwerte von Grundlebensmitteln: Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut (CC BY 4.0).';
let BLS = null, blsWait = null;
const foldText = (s) => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
// Wörter, die im BLS anders heißen
const BLS_SYN = { brokkoli: 'broccoli', eier: 'huhnerei', ei: 'huhnerei', nudeln: 'teigwaren', spaghetti: 'teigwaren', pasta: 'teigwaren', hack: 'hackfleisch', rinderhack: 'rind hackfleisch', huttenkase: 'korniger frischkase', 'cottage cheese': 'korniger frischkase', hahnchen: 'hahnchen', huhn: 'hahnchen', pute: 'pute' };
/* Alltagslebensmittel (data/alltag.json): Rufnamen, übliche Portionen und die passende BLS-Nummer (c) oder typische Werte (v). Sie stehen in der Suche ganz oben.
   DRY = Trockenware im BLS, bei der nicht dabeisteht, dass die Werte ungekocht gelten */
let DAILY = [], DAILY_BY = {}, DRY = new Set();
function dailyLoad(j) {
  DRY = new Set(j.dry || []);
  DAILY = (j.foods || []).map((x) => { const keys = [x.n, ...(x.a || [])].map((k) => foldText(k).replace(/[^a-z0-9%,.]+/g, ' ').trim()); return Object.assign({}, x, { id: x.c ? 'bls-' + x.c : 'atg-' + exSlug(x.n), keys, all: ' ' + keys.join(' ') }); });
  DAILY_BY = {}; DAILY.forEach((x) => { DAILY_BY[x.id] = x; });
}
function blsLoad() {
  if (BLS || blsWait) return;
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))));
  blsWait = Promise.all([get('data/bls.json'), get('data/alltag.json').catch(() => ({}))])
    .then(([j, day]) => { dailyLoad(day); BLS = j.foods.map((f) => { const h = foldText(f[1]); return { f, h, n: h.replace(/[^a-z0-9]/g, '') }; }); if (S.view === 'ernaehrung' && S.ui.nutAdd && S.ui.nutAdd.step === 'amount') render(); else refreshFoodResults(); })
    .catch(() => { blsWait = null; });
}
const dryName = (code, name) => (DRY.has(code) && !/trocken|ungekocht|\broh\b/i.test(name) ? `${name} (trocken gewogen)` : name);
/* Alltagslebensmittel als Produkt. Kennt der BLS die Nummer nicht (mehr), fällt es weg */
function dailyFood(x) {
  const f = x.c ? blsByCode(x.c) : null, v = x.v; if (!f && !v) return null;
  const o = f ? blsFood(f) : { id: x.id, ean: '', brand: '', portion: null, source: 'est', per100: { kcal: v[0], protein: v[1], carbs: v[2], sugar: v[3], fat: v[4], fiber: v[5], salt: v[6] }, lastAmount: null, usedAt: 0, uses: 0 };
  return Object.assign(o, { name: f ? dryName(f[0], x.n) : x.n, unit: x.u || 'g' });
}
/* Übliche Portionen: [[„1 Scheibe“, 50], …] */
const portionsOf = (f) => (isPcs(f) ? [] : (DAILY_BY[f.id] || {}).p || (f.portion > 0 ? [['1 Portion', f.portion]] : []));
/* Werte aus der Quelle, wenn jemand sie überschrieben hat. Vor 2.22.0 wurde das Original nicht gemerkt, beim BLS ist es trotzdem noch da */
function foodOrig(f) { if (!f || f.source) return null; const c = /^bls-/.test(f.id) && !f.orig ? blsByCode(f.id.slice(4)) : null; return f.orig || (c ? blsFood(c) : null); }
const sameFood = (a, b) => ['name', 'brand', 'unit', 'portion'].every((k) => (a[k] || '') === (b[k] || '')) && NUTRIENTS.every(([k]) => (a.per100[k] == null && b.per100[k] == null) || Math.abs((a.per100[k] || 0) - (b.per100[k] || 0)) < 0.0051);
const blsFood = (f) => ({ id: 'bls-' + f[0], ean: '', name: dryName(f[0], f[1]), brand: '', unit: 'g', portion: null, source: 'bls',
  per100: { kcal: f[2], protein: f[3] || 0, carbs: f[4] || 0, sugar: f[5], fat: f[6] || 0, fiber: f[7], salt: f[8] }, lastAmount: null, usedAt: 0, uses: 0 });
// Mehrzahl und kurze Endungen: „Mandeln“ findet auch „Mandel“
const wordForms = (t) => [t, ...['en', 'n', 'e', 's'].filter((x) => t.endsWith(x) && t.length - x.length >= 4).map((x) => t.slice(0, -x.length))];
const FILL = new Set(['mit', 'und', 'ohne', 'in', 'im', 'aus', 'von', 'vom', 'auf', 'a', 'la', 'ein', 'eine', 'einen', 'der', 'die', 'das', 'zum', 'zur']);
const foodTerms = (q) => { const t = q.split(/[^a-z0-9%,.]+/).filter(Boolean), l = t.filter((x) => !FILL.has(x)); return (l.length ? l : t).map(wordForms); };
/* 0 heißt genau so, 1 beginnt so, 2 jedes Wort kommt vor. Innerhalb gilt die Reihenfolge der Liste */
function dailySearch(q, terms, max) {
  const forms = wordForms(q), out = [];
  DAILY.forEach((x, i) => {
    const r = x.keys.some((k) => forms.includes(k) || wordForms(k).includes(q)) ? 0 : x.keys.some((k) => k.startsWith(q)) ? 1 : terms.every((v) => v.some((t) => x.all.includes(' ' + t))) ? 2 : 9;
    if (r < 9) out.push([r, i, x]);
  });
  const sharp = q.length < 4 && out.some((z) => !z[0]); // „Ei“ soll nicht auch Eis und Eiweiß bringen
  return out.filter((z) => !sharp || !z[0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map((z) => z[2]);
}
/* Ein Buchstabe daneben: „Brod“ findet Brot */
function dailyNear(q) {
  const max = q.length < 4 ? 0 : q.length < 8 ? 1 : 2; let best = max, out = []; if (!max) return out;
  DAILY.forEach((x) => { const d = Math.min(...x.keys.concat(x.keys.flatMap((k) => k.split(' ').filter((w) => w.length >= 4))).map((k) => typos(q, k, max))); if (d < best || (d === best && !out.length)) { best = d; out = [x]; } else if (d === best) out.push(x); });
  return out.slice(0, 6);
}
/* Suche in den mitgelieferten Lebensmitteln: hits = Alltag, more = übriger BLS, note = warum es nicht genau passt */
const AMOUNT_HEAD = /^\d+([.,]\d+)?\s*(g|gramm|kg|ml|l|x|el|tl|stuck|scheiben?|glas|becher|portion(en)?)?\s+(?=[a-z]{2})/; // „250 g Quark“, „2 Eier“
function foodSearch(query) {
  const q0 = foldText(query).replace(/[^a-z0-9%,.]+/g, ' ').trim(), q = q0.replace(AMOUNT_HEAD, ''), none = { hits: [], more: [], note: '' }; if (q.length < 2 || !BLS) return none;
  const terms = foodTerms(q), hits = dailySearch(q, terms, 8), more = blsSearch(terms.map((v) => v[0]).join(' '), hits.length ? 8 : 12);
  if (hits.length || more.length) return { hits, more, note: '' };
  const near = dailyNear(q); if (near.length) return { hits: near, more: [], note: 'Meinst du das hier?' };
  if (terms.length < 2) return none;
  const h = new Map(), m = [];
  terms.forEach((v) => { if (v[0].length < 3) return; const d = dailySearch(v[0], [v], 3), l = d.length ? d : dailyNear(v[0]).slice(0, 2); l.forEach((x) => h.set(x.id, x)); if (!l.length) m.push(...blsSearch(v[0], 3)); });
  return h.size || m.length ? { hits: [...h.values()].slice(0, 9), more: m, note: 'Mit allen Wörtern zusammen gibt es nichts. Einzeln schon:' } : none;
}
/* Eigene Produkte zum Suchwort. Kurze Wörter zählen nur am Wortanfang, sonst käme bei „Ei“ zuerst Kaffeeeis */
function ownSearch(query, max) {
  const q = foldText(query).replace(/[^a-z0-9%,.]+/g, ' ').trim(), terms = foodTerms(q), hay = (f) => ' ' + foldText(`${f.name || ''} ${f.brand || ''} ${f.ean || ''} ${(DAILY_BY[f.id] || {}).all || ''}`).replace(/[^a-z0-9%,.]+/g, ' ');
  if (!q) return [];
  return Object.values(S.nut.foods).filter((f) => f.id !== dishSelf()).map((f) => ({ f, h: hay(f) })).filter((x) => terms.every((v) => v.some((t) => x.h.includes(' ' + t) || (t.length >= 5 && x.h.includes(t)))))
    .sort((a, b) => b.h.startsWith(' ' + q) - a.h.startsWith(' ' + q) || (b.f.usedAt || 0) - (a.f.usedAt || 0)).slice(0, max).map((x) => x.f);
}
/* Was zu dieser Mahlzeit in den letzten vier Wochen oft vorkam, danach das zuletzt Benutzte */
function usualFoods(meal, max) {
  const n = {}, from = shiftKey(dayKey(Date.now()), -28);
  Object.values(S.nut.days).forEach((d) => { if (d.date >= from) (d.entries || []).forEach((e) => { if (e.foodId && e.meal === meal) n[e.foodId] = (n[e.foodId] || 0) + 1; }); });
  return Object.values(S.nut.foods).filter((f) => (f.uses || f.lastAmount || !f.source) && f.id !== dishSelf()).sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0) || (b.usedAt || 0) - (a.usedAt || 0)).slice(0, max);
}
/* Dieselbe Mahlzeit an einem der letzten sieben Tage */
function lastMeal(meal, k) { for (let i = 1; i <= 7; i++) { const d = shiftKey(k, -i), l = dayData(d).entries.filter((e) => e.meal === meal); if (l.length) return { k: d, l }; } return null; }
const likeDay = (k, now) => { const t = dayKey(Date.now()); return k === shiftKey(t, -1) ? 'gestern' : 'am ' + (now === t ? keyToDate(k).toLocaleDateString('de-DE', { weekday: 'long' }) : dateShort(keyToDate(k).getTime())); };
/* Nach einem Eintrag bleibt das Feld offen. Angefangen ist darin dann nichts */
const nutIdle = (a) => !!a && !!a.more && (a.step === 'menu' || a.step === 'foods');
function nutOpen(meal) { const na = S.ui.nutAdd; if (na && na.ctl) na.ctl.abort(); dishKeep(na); S.ui.nutAdd = { meal, step: 'menu', day: S.ui.nutDate }; S.ui.foodQuery = ''; S.ui.offRes = null; render(); }
/* Der Reiter „Ernährung“ zeigt immer heute, außer an einem anderen Tag ist noch ein Eintrag offen */
function nutToday() { const t = dayKey(Date.now()), k = parked.ernaehrung, na = S.ui.nutAdd || (k && Date.now() - k.at < PARK_MAX && k.ui.nutAdd); if (na && na.day && na.day !== t && !nutIdle(na)) return; S.ui.nutDate = t; }
/* Manuelle Einträge haben ein eigenes Produkt. Hat es inzwischen andere Werte, rechnet ein alter Eintrag mit seinen eigenen weiter */
const entryFood = (e) => { const f = e.foodId ? S.nut.foods[e.foodId] : null; return f && /^m-/.test(f.id) && e.amount && Math.abs(scaleFood(f, e.amount).kcal - e.kcal) > 1 ? null : f || null; };
/* Produkt zu einem Treffer aus den mitgelieferten Lebensmitteln */
function foodById(id) { if (S.nut.foods[id]) return S.nut.foods[id]; if (DAILY_BY[id]) return dailyFood(DAILY_BY[id]); const f = blsByCode(id.slice(4)); return f ? blsFood(f) : null; }
/* Treffer zuerst, bei denen der Name mit dem Wort beginnt, dann kurze Namen und rohe Lebensmittel */
function blsSearch(query, max) {
  if (!BLS) return [];
  let q = foldText(query).trim(); q = BLS_SYN[q] || q;
  const terms = q.split(/\s+/).filter(Boolean).map(wordForms), qn = q.replace(/[^a-z0-9]/g, ''); if (!terms.length) return [];
  const first = terms[0].reduce((a, b) => (b.length < a.length ? b : a)), esc1 = first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const whole = new RegExp('^' + esc1 + '\\w{0,2}($|[\\s,(/])'), word = new RegExp('(^|[\\s/(,-])' + esc1);
  const out = [];
  for (const x of BLS) {
    if (!(terms.every((v) => v.some((t) => (t.length < 4 ? word.test(x.h) || new RegExp('(^|[\\s/(,-])' + t).test(x.h) : x.h.includes(t)))) || (qn.length >= 4 && x.n.includes(qn)))) continue;
    const rank = whole.test(x.h) || (qn.length >= 4 && x.n.startsWith(qn)) ? 0 : x.h.startsWith(first) ? 1 : word.test(x.h) ? 2 : 3;
    out.push([rank, x.h.length - (/\broh\b/.test(x.h) ? 10 : 0), x.f]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map((x) => x[2]);
}
const blsByCode = (code) => { const x = BLS && BLS.find((y) => y.f[0] === code); return x ? x.f : null; };

/* ---------- Gemeinsame Produktliste: Produkte mit Barcode, die Nutzer selbst angelegt haben (server/schema_foods.sql) ----------
   Nur mit Konto. Gesucht wird, wenn Open Food Facts ein Produkt nicht kennt. Wer etwas teilt, bleibt für andere unsichtbar. */
const SHARED_COLS = 'ean,name,brand,unit,portion,kcal,protein,carbs,sugar,fat,fiber,salt';
const shareOn = () => typeof ACC_ON !== 'undefined' && ACC_ON && !!ACC && !ACC.expired;
const optNum = (v) => (v == null || v === '' || !isFinite(+v) ? null : +v);
const eanOnly = (v) => String(v == null ? '' : v).replace(/\D/g, '').slice(0, 20); // die Nummer wird zur Kennung, fremde Zeichen haben darin nichts verloren
const sharedFood = (r) => ({ id: eanOnly(r.ean), ean: eanOnly(r.ean), name: str(r.name), brand: str(r.brand), quantity: '', unit: r.unit === 'ml' ? 'ml' : 'g', portion: optNum(r.portion), source: 'shared',
  per100: { kcal: Math.round(+r.kcal || 0), protein: +r.protein || 0, carbs: +r.carbs || 0, sugar: optNum(r.sugar), fat: +r.fat || 0, fiber: optNum(r.fiber), salt: optNum(r.salt) }, lastAmount: null, usedAt: Date.now(), uses: 0 });
async function sharedByEan(ean) {
  if (!shareOn()) return null;
  try { const r = await srvMe(`/rest/v1/shared_foods?select=${SHARED_COLS}&ean=eq.${encodeURIComponent(ean)}`, { method: 'GET' }); return r && r[0] ? sharedFood(r[0]) : null; }
  catch (e) { return null; }
}
async function sharedSearch(q) {
  if (!shareOn()) return [];
  const words = String(q).replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 4); if (!words.length) return [];
  const pat = encodeURIComponent('*' + words.join('*') + '*');
  try { const r = await srvMe(`/rest/v1/shared_foods?select=${SHARED_COLS}&or=(name.ilike.${pat},brand.ilike.${pat})&order=name&limit=20`, { method: 'GET' }); return (Array.isArray(r) ? r : []).map(sharedFood).filter((f) => f.id); }
  catch (e) { return []; }
}
/* Nicht mehr teilen: Meldet jemand sein eigenes Produkt, blendet der Server es sofort aus */
async function unshareFood(food) { if (!shareOn() || !food.ean) return; try { if (await srvMe('/rest/v1/rpc/food_report', { body: { p_ean: food.ean } }) !== 'limit') { food.shared = false; save(); } } catch (e) { /* bleibt geteilt, der Haken steht dann noch */ } }
/* Löschen: Ein geteiltes Produkt verschwindet erst bei allen, dann hier. Ohne Verbindung bleibt es stehen, sonst käme man nie wieder daran */
async function foodDelete() {
  const na = S.ui.nutAdd, d = na && (na.step === 'dish' ? na.dish : na.draft), f = d && S.nut.foods[d.id]; S.ui.confirm = null; if (!f) return render();
  if (f.shared && shareOn()) await unshareFood(f);
  const here = S.ui.nutAdd === na;
  if (f.shared && shareOn()) { if (here) { na.error = 'Das ging gerade nicht, das Produkt ist noch da. Andere Nutzer sehen es auch, deshalb braucht das Löschen Internet. Versuch es gleich noch einmal.'; render(); showErr('.add-panel .err'); } return; }
  delete S.nut.foods[f.id]; save(); if (!here) return;
  if (na.step === 'dish') na.dish = null;
  Object.assign(na, { draft: null, food: null, error: null, step: 'foods', note: `„${f.name}“ ist aus deiner Liste gelöscht.` }); render();
}
/* Teilen läuft im Hintergrund. Klappt es nicht, bleibt das Produkt trotzdem auf dem Handy, und darunter steht, warum andere es nicht sehen */
const SHARE_NO = { locked: 'Dieses Produkt wurde mehrmals als falsch gemeldet. Es steht deshalb nur in deiner Liste.', limit: 'Heute hast du schon viele Produkte geteilt. Dieses steht nur in deiner Liste.', bad: 'In die gemeinsame Liste passt das Produkt so nicht. Es steht nur bei dir.' };
async function shareFood(food) {
  if (!shareOn() || !food.ean) return;
  const p = food.per100, body = { p_ean: food.ean, p_name: food.name, p_brand: food.brand || '', p_unit: food.unit, p_portion: food.portion || null };
  NUTRIENTS.forEach(([k]) => { body['p_' + k] = p[k] == null ? null : p[k]; });
  try {
    const r = await srvMe('/rest/v1/rpc/food_share', { body }), a = S.ui.nutAdd; if (r === 'ok' || (r === 'locked' && food.shared)) { food.shared = r === 'ok'; save(); }
    if (SHARE_NO[r] && a && a.food === food) { a.shareNote = SHARE_NO[r]; const el = document.getElementById('share-note'); if (el) { el.textContent = a.shareNote; el.hidden = false; } }
  } catch (e) { /* bleibt nur auf dem Handy */ }
}
async function reportFood(food) {
  const a = S.ui.nutAdd; if (!food || !food.ean) return;
  try { const r = await srvMe('/rest/v1/rpc/food_report', { body: { p_ean: food.ean } }); if (a) { if (r === 'limit') a.error = 'Heute hast du schon viele Produkte gemeldet. Versuch es morgen wieder.'; else a.reported = food.ean; } }
  catch (e) { if (a) a.error = 'Melden hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.'; }
  if (S.ui.nutAdd === a) render();
}

/* ---------- Open Food Facts: free product database (ODbL) ---------- */
/* Getränke in ml. Fehlt die Einheit, hilft die Packungsgröße („1 l“) */
const offUnit = (prod) => { const u = str(prod.product_quantity_unit); return (u ? /^(ml|cl|l)$/i.test(u) : /\d\s*(ml|cl|l|liter)$/i.test(str(prod.quantity))) ? 'ml' : 'g'; };
const OFF_FIELDS = 'code,product_name,product_name_de,generic_name_de,brands,quantity,nutriments,serving_quantity,product_quantity_unit';
function offProductToFood(prod, code) {
  const n = prod.nutriments || {};
  let kcal = numApi(n['energy-kcal_100g']);
  if (kcal == null && numApi(n.energy_100g) != null) kcal = numApi(n.energy_100g) / 4.184;
  if (kcal == null) return null;
  const name = str(prod.product_name_de) || str(prod.product_name) || str(prod.generic_name_de);
  if (!name && !code) return null;
  return {
    id: code, ean: code, name: name || 'Produkt ' + code, brand: str(prod.brands).split(',')[0].trim(), quantity: str(prod.quantity),
    unit: offUnit(prod), portion: numApi(prod.serving_quantity) || null, source: 'off',
    per100: { kcal: Math.round(kcal), protein: numApi(n.proteins_100g) || 0, carbs: numApi(n.carbohydrates_100g) || 0, sugar: numApi(n.sugars_100g), fat: numApi(n.fat_100g) || 0, fiber: numApi(n.fiber_100g), salt: numApi(n.salt_100g) },
    lastAmount: null, usedAt: Date.now(), uses: 0
  };
}
async function lookupOff(ean) {
  const a = S.ui.nutAdd; if (!a) return;
  const ctl = setBusy(a, 'Suche in Open Food Facts …');
  const timer = setTimeout(() => ctl.abort(), 9000);
  let prod = null, failed = false;
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${OFF_FIELDS}`, { signal: ctl.signal });
    if (res.ok) { const j = await res.json(); if (j && j.status === 1 && j.product) prod = j.product; }
    else if (res.status !== 404) failed = true;
  } catch (e) { failed = true; }
  clearTimeout(timer);
  if (S.ui.nutAdd !== a || a.step !== 'busy') return;
  const draft = emptyDraft(ean), food = prod ? offProductToFood(prod, ean) : null;
  if (food) { a.ctl = null; S.nut.foods[ean] = food; save(); openAmount(food); return; }
  // Nicht bei Open Food Facts oder ohne Nährwerte: vielleicht hat es schon jemand anderes angelegt
  if (shareOn()) {
    a.msg = 'Suche in den Produkten anderer Nutzer …'; render();
    const sh = await sharedByEan(ean);
    if (S.ui.nutAdd !== a || a.step !== 'busy') return;
    if (sh) { a.ctl = null; S.nut.foods[ean] = sh; save(); openAmount(sh); return; }
  }
  a.ctl = null;
  if (prod) {
    draft.name = str(prod.product_name_de) || str(prod.product_name) || str(prod.generic_name_de);
    draft.brand = str(prod.brands).split(',')[0].trim();
    draft.unit = offUnit(prod);
    a.offNote = 'Open Food Facts kennt das Produkt, hat aber keine Nährwerte dazu.';
  } else a.offNote = failed ? 'Open Food Facts war gerade nicht erreichbar (offline?).' : 'Dieses Produkt ist noch nicht in Open Food Facts.';
  a.step = 'new-product'; a.draft = draft; a.labelRead = false; a.error = null; render();
}
async function offSearch() {
  const q = str(S.ui.foodQuery);
  if (q.length < 2) { S.ui.offRes = { q, status: 'error', items: [], error: 'Gib mindestens zwei Buchstaben ein.' }; refreshFoodResults(); return; }
  if (/^\d{8,14}$/.test(q)) { handleEan(q, true); return; }
  const st = { q, status: 'running', items: [], error: null };
  S.ui.offRes = st; refreshFoodResults();
  // The German site searches products sold in Germany. The search service is often briefly overloaded (503), so retry a few times.
  const get = async (host) => {
    const url = `https://${host}.openfoodfacts.org/cgi/search.pl?action=process&json=1&search_simple=1&page_size=30&search_terms=${encodeURIComponent(q)}&fields=${OFF_FIELDS}`;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (S.ui.offRes !== st) return [];
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
      try {
        const res = await fetch(url, { signal: ctl.signal });
        if (res.status === 503 || res.status === 429 || res.status === 502) { st.busy = true; refreshFoodResults(); await sleep([2500, 6000, 10000][attempt] || 10000); continue; }
        if (!res.ok) throw new Error('http ' + res.status);
        const j = await res.json();
        return (j.products || []).map((p) => offProductToFood(p, eanOnly(p.code))).filter((f) => f && f.id);
      } finally { clearTimeout(timer); }
    }
    throw { busy: true };
  };
  sharedSearch(q).then((list) => { if (S.ui.offRes !== st) return; st.shared = list; refreshFoodResults(); });
  try {
    let items = await get('de');
    if (!items.length && S.ui.offRes === st) items = await get('world');
    if (S.ui.offRes !== st) return;
    const seen = new Set(); st.items = items.filter((f) => (seen.has(f.id) ? false : seen.add(f.id))).slice(0, 25);
    st.status = 'done';
  } catch (e) {
    if (S.ui.offRes !== st) return;
    st.status = 'error';
    st.error = e && e.busy ? 'Die Suche von Open Food Facts ist gerade überlastet. Versuch es in einer Minute noch einmal. Barcode scannen funktioniert trotzdem.' : 'Open Food Facts war nicht erreichbar. Prüf die Internetverbindung und versuch es noch einmal.';
  }
  refreshFoodResults();
}

/* ---------- live camera scanner (ZXing) in a full-screen overlay outside #app ---------- */
let scanReader = null;
async function startLiveScan() {
  const a = S.ui.nutAdd; if (!a) return;
  const Z = window.ZXing;
  if (!Z || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { a.step = 'scan-fail'; a.error = 'Die Live-Kamera ist hier nicht verfügbar. Mach ein Foto vom Barcode oder tipp die Nummer ein.'; render(); return; }
  $('#scanner').hidden = false; syncSheetLock(); $('#scan-msg').textContent = 'Kamera wird gestartet …';
  const hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
  const reader = new Z.BrowserMultiFormatReader(hints, 200);
  scanReader = reader;
  try {
    await reader.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, $('#scan-video'), (res) => {
      if (!res || scanReader !== reader) return;
      const code = res.getText();
      stopLiveScan();
      try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* no vibration */ }
      handleEan(code);
    });
    if (scanReader === reader) $('#scan-msg').textContent = 'Halte den Barcode in den Rahmen';
  } catch (e) {
    if (scanReader !== reader) return;
    stopLiveScan();
    a.step = 'scan-fail';
    a.error = e && e.name === 'NotAllowedError' ? `Kein Kamerazugriff. Erlaube ihn in den Einstellungen${isIphone() ? ' unter Safari → Kamera' : ' deines Browsers'} oder tipp die Nummer ein.` : 'Die Kamera ließ sich nicht starten. Mach ein Foto vom Barcode oder tipp die Nummer ein.';
    render();
  }
}
function stopLiveScan() {
  const r = scanReader; scanReader = null;
  if (r) { try { r.reset(); } catch (e) { /* already stopped */ } }
  const el = $('#scanner'); if (el && !el.hidden) { el.hidden = true; syncSheetLock(); }
}
function openAmount(food) { const a = S.ui.nutAdd; a.step = 'amount'; a.food = food; a.error = null; a.ask = null; a.note = null; a.shareNote = null;
  const l = portionsOf(food), amt = food.lastAmount || (l[0] ? l[0][1] : isPcs(food) ? 1 : 100), p = l.find((x) => Number.isInteger(amt / x[1]) && amt / x[1] <= 12);
  a.amount = fmt(amt); a.por = p || null; a.cnt = p ? amt / p[1] : 1; if (!BLS) blsLoad(); render();
}
/* Ein Eintrag fürs Tagebuch oder, beim Zusammenstellen eines Gerichts, für die Zutaten. Danach bleibt das Feld offen, bis man fertig ist */
function nutPut(e) {
  const na = S.ui.nutAdd, text = `${e.name}${e.amount ? ` (${amtText(e, e.amount)})` : ''}`;
  if (na.dish && na.pick) { na.dish.items.push(e); na.dish.last = Date.now(); Object.assign(na, { pick: false, step: 'dish', error: null, ask: null, note: null, food: null }); S.ui.foodQuery = ''; S.ui.offRes = null; save(); render(); showErr('.dish-end'); return; }
  ensureDay(na.day || S.ui.nutDate).entries.push(Object.assign({ id: uid(), meal: na.meal }, e, { ts: Date.now() }));
  nutNext(`${text} ist eingetragen.`);
}
/* Von Hand eingetragen: Beim nächsten Mal steht es in der Suche. Ohne Menge gilt es als eine Portion */
function manualFood(m, amt, kcal) {
  const id = 'm-' + (exSlug(m.name) || uid()), old = S.nut.foods[id] || {}, k = 100 / (amt || 1), v = { kcal }; ['protein', 'carbs', 'fat'].forEach((x) => { v[x] = num(m[x]); });
  if (!noMacros(v)) ['protein', 'carbs', 'fat'].forEach((x) => { v[x] = v[x] || 0; });
  const per100 = { sugar: null, fiber: null, salt: null }; Object.keys(v).forEach((x) => { per100[x] = v[x] == null ? null : Math.round(v[x] * k * 100) / 100; });
  return (S.nut.foods[id] = { id, ean: '', name: str(m.name), brand: '', unit: amt ? 'g' : 'Portion', portion: amt || 1, per100, lastAmount: amt || 1, usedAt: Date.now(), uses: old.uses || 0 });
}
/* Wohin es nach Abbrechen geht: beim Zusammenstellen eines Gerichts zurück zur Suche */
const nutHome = (na) => (na.dish && na.pick ? 'foods' : 'menu');
function nutNext(note) {
  const na = S.ui.nutAdd; dishKeep(na); lockTaps(); S.ui.nutAdd = { meal: na.meal, day: na.day, step: na.via === 'foods' ? 'foods' : 'menu', via: na.via, note, more: true, at: Date.now() };
  S.ui.foodQuery = ''; S.ui.offRes = null; save(); render(); showErr('.add-panel .copied');
}
function putFood(f, amt) {
  const na = S.ui.nutAdd, dish = na.dish && na.pick; f = S.nut.foods[f.id] || (S.nut.foods[f.id] = f);
  f.usedAt = Date.now(); f.uses = (f.uses || 0) + 1; if (!dish) f.lastAmount = amt; // die Menge fürs ganze Gericht ist keine übliche Portion
  nutPut(Object.assign({ name: f.name, amount: amt, unit: f.unit || 'g', foodId: f.id }, scaleFood(f, amt)));
}
/* Gericht aus Zutaten. Ein angefangenes bleibt gemerkt, bis es gespeichert ist */
let dishDraft = null;
function dishKeep(na) { if (na && na.dish && !na.dish.id && na.dish.items.length) dishDraft = na.dish; }
const dishCount = (d) => { const n = num(d.n); return n >= 1 && n <= 50 ? n : null; };
function dishOne(d) { const t = sumEntries(d.items), n = dishCount(d) || 1, o = {}; SUM_KEYS.forEach((k) => { o[k] = d.items.some((x) => x[k] != null) ? t[k] / n : null; }); o.kcal = Math.round(o.kcal || 0); ['protein', 'carbs', 'fat'].forEach((k) => { if (o[k] != null) o[k] = r1(o[k]); }); return o; }
const dishLine = (d) => (d.items.length ? `${dishCount(d) ? '1 Portion' : 'Zusammen'} = ${fmt(dishOne(d).kcal, 0)} kcal · ${macroText(dishOne(d))}` : '');
function dishSave() {
  const na = S.ui.nutAdd, d = na.dish, bad = !str(d.name) ? 'Gib dem Gericht einen Namen.' : !d.items.length ? 'Füg mindestens eine Zutat hinzu.' : !dishCount(d) ? 'Für wie viele Portionen reicht es? Möglich sind 1 bis 50.' : '';
  if (bad) { na.error = bad; render(); showErr('.add-panel .err'); return; }
  const n = dishCount(d), t = sumEntries(d.items), id = d.id || 'd' + uid(), old = S.nut.foods[id] || {}, per100 = {};
  SUM_KEYS.forEach((k) => { per100[k] = d.items.some((x) => x[k] != null) ? Math.round((t[k] / n) * 10000) / 100 : null; });
  S.nut.foods[id] = { id, ean: '', name: str(d.name), brand: '', unit: 'Portion', portion: 1, per100, n, parts: d.items, lastAmount: old.lastAmount || 1, usedAt: Date.now(), uses: old.uses || 0 };
  dishDraft = null; na.dish = null; na.pick = false; save(); openAmount(S.nut.foods[id]);
}

/* ---------- Claude: barcode digits, label, meal estimate ---------- */
async function readBarcodeAI() {
  const a = S.ui.nutAdd; if (!a || !a.lastFile) return;
  const ctl = setBusy(a, 'Warte auf Claudes Antwort …');
  try {
    const r = await AI.json('Lies die Ziffernfolge unter dem Strichcode (EAN/GTIN) auf dem Foto ab. Antworte nur mit JSON: {"ean":"4006040001234"} oder {"ean":null}, wenn sie nicht lesbar ist.', { images: a.lastFile, signal: ctl.signal });
    if (S.ui.nutAdd !== a) return;
    if (r && r.ean) { a.step = 'scan-fail'; handleEan(r.ean); } else backFromBusy(a, 'Auch Claude konnte keine Nummer lesen. Tippe sie bitte ein.');
  } catch (e) { if (S.ui.nutAdd === a) backFromBusy(a, aiErr(e)); }
}
/* Nährwerttabelle vom Foto: Das Handy verkleinert das Foto, unser Server lässt es ablesen (server/functions/etikett) und schickt nur die Werte zurück.
   Geht angemeldet und nur, wenn in SERVER `label: true` steht. Sonst bleibt der Weg über den eigenen Claude-Chat (claudeOn). */
const labelOn = () => !!SERVER.label && shareOn();
const LABEL_ERR = {
  unreadable: 'Auf dem Foto war keine Nährwerttabelle zu lesen. Geh näher ran und halte das Handy gerade, oder trag die Werte selbst ein.',
  image: 'Dieses Bild lässt sich nicht öffnen. Mach bitte ein neues Foto.', limit_user: 'Für heute sind es genug Fotos. Morgen geht es weiter, bis dahin trag die Werte bitte selbst ein.',
  limit_all: 'Heute haben schon sehr viele fotografiert. Morgen geht es weiter, bis dahin trag die Werte bitte selbst ein.', net: 'Keine Verbindung. Prüf dein Internet oder trag die Werte selbst ein.',
  other: 'Das Ablesen klappt gerade nicht. Versuch es später noch einmal oder trag die Werte selbst ein.'
};
async function labelImage(file) {
  const { img, url } = await loadImage(file);
  try { return toCanvas(img, 1600).toDataURL('image/jpeg', 0.85).split(',')[1]; } finally { URL.revokeObjectURL(url); }
}
async function labelPhoto(a, file) {
  const ctl = setBusy(a, 'Ich lese die Nährwerttabelle …'), still = () => S.ui.nutAdd === a && !ctl.signal.aborted;
  let r = null, err = '';
  try {
    const image = await labelImage(file).catch(() => ''); if (!still()) return;
    if (image.length < 1000) err = LABEL_ERR.image;
    else { r = await srvMe('/functions/v1/etikett', { body: { image } }); if (!r || !r.readable || !r.per100) err = LABEL_ERR.unreadable; }
  } catch (e) { err = (e && e.text) || (e && e.net ? LABEL_ERR.net : LABEL_ERR[e && e.code] || LABEL_ERR.other); }
  if (!still()) return;
  if (!err) labelFill(a, r);
  backFromBusy(a, err || null);
}
function labelFill(a, r) {
  const d = a.draft;
  if (!d.name && r.name) d.name = str(r.name);
  if (!d.brand && r.brand) d.brand = str(r.brand);
  if (r.unit === 'ml') d.unit = 'ml';
  if (r.portion != null && num(r.portion)) d.portion = fmt(num(r.portion));
  NUTRIENTS.forEach(([k]) => { const v = num(r.per100[k]); if (v != null) d.per100[k] = fmt(v, 2); });
  delete d.per100.own;
  a.labelRead = true; a.labelGap = NUTRIENTS.filter(([k]) => k !== 'fiber' && num(r.per100[k]) == null).map(([k, l]) => (k === 'kcal' ? 'Kalorien' : l.replace(/^davon | \(g\)$/g, '')));
}
async function readLabel(file) {
  const a = S.ui.nutAdd; if (!a || !a.draft) return;
  if (labelOn()) { labelPhoto(a, file); return; }
  const ctl = setBusy(a, 'Warte auf Claudes Antwort …');
  const prompt = [
    'Das Foto zeigt die Verpackung bzw. die Nährwerttabelle eines Lebensmittels. Lies die Nährwerte pro 100 g (bei Getränken pro 100 ml) ab.',
    'Ist nur kJ angegeben, rechne in kcal um (kJ geteilt durch 4,184). Stehen nur Werte pro Portion da und ist die Portionsgröße angegeben, rechne auf 100 g um.',
    'Erkennst du Produktname oder Marke, trag sie ein, sonst leer lassen. Fehlende Werte als null.',
    'Antworte nur mit JSON: {"readable":true,"name":"","brand":"","unit":"g","per100":{"kcal":0,"protein":0,"carbs":0,"sugar":0,"fat":0,"fiber":0,"salt":0},"portion":null}',
    'Ist keine Nährwerttabelle lesbar: {"readable":false}'
  ].join('\n');
  try {
    const r = await AI.json(prompt, { images: file, signal: ctl.signal });
    if (S.ui.nutAdd !== a) return;
    if (!r || r.readable === false || !r.per100) { backFromBusy(a, 'Auf dem Foto war keine lesbare Nährwerttabelle. Versuch ein schärferes Foto oder trag die Werte selbst ein.'); return; }
    labelFill(a, r); backFromBusy(a, null);
  } catch (e) { if (S.ui.nutAdd === a) backFromBusy(a, aiErr(e)); }
}
// Auf 5 runden, kleine Werte (unter 5) aber nicht auf 0 fallen lassen.
const round5 = (v) => { v = Math.max(0, v || 0); return v < 5 ? Math.round(v) : Math.round(v / 5) * 5; };
async function estimateMeal(file) {
  const a = S.ui.nutAdd; if (!a) return;
  const text = str(a.text);
  if (!file && text.length < 3) { a.error = 'Beschreib kurz, was du gegessen hast.'; render(); return; }
  const ctl = setBusy(a, 'Warte auf Claudes Antwort …');
  const prompt = [
    'Schätze die Nährwerte dieser Mahlzeit' + (file ? ' auf dem Foto' : '') + '.',
    text ? 'Beschreibung: "' + text.slice(0, 2000) + '"' : '',
    'Regeln, damit dieselbe Mahlzeit immer gleich geschätzt wird:',
    '- Zerlege sie in einzelne Lebensmittel (Getränke in ml, als "grams" angeben). Mengenangaben aus der Beschreibung haben immer Vorrang.',
    '- Ohne Mengenangabe nimm diese Standardportionen: 1 Scheibe Brot 50 g, 1 Brötchen 60 g, 1 Toastscheibe 25 g, 1 Ei 60 g, 1 Scheibe Käse 25 g, 1 Scheibe Wurst/Schinken 15 g, 1 EL Öl 10 g, 1 TL Butter/Margarine 5 g, 1 EL Frischkäse/Aufstrich 20 g, Nudeln/Reis/Kartoffeln gekocht 250 g, 1 Hähnchen- oder Putenbrust 150 g, 1 Steak 200 g, 1 Fischfilet 150 g, Gemüse als Beilage 150 g, Salat als Beilage 100 g, 1 Apfel/Banane/Orange 150 g, 1 Glas 200 ml, 1 Tasse 250 ml, 1 Becher Joghurt/Skyr 150 g, 1 Portion Müsli/Haferflocken 60 g, 1 Pizza 350 g, 1 Döner 400 g, 1 Burger 250 g, 1 Portion Pommes 150 g, 1 Riegel 40 g.',
    '- Bratfett nur, wenn es genannt ist oder das Gericht gebraten bzw. frittiert ist: dann 1 EL Öl pro Portion.',
    '- Nimm durchschnittliche Nährwerte für Deutschland (z. B. Bundeslebensmittelschlüssel), keine Markenwerte, außer die Marke ist genannt. Rohgewicht nur, wenn ausdrücklich "roh" oder "ungekocht" dasteht.',
    '- Runde "grams" auf 5 g, "kcal" auf 5 und die Makros auf ganze Gramm.',
    '- Reihenfolge wie in der Beschreibung bzw. vom größten zum kleinsten Bestandteil.',
    'Antworte nur mit einem JSON-Array: [{"name":"Magerquark","grams":250,"kcal":170,"protein":30,"carbs":10,"fat":1}]'
  ].filter(Boolean).join('\n');
  try {
    const arr = await AI.json(prompt, file ? { signal: ctl.signal, images: file } : { signal: ctl.signal });
    if (S.ui.nutAdd !== a) return;
    const items = (Array.isArray(arr) ? arr : []).filter((x) => x && x.name).slice(0, 20).map((x) => ({
      name: str(x.name), grams: round5(num(x.grams)), kcal: round5(num(x.kcal)),
      protein: r1(Math.max(0, num(x.protein) || 0)), carbs: r1(Math.max(0, num(x.carbs) || 0)), fat: r1(Math.max(0, num(x.fat) || 0))
    }));
    if (!items.length) { backFromBusy(a, 'Claude konnte daraus keine Lebensmittel ableiten. Beschreib es etwas genauer.'); return; }
    a.items = items; a.step = 'estimate'; a.ctl = null; a.error = null; render();
  } catch (e) { if (S.ui.nutAdd === a) backFromBusy(a, aiErr(e)); }
}

/* ---------- day view ---------- */
/* Balken je Nährwert. Eiweiß ist ein Mindestwert: mehr davon ist kein Problem (min) */
function macroBar(label, val, goal, min) {
  const pct = goal ? Math.min(100, (val / goal) * 100) : 0, over = goal && !min && val > goal * 1.05;
  return `<div class="macro"><div class="macro-top"><span>${label}</span><span class="num">${fmt(val, 0)}${goal ? ` / ${fmt(goal, 0)}` : ''} g</span></div>${goal ? `<div class="bar-track"><span class="${over ? 'over' : ''}" style="width:${pct}%"></span></div>` : ''}</div>`;
}
const macroBars = (v, g) => `<div class="macros">${macroBar('Eiweiß', v.protein, g.protein, true)}${macroBar('Kohlenhydrate', v.carbs, g.carbs)}${macroBar('Fett', v.fat, g.fat)}</div>`;
/* again = eigene Produkte mit „+“: noch einmal dieselbe Menge wie zuletzt */
const dishSelf = () => { const a = S.ui.nutAdd; return a && a.pick && a.dish ? a.dish.id || '-' : ''; };
function foodItem(f, act, attr, again) {
  const b = perBase(f), amt = again && !dishSelf() && f.lastAmount, sub = amt ? `${esc(amtText(f, amt))} · ${fmt(scaleFood(f, amt).kcal, 0)} kcal` : `${fmt(b.kcal, 0)} kcal / ${esc(perName(f))} · ${macroText(b)}`;
  const main = `<button class="swap-item" type="button" data-act="${act}" ${attr}><span>${esc(f.name)}${f.brand ? ` <span class="muted">· ${esc(f.brand)}</span>` : ''}${f.quantity ? ` <span class="muted">· ${esc(f.quantity)}</span>` : ''}</span><small class="num">${sub}</small></button>`;
  return amt ? `<div class="food-again">${main}<button class="icon-btn add" type="button" data-act="food-again" data-id="${esc(f.id)}" aria-label="${esc(`${amtText(f, amt)} ${f.name} gleich eintragen`)}">${ICON.plus}</button></div>` : main;
}
const usualList = (max) => { const l = usualFoods(S.ui.nutAdd ? S.ui.nutAdd.meal : '', max); return l.length ? `<p class="week-label">Zuletzt verwendet</p><div class="swap">${l.map((f) => foodItem(f, 'food-pick', `data-id="${esc(f.id)}"`, true)).join('')}</div>` : ''; };
function foodResults() {
  const q = str(S.ui.foodQuery); if (q && !BLS) blsLoad();
  const own = q ? ownSearch(q, 8) : [], st = S.ui.offRes && (S.ui.offRes.q || '').toLowerCase() === q.toLowerCase() ? S.ui.offRes : null; // Treffer zu einem anderen Wort nicht mehr zeigen
  if (!q) return usualList(12) || `<p class="small muted">${dishSelf() ? 'Tipp die Zutat ein.' : 'Tipp ein, was du gegessen hast.'} Was du benutzt, merkt sich die App und zeigt es hier.</p>`;
  let off = '';
  if (st && st.status === 'running') off = `<div class="gen-status"><span class="spinner"></span><span class="small">${st.busy ? 'Open Food Facts ist gerade ausgelastet, ich versuche es weiter …' : 'Suche in Open Food Facts …'}</span></div>`;
  else if (st && st.status === 'error') off = `<p class="err">${esc(st.error)}</p>`;
  else if (st && st.status === 'done') {
    off = st.items.length
      ? `<p class="week-label">Open Food Facts · ${st.items.length} Treffer für „${esc(st.q)}“</p><div class="swap">${st.items.map((f, i) => foodItem(f, 'off-pick', `data-i="${i}"`)).join('')}</div><p class="off-note">Daten von Open Food Facts (ODbL). Nur Produkte mit Nährwerten werden angezeigt.</p>`
      : `<p class="small muted">Für „${esc(st.q)}“ nichts in Open Food Facts gefunden. Versuch einen anderen Begriff oder leg das Produkt selbst an.</p>`;
  }
  let bls = '';
  if (q.length >= 2) {
    if (!BLS) bls = '<p class="small muted">Lade Lebensmittel …</p>';
    else {
      const have = new Set(own.map((f) => f.id)), r = foodSearch(q), day = r.hits.filter((x) => !have.has(x.id)).map(dailyFood).filter(Boolean); day.forEach((f) => have.add(f.id));
      const rest = r.more.map(blsFood).filter((f) => !have.has(f.id)), item = (f) => foodItem(f, 'bls-pick', `data-id="${esc(f.id)}"`);
      if (day.length || rest.length) bls = `<p class="week-label">Lebensmittel</p>${r.note ? `<p class="small muted">${r.note}</p>` : ''}${day.length ? `<div class="swap">${day.map(item).join('')}</div>` : ''}${rest.length ? `${day.length ? '<p class="week-label">Weitere</p>' : ''}<div class="swap">${rest.map(item).join('')}</div>` : ''}<p class="off-note">${BLS_NOTE}</p>`;
    }
  }
  const shown = new Set(own.map((f) => f.id)), shList = st && st.shared ? st.shared.map((f, i) => [f, i]).filter(([f]) => !shown.has(f.id)) : [];
  const sh = shList.length ? `<p class="week-label">Von anderen Nutzern angelegt</p><div class="swap">${shList.map(([f, i]) => foodItem(f, 'shared-pick', `data-i="${i}"`)).join('')}</div>` : '';
  const ownBlock = own.length ? `<p class="week-label">Deine Produkte</p><div class="swap">${own.map((f) => foodItem(f, 'food-pick', `data-id="${esc(f.id)}"`, true)).join('')}</div>` : '';
  return ownBlock + bls + sh + off || (q.length >= 2 ? '<p class="small muted">Hier ist nichts dabei. Tipp auf „In der Datenbank suchen“, dort gibt es viel mehr Produkte.</p>' : '');
}
function refreshFoodResults() { const box = document.getElementById('food-results'); if (box) box.innerHTML = foodResults(); }
const delBox = (f, src) => `<div class="confirm"><strong>„${esc(f.name)}“ löschen?</strong><p class="small">Was du damit schon eingetragen hast, bleibt im Tagebuch.${!f.shared ? '' : shareOn() ? ' Auch andere Nutzer finden es dann nicht mehr.' : ' Andere Nutzer finden es weiter, weil du gerade nicht angemeldet bist.'}${src ? ' Über die Suche findest du es wieder.' : ''}</p><div class="btn-row"><button class="btn danger solid" type="button" data-act="food-del">Löschen</button><button class="btn" type="button" data-act="confirm-cancel">Abbrechen</button></div></div>`;
function addPanel() {
  const a = S.ui.nutAdd, mealName = (MEALS.find((m) => m.id === a.meal) || {}).label || '';
  const err = a.error ? `<p class="err" role="alert">${esc(a.error)}</p>` : '', low = ['new-product', 'amount', 'manual', 'dish'].includes(a.step); // bei langen Formularen steht die Meldung direkt über dem Knopf
  const pick = !!(a.dish && a.pick), into = pick ? 'Zum Gericht hinzufügen' : `Zu ${esc(mealName)} hinzufügen`, prev = a.step === 'menu' ? lastMeal(a.meal, a.day || S.ui.nutDate) : null;
  let body = '';
  if (a.step === 'menu') {
    body = `<div class="add-grid">
      <button class="add-opt" type="button" data-act="scan">${ICON.barcode}<span>Barcode</span></button>
      <button class="add-opt" type="button" data-act="nut-step" data-step="foods">${ICON.search}<span>Suchen</span></button>
      ${claudeOn() ? `<button class="add-opt" type="button" data-act="nut-step" data-step="describe">${ICON.text}<span>Beschreiben</span></button>
      <button class="add-opt" type="button" data-act="meal-photo">${ICON.camera}<span>Foto</span></button>` : ''}
      <button class="add-opt" type="button" data-act="nut-step" data-step="manual">${ICON.pen}<span>Manuell</span></button>
      <button class="add-opt" type="button" data-act="nut-step" data-step="dish">${ICON.pot}<span>Gericht</span></button>
    </div>
    ${prev && !a.more ? `<button class="swap-item same" type="button" data-act="meal-copy" data-k="${prev.k}"><span><strong>Wie ${esc(likeDay(prev.k, a.day || S.ui.nutDate))}</strong></span><small class="num">${esc(prev.l.slice(0, 3).map((e) => e.name).join(', '))}${prev.l.length > 3 ? ` und ${prev.l.length - 3} mehr` : ''} · ${fmt(sumEntries(prev.l).kcal, 0)} kcal</small></button>` : ''}
    ${usualList(5)}`;
  } else if (a.step === 'busy') {
    body = `<div class="gen-status"><span class="spinner"></span><span class="small">${esc(a.msg)}</span></div>${a.ctl ? '<button class="btn" type="button" data-act="busy-cancel" style="justify-self:start">Abbrechen</button>' : ''}`;
  } else if (a.step === 'scan-fail') {
    body = `<label class="field">Barcode-Nummer<input id="ean-in" inputmode="numeric" autocomplete="off" placeholder="z. B. 4006040001232" value="${esc(a.eanInput || '')}" data-bind="nutf" data-f="eanInput"></label>
      <div class="btn-row"><button class="btn primary" type="button" data-act="ean-lookup">Weiter</button><button class="btn" type="button" data-act="scan">Neu scannen</button>
      ${a.lastFile && claudeOn() ? '<button class="btn" type="button" data-act="barcode-ai">Claude die Nummer lesen lassen</button>' : ''}</div>`;
  } else if (a.step === 'new-product') {
    const d = a.draft, has = S.nut.foods[d.id], src = has && (has.source || foodOrig(has)), pcs = d.unit === 'Portion', per = pcs ? 'Portion' : `100 ${d.unit}`;
    body = `<div class="stack">
      <p class="eyebrow">${S.nut.foods[d.id] ? 'Produkt bearbeiten' : 'Neues Produkt'}${d.ean ? ' · EAN ' + esc(d.ean) : ''}</p>
      ${d.ean && !S.nut.foods[d.id] ? `<p class="small muted">${esc(a.offNote || 'Dieses Produkt kennt dein Satzbuch noch nicht.')} ${labelOn() ? 'Fotografier die Nährwerttabelle auf der Packung oder trag die Werte ein' : `Trag die Werte von der Packung ein${claudeOn() ? ' oder lass Claude das Etikett lesen' : ''}`}.</p>` : ''}
      ${labelOn() ? (pcs ? '' : `<button class="btn${has || a.labelRead ? '' : ' primary'}" type="button" data-act="label-photo">${svgI('camera', 20)} ${a.labelRead ? 'Noch einmal fotografieren' : 'Nährwerttabelle fotografieren'}</button>${askBox(a.labelAsk, 'label-photo', 'Verstanden, Foto machen')}`)
        : claudeOn() ? `<button class="btn" type="button" data-act="label-photo">${a.labelRead ? 'Etikett noch einmal lesen lassen' : 'Etikett von Claude lesen lassen'}</button>` : ''}
      ${a.labelRead ? `<p class="small ok-note">Werte übernommen. ${(a.labelGap || []).length ? `Nicht zu lesen: ${esc(a.labelGap.join(', '))}. Trag das bitte nach und vergleich den Rest kurz.` : 'Bitte kurz mit der Packung vergleichen.'}</p>` : ''}
      <div class="day-fields"><label class="field">Name<input id="pd-name" value="${esc(d.name)}" placeholder="z. B. Skyr Natur" data-bind="draft" data-f="name"></label>
      <label class="field">Einheit<select id="pd-unit" data-bind="draft" data-f="unit"><option value="g" ${d.unit === 'g' ? 'selected' : ''}>g</option><option value="ml" ${d.unit === 'ml' ? 'selected' : ''}>ml</option>${pcs ? '<option value="Portion" selected>Portion</option>' : ''}</select></label></div>
      <div class="row2"><label class="field">Marke<input id="pd-brand" value="${esc(d.brand)}" placeholder="optional" data-bind="draft" data-f="brand"></label>
      ${pcs ? '' : `<label class="field">Portion (${esc(d.unit)})<input id="pd-portion" inputmode="decimal" value="${esc(d.portion)}" placeholder="optional" data-bind="draft" data-f="portion"></label>`}</div>
      <p class="small muted">Nährwerte pro ${esc(per)}</p>
      <div class="edit-grid">${[...NUTRIENTS.slice(1), NUTRIENTS[0]].map(([k, l]) => `<label class="field">${l}<input id="pd-${k}" inputmode="decimal" value="${esc(d.per100[k])}" data-bind="draft100" data-f="${k}"></label>`).join('')}</div>
      ${kcalHintP(d.per100, 'pd')}
      ${d.ean && shareOn() ? `<label class="check"><input type="checkbox" id="pd-share" ${a.share ? 'checked' : ''} data-bind="nutf" data-f="share">Für alle Satzbuch-Nutzer teilen, ohne deinen Namen</label>` : ''}
      ${err}
      <button class="btn primary" type="button" data-act="product-save">Speichern und weiter</button>
      ${has && foodOrig(has) ? '<button class="btn" type="button" data-act="food-reset">Originalwerte wiederherstellen</button>' : ''}
      ${!has ? '' : S.ui.confirm && S.ui.confirm.kind === 'food-del' ? delBox(has, src)
        : `<button class="btn ghost danger" type="button" data-act="food-del-ask">${src ? 'Aus meiner Liste löschen' : 'Produkt löschen'}</button>`}
    </div>`;
  } else if (a.step === 'amount') {
    const f = a.food, pcs = isPcs(f), unit = f.unit || 'g', now = amountOf(a.amount), v = scaleFood(f, now || 0), por = portionsOf(f);
    const quick = pcs ? [0.5, 1, 1.5, 2, 3] : [...new Set([f.lastAmount, 50, 100, 150, 200, 250].filter((x) => x > 0 && !por.some((p) => p[1] === x)))].slice(0, por.length ? 4 : 6);
    body = `<div class="stack">
      <div><h3>${esc(f.name)}</h3><p class="small muted num">${f.brand ? esc(f.brand) + ' · ' : ''}${esc(pcs ? '1 Portion' : perName(f))}: ${fmt(perBase(f).kcal, 0)} kcal · ${macroText(perBase(f))}</p>
        ${f.source === 'off' ? '<p class="off-note">Nährwerte von Open Food Facts (ODbL). Kurz mit der Packung vergleichen.</p>' : ''}
        ${f.source === 'shared' ? `<p class="off-note">Von einem anderen Nutzer angelegt. Kurz mit der Packung vergleichen. ${a.reported === f.ean ? '<strong>Danke, ist gemeldet.</strong>' : '<button class="link" type="button" data-act="food-report">Werte stimmen nicht? Melden</button>'}</p>` : ''}
        <p class="off-note" id="share-note" role="status" ${a.shareNote ? '' : 'hidden'}>${esc(a.shareNote || '')}</p></div>
      <div class="chips">${por.map((p, i) => `<button class="chip" type="button" data-act="por-pick" data-i="${i}" aria-pressed="${!!a.por && a.por[1] === p[1] && a.por[0] === p[0]}">${esc(p[0])} <small>${fmt(p[1])} ${esc(unit)}</small></button>`).join('')}${quick.map((q) => `<button class="chip" type="button" data-act="amount-quick" data-val="${q}" aria-pressed="${!a.por && now === q}">${fmt(q)}${pcs ? '' : ' ' + esc(unit)}</button>`).join('')}</div>
      ${a.por ? `<div class="qty"><button class="icon-btn" type="button" data-act="por-step" data-d="-1" aria-label="Weniger" ${a.cnt <= 0.5 ? 'disabled' : ''}>${ICON.minus}</button><span class="num" aria-live="polite">${fmt(a.cnt)} × ${esc(a.por[0].replace(/^1 /, ''))}</span><button class="icon-btn" type="button" data-act="por-step" data-d="1" aria-label="Mehr">${ICON.plus}</button></div>` : ''}
      <label class="field">${pcs ? 'Portionen' : `Menge (${esc(unit)})`}<input id="nut-amount" inputmode="decimal" value="${esc(a.amount)}" data-bind="nutAmount"></label>
      <p class="amount-preview num" id="amount-preview">= ${fmt(v.kcal, 0)} kcal · ${macroText(v)}</p>
      ${err}${askBox(a.ask, 'amount-add', 'Ja, eintragen')}
      <button class="btn primary" type="button" data-act="amount-add">${into}</button>
      ${f.parts && pick ? '' : `<button class="link" type="button" data-act="food-edit" style="justify-self:start">${f.parts ? 'Gericht' : 'Produkt'} bearbeiten${S.nut.foods[f.id] ? ' oder löschen' : ''}</button>`}
      ${f.source === 'bls' ? `<p class="off-note">${BLS_NOTE} Durchschnittswerte, je 100 g essbarer Anteil.</p>` : ''}
      ${f.source === 'est' ? '<p class="off-note">Typischer Wert, je nach Marke und Rezept etwas anders. Steht auf der Packung etwas anderes, tipp auf „Produkt bearbeiten“.</p>' : ''}
    </div>`;
  } else if (a.step === 'foods') {
    body = `<div class="q-row"><label class="field">Lebensmittel suchen<input id="food-q" type="search" enterkeyhint="search" autocomplete="off" value="${esc(S.ui.foodQuery)}" placeholder="z. B. Banane, Skyr, Marke oder Barcode" data-bind="foodq"></label><button class="icon-btn" type="button" data-act="scan" aria-label="Barcode scannen">${ICON.barcode}</button></div>
      <button class="btn primary" type="button" data-act="off-search" style="justify-self:start">${svgI('search', 16)} In der Datenbank suchen</button>
      <div class="stack" id="food-results" style="gap:10px">${foodResults()}</div>
      <button class="link" type="button" data-act="product-new" style="justify-self:start">+ Produkt ohne Barcode anlegen</button>`;
  } else if (a.step === 'describe') {
    body = `<label class="field">Was hast du gegessen?<textarea id="nut-text" placeholder="z. B. 250 g Magerquark mit einer Banane und 30 g Haferflocken" data-bind="nutf" data-f="text">${esc(a.text || '')}</textarea></label>
      <div class="btn-row"><button class="btn primary" type="button" data-act="estimate-run">Nährwerte schätzen</button><button class="btn" type="button" data-act="meal-photo">Mit Foto</button></div>`;
  } else if (a.step === 'estimate') {
    const t = sumEntries(a.items);
    body = `<p class="small muted">Geschätzt von Claude. Prüf die Mengen, bevor du speicherst.</p>
      <ul class="food-list">${a.items.map((it, i) => `<li><div class="food-main"><span class="food-name">${esc(it.name)}</span><span class="small muted num est-amt"><input class="inp" id="est-${i}" inputmode="decimal" value="${esc(fmt(it.grams))}" aria-label="Menge ${esc(it.name)} in Gramm" data-bind="est" data-i="${i}"> g · ${macroText(it)}</span></div><span class="food-kcal num">${fmt(it.kcal, 0)}</span><button class="icon-btn sm" type="button" aria-label="${esc(it.name)} entfernen" data-act="est-del" data-i="${i}">${ICON.x}</button></li>`).join('')}</ul>
      <p class="small num"><strong>Gesamt ${fmt(t.kcal, 0)} kcal</strong> · ${macroText(t)}</p>
      <button class="btn primary" type="button" data-act="est-add" ${a.items.length ? '' : 'disabled'}>${into}</button>`;
  } else if (a.step === 'manual') {
    const m = a.manual;
    body = `<div class="stack">
      <div class="day-fields"><label class="field">Lebensmittel<input id="mn-name" value="${esc(m.name)}" placeholder="z. B. Proteinriegel" data-bind="manual" data-f="name"></label>
      <label class="field">Menge (g)<input id="mn-amount" inputmode="decimal" placeholder="optional" value="${esc(m.amount)}" data-bind="manual" data-f="amount"></label></div>
      <div class="edit-grid">${[['protein', 'Eiweiß (g)'], ['carbs', 'Kohlenhydrate (g)'], ['fat', 'Fett (g)'], ['kcal', 'kcal']].map(([k, l]) => `<label class="field">${l}<input id="mn-${k}" inputmode="decimal" value="${esc(m[k])}" data-bind="manual" data-f="${k}"></label>`).join('')}</div>
      ${kcalHintP(m, 'mn')}
      <p class="small muted">Werte für die ganze Menge, nicht pro 100 g. Nur die Kalorien reichen auch. Beim nächsten Mal findest du es über die Suche.</p>
      ${err}${askBox(a.ask, 'manual-add', 'Ja, eintragen')}
      <button class="btn primary" type="button" data-act="manual-add">${into}</button>
    </div>`;
  } else if (a.step === 'dish') {
    const d = a.dish, has = d.id && S.nut.foods[d.id];
    body = `<div class="stack">
      <label class="field">Name des Gerichts<input id="ds-name" value="${esc(d.name)}" placeholder="z. B. Lasagne" data-bind="dish" data-f="name"></label>
      <p class="week-label">Zutaten für das ganze Gericht</p>
      ${d.items.length ? `<ul class="food-list">${d.items.map((e, i) => `<li><div class="food-main"><span class="food-name">${esc(e.name)}</span><span class="small muted num">${e.amount ? esc(amtText(e, e.amount)) + ' · ' : ''}${macroText(e)}</span></div><span class="food-kcal num">${fmt(e.kcal, 0)}</span><button class="icon-btn sm" type="button" aria-label="${esc(e.name)} entfernen" data-act="dish-del" data-i="${i}">${ICON.x}</button></li>`).join('')}</ul>` : '<p class="small muted">Such die Zutaten nacheinander heraus und trag jeweils die Menge für den ganzen Topf ein.</p>'}
      <button class="btn" type="button" data-act="dish-item">+ Zutat</button>
      <label class="field" style="max-width:12rem">Reicht für wie viele Portionen?<input id="ds-n" inputmode="decimal" value="${esc(d.n)}" data-bind="dish" data-f="n" placeholder="z. B. 4"></label>
      <p class="amount-preview num dish-end" id="dish-one">${dishLine(d)}</p>
      ${d.items.some((x) => noMacros(x)) ? '<p class="small muted">Bei mindestens einer Zutat fehlen Eiweiß, Kohlenhydrate und Fett. Die Summe ist deshalb zu niedrig.</p>' : ''}
      ${err}
      <button class="btn primary" type="button" data-act="dish-save">Gericht speichern</button>
      ${!has ? '' : S.ui.confirm && S.ui.confirm.kind === 'food-del' ? delBox(has) : '<button class="btn ghost danger" type="button" data-act="food-del-ask">Gericht löschen</button>'}
    </div>`;
  }
  return `<div class="add-panel">
    ${low ? '' : err}${a.note && ['foods', 'menu'].includes(a.step) ? `<p class="copied" role="status">${esc(a.note)}</p>` : ''}${pick && a.step !== 'busy' ? `<p class="week-label">Zutat für ${esc(str(a.dish.name) || 'dein Gericht')}</p>` : ''}
    ${body}
    ${nutIdle(a) ? '<button class="btn" type="button" data-act="nut-close">Fertig</button>' : ''}
    <div class="add-foot">${a.step === 'busy' ? '<span></span>' : pick ? '<button class="link" type="button" data-act="nut-step" data-step="dish">← Zurück zum Gericht</button>' : a.step !== 'menu' ? '<button class="link" type="button" data-act="nut-step" data-step="menu">← Andere Methode</button>' : '<span></span>'}${nutIdle(a) ? '' : '<button class="link" type="button" data-act="nut-close">Schließen</button>'}</div>
  </div>`;
}
function mealSection(m, day) {
  const items = day.entries.filter((e) => e.meal === m.id), t = sumEntries(items), undo = S.ui.undoFood;
  const open = S.ui.nutAdd && S.ui.nutAdd.meal === m.id;
  return `<section class="meal">
    <div class="meal-head"><div><h3>${m.label}</h3><span class="small muted num">${items.length ? `${fmt(t.kcal, 0)} kcal · ${macroText(t)}` : 'Noch nichts eingetragen'}</span></div>
    ${open ? '' : `<button class="icon-btn add" type="button" data-act="nut-add" data-meal="${m.id}" aria-label="Zu ${m.label} hinzufügen">${ICON.plus}</button>`}</div>
    ${items.length ? `<ul class="food-list">${items.map((e) => `<li><button class="food-main food-open" type="button" data-act="entry-open" data-id="${e.id}" aria-label="${esc(e.name)}: Nährwerte ansehen"><span class="food-name">${esc(e.name)}</span><span class="small muted num">${e.amount ? esc(amtText(e, e.amount)) + ' · ' : ''}${macroText(e)}</span></button><span class="food-kcal num">${fmt(e.kcal, 0)}</span><button class="icon-btn sm" type="button" aria-label="${esc(e.name)} entfernen" data-act="entry-del" data-id="${e.id}">${ICON.x}</button></li>`).join('')}</ul>` : ''}
    ${open ? '' : epDue(m.id, S.ui.nutDate, items)}
    ${undo && undo.k === S.ui.nutDate && undo.meal === m.id ? `<p class="undo-row small" role="status"><span>${esc(undo.text)}</span><button class="link" type="button" data-act="entry-undo">Rückgängig</button></p>` : ''}
    ${open ? addPanel() : ''}
  </section>`;
}
/* Kalorien und Nährwerte aus den Körperdaten (Mifflin-St. Jeor), genutzt von Zielrechner und Einstieg */
/* Tippfehler bei Nährwerten. amount = Gramm, auf die sich die Werte beziehen, leer = unbekannt */
function nutProblem(o, amount, kcal) { // amount leer = unbekannt, zum Beispiel eine Portion
  const keys = NUTRIENTS.map(([k]) => k);
  if (keys.some((k) => str(o[k]) !== '' && (num(o[k]) == null || num(o[k]) < 0))) return 'Prüf bitte die Nährwerte. Erlaubt sind nur Zahlen ab 0.';
  if (amount != null && (amount <= 0 || amount > AMOUNT_MAX)) return 'Prüf bitte die Menge.';
  if (num(o.sugar) > (num(o.carbs) || 0) + 0.05) return 'Du hast mehr Zucker als Kohlenhydrate eingetragen. Zucker ist ein Teil der Kohlenhydrate. Prüf bitte beide Werte.';
  const sum = ['protein', 'carbs', 'fat'].reduce((a, k) => a + (num(o[k]) || 0), 0);
  if (amount && sum > amount * 1.05 + 1) return `Eiweiß, Kohlenhydrate und Fett sind zusammen mehr als ${fmt(amount, 0)} g. Prüf bitte die Werte und die Menge.`;
  if (kcal > (amount ? amount * 9.3 + 5 : 10000)) return 'So viele Kalorien passen nicht zur Menge. Prüf bitte die Werte.';
  return '';
}
/* Lange Ausdauereinheit heute? Was über die erste Stunde hinausgeht, steckt nicht im Tagesziel. Verbrauch grob: 7 kcal je kg und Stunde zusätzlich zur Ruhe */
function sportExtra(k) {
  const sec = S.workouts.filter((w) => dayKey(w.startedAt) === k).reduce((a, w) => a + w.exercises.filter((e) => ENDURANCE_GROUPS.includes(exGroup(e.name))).reduce((b, e) => b + e.sets.reduce((c, s) => c + (s.sec || 0), 0), 0), 0);
  const kcal = Math.round(((sec - 3600) / 3600) * 7 * bodyWeightAt(keyToDate(k).getTime()) / 50) * 50; return kcal >= 200 ? kcal : 0;
}
function viewNutDay() {
  const k = S.ui.nutDate, day = dayData(k), g = goalsAt(k), sum = daySum(k), today = dayKey(Date.now()), m = kcalMark(sum, g), left = g.kcal - sum.kcal, more = g.kcal ? sportExtra(k) : 0;
  const cups = Math.max(1, Math.ceil(g.water / 250)), full = Math.floor(day.water / 250);
  const quick = mealNow(), bare = day.entries.filter((e) => noMacros(e) && e.kcal > 0).length, miss = day.entries.filter((e) => e.salt == null && e.fiber == null && e.sugar == null).length;
  return `${flash()}
  ${nutStrip(k, today)}
  ${k !== today ? '<button class="link center" type="button" data-act="nut-today">Zu heute springen</button>' : ''}
  <section class="panel nut-sum">
    ${g.kcal ? `<div class="nut-ring"><span><b class="num">${fmt(sum.kcal, 0)}</b><small>gegessen</small></span>
      ${ring(132, sum.kcal / g.kcal, 11, m.cls, `<b class="num">${fmt(Math.abs(left), 0)}</b><small>kcal ${left >= 0 ? 'übrig' : 'drüber'}</small>`)}
      <span><b class="num">${fmt(g.kcal, 0)}</b><small>Ziel</small></span></div>` : `<div class="nut-ring solo">${ring(132, 0, 11, '', `<b class="num">${fmt(sum.kcal, 0)}</b><small>kcal gegessen</small>`)}</div>`}
    ${macroBars(sum, g)}
    ${bare ? `<p class="small muted">Bei ${nOf(bare, 'Eintrag', 'Einträgen')} fehlen Eiweiß, Kohlenhydrate und Fett. Hier fehlt also etwas.</p>` : ''}
    ${more ? `<p class="small note">Heute war viel Ausdauer dabei. Dafür darf es etwa ${fmt(more, 0)} kcal mehr sein, vor allem Kohlenhydrate.</p>` : ''}
    ${day.entries.length ? `<details class="plan-more nut-more"><summary>Zucker, Ballaststoffe, Salz</summary><dl class="facts">${[['Zucker', sum.sugar, 0], ['Ballaststoffe', sum.fiber, 0], ['Salz', sum.salt, 1]].map(([l, v, d]) => `<div><dt>${l}</dt><dd class="num">${fmt(v, d)} g</dd></div>`).join('')}</dl><p class="small muted">Gut sind mindestens 30 g Ballaststoffe und höchstens 6 g Salz am Tag.${miss ? ` Bei ${nOf(miss, 'Eintrag', 'Einträgen')} fehlen diese Angaben.` : ''}</p></details>` : ''}
    ${S.ui.goalEdit ? '' : g.none ? `<p class="small muted">${noGoalNote()}</p>${isTeen() ? '' : '<button class="link" type="button" data-act="goal-edit" style="justify-self:start">Eigene Werte eintragen</button>'}` : `<button class="link" type="button" data-act="goal-edit" style="justify-self:start">${g.isDefault ? 'Das sind Standardwerte. Eigenes Ziel berechnen' : 'Ziele anpassen'}</button>`}
  </section>
  ${S.ui.goalEdit ? viewGoals() : k === today ? goalHint() : ''}
  <section class="panel meals">${MEALS.map((x) => mealSection(x, day)).join('')}</section>
  <div class="duo${noCalc() ? ' one' : ''}">${tileBtn('barcode', 'Barcode scannen', 'für ' + quick.label, `data-act="quick-scan" data-meal="${quick.id}"`)}${noCalc() ? '' : tileBtn('pot', 'Essensplan', epHas() ? 'Rezepte, Einkauf' : 'passend zum Ziel', 'data-act="ep-go"')}</div>
  <section class="panel">
    <div class="section-head"><h3>Trinken</h3><span class="small muted num">${fmt(day.water / 1000, 2)} / ${fmt(g.water / 1000, 2)} l</span></div>
    <div class="cups" aria-hidden="true">${Array.from({ length: Math.max(cups, full) }, (_, i) => `<span class="${i < full ? 'on' : ''}"></span>`).join('')}</div>
    <div class="btn-row"><button class="btn sm" type="button" data-act="water" data-ml="250">+ 250 ml</button><button class="btn sm" type="button" data-act="water" data-ml="500">+ 500 ml</button>${day.water > 0 ? '<button class="btn sm ghost" type="button" data-act="water" data-ml="-250">− 250</button>' : ''}</div>
    <p class="small muted">Wasser, Tee und Kaffee zählen mit. An Trainingstagen und bei Hitze trink mehr.</p>
  </section>
  <p class="small center">${termBtn('essen', 'Sorgen rund ums Essen?')}</p>`;
}
/* Mahlzeit passend zur Uhrzeit, für den schnellen Scan */
function mealNow() { const h = new Date().getHours(), id = h < 4 ? 'snack' : h < 11 ? 'fruehstueck' : h < 15 ? 'mittag' : h < 17 ? 'snack' : h < 22 ? 'abend' : 'snack'; return MEALS.find((m) => m.id === id); }
/* Woche des gewählten Tages: Ring = Anteil am Kalorienziel, grün mit Haken = im Ziel, Plus = darüber */
function nutStrip(k, today) {
  const first = dayKey(weekStart(keyToDate(k).getTime()));
  const cells = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((label, i) => {
    const key = shiftKey(first, i), v = daySum(key), g = goalsAt(key), m = kcalMark(v, g), long = keyToDate(key).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<li><button class="ws-cell${key === k ? ' today' : ''}" type="button" data-act="nut-goto" data-k="${key}" ${key > today ? 'disabled' : ''} ${key === k ? 'aria-current="date"' : ''} aria-label="${esc(long)}: ${v.n ? `${fmt(v.kcal, 0)} kcal${m.word ? ', ' + m.word : ''}` : 'nichts erfasst'}">${ring(34, g.kcal ? v.kcal / g.kcal : v.n ? 1 : 0, 4, m.cls, m.sign ? `<b class="ring-sign">${m.sign}</b>` : '')}<span class="ws-day" aria-hidden="true">${label}</span></button></li>`;
  }).join('');
  return `<section class="week-strip nut" aria-label="Tag auswählen">
    <div class="date-nav"><button class="icon-btn" type="button" data-act="nut-day" data-dir="-1" aria-label="Vorheriger Tag">${ICON.back}</button><h2>${esc(dateLabel(k))}</h2><button class="icon-btn" type="button" data-act="nut-day" data-dir="1" aria-label="Nächster Tag" ${k >= today ? 'disabled' : ''}>${ICON.chev}</button></div>
    <ol class="ws-days">${cells}</ol>
  </section>`;
}

/* ---------- week & month overview ---------- */
function daySum(k) { const d = dayData(k), t = sumEntries(d.entries); return Object.assign(t, { k, water: d.water || 0, n: d.entries.length }); }
function avgOf(list, f) { return list.length ? list.reduce((a, x) => a + x[f], 0) / list.length : 0; }
/* Tage für den Durchschnitt: ohne heute (noch nicht fertig) und ohne halb eingetragene Tage. Gibt es sonst keinen, zählen alle */
const fullDays = (list) => { const t = dayKey(Date.now()), on = list.filter((v) => v.n), past = on.filter((v) => v.k !== t), good = past.filter((v) => !halfDay(v, goalsAt(v.k))); return good.length ? good : past.length ? past : on; };
/* Erster Tag mit einem Eintrag: Vorher hatte man die App noch nicht */
const foodStart = () => Object.keys(S.nut.days).filter((k) => (S.nut.days[k].entries || []).length).sort()[0] || dayKey(Date.now());
/* Ein Satz, wenn der Schnitt nicht zum Ziel passt */
function avgText(full, g) {
  if (full.length < 3 || !g.kcal) return '';
  const d = Math.round((avgOf(full, 'kcal') - g.kcal) / 10) * 10, aim = goalAim(g);
  return aim === 'aufbauen' && d < g.kcal * -0.05 ? `Im Schnitt isst du etwa ${fmt(-d, 0)} kcal weniger als geplant. Zum Aufbauen ist das zu wenig.` : aim === 'abnehmen' && d > g.kcal * 0.05 ? `Im Schnitt isst du etwa ${fmt(d, 0)} kcal mehr als geplant. So nimmst du langsamer ab.` : '';
}
function statTiles(vals, g) {
  const today = dayKey(Date.now()), from = foodStart(), total = Math.max(1, vals.filter((v) => v.k <= today && (v.k >= from || v.n)).length);
  const logged = vals.filter((v) => v.n), full = fullDays(vals), ok = logged.filter((v) => kcalState(v, goalsAt(v.k)) === 'ok').length, half = logged.filter((v) => !full.includes(v) && v.k !== today).length;
  const drank = vals.filter((v) => v.water > 0 && v.k !== today), text = avgText(full, g), avg = {}; SUM_KEYS.forEach((x) => { avg[x] = avgOf(full, x); });
  const without = [logged.some((v) => v.k === today) && !full.some((v) => v.k === today) ? 'heute' : '', half ? nOf(half, 'halb eingetragenen Tag', 'halb eingetragene Tage') : ''].filter(Boolean);
  return `<div class="tiles">
    <div class="tile"><b>${full.length ? fmt(avg.kcal, 0) : '–'}</b><span>Ø kcal am Tag${g.kcal ? ` · Ziel ${fmt(g.kcal, 0)}` : ''}</span></div>
    <div class="tile"><b>${logged.length}<small>/${total}</small></b><span>${total === 1 ? 'Tag' : 'Tage'} erfasst</span></div>
    ${g.kcal ? `<div class="tile"><b>${ok}</b><span>${ok === 1 ? 'Tag' : 'Tage'} im Ziel</span></div>` : ''}
  </div>
  ${text ? `<p class="note">${text}</p>` : ''}
  ${logged.length ? `<section class="panel"><div class="section-head"><h3>Durchschnitt pro Tag</h3><span class="small muted">an ${nOf(full.length, 'erfassten Tag', 'erfassten Tagen')}</span></div>
    ${macroBars(avg, g)}
    ${without.length ? `<p class="small muted">Gerechnet ohne ${without.join(' und ')}.</p>` : ''}
    ${drank.length ? `<p class="small muted num">Trinken Ø ${fmt(avgOf(drank, 'water') / 1000, 1)} l an ${nOf(drank.length, 'Tag', 'Tagen')}</p>` : ''}</section>` : ''}`;
}
function topFoods(keys) {
  const m = new Map();
  keys.forEach((k) => dayData(k).entries.forEach((e) => { const key = e.name.trim(); const x = m.get(key) || { name: key, n: 0, kcal: 0 }; x.n++; x.kcal += e.kcal || 0; m.set(key, x); }));
  return [...m.values()].sort((a, b) => b.n - a.n || b.kcal - a.kcal).slice(0, 5);
}
function viewNutWeek() {
  const ws = S.ui.nutWeek, today = dayKey(Date.now()), cur = weekStart(Date.now());
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(ws + i * DAY + 3600e3)), g = goalsAt(keys[6]);
  const vals = keys.map(daySum);
  const tf = topFoods(keys);
  return `<section class="date-nav">
    <button class="icon-btn" type="button" data-act="nut-week" data-dir="-1" aria-label="Vorherige Woche">${ICON.back}</button>
    <h2>KW ${isoWeek(ws)}<small class="muted num">${dateShort(ws)} – ${dateShort(ws + 6 * DAY)}</small></h2>
    <button class="icon-btn" type="button" data-act="nut-week" data-dir="1" aria-label="Nächste Woche" ${ws >= cur ? 'disabled' : ''}>${ICON.chev}</button>
  </section>
  ${statTiles(vals, g)}
  <section class="panel"><div class="section-head"><h3>Kalorien pro Tag</h3>${g.kcal ? '<span class="small muted">gestrichelt = Ziel</span>' : ''}</div>
    ${barChart(vals.map((v) => ({ v: v.kcal, label: weekday(keyToDate(v.k).getTime()), cls: kcalMark(v, goalsAt(v.k)).cls })), null, 'Kalorien pro Tag', g.kcal)}
    <div class="row-list">${vals.map((v) => `<button class="row-btn day-row" type="button" data-act="nut-goto" data-k="${v.k}" ${v.k > today ? 'disabled' : ''}>
      <span><strong>${esc(weekday(keyToDate(v.k).getTime()))}, ${dateShort(keyToDate(v.k).getTime())}</strong><small class="muted num">${v.n ? (halfDay(v, goalsAt(v.k)) ? 'Unvollständig? ' : '') + macroText(v) : v.k > today || v.k < foodStart() ? '' : 'nichts erfasst'}</small></span>
      <span class="num kc ${kcalMark(v, goalsAt(v.k)).cls}">${v.n ? `${fmt(v.kcal, 0)} kcal ${kcalMark(v, goalsAt(v.k)).sign}` : '–'}</span>${svgI('chev', 14)}</button>`).join('')}</div>
  </section>
  ${tf.length ? `<section class="panel"><h3>Am häufigsten gegessen</h3><ul class="pr-list">${tf.map((x) => `<li><span>${esc(x.name)}</span><span class="muted num">${x.n}× · ${fmt(x.kcal, 0)} kcal</span></li>`).join('')}</ul></section>` : ''}`;
}
function viewNutMonth() {
  const now = new Date(), mk = S.ui.nutMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), offset = (first.getDay() + 6) % 7;
  const today = dayKey(Date.now());
  const keys = Array.from({ length: n }, (_, i) => dayKey(new Date(y, m - 1, i + 1).getTime())), g = goalsAt(keys[n - 1]);
  const vals = keys.map(daySum);
  const isCur = y === now.getFullYear() && m === now.getMonth() + 1;
  const weeks = [];
  vals.forEach((v) => { const ws = weekStart(keyToDate(v.k).getTime()); let w = weeks.find((x) => x.k === ws); if (!w) { w = { k: ws, days: [], all: [] }; weeks.push(w); } w.all.push(+v.k.slice(8)); if (v.n) w.days.push(v); });
  // Angeschnittene Woche am Monatsrand: die Tage dazuschreiben, denn die anderen zählen hier nicht mit
  const wkLabel = (w) => (w.all.length < 7 ? `${w.all[0]}.${w.all.length > 1 ? `–${w.all[w.all.length - 1]}.` : ''}` : 'KW ' + isoWeek(w.k));
  const tf = topFoods(keys);
  const short = (k) => (k >= 1000 ? fmt(k / 1000, 1) + 'k' : fmt(k, 0));
  return `<section class="date-nav">
    <button class="icon-btn" type="button" data-act="nut-month" data-dir="-1" aria-label="Vorheriger Monat">${ICON.back}</button>
    <h2>${esc(first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }))}</h2>
    <button class="icon-btn" type="button" data-act="nut-month" data-dir="1" aria-label="Nächster Monat" ${isCur ? 'disabled' : ''}>${ICON.chev}</button>
  </section>
  ${statTiles(vals, g)}
  <section class="panel">
    <div class="cal" role="grid" aria-label="Kalorien pro Tag im Monat">
      ${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => `<span class="cal-h">${d}</span>`).join('')}
      ${Array.from({ length: offset }, () => '<span></span>').join('')}
      ${vals.map((v, i) => { const x = kcalMark(v, goalsAt(v.k)); return `<button class="cal-d ${x.cls === 'warn' ? 'high' : x.s} ${v.k === today ? 'today' : ''}" type="button" data-act="nut-goto" data-k="${v.k}" ${v.k > today ? 'disabled' : ''} aria-label="${i + 1}. ${v.n ? `${fmt(v.kcal, 0)} kcal${x.word ? ', ' + x.word : ''}` : 'nichts erfasst'}"><b>${i + 1}${x.sign ? `<i>${x.sign}</i>` : ''}</b><small class="num">${v.n ? short(v.kcal) : ''}</small></button>`; }).join('')}
    </div>
    ${g.kcal ? `<div class="cal-legend small muted"><span><i class="cal-dot ok"></i>✓ im Ziel</span>${goalAim(g) === 'aufbauen' ? '<span><i class="cal-dot high"></i>− zu wenig, + zu viel</span>' : '<span><i class="cal-dot low"></i>darunter</span><span><i class="cal-dot high"></i>+ darüber</span>'}</div>` : ''}
  </section>
  ${weeks.some((w) => w.days.length) ? `<section class="panel"><div class="section-head"><h3>Ø kcal pro Woche</h3></div>${barChart(weeks.map((w) => ({ v: avgOf(fullDays(w.days), 'kcal'), label: wkLabel(w) })), (v) => fmt(v, 0), 'Durchschnittliche Kalorien pro Woche', g.kcal)}</section>` : ''}
  ${tf.length ? `<section class="panel"><h3>Am häufigsten gegessen</h3><ul class="pr-list">${tf.map((x) => `<li><span>${esc(x.name)}</span><span class="muted num">${x.n}× · ${fmt(x.kcal, 0)} kcal</span></li>`).join('')}</ul></section>` : ''}`;
}
function viewNutrition() {
  const v = S.ui.nutView;
  return `<div class="seg three" role="group" aria-label="Ansicht">${[['tag', 'Tag'], ['woche', 'Woche'], ['monat', 'Monat']].map(([k, l]) => `<button type="button" aria-pressed="${v === k}" data-act="nut-view" data-v="${k}">${l}</button>`).join('')}</div>
  ${v === 'woche' ? viewNutWeek() : v === 'monat' ? viewNutMonth() : viewNutDay()}`;
}
