// The ground: the soil with its cut, the pit, the bridge with its doors, the plaza, the rails and the streets.
import { type BufferGeometry, TorusGeometry, Vector2 } from 'three';
import { cast } from '../scene/cast.ts';
import { behind, soil } from '../scene/soil.ts';
import { box, painted, rise, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { blocks, roads } from '../scene/world.ts';
import { BRIDGE, CUT, FACE, HOLE, HUB, LEVELS, levelY, PIT, SHAFT, SOIL, STREET, WALL } from './dims.ts';
import { arc, hoop } from './shapes.ts';

// The plaza's lower face, the floor plate's thickness, and the radius of the foot in front of the cut.
const CAP = -0.3, PLATE = 0.5, GAP = 0.025, TOE = WALL + 0.8;
const { half: h, back, low } = SOIL, b = -back;
const block = (r: number, y0: number, y1: number) => rise([new Vector2(-h, -CUT), ...behind(r, CUT), new Vector2(h, -CUT), new Vector2(h, b), new Vector2(-h, b)], y0, y1);
// Under the pit the soil bows out to the front, so the machine stands on it.
const bow = Math.acos(CUT / TOE);
blocks.push(weld([block(WALL, PIT - PLATE, CAP), rise([new Vector2(-h, -CUT), ...arc(TOE, -bow, bow), new Vector2(h, -CUT), new Vector2(h, b), new Vector2(-h, b)], low, PIT - PLATE)], soil));
const ring = (r: number, y0: number, y1: number) => rise([...behind(WALL, CUT), ...behind(r, CUT).reverse()], y0, y1);
// The wall has a ledge at each level, for the ends of the beams.
weld([ring(HOLE, PIT, CAP), block(HOLE, CAP, STREET), ...Array.from({ length: LEVELS }, (_, l) => ring(HOLE - 0.14, levelY(l) - 1, levelY(l) - 0.79)),
  rise(arc(WALL, 0, 2 * Math.PI, 120).slice(1), PIT - PLATE, PIT)], cast);

// The bridge: a round deck with a hole for the lift, and a wing to each side of the pit.
const turnOf = (r: number, z: number) => Math.acos(z / r), DEEP = -0.12, SIDE = Math.PI / 2;
const wing = (s: number) => {
  const side = (r: number) => arc(r, turnOf(r, BRIDGE), Math.PI - turnOf(r, BRIDGE), 24);
  return rise([...side(HOLE - GAP), ...side(HUB + GAP / 2).reverse()].map(p => new Vector2(s * p.x, p.y)), DEEP, STREET);
};
const deck = [...hoop(SHAFT, HUB, DEEP, STREET), wing(1), wing(-1)], under: BufferGeometry[] = [...hoop(SHAFT + 0.05, SHAFT + 0.2, -0.5, DEEP), ...hoop(HUB - 0.3, HUB - 0.12, -0.55, DEEP)];
const FROM = HUB - 0.9;
for (const s of [-1, 1]) {
  for (const z of [-2.5, 2.5]) box(under, HOLE - FROM - 0.1, 0.43, 0.18, s * (HOLE + FROM) / 2, DEEP - 0.215, z);
  for (let x = HUB + 0.8; x < HOLE - 0.5; x += 1.97) box(under, 0.12, 0.26, 5, s * x, DEEP - 0.13, 0);
}
weld(under, painted);
// A concrete portal holds each door.
const OPEN = 2.5, WIDE = 3.6, HIGH = 3.02, HEAD = 2.4, THICK = 0.3;
for (const road of new Set(roads)) {
  const wall: BufferGeometry[] = [], x = -FACE - THICK / 2, side = (WIDE - OPEN) / 2;
  for (const s of [-1, 1]) box(wall, THICK, HIGH - STREET, side, x, (HIGH + STREET) / 2, s * (OPEN + side) / 2);
  box(wall, THICK, HIGH - HEAD, OPEN, x, (HIGH + HEAD) / 2, 0);
  weld(wall, cast, road);
}
weld(deck, cast);

// The rails: round the pit, along the bridge, and round the lift's hole.
const rail: BufferGeometry[] = [], TOP = 1.1;
const round = (r: number, from: number, to: number) => {
  for (const y of [0.6, TOP]) rail.push(new TorusGeometry(r, 0.03, 8, Math.ceil(r * (to - from) * 3), to - from).rotateX(-Math.PI / 2).rotateY(from - SIDE).translate(0, STREET + y, 0));
  const n = Math.round(r * (to - from) / 1.5);
  for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; box(rail, 0.06, TOP, 0.06, r * Math.sin(a), STREET + TOP / 2, r * Math.cos(a)); }
};
const LINE = BRIDGE - 0.12, OUT = HOLE + 0.35, IN = HUB - 0.12, end = turnOf(OUT, LINE), front = Math.acos((CUT - 0.1) / OUT);
round(OUT, Math.PI - end, Math.PI + end);
for (const s of [-1, 1]) round(OUT, s > 0 ? front : -end, s > 0 ? end : -front);
for (const mid of [0, Math.PI]) { round(IN, mid - turnOf(IN, LINE), mid + turnOf(IN, LINE)); round(SHAFT + 0.22, mid - 1.02, mid + 1.02); }
for (const s of [-1, 1]) for (const z of [-LINE, LINE]) {
  const from = Math.sqrt(IN ** 2 - LINE ** 2), to = Math.sqrt(OUT ** 2 - LINE ** 2), n = 11;
  for (const y of [0.6, TOP]) box(rail, to - from, 0.05, 0.05, s * (from + to) / 2, STREET + y, z);
  for (let i = 1; i < n; i++) box(rail, 0.06, TOP, 0.06, s * (from + (to - from) * i / n), STREET + TOP / 2, z);
}
weld(rail, painted);

// The streets: slabs that run out on both sides.
const road: BufferGeometry[] = [], ROAD = 7.2, SLAB = 6;
for (let i = 0; i < 11; i++) for (const s of [-1, 1]) box(road, SLAB - GAP, 0.4, 2 * ROAD, s * (h + (i + 0.5) * SLAB + GAP), STREET - 0.2, 0);
weld(road, cast);

plant([[-24.6, -11, 6.8], [24.4, -11.6, 7.4], [-21.4, -18, 7.6], [21.6, -17.6, 6.6], [-13.6, -23.6, 6.6], [13.2, -23.9, 7.2], [-3.4, -24.4, 6.4], [24.8, -20.6, 6.9]]);
