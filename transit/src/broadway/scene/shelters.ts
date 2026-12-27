// The shelters at the bus stops, after Street View: glass in grey metal frames, a glass roof that climbs to the kerb, wooden benches, and panels with plain posters. No words.
import { Color, CylinderGeometry } from 'three';
import { benchIn, BENCH, PANEL, SHELTERS } from '../shelters.ts';
import type { Shelter } from '../shelters.ts';
import { every } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { onWall } from './shapes.ts';

const METAL = new Color(0.8, 0.82, 0.85), DARK = new Color(0.45, 0.47, 0.5), SEAT = new Color(1.5, 1.35, 1.1), DOTS = new Color(1.1, 1.1, 1.15);
/** The posters: a ground, a big shape and a small one, in plain colours. */
const POSTERS: [Tone, Tone, Tone][] = [['teal', 'cream', 'red'], ['ochre', 'white', 'blue'], ['cream', 'red', 'teal'], ['blue', 'yellow', 'white']];
let posters = 0;
/** A panel at a shelter's end, from d0 to d1 out to the kerb. It has a poster on both faces. */
function panel({ box }: Wall, s: number, d0: number, d1: number, low: number) {
  const [ground, big, small] = POSTERS[posters++ % POSTERS.length], h = PANEL.thick / 2, y0 = low + 0.12, y1 = PANEL.high, m = (d0 + d1) / 2, r = (d1 - d0) / 2 - 0.1;
  box('steel', s - h, s + h, y0, y1, d0, d1, DARK);
  for (const d of [d0 + 0.12, d1 - 0.12]) box('steel', s - 0.05, s + 0.05, low - 0.3, y0, d - 0.06, d + 0.06, DARK);
  for (const k of [-1, 1]) {
    const face = (tone: Tone, a: number, b: number, c: number, d: number, out: number) => box(tone, s + k * h - (k < 0 ? out : 0), s + k * h + (k > 0 ? out : 0), a, b, c, d);
    face(ground, y0 + 0.1, y1 - 0.1, m - r, m + r, 0.008);
    face(big, y0 + 0.75, y1 - 0.45, m - r * 0.62, m + r * 0.62, 0.014);
    face(small, y0 + 0.28, y0 + 0.5, m - r * 0.62, m + r * 0.2, 0.014);
  }
}
/** One shelter. */
function shelter({ at, foot, long, walls, posts, ads, roof }: Shelter) {
  // The frame lies on the shelter's back line. low is the pavement's height at a place along it.
  const w = onWall(at(0, 0), at(long, 0), foot), { box, run, put } = w, { behind, ahead, low: y0, high: y1 } = roof, rise = (d: number) => y0 + (y1 - y0) * (d + behind) / (behind + ahead);
  for (const part of walls) {
    const [a, b] = part, cuts = [a, ...every(a, b, 1.45), b];
    for (const s of [a, b]) box('zinc', s - 0.06, s + 0.06, -0.4, rise(0), -0.06, 0.06, METAL);
    for (const s of cuts.slice(1, -1)) box('zinc', s - 0.02, s + 0.02, 0.2, rise(0), -0.03, 0.03, METAL);
    for (const y of [0.16, 2.2]) box('zinc', a, b, y, y + 0.06, -0.035, 0.035, METAL);
    // A row of small marks on the glass keeps people from walking into it.
    for (const s of every(a, b, 0.2)) box('white', s - 0.03, s + 0.03, 1.3, 1.36, -0.014, 0.012, DOTS);
    PARTS.into('pane', () => {
      box('glass', a, b, 0.22, 2.2, -0.012, 0.004);
      // A short pane at each end that has no panel.
      for (const s of [a, b]) if (!ads.some(o => Math.abs(o - s) < 0.4)) box('glass', s - 0.008, s + 0.008, 0.22, 2.2, 0.06, 0.8);
    });
    for (const s of [a, b]) if (!ads.some(o => Math.abs(o - s) < 0.4)) box('zinc', s - 0.025, s + 0.025, 0.1, 2.25, 0.8, 0.85, METAL);
    // The bench: four slats on two metal legs.
    const [c, d] = benchIn(part), slat = BENCH.wide / 4;
    for (let i = 0; i < 4; i++) box('wood', c, d, BENCH.high - 0.05, BENCH.high, BENCH.off + i * slat + 0.012, BENCH.off + (i + 1) * slat - 0.012, SEAT);
    for (const s of [c + 0.3, d - 0.3]) { box('steel', s - 0.03, s + 0.03, -0.3, BENCH.high - 0.05, BENCH.off + 0.15, BENCH.off + 0.25, DARK); box('steel', s - 0.03, s + 0.03, BENCH.high - 0.1, BENCH.high - 0.05, BENCH.off, BENCH.off + BENCH.wide, DARK); }
  }
  for (const s of posts) {
    put(new CylinderGeometry(0.085, 0.085, rise(0) + 0.3, 14).translate(s, (rise(0) - 0.3) / 2, 0), 'zinc', METAL);
    put(new CylinderGeometry(0.15, 0.17, 0.62, 14).translate(s, -0.09, 0), 'slab');
  }
  // The roof: glass on arms, with a metal edge at the front and at the back.
  const from = 0, to = long;
  PARTS.into('pane', () => run('glass', [[-behind, y0 + 0.07], [ahead, y1 + 0.07], [ahead, y1 + 0.085], [-behind, y0 + 0.085]], from, to));
  for (const s of [from + 0.04, ...every(from, to, 1.45), to - 0.04]) run('zinc', [[-behind, y0], [0, rise(0) - 0.06], [ahead * 0.55, rise(ahead * 0.55)], [ahead, y1 + 0.03], [ahead, y1 + 0.07], [-behind, y0 + 0.07]], s - 0.03, s + 0.03, METAL);
  for (const [d, y] of [[-behind, y0], [ahead, y1]]) box('zinc', from, to, y - 0.02, y + 0.1, d - 0.03, d + 0.03, METAL);
  box('zinc', from, to, rise(0) - 0.09, rise(0) + 0.03, -0.05, 0.05, METAL);
  for (const s of ads) if (walls.length) panel(w, s, 0, PANEL.wide, 0); else panel(w, s, -PANEL.wide / 2, PANEL.wide / 2, 0);
}
/** Builds the shelters. */
export function shelters() { PARTS.into('wire', () => { for (const s of SHELTERS) shelter(s); }); }
