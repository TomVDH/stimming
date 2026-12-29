// The ways in and out: kerbs, the islands between the lanes, road arrows and the turntables.
import { type BufferGeometry, CircleGeometry, Color, ExtrudeGeometry, Path, RingGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { ANGLE, DOORS, HALF, IN, lane, OUT, SLIM, TABLE } from '../lane.ts';
import type { Spot } from '../lane.ts';
import { STREET } from './dims.ts';
import { box, coat, concrete, dress, matt, skin, steel, weld } from './steel.ts';
import { roads } from './world.ts';

const HIGH = 0.13, WIDE = 0.22;
type Plan = { x: number; z: number };
// A flat outline becomes a block on the street, with a small round edge.
const block = (points: Plan[], hole?: Plan[], high = HIGH) => {
  const shape = new Shape(points.map(p => new Vector2(p.x, -p.z)));
  if (hole) shape.holes.push(new Path(hole.map(p => new Vector2(p.x, -p.z))));
  return new ExtrudeGeometry(shape, { depth: high - 0.02, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2 })
    .rotateX(-Math.PI / 2).translate(0, STREET, 0);
};
const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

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
const kerb = skin(new MeshStandardNodeMaterial({ color: 0xd6cfbc }), matt(concrete(0.6, 0.6, 0.5)));
const white = new MeshStandardNodeMaterial({ color: 0xd6cfbc, roughness: 0.95 }), pit = new MeshStandardNodeMaterial({ color: 0x0c0c0c, roughness: 1 });
const rim = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const arrow = new Shape([[-1.1, -0.09], [0.25, -0.09], [0.25, -0.34], [1.1, 0], [0.25, 0.34], [0.25, 0.09], [-1.1, 0.09]].map(([x, y]) => new Vector2(x, y)));
const mark = (p: Spot) => new ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(p.h).translate(p.x, STREET + 0.004, p.z);
// The turntables: steel planks with grip bars for the wheels, in a dull yellow rim.
const R = TABLE, PLANKS = 7, JOINT = 0.025, TOP = 0.008;

// Straight lanes side by side: a slim island between two, and a kerb on each outer side.
function straight(own: number[]): BufferGeometry[] {
  const list = own.map(d => DOORS[d]).sort((a, b) => a.z - b.z), x = (s: number) => list[0].x - s, WALL = list[0].x - list[0].wall + 0.4;
  const plan = (a: number, b: number, near: number, end: number) => [{ x: x(near), z: a }, { x: x(end), z: a }, { x: x(end + 0.25), z: (a + b) / 2 }, { x: x(end), z: b }, { x: x(near), z: b }];
  // A wide island is a kerb round the paving.
  const strip = (a: number, b: number, end: number) => block(plan(a, b, WALL, end), b - a > 2 ? plan(a + WIDE, b - WIDE, WALL + WIDE, end - WIDE) : undefined);
  const stone = list.slice(1).map((d, i) => strip(list[i].z + SLIM, d.z - SLIM, TAIL));
  for (const [d, s] of [[list[0], -1], [list.at(-1)!, 1]] as const) {
    const line = (extra: number) => steps(WALL, END, 30).map(v => ({ x: x(v), z: d.z + s * (SLIM + extra + MOUTH * soft(9, END, v)) }));
    stone.push(block([...line(0), ...line(WIDE).reverse()]));
  }
  return stone;
}

// Each street has its own stones, paint and rims.
for (const road of new Set(roads)) {
  const all = [...DOORS.keys()].filter(d => roads[d] === road), slim = all.filter(d => DOORS[d].through);
  if (slim.length) {
    weld(straight(slim), kerb, road);
    weld(slim.map(d => mark(DOORS[d].through === 'out' ? lane(d, OUT, 11.5) : lane(d, IN, 16.5))), white, road);
  }
  const stone: BufferGeometry[] = [], own = all.filter(d => !DOORS[d].through), alone = own.length === 1;
  if (!own.length) continue;
  for (const d of own) {
    // A door alone on its street also has a kerb on its in lane.
    for (const kind of alone ? [OUT, IN] : [OUT]) {
      const line = (extra: number) => [...curl(d, kind, extra), ...steps(START, END, 40).slice(1).map(s => lane(d, kind, s, HALF + extra + MOUTH * soft(9, END, s)))];
      stone.push(block([...line(0), ...line(WIDE).reverse()]));
    }
    const edge = (kind: number) => steps(NOSE, TAIL, 30).map(s => lane(d, kind, s, -HALF));
    stone.push(block([...edge(OUT), ...edge(IN).reverse()]));
  }
  if (!alone) {
    // One long island parts the two in lanes, from the wall to the street.
    const [near, far] = own.map(d => [...curl(d, IN), ...steps(START, TAIL, 40).slice(1).map(s => lane(d, IN, s, HALF))]);
    stone.push(block([...near, ...far.reverse()]));
  }
  // Pale worn paint keeps the kerbs in view at night.
  weld(stone, kerb, road);
  // One worn arrow in each lane shows the way.
  weld(own.flatMap(d => [mark(lane(d, OUT, 11.5)), mark(lane(d, IN, 16.5))]), white, road);
  weld(own.map(d => new CircleGeometry(R + 0.03, 72).rotateX(-Math.PI / 2).translate(DOORS[d].x, STREET + 0.003, DOORS[d].z)), pit, road);
  weld(own.map(d => new RingGeometry(R + 0.03, R + 0.13, 72).rotateX(-Math.PI / 2).translate(DOORS[d].x, STREET + 0.006, DOORS[d].z)), rim, road);
}

const plate = dress(new MeshStandardNodeMaterial({ color: new Color(0x7f8689), metalness: 0.5 }), matt(steel));
const planks: BufferGeometry[] = [];
for (let i = 0; i < PLANKS; i++) {
  const a = -R + i * 2 * R / PLANKS + JOINT / 2, b = -R + (i + 1) * 2 * R / PLANKS - JOINT / 2;
  const reach = (y: number) => Math.sqrt(Math.max(0, R * R - y * y)), side = steps(a, b, 10);
  planks.push(new ShapeGeometry(new Shape([...side.map(y => new Vector2(reach(y), y)), ...side.reverse().map(y => new Vector2(-reach(y), y))])).rotateX(-Math.PI / 2).translate(0, TOP, 0));
}
const bars: BufferGeometry[] = [];
for (let x = -2.6; x < 2.61; x += 0.2) for (const s of [-1, 1]) if (Math.hypot(x, 1.14) < R - 0.06) box(bars, 0.05, 0.012, 0.68, x, TOP + 0.006, s * 0.8);
const lead = DOORS.findIndex(d => !d.through);
const parts = lead < 0 ? [] : [weld(planks, plate, roads[lead]), weld(bars, plate, roads[lead])];
// A drive-through door has no turntable.
const tables = DOORS.map((d, i) => (d.through ? [] : parts).map(o => {
  const m = i !== lead ? o.clone() : o;
  m.position.set(d.x, STREET, d.z);
  if (i !== lead) roads[i].add(m);
  return m;
}));

/** Sets the angle of door d's turntable. */
export function setTable(d: number, a: number) { for (const o of tables[d]) o.rotation.y = a; }
