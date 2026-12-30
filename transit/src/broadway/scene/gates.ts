// The fare gates, after photographs: steel cabinets with blue fronts, dark paddles that slide away, glass to the walls, and a beam with a light over each row. No name.
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Shape } from 'three';
import type { Person } from '../../../../shared/diorama/crowd.js';
import { footOf, GATE, ROWS } from '../gates.ts';
import type { Row, Through } from '../gates.ts';
import type { FloorId } from '../routes.ts';
import { CUT, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

const BLUE = new Color(1.5, 1.7, 2.1), DARK = new Color(0.5, 0.55, 0.9), READER = new Color(0.5, 1.5, 4), LIGHT = new Color(3, 3.6, 4.5);
// A beam hangs this high over the floor.
const BEAM = 2.65;
// A paddle: its width, its foot and its top, and how far it slides.
const PADDLE = { wide: 0.29, low: 0.22, high: 1.32, slide: 0.27 };
/** The frame of a row: o runs along it, y up from the floor, and d towards the street. */
function frame(r: Row, o = 0): Matrix4 {
  const [u, v] = r.across, p: [number, number] = [r.mid[0] + u * o, r.mid[1] + v * o];
  return new Matrix4().makeRotationY(-Math.atan2(v, u)).setPosition(p[0], footOf(r, p), p[1]);
}
function cabinet(r: Row, o: number) {
  const m = frame(r, o), put = (g: BufferGeometry, tone: Tone, tint?: Color) => PARTS.add(g.applyMatrix4(m), tone, undefined, tint);
  const box = (tone: Tone, w: number, y0: number, y1: number, d0: number, d1: number, tint?: Color) => put(new BoxGeometry(w, y1 - y0, d1 - d0).translate(0, (y0 + y1) / 2, (d0 + d1) / 2), tone, tint);
  const half = GATE.long / 2, w = GATE.wide - 0.04;
  box('steel', w, 0, GATE.high - 0.08, -half + 0.03, half - 0.03);
  box('zinc', GATE.wide, GATE.high - 0.08, GATE.high, -half, half);
  // Both ends have a blue front, and a round reader on a slanted top.
  for (const k of [-1, 1]) {
    const face = (y0: number, y1: number, tone: Tone, tint?: Color) => box(tone, w - 0.03, y0, y1, Math.min(k * (half - 0.05), k * (half - 0.012)), Math.max(k * (half - 0.05), k * (half - 0.012)), tint);
    face(0.42, 0.88, 'blue', BLUE);
    face(0.2, 0.42, 'black');
    put(new CylinderGeometry(0.1, 0.1, 0.03, 20).rotateX(k * 0.35).translate(0, GATE.high + 0.025, k * (half - 0.17)), 'black');
    put(new CylinderGeometry(0.075, 0.075, 0.034, 20).rotateX(k * 0.35).translate(0, GATE.high + 0.027, k * (half - 0.17)), 'glow', READER);
  }
  // A short post with a lamp stands in the middle.
  box('black', 0.07, GATE.high, GATE.high + 0.2, -0.05, 0.05);
}
/** Glass from the last cabinet to the wall, with a rail on it. */
function screen(r: Row, a: number, b: number) {
  if (b - a < 0.12) return;
  const m = frame(r, (a + b) / 2), long = b - a, box = (y0: number, y1: number, thick: number) => new BoxGeometry(long, y1 - y0, thick).translate(0, (y0 + y1) / 2, 0).applyMatrix4(m);
  PARTS.into('pane', () => PARTS.add(box(0.08, 1.3, 0.04), 'glass'));
  PARTS.add(box(1.3, 1.36, 0.07), 'steel');
  PARTS.add(box(0, 0.08, 0.07), 'steel');
}
/** The beam: white, with a dark blue and a yellow field and no words. A strip of light lies under it. */
function beam(r: Row) {
  const [a, b] = [r.boxes[0] - 0.25, r.boxes[r.boxes.length - 1] + 0.25], m = frame(r), box = (tone: Tone, o0: number, o1: number, y0: number, y1: number, d: number, tint?: Color) => PARTS.add(new BoxGeometry(o1 - o0, y1 - y0, 2 * d).translate((o0 + o1) / 2, (y0 + y1) / 2, 0).applyMatrix4(m), tone, undefined, tint);
  for (const o of [a, b]) box('white', o - 0.06, o + 0.06, 0, BEAM, 0.06);
  box('white', a - 0.06, b + 0.06, BEAM, BEAM + 0.34, 0.14);
  const long = b - a;
  box('blue', a + long * 0.2, a + long * 0.5, BEAM + 0.07, BEAM + 0.27, 0.15, DARK);
  box('yellow', a + long * 0.52, a + long * 0.76, BEAM + 0.07, BEAM + 0.27, 0.15);
  box('glow', a + 0.15, b - 0.15, BEAM - 0.03, BEAM + 0.01, 0.06, LIGHT);
}

// ---- The paddles ----
const LANES = ROWS.flatMap(r => r.lanes.map(l => ({ r, l, o: (l.mid[0] - r.mid[0]) * r.across[0] + (l.mid[1] - r.mid[1]) * r.across[1] })));
/** How far each lane stands open, 0 to 1, and the seconds that it still stays so. */
const OPEN = LANES.map(() => ({ k: 0, stay: 0, shown: -1 }));
function shape() {
  const { wide, low, high } = PADDLE, a = wide / 2, r = 0.13, s = new Shape();
  s.moveTo(-a, low + r).quadraticCurveTo(-a, low, -a + r, low).lineTo(a - r, low).quadraticCurveTo(a, low, a, low + r).lineTo(a, high - r).quadraticCurveTo(a, high, a - r, high).lineTo(-a + r, high).quadraticCurveTo(-a, high, -a, high - r);
  return new ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.0175);
}
const skin = new MeshStandardMaterial({ color: 0x363a41, roughness: 0.6 });
CUT.dress(skin, 'body');
const paddles = new InstancedMesh(shape(), skin, LANES.length * 2);
paddles.castShadow = paddles.receiveShadow = true;
paddles.frustumCulled = false;
const m = new Matrix4(), side = new Matrix4();
/** Puts the paddles of each lane that has moved. A wide lane has wide paddles. */
function place() {
  let moved = false;
  LANES.forEach(({ r, l, o }, i) => {
    const { k, shown } = OPEN[i];
    if (k === shown) return;
    OPEN[i].shown = k;
    moved = true;
    const ease = k * k * (3 - 2 * k), big = l.w / GATE.lane;
    for (const s of [-1, 1]) paddles.setMatrixAt(2 * i + (s > 0 ? 1 : 0), m.copy(frame(r, o + s * (l.w / 4 + PADDLE.slide * big * ease))).multiply(side.makeScale(big, 1, 1)));
  });
  if (moved) paddles.instanceMatrix.needsUpdate = true;
}
/** Opens the lanes that people walk through, and shuts the others, dt seconds on. */
export function runGates(people: readonly Person<FloorId>[], dt: number) {
  for (const o of OPEN) o.stay -= dt;
  for (const p of people) if (p.state === 'walk') {
    const lane = (p.way[p.next] as Through<FloorId> | undefined)?.lane;
    if (lane !== undefined && p.gone > 0.15) OPEN[lane].stay = 0.25;
  }
  for (const o of OPEN) o.k = Math.min(1, Math.max(0, o.k + (o.stay > 0 ? dt : -dt) / 0.3));
  place();
}
/** Builds the rows. */
export function gates() {
  for (const r of ROWS) {
    r.boxes.forEach(o => cabinet(r, o));
    screen(r, r.ends[0] + 0.05, r.boxes[0] - GATE.wide / 2);
    screen(r, r.boxes[r.boxes.length - 1] + GATE.wide / 2, r.ends[1] - 0.05);
    beam(r);
  }
  place();
  scene.add(paddles);
}
