// The lights at the junction, for cars, people and trams, and the stop lines. They follow Belgian practice.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { AVENUE, FLOOR, LANES, STRIP } from '../dims.ts';
import type { Lanes } from '../dims.ts';
import { PEOPLE, POSTS, STOP, TRAM_LIGHTS } from '../lanes.ts';
import type { Group } from '../lanes.ts';
import { lamp, LIGHTS, walk } from '../traffic.ts';
import { add, box } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
// dx and dz are the way that the drivers go. The lanes lie across it. arm is the arm's height over the road.
// The arm at the station hangs low, so that drivers under the viaduct see its heads.
const MASTS: { at: readonly [number, number]; dx: number; dz: number; arm: number; lanes: Lanes; group: Group; turn: Group }[] = [
  { at: POSTS.east, dx: 1, dz: 0, arm: 5.75, lanes: LANES.right, group: 'main', turn: 'mainLeft' },
  { at: POSTS.west, dx: -1, dz: 0, arm: 5.75, lanes: LANES.left, group: 'main', turn: 'mainLeft' },
  { at: POSTS.north, dx: 0, dz: -1, arm: 5.75, lanes: AVENUE.north, group: 'avenue', turn: 'avenueLeft' },
  { at: POSTS.south, dx: 0, dz: 1, arm: 5.2, lanes: AVENUE.south, group: 'avenue', turn: 'avenueLeft' },
];
// Heights over the road: the head on the post, and the small head at the drivers' eyes.
const HIGH = 3.1, LOW = 1.75;
// The post: the yellow foot's top, the height of a band, and the number of bands.
const FOOT = 1.1, BAND = 0.3, BANDS = 9;
// The avenue's inner head keeps clear of the tram wire over its lane.
const over = (l: Lanes, k: 'mid' | 'inner', dz: number) => k === 'inner' && dz ? (l.inner + l.mid) / 2 - Math.sign(l.mid - l.inner) * 0.4 : l[k];
// Lamps lie this many radii apart.
const STEP = 2.45;
const shape = (...lines: (readonly (readonly [number, number])[])[]) => new ShapeGeometry(lines.map(l => new Shape(l.map(p => new Vector2(...p)))));
const HEAD = Array.from({ length: 10 }, (_, i) => [0.19 * Math.cos(i * Math.PI / 5), 0.68 + 0.19 * Math.sin(i * Math.PI / 5)] as const);
// What a lamp shows. Each fills a lamp of radius 1.
const FACES = {
  round: () => new CircleGeometry(1, 20),
  left: () => shape([[-0.88, 0], [-0.1, 0.72], [-0.1, 0.24], [0.85, 0.24], [0.85, -0.24], [-0.1, -0.24], [-0.1, -0.72]]),
  stand: () => shape(HEAD, [[-0.26, 0.44], [-0.26, -0.12], [-0.15, -0.12], [-0.15, -0.9], [-0.02, -0.9], [-0.02, -0.2], [0.02, -0.2], [0.02, -0.9], [0.15, -0.9], [0.15, -0.12], [0.26, -0.12], [0.26, 0.44]]),
  walk: () => shape(HEAD, [[0.13, 0.44], [-0.1, 0.44], [-0.42, 0.08], [-0.32, -0.02], [-0.1, 0.18], [-0.1, -0.12], [-0.42, -0.8], [-0.28, -0.9], [0, -0.3], [0.27, -0.9], [0.42, -0.82], [0.12, -0.12], [0.12, 0.18], [0.3, -0.06], [0.4, 0.04]]),
  across: () => new PlaneGeometry(1.7, 0.42), upright: () => new PlaneGeometry(0.42, 1.7),
};
type Face = keyof typeof FACES;
type Lit = 'stop' | 'soon' | 'go';
const RED = new Color(0xe0432f), YELLOW = new Color(0xe8a531), GREEN = new Color(0x3fbf7a), WHITE = new Color(0xe9e6da), OFF = new Color(0x15171a);
/** A head's lamps from the top: what each shows, its colour, and when it is lit. */
type Row = readonly (readonly [Face, Color, Lit])[];
const CARS: Row = [['round', RED, 'stop'], ['round', YELLOW, 'soon'], ['round', GREEN, 'go']], TURN: Row = [['left', RED, 'stop'], ['left', YELLOW, 'soon'], ['left', GREEN, 'go']];
const MEN: Row = [['stand', RED, 'stop'], ['walk', GREEN, 'go']];
// Trams have white bars: across is stop, upright is go.
const TRAMS: Row = [['across', WHITE, 'stop'], ['round', WHITE, 'soon'], ['upright', WHITE, 'go']];

/** One lamp: its place, and the state in which it is lit. says gives the state of its head at time t. */
interface Lens { at: Matrix4; colour: Color; lit: Lit; says: (t: number) => Lit }
const LENSES = Object.fromEntries(Object.keys(FACES).map(f => [f, [] as Lens[]])) as unknown as Record<Face, Lens[]>;
const cars = (g: Group) => (t: number): Lit => { const l = lamp(g, t); return l === 'red' ? 'stop' : l === 'yellow' ? 'soon' : 'go'; };
const people = (g: Group) => (t: number): Lit => walk(g, t) ? 'go' : 'stop';
const paint = new MeshBasicMaterial();
/** Sets how bright the lamps are, so that they keep their colour in a long exposure. */
export const dimSignals = (k: number) => paint.color.setScalar(k);

/** A board with round ends, w wide and h high. Its front lies at z. */
function board(w: number, h: number, z: number, deep: number) {
  const r = w / 2, s = new Shape();
  s.absarc(0, h / 2 - r, r, 0, Math.PI);
  s.absarc(0, r - h / 2, r, Math.PI, 2 * Math.PI);
  return new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z - deep);
}
/** A hood over a lamp of radius r. */
function hood(r: number) {
  const s = new Shape();
  s.absarc(0, 0, r * 1.12, -0.15, Math.PI + 0.15);
  s.absarc(0, 0, r, Math.PI + 0.15, -0.15, true);
  return new ExtrudeGeometry(s, { depth: r * 1.3, bevelEnabled: false, curveSegments: 6 });
}
const rod = (tone: Tone, x: number, z: number, r: number, y0: number, y1: number) => add(new CylinderGeometry(r, r, y1 - y0, 12).translate(x, (y0 + y1) / 2, z), tone);

/** A post with bands. The foot is yellow. */
function post(x: number, z: number, r: number, bands: number) {
  rod('yellow', x, z, r * 1.5, FLOOR.road, FOOT);
  for (let i = 0; i < bands; i++) rod(i % 2 ? 'yellow' : 'black', x, z, r, FOOT + i * BAND, FOOT + (i + 1) * BAND);
}
/** A head at a point. dx and dz are the way of those who look at it, and r a lamp's radius. edge is the tone of its board's edge; a head without one has no board. */
function head(x: number, y: number, z: number, dx: number, dz: number, r: number, row: Row, says: Lens['says'], edge?: Tone) {
  const turn = new Matrix4().makeRotationY(Math.atan2(-dx, -dz)).setPosition(x, y, z), tall = STEP * (row.length - 1);
  const put = (g: BufferGeometry, tone: Tone) => add(g.applyMatrix4(turn), tone);
  if (edge) {
    put(board(r * 4.1, r * (tall + 4), -0.02, 0.02), edge);
    put(board(r * 3.8, r * (tall + 3.7), 0, 0.03), 'black');
  }
  put(new BoxGeometry(r * 2.5, r * (tall + 2.6), r * 1.4).translate(0, 0, edge ? -r * 0.7 : 0), 'black');
  row.forEach(([face, colour, lit], i) => {
    const up = (tall / 2 - i * STEP) * r, front = edge ? 0.012 : r * 0.7 + 0.006;
    if (r > 0.06) put(hood(r).translate(0, up, edge ? 0 : r * 0.7), 'black');
    LENSES[face].push({ at: new Matrix4().makeScale(r * 0.94, r * 0.94, 1).setPosition(0, up, front).premultiply(turn), colour, lit, says });
  });
}
const plinth = (x0: number, x1: number, z0: number, z1: number) => box('floor', x0, x1, FLOOR.road, FLOOR.pavement + 0.01, z0, z1);
const MESHES: { lenses: Lens[]; mesh: InstancedMesh }[] = [];

/** Adds the posts, the arms, the heads and the stop lines to the block. */
export function signals() {
  for (const { at: [x, z], dx, dz, arm, lanes, group, turn } of MASTS) {
    post(x, z, 0.085, BANDS);
    rod('steel', x, z, 0.08, FOOT + BANDS * BAND, arm + 0.12);
    const far = over(lanes, 'inner', dz);
    if (dx) box('steel', x - 0.06, x + 0.06, arm - 0.06, arm + 0.06, z, far - Math.sign(z - far) * 0.3); else box('steel', x, far - Math.sign(x - far) * 0.3, arm - 0.06, arm + 0.06, z - 0.06, z + 0.06);
    // A head hangs on the side that the drivers see. The post carries the kerb lane's heads.
    const [ax, az] = [x - dx * 0.24, z - dz * 0.24], mid = over(lanes, 'mid', dz);
    head(ax, HIGH, az, dx, dz, 0.13, CARS, cars(group), 'pale');
    head(ax, LOW, az, dx, dz, 0.05, CARS, cars(group));
    head(dx ? ax : mid, arm, dx ? mid : az, dx, dz, 0.15, CARS, cars(group), 'pale');
    head(dx ? ax : far, arm, dx ? far : az, dx, dz, 0.15, TURN, cars(turn), 'pale');
  }
  for (const { x, z, dx, dz, group, own } of PEOPLE) {
    if (own) post(x, z, 0.07, 5);
    head(x - dx * 0.22, 2.25, z - dz * 0.22, dx, dz, 0.1, MEN, people(group));
    // The push button faces those who wait at this end.
    box('yellow', x + dx * 0.1 - 0.06, x + dx * 0.1 + 0.06, 1.14, 1.34, z + dz * 0.1 - 0.06, z + dz * 0.1 + 0.06);
    box('black', x + dx * 0.16 - 0.03, x + dx * 0.16 + 0.03, 1.2, 1.26, z + dz * 0.16 - 0.03, z + dz * 0.16 + 0.03);
  }
  for (const { x, z, dx, dz, group } of TRAM_LIGHTS) {
    post(x, z, 0.07, 6);
    head(x - dx * 0.2, 2.55, z - dz * 0.2, dx, dz, 0.1, TRAMS, cars(group), 'yellow');
  }
  // A plinth guards the foot where no pavement does.
  const [px, pz] = POSTS.west, [near, , front, back] = TRAM_LIGHTS, W = AVENUE.median / 2;
  plinth(px - 0.45, px + 0.45, pz - 0.45, pz + 0.45);
  plinth(near.x - 0.35, near.x + 0.35, near.z - 0.35, near.z + 0.35);
  plinth(AVENUE.mid - W, AVENUE.mid + W, front.z - 0.28, front.z + 0.3);
  plinth(AVENUE.mid - W, AVENUE.mid + W, back.z - 0.8, back.z + 0.35);
  const half = (LANES.right.inner + LANES.left.inner) / 2, M = AVENUE.median / 2;
  box('paint', STOP.east + 0.1, STOP.east + 0.5, 0, 0.02, R0, half);
  box('paint', STOP.west - 0.5, STOP.west - 0.1, 0, 0.02, half, R1);
  box('paint', AVENUE.mid + M, K1, 0, 0.02, STOP.north - 0.5, STOP.north - 0.1);
  box('paint', K0, AVENUE.mid - M, 0, 0.02, STOP.south + 0.1, STOP.south + 0.5);
  for (const [face, lenses] of Object.entries(LENSES) as [Face, Lens[]][]) {
    const mesh = new InstancedMesh(FACES[face](), paint, lenses.length);
    lenses.forEach((l, i) => mesh.setMatrixAt(i, l.at));
    MESHES.push({ lenses, mesh });
    scene.add(mesh);
  }
  light(0);
}
const GROUPS = Object.keys(LIGHTS.green) as Group[];
let shown = '';
/** Lights each lamp for time t in seconds. */
export function light(t: number) {
  const now = GROUPS.map(g => lamp(g, t) + walk(g, t)).join();
  if (now === shown) return;
  shown = now;
  for (const { lenses, mesh } of MESHES) {
    lenses.forEach((l, i) => mesh.setColorAt(i, l.says(t) === l.lit ? l.colour : OFF));
    mesh.instanceColor!.needsUpdate = true;
  }
}
