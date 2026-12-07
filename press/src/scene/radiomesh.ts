// The radio mesh: two plastic shells that split and fold,
// a chrome grille that buckles, a dial glass that pops, a battery that shoots out.
import { BoxGeometry, BufferAttribute, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, PlaneGeometry, RingGeometry, Shape, SRGBColorSpace, TorusGeometry, Vector2, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { BATT, RADIO } from '../radio.ts';
import { makeBits } from './bits.ts';
import { amp, bend, fold, roundBox, settle, smooth } from './crumple.ts';
import type { Bend } from './crumple.ts';
import { rrPath } from './tvset.ts';
import { scene } from './world.ts';

const { w: W, h: H, d: D } = RADIO;
// The shell seam, and the front face.
const SEAM = -0.03, ZF = D / 2;

export const radioGroup = new Group();
radioGroup.visible = false;
scene.add(radioGroup);
// The shells move apart when the case splits.
const frontG = new Group(), backG = new Group(), inside = new Group();
radioGroup.add(frontG, backG, inside);

const lacquer = (color: number, roughness: number, clearcoat: number) => new MeshPhysicalMaterial({
  color, roughness, metalness: 0, clearcoat, clearcoatRoughness: 0.12, envMap: room, envMapIntensity: 0.5,
});
const caseMat = lacquer(0x2a7d76, 0.35, 0.6);
const cream = lacquer(0xe6dcc4, 0.4, 0.3);
const chrome = new MeshStandardMaterial({ color: 0xc8ccd4, metalness: 1, roughness: 0.18, envMap: room, envMapIntensity: 0.9 });
const clear = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.22, envMap: room, envMapIntensity: 1.4, depthWrite: false });
const boardMat = new MeshStandardMaterial({ color: 0x2f5a35, roughness: 0.55, metalness: 0.1, envMap: room });

/* ---------- canvas faces ---------- */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// The grille: punched chrome, dark holes in rows.
const grilleTex = canvasTex(256, 256, g => {
  g.fillStyle = '#d8dce2';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#15171a';
  for (let y = 6; y < 256; y += 11) for (let x = (y / 11 % 2) * 5.5 + 6; x < 256; x += 11) {
    g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill();
  }
});
// The dial: a cream scale with kilocycle marks and a red needle.
const dialTex = canvasTex(512, 280, g => {
  g.fillStyle = '#efe6cf';
  g.fillRect(0, 0, 512, 280);
  g.strokeStyle = '#3a3226'; g.fillStyle = '#3a3226';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(40, 150); g.lineTo(472, 150); g.stroke();
  g.lineWidth = 2;
  for (let i = 0; i <= 40; i++) {
    const x = 40 + i * 10.8;
    g.beginPath(); g.moveTo(x, 150); g.lineTo(x, i % 5 ? 136 : 122); g.stroke();
  }
  g.font = '600 30px sans-serif';
  g.textAlign = 'center';
  ['55', '60', '70', '80', '100', '120', '140', '160'].forEach((n, i) => g.fillText(n, 40 + i * 61.7, 106));
  g.font = '600 22px sans-serif';
  g.fillText('KC', 256, 205);
  g.strokeStyle = '#b3261e'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(300, 60); g.lineTo(300, 220); g.stroke();
});
// The label strip: engraved type on brushed chrome.
const labelTex = canvasTex(512, 96, g => {
  g.fillStyle = '#b9bdc4';
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#2b2e33';
  g.font = '700 46px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SEVEN TRANSISTOR', 256, 50);
});

/* ---------- the bends ---------- */
// A bent part: its shell centre in z and depth, and grille weights.
interface Part { b: Bend; zc: number; hd: number; bulge?: Float32Array }
const parts: Part[] = [];
function part(g: Group, geo: BufferGeometry, mat: Material, zc: number, hd: number, grille = false) {
  const m = new Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  const p: Part = { b: bend(geo, 0.6), zc, hd };
  if (grille) {
    const r = p.b.rest, n = r.length / 3;
    p.bulge = new Float32Array(n);
    for (let i = 0; i < n; i++) p.bulge[i] = Math.max(0, 1 - (Math.hypot(r[i * 3] - GX, r[i * 3 + 1] - GY) / GR) ** 2);
  }
  parts.push(p);
  return m;
}
const K = { s: 1, a: 0, c: 0, g: 0, still: true };
function setBend(d: number, split: boolean) {
  K.s = (H - d) / H;
  // Hard plastic: shallow creases, a little crumple.
  K.a = Math.min(0.09, amp(H, H - d, 3));
  K.c = split ? 0.008 + 0.045 * Math.min(1, d / 0.5) : 0;
  K.g = split ? 0.03 + 0.1 * Math.min(1, d / 0.45) : 0;
  K.still = !split;
}
function place(p: Part) {
  const { b, zc, hd } = p, a = b.geo.attributes.position.array as Float32Array, r = b.rest;
  for (let i = 0; i < r.length / 3; i++) {
    const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2];
    // The creases wander round the shell.
    const off = K.a * fold(1.5 * y / H + 0.2 * b.cx[i]);
    const fx = smooth(0.6, 1, Math.abs(x) / (W / 2)), fz = smooth(0.4, 1, Math.abs(z - zc) / hd);
    a[i * 3] = x + Math.sign(x) * off * fx + K.c * b.cx[i];
    a[i * 3 + 1] = y * K.s;
    let z2 = z + Math.sign(z - zc) * off * fz + K.c * b.cz[i];
    // The grille buckles out from its middle.
    if (p.bulge) z2 += p.bulge[i] * (K.g + 1.5 * K.c * b.cz[i]);
    a[i * 3 + 2] = z2;
  }
  settle(b, K.still);
}

/* ---------- the set ---------- */
// The grille: its centre and radius on the front face.
const GX = -0.42, GY = 0.5, GR = 0.34;
const FC = (ZF + SEAM) / 2, FH = (ZF - SEAM) / 2, BC = (SEAM - ZF) / 2, BH = (ZF + SEAM) / 2;
part(frontG, roundBox(W, H, ZF - SEAM, 0.08, 30, 20, 8).translate(0, H / 2, FC), caseMat, FC, FH);
part(backG, roundBox(W, H, ZF + SEAM, 0.08, 30, 20, 6).translate(0, H / 2, BC), caseMat, BC, BH);
const grille = new MeshStandardMaterial({ map: grilleTex, metalness: 0.9, roughness: 0.3, envMap: room, envMapIntensity: 0.9 });
part(frontG, new RingGeometry(0, GR, 64, 16).translate(GX, GY, ZF + 0.008), grille, FC, FH, true);
part(frontG, new TorusGeometry(GR, 0.018, 8, 64).translate(GX, GY, ZF + 0.01), chrome, FC, FH);
// The dial: a scale plate, a chrome bezel, a clear window.
const DX = 0.42, DY = 0.62, DW = 0.62, DH = 0.34;
part(frontG, new PlaneGeometry(DW, DH, 12, 8).translate(DX, DY, ZF + 0.01), new MeshStandardMaterial({ map: dialTex, roughness: 0.55, metalness: 0, envMap: room, envMapIntensity: 0.4 }), FC, FH);
const ring = rrPath(DW + 0.06, DH + 0.06, 0.06, new Shape());
ring.holes.push(rrPath(DW, DH, 0.04, new Path()));
part(frontG, new ExtrudeGeometry(ring, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 8 }).translate(DX, DY, ZF + 0.002), chrome, FC, FH);
const winGeo = () => new ExtrudeGeometry(rrPath(DW, DH, 0.04, new Shape()), { depth: 0.008, bevelEnabled: false, curveSegments: 8 });
const win = new Mesh(winGeo().translate(DX, DY, ZF + 0.026), clear);
win.userData.noShadow = true;
frontG.add(win);
part(frontG, new PlaneGeometry(0.5, 0.09, 4, 1).translate(DX, 0.3, ZF + 0.01), new MeshStandardMaterial({ map: labelTex, metalness: 0.8, roughness: 0.32, envMap: room }), FC, FH);
// Two cream thumbwheels stand out of the right side.
for (const y of [0.72, 0.4]) part(frontG, new CylinderGeometry(0.15, 0.15, 0.05, 40).rotateX(Math.PI / 2).translate(W / 2 - 0.12, y, 0.1), cream, FC, FH);

// Inside: the board and the 9 V battery at the seam.
part(inside, new BoxGeometry(1.0, 0.75, 0.025, 10, 8, 1).translate(-0.2, 0.45, SEAM), boardMat, SEAM, 1);
// The battery: a dark wrap and two silver snaps, in vertex colours.
function battery() {
  const tint = (g: BufferGeometry, c: number) => {
    const col = new Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(a, i * 3);
    g.setAttribute('color', new BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const { w, h, d } = BATT;
  return mergeGeometries([
    tint(new BoxGeometry(w, h, d), 0x1d2a4a),
    tint(new BoxGeometry(w * 1.01, h * 0.18, d * 1.01).translate(0, -h * 0.41, 0), 0x9aa0a8),
    tint(new CylinderGeometry(0.03, 0.03, 0.03, 12).translate(-0.06, h / 2 + 0.015, 0), 0xd0d4da),
    tint(new CylinderGeometry(0.034, 0.034, 0.03, 6).translate(0.06, h / 2 + 0.015, 0), 0xd0d4da),
  ])!;
}
const battMat = new MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.4, envMap: room });
const BP = new Vector3(0.55, 0.03 + BATT.h / 2, SEAM);
const batt = new Mesh(battery(), battMat);
batt.position.copy(BP);
batt.castShadow = batt.receiveShadow = true;
inside.add(batt);

/* ---------- the bits ---------- */
function plate(pts: number[][], depth: number) {
  const g = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false });
  g.center();
  return g;
}
const chips = makeBits(plate([[0, 0], [0.08, 0.012], [0.068, 0.06], [0.012, 0.05]], 0.02), caseMat, 60, 0.01);
const shards = makeBits(plate([[0, 0], [0.06, 0.01], [0.02, 0.05]], 0.008), clear, 30);
const winBit = makeBits(winGeo().center(), clear, 1, 0.004);
const battBit = makeBits(battery(), battMat, 1, BATT.d / 2);
const caps = makeBits(new CylinderGeometry(0.035, 0.035, 0.1, 12), new MeshStandardMaterial({ color: 0x1c2f6b, roughness: 0.35, metalness: 0.2, envMap: room }), 12, 0.035);
const boardBits = makeBits(new BoxGeometry(0.1, 0.06, 0.012), boardMat, 10);
const allBits = [chips, shards, winBit, battBit, caps, boardBits];
for (const b of [shards, winBit]) {
  b.mesh.castShadow = false;
  b.mesh.userData.noShadow = true;
}
for (const b of allBits) radioGroup.add(b.mesh);

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const at = (p: Vector3) => () => p.clone();
const toward = (x: number, y: number, z: number, spread: number) => () => new Vector3(x + rnd(-spread, spread), y + rnd(0, spread), z + rnd(-spread, spread)).normalize();

/* ---------- the crush ---------- */
let split = false, popped = false;
// The shell gaps now, and where they head.
const gap = { f: 0, b: 0, tf: 0, tb: 0 };
function splitCase() {
  split = true;
  win.visible = false;
  const wp = new Vector3(DX, DY, ZF + 0.02 + gap.tf);
  winBit.fling(1, { from: at(wp), out: toward(0.2, 0.5, 1, 0.2), speed: [1.2, 1.8], size: [1, 1], keep: true });
  shards.fling(16, { from: () => wp.clone().add(new Vector3(rnd(-0.3, 0.3), rnd(-0.17, 0.17), 0)), out: toward(0, 0.5, 1, 0.6), speed: [0.6, 2.2], size: [0.5, 1.2], keep: true });
  chips.fling(10, { from: () => new Vector3(rnd(-W / 2, W / 2), H - 0.04, SEAM), out: toward(0, 0.8, 0, 0.9), speed: [0.6, 1.8], size: [0.4, 0.9], keep: true });
}
function pop() {
  popped = true;
  batt.visible = false;
  // The battery bursts out through the right wall.
  battBit.fling(1, { from: at(BP.clone().setY(BP.y * K.s)), out: toward(1, 0.25, 0.1, 0.1), speed: [2.6, 3.4], size: [1, 1], keep: true });
  chips.fling(18, { from: () => new Vector3(W / 2, rnd(0.08, 0.45), rnd(SEAM - 0.1, SEAM + 0.15)), out: toward(1, 0.4, 0, 0.6), speed: [0.8, 2.6], size: [0.5, 1.4], keep: true });
  caps.fling(10, { from: () => new Vector3(rnd(-0.6, 0.6), 0.15, SEAM + rnd(-0.1, 0.1)), out: () => new Vector3(rnd(-1, 1), rnd(0.3, 0.7), rnd(-1, 1)).normalize(), speed: [0.6, 2], size: [0.8, 1.2], keep: true });
  boardBits.fling(8, { from: () => new Vector3(rnd(-0.6, 0.4), 0.1, SEAM), out: () => new Vector3(rnd(-1, 1), rnd(0.3, 0.6), rnd(-1, 1)).normalize(), speed: [0.5, 1.8], size: [0.7, 1.3], keep: true });
}

// Show crush depth d.
export function shapeRadio(d: number) {
  if (!split && d >= RADIO.split - 0.002) splitCase();
  if (!popped && d >= RADIO.pop - 0.003) pop();
  setBend(d, split);
  for (const p of parts) place(p);
  // The shells spread wider as the crush goes on.
  gap.tf = split ? 0.04 + 0.08 * Math.min(1, d / 0.5) : 0;
  gap.tb = split ? 0.02 + 0.03 * Math.min(1, d / 0.5) : 0;
  if (reduced()) { gap.f = gap.tf; gap.b = gap.tb; }
  frontG.position.z = gap.f;
  backG.position.z = -gap.b;
}
// One frame: the shells ease apart and the bits fly. Returns true while busy.
export function stepRadio(dt: number, face: number) {
  let busy = false;
  for (const b of allBits) busy = b.step(dt, face) || busy;
  const k = 1 - Math.exp(-18 * dt);
  gap.f += (gap.tf - gap.f) * k;
  gap.b += (gap.tb - gap.b) * k;
  frontG.position.z = gap.f;
  backG.position.z = -gap.b;
  if (Math.abs(gap.tf - gap.f) + Math.abs(gap.tb - gap.b) > 1e-4) busy = true;
  return busy;
}
// A fresh radio: whole, with its dial glass and battery.
export function newRadio() {
  split = popped = false;
  win.visible = batt.visible = true;
  for (const b of allBits) b.clear();
  gap.f = gap.b = 0;
  shapeRadio(0);
}
newRadio();
