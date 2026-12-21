/* Satzbuch nutrition: day log, week and month overview, barcode scanner, Open Food Facts, Claude estimates. */
'use strict';

const MEALS = [{ id: 'fruehstueck', label: 'Frühstück' }, { id: 'mittag', label: 'Mittagessen' }, { id: 'abend', label: 'Abendessen' }, { id: 'snack', label: 'Snacks' }];
const DEFAULT_GOALS = { kcal: 2500, protein: 150, carbs: 290, fat: 80, water: 3000, isDefault: true };
const NUTRIENTS = [['kcal', 'kcal'], ['protein', 'Eiweiß (g)'], ['carbs', 'Kohlenhydrate (g)'], ['sugar', 'davon Zucker (g)'], ['fat', 'Fett (g)'], ['fiber', 'Ballaststoffe (g)'], ['salt', 'Salz (g)']];
const goals = () => S.nut.goals || DEFAULT_GOALS;
const dayData = (k) => S.nut.days[k] || { date: k, entries: [], water: 0 };
function ensureDay(k) { if (!S.nut.days[k]) S.nut.days[k] = { date: k, entries: [], water: 0 }; return S.nut.days[k]; }

/* Kalorien aus den Nährwerten (EU-Nährwertkennzeichnung, kcal je Gramm) */
const MACRO_KCAL = { protein: 4, carbs: 4, fat: 9, fiber: 2 };
function macroKcal(o) {
  const ks = Object.keys(MACRO_KCAL).filter((k) => num(o[k]) != null);
  return ks.length ? Math.round(ks.reduce((a, k) => a + num(o[k]) * MACRO_KCAL[k], 0)) : null;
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
  if (k != null && Math.abs(k - c) > Math.max(5, c * 0.05)) return `Deine Nährwerte ergeben <strong class="num">${fmt(c, 0)} kcal</strong>. <button class="link" type="button" data-act="kcal-auto" data-pre="${pre}">Übernehmen</button>`;
  return 'Kalorien passen zu den Nährwerten.';
}
const kcalHintP = (o, pre) => `<p class="small muted kcal-hint" id="${pre}-hint" role="status">${kcalHint(o, pre)}</p>`;
function sumEntries(list) { return list.reduce((s, e) => ({ kcal: s.kcal + (e.kcal || 0), protein: s.protein + (e.protein || 0), carbs: s.carbs + (e.carbs || 0), fat: s.fat + (e.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 }); }
function scaleFood(food, amount) {
  const f = (amount || 0) / 100, p = food.per100 || {};
  const o = { kcal: Math.round((p.kcal || 0) * f), protein: r1((p.protein || 0) * f), carbs: r1((p.carbs || 0) * f), fat: r1((p.fat || 0) * f) };
  if (p.sugar != null) o.sugar = r1(p.sugar * f);
  if (p.fiber != null) o.fiber = r1(p.fiber * f);
  if (p.salt != null) o.salt = Math.round(p.salt * f * 100) / 100;
  return o;
}
const macroText = (v) => `E ${fmt(v.protein)} · K ${fmt(v.carbs)} · F ${fmt(v.fat)}`;
function dateLabel(k) {
  const t = dayKey(Date.now());
  const base = keyToDate(k).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return k === t ? 'Heute, ' + base : k === shiftKey(t, -1) ? 'Gestern, ' + base : base;
}

/* ---------- entry detail sheet ---------- */
const ENTRY_ROWS = [['kcal', 'Kalorien', 'kcal', 0], ['protein', 'Eiweiß', 'g', 1], ['carbs', 'Kohlenhydrate', 'g', 1], ['sugar', 'davon Zucker', 'g', 1], ['fat', 'Fett', 'g', 1], ['fiber', 'Ballaststoffe', 'g', 1], ['salt', 'Salz', 'g', 2]];
function findEntry(id) { const day = S.nut.days[S.ui.nutDate]; return day ? day.entries.find((e) => e.id === id) || null : null; }
function entrySource(e, food) { return food && food.source === 'off' ? 'Open Food Facts' : food && food.source === 'bls' ? 'Bundeslebensmittelschlüssel' : food && food.source === 'shared' ? 'Von anderen Nutzern' : food ? 'Eigenes Produkt' : e.estimated ? 'Geschätzt von Claude' : 'Manuell eingetragen'; }
function scaleEntry(e, amt) { const k = amt / e.amount, now = {}; ENTRY_ROWS.forEach(([key]) => { if (e[key] != null) now[key] = key === 'kcal' ? Math.round(e[key] * k) : key === 'salt' ? Math.round(e[key] * k * 100) / 100 : r1(e[key] * k); }); return now; }
function entryRows(e, food, amountStr) {
  const amt = num(amountStr);
  let now = e;
  if (amt && amt > 0 && amt !== e.amount) { if (food) now = scaleFood(food, amt); else if (e.amount) now = scaleEntry(e, amt); }
  const cell = (v, d) => (v == null ? '<span class="muted">–</span>' : fmt(v, d));
  return ENTRY_ROWS.map(([k, l, un, d]) => `<tr><td>${l}${un === 'kcal' ? '' : ' (' + un + ')'}</td><td class="num">${cell(now[k], d)}</td>${food ? `<td class="num muted">${cell(food.per100 && food.per100[k], d)}</td>` : ''}</tr>`).join('');
}
function renderEntry() {
  const el = $('#entrysheet'), u = S.ui.entry;
  const e = u ? findEntry(u.id) : null;
  if (!u || !e) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; syncSheetLock(); } if (u && !e) S.ui.entry = null; return; }
  el.hidden = false; syncSheetLock();
  const food = e.foodId ? S.nut.foods[e.foodId] : null, unit = e.unit || (food && food.unit) || 'g';
  const mealName = (MEALS.find((m) => m.id === e.meal) || {}).label || '';
  el.innerHTML = `<div class="sheet-backdrop" data-act="entry-close"></div>
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="entry-title">
      ${sheetHead(esc(mealName) + ' · ' + esc(dateLabel(S.ui.nutDate)), esc(e.name), 'entry-close', 'entry-title')}
      <div class="sheet-body">
        <p class="small muted">${food && food.brand ? esc(food.brand) + ' · ' : ''}${esc(entrySource(e, food))}${food && food.ean ? ' · EAN ' + esc(food.ean) : ''}</p>
        <div class="row2">
          <label class="field">Menge (${esc(unit)})<input id="entry-amount" inputmode="decimal" value="${esc(u.amount)}" ${!food && !e.amount ? 'disabled' : ''} data-bind="entry" data-f="amount"></label>
          <label class="field">Mahlzeit<select id="entry-meal" data-bind="entry" data-f="meal">${MEALS.map((m) => `<option value="${m.id}" ${u.meal === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label>
        </div>
        <div class="nut-table-wrap"><table class="nut-table">
          <thead><tr><th>Nährwert</th><th>Deine Portion</th>${food ? `<th>pro 100 ${esc(unit)}</th>` : ''}</tr></thead>
          <tbody id="entry-rows">${entryRows(e, food, u.amount)}</tbody>
        </table></div>
        ${food && food.source === 'off' ? '<p class="off-note">Nährwerte von Open Food Facts (ODbL). Bei Abweichungen die Werte auf der Packung nehmen.</p>' : ''}
        ${e.estimated ? '<p class="small muted">Diese Werte hat Claude geschätzt.</p>' : ''}
        <div class="btn-row"><button class="btn primary" type="button" data-act="entry-save">Speichern</button><button class="btn danger" type="button" data-act="entry-del" data-id="${e.id}">Entfernen</button></div>
      </div>
    </div>`;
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
  const d = emptyDraft(food.ean); d.id = food.id; d.name = food.name || ''; d.brand = food.brand || ''; d.unit = food.unit || 'g'; d.portion = food.portion ? fmt(food.portion) : '';
  NUTRIENTS.forEach(([k]) => { const v = food.per100 && food.per100[k]; d.per100[k] = v == null ? '' : fmt(v, 2); });
  return d;
}
function setBusy(a, msg) { a.back = a.step === 'busy' ? a.back : a.step; a.step = 'busy'; a.msg = msg; a.error = null; a.ctl = new AbortController(); render(); return a.ctl; }
function backFromBusy(a, err) { a.step = a.back || 'menu'; a.error = err || null; a.ctl = null; render(); }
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
function handleEan(code) {
  const a = S.ui.nutAdd; if (!a) return;
  const ean = String(code || '').replace(/\D/g, '');
  if (ean.length < 6) { a.step = 'scan-fail'; a.error = 'Diese Nummer sieht nicht wie ein Barcode aus.'; render(); return; }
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
function blsLoad() {
  if (BLS || blsWait) return;
  blsWait = fetch('data/bls.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
    .then((j) => { BLS = j.foods.map((f) => { const h = foldText(f[1]); return { f, h, n: h.replace(/[^a-z0-9]/g, '') }; }); refreshFoodResults(); })
    .catch(() => { blsWait = null; });
}
const blsFood = (f) => ({ id: 'bls-' + f[0], ean: '', name: f[1], brand: '', unit: 'g', portion: null, source: 'bls',
  per100: { kcal: f[2], protein: f[3] || 0, carbs: f[4] || 0, sugar: f[5], fat: f[6] || 0, fiber: f[7], salt: f[8] }, lastAmount: null, usedAt: 0, uses: 0 });
// Mehrzahl und kurze Endungen: „Mandeln“ findet auch „Mandel“
const wordForms = (t) => [t, ...(t.length >= 5 ? ['en', 'n', 'e', 's'].filter((x) => t.endsWith(x)).map((x) => t.slice(0, -x.length)) : [])];
/* Treffer zuerst, bei denen der Name mit dem Wort beginnt, dann kurze Namen und rohe Lebensmittel */
function blsSearch(query, max) {
  if (!BLS) return [];
  let q = foldText(query).trim(); q = BLS_SYN[q] || q;
  const terms = q.split(/\s+/).filter(Boolean).map(wordForms), qn = q.replace(/[^a-z0-9]/g, ''); if (!terms.length) return [];
  const first = terms[0].reduce((a, b) => (b.length < a.length ? b : a)), esc1 = first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const whole = new RegExp('^' + esc1 + '\\w{0,2}($|[\\s,(/])'), word = new RegExp('(^|[\\s/(,-])' + esc1);
  const out = [];
  for (const x of BLS) {
    if (!(terms.every((v) => v.some((t) => x.h.includes(t))) || (qn.length >= 4 && x.n.includes(qn)))) continue;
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
const sharedFood = (r) => ({ id: r.ean, ean: r.ean, name: str(r.name), brand: str(r.brand), quantity: '', unit: r.unit === 'ml' ? 'ml' : 'g', portion: optNum(r.portion), source: 'shared',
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
  try { const r = await srvMe(`/rest/v1/shared_foods?select=${SHARED_COLS}&or=(name.ilike.${pat},brand.ilike.${pat})&order=name&limit=20`, { method: 'GET' }); return (r || []).map(sharedFood); }
  catch (e) { return []; }
}
/* Teilen läuft im Hintergrund. Klappt es nicht, bleibt das Produkt trotzdem auf dem Handy. */
async function shareFood(food) {
  if (!shareOn() || !food.ean) return;
  const p = food.per100, body = { p_ean: food.ean, p_name: food.name, p_brand: food.brand || '', p_unit: food.unit, p_portion: food.portion || null };
  NUTRIENTS.forEach(([k]) => { body['p_' + k] = p[k] == null ? null : p[k]; });
  try { const r = await srvMe('/rest/v1/rpc/food_share', { body }); if (r === 'ok') { food.shared = true; save(); } } catch (e) { /* bleibt nur auf dem Handy */ }
}
async function reportFood(food) {
  const a = S.ui.nutAdd; if (!food || !food.ean) return;
  try { await srvMe('/rest/v1/rpc/food_report', { body: { p_ean: food.ean } }); if (a) a.reported = food.ean; }
  catch (e) { if (a) a.error = 'Melden hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.'; }
  if (S.ui.nutAdd === a) render();
}

/* ---------- Open Food Facts: free product database (ODbL) ---------- */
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
    unit: /^(ml|cl|l)$/i.test(str(prod.product_quantity_unit)) ? 'ml' : 'g', portion: numApi(prod.serving_quantity) || null, source: 'off',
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
    draft.unit = /^(ml|cl|l)$/i.test(str(prod.product_quantity_unit)) ? 'ml' : 'g';
    a.offNote = 'Open Food Facts kennt das Produkt, hat aber keine Nährwerte dazu.';
  } else a.offNote = failed ? 'Open Food Facts war gerade nicht erreichbar (offline?).' : 'Dieses Produkt ist noch nicht in Open Food Facts.';
  a.step = 'new-product'; a.draft = draft; a.labelRead = false; a.error = null; render();
}
async function offSearch() {
  const q = str(S.ui.foodQuery);
  if (q.length < 2) { S.ui.offRes = { q, status: 'error', items: [], error: 'Gib mindestens zwei Buchstaben ein.' }; refreshFoodResults(); return; }
  if (/^\d{8,14}$/.test(q)) { handleEan(q); return; }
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
        return (j.products || []).map((p) => offProductToFood(p, str(p.code))).filter((f) => f && f.id);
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
  $('#scanner').hidden = false; $('#scan-msg').textContent = 'Kamera wird gestartet …';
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
    a.error = e && e.name === 'NotAllowedError' ? 'Kein Kamerazugriff. Erlaube ihn in den iPhone-Einstellungen (Safari → Kamera) oder tipp die Nummer ein.' : 'Die Kamera ließ sich nicht starten. Mach ein Foto vom Barcode oder tipp die Nummer ein.';
    render();
  }
}
function stopLiveScan() {
  const r = scanReader; scanReader = null;
  if (r) { try { r.reset(); } catch (e) { /* already stopped */ } }
  const el = $('#scanner'); if (el) el.hidden = true;
}
function openAmount(food) { const a = S.ui.nutAdd; a.step = 'amount'; a.food = food; a.error = null; a.amount = fmt(food.lastAmount || food.portion || 100); render(); }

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
async function readLabel(file) {
  const a = S.ui.nutAdd; if (!a || !a.draft) return;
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
    const d = a.draft;
    if (!d.name && r.name) d.name = str(r.name);
    if (!d.brand && r.brand) d.brand = str(r.brand);
    if (r.unit === 'ml') d.unit = 'ml';
    if (r.portion != null && num(r.portion)) d.portion = fmt(num(r.portion));
    NUTRIENTS.forEach(([k]) => { const v = num(r.per100[k]); if (v != null) d.per100[k] = fmt(v, 2); });
    delete d.per100.own;
    a.labelRead = true; backFromBusy(a, null);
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
function macroBar(label, val, goal) {
  const pct = goal ? Math.min(100, (val / goal) * 100) : 0, over = goal && val > goal * 1.05;
  return `<div class="macro"><div class="macro-top"><span>${label}</span><span class="num">${fmt(val, 0)} / ${fmt(goal, 0)} g</span></div><div class="bar-track"><span class="${over ? 'over' : ''}" style="width:${pct}%"></span></div></div>`;
}
function foodItem(f, act, attr) {
  return `<button class="swap-item" type="button" data-act="${act}" ${attr}><span>${esc(f.name)}${f.brand ? ` <span class="muted">· ${esc(f.brand)}</span>` : ''}${f.quantity ? ` <span class="muted">· ${esc(f.quantity)}</span>` : ''}</span><small class="num">${fmt(f.per100.kcal, 0)} kcal / 100 ${esc(f.unit || 'g')} · ${macroText(f.per100)}</small></button>`;
}
function foodResults() {
  const q = str(S.ui.foodQuery).toLowerCase(), terms = q.split(/\s+/).filter(Boolean);
  const own = Object.values(S.nut.foods)
    .filter((f) => { const hay = `${f.name || ''} ${f.brand || ''} ${f.ean || ''}`.toLowerCase(); return terms.every((t) => hay.includes(t)); })
    .sort((x, y) => (y.usedAt || 0) - (x.usedAt || 0)).slice(0, q ? 15 : 8);
  const st = S.ui.offRes;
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
    if (!BLS) { blsLoad(); bls = '<p class="small muted">Lade Lebensmittel …</p>'; }
    else {
      const have = new Set(own.map((f) => f.id)), list = blsSearch(q, 12).filter((f) => !have.has('bls-' + f[0]));
      if (list.length) bls = `<p class="week-label">Lebensmittel</p><div class="swap">${list.map((f) => foodItem(blsFood(f), 'bls-pick', `data-id="${esc(f[0])}"`)).join('')}</div><p class="off-note">${BLS_NOTE}</p>`;
    }
  }
  const shown = new Set(own.map((f) => f.id)), shList = st && st.shared ? st.shared.map((f, i) => [f, i]).filter(([f]) => !shown.has(f.id)) : [];
  const sh = shList.length ? `<p class="week-label">Von anderen Nutzern angelegt</p><div class="swap">${shList.map(([f, i]) => foodItem(f, 'shared-pick', `data-i="${i}"`)).join('')}</div>` : '';
  const ownBlock = own.length
    ? `<p class="week-label">${q ? 'Deine Produkte' : 'Zuletzt verwendet'}</p><div class="swap">${own.map((f) => foodItem(f, 'food-pick', `data-id="${esc(f.id)}"`)).join('')}</div>`
    : q ? '' : '<p class="small muted">Tipp einen Begriff ein und tippe auf „In der Datenbank suchen“. Gescannte und gesuchte Produkte merkt sich die App.</p>';
  return ownBlock + bls + sh + off;
}
function refreshFoodResults() { const box = document.getElementById('food-results'); if (box) box.innerHTML = foodResults(); }
function addPanel() {
  const a = S.ui.nutAdd, mealName = (MEALS.find((m) => m.id === a.meal) || {}).label || '';
  let body = '';
  if (a.step === 'menu') {
    body = `<div class="add-grid">
      <button class="add-opt" type="button" data-act="scan">${ICON.barcode}<span>Barcode</span></button>
      <button class="add-opt" type="button" data-act="nut-step" data-step="foods">${ICON.search}<span>Suchen</span></button>
      <button class="add-opt" type="button" data-act="nut-step" data-step="describe">${ICON.text}<span>Beschreiben</span></button>
      <button class="add-opt" type="button" data-act="meal-photo">${ICON.camera}<span>Foto</span></button>
      <button class="add-opt" type="button" data-act="nut-step" data-step="manual">${ICON.pen}<span>Manuell</span></button>
    </div>`;
  } else if (a.step === 'busy') {
    body = `<div class="gen-status"><span class="spinner"></span><span class="small">${esc(a.msg)}</span></div>${a.ctl ? '<button class="btn" type="button" data-act="busy-cancel" style="justify-self:start">Abbrechen</button>' : ''}`;
  } else if (a.step === 'scan-fail') {
    body = `<label class="field">Barcode-Nummer<input id="ean-in" inputmode="numeric" autocomplete="off" placeholder="z. B. 4006040001234" value="${esc(a.eanInput || '')}" data-bind="nutf" data-f="eanInput"></label>
      <div class="btn-row"><button class="btn primary" type="button" data-act="ean-lookup">Weiter</button><button class="btn" type="button" data-act="scan">Neu scannen</button>
      ${a.lastFile ? '<button class="btn" type="button" data-act="barcode-ai">Claude die Nummer lesen lassen</button>' : ''}</div>`;
  } else if (a.step === 'new-product') {
    const d = a.draft;
    body = `<div class="stack">
      <p class="eyebrow">${d.ean ? 'Neues Produkt · EAN ' + esc(d.ean) : 'Produkt bearbeiten'}</p>
      ${d.ean && !S.nut.foods[d.id] ? `<p class="small muted">${esc(a.offNote || 'Dieses Produkt kennt dein Satzbuch noch nicht.')} Trag die Werte von der Packung ein oder lass Claude das Etikett lesen.</p>` : ''}
      <button class="btn ${a.labelRead ? '' : 'primary'}" type="button" data-act="label-photo">${a.labelRead ? 'Etikett noch einmal lesen lassen' : 'Etikett von Claude lesen lassen'}</button>
      ${a.labelRead ? '<p class="small ok-note">Werte übernommen. Bitte kurz mit der Packung vergleichen.</p>' : ''}
      <div class="day-fields"><label class="field">Name<input id="pd-name" value="${esc(d.name)}" placeholder="z. B. Skyr Natur" data-bind="draft" data-f="name"></label>
      <label class="field">Einheit<select id="pd-unit" data-bind="draft" data-f="unit"><option value="g" ${d.unit === 'g' ? 'selected' : ''}>g</option><option value="ml" ${d.unit === 'ml' ? 'selected' : ''}>ml</option></select></label></div>
      <div class="row2"><label class="field">Marke<input id="pd-brand" value="${esc(d.brand)}" placeholder="optional" data-bind="draft" data-f="brand"></label>
      <label class="field">Portion (${esc(d.unit)})<input id="pd-portion" inputmode="decimal" value="${esc(d.portion)}" placeholder="optional" data-bind="draft" data-f="portion"></label></div>
      <p class="small muted">Nährwerte pro 100 ${esc(d.unit)}</p>
      <div class="edit-grid">${[...NUTRIENTS.slice(1), NUTRIENTS[0]].map(([k, l]) => `<label class="field">${l}<input id="pd-${k}" inputmode="decimal" value="${esc(d.per100[k])}" data-bind="draft100" data-f="${k}"></label>`).join('')}</div>
      ${kcalHintP(d.per100, 'pd')}
      ${d.ean && shareOn() ? `<label class="check"><input type="checkbox" id="pd-share" ${a.share !== false ? 'checked' : ''} data-bind="nutf" data-f="share">Für alle Satzbuch-Nutzer teilen, ohne deinen Namen</label>` : ''}
      <button class="btn primary" type="button" data-act="product-save">Speichern und weiter</button>
    </div>`;
  } else if (a.step === 'amount') {
    const f = a.food, unit = f.unit || 'g', v = scaleFood(f, num(a.amount) || 0);
    const quick = [...new Set([f.portion, f.lastAmount, 50, 100, 150, 200, 250].filter((x) => x > 0))].slice(0, 6);
    body = `<div class="stack">
      <div><h3>${esc(f.name)}</h3><p class="small muted num">${f.brand ? esc(f.brand) + ' · ' : ''}100 ${esc(unit)}: ${fmt(f.per100.kcal, 0)} kcal · ${macroText(f.per100)}</p>
        ${f.source === 'off' ? '<p class="off-note">Nährwerte von Open Food Facts (ODbL). Kurz mit der Packung vergleichen.</p>' : ''}
        ${f.source === 'bls' ? `<p class="off-note">${BLS_NOTE} Durchschnittswerte, je 100 g essbarer Anteil.</p>` : ''}
        ${f.source === 'shared' ? `<p class="off-note">Von einem anderen Nutzer angelegt. Kurz mit der Packung vergleichen. ${a.reported === f.ean ? '<strong>Danke, ist gemeldet.</strong>' : '<button class="link" type="button" data-act="food-report">Werte stimmen nicht? Melden</button>'}</p>` : ''}</div>
      <div class="chips">${quick.map((q) => `<button class="chip" type="button" data-act="amount-quick" data-val="${q}" aria-pressed="${num(a.amount) === q}">${fmt(q)} ${esc(unit)}${q === f.portion ? ' (Portion)' : ''}</button>`).join('')}</div>
      <label class="field">Menge (${esc(unit)})<input id="nut-amount" inputmode="decimal" value="${esc(a.amount)}" data-bind="nutAmount"></label>
      <p class="amount-preview num" id="amount-preview">= ${fmt(v.kcal, 0)} kcal · ${macroText(v)}</p>
      <button class="btn primary" type="button" data-act="amount-add">Zu ${esc(mealName)} hinzufügen</button>
      <button class="link" type="button" data-act="food-edit" style="justify-self:start">Werte des Produkts bearbeiten</button>
    </div>`;
  } else if (a.step === 'foods') {
    body = `<label class="field">Lebensmittel suchen<input id="food-q" type="search" enterkeyhint="search" autocomplete="off" value="${esc(S.ui.foodQuery)}" placeholder="z. B. Banane, Skyr, Marke oder Barcode" data-bind="foodq"></label>
      <button class="btn primary" type="button" data-act="off-search" style="justify-self:start">${svgI('search', 16)} In der Datenbank suchen</button>
      <div class="stack" id="food-results" style="gap:10px">${foodResults()}</div>
      <button class="link" type="button" data-act="product-new" style="justify-self:start">+ Produkt ohne Barcode anlegen</button>`;
  } else if (a.step === 'describe') {
    body = `<label class="field">Was hast du gegessen?<textarea id="nut-text" placeholder="z. B. 250 g Magerquark mit einer Banane und 30 g Haferflocken" data-bind="nutf" data-f="text">${esc(a.text || '')}</textarea></label>
      <div class="btn-row"><button class="btn primary" type="button" data-act="estimate-run">Nährwerte schätzen</button><button class="btn" type="button" data-act="meal-photo">Mit Foto</button></div>`;
  } else if (a.step === 'estimate') {
    const t = sumEntries(a.items);
    body = `<p class="small muted">Geschätzt von Claude. Prüf die Mengen, bevor du speicherst.</p>
      <ul class="food-list">${a.items.map((it, i) => `<li><div class="food-main"><span class="food-name">${esc(it.name)}</span><span class="small muted num">${fmt(it.grams, 0)} g · ${macroText(it)}</span></div><span class="food-kcal num">${fmt(it.kcal, 0)}</span><button class="icon-btn sm" type="button" aria-label="${esc(it.name)} entfernen" data-act="est-del" data-i="${i}">${ICON.x}</button></li>`).join('')}</ul>
      <p class="small num"><strong>Gesamt ${fmt(t.kcal, 0)} kcal</strong> · ${macroText(t)}</p>
      <button class="btn primary" type="button" data-act="est-add" ${a.items.length ? '' : 'disabled'}>Zu ${esc(mealName)} hinzufügen</button>`;
  } else if (a.step === 'manual') {
    const m = a.manual;
    body = `<div class="stack">
      <div class="day-fields"><label class="field">Lebensmittel<input id="mn-name" value="${esc(m.name)}" placeholder="z. B. Proteinriegel" data-bind="manual" data-f="name"></label>
      <label class="field">Menge (g)<input id="mn-amount" inputmode="decimal" value="${esc(m.amount)}" data-bind="manual" data-f="amount"></label></div>
      <div class="edit-grid">${[['protein', 'Eiweiß (g)'], ['carbs', 'Kohlenh. (g)'], ['fat', 'Fett (g)'], ['kcal', 'kcal']].map(([k, l]) => `<label class="field">${l}<input id="mn-${k}" inputmode="decimal" value="${esc(m[k])}" data-bind="manual" data-f="${k}"></label>`).join('')}</div>
      ${kcalHintP(m, 'mn')}
      <p class="small muted">Werte für die ganze Menge, nicht pro 100 g.</p>
      <button class="btn primary" type="button" data-act="manual-add">Zu ${esc(mealName)} hinzufügen</button>
    </div>`;
  }
  return `<div class="add-panel">
    ${a.error ? `<p class="err">${esc(a.error)}</p>` : ''}
    ${body}
    <div class="add-foot">${a.step !== 'menu' && a.step !== 'busy' ? '<button class="link" type="button" data-act="nut-step" data-step="menu">← Andere Methode</button>' : '<span></span>'}<button class="link" type="button" data-act="nut-close">Schließen</button></div>
  </div>`;
}
function mealSection(m, day) {
  const items = day.entries.filter((e) => e.meal === m.id), t = sumEntries(items);
  const open = S.ui.nutAdd && S.ui.nutAdd.meal === m.id;
  return `<section class="meal">
    <div class="meal-head"><div><h3>${m.label}</h3><span class="small muted num">${items.length ? `${fmt(t.kcal, 0)} kcal · ${macroText(t)}` : 'Noch nichts eingetragen'}</span></div>
    ${open ? '' : `<button class="icon-btn add" type="button" data-act="nut-add" data-meal="${m.id}" aria-label="Zu ${m.label} hinzufügen">${ICON.plus}</button>`}</div>
    ${items.length ? `<ul class="food-list">${items.map((e) => `<li><button class="food-main food-open" type="button" data-act="entry-open" data-id="${e.id}" aria-label="${esc(e.name)}: Nährwerte ansehen"><span class="food-name">${esc(e.name)}</span><span class="small muted num">${e.amount ? fmt(e.amount, 0) + ' ' + esc(e.unit || 'g') + ' · ' : ''}${macroText(e)}</span></button><span class="food-kcal num">${fmt(e.kcal, 0)}</span><button class="icon-btn sm" type="button" aria-label="${esc(e.name)} entfernen" data-act="entry-del" data-id="${e.id}">${ICON.x}</button></li>`).join('')}</ul>` : ''}
    ${open ? addPanel() : ''}
  </section>`;
}
/* Kalorien und Nährwerte aus den Körperdaten (Mifflin-St. Jeor), genutzt von Zielrechner und Einstieg */
/* Grenzen: nur für Erwachsene, kein Abnehmen bei Untergewicht (BMI unter 18,5), nie unter KCAL_MIN */
const KCAL_MIN = { w: 1200, m: 1500 }, AMOUNT_MAX = 10000, AGE_MIN = 16;
const bmiOf = (w, h) => w / Math.pow(h / 100, 2);
const safeTarget = (w, h, target) => (target === 'abnehmen' && bmiOf(w, h) < 18.5 ? 'halten' : target);
function rawKcal(w, h, age, sex, activity, target) {
  const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'w' ? -161 : 5);
  return Math.round((bmr * Number(activity) + (target === 'abnehmen' ? -450 : target === 'aufbauen' ? 250 : 0)) / 10) * 10;
}
function calcGoals(w, h, age, sex, activity, target) {
  if (age < 18) return null;
  target = safeTarget(w, h, target);
  const kcal = Math.max(KCAL_MIN[sex] || KCAL_MIN.m, rawKcal(w, h, age, sex, activity, target));
  // Bei starkem Übergewicht (BMI über 30) zählt das Gewicht darüber nur zu einem Viertel, sonst werden Eiweiß, Fett und Wasser viel zu hoch
  const top = 30 * Math.pow(h / 100, 2), ref = w > top ? top + (w - top) / 4 : w;
  const protein = Math.round(ref * (target === 'abnehmen' ? 2.2 : target === 'aufbauen' ? 2.0 : 1.8)), fat = Math.round(ref * 0.9);
  return { kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), water: Math.max(2000, Math.round((ref * 35) / 250) * 250) };
}
/* Warum das Ziel anders ausfällt als gewünscht, sonst leer */
function goalNote(w, h, age, sex, activity, target) {
  if (age < 18) return 'Unter 18 rechnet die App kein Kalorienziel aus, denn die Formel gilt nur für Erwachsene.';
  if (target !== safeTarget(w, h, target)) return 'Für deine Größe ist dein Gewicht schon niedrig. Die App rechnet deshalb mit „Gewicht halten“. Wenn du trotzdem abnehmen willst, sprich vorher mit deiner Ärztin oder deinem Arzt.';
  const min = KCAL_MIN[sex] || KCAL_MIN.m;
  return rawKcal(w, h, age, sex, activity, target) < min ? `Weniger als ${fmt(min, 0)} kcal am Tag schlägt die App nicht vor. Das geht nur mit ärztlicher Begleitung.` : '';
}
/* Körperdaten prüfen, gilt für Einstieg, Profil und Zielrechner. Leere Werte sind erlaubt. */
function bodyProblem(w, h, age) {
  if (w != null && (w < 25 || w > 400)) return 'Prüf bitte dein Gewicht in Kilogramm.';
  if (h != null && (h < 100 || h > 250)) return 'Trag deine Größe in Zentimetern ein, zum Beispiel 180.';
  if (age != null && age >= 0 && age < AGE_MIN) return `Satzbuch ist für Menschen ab ${AGE_MIN} Jahren.`;
  if (age != null && (age < 0 || age > 110)) return 'Prüf bitte dein Alter.';
  return '';
}
/* Tippfehler bei Nährwerten. amount = Gramm, auf die sich die Werte beziehen, leer = unbekannt */
function nutProblem(o, amount, kcal) {
  const keys = NUTRIENTS.map(([k]) => k);
  if (keys.some((k) => str(o[k]) !== '' && (num(o[k]) == null || num(o[k]) < 0))) return 'Prüf bitte die Nährwerte. Erlaubt sind nur Zahlen ab 0.';
  if (amount != null && (amount <= 0 || amount > AMOUNT_MAX)) return 'Prüf bitte die Menge.';
  const sum = ['protein', 'carbs', 'fat'].reduce((a, k) => a + (num(o[k]) || 0), 0);
  if (amount && sum > amount * 1.05 + 1) return `Eiweiß, Kohlenhydrate und Fett sind zusammen mehr als ${fmt(amount, 0)} g. Prüf bitte die Werte und die Menge.`;
  if (kcal > (amount ? amount * 9.3 + 5 : 10000)) return 'So viele Kalorien passen nicht zur Menge. Prüf bitte die Werte.';
  return '';
}
function initGoalDraft() {
  const g = goals(), b = (S.nut.goals && S.nut.goals.body) || {}, me = about(); // Grunddaten aus dem Profil, Gewicht aus der letzten Messung
  return {
    own: false, kcal: String(g.kcal), protein: String(g.protein), carbs: String(g.carbs), fat: String(g.fat), water: String(g.water),
    weight: me.weight ? fmt(me.weight) : '', height: me.height ? fmt(me.height) : '', age: me.age ? String(me.age) : '',
    sex: me.sex || '', activity: b.activity || '1.55', target: b.target || 'halten', open: !S.nut.goals, error: null
  };
}
function viewGoals() {
  const d = S.ui.goalDraft;
  const sel = (f, opts) => `<select id="gd-${f}" data-bind="goal" data-f="${f}">${opts.map(([v, l]) => `<option value="${v}" ${d[f] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<section class="panel">
    <h3>Deine Tagesziele</h3>
    ${d.error ? `<p class="err">${esc(d.error)}</p>` : ''}
    <div class="edit-grid">${[['protein', 'Eiweiß (g)'], ['carbs', 'Kohlenh. (g)'], ['fat', 'Fett (g)'], ['kcal', 'kcal']].map(([k, l]) => `<label class="field">${l}<input id="gd-${k}" inputmode="numeric" value="${esc(d[k])}" data-bind="goal" data-f="${k}"></label>`).join('')}</div>
    ${kcalHintP(d, 'gd')}
    ${d.note ? `<p class="w-ask" role="status">${esc(d.note)}</p>` : ''}
    <label class="field" style="max-width:12rem">Wasser (ml)<input id="gd-water" inputmode="numeric" value="${esc(d.water)}" data-bind="goal" data-f="water"></label>
    <details class="calc" ${d.open ? 'open' : ''}><summary>Aus Körperdaten berechnen</summary>
      <div class="stack" style="padding-top:10px">
        <div class="edit-grid">
          <label class="field">Gewicht (kg)<input id="gd-weight" inputmode="decimal" value="${esc(d.weight)}" data-bind="goal" data-f="weight"></label>
          <label class="field">Größe (cm)<input id="gd-height" inputmode="numeric" value="${esc(d.height)}" data-bind="goal" data-f="height"></label>
          <label class="field">Alter<input id="gd-age" inputmode="numeric" value="${esc(d.age)}" data-bind="goal" data-f="age"></label>
          <label class="field">Geschlecht${sel('sex', [['', 'Auswählen'], ['m', 'männlich'], ['w', 'weiblich']])}</label>
        </div>
        <div class="row2">
          <label class="field">Alltag & Training${sel('activity', [['1.375', 'wenig aktiv, 2–3× Training'], ['1.55', 'aktiv, 4–5× Training'], ['1.725', 'sehr aktiv, 6× Training'], ['1.9', 'körperlicher Job + Training']])}</label>
          <label class="field">Ziel${sel('target', [['abnehmen', 'Fett verlieren'], ['halten', 'Gewicht halten'], ['aufbauen', 'Muskeln aufbauen']])}</label>
        </div>
        <button class="btn" type="button" data-act="goal-calc" style="justify-self:start">Ziele berechnen</button>
        <p class="small muted">Richtwerte nach der Mifflin-St-Jeor-Formel. Bei Erkrankungen lieber ärztlich oder ernährungsfachlich abklären.</p>
      </div>
    </details>
    <div class="btn-row"><button class="btn primary" type="button" data-act="goal-save">Ziele speichern</button><button class="btn" type="button" data-act="goal-cancel">Abbrechen</button></div>
  </section>`;
}
function viewNutDay() {
  const k = S.ui.nutDate, day = dayData(k), g = goals(), tot = sumEntries(day.entries), today = dayKey(Date.now());
  const left = g.kcal - tot.kcal;
  const cups = Math.max(1, Math.ceil(g.water / 250)), full = Math.floor(day.water / 250);
  const quick = mealNow();
  return `
  ${nutStrip(k, g, today)}
  ${k !== today ? '<button class="link center" type="button" data-act="nut-today">Zu heute springen</button>' : ''}
  <section class="panel nut-sum">
    <div class="nut-ring"><span><b class="num">${fmt(tot.kcal, 0)}</b><small>gegessen</small></span>
      ${ring(132, tot.kcal / g.kcal, 11, kcalState(Object.assign({ n: day.entries.length }, tot), g) === 'high' ? 'warn' : 'good', `<b class="num">${fmt(Math.abs(left), 0)}</b><small>kcal ${left >= 0 ? 'übrig' : 'drüber'}</small>`)}
      <span><b class="num">${fmt(g.kcal, 0)}</b><small>Ziel</small></span></div>
    <div class="macros">${macroBar('Eiweiß', tot.protein, g.protein)}${macroBar('Kohlenhydrate', tot.carbs, g.carbs)}${macroBar('Fett', tot.fat, g.fat)}</div>
    ${S.ui.goalEdit ? '' : `<button class="link" type="button" data-act="goal-edit" style="justify-self:start">${g.isDefault ? 'Standardziele · eigene Ziele berechnen' : 'Ziele anpassen'}</button>`}
  </section>
  ${S.ui.goalEdit ? viewGoals() : ''}
  <section class="panel meals">${MEALS.map((m) => mealSection(m, day)).join('')}</section>
  <div class="duo one">${tileBtn('barcode', 'Barcode scannen', 'für ' + quick.label, `data-act="quick-scan" data-meal="${quick.id}"`)}</div>
  <section class="panel">
    <div class="section-head"><h3>Wasser</h3><span class="small muted num">${fmt(day.water / 1000, 2)} / ${fmt(g.water / 1000, 1)} l</span></div>
    <div class="cups" aria-hidden="true">${Array.from({ length: Math.max(cups, full) }, (_, i) => `<span class="${i < full ? 'on' : ''}"></span>`).join('')}</div>
    <div class="btn-row"><button class="btn sm" type="button" data-act="water" data-ml="250">+ 250 ml</button><button class="btn sm" type="button" data-act="water" data-ml="500">+ 500 ml</button>${day.water > 0 ? '<button class="btn sm ghost" type="button" data-act="water" data-ml="-250">− 250</button>' : ''}</div>
  </section>`;
}
/* Mahlzeit passend zur Uhrzeit, für den schnellen Scan */
function mealNow() { const h = new Date().getHours(), id = h < 11 ? 'fruehstueck' : h < 15 ? 'mittag' : h < 17 ? 'snack' : h < 22 ? 'abend' : 'snack'; return MEALS.find((m) => m.id === id); }
/* Woche des gewählten Tages: Ring = Anteil am Kalorienziel */
function nutStrip(k, g, today) {
  const first = dayKey(weekStart(keyToDate(k).getTime()));
  const cells = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((label, i) => {
    const key = shiftKey(first, i), v = daySum(key), long = keyToDate(key).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<li><button class="ws-cell${key === k ? ' today' : ''}" type="button" data-act="nut-goto" data-k="${key}" ${key > today ? 'disabled' : ''} ${key === k ? 'aria-current="date"' : ''} aria-label="${esc(long)}: ${v.n ? fmt(v.kcal, 0) + ' kcal' : 'nichts erfasst'}">${ring(34, v.kcal / g.kcal, 4, kcalState(v, g) === 'high' ? 'warn' : 'good')}<span class="ws-day" aria-hidden="true">${label}</span></button></li>`;
  }).join('');
  return `<section class="week-strip nut" aria-label="Tag auswählen">
    <div class="date-nav"><button class="icon-btn" type="button" data-act="nut-day" data-dir="-1" aria-label="Vorheriger Tag">${ICON.back}</button><h2>${esc(dateLabel(k))}</h2><button class="icon-btn" type="button" data-act="nut-day" data-dir="1" aria-label="Nächster Tag" ${k >= today ? 'disabled' : ''}>${ICON.chev}</button></div>
    <ol class="ws-days">${cells}</ol>
  </section>`;
}

/* ---------- week & month overview ---------- */
function daySum(k) { const d = dayData(k), t = sumEntries(d.entries); return Object.assign(t, { k, water: d.water || 0, n: d.entries.length }); }
function kcalState(v, g) { if (!v.n) return 'none'; const r = v.kcal / g.kcal; return r < 0.9 ? 'low' : r > 1.1 ? 'high' : 'ok'; }
function avgOf(list, f) { return list.length ? list.reduce((a, x) => a + x[f], 0) / list.length : 0; }
function statTiles(vals, g, total) {
  const logged = vals.filter((v) => v.n), ok = logged.filter((v) => kcalState(v, g) === 'ok').length;
  const water = vals.filter((v) => v.water > 0);
  return `<div class="tiles">
    <div class="tile"><b>${logged.length ? fmt(avgOf(logged, 'kcal'), 0) : '–'}</b><span>Ø kcal am Tag · Ziel ${fmt(g.kcal, 0)}</span></div>
    <div class="tile"><b>${logged.length}<small>/${total}</small></b><span>Tage erfasst</span></div>
    <div class="tile"><b>${ok}</b><span>Tage im Ziel (±10 %)</span></div>
  </div>
  ${logged.length ? `<section class="panel"><div class="section-head"><h3>Durchschnitt pro Tag</h3><span class="small muted">an ${logged.length} erfassten Tagen</span></div>
    <div class="macros">${macroBar('Eiweiß', avgOf(logged, 'protein'), g.protein)}${macroBar('Kohlenhydrate', avgOf(logged, 'carbs'), g.carbs)}${macroBar('Fett', avgOf(logged, 'fat'), g.fat)}</div>
    ${water.length ? `<p class="small muted num">Wasser Ø ${fmt(avgOf(water, 'water') / 1000, 1)} l an ${water.length} Tagen</p>` : ''}</section>` : ''}`;
}
function topFoods(keys) {
  const m = new Map();
  keys.forEach((k) => dayData(k).entries.forEach((e) => { const key = e.name.trim(); const x = m.get(key) || { name: key, n: 0, kcal: 0 }; x.n++; x.kcal += e.kcal || 0; m.set(key, x); }));
  return [...m.values()].sort((a, b) => b.n - a.n || b.kcal - a.kcal).slice(0, 5);
}
function viewNutWeek() {
  const ws = S.ui.nutWeek, g = goals(), today = dayKey(Date.now()), cur = weekStart(Date.now());
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(ws + i * DAY + 3600e3));
  const vals = keys.map(daySum);
  const tf = topFoods(keys);
  return `<section class="date-nav">
    <button class="icon-btn" type="button" data-act="nut-week" data-dir="-1" aria-label="Vorherige Woche">${ICON.back}</button>
    <h2>KW ${isoWeek(ws)}<small class="muted num">${dateShort(ws)} – ${dateShort(ws + 6 * DAY)}</small></h2>
    <button class="icon-btn" type="button" data-act="nut-week" data-dir="1" aria-label="Nächste Woche" ${ws >= cur ? 'disabled' : ''}>${ICON.chev}</button>
  </section>
  ${statTiles(vals, g, 7)}
  <section class="panel"><div class="section-head"><h3>Kalorien pro Tag</h3><span class="small muted">gestrichelt = Ziel</span></div>
    ${barChart(vals.map((v) => ({ v: v.kcal, label: weekday(keyToDate(v.k).getTime()), cls: kcalState(v, g) === 'high' ? 'warn' : kcalState(v, g) === 'ok' ? 'good' : '' })), null, 'Kalorien pro Tag', g.kcal)}
    <div class="row-list">${vals.map((v) => `<button class="row-btn day-row" type="button" data-act="nut-goto" data-k="${v.k}" ${v.k > today ? 'disabled' : ''}>
      <span><strong>${esc(weekday(keyToDate(v.k).getTime()))}, ${dateShort(keyToDate(v.k).getTime())}</strong><small class="muted num">${v.n ? macroText(v) : v.k > today ? '' : 'nichts erfasst'}</small></span>
      <span class="num kc ${kcalState(v, g)}">${v.n ? fmt(v.kcal, 0) + ' kcal' : '–'}</span>${svgI('chev', 14)}</button>`).join('')}</div>
  </section>
  ${tf.length ? `<section class="panel"><h3>Am häufigsten gegessen</h3><ul class="pr-list">${tf.map((x) => `<li><span>${esc(x.name)}</span><span class="muted num">${x.n}× · ${fmt(x.kcal, 0)} kcal</span></li>`).join('')}</ul></section>` : ''}`;
}
function viewNutMonth() {
  const now = new Date(), mk = S.ui.nutMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), offset = (first.getDay() + 6) % 7;
  const g = goals(), today = dayKey(Date.now());
  const keys = Array.from({ length: n }, (_, i) => dayKey(new Date(y, m - 1, i + 1).getTime()));
  const vals = keys.map(daySum);
  const isCur = y === now.getFullYear() && m === now.getMonth() + 1;
  const past = vals.filter((v) => v.k <= today).length;
  const weeks = [];
  vals.forEach((v) => { const ws = weekStart(keyToDate(v.k).getTime()); let w = weeks.find((x) => x.k === ws); if (!w) { w = { k: ws, days: [] }; weeks.push(w); } if (v.n) w.days.push(v); });
  const tf = topFoods(keys);
  const short = (k) => (k >= 1000 ? fmt(k / 1000, 1) + 'k' : fmt(k, 0));
  return `<section class="date-nav">
    <button class="icon-btn" type="button" data-act="nut-month" data-dir="-1" aria-label="Vorheriger Monat">${ICON.back}</button>
    <h2>${esc(first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }))}</h2>
    <button class="icon-btn" type="button" data-act="nut-month" data-dir="1" aria-label="Nächster Monat" ${isCur ? 'disabled' : ''}>${ICON.chev}</button>
  </section>
  ${statTiles(vals, g, past || n)}
  <section class="panel">
    <div class="cal" role="grid" aria-label="Kalorien pro Tag im Monat">
      ${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => `<span class="cal-h">${d}</span>`).join('')}
      ${Array.from({ length: offset }, () => '<span></span>').join('')}
      ${vals.map((v, i) => `<button class="cal-d ${kcalState(v, g)} ${v.k === today ? 'today' : ''}" type="button" data-act="nut-goto" data-k="${v.k}" ${v.k > today ? 'disabled' : ''} aria-label="${i + 1}. ${v.n ? fmt(v.kcal, 0) + ' kcal' : 'nichts erfasst'}"><b>${i + 1}</b><small class="num">${v.n ? short(v.kcal) : ''}</small></button>`).join('')}
    </div>
    <div class="cal-legend small muted"><span><i class="cal-dot ok"></i>im Ziel</span><span><i class="cal-dot low"></i>darunter</span><span><i class="cal-dot high"></i>darüber</span></div>
  </section>
  ${weeks.some((w) => w.days.length) ? `<section class="panel"><div class="section-head"><h3>Ø kcal pro Woche</h3></div>${barChart(weeks.map((w) => ({ v: avgOf(w.days, 'kcal'), label: 'KW ' + isoWeek(w.k) })), (v) => fmt(v, 0), 'Durchschnittliche Kalorien pro Woche', g.kcal)}</section>` : ''}
  ${tf.length ? `<section class="panel"><h3>Am häufigsten gegessen</h3><ul class="pr-list">${tf.map((x) => `<li><span>${esc(x.name)}</span><span class="muted num">${x.n}× · ${fmt(x.kcal, 0)} kcal</span></li>`).join('')}</ul></section>` : ''}`;
}
function viewNutrition() {
  const v = S.ui.nutView;
  return `<div class="seg three" role="group" aria-label="Ansicht">${[['tag', 'Tag'], ['woche', 'Woche'], ['monat', 'Monat']].map(([k, l]) => `<button type="button" aria-pressed="${v === k}" data-act="nut-view" data-v="${k}">${l}</button>`).join('')}</div>
  ${v === 'woche' ? viewNutWeek() : v === 'monat' ? viewNutMonth() : viewNutDay()}`;
}
