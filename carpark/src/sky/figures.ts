// The owners as small figures: a body with a head, and two legs that swing as they walk.
import { CapsuleGeometry, Color, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../scene/world.ts';
import { FLATS } from './dims.ts';

const MOST = FLATS + 6, HIP = 0.86;
const coats = [0x37475a, 0x8b3e30, 0x5d6b4a, 0xb7a889, 0x2c2e31, 0x7b5a72, 0x9a7a3c].map(c => new Color(c)), skins = [0xc99a78, 0x8a5b3e, 0xe0b797, 0x5d3b29].map(c => new Color(c)), jeans = [0x2b3442, 0x3f3b36, 0x55585c].map(c => new Color(c));
const matt = () => new MeshStandardNodeMaterial({ roughness: 0.9 });
const many = (list: BufferGeometry[]) => { const o = new InstancedMesh(mergeGeometries(list), matt(), MOST); o.frustumCulled = false; scene.add(o); return o; };
const arm = (s: number) => new CapsuleGeometry(0.048, 0.5, 4, 8).rotateZ(s * 0.1).translate(s * 0.235, 1.14, 0);
const bodies = many([new CapsuleGeometry(0.165, 0.34, 6, 14).scale(1.05, 1, 0.72).translate(0, 1.17, 0), arm(-1), arm(1)]);
const heads = many([new SphereGeometry(0.112, 16, 12).scale(0.92, 1.12, 1).translate(0, 1.61, 0)]);
// A leg hangs from the hip, so it turns there.
const legs = [-1, 1].map(s => many([new CapsuleGeometry(0.07, 0.66, 4, 10).translate(s * 0.085, -0.42, 0)]));
const all = [bodies, heads, ...legs], at = new Matrix4(), turn = new Quaternion(), swing = new Quaternion(), UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), one = new Vector3(), place = new Vector3();
let n = 0;
/** Starts a new picture of the people. */
export const clearPeople = () => { n = 0; };
/** Adds the owner of flat p at a place. face: the turn about y, 0 to the front. walk: the metres gone, or -1 for someone who stands. */
export function addPerson(p: number, x: number, y: number, z: number, face: number, walk: number) {
  if (n >= MOST) return;
  const tall = 0.94 + 0.12 * ((p * 0.618) % 1);
  turn.setFromAxisAngle(UP, face);
  at.compose(place.set(x, y, z), turn, one.setScalar(tall));
  bodies.setMatrixAt(n, at);
  heads.setMatrixAt(n, at);
  for (const [i, o] of legs.entries()) {
    swing.setFromAxisAngle(X, walk < 0 ? 0 : (i ? 1 : -1) * 0.5 * Math.sin(walk * 4.4)).premultiply(turn);
    o.setMatrixAt(n, at.compose(place.set(x, y + HIP * tall, z), swing, one.setScalar(tall)));
    o.setColorAt(n, jeans[p % 3]);
  }
  bodies.setColorAt(n, coats[(p * 5) % 7]);
  heads.setColorAt(n, skins[(p * 3 + (p >> 2)) % 4]);
  n++;
}
/** Sends the people to the graphics card. */
export function sendPeople() {
  for (const o of all) { o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
}
