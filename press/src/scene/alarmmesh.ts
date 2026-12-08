// The alarm clock mesh: chrome bells that crumple, an enamel drum that
// squashes oval, a face glass that pops, and works that burst out.
import { CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { room } from '../env.ts';
import { ALARM, isPopped, isSpilled, squashOf } from '../alarm.ts';
import { makeBits } from './bits.ts';
import { bend, settle } from './crumple.ts';
import type { Bend } from './crumple.ts';
import { scene } from './world.ts';

const { r: R, depth: DZ, legs: LEGS, h: H } = ALARM;
// The drum centre at rest, its top, and the face plane.
const YC = LEGS + R, TOP = LEGS + 2 * R, ZF = DZ / 2;
// The crushed bells stay this thick on the drum.
const REM = 0.03;
// The drum never squashes thinner than this.
const HMIN = 0.2;

export const alarmGroup = new Group();
alarmGroup.visible = false;
scene.add(alarmGroup);

const enamel = new MeshPhysicalMaterial({ color: 0xc99a1e, roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.1, envMap: room, envMapIntensity: 0.6, side: DoubleSide });
const chrome = new MeshStandardMaterial({ color: 0xd0d4da, metalness: 1, roughness: 0.15, envMap: room, envMapIntensity: 1, side: DoubleSide });
const clear = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.16, envMap: room, envMapIntensity: 1.6, depthWrite: false });
const brass = new MeshStandardMaterial({ color: 0xc8a04a, metalness: 1, roughness: 0.32, envMap: room });

/* ---------- the dial ---------- */
// A cream dial: minute ticks, numerals, and hands at ten past ten.
const dialTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!, m = 256;
  const bg = g.createRadialGradient(m - 60, m - 80, 20, m, m, 256);
  bg.addColorStop(0, '#f7f0dc'); bg.addColorStop(1, '#ddd0ae');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#2a241a';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, l = i % 5 ? 14 : 30;
    g.lineWidth = i % 5 ? 2 : 6;
    g.beginPath(); g.moveTo(m + Math.sin(a) * 236, m - Math.cos(a) * 236); g.lineTo(m + Math.sin(a) * (236 - l), m - Math.cos(a) * (236 - l)); g.stroke();
  }
  g.fillStyle = '#2a241a';
  g.font = '700 54px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), m + Math.sin(a) * 168, m - Math.cos(a) * 168); }
  const hand = (a: number, l: number, w: number, col: string) => {
    g.save(); g.translate(m, m); g.rotate(a);
    g.fillStyle = col;
    g.beginPath(); g.moveTo(-w / 2, 24); g.lineTo(-w * 0.15, -l); g.lineTo(w * 0.15, -l); g.lineTo(w / 2, 24); g.fill();
    g.restore();
  };
  hand(Math.PI * 2 * (10 + 8 / 60) / 12, 120, 16, '#1a1610');
  hand(Math.PI * 2 * 8 / 60, 190, 11, '#1a1610');
  hand(Math.PI * 2 * 7 / 12, 150, 5, '#b3261e');
  g.beginPath(); g.arc(m, m, 14, 0, Math.PI * 2); g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
})();

/* ---------- the parts ---------- */
const clean = (g: BufferGeometry) => { g.deleteAttribute('uv'); return g; };
// The drum: an open can on its side, a back cap and rolled rims.
const drumGeo = mergeGeometries([
  clean(new CylinderGeometry(R, R, DZ, 96, 3, true).rotateX(Math.PI / 2)),
  clean(new CircleGeometry(R, 96).rotateY(Math.PI).translate(0, 0, -ZF)),
  clean(new TorusGeometry(R, 0.018, 8, 96).translate(0, 0, -ZF)),
])!.translate(0, YC, 0);
const bezelGeo = new TorusGeometry(R * 0.96, 0.034, 12, 96).translate(0, YC, ZF + 0.004);
const dialGeo = new CircleGeometry(R * 0.93, 96).translate(0, YC, ZF - 0.006);
// The face glass: a shallow dome.
const SAG = 0.04, GR = R * 0.93, RS = (GR * GR + SAG * SAG) / (2 * SAG);
const glassGeo = new SphereGeometry(RS, 64, 6, 0, Math.PI * 2, 0, Math.asin(GR / RS)).rotateX(Math.PI / 2).translate(0, YC, ZF - RS + SAG + 0.004);
// The bells, their posts and the hammer.
const topGeo = (() => {
  const list: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const bell = new SphereGeometry(0.2, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const rim = new TorusGeometry(0.2, 0.012, 8, 40).rotateX(Math.PI / 2);
    const nut = new CylinderGeometry(0.03, 0.03, 0.04, 12).translate(0, 0.21, 0);
    const b = mergeGeometries([clean(bell), clean(rim), clean(nut)])!.rotateZ(-s * 0.35).translate(s * 0.3, TOP + 0.04, 0);
    list.push(b, clean(new CylinderGeometry(0.015, 0.015, 0.1, 8).rotateZ(s * 0.5).translate(s * 0.25, TOP + 0.01, 0)));
  }
  list.push(clean(new CylinderGeometry(0.01, 0.01, 0.14, 8).translate(0, TOP + 0.07, 0.02)), clean(new SphereGeometry(0.035, 14, 10).translate(0, TOP + 0.15, 0.02)));
  return mergeGeometries(list)!;
})();
// Two splayed legs with ball feet.
const legGeo = (() => {
  const list: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    list.push(clean(new CylinderGeometry(0.018, 0.022, 0.14, 10).rotateZ(s * 0.75).translate(s * 0.27, 0.075, 0)));
    list.push(clean(new SphereGeometry(0.032, 12, 8).translate(s * 0.32, 0.032, 0)));
  }
  return mergeGeometries(list)!;
})();

interface Part { b: Bend; kind: 'drum' | 'top' | 'leg' }
const parts: Part[] = [];
function part(geo: BufferGeometry, mat: Material, kind: Part['kind'], shadow = true) {
  const m = new Mesh(geo, mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  if (!shadow) m.userData.noShadow = true;
  alarmGroup.add(m);
  parts.push({ b: bend(geo), kind });
  return m;
}
part(drumGeo, enamel, 'drum');
part(bezelGeo, chrome, 'drum');
part(dialGeo, new MeshStandardMaterial({ map: dialTex, roughness: 0.6, metalness: 0, envMap: room, envMapIntensity: 0.4 }), 'drum');
const glass = part(glassGeo, clear, 'drum', false);
part(topGeo, chrome, 'top');
part(legGeo, chrome, 'leg');

/* ---------- the squash ---------- */
// The drum ring keeps its length: it squashes to a stadium.
const P = 2 * Math.PI * R;
const S = { rho: R, L: 0, yb: LEGS, face: H, drop: 0, c: 0 };
function stadium(s: number, out: number[]) {
  const { rho, L } = S, q = Math.PI * rho / 2, yc = S.yb + rho;
  let a: number;
  if (s < q) { a = s / rho; out[0] = L / 2 + rho * Math.cos(a); out[1] = yc + rho * Math.sin(a); return; }
  s -= q;
  if (s < L) { out[0] = L / 2 - s; out[1] = yc + rho; return; }
  s -= L;
  if (s < 2 * q) { a = Math.PI / 2 + s / rho; out[0] = -L / 2 + rho * Math.cos(a); out[1] = yc + rho * Math.sin(a); return; }
  s -= 2 * q;
  if (s < L) { out[0] = -L / 2 + s; out[1] = yc - rho; return; }
  s -= L;
  a = -Math.PI / 2 + s / rho;
  out[0] = L / 2 + rho * Math.cos(a); out[1] = yc + rho * Math.sin(a);
}
function setSquash(d: number) {
  // The room the drum and legs have under the crushed bells.
  const room0 = H - d - REM;
  const hc = Math.min(2 * R, Math.max(HMIN, room0 - LEGS));
  S.yb = Math.max(0.02, Math.min(LEGS, room0 - hc));
  S.rho = hc / 2;
  S.L = (P - 2 * Math.PI * S.rho) / 2;
  S.face = H - d;
  S.drop = S.yb + hc - TOP;
  S.c = 0.02 * Math.min(1, squashOf(d) / ALARM.spill);
}
const pt = [0, 0];
function place(p: Part) {
  const { b, kind } = p, a = b.geo.attributes.position.array as Float32Array, r = b.rest;
  for (let i = 0; i < r.length; i += 3) {
    const x = r[i], y = r[i + 1], z = r[i + 2], j = i / 3;
    if (kind === 'drum') {
      // A drum point keeps its angle and its part of the radius.
      const dx = x, dy = y - YC, rr = Math.hypot(dx, dy), th = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
      stadium(R * th, pt);
      const k = rr / R, yc = S.yb + S.rho;
      a[i] = pt[0] * k + S.c * b.cx[j];
      a[i + 1] = yc + (pt[1] - yc) * k;
      a[i + 2] = z + S.c * b.cz[j];
    } else if (kind === 'top') {
      // The bells ride the drum top down, and flatten under the ram.
      const y1 = y + S.drop, e = Math.max(0, y1 - S.face);
      const c = Math.min(0.04, e * 0.4);
      a[i] = x + Math.sign(x) * e * 0.6 + c * b.cx[j];
      a[i + 1] = y1 - e;
      a[i + 2] = z + c * b.cz[j];
    } else {
      // The legs splay out as the drum bottom comes down.
      const k = S.yb / LEGS;
      a[i] = x * (1 + 0.8 * (1 - k));
      a[i + 1] = y * k;
      a[i + 2] = z;
    }
  }
  // At rest the parts keep their own normals.
  settle(b, S.face >= H - 1e-6);
}

/* ---------- the bits ---------- */
function gear(n: number, r: number, depth: number) {
  const s = new Shape();
  for (let i = 0; i <= n * 4; i++) {
    const a = i / (n * 4) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * 0.82;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.holes.push(new Path().absarc(0, 0, r * 0.2, 0, Math.PI * 2, true));
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  g.center();
  return g;
}
// The mainspring: a coil of blued steel strip.
const springGeo = (() => {
  const pts: Vector3[] = [];
  for (let t = 0; t <= 1; t += 1 / 240) { const a = t * Math.PI * 12, r = 0.015 + 0.08 * t; pts.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  return new TubeGeometry(new CatmullRomCurve3(pts), 400, 0.004, 4);
})();
const crystal = makeBits(new CylinderGeometry(GR * 0.98, GR * 0.98, 0.012, 48).rotateX(Math.PI / 2), clear, 1, 0.006);
const shards = makeBits((() => { const g = new ExtrudeGeometry(new Shape().moveTo(0, 0).lineTo(0.05, 0.01).lineTo(0.02, 0.04), { depth: 0.008, bevelEnabled: false }); g.center(); return g; })(), clear, 24, 0.004);
const gears = makeBits(gear(14, 0.07, 0.01), brass, 22, 0.005);
const pins = makeBits(new CylinderGeometry(0.008, 0.008, 0.07, 6), chrome, 12, 0.008);
const spring = makeBits(springGeo, new MeshStandardMaterial({ color: 0x2a3550, metalness: 1, roughness: 0.3, envMap: room }), 1, 0.004);
const allBits = [crystal, shards, gears, pins, spring];
for (const b of [crystal, shards]) { b.mesh.castShadow = false; b.mesh.userData.noShadow = true; }
for (const b of allBits) alarmGroup.add(b.mesh);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// From the face, flung forward with some spread.
const fromFace = (spread: number) => ({
  from: () => new Vector3(rnd(-0.25, 0.25) * (1 + S.L), S.yb + S.rho + rnd(-0.6, 0.6) * S.rho, ZF + 0.02),
  out: () => new Vector3(rnd(-spread, spread), rnd(0.2, 0.8), 1).normalize(),
});

/* ---------- the crush ---------- */
let popped = false, spilled = false;
function popGlass() {
  popped = true;
  glass.visible = false;
  crystal.fling(1, { from: () => new Vector3(0, S.yb + S.rho, ZF + 0.04), out: () => new Vector3(rnd(-0.2, 0.2), 0.6, 1).normalize(), speed: [1.4, 2], size: [1, 1], keep: true });
  shards.fling(14, { ...fromFace(0.8), speed: [0.6, 2.4], size: [0.5, 1.2], keep: true });
}
function spill() {
  spilled = true;
  gears.fling(20, { ...fromFace(1.2), speed: [0.8, 3.2], size: [0.4, 1.6], keep: true });
  pins.fling(10, { ...fromFace(1.4), speed: [0.8, 2.6], size: [0.8, 1.2], keep: true });
  // The mainspring jumps out, spinning.
  spring.fling(1, { ...fromFace(0.3), speed: [2.2, 2.8], size: [1, 1], keep: true });
}

// Show crush depth d.
export function shapeAlarm(d: number) {
  if (!popped && isPopped(d + 0.003)) popGlass();
  if (!spilled && isSpilled(d + 0.003)) spill();
  setSquash(d);
  for (const p of parts) place(p);
}
// One frame: the glass and the works fly. Returns true while busy.
export function stepAlarm(dt: number, face: number) {
  let busy = false;
  for (const b of allBits) busy = b.step(dt, face) || busy;
  return busy;
}
// A fresh clock: round, the glass in, the works inside.
export function newAlarm() {
  popped = spilled = false;
  glass.visible = true;
  for (const b of allBits) b.clear();
  shapeAlarm(0);
}
newAlarm();
