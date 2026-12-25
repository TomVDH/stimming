// The lamps of the night: on the tram poles, on posts along the platforms, and under the viaduct over the avenue.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { AVENUE, FLIGHTS, FLOOR, holeOf, SQUARE_WIRE, STATION, UNDER, WIRE } from '../dims.ts';
import { box } from './grey.ts';
import { scene } from './world.ts';

/** Each lamp's middle in metres. Its light goes down. */
export const LAMPS: [number, number, number][] = [];
// Warm light on the street, and a paler one on the platforms.
export const WARM = new Color(0xffc58a), PALE = new Color(0xffe3c4);
const HIGH = 7.4, ARM = 1.7, POST = 4.4;
// Past the block the street fades out, so no lamp stands there.
const near = (x: number) => Math.abs(x) < 66;

/** An arm on a pole at x, z, with a lamp at its end. out is its way in z. */
function arm(x: number, z: number, out: number) {
  box('steel', x - 0.05, x + 0.05, WIRE.span + 0.2, HIGH + 0.1, z - 0.05, z + 0.05);
  box('steel', x - 0.04, x + 0.04, HIGH + 0.02, HIGH + 0.1, z, z + out * ARM);
  lamp(x, HIGH, z + out * ARM);
}
function lamp(x: number, y: number, z: number) {
  box('steel', x - 0.16, x + 0.16, y, y + 0.09, z - 0.34, z + 0.34);
  LAMPS.push([x, y - 0.02, z]);
}
const glow = new MeshBasicMaterial();
/** Adds the poles' arms, the posts and the heads. */
export function lamps() {
  for (const x of WIRE.poles.filter(near)) arm(x, WIRE.z, 1);
  const [a, b] = SQUARE_WIRE.rows;
  for (const x of SQUARE_WIRE.poles.filter(near)) { arm(x, a, 1); arm(x, b, -1); }
  for (const z of SQUARE_WIRE.front) for (const s of [-1, 1]) {
    box('steel', AVENUE.mid, AVENUE.mid + s * 2.6, HIGH + 0.02, HIGH + 0.1, z - 0.04, z + 0.04);
    lamp(AVENUE.mid + s * 2.6, HIGH, z);
  }
  for (const z of [-32, -48, -64]) lamp(AVENUE.mid, UNDER.station - 0.35, z);
  const holes = Object.values(FLIGHTS).filter(f => Math.max(f.y1, f.y2) > FLOOR.station - 0.1).map(f => holeOf(f, 1.2));
  for (const [p, q] of STATION.platforms) for (let x = -36; x <= 36; x += 12) {
    const z = (p + q) / 2, y = FLOOR.station;
    if (holes.some(h => x > h.a - 0.6 && x < h.b + 0.6 && z > h.c - 0.4 && z < h.d + 0.4)) continue;
    box('steel', x - 0.06, x + 0.06, y, y + POST + 0.1, z - 0.06, z + 0.06);
    for (const s of [-1, 1]) { box('steel', x - 0.03, x + 0.03, y + POST + 0.04, y + POST + 0.1, z, z + s * 1.5); lamp(x, y + POST, z + s * 1.5); }
  }
  const faces = new InstancedMesh(new BoxGeometry(0.24, 0.03, 0.58), glow, LAMPS.length), m = new Matrix4();
  LAMPS.forEach(([x, y, z], i) => { faces.setMatrixAt(i, m.makeTranslation(x, y, z)); faces.setColorAt(i, y > FLOOR.station ? PALE : WARM); });
  scene.add(faces);
}
/** Lights the lamps' faces: 0 is off. */
let lit = 0;
export const lightFaces = (k: number) => { lit = k; glow.color.setScalar(0.06 + 5 * k); };
/** Makes the faces times as bright for the wet street's mirror. A real lamp is far brighter than a screen shows. */
export const flareFaces = (times: number) => glow.color.setScalar(0.06 + 5 * lit * times);
