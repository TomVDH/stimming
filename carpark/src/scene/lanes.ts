// The ways in and out: kerbs, the islands between the lanes, road arrows and the turntables.
import { type BufferGeometry, CircleGeometry, Color, ExtrudeGeometry, RingGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { ANGLE, DOORS, HALF, IN, lane, OUT, TABLE } from '../lane.ts';
import type { Spot } from '../lane.ts';
import { STREET } from './dims.ts';
import { box, coat, concrete, dress, matt, skin, steel, weld } from './steel.ts';
import { road } from './world.ts';

const HIGH = 0.13, WIDE = 0.22;
type Plan = { x: number; z: number };
// A flat outline becomes a block on the street, with a small round edge.
const block = (points: Plan[], high = HIGH) =>
  new ExtrudeGeometry(new Shape(points.map(p => new Vector2(p.x, -p.z))), { depth: high - 0.02, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2 })
    .rotateX(-Math.PI / 2).translate(0, STREET, 0);
const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const stone: BufferGeometry[] = [];
// The kerbs curl round the turntable, follow the lane, then open to the street.
const START = 2.8, END = 17, MOUTH = 1;
const ring = Math.hypot(START, HALF), first = Math.atan2(HALF, START);
// The curl of door d on one side, extra metres out. It ends beside the door.
const curl = (d: number, kind: number, extra = 0): Plan[] => {
  const { x, z, way } = DOORS[d];
  return steps(2.45, ANGLE + first, 24).map(a => ({ x: x - Math.cos(a) * (ring + extra), z: z + kind * way * Math.sin(a) * (ring + extra) }));
};
// An island fills the space between a door's two lanes. Its nose points at the turntable.
const NOSE = 4, TAIL = 13;
for (const d of DOORS.keys()) {
  const line = (extra: number) => [...curl(d, OUT, extra), ...steps(START, END, 40).slice(1).map(s => lane(d, OUT, s, HALF + extra + MOUTH * soft(9, END, s)))];
  stone.push(block([...line(0), ...line(WIDE).reverse()]));
  const edge = (kind: number) => steps(NOSE, TAIL, 30).map(s => lane(d, kind, s, -HALF));
  stone.push(block([...edge(OUT), ...edge(IN).reverse()]));
}
// One long island parts the two in lanes, from the wall to the street.
const [near, far] = DOORS.map((_, d) => [...curl(d, IN), ...steps(START, TAIL, 40).slice(1).map(s => lane(d, IN, s, HALF))]);
stone.push(block([...near, ...far.reverse()]));
// Pale worn paint keeps the kerbs in view at night.
weld(stone, skin(new MeshStandardNodeMaterial({ color: 0xd6cfbc }), matt(concrete(0.6, 0.6, 0.5))), road);

// One worn arrow in each lane shows the way.
const paint: BufferGeometry[] = [];
const arrow = new Shape([[-1.1, -0.09], [0.25, -0.09], [0.25, -0.34], [1.1, 0], [0.25, 0.34], [0.25, 0.09], [-1.1, 0.09]].map(([x, y]) => new Vector2(x, y)));
const mark = (p: Spot) => paint.push(new ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(p.h).translate(p.x, STREET + 0.004, p.z));
for (const d of DOORS.keys()) { mark(lane(d, OUT, 11.5)); mark(lane(d, IN, 16.5)); }
weld(paint, new MeshStandardNodeMaterial({ color: 0xd6cfbc, roughness: 0.95 }), road);

// The turntables: steel planks with grip bars for the wheels, in a dull yellow rim.
const R = TABLE, PLANKS = 7, JOINT = 0.025, TOP = 0.008;
const plate = dress(new MeshStandardNodeMaterial({ color: new Color(0x7f8689), metalness: 0.5 }), matt(steel));
const rim = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
weld(DOORS.map(d => new CircleGeometry(R + 0.03, 72).rotateX(-Math.PI / 2).translate(d.x, STREET + 0.003, d.z)), new MeshStandardNodeMaterial({ color: 0x0c0c0c, roughness: 1 }), road);
weld(DOORS.map(d => new RingGeometry(R + 0.03, R + 0.13, 72).rotateX(-Math.PI / 2).translate(d.x, STREET + 0.006, d.z)), rim, road);
const planks: BufferGeometry[] = [];
for (let i = 0; i < PLANKS; i++) {
  const a = -R + i * 2 * R / PLANKS + JOINT / 2, b = -R + (i + 1) * 2 * R / PLANKS - JOINT / 2;
  const reach = (y: number) => Math.sqrt(Math.max(0, R * R - y * y)), side = steps(a, b, 10);
  planks.push(new ShapeGeometry(new Shape([...side.map(y => new Vector2(reach(y), y)), ...side.reverse().map(y => new Vector2(-reach(y), y))])).rotateX(-Math.PI / 2).translate(0, TOP, 0));
}
const bars: BufferGeometry[] = [];
for (let x = -2.6; x < 2.61; x += 0.2) for (const s of [-1, 1]) if (Math.hypot(x, 1.14) < R - 0.06) box(bars, 0.05, 0.012, 0.68, x, TOP + 0.006, s * 0.8);
const parts = [weld(planks, plate, road), weld(bars, plate, road)];
const tables = DOORS.map((d, i) => parts.map(o => {
  const m = i ? o.clone() : o;
  m.position.set(d.x, STREET, d.z);
  if (i) road.add(m);
  return m;
}));

/** Sets the angle of door d's turntable. */
export function setTable(d: number, a: number) { for (const o of tables[d]) o.rotation.y = a; }
