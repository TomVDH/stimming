// Krakatoa: the giant ash column (stimming-wps7). It is the shared Explosion's "giant" kind in a box of its own, some 12 km wide and 14 km tall.
// It takes over at the great blast, tears the clouds open, spreads over the sky, and ends after some minutes.
import { SCAR } from './land.js';
import { giantVent, GIANT_TIME } from '../shared/explosion.js';
import { EXPLOSION_KINDS, kindValues } from '../shared/explosion-fx.js';

const CELL = 190, CELLS = [64, 72, 64], FLOOR = 700, UNIT = 140, KIND = kindValues('giant');
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What makePlume() takes. The box stands a little downwind; its floor lies under the hollow. A short unit gives the young column small billows. */
export const GIANT = {
  pace: EXPLOSION_KINDS.giant.pace, free: true,
  // The lid counts in units, so it grows as the unit shrinks.
  // No steam: white cloud stays bright after the ash has thinned.
  values: { ...KIND, ceiling: KIND.ceiling * CELL / UNIT, moist: 0 },
  gas: { cells: CELLS, cell: CELL, unit: UNIT, boxMin: [-CELLS[0] * CELL * 0.55, FLOOR, -CELLS[2] * CELL / 2], steps: 80, ceiling: undefined, drain: { lo: 13500, hi: 14400, rate: 0.2 } },
};
/** When the ash is thinned out of the box, and when the normal ash works again, in seconds after the great blast. */
export const THIN = GIANT_TIME - 10, OVER = GIANT_TIME + 130;
const DOWN = [Math.cos(SCAR), Math.sin(SCAR)], NONE = { radius: 1, length: 0, speed: 0, heat: 0, smoke: 0 };

/** Drives both jets t seconds after the great blast. fresh is how hard a new blast pushes, 0 to 1. */
export function giantDrive(plume, t, vent, fresh) {
  const j = giantVent(1, t, CELL), more = 1 + 0.35 * fresh;
  plume.jet(0, [vent[0] + DOWN[0] * 180, vent[1] - 260, vent[2] + DOWN[1] * 180], [0.08 * Math.sin(t * 0.7), 1, 0.08 * Math.cos(t * 0.5)], fresh > 0 || t < GIANT_TIME ? { ...j, speed: Math.max(j.speed, 150 * fresh) * more, heat: Math.max(j.heat, 6 * fresh), smoke: Math.max(j.smoke, 2.5 * fresh), radius: Math.max(j.radius, 260), length: Math.max(j.length, 700 * fresh) } : NONE);
  // The side blast: out of the hollow and up over the slide. It swings and beats, so it breaks into billows.
  const side = ease(0.5, 4, t) * (1 - ease(9, 22, t)), beat = 1 + 0.5 * Math.sin(t * 1.7), a = SCAR + 0.45 * Math.sin(t * 1.1), n = Math.hypot(0.75, 0.5);
  plume.jet(1, [DOWN[0] * 900, 960, DOWN[1] * 900], [Math.cos(a) * 0.75 / n, 0.5 / n, Math.sin(a) * 0.75 / n], side > 0 ? { radius: 200 + 230 * side, length: 700 * side, speed: 230 * side * beat, heat: 6 * side, smoke: 4 * side } : NONE);
  plume.choke(0.12 * ease(THIN, OVER - 20, t));
}
/** How far the deck is torn open round the column, in metres. */
export const tornAt = t => 5200 * ease(2, 45, t) * (1 - ease(210, 330, t));
/** How strong the column still is, 0 to 1. */
export const strengthAt = t => ease(0, 9, t) * (1 - ease(200, GIANT_TIME, t));

/** A bolt inside the giant column, in the form of the sim's own: a jagged path, two branches, three strokes. */
export function giantBolt(W, top, since) {
  const R = (a, b) => a + Math.random() * (b - a), side = Math.random() < 0.5 ? -1 : 1;
  // The bolt stays in the ash that stands by now.
  const k = Math.min(1, since / 45);
  const a = [side * R(200, 400 + 1200 * k), top + R(300, 600 + 2600 * k), R(1000, 1800)], b = [a[0] + R(-1100, 1100), a[1] - R(700, 1900), a[2] + R(-300, 300)];
  const path = (p, q, n, rough) => {
    let L = [p, q];
    for (let i = 0; i < n; i++) L = L.flatMap((c, j) => {
      if (!j) return [c];
      const o = L[j - 1], d = Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) * rough;
      return [[(o[0] + c[0]) / 2 + R(-d, d), (o[1] + c[1]) / 2 + R(-d, d) * 0.5, (o[2] + c[2]) / 2 + R(-d, d) * 0.5], c];
    });
    return L;
  };
  const main = path(a, b, 5, 0.2), segs = main.slice(1).map((q, i) => [main[i], q, 1.6]);
  for (let k = 0; k < 2; k++) {
    const o = main[6 + (Math.random() * 18 | 0)], twig = path(o, [o[0] + R(-700, 700), o[1] - R(200, 800), o[2] + R(0, 200)], 4, 0.22);
    twig.slice(1).forEach((q, i) => segs.push([twig[i], q, 0.7]));
  }
  const mid = main[main.length >> 1], at = { x: mid[0], y: mid[1], z: mid[2], s: 1 };
  W.bolts.push({ segs, strokes: [0, R(0.06, 0.1), R(0.16, 0.26)], age: 0, life: 0.6, glow: 0, ...at });
  W.events.push({ type: 'bolt', ...at });
}
