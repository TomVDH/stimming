// The pallets: galvanised trays with two wheel tracks.
// Each part is one instanced mesh, one instance for each pallet.
import { Box3, BufferGeometry, Color, InstancedMesh, Matrix4, Ray, Vector3 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from '../gpu.ts';
import { site } from '../site.ts';
import { BAY, DECK } from './dims.ts';
import { fades, levels } from './fade.ts';
import { box, dress, open, steel } from './steel.ts';
import { scene } from './world.ts';

/** A pallet's length and width. */
export const L = BAY.L - 0.3, W = BAY.D - 0.36;
// Ribs stand this high; tyres rest on their tops.
const RIB = 0.02, FLOOR = DECK - RIB;
// The end beams hold the arms. Their tops are a low bump for the wheels.
const END = { w: 0.17, h: DECK + 0.02 };

const gone = levels(site.pallets);
const zinc = dress(new MeshStandardNodeMaterial({ color: new Color(0x9ba1a4), metalness: 0.5 }), steel);

/** The meshes of all pallets. A garage may hang them in its own moving group. */
export const sets: InstancedMesh[] = [];
const fading = T.attribute('gone', 'float');
fades(zinc, fading);
/** Lets a part's material fade with its pallet. */
export const goes = (m: MeshStandardNodeMaterial) => { fades(m, fading); return m; };
/** One mesh with an instance for each pallet. */
export function many(list: BufferGeometry[], m: MeshStandardNodeMaterial) {
  const o = new InstancedMesh(mergeGeometries(list), m, site.pallets);
  o.geometry.setAttribute('gone', gone);
  for (const g of list) g.dispose();
  // The instances move, so one fixed sphere cannot cull them.
  o.frustumCulled = false;
  sets.push(o);
  scene.add(o);
  return o;
}

const tray: BufferGeometry[] = [];
box(tray, L - 2 * END.w, FLOOR - 0.03, W, 0, (FLOOR + 0.03) / 2, 0);
for (const s of [-1, 1]) {
  box(tray, END.w, END.h, W, s * (L - END.w) / 2, END.h / 2, 0);
  // A side lip keeps the wheels in; its foot is the tray's side beam.
  box(tray, L, 0.26, 0.05, 0, 0.13, s * (W / 2 - 0.025));
  box(tray, L, 0.03, 0.1, 0, 0.245, s * (W / 2 - 0.05));
}
// The hump between the tracks clears every car's floor.
box(tray, L - 2 * END.w, 0.05, 0.9, 0, FLOOR + 0.025, 0);
const RIBS = 30, STEP = (L - 2 * END.w) / RIBS;
for (let i = 0; i < RIBS; i++) for (const s of [-1, 1]) {
  box(tray, 0.05, RIB, 0.68, (i + 0.5 - RIBS / 2) * STEP, FLOOR + RIB / 2, s * 0.8);
  // The foot and the ends of a rib never show.
  open(tray, 3, 4, 5);
}
const trays = many(tray, zinc);

const at = new Matrix4(), none = new Matrix4().makeScale(0, 0, 0);
/** Puts pallet p at x, y and z, turned by h, and hidden by cut from 0 to 1. Returns false when it is gone. */
export function setTray(p: number, x: number, y: number, z: number, h = 0, cut = 0): boolean {
  gone.setX(p, cut);
  if (cut >= 1) { for (const o of sets) o.setMatrixAt(p, none); return false; }
  trays.setMatrixAt(p, at.makeRotationY(h).setPosition(x, y, z));
  return true;
}
const ground = new Box3(new Vector3(-L / 2, 0, -W / 2), new Vector3(L / 2, 1.2, W / 2)), own = new Ray(), back = new Matrix4(), spot = new Vector3();
/** The nearest of these pallets that a ray in the world hits, in the space over its tray. p is -1 for none. */
export function trayAt(ray: Ray, ps: number[]): { p: number; far: number } {
  const best = { p: -1, far: Infinity };
  for (const p of ps) {
    if (gone.getX(p) > 0.5) continue;
    trays.getMatrixAt(p, at);
    at.premultiply(trays.matrixWorld);
    if (!own.copy(ray).applyMatrix4(back.copy(at).invert()).intersectBox(ground, spot)) continue;
    const far = spot.applyMatrix4(at).distanceTo(ray.origin);
    if (far < best.far) { best.p = p; best.far = far; }
  }
  return best;
}
export function sendPallets() {
  for (const o of sets) o.instanceMatrix.needsUpdate = true;
  gone.needsUpdate = true;
}
