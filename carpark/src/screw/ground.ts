// The parts that stand still: the soil, the pit, the thread, the nut with its rollers, the plaza and the streets.
import { type BufferGeometry, CylinderGeometry, TorusGeometry, Vector2 } from 'three';
import { cast } from '../scene/cast.ts';
import { behind, soil } from '../scene/soil.ts';
import { bare, box, painted, rise, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { blocks, roads } from '../scene/world.ts';
import { COIL, CUT, DOOR_BAY, EDGE, FOOT, HOLE, PIT, RING, RISE, SINK, SOIL, STEP, STREET } from './dims.ts';
import { spiral } from './spiral.ts';
import { at, yellow } from './tower.ts';

// The plaza's lower face, the pit wall's back, and the floor plate's thickness.
const CAP = -0.3, WALL = HOLE + 0.6, PLATE = 0.5, GAP = 0.025;
const { half: h, back, low } = SOIL, b = -back;
const block = (r: number, y0: number, y1: number) => rise([new Vector2(-h, -CUT), ...behind(r, CUT), new Vector2(h, -CUT), new Vector2(h, b), new Vector2(-h, b)], y0, y1);
blocks.push(weld([block(WALL, PIT - PLATE, CAP), rise([new Vector2(-h, -CUT), new Vector2(h, -CUT), new Vector2(h, b), new Vector2(-h, b)], low, PIT - PLATE)], soil));

// The pit: a round wall with a band at each turn, a floor, and the plaza with its hole.
const ring = (r: number, y0: number, y1: number) => rise([...behind(WALL, CUT), ...behind(r, CUT).reverse()], y0, y1);
const pit = [ring(HOLE, PIT, CAP), rise(behind(WALL, CUT), PIT - PLATE, PIT), block(HOLE, CAP, STREET)];
for (let y = -3 * COIL / 2; y > PIT; y -= COIL) pit.push(ring(HOLE - 0.1, y - 0.12, y + 0.12));
weld(pit, cast);

// The streets: slabs that run out on both sides.
const road: BufferGeometry[] = [], ROAD = 7.2, SLAB = 6;
for (let i = 0; i < 11; i++) for (const s of [-1, 1]) box(road, SLAB - GAP, 0.4, 2 * ROAD, s * (h + (i + 0.5) * SLAB + GAP), STREET - 0.2, 0);
weld(road, cast);

// A free front holds each door. Its sill closes the gap to the tower.
const FACE = -HOLE - 0.3, DEEP = 0.5, HIGH = 3.05, SPAN = 4.6, OPEN = 2.5, IN = 2.4;
for (const d of DOOR_BAY.keys()) {
  const front: BufferGeometry[] = [], x = FACE + DEEP / 2, side = (SPAN - OPEN) / 2;
  for (const s of [-1, 1]) box(front, DEEP, HIGH - STREET, side, x, (HIGH + STREET) / 2, s * (OPEN + side) / 2);
  box(front, DEEP, HIGH - IN, OPEN, x, (HIGH + IN) / 2, 0);
  const reach = HOLE - EDGE + 0.15;
  box(front, reach, 0.24, OPEN + 0.3, -HOLE + reach / 2 - 0.05, STREET - 0.12, 0);
  weld(front, cast, roads[d]);
}

// The fixed post with its double thread. The tower's hub climbs it.
const POST = 1.5, TOP = FOOT + 0.8, ends = [PIT / RISE, TOP / RISE - 0.2];
weld([new CylinderGeometry(POST, POST, TOP - PIT, 48).translate(0, (TOP + PIT) / 2, 0), ...DOOR_BAY.map(k => spiral(k, ends[0] + 0.5, ends[1], POST - 0.05, 2.2, -0.2, 0.2))], bare);
weld([new CylinderGeometry(3, 3.2, 0.35, 56).translate(0, PIT + 0.17, 0)], yellow);

// The nut: a steel ring under the street, with rollers along the line of the ramps' edges.
const nut: BufferGeometry[] = [], wheels: BufferGeometry[] = [], IN_R = EDGE + 0.16, OUT_R = HOLE + 0.1, NUT = { low: -1.6, high: -0.85 };
const arc = (r: number, a: number, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = a + Math.PI * i / n; return new Vector2(r * Math.sin(t), -r * Math.cos(t)); });
for (const a of [0, Math.PI]) nut.push(rise([...arc(OUT_R, a), ...arc(IN_R, a).reverse()], NUT.low, NUT.high));
const WHEEL = 0.17;
for (let k = -7; k <= RING / 2; k++) {
  // The ramp's edge passes bay k at this height, just under the street.
  const line = (((k + RING / 4) % (RING / 2) + RING / 2) % (RING / 2) - RING / 2) * RISE, y = line - SINK - 0.2 - WHEEL;
  wheels.push(new CylinderGeometry(WHEEL, WHEEL, 0.16, 24).rotateX(Math.PI / 2).translate(0, y, EDGE - 0.04).rotateY(k * STEP));
  const lo = Math.min(y - 0.2, NUT.low), hi = Math.max(y + 0.1, NUT.low);
  at(nut, k, 0.3, hi - lo, 0.1, 0, (hi + lo) / 2, IN_R + 0.06);
}
for (const [i, g] of wheels.entries()) for (let j = 0; j < g.attributes.uv.count; j++) g.attributes.uv.setXY(j, i * 0.618 % 2.4, i * 0.367 % 2.4);
weld(nut, yellow);
weld(wheels, bare);
// Three motors drive the nut from outside the cut.
const motors: BufferGeometry[] = [];
for (const k of [-2.4, 0, 2.4]) { at(motors, k, 0.9, 0.55, 0.5, 0, -1.22, OUT_R + 0.22); at(motors, k, 0.5, 0.4, 0.4, 0.6, -1.22, OUT_R + 0.2); }
weld(motors, painted);

// A rail runs round the hole, from door to door.
const rail: BufferGeometry[] = [], AWAY = HOLE + 0.35, from = Math.asin(2.55 / AWAY), long = Math.PI - 2 * from;
for (const y of [0.6, 1.1]) rail.push(new TorusGeometry(AWAY, 0.03, 8, 96, long).rotateX(-Math.PI / 2).rotateY(from).translate(0, STREET + y, 0));
const posts = 18;
for (let i = 0; i <= posts; i++) { const a = from + long * i / posts; box(rail, 0.06, 1.1, 0.06, AWAY * Math.cos(a), STREET + 0.55, -AWAY * Math.sin(a)); }
weld(rail, painted);

plant([[-18.6, -11, 6.6], [18.4, -11.4, 7.2], [-13.6, -15.6, 7.4], [13.8, -15.4, 6.4], [-18.8, -16.2, 6.2], [18.9, -16.4, 6.8]]);
