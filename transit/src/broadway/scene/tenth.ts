// The station's door on 10th Avenue, after Street View: a white beam with blue fields, a wide way in to the gates, a stair to the old platform, and rooms for bicycles beside it. No words.
import { Color } from 'three';
import { street, UPPER } from '../dims.ts';
import { HALL_LINE } from '../frames.ts';
import { STATION } from '../map.ts';
import { grid, LOBBY, MACHINES, TENTH } from '../south.ts';
import { every, pane, shop } from './fronts.ts';
import { PARTS } from './grey.ts';
import { onWall } from './shapes.ts';

const FIELD = new Color(0.62, 0.72, 1.05), FROST = new Color(4.4, 4.5, 4), MINT = new Color(3.4, 4.6, 4.1), METAL = new Color(0.8, 0.82, 0.86), CLEAR = new Color(1.5, 1.7, 1.8);
const { front, pier, open, pillar, rooms, high, beam } = TENTH, { west, back } = LOBBY, LOW = -0.9, UNDER = UPPER - 1.1;
/** The front, as the street sees it from the west to the east. */
function face() {
  const foot = street(...grid(-16, front)), w = onWall(grid(west, front), grid(0, front), foot), { box } = w, at = (e: number) => e - west, soffit = UNDER - foot, end = at(-0.8);
  // The pier and the beam over it carry the old platform.
  box('pale', at(pier[0]), at(pier[1]), LOW, soffit, -1.3, 0.1);
  box('pale', 0, at(rooms), beam[1] - 0.05, soffit, -1.1, -0.1);
  // A glass door that is shut, with a pane over it.
  const [d0, d1] = [at(pier[1]), at(open[0])];
  box('white', d0, d1, LOW, 0.12, -0.15, 0.02);
  for (const [y0, y1] of [[0.12, 1.05], [1.15, 2.2], [2.35, high]]) PARTS.into('pane', () => box('glass', d0 + 0.1, d1 - 0.1, y0, y1, -0.08, -0.05));
  for (const y of [1.1, 2.28, high - 0.04]) box('white', d0, d1, y - 0.06, y + 0.06, -0.12, 0);
  box('zinc', d1 - 0.26, d1 - 0.22, 0.95, 1.35, 0, 0.07, METAL);
  // White posts stand at both sides of the way in.
  for (const s of [d0 + 0.05, d1 - 0.05, at(open[1]) + 0.1, at(rooms) - 0.05]) box('white', s - 0.12, s + 0.12, LOW, high + 0.1, -0.3, 0.06);
  // Glass with a screen and two sheets.
  const [g0, g1] = [at(open[1]) + 0.2, at(rooms)];
  box('white', g0, g1, LOW, 0.25, -0.15, 0.02);
  PARTS.into('pane', () => box('glass', g0, g1, 0.25, high, -0.08, -0.05));
  box('black', g0 + 0.05, g1 - 0.12, 2.45, 3.2, -0.04, 0.12);
  box('glow', g0 + 0.1, g1 - 0.17, 2.5, 3.15, 0.1, 0.13);
  for (const s of [g0 + 0.15, g0 + 0.72]) box('white', s, s + 0.45, 1.2, 1.85, -0.04, 0.02);
  // The white pillar with a map, and the wall beside it.
  box('white', at(pillar[0]), at(pillar[1]), LOW, beam[0], -0.3, 0.35);
  box('black', at(pillar[0]) + 0.35, at(pillar[1]) - 0.35, 0.85, 2, 0.35, 0.38);
  box('cream', at(pillar[0]) + 0.4, at(pillar[1]) - 0.4, 0.9, 1.95, 0.36, 0.39);
  for (const y of [1.5, 3]) box('black', at(pillar[0]), at(pillar[1]), y - 0.008, y + 0.008, 0.33, 0.355);
  box('white', at(pillar[1]), at(-7.9), LOW, beam[0], -0.3, 0);
  // The rooms for bicycles: a door, and a wall of glass.
  const [r0, r1] = [at(-7.9), end];
  box('white', r0, r1, LOW, 0.3, -0.3, 0.02);
  shop(w, r0, r0 + 1.3, 0.3, 3.05, 0, 1);
  const cuts = [r0 + 1.3, ...every(r0 + 1.3, r1, 1.2), r1];
  box('black', r0, r1, 0.3, beam[0], -0.2, -0.06);
  for (let i = 0; i + 1 < cuts.length; i++) for (const [y0, y1] of [[0.35, 3.05], [3.15, 3.95]]) pane(w, cuts[i] + 0.04, cuts[i + 1] - 0.04, y0, y1, 0.02, 0.75, CLEAR);
  pane(w, r0 + 0.05, r0 + 1.26, 3.15, 3.95, 0.02, 0, CLEAR);
  for (const s of [r0, ...cuts]) box('white', s - 0.04, s + 0.04, 0.3, high, -0.05, 0.08);
  for (const y of [0.33, 3.1, high]) box('white', r0, r1, y - 0.05, y + 0.05, -0.05, 0.08);
  // The white beam over all of it stands out as a canopy, with two blue fields.
  box('white', at(pier[1]), end, beam[0], beam[1], -0.3, 0.95);
  box('white', at(pier[1]), end, high + 0.05, beam[0], -0.3, -0.02);
  box('blue', at(pier[1]) + 0.05, at(open[1]) - 0.1, beam[0] + 0.03, beam[1] - 0.03, 0.9, 0.97, FIELD);
  box('blue', at(-6.6), at(-1.3), beam[0] + 0.03, beam[1] - 0.03, 0.9, 0.97, FIELD);
  // Louvres stand between the canopy and the new platform.
  const [l0, l1] = [at(-8.8), at(-0.9)];
  box('white', at(rooms), l0, beam[1], soffit, -0.4, -0.05);
  box('black', l0, l1, beam[1], soffit, -0.4, -0.2);
  for (let y = beam[1] + 0.14; y < soffit - 0.05; y += 0.17) w.run('zinc', [[-0.2, y + 0.08], [-0.02, y], [-0.02, y + 0.02], [-0.2, y + 0.1]], l0, l1, METAL);
  for (const s of [l0, ...every(l0, l1, 1.3), l1]) box('zinc', s - 0.04, s + 0.04, beam[1], soffit, -0.2, 0.02, METAL);
  // A strip of concrete parts it from the market.
  box('pale', end, w.long, LOW, UPPER - foot, -0.5, 0.05);
}
/** The hall behind the front: the glass on the lane, the wall to the rooms, the ticket machines and the maps. */
function hall() {
  const foot = street(...grid(-16, front)), top = 6.4;
  // The lane's wall: white glass below, and clear glass over it.
  const w = onWall(grid(west, back), grid(west, front - 1.2), foot);
  PARTS.into('pane', () => { w.box('glass', 0, w.long, LOW, 0.3, -0.03, 0); w.box('glass', 0, w.long, 2.3, top, -0.03, 0); });
  w.box('glass', 0, w.long, 0.15, 2.25, -0.05, 0.01, FROST);
  for (const y of [0.1, 2.28, 4.3, top]) w.box('white', 0, w.long, y - 0.06, y + 0.06, -0.1, 0.08);
  for (const s of [0.05, ...every(0, w.long, 1.95), w.long - 0.05]) w.box('white', s - 0.05, s + 0.05, LOW, top, -0.1, 0.08);
  // The wall to the rooms, seen from the hall.
  const e = onWall(grid(rooms, front - 0.3), grid(rooms, back), foot);
  e.box('white', 0, e.long, LOW, UNDER - foot, -0.2, 0);
  for (const [i, s] of [4.2, 5.9].entries()) { e.box('black', s - 0.05, s + 1.45, 0.95, 2.15, 0, 0.05); e.box(i ? 'teal' : 'cream', s, s + 1.4, 1, 2.1, 0.02, 0.07); }
  e.box('blue', 8.4, 14, 2.5, 2.8, 0, 0.05, FIELD);
  // The ticket machines: steel, with a blue face and a lit screen.
  for (const [a, , , d] of MACHINES) {
    const y = street(...a) - foot, m = onWall(d, [d[0] + (grid(1, 0)[0] - grid(0, 0)[0]), d[1] + (grid(1, 0)[1] - grid(0, 0)[1])], foot);
    m.box('zinc', 0, 1, y - 0.1, y + 1.95, -0.8, 0, METAL);
    m.box('blue', 0.12, 0.88, y + 0.85, y + 1.6, -0.02, 0.02, FIELD);
    m.box('glow', 0.2, 0.55, y + 1.18, y + 1.5, 0, 0.03);
    m.box('black', 0.62, 0.8, y + 1.15, y + 1.45, 0, 0.03);
    m.box('black', 0.3, 0.7, y + 0.45, y + 0.62, -0.02, 0.02);
    m.box('blue', 0, 1, y + 1.72, y + 1.88, -0.02, 0.02, FIELD);
  }
}
/** Builds the door and its hall. */
export function tenth() {
  PARTS.into('wire', () => { face(); hall(); });
  // Tall glass on posts closes the old platform's south end.
  const { island } = STATION, r = onWall(island[0], island[3], 0), tall = 2.3;
  PARTS.into('pane', () => r.box('glass', 0, r.long, UPPER + 0.08, UPPER + tall, 0.05, 0.08));
  PARTS.into('wire', () => { for (const v of [0.06, ...every(0, r.long, 1.4), r.long - 0.06]) r.box('white', v - 0.05, v + 0.05, UPPER - 0.5, UPPER + tall + 0.05, 0.08, 0.18); });
  // Pale panes hide the edge of the new platform's floor.
  const [, , es, ws] = HALL_LINE, wide = Math.hypot(es[0] - ws[0], es[1] - ws[1]), s = onWall(ws, es, 0), from = wide * 0.36;
  PARTS.into('wire', () => {
    s.box('glass', from, wide, UNDER, UPPER + 0.75, 0.04, 0.09, MINT);
    for (const v of [from, ...every(from, wide, 1.5), wide]) s.box('white', v - 0.03, v + 0.03, UNDER, UPPER + 0.75, 0.03, 0.12);
  });
}
