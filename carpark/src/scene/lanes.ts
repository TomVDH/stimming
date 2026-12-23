// The way in and the way out: kerbs, the island between the lanes, road arrows and the turntable.
import { type BufferGeometry, CircleGeometry, Color, ExtrudeGeometry, MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { HALF, IN, lane, OUT, TABLE } from '../lane.ts';
import type { Spot } from '../lane.ts';
import { STREET } from './dims.ts';
import { box, dress, skin, weld } from './steel.ts';

const HIGH = 0.13, WIDE = 0.22;
type Plan = { x: number; z: number };
// A flat outline becomes a block on the street, with a small round edge.
const block = (points: Plan[], high = HIGH) =>
  new ExtrudeGeometry(new Shape(points.map(p => new Vector2(p.x, -p.z))), { depth: high - 0.02, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2 })
    .rotateX(-Math.PI / 2).translate(0, STREET, 0);
const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const stone: BufferGeometry[] = [];
// The outer kerbs curl round the turntable, follow the lane, then open to the street.
const START = 2.8, END = 17, MOUTH = 1;
const ring = Math.hypot(START, HALF), first = Math.atan2(HALF, START);
for (const way of [OUT, IN]) {
  const line = (extra: number): Plan[] => {
    // The curl ends beside the door.
    const from = lane(way, 0).h, side = way === OUT ? Math.PI - from : from;
    const curl = steps(2.45, side + first, 20).map(a => ({ x: TABLE.x - Math.cos(a) * (ring + extra), z: TABLE.z + way * Math.sin(a) * (ring + extra) }));
    return [...curl, ...steps(START, END, 40).slice(1).map(s => lane(way, s, HALF + extra + MOUTH * soft(9, END, s)))];
  };
  stone.push(block([...line(0), ...line(WIDE).reverse()]));
}
// The island fills the space between the lanes. Its nose points at the turntable.
const NOSE = 4, TAIL = 13;
const edge = (way: number) => steps(NOSE, TAIL, 30).map(s => lane(way, s, -HALF));
stone.push(block([...edge(OUT), ...edge(IN).reverse()]));
// Pale worn paint keeps the kerbs in view at night.
weld(stone, skin(new MeshStandardMaterial({ color: 0xd6cfbc }), 'sfMatt(sfConcrete(vT, normalize(vN), diffuse, diffuse * 0.6, 0.6, 0.5))', true, {}));

// One worn arrow in each lane shows the way.
const paint: BufferGeometry[] = [];
const arrow = new Shape([[-1.1, -0.09], [0.25, -0.09], [0.25, -0.34], [1.1, 0], [0.25, 0.34], [0.25, 0.09], [-1.1, 0.09]].map(([x, y]) => new Vector2(x, y)));
const mark = (p: Spot) => paint.push(new ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(p.h).translate(p.x, STREET + 0.004, p.z));
mark(lane(OUT, 11.5));
mark(lane(IN, 12.5));
weld(paint, new MeshStandardMaterial({ color: 0xd6cfbc, roughness: 0.95 }));

// The turntable: steel planks with grip bars for the wheels, in a dull yellow rim.
const R = TABLE.r, PLANKS = 7, JOINT = 0.025, TOP = 0.008;
const plate = dress(new MeshStandardMaterial({ color: new Color(0x7f8689), metalness: 0.5 }), 'sfMatt(sfTint(sfSteel(vT, normalize(vN)), diffuse))', false);
const rim = dress(new MeshStandardMaterial({ color: new Color(0x8f6c1e) }), 'sfMetal(vT, normalize(vN), diffuse, uChips)', true);
const pit = [new CircleGeometry(R + 0.03, 72).rotateX(-Math.PI / 2).translate(TABLE.x, STREET + 0.003, TABLE.z)];
weld(pit, new MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 }));
weld([new RingGeometry(R + 0.03, R + 0.13, 72).rotateX(-Math.PI / 2).translate(TABLE.x, STREET + 0.006, TABLE.z)], rim);
const planks: BufferGeometry[] = [];
for (let i = 0; i < PLANKS; i++) {
  const a = -R + i * 2 * R / PLANKS + JOINT / 2, b = -R + (i + 1) * 2 * R / PLANKS - JOINT / 2;
  const reach = (y: number) => Math.sqrt(Math.max(0, R * R - y * y)), side = steps(a, b, 10);
  planks.push(new ShapeGeometry(new Shape([...side.map(y => new Vector2(reach(y), y)), ...side.reverse().map(y => new Vector2(-reach(y), y))])).rotateX(-Math.PI / 2).translate(0, TOP, 0));
}
const deck = weld(planks, plate);
const bars: BufferGeometry[] = [];
for (let x = -2.6; x < 2.61; x += 0.2) for (const s of [-1, 1]) if (Math.hypot(x, 1.14) < R - 0.06) box(bars, 0.05, 0.012, 0.68, x, TOP + 0.006, s * 0.8);
const grips = weld(bars, plate);
for (const o of [deck, grips]) o.position.set(TABLE.x, STREET, TABLE.z);

/** Sets the turntable's angle. */
export function setTable(a: number) { deck.rotation.y = grips.rotation.y = a; }
