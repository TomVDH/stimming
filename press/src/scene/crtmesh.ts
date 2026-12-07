// The CRT mesh: a TV tree set that cracks, implodes and folds flat.
// Glass, phosphor dust and case chips fly; a puff hangs in the air.
import { AdditiveBlending, BoxGeometry, CanvasTexture, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, PlaneGeometry, Shape, Sprite, SpriteMaterial, Vector2, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { CASE, CRT } from '../crt.ts';
import { makeBits } from './bits.ts';
import type { Spray } from './bits.ts';
import { buildSet, rrPath, ZO } from './tvset.ts';
import { scene } from './world.ts';

export const crtGroup = new Group();
crtGroup.visible = false;
scene.add(crtGroup);

const lacquer = (color: number, roughness: number, clearcoat: number) => new MeshPhysicalMaterial({
  color, roughness, metalness: 0, clearcoat, clearcoatRoughness: 0.14, envMap: room, envMapIntensity: 0.5,
});
// The TV tree case: a deep red lacquer, a darker bezel, cream knobs.
const caseMat = lacquer(0x7a2a22, 0.42, 0.7);
const mats: Record<string, Material> = {
  bezel: lacquer(0x2b1613, 0.36, 0.4),
  trim: lacquer(0xd6cab0, 0.4, 0.25),
  metal: new MeshStandardMaterial({ color: 0xb8bcc8, metalness: 1, roughness: 0.2, envMap: room, envMapIntensity: 0.8 }),
  dark: new MeshStandardMaterial({ color: 0x161618, roughness: 0.6, metalness: 0, envMap: room, envMapIntensity: 0.4 }),
};
// The tube face: dark grey-green glass with a hard gloss.
const screenMat = new MeshPhysicalMaterial({ color: 0x1c2320, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMap: room, envMapIntensity: 1.2 });
// Inside the tube: black graphite coat. It glows for the flash.
const holeMat = new MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.75, metalness: 0, emissive: 0xa8c0ff, emissiveIntensity: 0 });
// Tube glass is thick and leaded: grey-green at the edges.
const glassMat = new MeshPhysicalMaterial({
  color: 0xe2ebe6, roughness: 0.05, metalness: 0, transmission: 0.75, ior: 1.55, thickness: 0.02,
  attenuationColor: 0x7f9a8c, attenuationDistance: 0.12, side: DoubleSide, envMap: room, envMapIntensity: 1.6,
});

const { caseGeo, front, screen, rect: R } = buildSet();
const { w: W, h: H, d: D } = CASE;

/* ---------- crumple noise ---------- */
function hash(x: number, y: number, z: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const ease = (t: number) => t * t * (3 - 2 * t);
// Value noise in three axes, from 0 to 1.
function vnoise(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = ease(x - xi), fy = ease(y - yi), fz = ease(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz, s);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy), l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
// Two octaves, from -1 to 1: big dents and fine creases.
const crumple = (x: number, y: number, z: number, s: number) => (vnoise(x * 6, y * 6, z * 6, s) * 2 - 1) * 0.7 + (vnoise(x * 13, y * 13, z * 13, s + 9) * 2 - 1) * 0.3;

/* ---------- the bend ---------- */
// A geometry that bends: its rest shape, rest normals, crumple per vertex.
interface Bend { geo: BufferGeometry; rest: Float32Array; nrm: Float32Array; cx: Float32Array; cz: Float32Array }
function bend(geo: BufferGeometry): Bend {
  const rest = (geo.attributes.position.array as Float32Array).slice(), nrm = (geo.attributes.normal.array as Float32Array).slice();
  const n = rest.length / 3, cx = new Float32Array(n), cz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
    cx[i] = crumple(x, y, z, 1);
    cz[i] = crumple(x, y, z, 2);
  }
  return { geo, rest, nrm, cx, cz };
}
// The top band folds first; the walls under it fold once the tube fails.
const B = 0.16, L0 = H - B;
// The fold depth of a strip of length L pressed to l, in n folds.
const amp = (L: number, l: number, n: number) => L / (2 * n) * Math.sqrt(Math.max(0, 1 - (l / L) ** 2));
const smooth = (a: number, b: number, x: number) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
// A fold wave with sharp creases, in step with sin(2 pi p).
const fold = (p: number) => 4 * Math.abs((((p - 0.25) % 1) + 1) % 1 - 0.5) - 1;
const K = { ls: 1, bs: 1, lo: L0, al: 0, ab: 0, cl: 0, cb: 0, still: true };
function setBend(d: number, cracked: boolean) {
  const bl = Math.min(d, CRT.implode), ll = Math.max(0, d - CRT.implode);
  K.ls = (L0 - ll) / L0;
  K.bs = (B - bl) / B;
  K.lo = L0 - ll;
  K.al = amp(L0, L0 - ll, 4);
  K.ab = amp(B, B - bl, 2);
  K.cl = 0.11 * Math.min(1, ll / 0.3);
  K.cb = (cracked ? 0.012 + 0.1 * bl : 0) + K.cl;
  K.still = !cracked;
}
function place(b: Bend) {
  const pos = b.geo.attributes.position, a = pos.array as Float32Array, r = b.rest;
  for (let i = 0; i < r.length / 3; i++) {
    const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2];
    let y2, off, c;
    if (y < L0) {
      y2 = y * K.ls;
      // The creases wander round the case.
      off = K.al * fold(2 * y / L0 + 0.2 * b.cx[i]);
      c = K.cl;
    } else {
      const u = Math.min(1, (y - L0) / B);
      y2 = K.lo + (y - L0) * K.bs;
      off = K.ab * fold(u + 0.2 * b.cx[i]);
      c = K.cb;
    }
    // The walls fold out and in; the middle of the case keeps still.
    const fx = smooth(0.55, 1, Math.abs(x) / (W / 2)), fz = smooth(0.55, 1, Math.abs(z - ZO) / (D / 2));
    a[i * 3] = x + Math.sign(x) * off * fx + c * b.cx[i];
    a[i * 3 + 1] = y2;
    a[i * 3 + 2] = z + Math.sign(z - ZO) * off * fz + c * b.cz[i];
  }
  pos.needsUpdate = true;
  // Until the crack the parts keep their own smooth normals.
  if (K.still) (b.geo.attributes.normal.array as Float32Array).set(b.nrm);
  else b.geo.computeVertexNormals();
  b.geo.attributes.normal.needsUpdate = true;
  b.geo.computeBoundingSphere();
}

/* ---------- the meshes ---------- */
const bends: Bend[] = [];
function part(geo: BufferGeometry, mat: Material) {
  const m = new Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  crtGroup.add(m);
  bends.push(bend(geo));
  return m;
}
part(caseGeo, caseMat);
for (const k of Object.keys(front) as (keyof typeof front)[]) part(front[k], mats[k]);
const glassFace = new Mesh(screen, screenMat);
glassFace.receiveShadow = true;
crtGroup.add(glassFace);
// The hole sits just proud of the case front, inside the bezel.
const holeGeo = new PlaneGeometry(R.sw, R.sh, 10, 8).translate(R.sx, R.sy, ZO + D / 2 + 0.003);
const hole = part(holeGeo, holeMat);
hole.userData.noShadow = true;

// The jagged glass rim left round the hole.
let rim: Mesh | null = null;
let rimBend: Bend | null = null;
function makeRim() {
  const outer = rrPath(R.sw, R.sh, 0.026 * CRT.S, new Shape());
  const pts: Vector2[] = [];
  const N = 56, pw = (c: number) => Math.sign(c) * Math.abs(c) ** 0.25;
  for (let i = 0; i < N; i++) {
    const t = -i / N * Math.PI * 2;
    const x = R.sw / 2 * pw(Math.cos(t)) * 0.985, y = R.sh / 2 * pw(Math.sin(t)) * 0.985, l = Math.hypot(x, y);
    // Most of the rim is a thin lip; a few long teeth reach in.
    const k = Math.random() < 0.12 ? 0.08 + Math.random() * 0.08 : 0.01 + Math.random() * 0.04;
    pts.push(new Vector2(x - x / l * k, y - y / l * k));
  }
  outer.holes.push(new Path(pts));
  const geo = new ExtrudeGeometry(outer, { depth: 0.012, bevelEnabled: false, curveSegments: 6 });
  geo.translate(R.sx, R.sy, R.sz - 0.01);
  rim = new Mesh(geo, glassMat);
  rim.userData.noShadow = true;
  crtGroup.add(rim);
  rimBend = bend(geo);
}

/* ---------- the bits ---------- */
function plate(pts: number[][], depth: number) {
  const g = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false });
  g.center();
  return g;
}
const faceTris = makeBits(plate([[0, 0], [0.08, 0.014], [0.03, 0.07]], 0.02), glassMat, 120, 0.01);
const faceSlivers = makeBits(plate([[0, 0], [0.014, -0.004], [0.024, 0.1], [0.007, 0.11]], 0.016), glassMat, 50, 0.008);
// Funnel glass: black graphite on one face.
const funnel = makeBits(plate([[0, 0], [0.06, 0.01], [0.05, 0.05], [0.01, 0.045]], 0.012), new MeshStandardMaterial({ color: 0x151617, roughness: 0.35, metalness: 0.2, envMap: room }), 70);
const dust = makeBits(new BoxGeometry(0.012, 0.012, 0.006), new MeshStandardMaterial({ color: 0xdfe3dc, roughness: 0.6, metalness: 0, envMap: room }), 170, 0.003);
const chips = makeBits(plate([[0, 0], [0.08, 0.012], [0.068, 0.06], [0.012, 0.05]], 0.02), caseMat, 70, 0.01);
const board = makeBits(new BoxGeometry(0.07, 0.045, 0.008), new MeshStandardMaterial({ color: 0x2f5a35, roughness: 0.55, metalness: 0.1, envMap: room }), 14, 0.004);
const allBits = [faceTris, faceSlivers, funnel, dust, chips, board];
for (const b of [faceTris, faceSlivers, dust]) {
  b.mesh.castShadow = false;
  b.mesh.userData.noShadow = true;
}
for (const b of allBits) crtGroup.add(b.mesh);

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// From the screen, flung forward with some spread.
function fromScreen(n: number, b: ReturnType<typeof makeBits>, speed: [number, number], size: [number, number], spread: number, up: number, back = 0) {
  b.fling(n, {
    from: () => new Vector3(R.sx + rnd(-0.45, 0.45) * R.sw, R.sy + rnd(-0.45, 0.45) * R.sh, R.sz - back),
    out: () => new Vector3(rnd(-spread, spread), rnd(0, up), 1).normalize(),
    speed, size, keep: true,
  });
}
// From the case walls round about, flung outward.
function fromWalls(n: number, b: ReturnType<typeof makeBits>, y0: number, y1: number, speed: [number, number], size: [number, number]) {
  let t = 0;
  const pw = (c: number) => Math.sign(c) * Math.abs(c) ** 0.25;
  const s: Spray = {
    from: () => {
      t = Math.random() * Math.PI * 2;
      return new Vector3(W / 2 * pw(Math.cos(t)), rnd(y0, y1), ZO + D / 2 * pw(Math.sin(t)));
    },
    out: () => new Vector3(Math.cos(t), rnd(0.2, 0.9), Math.sin(t)).normalize(),
    speed, size, keep: true,
  };
  b.fling(n, s);
}

/* ---------- the puff and the flash ---------- */
const soft = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
})();
const PUFF = 1.8, FLASH = 0.16;
interface Puff { s: Sprite; v: Vector3; g: number }
const puffs: Puff[] = Array.from({ length: 14 }, () => {
  const s = new Sprite(new SpriteMaterial({ map: soft, color: 0xc9cec8, transparent: true, depthWrite: false, opacity: 0 }));
  s.visible = false;
  crtGroup.add(s);
  return { s, v: new Vector3(), g: 0 };
});
const glow = new Sprite(new SpriteMaterial({ map: soft, color: 0xcfe0ff, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }));
glow.visible = false;
glow.scale.setScalar(2.4);
glow.position.set(R.sx, R.sy, R.sz + 0.06);
crtGroup.add(glow);
let puffT = -1, flash = 0;

/* ---------- the crush ---------- */
let cracked = false, imploded = false;
function crack() {
  cracked = true;
  fromWalls(12, chips, H - 0.08, H - 0.01, [0.5, 2], [0.4, 1]);
}
function implode() {
  imploded = true;
  glassFace.visible = false;
  makeRim();
  // Most face glass flies out the front; heavy bits drop near the set.
  fromScreen(75, faceTris, [1.5, 4.5], [0.6, 1.8], 0.7, 0.6);
  fromScreen(40, faceTris, [0.1, 0.8], [1, 2.4], 0.5, 0.3);
  fromScreen(45, faceSlivers, [1, 4], [0.6, 1.5], 0.8, 0.6);
  fromScreen(40, funnel, [0.5, 3], [0.6, 1.6], 1, 0.8, 0.05);
  fromScreen(160, dust, [0.3, 2.5], [0.5, 1.4], 1.2, 0.8);
  // The neck breaks out the back.
  funnel.fling(20, {
    from: () => new Vector3(rnd(-0.15, 0.15), H * rnd(0.3, 0.6), ZO - D / 2 - D * 0.25),
    out: () => new Vector3(rnd(-0.6, 0.6), rnd(0.2, 0.6), -1).normalize(),
    speed: [0.5, 2], size: [0.6, 1.4], keep: true,
  });
  fromWalls(35, chips, 0.1, H - 0.05, [0.6, 2.6], [0.5, 1.3]);
  // A few big case shards break off and slide.
  fromWalls(8, chips, 0.2, H - 0.1, [0.3, 1.2], [1.8, 2.6]);
  board.fling(10, {
    from: () => new Vector3(rnd(-0.3, 0.3), 0.12, ZO - D / 2),
    out: () => new Vector3(rnd(-1, 1), rnd(0.3, 0.6), -0.6).normalize(),
    speed: [0.5, 2], size: [0.7, 1.3], keep: true,
  });
  // No flash and no puff under reduced motion.
  if (reduced()) return;
  flash = FLASH;
  glow.visible = true;
  puffT = 0;
  for (const p of puffs) {
    p.s.position.set(R.sx + rnd(-0.2, 0.2), R.sy + rnd(-0.15, 0.15), R.sz + 0.05);
    p.v.set(rnd(-0.35, 0.35), rnd(0.05, 0.3), rnd(0.5, 1.4));
    p.g = rnd(0.5, 1.1);
    p.s.scale.setScalar(0.2);
    p.s.visible = true;
  }
}

// Show crush depth d.
export function shapeCrt(d: number) {
  if (!cracked && d >= CRT.crack - 0.002) crack();
  if (!imploded && d >= CRT.implode - 0.003) implode();
  setBend(d, cracked);
  for (const b of bends) place(b);
  if (rimBend) place(rimBend);
}
// One frame: bits fly, the flash fades, the puff drifts. Returns true while busy.
export function stepCrt(dt: number, face: number) {
  let busy = false;
  for (const b of allBits) busy = b.step(dt, face) || busy;
  if (flash > 0) {
    flash = Math.max(0, flash - dt);
    const k = (flash / FLASH) ** 2;
    (glow.material as SpriteMaterial).opacity = 0.8 * k;
    holeMat.emissiveIntensity = 2.5 * k;
    glow.visible = flash > 0;
    busy = true;
  }
  if (puffT >= 0) {
    puffT += dt;
    const t = Math.min(1, puffT / PUFF);
    for (const p of puffs) {
      p.v.multiplyScalar(Math.exp(-2.2 * dt));
      p.v.y += 0.15 * dt;
      p.s.position.addScaledVector(p.v, dt);
      p.s.scale.setScalar(0.2 + p.g * Math.sqrt(t) * 1.4);
      (p.s.material as SpriteMaterial).opacity = 0.32 * (1 - t) ** 1.5;
    }
    if (t >= 1) {
      puffT = -1;
      for (const p of puffs) p.s.visible = false;
    } else busy = true;
  }
  return busy;
}
// A fresh set: whole, with its screen glass.
export function newCrt() {
  cracked = imploded = false;
  glassFace.visible = true;
  if (rim) {
    crtGroup.remove(rim);
    rim.geometry.dispose();
    rim = null;
    rimBend = null;
  }
  for (const b of allBits) b.clear();
  flash = 0;
  glow.visible = false;
  holeMat.emissiveIntensity = 0;
  puffT = -1;
  for (const p of puffs) p.s.visible = false;
  shapeCrt(0);
}
newCrt();
