'use strict';

/* ---------- Muskelbild: Figur von vorn und hinten, trainierte Muskeln leuchten ---------- */
// Selbst gezeichnet, keine fremden Bildrechte. Die Muskel-Ids stammen aus MUSCLES (load.js).

// Welche Muskeln ein Trainingstag trifft: 'hi' = Schwerpunkt, 'mid' = arbeitet mit.
// Schwerpunkt ist jeder Hauptmuskel einer Übung (Anteil 1). Gibt es keinen (z. B. Laufen), zählen die am stärksten belasteten.
function dayMuscles(day) {
  const d = dayDemand(day), max = Math.max(0, ...Object.values(d)), out = {};
  const main = new Set(day.exercises.flatMap((ex) => Object.entries(loadOf(ex.name)).filter(([, f]) => f >= 1).map(([m]) => m)));
  if (max) Object.keys(d).forEach((m) => { if (main.size ? main.has(m) : d[m] >= max * 0.5) out[m] = 'hi'; else if (d[m] >= max * 0.25) out[m] = 'mid'; });
  return out;
}
function figure(levels, back) {
  const c = (m) => `class="${levels[m] ? 'm-' + levels[m] : 'm-off'}"`;
  const e = (m, x, y, rx, ry, rot) => [[x, rot || 0], [60 - x, -(rot || 0)]].map(([a, r]) => `<ellipse ${c(m)} cx="${a}" cy="${y}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${a} ${y})"` : ''}/>`).join('');
  const pa = (m, d) => `<path ${c(m)} d="${d}"/><path ${c(m)} d="${d}" transform="matrix(-1 0 0 1 60 0)"/>`;
  const base = `<circle ${c('')} cx="30" cy="8.5" r="6.5"/><rect ${c('')} x="27" y="14" width="6" height="7" rx="2"/>`
    + e(back ? 'hinten' : 'schultern', 15, 28, 5.2, 6.2, 18) + e(back ? 'trizeps' : 'bizeps', 11.2, 41.5, 3.7, 8, 8) + e('', 8, 58, 3, 9, 8) + e('', 22, 126.5, 4.2, 2.2);
  const front = () => pa('brust', 'M29.3 23.5H23q-4.5.5-4.5 6.5 1 6.500 6 6.500 4 0 4.800-2.500z') + pa('core', 'M29.3 38h-4.800q-1 0-1 1.500v17q2 3 5.800 3z')
    + pa('core', 'M22 38.500l-2.500-2 1.500 12-1.500 10 2.500 1z') + pa('', 'M29.3 61.500l-10-2-1.300 7 5 3.500h6.300z') + e('quads', 23.2, 85, 5.8, 16, 2) + e('', 22.8, 113, 3.9, 11, 1);
  const rear = () => pa('ruecken', 'M29.3 19.500L20.500 24l8.800 12z') + pa('ruecken', 'M19.500 27.500l9 11v15q-6-3-8-12z') + pa('', 'M28.800 55l-7.500-5-1 9 8.500 1z')
    + e('po', 24.3, 67, 5.7, 6.5) + e('hams', 23.2, 88, 5.5, 14, 2) + e('waden', 22.8, 113, 4.5, 11, 1);
  return `<svg aria-hidden="true" viewBox="0 0 60 130">${base}${back ? rear() : front()}</svg>`;
}
function muscleFigure(day) {
  const lv = dayMuscles(day), names = (l) => MUSCLES.filter((m) => lv[m.id] === l).map((m) => m.label).join(', ');
  if (!Object.keys(lv).length) return '';
  const hi = names('hi'), mid = names('mid');
  return `<div class="figure" role="img" aria-label="${esc(`Schwerpunkt: ${hi}${mid ? `. Arbeitet mit: ${mid}` : ''}`)}">${figure(lv, false)}${figure(lv, true)}</div>`;
}
