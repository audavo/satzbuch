/* Satzbuch Tagesziele: Kalorien, Nährwerte und Trinkmenge aus den Körperdaten, Bewertung der Tage und Hinweise, wenn ein Ziel nicht mehr passt.
   S.nut.goals = { kcal, protein, carbs, fat, water, at, body: { weight, height, age, sex, activity, target, own }, was: [frühere Ziele, je mit until] }
   none = kein Kalorienziel (unter 18, schwanger oder stillend), body.own = dann selbst eingetragen */
'use strict';

const DEFAULT_GOALS = { kcal: 2500, protein: 150, carbs: 290, fat: 80, water: 2250, isDefault: true };
const NO_GOALS = { kcal: 0, protein: 0, carbs: 0, fat: 0, water: 2000, isDefault: true, none: true }; // unter 18, schwanger oder stillend: nur zeigen, was gegessen wurde
const isTeen = () => { const a = about().age; return a != null && a < 18; };
const isPreg = (care) => (care || careNow()).includes('schwanger'), noCalc = () => isTeen() || isPreg();
/* Schwanger oder stillend gilt ein vorher ausgerechnetes Ziel nicht mehr, nur ein danach selbst eingetragenes */
function goals() { const g = S.nut.goals, no = noCalc(); return g && (g.none ? no : !isPreg() || (g.body || {}).own) ? g : no ? NO_GOALS : DEFAULT_GOALS; }
/* Das Ziel, das an diesem Tag galt. Alte Tage behalten so ihre Bewertung, auch wenn sich das Ziel ändert */
function goalsAt(k) { const g = goals(), old = ((S.nut.goals || {}).was || []).filter((x) => k < x.until).sort((a, b) => (a.until < b.until ? -1 : 1))[0]; return old || g; }
const goalAim = (g) => g.target || (g.body && g.body.target) || 'halten';
/* Neues Ziel speichern, das alte bleibt für die Tage davor gemerkt. Der Essensplan zieht gleich mit (epFollow) */
function setGoals(vals) {
  const old = S.nut.goals, today = dayKey(Date.now()), was = old ? (old.was || []).slice() : [];
  if (old && (!old.at || dayKey(old.at) !== today) && !was.some((x) => x.until === today)) was.push({ until: today, kcal: old.kcal, protein: old.protein, carbs: old.carbs, fat: old.fat, water: old.water, target: goalAim(old), none: old.none });
  S.nut.goals = Object.assign({}, vals, { at: Date.now(), was: was.slice(-24) }); epFollow();
}

/* ---------- Rechnen: Grundumsatz nach Mifflin-St Jeor mal Alltag, 7.700 kcal je kg Körpergewicht ---------- */
const KCAL_MIN = { w: 1200, m: 1500, d: 1350 }, AMOUNT_MAX = 10000, AGE_MIN = 16;
const SEX_KCAL = { m: 5, w: -161, d: -78 }; // „divers“ rechnet mit der Mitte
const ACT_LONG = [['1.2', 'Sitze fast nur, 0–1× Training'], ['1.375', 'Wenig aktiv, 2–3× Training'], ['1.55', 'Aktiv, 4–5× Training'], ['1.725', 'Sehr aktiv, 6× Training und mehr'], ['1.9', 'Körperlicher Job und Training']];
const activityFor = (n) => (n >= 6 ? '1.725' : n >= 4 ? '1.55' : n >= 2 ? '1.375' : '1.2');
/* preg = im Zielrechner angegeben, solange es kein Trainingsprofil gibt */
const careNow = () => { const c = (S.profile || {}).care || []; return S.me.preg && !c.includes('schwanger') ? c.concat('schwanger') : c; };
/* Menge lesen: „50“, „50 g“, „1,5 kg“. „1/2“ oder Text gilt nicht, sonst würde daraus still 1 g */
const amountOf = (v) => { const m = str(v).toLowerCase().match(/^([\d.,]+)\s*(g|gramm|ml|kg|l|liter)?$/), n = m ? num(m[1]) : null; return n == null ? null : /^(kg|l|liter)$/.test(m[2] || '') ? n * 1000 : n; };
const amountProblem = (amt) => (amt == null ? 'Gib die Menge als Zahl ein, zum Beispiel 50.' : amt <= 0 ? 'Gib eine Menge größer als 0 ein.' : amt > AMOUNT_MAX ? 'So viel auf einmal? Prüf bitte die Menge.' : '');
/* So viel in einem Eintrag ist fast immer ein Tippfehler: einmal nachfragen */
const amountAsk = (name, amt, unit, kcal) => (amt > ({ ml: 3000, Portion: 8 }[unit] || 1500) || kcal > 2500 ? `${amt ? `${amtText({ unit }, amt)} ` : ''}${name}: ${fmt(kcal, 0)} kcal. Stimmt das?` : null);
const bmiOf = (w, h) => w / Math.pow(h / 100, 2);
/* Kein Abnehmen bei Untergewicht, in der Schwangerschaft und beim Stillen */
const safeTarget = (w, h, target, care) => (target === 'abnehmen' && (bmiOf(w, h) < 18.5 || (care || careNow()).includes('schwanger')) ? 'halten' : target);
const useKcal = (w, h, age, sex, activity) => (10 * w + 6.25 * h - 5 * age + (SEX_KCAL[sex] == null ? SEX_KCAL.d : SEX_KCAL[sex])) * Number(activity);
/* Abzug beim Abnehmen: normal 450 kcal am Tag. Wer schon schlank ist (BMI unter 21,5), verliert dabei leicht Muskeln, deshalb dort weniger */
const cutOf = (w, h) => Math.round(Math.min(450, Math.max(200, 200 + ((bmiOf(w, h) - 18.5) / 3) * 250)) / 10) * 10;
const rawKcal = (w, h, age, sex, activity, target) => Math.round((useKcal(w, h, age, sex, activity) + (target === 'abnehmen' ? -cutOf(w, h) : target === 'aufbauen' ? 250 : 0)) / 10) * 10;
function calcGoals(w, h, age, sex, activity, target, care) {
  if (age < 18 || isPreg(care)) return null;
  target = safeTarget(w, h, target, care);
  const kcal = Math.max(KCAL_MIN[sex] || KCAL_MIN.d, rawKcal(w, h, age, sex, activity, target));
  // Bei starkem Übergewicht (BMI über 30) zählt das Gewicht darüber nur zu einem Viertel, sonst werden Eiweiß, Fett und Wasser viel zu hoch
  const top = 30 * Math.pow(h / 100, 2), heavy = w > top, ref = heavy ? top + (w - top) / 4 : w;
  // Wer (fast) nicht trainiert, braucht weniger Eiweiß als beim Krafttraining
  let per = String(activity) === '1.2' ? ({ abnehmen: 1.6, aufbauen: 1.6 }[target] || 1.2) : { abnehmen: 2, aufbauen: 1.8 }[target] || 1.6; if (age >= 60) per = Math.min(per, 1.6);
  let protein = Math.min(Math.round(ref * per), heavy ? 180 : 230), fat = Math.round(Math.max(ref * 0.9, target === 'abnehmen' ? 0 : (kcal * 0.25) / 9));
  const rest = () => Math.round((kcal - protein * 4 - fat * 9) / 4);
  // Unter etwa 100 g Kohlenhydraten fehlt die Energie fürs Training: erst beim Fett sparen, dann beim Eiweiß
  if (rest() < 100) fat = Math.max(Math.round(Math.max(ref * 0.6, (kcal * 0.25) / 9)), fat - Math.ceil(((100 - rest()) * 4) / 9));
  if (rest() < 100) protein = Math.max(Math.round(ref * (age >= 60 ? 1.2 : 1.4)), protein - (100 - rest()));
  // Trinkmenge: 35 ml je kg enthalten auch das Wasser im Essen, zum Trinken bleiben gut 20 ml. Dazu ein halber Liter fürs Training
  return { kcal, protein, fat, carbs: Math.max(0, rest()), water: Math.max(1500, Math.round((ref * (age > 50 ? 20 : 22) + (Number(activity) >= 1.375 ? 500 : 0)) / 250) * 250) };
}
const TEEN_NOTE = 'Unter 18 rechnet die App kein Kalorienziel aus, denn die Formel gilt nur für Erwachsene. Iss regelmäßig und zu jeder Mahlzeit etwas mit Eiweiß. Für genaue Zahlen frag deine Eltern oder in der Arztpraxis.';
const PREG_NOTE = 'In der Schwangerschaft und beim Stillen rechnet die App kein Kalorienziel aus. Du brauchst jetzt mehr Energie, nicht weniger. Wie viel, besprichst du am besten mit deiner Ärztin, deinem Arzt oder deiner Hebamme.';
const noGoalNote = () => (isTeen() ? TEEN_NOTE : PREG_NOTE);
/* Was man zum Ergebnis wissen sollte, sonst leer */
function goalNote(w, h, age, sex, activity, target, care) {
  if (age < 18) return TEEN_NOTE; if (isPreg(care)) return PREG_NOTE;
  const c = care || careNow(), t = safeTarget(w, h, target, c), min = KCAL_MIN[sex] || KCAL_MIN.d, use = useKcal(w, h, age, sex, activity), raw = rawKcal(w, h, age, sex, activity, t), out = [];
  if (t !== target) out.push('Für deine Größe ist dein Gewicht schon niedrig. Die App rechnet deshalb mit „Gewicht halten“. Wenn du trotzdem abnehmen willst, sprich vorher mit deiner Ärztin oder deinem Arzt.');
  if (raw < min) out.push(`Weniger als ${fmt(min, 0)} kcal am Tag schlägt die App nicht vor. Das geht nur mit ärztlicher Begleitung.`);
  if (t === 'abnehmen') { const kg = ((use - Math.max(min, raw)) * 7) / 7700; if (cutOf(w, h) < 450 && raw >= min) out.push(`Du bist schon schlank. Die App zieht deshalb nur ${cutOf(w, h)} kcal ab, das sind etwa ${fmt(kg, 1)} kg pro Woche. Bei mehr gehen leicht Muskeln verloren.`); else if (kg < 0.3) out.push(kg < 0.08 ? 'Damit nimmst du kaum ab. Mehr Bewegung im Alltag hilft hier mehr als weniger Essen.' : `So geht es langsamer, etwa ${fmt(kg, 1)} kg pro Woche. Mehr Bewegung hilft hier mehr als weniger Essen.`); }
  if (t === 'aufbauen') out.push(`Gut ist ein langsames Plus von etwa ${fmt(w * 0.0025, 1)} bis ${fmt(w * 0.005, 1)} kg pro Woche.`);
  if (c.includes('beine')) out.push('Die Formel geht von Menschen aus, die gehen. Im Rollstuhl ist der Verbrauch oft niedriger. Nimm die Zahl als Anhaltspunkt und pass sie nach zwei, drei Wochen an.');
  return out.join(' ');
}
/* Körperdaten prüfen, gilt für Einstieg, Profil und Zielrechner. Leere Werte sind erlaubt. */
function bodyProblem(w, h, age) {
  if (w != null && (w < 25 || w > 400)) return 'Prüf bitte dein Gewicht in Kilogramm.';
  if (h != null && (h < 100 || h > 250)) return 'Trag deine Größe in Zentimetern ein, zum Beispiel 180.';
  if (age != null && age >= 0 && age < AGE_MIN) return `Satzbuch ist für Menschen ab ${AGE_MIN} Jahren.`;
  if (age != null && (age < 0 || age > 110)) return 'Prüf bitte dein Alter.';
  return '';
}
/* Dasselbe direkt für die Textfelder: Steht etwas drin, muss es eine Zahl sein, sonst ginge der alte Wert verloren */
function bodyCheck(b) {
  const t = [['weight', 'dein Gewicht'], ['height', 'deine Größe'], ['age', 'dein Alter']].find(([k]) => str(b[k]) !== '' && num(b[k]) == null);
  return t ? `Prüf bitte ${t[1]}.` : bodyProblem(num(b.weight), heightCm(b.height), num(b.age));
}

/* ---------- Tage bewerten ---------- */
/* Beim Abnehmen darf es weniger sein, beim Aufbauen mehr */
const AIM_BAND = { abnehmen: [0.8, 1.1], halten: [0.9, 1.1], aufbauen: [0.93, 1.2] };
function kcalState(v, g) { if (!v.n) return 'none'; if (!g.kcal) return 'free'; const r = v.kcal / g.kcal, [lo, hi] = AIM_BAND[goalAim(g)] || AIM_BAND.halten; return r < lo ? 'low' : r > hi ? 'high' : 'ok'; }
/* Farbe und Zeichen dazu. Zu wenig ist nur beim Aufbauen ein Problem, und erst wenn der Tag vorbei ist */
function kcalMark(v, g) {
  const s = kcalState(v, g), bad = s === 'high' || (s === 'low' && goalAim(g) === 'aufbauen' && v.k < dayKey(Date.now()));
  return { s, cls: bad ? 'warn' : s === 'ok' ? 'good' : '', sign: s === 'ok' ? '✓' : s === 'high' ? '+' : bad ? '−' : '', word: { ok: 'im Ziel', high: 'über dem Ziel', low: 'unter dem Ziel' }[s] || '' };
}
/* Weniger als die Hälfte des Ziels: vermutlich nicht alles eingetragen. Solche Tage zählen nicht in den Durchschnitt */
const halfDay = (v, g) => v.n > 0 && g.kcal > 0 && v.k < dayKey(Date.now()) && v.kcal < g.kcal * 0.5;

/* ---------- Passt das Ziel noch? ---------- */
/* Gewicht der letzten fünf Wochen als gerade Linie: kg pro Woche. null = zu wenig Messungen */
function weightTrend(since) {
  const l = S.body.filter((e) => e.weight > 0 && Date.now() - e.at < 35 * DAY && e.at >= (since || 0)); if (l.length < 3) return null;
  const days = (l[0].at - l[l.length - 1].at) / DAY; if (days < 14) return null;
  const mx = avgOf(l, 'at'), my = avgOf(l, 'weight'), up = l.reduce((a, e) => a + (e.at - mx) * (e.weight - my), 0), dn = l.reduce((a, e) => a + (e.at - mx) ** 2, 0);
  return { week: (up / dn) * 7 * DAY, days };
}
const freshGoals = () => { const b = (S.nut.goals || {}).body, a = about(); return b && b.weight && a.weight && a.height && a.age && b.sex ? calcGoals(a.weight, a.height, a.age, b.sex, b.activity, b.target) : null; };
const hintBox = (title, text, btns) => `<section class="panel recov goal-hint"><strong>${title}</strong><p class="small">${text}</p><div class="btn-row">${btns}</div></section>`;
const hintBtn = (act, label, main, extra) => `<button class="btn${main ? ' primary' : ''}" type="button" data-act="${act}" ${extra || ''}>${label}</button>`;
/* Läuft nach jeder neuen Messung und nach dem Trainingsprofil. Schwanger oder stillend endet das ausgerechnete Ziel, danach rechnet die App es neu aus.
   Ist das Gewicht zum Abnehmen zu niedrig, steht das Ziel sofort auf „halten“ (endAt = darüber informieren) */
function guardGoal() {
  const g = S.nut.goals, b = g && g.body, a = about(); if (!g) return;
  if (isPreg()) { if (!g.none && !(b || {}).own) setGoals(Object.assign({}, NO_GOALS, { water: g.water, isDefault: undefined, body: b })); return; }
  if (g.none) { const n = isTeen() ? null : freshGoals(); if (n) setGoals(Object.assign(n, { body: Object.assign({}, b, { weight: a.weight, height: a.height, age: a.age, target: safeTarget(a.weight, a.height, b.target) }) })); return; }
  if (!b || goalAim(g) !== 'abnehmen') return;
  const w = a.weight || b.weight, h = a.height || b.height, age = a.age || b.age; if (!w || !h || safeTarget(w, h, 'abnehmen') === 'abnehmen') return;
  const n = age && b.sex ? calcGoals(w, h, age, b.sex, b.activity, 'halten') : null;
  setGoals(Object.assign({}, g, n && n.kcal > g.kcal ? n : {}, { body: Object.assign({}, b, { weight: w, height: h, target: 'halten', endAt: Date.now(), okWeight: undefined, tipAt: undefined }) }));
}
/* Sehr niedrige Tage in den letzten zwei Wochen: weniger als etwa die Hälfte vom Bedarf. Ein einzelner Eintrag am Tag zählt nicht, da fehlt sicher etwas. null = kein Hinweis */
function lowFood() {
  if (Date.now() - (S.me.lowAt || 0) < 21 * DAY) return null;
  const a = about(), b = goals().body || {}, use = a.weight && a.height && a.age ? useKcal(a.weight, a.height, a.age, a.sex, b.activity || '1.375') : 2000;
  const min = Math.round(Math.min(1200, Math.max(900, use / 2)) / 100) * 100, days = Array.from({ length: 14 }, (_, i) => daySum(shiftKey(dayKey(Date.now()), -1 - i))).filter((v) => v.n > 1), low = days.filter((v) => v.kcal < min).length;
  return low >= 5 && low >= days.length * 0.6 ? { low, min } : null;
}
/* Sehr niedriges eigenes Ziel: einmal nachfragen. use = Verbrauch, 0 = unbekannt */
const lowGoalAsk = (kcal, use, sex, age) => (age != null && age < 18 ? (kcal < 1800 ? `${fmt(kcal, 0)} kcal sind in deinem Alter sehr wenig, denn du wächst noch. Kommt die Zahl aus der Arztpraxis?` : '')
  : kcal < (KCAL_MIN[sex] || KCAL_MIN.w) || (use && kcal < use * 0.7) ? `${fmt(kcal, 0)} kcal sind sehr wenig${use ? `, du verbrauchst etwa ${fmt(Math.round(use / 10) * 10, 0)}` : ''}. Dabei gehen leicht Muskeln und Kraft verloren. Trotzdem speichern?` : '');
/* Höchstens ein Hinweis, das Wichtigste zuerst: Abnehmen beendet, viel zu wenig gegessen, Gewicht bewegt sich falsch, Gewicht deutlich anders, letzte Messung sehr alt. page = 'koerper' lässt weg, was dort schon steht */
function goalHint(page) {
  const g = S.nut.goals, b = g && g.body, a = about(); if (S.ui.goalEdit) return '';
  if (b && b.endAt && !noCalc() && a.weight && a.height && safeTarget(a.weight, a.height, 'abnehmen') !== 'abnehmen') return hintBox('Dein Ziel steht jetzt auf „Gewicht halten“', `Für deine Größe ist dein Gewicht jetzt niedrig, weiter abnehmen wäre nicht gut für dich. Dein Kalorienziel ist jetzt <b class="num">${fmt(g.kcal, 0)} kcal</b>. Nimmst du trotzdem weiter ab, sprich bitte mit deiner Ärztin oder deinem Arzt.`, hintBtn('goal-seen', 'Verstanden', true) + termBtn('essen', 'Sorgen rund ums Essen?'));
  const lf = page === 'koerper' ? null : lowFood();
  if (lf) return hintBox('Fehlt da etwas?', `An ${lf.low} der letzten 14 Tage stehen hier weniger als ${fmt(lf.min, 0)} kcal. Hast du nur nicht alles eingetragen, ist alles gut. Isst du wirklich so wenig, fehlt deinem Körper Energie fürs Training und für die Erholung. Dann iss ruhig mehr.`, hintBtn('low-seen', 'Verstanden') + termBtn('essen', 'Sorgen rund ums Essen?'));
  if (!b || !b.weight || !a.weight || noCalc()) return '';
  const t = weightTrend(g.at), aim = b.target, use = useKcal(a.weight, a.height || b.height, a.age || b.age, b.sex, b.activity);
  const min = Math.max(KCAL_MIN[b.sex] || KCAL_MIN.d, use > 0 ? use - 500 : 0); // tiefer geht die App von sich aus nie
  if (t && t.days >= 18 && !(Date.now() - (b.tipAt || 0) < 21 * DAY)) {
    const w = t.week, slow = aim === 'abnehmen' ? w > -0.1 : aim === 'aufbauen' ? w < 0.05 : false, fast = aim === 'abnehmen' ? w < -a.weight * 0.01 : aim === 'aufbauen' ? w > a.weight * 0.0075 : Math.abs(w) > 0.3;
    const d = aim === 'abnehmen' ? (slow ? -150 : 200) : aim === 'aufbauen' ? (slow ? 150 : -150) : w > 0 ? -150 : 150, wk = `${w > 0 ? '+' : '−'}${esc(fmt(Math.abs(w), 1))} kg pro Woche`;
    if ((slow || fast) && d < 0 && g.kcal + d < min) return hintBox('Ist alles eingetragen?', `${slow ? `Seit ${Math.round(t.days / 7)} Wochen tut sich auf der Waage fast nichts.` : `Dein Gewicht verändert sich um ${wk}.`} Dein Ziel ist schon niedrig genug, noch weniger zu essen schlägt die App nicht vor. Prüf erst, ob alles drinsteht, auch Getränke, Öl und Snacks. Ist alles drin, hilft mehr Bewegung im Alltag.`, hintBtn('goal-later', 'Verstanden'));
    if (slow || fast) {
      const text = slow ? `Seit ${Math.round(t.days / 7)} Wochen tut sich auf der Waage fast nichts.` : aim === 'abnehmen' ? `Du nimmst sehr schnell ab, ${wk}. Etwas langsamer bleiben mehr Muskeln erhalten.` : aim === 'aufbauen' ? `Du nimmst schneller zu als nötig, ${wk}. Das ist dann vor allem Fett.` : `Dein Gewicht verändert sich um ${wk}.`;
      return hintBox('Ziel anpassen?', `${text} Wenn du dein Kalorienziel meistens triffst, passen <b class="num">${fmt(g.kcal + d, 0)} statt ${fmt(g.kcal, 0)} kcal</b> besser.`, hintBtn('goal-shift', 'Ziel anpassen', true, `data-d="${d}"`) + hintBtn('goal-later', 'So lassen'));
    }
  }
  const base = b.okWeight || b.weight, off = Math.abs(a.weight - base), n = freshGoals();
  if (off >= 3 && n && Math.abs(n.kcal - g.kcal) >= 30) return hintBox('Ziele neu berechnen?', `Dein Ziel wurde mit ${esc(fmt(b.weight, 1))} kg berechnet, jetzt sind es ${esc(fmt(a.weight, 1))} kg. Neu wären es <b class="num">${fmt(n.kcal, 0)} statt ${fmt(g.kcal, 0)} kcal</b> und ${fmt(n.protein, 0)} g Eiweiß.`, hintBtn('goal-fresh', 'Neu berechnen', true) + hintBtn('goal-keep', 'So lassen'));
  const old = a.weightAt ? Math.floor((Date.now() - a.weightAt) / DAY) : 0;
  if (page !== 'koerper' && old >= 42 && !(Date.now() - (b.askedAt || 0) < 42 * DAY)) return hintBox(`Wiegst du noch ${esc(fmt(a.weight, 1))} kg?`, `Deine letzte Messung ist ${Math.floor(old / 7)} Wochen her. Dein Kalorienziel hängt davon ab.`, hintBtn('goal-weigh', 'Neu eintragen', true) + hintBtn('goal-same', 'Ja, passt noch'));
  return '';
}
/* Knöpfe unter den Hinweisen. true = erledigt */
function goalAct(a, ds) {
  if (a === 'low-seen') { S.me.lowAt = Date.now(); save(); render(); return; }
  const g = S.nut.goals, b = g && g.body; if (!b) return;
  if (a === 'goal-fresh') { const n = freshGoals(), me = about(); if (n) setGoals(Object.assign(n, { body: Object.assign({}, b, { weight: me.weight, height: me.height, age: me.age, target: safeTarget(me.weight, me.height, b.target), okWeight: undefined, tipAt: undefined }) })); S.ui.flash = 'Deine Ziele sind neu berechnet.'; }
  else if (a === 'goal-seen') b.endAt = undefined;
  else if (a === 'goal-keep') b.okWeight = about().weight;
  else if (a === 'goal-later') { b.tipAt = Date.now(); b.okWeight = about().weight; } // sonst käme gleich danach die Frage nach dem neuen Gewicht
  else if (a === 'goal-same') b.askedAt = Date.now();
  else if (a === 'goal-shift') { const d = +ds.d || 0; setGoals(Object.assign({}, g, { kcal: g.kcal + d, carbs: Math.max(50, g.carbs + Math.round(d / 4)), body: Object.assign({}, b, { tipAt: undefined, okWeight: about().weight }) })); S.ui.flash = `Dein Ziel ist jetzt ${fmt(g.kcal + d, 0)} kcal am Tag.`; }
  save(); render();
}

/* ---------- Formular „Deine Tagesziele“ ---------- */
function initGoalDraft() {
  const g = goals(), b = (S.nut.goals && S.nut.goals.body) || {}, me = about(), pf = S.profile || {}; // Grunddaten aus dem Profil, Gewicht aus der letzten Messung
  const d = {
    preg: isPreg(), free: noCalc(), own: false, kcal: String(g.kcal || ''), protein: String(g.protein || ''), carbs: String(g.carbs || ''), fat: String(g.fat || ''), water: String(g.water),
    weight: me.weight ? fmt(me.weight) : '', height: me.height ? fmt(me.height) : '', age: me.age ? String(me.age) : '',
    sex: me.sex || '', activity: b.activity || activityFor((pf.type === 'mobility' ? 0 : +pf.days || 3) + (+pf.extra || 0)), target: b.target || S.me.target || OB_TARGET[pf.goal] || 'halten', error: null
  };
  d.open = !(d.weight && d.height && d.age && d.sex);
  if (g.isDefault || g.none) goalRecalc(d); // Standardwerte gleich durch eigene ersetzen, wenn alles da ist
  return d;
}
/* Ziele aus den Körperdaten im Entwurf. Fehlt etwas, bleibt alles, wie es ist */
function goalRecalc(d) {
  const w = num(d.weight), h = heightCm(d.height), age = num(d.age), miss = [[w, 'Gewicht'], [h, 'Größe'], [age, 'Alter'], [d.sex, 'Geschlecht']].filter(([v]) => !v).map(([, l]) => l);
  d.note = miss.length ? (miss.length < 4 ? `Zum Berechnen fehlt noch: ${miss.join(', ')}.` : '') : bodyCheck(d) || goalNote(w, h, age, d.sex, d.activity, d.target, goalCare(d));
  // Unter 18, schwanger oder stillend bleiben die Felder leer, für eigene Werte zum Beispiel aus der Arztpraxis
  const was = d.free; d.free = goalFree(d); if (d.free && !bodyCheck(d)) d.note = isPreg(goalCare(d)) && !(age < 18) ? PREG_NOTE : TEEN_NOTE;
  if (d.free !== was) { const v = d.free ? {} : DEFAULT_GOALS; ['kcal', 'protein', 'carbs', 'fat'].forEach((k) => { d[k] = String(v[k] || ''); }); d.own = false; }
  const c = !d.free && !miss.length && !bodyCheck(d) ? calcGoals(w, h, age, d.sex, d.activity, d.target, goalCare(d)) : null; if (!c) return;
  Object.keys(c).forEach((k) => { d[k] = String(c[k]); }); d.own = false;
}
const GOAL_BASE = ['weight', 'height', 'age', 'sex', 'activity', 'target', 'preg'];
/* Rücksicht, wie sie gerade im Formular steht. Beim Speichern kommt sie ins Trainingsprofil, ohne Profil nach S.me.preg */
const goalCare = (d) => careNow().filter((c) => c !== 'schwanger').concat(d.preg && d.sex !== 'm' ? ['schwanger'] : []);
const goalFree = (d) => { const age = num(d.age); return (age >= AGE_MIN && age < 18) || isPreg(goalCare(d)); }; // darunter ist die Zahl noch nicht fertig getippt
const goalTitle = (d) => (goalFree(d) ? 'Eigene Werte, zum Beispiel aus der Arztpraxis' : 'Dein Ziel pro Tag');
function setPreg(on) {
  const pf = S.profile; delete S.me.preg;
  if (!pf) { if (on) S.me.preg = true; return; }
  if ((pf.care || []).includes('schwanger') !== on) { pf.care = (pf.care || []).filter((c) => c !== 'schwanger').concat(on ? ['schwanger'] : []); S.form.care = pf.care.slice(); }
}
/* Eingabe im Formular. Ändert sich etwas an den Grundlagen, rechnet die App sofort neu */
function goalBind(f, v) {
  const d = S.ui.goalDraft; if (!d) return; askGone(d, '.goal-form');
  if (!GOAL_BASE.includes(f)) { setMacro(d, f, v, 'gd'); return; }
  d[f] = v; goalRecalc(d); if (f === 'sex') { const o = document.getElementById('gd-preg-row'); if (o) o.hidden = v === 'm' || !v; }
  ['protein', 'carbs', 'fat', 'kcal', 'water'].forEach((k) => { const el = document.getElementById('gd-' + k); if (el) el.value = d[k]; });
  const n = document.getElementById('gd-note'), h = document.getElementById('gd-hint'), t = document.getElementById('gd-title'); if (t) t.textContent = goalTitle(d); if (n) { n.textContent = d.note || ''; n.hidden = !d.note; } if (h) h.innerHTML = kcalHint(d, 'gd');
}
function goalSave(yes) {
  const d = S.ui.goalDraft; if (!d) return false; d.ask = null; d.error = null;
  const bad = (t) => { d.error = t; return false; }, vals = { kcal: num(d.kcal) ?? macroKcal(d), protein: num(d.protein), carbs: num(d.carbs), fat: num(d.fat), water: num(d.water) };
  const wrong = bodyCheck(d); if (wrong) return bad(wrong);
  const free = goalFree(d), none = free && !vals.kcal; // ohne eigene Werte zeigt die App dann nur, was gegessen wurde
  if (!none && (!vals.kcal || vals.kcal < KCAL_MIN.w)) return bad(`Trag ein Kalorienziel von mindestens ${fmt(KCAL_MIN.w, 0)} kcal ein. Weniger nur mit ärztlicher Begleitung.`);
  if (vals.water > 0 && vals.water < 20) vals.water *= 1000; // „2,5“ sind Liter
  if (str(d.water) !== '' && !(vals.water >= 500 && vals.water <= 15000)) return bad('Trag die Trinkmenge in Millilitern ein, zum Beispiel 2500, oder in Litern, zum Beispiel 2,5.');
  if (vals.kcal > 10000 || ['protein', 'carbs', 'fat'].some((k) => vals[k] > 1500) ) return bad('Prüf bitte deine Ziele, ein Wert ist zu hoch.');
  ['protein', 'carbs', 'fat'].forEach((k) => { vals[k] = Math.max(0, Math.round(vals[k] || 0)); });
  vals.water = Math.max(500, Math.round(vals.water || 2250)); vals.kcal = Math.round(vals.kcal || 0);
  const w = num(d.weight), h = heightCm(d.height), age = num(d.age);
  if (!yes && !none && (d.ask = lowGoalAsk(vals.kcal, w && h && age ? useKcal(w, h, age, d.sex, d.activity) : 0, d.sex, age) || null)) return false;
  vals.body = { weight: w, height: h, age, sex: d.sex, activity: d.activity, target: w && h ? safeTarget(w, h, d.target, goalCare(d)) : d.target };
  if (none) vals.none = true; else if (free) vals.body.own = true;
  setPreg(isPreg(goalCare(d)));
  setGoals(vals); setMe({ sex: d.sex || S.me.sex || '', age, height: h, target: undefined });
  S.ui.goalEdit = false; return true;
}
function viewGoals() {
  const d = S.ui.goalDraft;
  const inp = (k, l, mode) => `<label class="field">${l}<input id="gd-${k}" inputmode="${mode || 'numeric'}" autocomplete="off" value="${esc(d[k])}" data-bind="goal" data-f="${k}"></label>`, sel = (k, l, opts) => `<label class="field">${l}<select id="gd-${k}" data-bind="goal" data-f="${k}">${optList(opts, d[k])}</select></label>`;
  return `<section class="panel goal-form">
    <h3>Deine Tagesziele</h3>
    ${d.error ? `<p class="err" role="alert">${esc(d.error)}</p>` : ''}
    ${sel('target', 'Was willst du erreichen?', NUT_TARGETS)}${sel('activity', 'Dein Alltag mit allem Sport', ACT_LONG)}
    <label class="check" id="gd-preg-row" ${d.sex && d.sex !== 'm' ? '' : 'hidden'}><input type="checkbox" id="gd-preg" ${d.preg ? 'checked' : ''} data-bind="goal" data-f="preg">Ich bin schwanger oder stille</label>
    <details class="calc" ${d.open ? 'open' : ''}><summary>Körperdaten</summary><div class="stack" style="padding-top:8px">
      <div class="row2">${inp('weight', 'Gewicht (kg)', 'decimal')}${inp('height', 'Größe (cm)', 'decimal')}</div>
      <div class="row2">${inp('age', 'Alter')}${sel('sex', 'Geschlecht', [['', 'Auswählen'], ...SEXES])}</div>
      <p class="small muted">Das Geschlecht zählt nur für die Kalorienformel. Bei „divers oder keine Angabe“ rechnet die App mit der Mitte.</p></div></details>
    <p class="note" id="gd-note" role="status" ${d.note ? '' : 'hidden'}>${esc(d.note || '')}</p>
    <h4 id="gd-title">${goalTitle(d)}</h4>
    <div class="edit-grid">${inp('kcal', 'kcal')}${inp('protein', 'Eiweiß (g)')}${inp('carbs', 'Kohlenhydrate (g)')}${inp('fat', 'Fett (g)')}</div>
    ${kcalHintP(d, 'gd')}
    <label class="field" style="max-width:12rem">Trinken (ml)<input id="gd-water" inputmode="decimal" value="${esc(d.water)}" data-bind="goal" data-f="water"></label>
    <p class="small muted">Du kannst jede Zahl selbst ändern. Es sind Richtwerte nach der Mifflin-St-Jeor-Formel. Bei Erkrankungen, zum Beispiel an den Nieren oder bei Diabetes, klär sie vorher ärztlich ab.</p>
    ${askBox(d.ask, 'goal-save', 'Ja, speichern')}
    <div class="btn-row"><button class="btn primary" type="button" data-act="goal-save">Ziele speichern</button><button class="btn" type="button" data-act="goal-cancel">Abbrechen</button></div>
  </section>`;
}
