// The toaster mesh: a chrome shell that buckles and dents, a lever that
// snaps off, and a crumb tray that shoots out with crumbs and mica.
import { BoxGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { room } from '../env.ts';
import { isShot, isSnapped, isBuckled, TOAST } from '../toaster.ts';
import { makeBits } from './bits.ts';
import { amp, bend, fold, roundBox, settle, smooth } from './crumple.ts';
import type { Bend } from './crumple.ts';
import { scene } from './world.ts';

const { w: W, h: H, d: D, feet: F } = TOAST;
// The shell height, and its front face.
const HS = H - F, ZF = D / 2;

export const toasterGroup = new Group();
toasterGroup.visible = false;
scene.add(toasterGroup);

const chrome = new MeshStandardMaterial({ color: 0xd4d8de, metalness: 1, roughness: 0.12, envMap: room, envMapIntensity: 1.1 });
const black = new MeshStandardMaterial({ color: 0x141518, roughness: 0.45, metalness: 0, envMap: room, envMapIntensity: 0.5 });
const slotMat = new MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0 });

/* ---------- the bend ---------- */
const parts: Bend[] = [];
function part(geo: BufferGeometry, mat: Material) {
  const m = new Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  toasterGroup.add(m);
  parts.push(bend(geo, 0.45));
  return m;
}
const K = { s: 1, a: 0, c: 0, still: true };
function setBend(d: number) {
  K.s = Math.max(0.05, (HS - d) / HS);
  // Sheet steel: big sharp creases, few small dents.
  K.a = Math.min(0.12, amp(HS, HS - d, 4));
  K.c = isBuckled(d) ? 0.006 + 0.022 * Math.min(1, d / 0.6) : 0;
  K.still = !isBuckled(d);
}
function place(b: Bend) {
  const a = b.geo.attributes.position.array as Float32Array, r = b.rest;
  for (let i = 0; i < r.length; i += 3) {
    const x = r[i], y = r[i + 1], z = r[i + 2], j = i / 3;
    // The feet keep their size; the shell above them squashes.
    const u = Math.max(0, (y - F) / HS);
    const off = K.a * fold(2 * u + 0.25 * b.cx[j]);
    const fx = smooth(0.6, 1, Math.abs(x) / (W / 2)), fz = smooth(0.4, 1, Math.abs(z) / (D / 2));
    a[i] = x + Math.sign(x) * off * fx + K.c * b.cx[j];
    a[i + 1] = y < F ? y : F + (y - F) * K.s;
    a[i + 2] = z + Math.sign(z) * off * fz + K.c * b.cz[j];
  }
  settle(b, K.still);
}

/* ---------- the toaster ---------- */
const clean = (g: BufferGeometry) => { g.deleteAttribute('uv'); return g; };
part(roundBox(W, HS, D, 0.14, 32, 24, 18).translate(0, F + HS / 2, 0), chrome);
// Two bread slots on top.
part(mergeGeometries([-0.17, 0.17].map(z => clean(new PlaneGeometry(1.2, 0.12, 12, 2).rotateX(-Math.PI / 2).translate(0, H + 0.004, z))))!, slotMat);
// The lever slot and the browning dial on the front.
part(new PlaneGeometry(0.05, 0.5, 1, 6).translate(0.55, F + 0.6, ZF + 0.004), slotMat);
part(mergeGeometries([
  clean(new CylinderGeometry(0.08, 0.085, 0.05, 28).rotateX(Math.PI / 2).translate(0.55, F + 0.22, ZF + 0.02)),
  clean(new BoxGeometry(0.012, 0.06, 0.012).translate(0.55, F + 0.26, ZF + 0.048)),
])!, black);
// Four rubber feet.
part(mergeGeometries([-1, 1].flatMap(sx => [-1, 1].map(sz => clean(new CylinderGeometry(0.05, 0.05, F, 14).translate(sx * (W / 2 - 0.2), F / 2, sz * (D / 2 - 0.15))))))!, black);
// The lever knob, up, and the crumb tray lip.
const knobGeo = roundBox(0.24, 0.08, 0.16, 0.03, 4, 2, 3);
const knob = part(knobGeo.clone().translate(0.55, F + 0.82, ZF + 0.08), black);
const tray = part(mergeGeometries([
  clean(new BoxGeometry(0.9, 0.035, 0.05).translate(0, F + 0.07, ZF + 0.02)),
  clean(new BoxGeometry(0.3, 0.05, 0.04).translate(0, F + 0.07, ZF + 0.06)),
])!, chrome);

/* ---------- the bits ---------- */
// The tray, thin in z so it lies flat.
const trayBit = makeBits(mergeGeometries([clean(new BoxGeometry(0.9, 0.75, 0.025)), clean(new BoxGeometry(0.3, 0.06, 0.06).translate(0, 0.39, 0.02))])!, chrome, 1, 0.0125);
const knobBit = makeBits(knobGeo.clone().rotateX(Math.PI / 2), black, 1, 0.04);
const crumbMat = (c: number) => new MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0 });
const crumbs = makeBits(new IcosahedronGeometry(0.016, 0), crumbMat(0x8a5a2b), 60, 0.014);
const burnt = makeBits(new IcosahedronGeometry(0.012, 0), crumbMat(0x2e1d10), 40, 0.01);
// Mica: pale amber flakes from the heating cards.
const mica = makeBits(new BoxGeometry(0.06, 0.04, 0.003), new MeshStandardMaterial({ color: 0xd8c08a, roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.8, side: DoubleSide, envMap: room }), 16, 0.002);
const allBits = [trayBit, knobBit, crumbs, burnt, mica];
for (const b of allBits) toasterGroup.add(b.mesh);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/* ---------- the crush ---------- */
let snapped = false, shot = false;
function snap() {
  snapped = true;
  knob.visible = false;
  const y = F + 0.82 * K.s;
  knobBit.fling(1, { from: () => new Vector3(0.55, y, ZF + 0.08), out: () => new Vector3(0.5, 0.6, 1).normalize(), speed: [1.6, 2.2], size: [1, 1], keep: true });
}
function shoot() {
  shot = true;
  tray.visible = false;
  const y = F + 0.06;
  // The tray shoots out flat, hops off the bed, and lands on the floor.
  trayBit.fling(1, { from: () => new Vector3(0, y, ZF), out: () => new Vector3(0, 0.3, 1).normalize(), speed: [2.2, 2.6], size: [1, 1], keep: true, flat: true });
  const low = { from: () => new Vector3(rnd(-0.45, 0.45), y, ZF), out: () => new Vector3(rnd(-0.5, 0.5), rnd(0.1, 0.5), 1).normalize(), keep: true };
  crumbs.fling(50, { ...low, speed: [0.6, 2.6], size: [0.5, 1.4] });
  burnt.fling(32, { ...low, speed: [0.6, 2.6], size: [0.6, 1.4] });
  mica.fling(12, { from: () => new Vector3(rnd(-0.5, 0.5), y + 0.1, rnd(-0.2, 0.2)), out: () => new Vector3(rnd(-1, 1), rnd(0.4, 0.9), rnd(-1, 1)).normalize(), speed: [0.6, 1.8], size: [0.6, 1.4], keep: true });
}

// Show crush depth d.
export function shapeToaster(d: number) {
  setBend(d);
  if (!snapped && isSnapped(d + 0.002)) snap();
  if (!shot && isShot(d + 0.003)) shoot();
  for (const b of parts) place(b);
}
// One frame: the bits fly. Returns true while busy.
export function stepToaster(dt: number, face: number) {
  let busy = false;
  for (const b of allBits) busy = b.step(dt, face) || busy;
  return busy;
}
// A fresh toaster: whole, the lever up, the tray in.
export function newToaster() {
  snapped = shot = false;
  knob.visible = tray.visible = true;
  for (const b of allBits) b.clear();
  shapeToaster(0);
}
newToaster();
