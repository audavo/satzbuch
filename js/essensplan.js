/* Satzbuch Essensplan: eine Woche Essen, passend zum Kalorien- und Eiweißziel der App und zu dem, was jemand isst und verträgt.
   Oben die Rechnung (EP): feste Regeln ohne Zufall und ohne KI, dieselben Angaben ergeben immer dieselbe Woche. Darunter die Seite, die Fragen und der Weg ins Tagebuch.

   Das Ziel kommt immer aus goals() (epGoal). Gespeichert werden nur Antworten und Kennungen der Gerichte, nie Mengen. So ziehen die Mengen von allein mit, wenn sich das Ziel ändert.
   S.meals = { v, ask, start, week: { start, ab, mi, t }, from, got, goal } oder { off: Zeitpunkt } = gelöscht
     v      Aufbau dieser Daten (EP_V). Ändert er sich, sagen ältere Fassungen „Bitte lade die App neu“
     ask    Antworten: stil, kein [schwein, rind], allergie [Buchstaben wie in ALLERGEN], unv [laktose, gluten, fruktose, histamin], nicht [Zutaten], lieb [Rezepte], nie [{ r: Rezept, t: Name }],
            mahl '3' | '4' | '5' | 'ohne', mittag 'rest' | 'kalt' | 'frisch' | 'aus', zeit 25 | 45 | 0 (egal), pers, pulver
     week   Montag bis Sonntag, wiederholt sich. ab = Abendessen, mi = eigenes Mittagessen (sonst Rest vom Vorabend), t = [Frühstück, [Snacks]]
     from   Tag, an dem diese Woche begann, got = im Einkauf abgehakt { Zutat: Menge }, goal = Ziel [kcal, Eiweiß, Fett], für das die Gerichte ausgesucht sind */
'use strict';

const EP = (() => {
  const { W, REGAL, ALLERGEN, ZUT, REZ } = EP_DATA, GENAU = 0.04; // ab hier geht ein Tag nicht mehr auf (siehe abstand)
  const STIL_WEG = { alles: '', wenig: '', pesc: 'f', veg: 'fi', vegan: 'fimex' }, KEIN_WEG = { schwein: 'w', rind: 'b' }, NULL7 = [0, 0, 0, 0, 0, 0, 0];
  /* Welche Zutaten fallen weg? */
  function regeln(E) {
    const al = new Set(E.allergie || []), un = new Set(E.unv || []); if (un.has('gluten')) al.add('G');
    const flag = (STIL_WEG[E.stil] || '') + (E.kein || []).map((x) => KEIN_WEG[x] || '').join('') + (E.pulver ? '' : 'p'), u = (un.has('fruktose') ? 'F' : '') + (un.has('histamin') ? 'H' : ''), weg = new Set(E.nicht || []); if (weg.has('raps') && weg.has('olivoel')) weg.delete('raps');
    Object.keys(ZUT).forEach((k) => { const z = ZUT[k]; if ([...flag].some((c) => (z.f || '').includes(c)) || [...u].some((c) => (z.u || '').includes(c)) || [...(z.a || '')].some((c) => al.has(c) && !(c === 'G' && z.gf))) weg.add(k); });
    return { weg, al, laktose: un.has('laktose'), histamin: un.has('histamin'), veg: E.stil === 'veg' };
  }
  function zname(k, R) { const z = ZUT[k]; let n = z.gf && R.al.has('G') ? z.gf : z.vn && R.veg ? z.vn : z.hn && R.histamin ? z.hn : z.n; if (R.laktose && (z.u || '').includes('L')) n += ', laktosefrei'; return n; }
  function enthaelt(k, R) { const z = ZUT[k]; return (z.a || '').replace(z.gf && R.al.has('G') ? 'G' : '#', ''); }
  /* Kann je nach Marke etwas enthalten, das nicht geht */
  function pruefen(k, R) { const l = [...(ZUT[k].k || '')].filter((c) => R.al.has(c)).map((c) => ALLERGEN[c]); if (R.laktose && !R.al.has('M') && (ZUT[k].k || '').includes('M')) l.push('Laktose'); if (R.histamin && k === 'bruehe') l.push('Hefeextrakt', 'Glutamat'); return l; }

  /* Alle Gerichte, die zu den Angaben passen: g = { r: Rezept, ks: Zutaten je Platz, id } */
  function gerichte(E, R) {
    let zeit = E.zeit || 999; const nie = E.nie || [];
    /* Bleiben zu wenige schnelle Gerichte, kommen auch längere dazu */
    for (;;) { const l = sammeln(R, nie, zeit); if (zeit >= 60 || new Set(l.filter((g) => g.r.m === 'H').map((g) => g.r)).size >= 8) { R.laenger = !!E.zeit && zeit > E.zeit; return l; } zeit += 10; }
  }
  /* „Mag ich nicht“: Ein Gericht mit eigenem Namen fällt ganz weg, eine einfache Zusammenstellung wie „Pute mit Reis und Brokkoli“ nur genau so */
  const einfach = (r) => /^\{\d\} mit \{/.test([].concat(r.n).pop());
  function raus(g, nie) { if (!nie || !nie.length) return false; const t = titel(g); return nie.some((x) => x.t === t || (x.r === g.r.id && !einfach(g.r))); }
  function sammeln(R, nie, zeit) {
    const aus = [];
    REZ.forEach((r) => {
      if (r.m === 'H' && r.t > zeit) return; let teil = [[]];
      for (const sl of r.z) {
        const frei = sl[0].endsWith('?'), stufen = sl[0].replace('?', '').split('>').map((x) => x.split('|')), neu = [];
        teil.forEach((t) => { let v = []; for (const s of stufen) { v = s.filter((k) => !R.weg.has(k) && !t.includes(k)); if (v.length) break; } if (v.length) v.forEach((k) => neu.push(t.concat(k))); else if (frei) neu.push(t.concat(null)); });
        teil = neu; if (!teil.length) break;
      }
      teil.forEach((ks) => { const g = { r, ks, id: r.id + ':' + ks.map((k) => k || '-').join('.') }; if (!raus(g, nie)) aus.push(g); });
    });
    return aus;
  }
  /* Texte */
  const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1), wort = (k, d) => { const z = ZUT[k]; return (d && z.d) || z.s || z.n; };
  const reihe = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || '');
  function satz(t, g) {
    if (Array.isArray(t)) t = g.ks[+t[0]] ? t[1] : t[2]; if (!t) return '';
    return gross(t.replace('{v}', () => reihe(g.ks.filter((k, i) => k && g.r.z[i][1] === 'o').map((k) => wort(k)))).replace(/\{(\d+(?:\+\d+)+)(d?)\}/g, (_, l, f) => reihe(l.split('+').map((i) => g.ks[+i]).filter(Boolean).map((k) => wort(k, f)))).replace(/\{(\d+)([a-z]?)\}/g, (_, i, f) => { const k = g.ks[+i], z = ZUT[k]; if (!k) return ''; if (!f || f === 'd') return wort(k, f); return z[f] || (f === 'z' ? gross(wort(k)) + ' klein schneiden, in wenig Wasser 8 Minuten dünsten und salzen.' : f === 'y' ? gross(wort(k)) + ' klein schneiden.' : ''); }).trim());
  }
  const titel = (g) => satz(g.r.n, g), schritte = (g) => g.r.a.map((t) => satz(t, g)).filter(Boolean);
  const drin = (g, R) => Object.keys(ALLERGEN).filter((c) => g.ks.some((k) => k && enthaelt(k, R).includes(c))).map((c) => ALLERGEN[c]);

  /* Mengen für eine oder mehrere Mahlzeiten: Kalorien und Eiweiß treffen und nah an der üblichen Menge bleiben.
     ziel { kcal, protein } für diese Mahlzeiten zusammen, s Größe der Person (1 = 2200 kcal), anteil je Mahlzeit */
  function mengen(L, ziel, s, anteil) {
    const T = L.map((g) => g.ks.map((k, i) => { if (!k) return null; const sl = g.r.z[i], q = ZUT[k].q || [100, 25, 25, 300], m = sl[2] || q[0], rolle = sl[1], w = W[k];
      if (!rolle) return { k, w, g: m, fest: 1 }; if (rolle === 'o') return { k, w, g: Math.max(25, Math.round((m * Math.min(1.25, Math.max(0.7, s))) / 25) * 25), fest: 1 };
      const st = q[1], von = sl[3] || Math.min(q[2], m), bis = Math.max(von, Math.round((sl[4] || Math.max(q[3], m)) * Math.min(1.35, Math.max(1, s * 0.75)) / st) * st); return { k, w, g: Math.min(bis, Math.max(von, Math.round((m * (rolle === 'e' ? Math.sqrt(s) : s)) / st) * st)), lieb: Math.max(st, m * s), st, von, bis }; }).filter(Boolean));
    const su = anteil.reduce((a, b) => a + b, 0), summe = (t) => { const a = NULL7.slice(); t.forEach((x) => { for (let j = 0; j < 7; j++) a[j] += (x.w[j] * x.g) / 100; }); return a; };
    const fest = T.map((t) => summe(t.filter((x) => x.fest))), VT = T.map((t) => t.filter((x) => !x.fest)), V = VT.flat(), m = VT.map((t, i) => { const a = summe(t); return a.map((v, j) => v + fest[i][j]); });
    const kosten = () => { let k = 0, p = 0, f = 0; for (const x of m) { k += x[0]; p += x[1]; f += x[4]; }
      let c = (60 * Math.abs(k - ziel.kcal)) / ziel.kcal + (55 * Math.max(0, ziel.protein - p)) / ziel.protein + (24 * Math.max(0, p - ziel.protein * 1.08)) / ziel.protein; const fett = (f * 9) / k; c += 22 * Math.max(0, 0.2 - fett) + 22 * Math.max(0, fett - 0.4); if (ziel.fat) c += 20 * Math.max(0, Math.abs(f / ziel.fat - 1) - 0.1);
      if (m.length > 1) for (let i = 0; i < m.length; i++) c += 9 * Math.max(0, Math.abs(m[i][0] / k - anteil[i] / su) - 0.08);
      for (const x of V) { const d = (x.g - x.lieb) / x.lieb; c += 0.22 * d * d; } return c; };
    VT.forEach((t, i) => t.forEach((x) => { x.i = i; })); const dreh = (x, d) => { const g = d * x.st; x.g += g; const a = m[x.i]; for (let j = 0; j < 7; j++) a[j] += (x.w[j] * g) / 100; }, geht = (x, d) => { const g = x.g + d * x.st; return g >= x.von && g <= x.bis; };
    let c = kosten();
    for (let n = 0; n < 90; n++) { let bc = c - 1e-6, b = null;
      for (const x of V) for (const d of [-2, -1, 1, 2]) if (geht(x, d)) { dreh(x, d); const k = kosten(); if (k < bc) { bc = k; b = [[x, d]]; } dreh(x, -d); }
      if (!b) for (const x of V) for (const y of V) if (x !== y && geht(x, 1) && geht(y, -1)) { dreh(x, 1); dreh(y, -1); const k = kosten(); if (k < bc) { bc = k; b = [[x, 1], [y, -1]]; } dreh(y, 1); dreh(x, -1); }
      if (!b) break; b.forEach(([x, d]) => dreh(x, d)); c = bc; }
    return L.map((g, i) => ({ g, z: T[i].map((x) => [x.k, x.g]).filter((x) => x[1] > 0), n: summe(T[i]) }));
  }
  const plus = (l) => l.reduce((a, b) => a.map((v, i) => v + b[i]), NULL7);

  /* Wie sich der Tag verteilt: Anteil an den Kalorien und am Eiweiß */
  const TEILE = { 3: { F: 0.3, S: [], H: 0.35, P: 0.34 }, 4: { F: 0.24, S: [0.12], H: 0.32, P: 0.33 }, 5: { F: 0.22, S: [0.09, 0.09], H: 0.3, P: 0.32 }, ohne: { F: 0, S: [0.16], H: 0.42, P: 0.4 } };
  const teile = (E) => TEILE[E.mahl] || TEILE[4];
  function teller(g, E, Z) { const t = teile(E); return mengen([g], { kcal: Z.kcal * t.H, protein: Z.protein * t.P, fat: (Z.fat || 0) * t.H }, (Z.kcal * t.H) / 704, [1])[0]; }
  function daneben(t, E, Z) { const a = teile(E); return Math.max(0, 0.94 - t.n[1] / (Z.protein * a.P)) + Math.max(0, Math.abs(t.n[0] / (Z.kcal * a.H) - 1) - 0.05) + Math.max(0, t.n[5] - Z.kcal * a.H * 0.024) / 350 + (Z.fat ? Math.max(0, Math.abs(t.n[4] / (Z.fat * a.H) - 1) - 0.2) * 0.25 : 0); }
  /* Mittags auswärts: Der Plan rechnet mit einem üblichen Essen */
  function auswaerts(E, Z) { const k = Z.kcal * teile(E).H; return { aus: true, z: [], n: [k, Z.protein * 0.26, (k * 0.45) / 4.1, 12, (k * 0.36) / 9.3, 7, 2] }; }
  /* Frühstück und Snacks füllen auf, was an Kalorien und Eiweiß noch fehlt */
  function tagPlan(F, S, mittag, abend, E, Z) {
    const t = teile(E), h = plus([mittag.n, abend.n]), rest = { kcal: Math.max(200, Z.kcal - h[0]), protein: Math.max(10, Z.protein - h[1]), fat: Z.fat ? Math.max(5, Z.fat - h[4]) : 0 }, L = (F ? [F] : []).concat(S), a = (F ? [t.F] : []).concat(t.S);
    const k = mengen(L, rest, Z.kcal / 2200, a), f = F ? k[0] : null, s = k.slice(F ? 1 : 0), mahl = [];
    if (f) mahl.push(Object.assign(f, { wann: 'F' })); if (s.length > 1) mahl.push(Object.assign(s[1], { wann: 'S', nr: 1 })); mahl.push(Object.assign({}, mittag, { wann: 'M' })); if (s.length) mahl.push(Object.assign(s[0], { wann: 'S', nr: 0 })); mahl.push(Object.assign({}, abend, { wann: 'A' }));
    return { F, S, mahl, n: plus(mahl.map((m) => m.n)) };
  }
  const obst = (t) => t.mahl.reduce((s, m) => s + m.z.reduce((q, [k, g]) => q + ((ZUT[k].f || '').includes('o') ? g : 0), 0), 0);
  function abstand(t, Z) { return Math.max(0, Math.abs(t.n[0] / Z.kcal - 1) - 0.03) * 2 + Math.max(0, 0.97 - t.n[1] / Z.protein) * 2 + Math.max(0, t.n[5] - Math.max(38, Z.kcal * 0.018)) / 220 + Math.max(0, 400 - obst(t)) / 4000 + (Z.fat ? Math.max(0, Math.abs(t.n[4] / Z.fat - 1) - 0.15) * 0.2 : 0); }

  /* Auswahl: feste Streuung statt Zufall, damit dieselben Angaben immer dieselbe Woche ergeben */
  function streu(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
  const art = (g) => { const f = g.ks.map((k) => (k ? ZUT[k].f || '' : '')).join(''); return f.includes('f') ? 'fleisch' : f.includes('i') ? 'fisch' : g.ks.some((k, i) => k && (ZUT[k].f || '').includes('h') && !/^soja[jm]/.test(k)) ? 'huelse' : 'veg'; };
  const haupt = (g) => { const i = g.r.z.findIndex((x) => x[1] === 'e'); return i < 0 ? '' : g.ks[i]; }, beilage = (g) => { const i = g.r.z.findIndex((x) => x[1] === 'k'); return i < 0 ? '' : g.ks[i]; }, rot = (g) => g.ks.some((k) => k && (ZUT[k].f || '').includes('r'));
  const FOLGE = { alles: ['fleisch', 'veg', 'fisch', 'huelse', 'fleisch', 'veg', 'huelse'], wenig: ['veg', 'huelse', 'fisch', 'veg', 'fleisch', 'huelse', 'veg'], pesc: ['fisch', 'veg', 'huelse', 'veg', 'fisch', 'huelse', 'veg'], veg: ['huelse', 'veg', 'veg', 'huelse', 'veg', 'huelse', 'veg'] };
  const FOLGE_MITTAG = { alles: ['veg', 'fleisch', 'huelse', 'veg', 'veg', 'fisch', 'fleisch'], wenig: ['huelse', 'veg', 'veg', 'huelse', 'veg', 'veg', 'huelse'], pesc: ['veg', 'huelse', 'veg', 'fisch', 'veg', 'veg', 'huelse'], veg: ['veg', 'huelse', 'veg', 'veg', 'huelse', 'veg', 'huelse'] };
  /* Schmeckt aufgewärmt nicht: kommt seltener, wenn mittags der Rest dran ist */
  const FRISCH = new Set(['steak', 'burger', 'bratkart', 'wrap', 'wrapbohne', 'fisch', 'ofenfisch']);
  function waehle(liste, will, vor, samen, E, Z) {
    const letzt = vor[vor.length - 1], frisch = new Set(vor.flatMap((x) => x.ks.filter((k, i) => k && x.r.z[i][1] === 'o'))), lieb = new Set(E.lieb || []);
    const l = liste.map((g) => { const a = art(g), h = haupt(g); let p = streu(samen + g.id);
      if (will === 'veg' ? a === 'fleisch' || a === 'fisch' : a !== will) p += 3; p += 5 * vor.filter((x) => x.r === g.r).length; p += 0.6 * vor.filter((x) => haupt(x) === h).length; if (letzt && beilage(letzt) === beilage(g)) p += 0.5;
      if (rot(g) && vor.some(rot)) p += 3; if (h === 'ei' && vor.some((x) => haupt(x) === 'ei')) p += 3; if (E.stil !== 'veg' && E.stil !== 'vegan' && g.ks.some((k) => /^(tofu|sojaschn|seitan)$/.test(k))) p += E.stil === 'alles' ? 1.4 : 0.7; if ((E.mittag || 'rest') === 'rest' && FRISCH.has(g.r.id)) p += 2.5; if (lieb.has(g.r.id)) p -= 1.2; p -= 0.12 * Math.min(2, g.ks.filter((k, i) => k && g.r.z[i][1] === 'o' && frisch.has(k)).length); return [p, g]; }).sort((a, b) => a[0] - b[0]);
    let best = null; for (let i = 0; i < Math.min(l.length, 45); i++) { const t = teller(l[i][1], E, Z), d = daneben(t, E, Z), c = d + l[i][0] * 0.06; if (!best || c < best.c) best = { t, c }; if (!d) return t; } return best && best.t;
  }
  /* Wofür gibt es mit diesen Angaben zu wenig? Leer heißt: Es geht */
  function fehlt(E) { const G = gerichte(E, regeln(E)), t = teile(E), n = (m) => new Set(G.filter((g) => g.r.m === m).map((g) => g.r)).size, f = []; if (t.F && !n('F')) f.push('Frühstücke'); if (n('H') < 3) f.push('warme Gerichte'); if (t.S.length && !n('S')) f.push('Snacks'); return f; }
  /* Bei Histamin keine Reste vom Vorabend: Fleisch und Fisch sollen dann nicht wieder aufgewärmt werden */
  function ohneReste(E) { return (E.unv || []).includes('histamin'); }
  function woche(E, Z, start) {
    if (ohneReste(E) && (!E.mittag || E.mittag === 'rest')) E = Object.assign({}, E, { mittag: 'frisch' });
    if (fehlt(E).length) return null;
    const R = regeln(E), G = gerichte(E, R), t = teile(E), st = 'w' + (start || 0), von = (m) => G.filter((g) => g.r.m === m), H = von('H'), K = von('K'), F = von('F'), S = von('S'), stil = E.stil === 'vegan' ? 'veg' : E.stil, ab = [], mi = [];
    const dreh = (f, d) => f[(d + (start || 0)) % 7];
    for (let d = 0; d < 7; d++) ab.push(waehle(H, dreh(FOLGE[stil], d), ab.map((x) => x.g), st + 'A', E, Z));
    if (E.mittag === 'kalt' || E.mittag === 'frisch') { const l = E.mittag === 'kalt' ? K : H.filter((g) => g.r.t <= 30), M = l.length ? l : H; for (let d = 0; d < 7; d++) { const vor = mi.map((x) => x.g); const neu = M.filter((g) => !ab.some((x) => x.g.r === g.r)); mi.push(waehle(neu.length < 20 ? neu.concat(M) : neu, dreh(FOLGE_MITTAG[stil], d), vor.length ? vor : [ab[d].g], st + 'M', E, Z)); } }
    const w = { E, Z, R, G, start: start || 0, ab, mi, tage: [] }, oft = {}; let gestern = [], eier = 0;
    for (let d = 0; d < 7; d++) {
      const rang = (l) => l.map((g) => { const n = oft[g.id] || 0; return [streu(st + g.id) + (gestern.includes(g.r.id) ? 1.2 : 0) + (n >= 3 ? 1 : n ? -0.35 : 0) - ((E.lieb || []).includes(g.r.id) ? 0.6 : 0) + (E.stil === 'wenig' && art(g) === 'fleisch' ? 4 : 0) + (eier > 4 && g.ks.includes('ei') ? 1.6 : 0), g]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      const FL = t.F ? rang(F) : [null], SL = t.S.length ? rang(S) : [], M = mittag(w, d); let best = null;
      const paar = (i) => { if (!t.S.length) return []; const a = SL[i % SL.length]; if (t.S.length < 2) return [a]; const b = SL.slice(i + 1).find((x) => x.r !== a.r) || SL.find((x) => x !== a) || a; return [a, b]; };
      for (let z = 0, n = 0; n < 26 && z < 12; z++) for (let i = 0; i <= z && n < 26; i++) { const f = FL[i], s = z - i; if (f === undefined || (t.S.length ? s >= SL.length : s > 0)) continue; n++; const p = tagPlan(f, paar(s), M, ab[d], E, Z), c = abstand(p, Z) + 0.004 * z; if (!best || c < best.c) best = { p, c }; if (abstand(p, Z) < 0.006) { n = 99; } }
      w.tage.push(best.p); best.p.mahl.forEach((m) => m.z.forEach(([k, g]) => { if (k === 'ei') eier += g / 55; })); gestern = [best.p.F].concat(best.p.S).filter(Boolean).map((g) => { oft[g.id] = (oft[g.id] || 0) + 1; return g.r.id; });
    }
    nachziehen(w); return w;
  }
  function mittag(w, d) { return w.E.mittag === 'aus' ? auswaerts(w.E, w.Z) : w.E.mittag === 'kalt' || w.E.mittag === 'frisch' ? w.mi[d] : w.ab[(d + 6) % 7]; }
  function rechne(w, d) { const t = w.tage[d]; w.tage[d] = tagPlan(t.F, t.S, mittag(w, d), w.ab[d], w.E, w.Z); }

  /* Tauschen. Eine Mahlzeit ist { wann: F | S | M | A, nr }. Mittag als Rest ist das Abendessen vom Vortag */
  function platz(w, d, m) { return m.wann === 'M' && w.E.mittag !== 'kalt' && w.E.mittag !== 'frisch' ? { d: (d + 6) % 7, wann: 'A' } : { d, wann: m.wann, nr: m.nr || 0 }; }
  function gericht(w, p) { const t = w.tage[p.d]; return p.wann === 'F' ? t.F : p.wann === 'S' ? t.S[p.nr] : p.wann === 'M' ? w.mi[p.d].g : w.ab[p.d].g; }
  function setze(w, p, g) {
    const t = w.tage[p.d]; if (p.wann === 'F') t.F = g; else if (p.wann === 'S') t.S = t.S.map((x, i) => (i === p.nr ? g : x)); else (p.wann === 'M' ? w.mi : w.ab)[p.d] = teller(g, w.E, w.Z);
    rechne(w, p.d); if (p.wann === 'A' && w.E.mittag !== 'kalt' && w.E.mittag !== 'frisch' && w.E.mittag !== 'aus') rechne(w, (p.d + 1) % 7);
  }
  /* Wie gut passt der Tag mit diesem Gericht? */
  function probe(w, p, g) { const t = w.tage[p.d], F = p.wann === 'F' ? g : t.F, S = p.wann === 'S' ? t.S.map((x, i) => (i === p.nr ? g : x)) : t.S, M = p.wann === 'M' ? teller(g, w.E, w.Z) : mittag(w, p.d), A = p.wann === 'A' ? teller(g, w.E, w.Z) : w.ab[p.d], q = tagPlan(F, S, M, A, w.E, w.Z); return { c: abstand(q, w.Z), m: q.mahl.find((x) => x.g === g) }; }
  /* Vorschläge zum Tauschen: verschiedene Rezepte, die in den Tag passen und diese Woche noch nicht vorkommen */
  function vorschlaege(w, p, zahl, seite) {
    const jetzt = gericht(w, p), m = p.wann === 'F' ? 'F' : p.wann === 'S' ? 'S' : p.wann === 'M' && w.E.mittag === 'kalt' && w.G.some((g) => g.r.m === 'K') ? 'K' : 'H', da = new Set(w.tage.flatMap((t) => [t.F].concat(t.S)).filter(Boolean).concat(w.ab.map((x) => x.g), w.mi.filter(Boolean).map((x) => x.g)).map((g) => g.r.id));
    const andere = w.G.filter((g) => g.r.m === m && g.r !== jetzt.r), l = (andere.length ? andere : w.G.filter((g) => g.r.m === m && g.id !== jetzt.id)).map((g) => [streu('t' + (seite || 0) + g.id) + (da.has(g.r.id) ? 1 : 0) + (rot(g) && w.ab.some((x) => rot(x.g)) && !rot(jetzt) ? 1 : 0) - ((w.E.lieb || []).includes(g.r.id) ? 0.8 : 0), g]).sort((a, b) => a[0] - b[0]);
    const aus = [], rest = []; for (let i = 0; i < l.length && i < 120 && aus.length < zahl; i++) { const g = l[i][1]; if (aus.some((x) => x.g.r === g.r)) continue; const q = probe(w, p, g), x = { g, m: q.m, c: q.c }; if (q.c < 0.03) aus.push(x); else rest.push(x); }
    rest.sort((a, b) => a.c - b.c).forEach((x) => { if (aus.length < zahl && (x.c < 0.15 || !aus.length) && !aus.some((y) => y.g.r === x.g.r)) aus.push(x); }); return aus;
  }
  /* Andere Zutat im selben Gericht: alles, was das Rezept an dieser Stelle vorsieht */
  function ersatz(w, g, i) { return [...new Set(g.r.z[i][0].replace('?', '').split(/[>|]/))].filter((k) => k !== g.ks[i] && !w.R.weg.has(k) && !g.ks.includes(k)); }
  function mitZutat(g, i, k) { const ks = g.ks.slice(); ks[i] = k; return { r: g.r, ks, id: g.r.id + ':' + ks.map((x) => x || '-').join('.') }; }
  /* Angaben haben sich geändert: nur ersetzen, was nicht mehr geht. Gibt null zurück, wenn mit den Angaben kein Plan möglich ist: Dann den alten nie weiter zeigen */
  function anpassen(w, E) {
    if (fehlt(E).length) return null;
    w.E = E; w.R = regeln(E); w.G = gerichte(E, w.R); const gut = (g) => w.G.some((x) => x.id === g.id) || (!g.ks.some((k) => k && w.R.weg.has(k)) && !raus(g, E.nie)); let n = 0;
    const neu = (p) => { const g = gericht(w, p); if (!g || gut(g)) return; const nah = w.G.filter((x) => x.r === g.r).map((x) => [x.ks.filter((k, i) => k !== g.ks[i]).length, x]).sort((a, b) => a[0] - b[0])[0], v = nah && nah[0] <= 2 && !raus(g, E.nie) ? nah[1] : (vorschlaege(w, p, 1)[0] || {}).g || (nah && nah[1]); if (v) { setze(w, p, v); n++; } };
    for (let d = 0; d < 7; d++) { neu({ d, wann: 'A' }); if (w.mi.length) neu({ d, wann: 'M' }); } for (let d = 0; d < 7; d++) { if (w.tage[d].F) neu({ d, wann: 'F' }); w.tage[d].S.forEach((_, nr) => neu({ d, wann: 'S', nr })); } return sauber(w) ? n : null;
  }
  /* Einkaufsliste: alles aus der Woche nach Regal, Abendessen mal Personen */
  function einkauf(w) { const s = {}, pers = w.E.pers || 1; w.tage.forEach((t) => t.mahl.forEach((m) => m.z.forEach(([k, g]) => { s[k] = (s[k] || 0) + g * (m.wann === 'A' ? pers : 1); }))); const o = REGAL.map(() => []); Object.keys(s).forEach((k) => o[ZUT[k].r].push([k, s[k]])); return o; }
  /* Letzte Kontrolle vor dem Anzeigen: Steckt irgendwo etwas, das nicht sein darf? */
  function sauber(w) { return w.tage.every((t) => t.mahl.every((m) => m.z.every(([k]) => !w.R.weg.has(k)) && (!m.g || m.g.ks.every((k) => !k || !w.R.weg.has(k))))); }
  /* Gespeichert werden nur die Kennungen der Gerichte. auspacken() rechnet die Mengen jedes Mal für das Ziel aus, das gerade gilt */
  function ausId(id) { const [r, ks] = id.split(':'), rez = REZ.find((x) => x.id === r); if (!rez) return null; const l = ks.split('.').map((k) => (k === '-' ? null : k)); return l.length === rez.z.length && l.every((k) => !k || Object.prototype.hasOwnProperty.call(ZUT, k)) ? { r: rez, ks: l, id } : null; }
  function packen(w) { return { start: w.start, ab: w.ab.map((x) => x.g.id), mi: w.mi.map((x) => x.g.id), t: w.tage.map((t) => [t.F && t.F.id, t.S.map((g) => g.id)]) }; }
  function auspacken(p, E, Z) {
    try { if (fehlt(E).length || (ohneReste(E) && E.mittag === 'rest')) return null; const R = regeln(E), G = gerichte(E, R), w = { E, Z, R, G, start: p.start, tage: [] }; w.ab = p.ab.map((i) => teller(ausId(i), E, Z)); w.mi = p.mi.map((i) => teller(ausId(i), E, Z));
      p.t.forEach(([f, s], d) => w.tage.push(tagPlan(f ? ausId(f) : null, s.map(ausId), mittag(w, d), w.ab[d], E, Z))); return w.tage.length === 7 && sauber(w) ? w : null; } catch (e) { return null; }
  }
  /* Tage nachbessern, die nicht aufgehen: am Ende jeder neuen Woche und wenn sich das Ziel geändert hat. Dann bleiben die Gerichte, und nur die Mengen ziehen mit.
     Erst wo das nicht reicht, kommt ein anderes Frühstück oder ein anderer Snack, zur Not ein anderes Hauptgericht. Gibt zurück, wie viele Gerichte neu sind */
  function nachziehen(w) {
    let n = 0; const st = 'z' + w.start, lieb = new Set(w.E.lieb || []), oft = {}, zahl = (g, x) => { if (g) oft[g.r.id] = (oft[g.r.id] || 0) + x; }; w.tage.forEach((t) => [t.F].concat(t.S).forEach((g) => zahl(g, 1)));
    /* Reihenfolge wie in woche(): nicht zweimal hintereinander dasselbe, nicht zu oft Ei, bei „wenig Fleisch“ keins zum Frühstück */
    const rang = (m, d, dazu) => { const nah = [d + 6, d + 1].map((i) => w.tage[i % 7]).concat(dazu || []).flatMap((t) => (t.r ? [t] : [t.F].concat(t.S))).filter(Boolean).map((g) => g.r.id); return w.G.filter((g) => g.r.m === m).map((g) => [streu(st + d + g.id) + (nah.includes(g.r.id) ? 1.2 : 0) + ((oft[g.r.id] || 0) > 2 ? 1 : 0) + (g.ks.includes('ei') ? 0.3 : 0) - (lieb.has(g.r.id) ? 0.6 : 0) + (w.E.stil === 'wenig' && art(g) === 'fleisch' ? 4 : 0), g]).sort((a, b) => a[0] - b[0]).slice(0, 90).map((x) => x[1]); };
    for (let d = 0; d < 7; d++) {
      let c = abstand(w.tage[d], w.Z); if (c < GENAU) continue;
      const nimm = (alt, liste, lege) => { let best = null; for (const g of liste) { const q = lege(g), x = abstand(q, w.Z); if (x < c - 0.01 && (!best || x < best.x)) best = { q, x, g }; if (x < GENAU / 2) break; } if (best) { zahl(alt, -1); zahl(best.g, 1); w.tage[d] = best.q; c = best.x; n++; } };
      const bau = (f, s) => tagPlan(f, s, mittag(w, d), w.ab[d], w.E, w.Z), T = () => w.tage[d];
      if (T().F) nimm(T().F, rang('F', d), (g) => bau(g, T().S));
      for (let nr = 0; nr < T().S.length && c >= GENAU; nr++) nimm(T().S[nr], rang('S', d, T().S.filter((_, i) => i !== nr)), (g) => bau(T().F, T().S.map((x, i) => (i === nr ? g : x))));
      for (const wann of c < GENAU * 2 ? [] : w.mi.length ? ['A', 'M'] : ['A']) { const p = { d, wann }, v = vorschlaege(w, p, 1)[0], alt = gericht(w, p); if (!v || v.c > c - 0.02) continue; setze(w, p, v.g); const x = abstand(T(), w.Z); if (x < c) { c = x; n++; } else setze(w, p, alt); if (c < GENAU * 2) break; }
    }
    return n;
  }
  return { regeln, zname, pruefen, gerichte, titel, schritte, drin, gross, wort, reihe, art, rot, obst, raus, fehlt, ohneReste, woche, platz, gericht, setze, vorschlaege, ersatz, mitZutat, anpassen, nachziehen, einkauf, sauber, enthaelt, ausId, packen, auspacken };
})();

/* ---------- Antworten: feste Texte ---------- */
const EP_V = 1, EP_FRESH = { stil: 'alles', kein: [], allergie: [], unv: [], nicht: [], lieb: [], nie: [], mahl: '4', mittag: 'rest', zeit: 45, pers: 1, pulver: false };
const EP_STEPS = ['stil', 'allergie', 'unv', 'nicht', 'mahl', 'kochen'], EP_DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const EP_MEAL = { F: 'Frühstück', S: 'Snack', M: 'Mittagessen', A: 'Abendessen' }, EP_BOOK = { F: 'fruehstueck', S: 'snack', M: 'mittag', A: 'abend' };
const EP_STYLES = [
  { id: 'alles', label: 'Alles', hint: 'Zweimal Fleisch, einmal Fisch, sonst Gemüse, Eier und Hülsenfrüchte' },
  { id: 'wenig', label: 'Wenig Fleisch', hint: 'Einmal Fleisch, einmal Fisch. Das kommt der Empfehlung der DGE am nächsten.' },
  { id: 'pesc', label: 'Fisch, aber kein Fleisch', hint: 'Zweimal Fisch oder Garnelen' },
  { id: 'veg', label: 'Vegetarisch', hint: 'Kein Fleisch, kein Fisch' },
  { id: 'vegan', label: 'Vegan', hint: 'Nichts vom Tier' }
];
const EP_KEIN = [{ id: 'schwein', label: 'Kein Schwein' }, { id: 'rind', label: 'Kein Rind' }];
const EP_ALLERGY = [...'MEGSNPFKALTWBU'].map((id) => ({ id, label: { M: 'Milcheiweiß', N: 'Nüsse, Mandeln', G: 'Weizen, Gluten' }[id] || EP_DATA.ALLERGEN[id] }));
const EP_UNV = [
  { id: 'laktose', label: 'Laktose', hint: 'Milchprodukte kommen laktosefrei auf die Liste.' },
  { id: 'gluten', label: 'Gluten, Zöliakie', hint: 'Nur glutenfreie Zutaten, Haferflocken mit Kennzeichnung.' },
  { id: 'fruktose', label: 'Fruktose', hint: 'Ohne Apfel und Birne. Zucker und Süßungsmittel sind sowieso nicht drin.' },
  { id: 'histamin', label: 'Histamin', hint: 'Ohne reifen Käse, Tomaten, Nüsse, Soja, Räucherfisch und andere typische Auslöser.' }
];
const EP_GROUPS = { Pilze: ['pilz'], Zwiebeln: ['zwiebel'], Knoblauch: ['knobl'], Fisch: ['lachs', 'seelachs', 'forelle', 'thun', 'rlachs'], Garnelen: ['garnele'], 'Rohe Tomaten': ['tomate'], Paprika: ['paprika'], Brokkoli: ['brokkoli'], Spinat: ['spinat'], Zucchini: ['zucchini'], Aubergine: ['aubergine'], Oliven: ['oliv'], Avocado: ['avocado'], Tofu: ['tofu'], Hülsenfrüchte: ['kicher', 'kidney', 'linsend', 'linse', 'rlinse', 'edamame'], 'Quark und Skyr': ['quark', 'skyr'], Hüttenkäse: ['huette'], Feta: ['feta'], Eier: ['ei'], Banane: ['banane'], Kokosmilch: ['kokos'], Süßkartoffel: ['suess'] };
const EP_LUNCH = [{ id: 'rest', label: 'Rest vom Vorabend', hint: 'Einmal kochen, zweimal essen' }, { id: 'kalt', label: 'Kalt zum Mitnehmen', hint: 'Salat, Sandwich, Wrap oder Bowl' }, { id: 'frisch', label: 'Frisch kochen', hint: 'Höchstens 30 Minuten' }, { id: 'aus', label: 'Auswärts', hint: 'Kantine oder unterwegs. Der Plan rechnet ein übliches Essen ein.' }];

/* ---------- Das Ziel der App und die gespeicherte Woche ---------- */
/* Das Ziel des Plans ist immer das Tagesziel der App, auch ein selbst eingetragenes. null = gerade gibt es keins. Steht darin kein Eiweiß, gilt ein üblicher Wert */
function epGoal() {
  const g = goals(), kg = about().weight; if (noCalc() || g.isDefault || !g.kcal) return null;
  return { kcal: g.kcal, protein: g.protein || Math.round(Math.min(kg ? kg * 1.6 : g.kcal * 0.05, g.kcal * 0.075)), fat: g.fat || 0 };
}
const epHas = () => { const m = S.meals; return !!m && !m.off && !!m.ask && EP_STYLES.some((x) => x.id === m.ask.stil); };
const epArr = (Z) => [Z.kcal, Z.protein, Z.fat], epIdx = (k) => (keyToDate(k).getDay() + 6) % 7, epName = (k) => EP.wort(k);
let epMemo = { key: '', w: null }, epSug = { key: '', l: [] };
/* Die gespeicherte Woche, ausgerechnet für das Ziel, das jetzt gilt. Ist es ein anderes als beim Speichern, ziehen auch die Gerichte nach, wo die Mengen allein nicht reichen. null = kein Plan */
function epWeek() {
  const m = S.meals, Z = epGoal(); if (!Z || !epHas() || !m.week || m.v > EP_V) return null;
  const key = JSON.stringify([m.ask, m.week, m.goal, Z]); if (epMemo.key === key) return epMemo.w;
  let w = EP.auspacken(m.week, m.ask, Z); if (!w) w = EP.woche(m.ask, Z, m.start || 0); else if (String(m.goal) !== String(epArr(Z))) EP.nachziehen(w);
  epMemo = { key, w }; return w;
}
/* Zum Ändern immer eine eigene Fassung: Klappt etwas nicht, bleibt auf der Seite die alte stehen */
function epDraft() { epMemo.key = ''; const w = epWeek(); epMemo.key = ''; return w; }
function epKeep(w) { Object.assign(S.meals, { ask: w.E, week: EP.packen(w), goal: epArr(w.Z) }); }
/* start = die wievielte Woche, damit „Andere Woche“ andere Gerichte bringt */
function epMake(E, start) { const Z = epGoal(), w = EP.woche(E, Z, start); S.meals = { v: EP_V, ask: w ? w.E : E, start, week: w ? EP.packen(w) : null, from: dayKey(Date.now()), got: {}, goal: epArr(Z) }; }
/* Aufruf aus setGoals(): neues Tagesziel, also zieht der Plan nach. Die Meldung dazu zeigt flash() mit an */
function epFollow() {
  const m = S.meals, Z = epGoal(); if (!Z || !epHas() || !m.week || String(m.goal) === String(epArr(Z))) return;
  const w = epWeek(); if (w) { epKeep(w); S.ui.epNote = 'Dein Essensplan ist an das neue Ziel angepasst.'; }
}
/* Geänderte Antworten: Was die ganze Woche betrifft, plant sie neu, sonst kommt nur weg, was nicht mehr geht */
function epApply(E) {
  const m = S.meals, old = epHas(), w = old ? epDraft() : null, base = (x) => [x.stil, x.mahl, x.mittag, x.zeit, x.pulver].join();
  if (!w || base(E) !== base(m.ask)) { epMake(E, (old && m.start) || 0); if (old && S.meals.week) S.ui.flash = 'Deine Woche ist neu geplant.'; return; }
  const n = EP.anpassen(w, E); if (n === null) { m.ask = E; m.week = null; return; }
  epKeep(w); S.ui.flash = n ? `Übernommen. ${nOf(n, 'Gericht passte', 'Gerichte passten')} nicht mehr und ${n === 1 ? 'ist' : 'sind'} ausgetauscht.` : 'Übernommen. Alle Gerichte passen noch.';
}

/* ---------- Tagebuch ---------- */
const epSlot = (m) => (m.wann === 'S' ? 'S' + (m.nr || 0) : m.wann);
/* Ist diese Mahlzeit aus dem Plan schon eingetragen? any = egal mit welchem Gericht, denn getauscht wird manchmal erst danach */
const epEaten = (k, m, any) => dayData(k).entries.find((e) => e.plan === epSlot(m) && (any || e.name === EP.titel(m.g))) || null;
function epEat(k, i) {
  const w = epWeek(), m = w && w.tage[epIdx(k)].mahl[i]; if (!m || m.aus || k > dayKey(Date.now())) return;
  const had = epEaten(k, m), day = ensureDay(k), n = m.n, name = EP.titel(m.g);
  if (had) day.entries = day.entries.filter((e) => e !== had);
  else day.entries.push({ id: uid(), meal: EP_BOOK[m.wann], name, amount: 1, unit: 'Portion', kcal: Math.round(n[0]), protein: r1(n[1]), carbs: r1(n[2]), sugar: r1(n[3]), fat: r1(n[4]), fiber: r1(n[5]), salt: Math.round(n[6] * 100) / 100, plan: epSlot(m), ts: Date.now() });
  say(`${name} ${had ? 'ist wieder ausgetragen' : 'ist eingetragen'}.`);
}
/* Was der Plan für diese Mahlzeit vorsieht, als Zeile im Tagebuch. Nur heute und gestern und nur, solange dort nichts anderes steht */
function epDue(meal, k, items) {
  const t = dayKey(Date.now()); if (!epHas() || k > t || k < shiftKey(t, -1) || k < S.meals.from || items.some((e) => !e.plan)) return '';
  const w = epWeek(); if (!w) return '';
  return w.tage[epIdx(k)].mahl.map((m, i) => (EP_BOOK[m.wann] !== meal || m.aus || epEaten(k, m, true) ? '' : `<div class="ep-due">${k === t ? `<button class="food-main food-open" type="button" data-act="ep-see" data-k="${k}" data-i="${i}" aria-label="${esc(EP.titel(m.g))}: Rezept ansehen">` : '<div class="food-main">'}<span class="small muted">Geplant</span><span class="food-name">${esc(EP.titel(m.g))}</span><span class="small muted num">${fmt(m.n[0], 0)} kcal · ${fmt(m.n[1], 0)} g Eiweiß</span>${k === t ? '</button>' : '</div>'}<button class="btn sm" type="button" data-act="ep-eat" data-k="${k}" data-i="${i}" aria-label="${esc(EP.titel(m.g))} als gegessen eintragen">Gegessen</button></div>`)).join('');
}

/* ---------- Fragen ---------- */
/* Offene Fragen füllen wie der Einstieg den ganzen Bildschirm (render), Wischen geht eine Frage zurück (nav.js) */
const epAsking = () => S.view === 'essensplan' && !!S.ui.epEdit && !!epGoal();
/* Menge, wie man sie in der Küche misst: „1½ EL“, „2 Scheiben“, „1,2 kg“ */
function epAmt(k, g) {
  const z = EP_DATA.ZUT[k], half = (n) => (n % 1 ? (n > 1 ? Math.floor(n) : '') + '½' : String(n));
  if (z.r === 6 && k !== 'bruehe') { if (k === 'curryp') return '1 TL'; const el = k === 'senf' || k === 'sojas' ? 15 : 10; return g < el ? half(Math.max(1, Math.round(g / 2.5) / 2)) + ' TL' : half(Math.round((g / el) * 2) / 2) + ' EL'; }
  if (k === 'zitrone') return g < 100 ? half(Math.max(1, Math.round((g / 15) * 2) / 2)) + ' EL' : fmt(g, 0) + ' ml';
  if (z.st) { const n = Math.round((g / z.st[2]) * 2) / 2; if (n && Math.abs(g / z.st[2] - n) < 0.07) return half(n) + ' ' + (n > 1 ? z.st[1] : z.st[0]); }
  return g >= 1000 ? fmt(g / 1000, 1) + (z.e === 'ml' ? ' l' : ' kg') : fmt(g, 0) + ' ' + (z.e || 'g');
}
const epGroupOn = (E, n) => EP_GROUPS[n].every((k) => E.nicht.includes(k));
/* Einzeln gewählte Zutaten, die in keiner angetippten Gruppe stecken */
function epSingles(E) { const g = new Set(Object.keys(EP_GROUPS).filter((n) => epGroupOn(E, n)).flatMap((n) => EP_GROUPS[n])); return E.nicht.filter((k) => !g.has(k) && EP_DATA.ZUT[k]); }
const epChip = (E, k) => `<button class="chip" type="button" aria-pressed="${E.nicht.includes(k)}" data-act="ep-set" data-k="nicht" data-val="${k}">${esc(epName(k))}</button>`;
function epHits(E, q) {
  const Z = EP_DATA.ZUT; q = str(q).toLowerCase(); if (q.length < 2) return epSingles(E).map((k) => epChip(E, k)).join('');
  const l = Object.keys(Z).filter((k) => k !== 'raps' && (Z[k].n + ' ' + (Z[k].s || '')).toLowerCase().includes(q)).slice(0, 12);
  return l.length ? l.map((k) => epChip(E, k)).join('') : '<p class="small muted">Diese Zutat kommt in keinem Gericht vor.</p>';
}
const epSeg = (k, list, cur, label, cls) => `<div class="seg ${cls}" role="group" aria-label="${label}">${list.map(([v, l]) => `<button type="button" aria-pressed="${String(cur) === String(v)}" data-act="ep-set" data-k="${k}" data-val="${v}">${l}</button>`).join('')}</div>`;
const epCards = (k, list, cur, cls) => obCards(k, list, cur, cls, 'ep-set');
const EP_PAGES = {
  stil: (E) => ['Wie isst du?', 'So oft kommt es abends auf den Tisch.', epCards('stil', EP_STYLES, E.stil) + (['alles', 'wenig'].includes(E.stil) ? `<h3>Gar nicht</h3>${epCards('kein', EP_KEIN, E.kein, 'two')}` : '')],
  allergie: (E) => ['Hast du Allergien?', 'Was du hier antippst, kommt in keinem Gericht vor. Laktose und Zöliakie folgen auf der nächsten Seite.', `${epCards('allergie', EP_ALLERGY, E.allergie, 'two')}<p class="note">Eine andere Allergie, zum Beispiel gegen Kiwi oder Karotte? Die gibst du gleich bei „Was isst du nicht?“ ein.</p><p class="small muted">${ACC ? 'Deine Antworten werden mit deinem Konto gespeichert, damit der Plan auf jedem deiner Geräte stimmt.' : 'Deine Antworten bleiben auf diesem Handy.'}</p>`],
  unv: (E) => ['Verträgst du etwas nicht?', '', `${epCards('unv', EP_UNV, E.unv)}<p class="note">Nicht sicher? Lass es erst ärztlich abklären, bevor du dauerhaft etwas weglässt.</p>`],
  nicht: (E) => ['Was isst du nicht?', 'Egal ob Geschmack oder Allergie, es kommt nicht auf den Teller.', `<div class="chips">${Object.keys(EP_GROUPS).map((n) => `<button class="chip" type="button" aria-pressed="${epGroupOn(E, n)}" data-act="ep-set" data-k="gruppe" data-val="${n}">${n}</button>`).join('')}</div><label class="field">Andere Zutat<input id="ep-q" type="search" autocomplete="off" enterkeyhint="done" placeholder="z. B. Kiwi" value="${esc(S.ui.epEdit.q || '')}" data-bind="ep" data-f="q"></label><div class="chips" id="ep-hits" aria-live="polite">${epHits(E, S.ui.epEdit.q)}</div>`],
  mahl: (E) => ['Wie viele Mahlzeiten am Tag?', '', `${epSeg('mahl', [['3', '3'], ['4', '4'], ['5', '5'], ['ohne', 'Ohne Frühstück']], E.mahl, 'Mahlzeiten am Tag', 'ep-four')}${E.mahl === '5' && epGoal().kcal < 1700 ? `<p class="note">Bei ${fmt(epGoal().kcal, 0)} kcal am Tag fallen 5 Mahlzeiten ziemlich klein aus.</p>` : ''}<h3>Was isst du mittags?</h3>${epCards('mittag', EP_LUNCH.filter((x) => x.id !== 'rest' || !EP.ohneReste(E)), E.mittag)}${EP.ohneReste(E) ? '<p class="note">Der Rest vom Vorabend fehlt hier: Aufgewärmtes Fleisch und aufgewärmter Fisch gelten bei Histamin als ungünstig.</p>' : ''}`],
  kochen: (E) => ['Wie kochst du abends?', '', `${epSeg('zeit', [[25, 'Bis 25 Min.'], [45, 'Bis 45 Min.'], [0, 'Egal']], E.zeit, 'Zeit zum Kochen', 'three')}<h3>Für wie viele?</h3><div class="qty"><button class="icon-btn" type="button" data-act="ep-set" data-k="pers" data-val="-1" aria-label="Weniger" ${E.pers <= 1 ? 'disabled' : ''}>${ICON.minus}</button><span class="num" aria-live="polite">${E.pers === 1 ? 'Nur für mich' : `Für ${E.pers} Personen`}</span><button class="icon-btn" type="button" data-act="ep-set" data-k="pers" data-val="1" aria-label="Mehr" ${E.pers >= 6 ? 'disabled' : ''}>${ICON.plus}</button></div><h3>Eiweißpulver</h3>${epCards('pulver', [{ id: true, label: 'Ist okay', hint: 'Dann kommt ab und zu ein Shake in den Plan.' }], E.pulver)}`]
};
function epSet(k, v) {
  const E = S.ui.epEdit.E, flip = (l) => (l.includes(v) ? l.filter((x) => x !== v) : l.concat(v));
  if (['kein', 'allergie', 'unv', 'nicht'].includes(k)) E[k] = flip(E[k]);
  else if (k === 'gruppe') { const l = EP_GROUPS[v]; E.nicht = epGroupOn(E, v) ? E.nicht.filter((x) => !l.includes(x)) : [...new Set(E.nicht.concat(l))]; }
  else if (k === 'pers') E.pers = Math.min(6, Math.max(1, E.pers + Number(v))); else if (k === 'zeit') E.zeit = Number(v); else if (k === 'pulver') E.pulver = !E.pulver; else E[k] = v;
  if (EP.ohneReste(E) && E.mittag === 'rest') E.mittag = 'frisch';
}
function epAskView() {
  const u = S.ui.epEdit, E = u.E, k = EP_STEPS[u.step], n = EP_STEPS.length, last = u.step === n - 1, [title, sub, body] = EP_PAGES[k](E), none = !u.one && Array.isArray(E[k]) && !E[k].length;
  return `<div class="ob ep-ask"><div class="ob-top"><button class="icon-btn" type="button" data-act="ep-back" aria-label="Zurück">${svgI('back', 20)}</button>
      ${u.one ? '<span class="grow"></span>' : `<div class="ob-bar" role="progressbar" aria-label="Frage ${u.step + 1} von ${n}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${u.step + 1}"><i style="width:${Math.round(((u.step + 1) / n) * 100)}%"></i></div>`}
      <button class="link" type="button" data-act="ep-quit">Abbrechen</button></div>
    <div class="ob-body">${obTitle(title, sub)}${body}</div>
    <div class="ob-foot"><button class="btn primary big" type="button" data-act="ep-next">${u.one ? 'Übernehmen' : last ? 'Plan erstellen' : none ? 'Nein, weiter' : 'Weiter'}</button></div></div>`;
}

/* ---------- Seite „Essensplan“ ---------- */
/* Was gerade aufgeklappt ist. Wird nicht gespeichert */
const epUi = () => S.ui.ep || (S.ui.ep = { tab: 'tag', day: '', open: null, swap: null, page: 0, ing: null, pot: true });
const epShut = () => Object.assign(epUi(), { open: null, swap: null, page: 0, ing: null, pot: true });
/* Heute und die sechs Tage danach. Danach fängt die Woche von vorn an */
const epDays = () => Array.from({ length: 7 }, (_, i) => shiftKey(dayKey(Date.now()), i));
const epDay = () => { const l = epDays(); return l.includes(epUi().day) ? epUi().day : l[0]; };
const epBtn = (act, label, attrs, cls) => `<button class="${cls || 'btn'}" type="button" data-act="${act}" ${attrs || ''}>${label}</button>`;
const epGoalRow = (text) => `<div class="ep-goal"><p class="small muted">${text}</p>${S.ui.goalEdit ? '' : epBtn('goal-edit', 'Ziel anpassen', '', 'link')}</div>`;
function viewMealPlan() {
  const Z = epGoal(), ui = epUi(), form = S.ui.goalEdit ? viewGoals() : '', worry = `<p class="small center">${termBtn('essen', 'Sorgen rund ums Essen?')}</p>`;
  if (noCalc()) return `<section class="panel"><h3>Hier gibt es gerade keinen Essensplan</h3><p class="small muted">${noGoalNote()}</p></section>${worry}`;
  if (!Z) return form || `${flash()}<section class="panel"><h3>Zuerst dein Ziel</h3><p>Der Essensplan richtet sich nach deinem Kalorienziel. Das hast du noch nicht berechnet.</p>${epBtn('goal-edit', 'Ziel berechnen', '', 'btn primary big')}</section>`;
  if (S.ui.epEdit) return epAskView();
  if (!epHas()) return `${flash()}<section class="panel"><h3>Eine Woche Essen, die zu deinem Ziel passt</h3>
      <p>Sechs kurze Fragen, zum Beispiel zu Allergien und zu dem, was du nicht magst. Danach hast du für jeden Tag Rezepte mit Mengen und eine Einkaufsliste.</p>
      ${facts([['Kalorien am Tag', `${fmt(Z.kcal, 0)} kcal`], ['Eiweiß am Tag', `${fmt(Z.protein, 0)} g`]])}
      ${epGoalRow('Das ist dein Tagesziel aus der App. Änderst du es, ziehen die Mengen im Plan mit.')}</section>
    ${form || epBtn('ep-start', 'Los geht’s', '', 'btn primary big')}${worry}`;
  if (S.meals.v > EP_V) return '<section class="panel"><h3>Bitte lade die App neu</h3><p>Dein Essensplan kommt aus einer neueren Fassung der App. Schließ die App ganz und öffne sie wieder.</p></section>';
  const w = epWeek(), E = S.meals.ask, undo = S.ui.epUndo;
  return `<div class="seg three" role="group" aria-label="Ansicht">${[['tag', 'Tag'], ['woche', 'Woche'], ['einkauf', 'Einkaufen']].map(([v, l]) => epBtn('ep-tab', l, `data-val="${v}" aria-pressed="${ui.tab === v}"`, ' ')).join('')}</div>
    ${flash()}${undo ? `<p class="undo-row small" role="status"><span>${esc(undo.text)}</span>${undo.was ? epBtn('ep-undo', 'Rückgängig', '', 'link') : ''}</p>` : ''}${form}
    ${ui.tab === 'angaben' ? epAnswers(E) : !w ? epNone(E) : { tag: epDayHtml, woche: epWeekHtml, einkauf: epShopHtml }[ui.tab](w)}${epFoot(E)}`;
}
function epDayHtml(w) {
  const l = epDays(), k = epDay(), t = w.tage[epIdx(k)], n = t.n, g = goals(), old = Math.round((keyToDate(l[0]) - keyToDate(S.meals.from || l[0])) / DAY);
  return `<div class="day-chips ep-days" role="group" aria-label="Tag">${l.map((x, i) => epBtn('ep-day', i ? weekday(keyToDate(x).getTime()) : 'Heute', `data-k="${x}" aria-pressed="${x === k}" aria-label="${i ? EP_DAYS[epIdx(x)] : 'Heute'}"`, ' ')).join('')}</div>
    ${old >= 7 && k === l[0] ? `<p class="undo-row small"><span>Deine Woche läuft seit ${old} Tagen. Lust auf neue Gerichte?</span>${epBtn('ep-other', 'Neue Woche', '', 'link')}</p>` : ''}
    <section class="panel ep-sum"><p class="ep-big"><b class="num">${fmt(n[0], 0)}</b> <span class="muted num">von ${fmt(g.kcal, 0)} kcal</span></p>
      ${macroBars({ protein: n[1], carbs: n[2], fat: n[4] }, g)}
      ${epGoalRow('Die Mengen richten sich nach deinem Tagesziel.')}</section>
    ${epHints(w)}${t.mahl.map((m, i) => epCard(w, k, m, i)).join('')}
    ${epLinks()}`;
}
const epRow = (act, label, attrs, icon) => `<button class="row-link" type="button" data-act="${act}" ${attrs}>${svgI(icon, 24)}<strong>${label}</strong>${svgI('chev', 16)}</button>`;
const epLinks = () => `<section class="panel links">${epRow('ep-tab', 'Deine Angaben', 'data-val="angaben"', 'pen')}${epRow('ep-other', 'Andere Woche planen', '', 'swap')}</section>`;
/* Was der Plan mit diesen Angaben oder diesem Ziel nicht schafft, sagt er offen */
function epHints(w) {
  const E = w.E, Z = w.Z, avg = (i) => w.tage.reduce((s, t) => s + t.n[i], 0) / 7, kcal = avg(0), p = avg(1), fat = avg(4), l = [];
  if (Math.abs(kcal / Z.kcal - 1) > 0.05) l.push(`<b>Dein Kalorienziel erreicht der Plan nicht ganz.</b> Er kommt im Schnitt auf ${fmt(kcal, 0)} von ${fmt(Z.kcal, 0)} kcal.${kcal < Z.kcal && E.mahl !== '5' ? ' Mit 5 Mahlzeiten am Tag kommt er näher heran.' : ''}`);
  if (p < Z.protein * 0.93) l.push(`<b>Eiweiß wird knapp.</b> Der Plan kommt im Schnitt auf ${fmt(p, 0)} von ${fmt(Z.protein, 0)} g.${E.pulver ? '' : ` Ein Eiweißpulver, das du verträgst, zum Beispiel aus ${E.nicht.includes('kicher') ? 'Reis' : 'Erbsen'}, kann die Lücke schließen.`}${E.allergie.length > 1 ? ' Bei mehreren Allergien lohnt sich eine Ernährungsberatung.' : ''}`);
  if (Z.fat && Math.abs(fat / Z.fat - 1) > 0.25) l.push(`<b>Beim Fett liegt der Plan daneben.</b> Es sind im Schnitt ${fmt(fat, 0)} statt ${fmt(Z.fat, 0)} g.`);
  const tofu = w.tage.reduce((x, t) => x + t.mahl.reduce((y, m) => y + m.z.reduce((v, [k, g]) => v + (k === 'tofu' ? g : 0), 0), 0), 0) / 7;
  if (E.stil === 'vegan' && !E.pulver && tofu > 250) l.push(`<b>Viel Tofu.</b> Für ${fmt(Z.protein, 0)} g Eiweiß sind es im Schnitt ${fmt(Math.round(tofu / 10) * 10, 0)} g am Tag. Leichter wird es, wenn du unter „Deine Angaben“ Eiweißpulver erlaubst.`);
  if (w.R.laenger) l.push('<b>Wenige schnelle Gerichte.</b> Mit deinen Angaben sind deshalb auch längere dabei.');
  return l.map((x) => `<p class="ep-hint small">${x}</p>`).join('');
}
function epCard(w, k, m, i) {
  const ui = epUi(), E = w.E, R = w.R, d = epIdx(k), g = m.g, head = (info) => `<span class="ep-when"><b>${EP_MEAL[m.wann]}</b><span>${info}</span></span>`;
  if (m.aus) return `<article class="panel ep-meal"><div class="ep-open">${head('auswärts')}<strong>Rund ${fmt(Math.round(m.n[0] / 50) * 50, 0)} kcal und ${fmt(m.n[1], 0)} g Eiweiß</strong><span class="small muted">Gut passt etwas mit ${{ vegan: 'Tofu oder Hülsenfrüchten', veg: 'Ei, Käse oder Hülsenfrüchten', pesc: 'Fisch oder Hülsenfrüchten' }[E.stil] || 'magerem Fleisch, Fisch oder Hülsenfrüchten'} und viel Gemüse.${E.allergie.length ? ' Frag nach, was drin ist.' : ''}</span></div></article>`;
  const today = k === dayKey(Date.now()), rest = m.wann === 'M' && E.mittag === 'rest', first = rest && k === S.meals.from, open = ui.open === i, title = esc(EP.titel(g)), p = EP.platz(w, d, m), eaten = today && !!epEaten(k, m);
  const two = m.wann === 'A' && E.mittag === 'rest', pots = m.wann === 'A' ? E.pers + (two ? 1 : 0) : 1, x = ui.pot ? pots : 1, like = E.lieb.includes(g.r.id);
  const info = first ? 'heute frisch' : rest ? `Rest von ${EP_DAYS[(d + 6) % 7]}` : two ? 'für morgen mitkochen' : '', warn = g.ks.filter(Boolean).map((y) => [y, EP.pruefen(y, R)]).filter((y) => y[1].length), has = EP.drin(g, R);
  const row = ([q, amt]) => { const at = g.ks.indexOf(q), on = ui.ing === q, other = on ? EP.ersatz(w, g, at) : [], inner = `<span>${esc(EP.zname(q, R))}</span><span class="num">${epAmt(q, amt * x)}</span>`;
    return `<li>${/^(raps|olivoel|curryp)$/.test(q) ? `<div class="ep-ing">${inner}</div>` : `<button class="ep-ing" type="button" data-act="ep-ing" data-k="${q}" aria-expanded="${on}">${inner}${svgI('chev', 14)}</button>`}${on ? `<div class="ep-other">${other.length ? `<p class="small muted">Nur hier ersetzen:</p><div class="chips">${other.map((y) => epBtn('ep-use', esc(epName(y)), `data-i="${at}" data-k="${y}"`, 'chip')).join('')}</div><p class="small muted">Oder überall:</p>` : ''}<div class="chips">${epBtn('ep-never', 'Esse ich nie', `data-k="${q}"`, 'chip')}</div></div>` : ''}</li>`; };
  return `<article class="panel ep-meal"><button class="ep-open" type="button" data-act="ep-card" data-i="${i}" aria-expanded="${open}">${head(info)}<strong>${title}</strong><span class="ep-vals small muted num">${fmt(m.n[0], 0)} kcal · ${fmt(m.n[1], 0)} g Eiweiß · ${rest && !first ? 'aufwärmen' : `${g.r.t} Min.`}${svgI('chev', 16)}</span></button>
    ${open ? `<div class="ep-in">${pots > 1 ? `<div class="seg" role="group" aria-label="Menge">${epBtn('ep-pot', `${pots} Portionen`, `data-val="1" aria-pressed="${ui.pot}"`, ' ')}${epBtn('ep-pot', 'Deine Portion', `data-val="0" aria-pressed="${!ui.pot}"`, ' ')}</div>` : ''}
      <ul class="ep-list">${m.z.map(row).join('')}</ul>
      ${rest ? `<p class="note">${first ? 'Dein erster Tag, da gibt es noch keinen Rest. Koch es heute frisch.' : 'Am Vorabend mitgekocht, kühl gestellt und mittags gut durchgewärmt.'}</p>` : g.r.m === 'K' ? '<p class="note">Am Abend vorher machen, gleich kühl stellen und gekühlt mitnehmen.</p>' : ''}
      <ol class="ep-steps">${EP.schritte(g).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      ${warn.length ? `<p class="ep-hint small"><b>Packung prüfen:</b> ${warn.map(([y, l]) => esc(`${EP.zname(y, R)} ohne ${EP.reihe(l)}`)).join(', ')}.</p>` : ''}
      <p class="small muted">${has.length ? 'Enthält: ' + has.join(', ') : 'Enthält keins der 14 Hauptallergene, wenn die Packung nichts anderes sagt.'}</p>
      <div class="btn-row">${epBtn('ep-like', like ? 'Kommt öfter' : 'Gern öfter', `aria-pressed="${like}"`, 'btn sm')}${epBtn('ep-nope', 'Mag ich nicht', '', 'btn sm')}</div></div>` : ''}
    ${ui.swap === i ? `<div class="ep-swap"><p class="small muted">${rest ? `Das ändert auch das Abendessen von ${EP_DAYS[p.d]}.` : 'Was isst du stattdessen?'}</p><div class="swap">${epSuggest(w, p, ui.page).map((v) => `<button class="swap-item" type="button" data-act="ep-take" data-id="${esc(v.g.id)}"><span>${esc(EP.titel(v.g))}</span><small class="num">${v.m ? `${fmt(v.m.n[0], 0)} kcal · ${fmt(v.m.n[1], 0)} g Eiweiß · ` : ''}${v.g.r.t} Min.</small></button>`).join('') || '<p class="small">Mit deinen Angaben gibt es hier nichts anderes.</p>'}</div><div class="add-foot">${epBtn('ep-more', 'Andere zeigen', '', 'link')}${epBtn('ep-swap', 'Abbrechen', `data-i="${i}"`, 'link')}</div></div>`
    : `<div class="ep-btns">${epBtn('ep-swap', 'Tauschen', `data-i="${i}" aria-label="${title} tauschen"`)}${today ? epBtn('ep-eat', eaten ? `${svgI('check', 18)}Eingetragen` : 'Gegessen', `data-k="${k}" data-i="${i}" aria-pressed="${eaten}"`) : ''}</div>`}</article>`;
}
/* Die Vorschläge zum Tauschen brauchen einen Moment, deshalb nicht bei jedem Neuaufbau rechnen */
function epSuggest(w, p, page) { const key = [epMemo.key, p.d, p.wann, p.nr, page].join('|'); if (epSug.key !== key) epSug = { key, l: EP.vorschlaege(w, p, 3, page) }; return epSug.l; }
const epWeekHtml = (w) => epHints(w) + epDays().map((k, n) => `<button class="panel ep-wday" type="button" data-act="ep-day" data-k="${k}" data-go="1"><strong>${n ? EP_DAYS[epIdx(k)] : 'Heute'}</strong>${w.tage[epIdx(k)].mahl.map((m) => `<span class="ep-line"><small class="muted">${EP_MEAL[m.wann]}</small><span>${m.aus ? 'Auswärts' : esc(EP.titel(m.g))}</span></span>`).join('')}</button>`).join('') + epLinks();
/* Einkaufsliste. Der Haken merkt sich die Menge: Braucht der Plan später deutlich mehr davon, geht er wieder auf */
function epShopHtml(w) {
  const l = EP.einkauf(w), got = S.meals.got || {}, Z = EP_DATA.ZUT, R = w.R, need = (k, g) => (Z[k].st ? Math.ceil(g / Z[k].st[2] - 0.05) * Z[k].st[2] : g < 100 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 25) * 25), pack = (k) => { const p = EP.pruefen(k, R); return p.length ? `ohne ${EP.reihe(p)}` : ''; };
  return `<p class="small muted">Für 7 Tage${w.E.pers > 1 ? `, abends für ${w.E.pers} Personen` : ''}. Tauschst du etwas oder ändert sich dein Ziel, ändert sich auch die Liste.</p>
    <section class="panel">${EP_DATA.REGAL.slice(0, 6).map((r, i) => (l[i].length ? `<div><p class="week-label">${r}</p>${l[i].sort((a, b) => Z[a[0]].n.localeCompare(Z[b[0]].n, 'de')).map(([k, g]) => { const n = need(k, g); return `<label class="ep-tick"><input type="checkbox" data-bind="ep" data-f="got" data-k="${k}" data-g="${n}" ${got[k] >= n * 0.85 ? 'checked' : ''}><span>${esc(EP.zname(k, R))}${pack(k) ? `<small>${pack(k)}, Packung prüfen</small>` : ''}</span><span class="num">${epAmt(k, n)}</span></label>`; }).join('')}</div>` : '')).join('')}
    ${Object.keys(got).length ? epBtn('ep-clear', 'Alle Haken wegnehmen', '', 'link') : ''}</section>
    <p class="note">Aus dem Vorrat: ${esc(EP.reihe(l[6].map(([k]) => EP.zname(k, R) + (pack(k) ? ` (${pack(k)})` : '')).concat('Salz', 'Gewürze', 'Kräuter')))}.</p>`;
}
function epAnswers(E) {
  const one = (l, id) => (l.find((x) => x.id === id) || {}).label || '', many = (l, ids, no) => l.filter((x) => ids.includes(x.id)).map((x) => x.label).join(', ') || no;
  const rows = [['So isst du', [one(EP_STYLES, E.stil), many(EP_KEIN, E.kein, '')].filter(Boolean).join(', ')], ['Allergien', many(EP_ALLERGY, E.allergie, 'Keine')], ['Unverträglichkeiten', many(EP_UNV, E.unv, 'Keine')], ['Das isst du nicht', Object.keys(EP_GROUPS).filter((n) => epGroupOn(E, n)).concat(epSingles(E).map(epName)).join(', ') || 'Nichts angegeben'], ['Mahlzeiten', `${E.mahl === 'ohne' ? 'Ohne Frühstück' : `${E.mahl} am Tag`}, mittags: ${one(EP_LUNCH, E.mittag)}`], ['Kochen', `${E.zeit ? `Bis ${E.zeit} Minuten` : 'Zeit egal'}, ${E.pers > 1 ? `für ${E.pers} Personen` : 'nur für dich'}${E.pulver ? ', Eiweißpulver okay' : ''}`]];
  return `<h2 class="ep-h">Deine Angaben</h2><section class="panel links">${rows.map(([l, v], i) => `<button class="row-link ep-ans" type="button" data-act="ep-ask" data-i="${i}"><span><strong>${l}</strong><small>${esc(v)}</small></span>${svgI('chev', 16)}</button>`).join('')}</section>
    ${E.nie.length ? `<section class="panel"><h3>Nicht mehr vorschlagen</h3><div class="chips">${E.nie.map((x, i) => epBtn('ep-again', `${esc(x.t)} ×`, `data-i="${i}" aria-label="${esc(x.t)} wieder vorschlagen"`, 'chip')).join('')}</div></section>` : ''}
    ${S.ui.confirm && S.ui.confirm.kind === 'ep-del' ? `<div class="confirm"><strong>Essensplan löschen?</strong><p class="small">Deine Antworten und die Woche sind dann weg. Was du gegessen hast, bleibt im Tagebuch.</p><div class="btn-row">${epBtn('ep-del', 'Löschen', '', 'btn danger solid')}${epBtn('confirm-cancel', 'Abbrechen')}</div></div>` : epBtn('ep-del-ask', 'Essensplan löschen', '', 'btn ghost danger')}`;
}
/* Mit diesen Angaben gibt es zu wenige Gerichte: lieber kein Plan als einer mit etwas Verbotenem. Schlägt vor, was sich lockern ließe, aber nur bei „Was isst du nicht?“ */
function epNone(E) {
  const free = (l) => !EP.fehlt(Object.assign({}, E, { nicht: E.nicht.filter((k) => !l.includes(k)) })).length, l = Object.keys(EP_GROUPS).filter((n) => epGroupOn(E, n)).map((n) => [n, EP_GROUPS[n]]).concat(epSingles(E).map((k) => [epName(k), [k]])).filter((x) => free(x[1]));
  return `<section class="panel"><h3>Dafür reichen die Rezepte noch nicht</h3><p>Mit deinen Angaben gibt es zu wenige ${EP.reihe(EP.fehlt(E)) || 'Gerichte'}. Damit nichts auf dem Teller landet, das du nicht essen darfst, gibt es hier lieber keinen Plan.</p>
    ${l.length ? `<p class="small muted">Nur Geschmackssache und keine Allergie? Damit würde es klappen:</p><div class="chips">${l.map(([n, x]) => epBtn('ep-allow', `${esc(n)} erlauben`, `data-val="${x.join('.')}"`, 'chip')).join('')}</div>` : ''}${epBtn('ep-tab', 'Angaben ansehen', 'data-val="angaben"', 'btn primary')}</section>`;
}
function epFoot(E) {
  const l = [], no = (x) => E.unv.includes(x);
  if (E.allergie.length || no('gluten')) l.push('Lies bei Allergien und Zöliakie immer die Zutatenliste, auch bei bekannten Produkten. Den Hinweis „Kann Spuren enthalten“ kennt der Plan nicht.');
  if (no('histamin')) l.push('Histamin verträgt jeder anders, einen sicheren Labortest gibt es nicht. Teste mit Arzt oder Ernährungsberatung, was bei dir geht, und lass nicht auf Dauer alles weg. Die Auswahl folgt dem Merkblatt des Klinikums rechts der Isar in München.');
  if (no('fruktose')) l.push('Ganz ohne Obst und Gemüse ist bei Fruktose selten nötig. Finde mit einer Ernährungsberatung heraus, wie viel du verträgst.');
  if (no('gluten') || E.allergie.includes('G')) l.push('Glutenfrei gekennzeichneten Hafer vertragen die meisten mit Zöliakie. Fang klein an und besprich es ärztlich.');
  if (E.stil === 'vegan') l.push('Vegan brauchst du dauerhaft Vitamin B12 als Präparat.'); if (E.stil === 'veg') l.push('Käse entsteht oft mit Lab vom Kalb. Wenn du das meidest, achte auf „mikrobielles Lab“.');
  l.push('Für gesunde Erwachsene. Bei einer Krankheit gehört ein Plan in die Hände von Arzt oder Ernährungsberatung.', 'Nährwerte: Bundeslebensmittelschlüssel, Max Rubner-Institut, CC BY 4.0. Die Rezepte sind selbst geschrieben und bisher gerechnet, nicht gekocht.');
  return `<div class="ep-foot small muted">${l.map((x) => `<p>${x}</p>`).join('')}</div><p class="small center">${termBtn('essen', 'Sorgen rund ums Essen?')}</p>`;
}

/* ---------- Knöpfe ---------- */
/* Meldung oben auf der Seite, mit dem Stand von vorher für „Rückgängig“ */
function epTold(text, was) { S.ui.epUndo = { text, was }; epShut(); save(); render(); pageTo(0); }
/* Zutat oder Gericht soll nie wieder kommen. Bleibt dann zu wenig übrig, ändert sich nichts */
function epBan(E, done, sorry) {
  const was = JSON.stringify(S.meals), w = epDraft(), n = w ? EP.anpassen(w, E) : null;
  if (n === null) { epTold(sorry, ''); return; }
  epKeep(w); epTold(done(n), was);
}
function epAct(a, ds) {
  const ui = epUi(), u = S.ui.epEdit, i = Number(ds.i), undo = S.ui.epUndo; if (a !== 'ep-undo') S.ui.epUndo = null;
  const card = () => { const w = epDraft(), d = epIdx(epDay()), m = w && w.tage[d].mahl[a === 'ep-take' ? ui.swap : ui.open]; return m && !m.aus ? { w, m, p: EP.platz(w, d, m) } : null; };
  const top = () => { render(); pageTo(0); focusTop(); };
  if (a === 'ep-go') { epShut(); Object.assign(ui, { tab: 'tag', day: '' }); go('essensplan'); return; }
  if (a === 'ep-see') { epShut(); Object.assign(ui, { tab: 'tag', day: ds.k, open: i }); go('essensplan'); scrollToOpen('.ep-in'); return; }
  if (a === 'ep-eat') { epEat(ds.k, i); save(); render(); lockTaps(); return; }
  /* Fragen */
  if (a === 'ep-start') { S.ui.epEdit = { E: clone(EP_FRESH), step: 0 }; top(); return; }
  if (a === 'ep-ask') { S.ui.epEdit = { E: Object.assign(clone(EP_FRESH), clone(S.meals.ask)), step: i, one: true }; top(); return; }
  if (u) {
    if (a === 'ep-set') { epSet(ds.k, ds.val); render(); return; }
    if (a === 'ep-quit' || (a === 'ep-back' && (u.one || !u.step))) { S.ui.epEdit = null; top(); return; }
    if (a === 'ep-back') { u.step--; u.q = ''; top(); return; }
    if (a === 'ep-next') { u.q = ''; if (u.one || u.step === EP_STEPS.length - 1) { const had = epHas() && S.meals.week; S.ui.epEdit = null; epApply(u.E); epShut(); if (!u.one || !had || !S.meals.week) ui.tab = 'tag'; save(); } else u.step++; top(); return; }
  }
  if (!epHas()) return;
  const m = S.meals, E = m.ask;
  switch (a) {
    case 'ep-tab': epShut(); ui.tab = ds.val; S.ui.confirm = null; render(); pageTo(0); break;
    case 'ep-day': epShut(); ui.day = ds.k; ui.tab = 'tag'; render(); if (ds.go) { pageTo(0); focusTop(); } break;
    case 'ep-card': { const on = ui.open !== i; epShut(); if (on) ui.open = i; render(); break; }
    case 'ep-pot': ui.pot = ds.val === '1'; render(); break;
    case 'ep-ing': ui.ing = ui.ing === ds.k ? null : ds.k; render(); break;
    case 'ep-swap': { const on = ui.swap !== i; epShut(); if (on) ui.swap = i; render(); if (on) scrollToOpen('.ep-swap'); break; }
    case 'ep-more': ui.page++; render(); break;
    case 'ep-take': { const c = card(), g = EP.ausId(ds.id); if (!c || !g) break; EP.setze(c.w, c.p, g); epKeep(c.w); epShut(); save(); render(); break; }
    case 'ep-use': { const c = card(); if (!c) break; EP.setze(c.w, c.p, EP.mitZutat(EP.gericht(c.w, c.p), i, ds.k)); epKeep(c.w); ui.ing = null; save(); render(); break; }
    case 'ep-never': { const name = epName(ds.k); epBan(Object.assign({}, E, { nicht: E.nicht.concat(ds.k) }), (n) => `${EP.gross(name)} kommt nicht mehr vor. ${nOf(n, 'Gericht ist', 'Gerichte sind')} ausgetauscht.`, `Ohne ${name} bleiben zu wenige Gerichte. Deshalb bleibt es drin, tausch das Gericht lieber einzeln.`); break; }
    case 'ep-nope': { const c = card(); if (!c) break; const g = c.m.g; epBan(Object.assign({}, E, { nie: E.nie.concat({ r: g.r.id, t: EP.titel(g) }), lieb: E.lieb.filter((x) => x !== g.r.id) }), () => 'Das kommt nicht mehr. Zurückholen kannst du es unter „Deine Angaben“.', 'Dann bleiben zu wenige Gerichte. Deshalb bleibt es im Plan, tausch es lieber einzeln.'); break; }
    case 'ep-like': { const c = card(); if (!c) break; const r = c.m.g.r.id; E.lieb = E.lieb.includes(r) ? E.lieb.filter((x) => x !== r) : E.lieb.concat(r); save(); render(); break; }
    case 'ep-again': E.nie = E.nie.filter((_, j) => j !== i); save(); render(); break;
    case 'ep-allow': { const l = str(ds.val).split('.'); epApply(Object.assign({}, E, { nicht: E.nicht.filter((k) => !l.includes(k)) })); save(); top(); break; }
    case 'ep-other': { const was = JSON.stringify(m); epMake(E, (m.start || 0) + 1); ui.day = ''; epTold('Das ist deine neue Woche.', was); break; }
    case 'ep-undo': if (undo && undo.was) { S.meals = JSON.parse(undo.was); S.ui.epUndo = null; epFollow(); epShut(); save(); render(); pageTo(0); } break;
    case 'ep-clear': m.got = {}; save(); render(); break;
    case 'ep-del-ask': S.ui.confirm = { kind: 'ep-del' }; render(); showErr('.confirm'); break;
    case 'ep-del': S.meals = { off: Date.now() }; S.ui.confirm = null; S.ui.ep = null; S.ui.flash = 'Dein Essensplan ist gelöscht.'; save(); top(); break;
  }
}
/* Suchfeld und Haken der Einkaufsliste */
function epBind(f, v, ds) {
  if (f === 'q') { const u = S.ui.epEdit, o = document.getElementById('ep-hits'); if (u) u.q = v; if (u && o) o.innerHTML = epHits(u.E, v); return; }
  if (!epHas()) return; const got = Object.assign({}, S.meals.got); if (v) got[ds.k] = Number(ds.g); else delete got[ds.k]; S.meals.got = got; save(); render();
}
