// The brick mesh: Voronoi chunks of fired clay. A crack opens,
// then the brick crumbles: chunks fall away, the ram breaks the rest.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { BRICK, isCracked, isCrumbled } from '../brick.ts';
import { makeBits } from './bits.ts';
import { BRICK_TILE, brickInnerMaps, brickMaps } from './finish.ts';
import { scene } from './world.ts';

export const brickGroup = new Group();
brickGroup.visible = false;
scene.add(brickGroup);

const outer = new MeshPhysicalMaterial({ ...brickMaps(131), roughness: 1, metalness: 0, bumpScale: 1.6, envMap: room, envMapIntensity: 0.35 });
const inner = new MeshPhysicalMaterial({ ...brickInnerMaps(137), roughness: 1, metalness: 0, bumpScale: 2, envMap: room, envMapIntensity: 0.3 });

// Chunk seeds: columns across, rows up, jittered.
const COLS = 7, ROWS = 2;
interface Plane { n: Vector3; d: number; cut: boolean }
interface Chunk {
  mesh: Mesh; verts: Vector3[]; normals: Vector3[]; home: Vector3; vol: number;
  p: Vector3; q: Quaternion; v: Vector3; w: Vector3; rest: boolean; live: boolean;
}
let chunks: Chunk[] = [];

// The convex cell of seed i: its corners, then its faces as fans.
function cell(i: number, seeds: Vector3[]) {
  const { w, h, d } = BRICK, s = seeds[i];
  const planes: Plane[] = [
    { n: new Vector3(1, 0, 0), d: w / 2, cut: false }, { n: new Vector3(-1, 0, 0), d: w / 2, cut: false },
    { n: new Vector3(0, 1, 0), d: h, cut: false }, { n: new Vector3(0, -1, 0), d: 0, cut: false },
    { n: new Vector3(0, 0, 1), d: d / 2, cut: false }, { n: new Vector3(0, 0, -1), d: d / 2, cut: false },
  ];
  seeds.forEach((o, j) => {
    if (j === i) return;
    const n = o.clone().sub(s), len = n.length();
    planes.push({ n: n.divideScalar(len), d: (o.lengthSq() - s.lengthSq()) / 2 / len, cut: true });
  });
  const pts: Vector3[] = [], c = new Vector3(), a = new Vector3(), b = new Vector3();
  for (let x = 0; x < planes.length; x++) for (let y = x + 1; y < planes.length; y++) for (let z = y + 1; z < planes.length; z++) {
    const P = planes[x], Q = planes[y], R = planes[z];
    a.crossVectors(Q.n, R.n);
    const det = P.n.dot(a);
    if (Math.abs(det) < 1e-9) continue;
    c.copy(a).multiplyScalar(P.d).add(b.crossVectors(R.n, P.n).multiplyScalar(Q.d)).add(b.crossVectors(P.n, Q.n).multiplyScalar(R.d)).divideScalar(det);
    if (planes.every(p => p.n.dot(c) <= p.d + 1e-7) && !pts.some(p => p.distanceToSquared(c) < 1e-12)) pts.push(c.clone());
  }
  const mid = pts.reduce((m, p) => m.add(p), new Vector3()).divideScalar(pts.length);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const normals: Vector3[] = [];
  const geo = new BufferGeometry();
  let start = 0, vol = 0;
  const [TW, TH] = BRICK_TILE;
  for (const pl of planes) {
    const on = pts.filter(p => Math.abs(pl.n.dot(p) - pl.d) < 1e-6);
    if (on.length < 3) continue;
    const fc = on.reduce((m, p) => m.add(p), new Vector3()).divideScalar(on.length);
    const t1 = Math.abs(pl.n.y) < 0.9 ? new Vector3(0, 1, 0).cross(pl.n).normalize() : new Vector3(1, 0, 0).cross(pl.n).normalize();
    const t2 = pl.n.clone().cross(t1);
    on.sort((p, q) => Math.atan2(t2.dot(a.subVectors(p, fc)), t1.dot(a)) - Math.atan2(t2.dot(b.subVectors(q, fc)), t1.dot(b)));
    // UVs project along the face's main axis, so the clay runs on across chunks.
    const ax = Math.abs(pl.n.x) > Math.abs(pl.n.y) ? (Math.abs(pl.n.x) > Math.abs(pl.n.z) ? 0 : 2) : (Math.abs(pl.n.y) > Math.abs(pl.n.z) ? 1 : 2);
    const uvOf = (p: Vector3) => ax === 0 ? [p.z / TH, p.y / TH] : ax === 1 ? [p.x / TW, p.z / TH] : [p.x / TW, p.y / TH];
    for (let k = 1; k + 1 < on.length; k++) for (const p of [on[0], on[k], on[k + 1]]) {
      pos.push(p.x - mid.x, p.y - mid.y, p.z - mid.z); nor.push(pl.n.x, pl.n.y, pl.n.z); uv.push(...uvOf(p));
    }
    const count = (on.length - 2) * 3;
    geo.addGroup(start, count, pl.cut ? 1 : 0);
    start += count;
    normals.push(pl.n.clone());
    // The cell volume: a cone from the cell middle to each face.
    let area = 0;
    for (let k = 1; k + 1 < on.length; k++) area += a.subVectors(on[k], on[0]).cross(b.subVectors(on[k + 1], on[0])).length() / 2;
    vol += area * Math.abs(pl.n.dot(mid) - pl.d) / 3;
  }
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return { geo, mid, verts: pts.map(p => p.clone().sub(mid)), normals, vol };
}

function build() {
  for (const c of chunks) { brickGroup.remove(c.mesh); c.mesh.geometry.dispose(); }
  const { w, h, d } = BRICK, seeds: Vector3[] = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
    seeds.push(new Vector3(((i + 0.5 + (Math.random() - 0.5) * 0.7) / COLS - 0.5) * w, ((j + 0.5 + (Math.random() - 0.5) * 0.6) / ROWS) * h, (Math.random() - 0.5) * d * 0.8));
  }
  chunks = seeds.map((_, i) => {
    const { geo, mid, verts, normals, vol } = cell(i, seeds);
    const mesh = new Mesh(geo, [outer, inner]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(mid);
    brickGroup.add(mesh);
    return { mesh, verts, normals, home: mid.clone(), vol, p: mid.clone(), q: new Quaternion(), v: new Vector3(), w: new Vector3(), rest: false, live: true };
  });
}

// Rubble and red dust.
// Rubble is part broken clay, part red face.
const crumb = new IcosahedronGeometry(0.045, 0);
const rubble = makeBits(crumb, inner, 260, 0.035), shards = makeBits(crumb, outer, 200, 0.035);
const dust = makeBits(new BoxGeometry(0.014, 0.014, 0.006), new MeshStandardMaterial({ color: 0xc27a5e, roughness: 0.95, metalness: 0 }), 400);
for (const b of [rubble, shards, dust]) brickGroup.add(b.mesh);
dust.mesh.castShadow = false;

let cracked = false, crumbled = false, split = 0;
const out = new Vector3(), tmp = new Vector3(), q = new Quaternion(), down = new Vector3(0, -1, 0);
const over = (p: Vector3) => Math.abs(p.x) < 1.6 && Math.abs(p.z) < 0.75;
const under = (p: Vector3) => Math.abs(p.x) < 1.15 && Math.abs(p.z) < 0.6;

// A burst of grit from a point: rubble and dust.
function grit(at: Vector3, size: number, n: number, speed: [number, number]) {
  const from = () => at.clone().add(tmp.set((Math.random() - 0.5) * size, (Math.random() - 0.5) * size * 0.6, (Math.random() - 0.5) * size));
  // Grit squirts out every way, most to the sides and the front.
  const away = () => {
    const a = Math.random() * Math.PI * 2;
    return out.set(Math.cos(a) + Math.sign(at.x) * 0.5, 0.2 + Math.random() * 0.7, Math.sin(a) * 0.8 + 0.3).normalize().clone();
  };
  rubble.fling(Math.ceil(n * 0.6), { from, out: away, speed, size: [0.5, 2.6], keep: true });
  shards.fling(Math.floor(n * 0.4), { from, out: away, speed, size: [0.6, 2.2], keep: true });
  dust.fling(n * 3, { from, out: away, speed: [speed[0], speed[1] * 1.6], size: [0.8, 2], keep: true });
}

// The lowest and highest corner of a chunk, as it lies now.
function span(c: Chunk) {
  let lo = Infinity, hi = -Infinity;
  for (const v of c.verts) { const y = tmp.copy(v).applyQuaternion(c.q).y; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return [c.p.y + lo, c.p.y + hi];
}
// A chunk at rest lies on its face that points most down.
function settle(c: Chunk) {
  let best = c.normals[0], low = Infinity;
  for (const n of c.normals) { const y = tmp.copy(n).applyQuaternion(c.q).y; if (y < low) { low = y; best = n; } }
  q.setFromUnitVectors(tmp.copy(best).applyQuaternion(c.q).normalize(), down);
  c.q.premultiply(q);
  const [lo] = span(c);
  c.p.y += (over(c.p) ? 0 : -0.9) - lo;
  c.rest = true;
}

function crack() {
  cracked = true;
  // One crack runs top to bottom near the middle; the halves part.
  split = (Math.random() - 0.5) * BRICK.w * 0.3;
  grit(new Vector3(split, BRICK.h * 0.6, BRICK.d / 2), 0.1, 3, [0.3, 1.2]);
}
function crumble() {
  crumbled = true;
  brickGroup.scale.y = 1;
  for (const c of chunks) {
    const side = c.home.x / (BRICK.w / 2);
    // Ends fly out sideways; some pieces fall off the front.
    c.v.set(side * (1.2 + Math.random() * 1.8), Math.random() * 0.8, (Math.random() - 0.2) * 1.6 + c.home.z * 2);
    c.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6 - side * 3);
    if (reduced()) { c.p.addScaledVector(c.v, 0.25); settle(c); }
  }
  grit(new Vector3(0, BRICK.h * 0.8, 0), BRICK.w * 0.6, 20, [0.6, 3]);
}
// A chunk the ram reaches breaks to rubble.
function smash(c: Chunk) {
  c.live = false;
  c.mesh.visible = false;
  grit(c.p, 0.3, Math.round(Math.min(24, Math.max(8, c.vol * 200))), [0.5, 2.6]);
}

// Show crush depth d: the crack opens, then the brick crumbles.
export function shapeBrick(d: number) {
  if (!cracked && isCracked(d + 0.002)) crack();
  if (!crumbled && isCrumbled(d + 0.004)) crumble();
  if (crumbled) return;
  // The whole brick takes a hair of the load; the crack widens with it.
  brickGroup.scale.y = (BRICK.h - d) / BRICK.h;
  const gap = cracked ? 0.008 + (d - BRICK.crack) * 0.6 : 0;
  for (const c of chunks) {
    const s = c.home.x > split ? 1 : -1;
    c.p.copy(c.home).setX(c.home.x + s * gap * (0.4 + c.home.y / BRICK.h));
    c.mesh.position.copy(c.p);
  }
}

// One frame: chunks fly and settle; the ram breaks what it meets.
export function stepBrick(dt: number, face: number) {
  let busy = false;
  if (crumbled) for (const c of chunks) {
    if (!c.live) continue;
    if (!c.rest) {
      busy = true;
      c.v.y -= 60 * dt;
      c.p.addScaledVector(c.v, dt);
      const sp = c.w.length();
      if (sp > 0) c.q.premultiply(q.setFromAxisAngle(tmp.copy(c.w).divideScalar(sp), sp * dt));
      const [lo] = span(c), ground = over(c.p) ? 0 : -0.9;
      if (lo < ground) {
        c.p.y += ground - lo;
        c.v.y *= -0.2; c.v.x *= 0.55; c.v.z *= 0.55; c.w.multiplyScalar(0.5);
        if (c.v.lengthSq() < 0.4) settle(c);
      }
    }
    if (under(c.p) && span(c)[1] > face + 0.01) { smash(c); busy = true; continue; }
    c.mesh.position.copy(c.p);
    c.mesh.quaternion.copy(c.q);
  }
  const r = rubble.step(dt, face), s = shards.step(dt, face), g = dust.step(dt, face);
  return busy || r || s || g;
}

// A fresh brick: new chunks, whole and square.
export function newBrick() {
  cracked = crumbled = false;
  brickGroup.scale.y = 1;
  rubble.clear(); shards.clear(); dust.clear();
  build();
  shapeBrick(0);
}
newBrick();
