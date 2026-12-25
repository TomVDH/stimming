// The lamps of the night: on the tram poles, on posts of their own, along the platforms, and under the viaduct over the avenue.
import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, Vector2, Vector3 } from 'three';
import { AVENUE, FLIGHTS, FLOOR, holeOf, SQUARE_WIRE, STATION, UNDER, WIRE } from '../dims.ts';
import { LAMP_POSTS } from '../furniture.ts';
import { add, box } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

/** Each lamp's middle in metres. Its light goes down. */
export const LAMPS: [number, number, number][] = [];
// Warm light on the street, and a paler one on the platforms.
export const WARM = new Color(0xffc58a), PALE = new Color(0xffe3c4);
const HIGH = 7.4, ARM = 1.7, POST = 4.4, PARK_HIGH = 5;
// Past the block the street fades out, so no lamp stands there.
const near = (x: number) => Math.abs(x) < 66;

/** An arm on a pole at x, z, with a lamp at its end. out is its way in z. */
function arm(x: number, z: number, out: number) {
  box('steel', x - 0.05, x + 0.05, WIRE.span + 0.2, HIGH + 0.1, z - 0.05, z + 0.05);
  tube('steel', [x, HIGH + 0.06, z], [x, HIGH + 0.06, z + out * ARM], 0.035, 0.03);
  lamp(x, HIGH, z + out * ARM, 0, out);
}
/** A round bar from a to b. It narrows from r0 to r1. */
function tube(tone: Tone, a: [number, number, number], b: [number, number, number], r0: number, r1: number) {
  const p = new Vector3(...a), way = new Vector3(...b).sub(p), long = way.length();
  add(new CylinderGeometry(r1, r0, long, 8).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize())).translate(...a), tone);
}
// The way that each head points, for its face.
const TURNS: number[] = [];
/** A slim head with its light's middle at x, z. It points along dx, dz, away from its arm. */
function lamp(x: number, y: number, z: number, dx = 0, dz = 1, tone: Tone = 'steel') {
  const turn = Math.atan2(dx, dz), s = new Shape([[-0.06, -0.42], [0.06, -0.42], [0.15, -0.2], [0.16, 0.24], [0.1, 0.37], [-0.1, 0.37], [-0.16, 0.24], [-0.15, -0.2]].map(p => new Vector2(p[0], -p[1])));
  add(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 1 }).rotateX(-Math.PI / 2).rotateY(turn).translate(x, y + 0.02, z), tone);
  LAMPS.push([x, y - 0.02, z]);
  TURNS.push(turn);
}
/** A street lamp on its own grey post: a bent arm over the road, or a flat round head in the park. */
function post({ x, z, dz }: (typeof LAMP_POSTS)[number]) {
  const y = FLOOR.pavement, high = dz ? 7.9 : PARK_HIGH;
  tube('zinc', [x, y, z], [x, y + 1.1, z], 0.085, 0.08);
  tube('zinc', [x, y + 1.1, z], [x, high, z], 0.065, 0.045);
  if (dz) {
    // The arm leaves the post in a bend.
    const at = (t: number): [number, number, number] => [x, high + 0.45 * Math.sin(t), z + dz * 0.45 * (1 - Math.cos(t))];
    for (let i = 0; i < 4; i++) tube('zinc', at(i * Math.PI / 8), at((i + 1) * Math.PI / 8), 0.045 - i * 0.002, 0.043 - i * 0.002);
    tube('zinc', at(Math.PI / 2), [x, high + 0.5, z + dz * 1.65], 0.037, 0.03);
    lamp(x, high + 0.45, z + dz * 2, 0, dz, 'zinc');
  } else {
    add(new CylinderGeometry(0.3, 0.34, 0.07, 20).translate(x, high + 0.035, z), 'zinc');
    add(new CylinderGeometry(0.05, 0.3, 0.06, 20).translate(x, high + 0.1, z), 'zinc');
    LAMPS.push([x, high - 0.02, z]);
    TURNS.push(0);
  }
}
const glow = new MeshBasicMaterial();
/** Adds the poles' arms, the posts and the heads. */
export function lamps() {
  for (const x of WIRE.poles.filter(near)) arm(x, WIRE.z, 1);
  const [a, b] = SQUARE_WIRE.rows;
  for (const x of SQUARE_WIRE.poles.filter(near)) { arm(x, a, 1); arm(x, b, -1); }
  for (const z of SQUARE_WIRE.front) for (const s of [-1, 1]) {
    box('steel', AVENUE.mid, AVENUE.mid + s * 2.6, HIGH + 0.02, HIGH + 0.1, z - 0.04, z + 0.04);
    lamp(AVENUE.mid + s * 2.6, HIGH, z, s, 0);
  }
  for (const z of [-32, -48, -64]) lamp(AVENUE.mid, UNDER.station - 0.35, z);
  LAMP_POSTS.forEach(post);
  const holes = Object.values(FLIGHTS).filter(f => Math.max(f.y1, f.y2) > FLOOR.station - 0.1).map(f => holeOf(f, 1.2));
  for (const [p, q] of STATION.platforms) for (let x = -36; x <= 36; x += 12) {
    const z = (p + q) / 2, y = FLOOR.station;
    if (holes.some(h => x > h.a - 0.6 && x < h.b + 0.6 && z > h.c - 0.4 && z < h.d + 0.4)) continue;
    box('steel', x - 0.06, x + 0.06, y, y + POST + 0.1, z - 0.06, z + 0.06);
    for (const s of [-1, 1]) { box('steel', x - 0.03, x + 0.03, y + POST + 0.04, y + POST + 0.1, z, z + s * 1.5); lamp(x, y + POST, z + s * 1.5, 0, s); }
  }
  const faces = new InstancedMesh(new BoxGeometry(0.24, 0.03, 0.58), glow, LAMPS.length), m = new Matrix4();
  LAMPS.forEach(([x, y, z], i) => { faces.setMatrixAt(i, m.makeRotationY(TURNS[i]).setPosition(x, y, z)); faces.setColorAt(i, y > FLOOR.station ? PALE : WARM); });
  scene.add(faces);
}
/** Lights the lamps' faces: 0 is off. */
let lit = 0;
export const lightFaces = (k: number) => { lit = k; glow.color.setScalar(0.06 + 5 * k); };
/** Makes the faces times as bright for the wet street's mirror. A real lamp is far brighter than a screen shows. */
export const flareFaces = (times: number) => glow.color.setScalar(0.06 + 5 * lit * times);
