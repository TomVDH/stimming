// The wood block mesh: staves that split apart and bow, and splinters.
// Stave faces share one map across the block, so the grain runs on unbroken.
import {
  BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, Object3D, Quaternion, Vector3,
} from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { bowFor, crackOrder, cracksAt, kinkAt, pieces, staveEdges, WOOD } from '../wood.ts';
import type { Piece } from '../wood.ts';
import { endMaps, grainMaps, splitMaps } from './finish.ts';
import { scene } from './world.ts';

const ROWS = 24;
const wood = (m: ReturnType<typeof grainMaps>, bump: number) => new MeshPhysicalMaterial({
  ...m, roughness: 1, metalness: 0, bumpScale: bump, envMap: room, envMapIntensity: 0.35,
});
const W = WOOD.w, H = WOOD.h, D = WOOD.d;
const front = wood(grainMaps(W, H, 101, 0), 0.6), back = wood(grainMaps(W, H, 103, 0.13), 0.6);
const side = wood(grainMaps(D, H, 105, 0.31), 0.6), end = wood(endMaps(W, D, 107), 0.8);
const split = wood(splitMaps(D, H, 109), 2.5);

export const woodGroup = new Group();
woodGroup.visible = false;
scene.add(woodGroup);

// One stave: a box with rows up its height; its rest positions kept.
// kink: where the stave's piece folds, as a part of its height.
interface Stave { mesh: Mesh; rest: Float32Array; x0: number; x1: number; dir: number; weight: number; goalDir: number; goalWeight: number; kink: number }
let staves: Stave[] = [];
let order: number[] = [];
let edges: number[] = [];
let cracks = 0;
// A fold height for each stave; a piece takes the one of its first stave.
let folds: number[] = [];
// The depth the staves show now.
let shownD = 0;

function build() {
  for (const s of staves) { woodGroup.remove(s.mesh); s.mesh.geometry.dispose(); }
  edges = staveEdges(WOOD.staves, W);
  order = crackOrder(WOOD.staves);
  folds = edges.map(() => 0.3 + Math.random() * 0.4);
  staves = [];
  for (let i = 0; i < WOOD.staves; i++) {
    const x0 = edges[i], x1 = edges[i + 1], cx = (x0 + x1) / 2;
    const geo = new BoxGeometry(x1 - x0, H, D, 1, ROWS, 1);
    geo.translate(cx, H / 2, 0);
    // UVs from block space, so each face map runs across all staves.
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const ax = Math.abs(n.getX(j)), ay = Math.abs(n.getY(j));
      if (ay > 0.5) uv.setXY(j, (x + W / 2) / W, (z + D / 2) / D);
      else if (ax > 0.5) uv.setXY(j, (z + D / 2) / D, y / H);
      else uv.setXY(j, (x + W / 2) / W, y / H);
    }
    // Inner faces are fresh split wood; the block's own sides are sawn.
    const px = i < WOOD.staves - 1 ? split : side, nx = i > 0 ? split : side;
    const mesh = new Mesh(geo, [px, nx, end, end, front, back]);
    mesh.castShadow = mesh.receiveShadow = true;
    woodGroup.add(mesh);
    staves.push({ mesh, rest: Float32Array.from(p.array as Float32Array), x0, x1, dir: 0, weight: 0, goalDir: 0, goalWeight: 0, kink: 0.5 });
  }
  cracks = 0;
  aim(0);
}

// Set each stave's bow goal from the pieces after k cracks.
function aim(k: number) {
  const ps: Piece[] = pieces(edges, order, k, W);
  for (const p of ps) for (let i = p.from; i < p.to; i++) { staves[i].goalDir = p.dir; staves[i].goalWeight = p.weight; staves[i].kink = folds[p.from]; }
}

// Bend every stave to crush depth d.
export function shapeWood(d: number) {
  shownD = d;
  const k = cracksAt(d);
  if (k > cracks) { burst(k); cracks = k; aim(k); }
  const top = H - d, squash = top / H;
  for (const s of staves) {
    const amp = bowFor(d, s.kink);
    const p = s.mesh.geometry.attributes.position, a = p.array as Float32Array;
    const bow = amp * s.dir * s.weight;
    for (let j = 0; j < p.count; j++) {
      const y = s.rest[j * 3 + 1] * squash;
      const b = kinkAt(y, top, s.kink);
      a[j * 3] = s.rest[j * 3] + bow * b;
      a[j * 3 + 1] = y;
      // Pieces twist a little out of plane as they go.
      a[j * 3 + 2] = s.rest[j * 3 + 2] + 0.25 * bow * b * Math.sign(s.x0 + s.x1 + 0.01);
    }
    p.needsUpdate = true;
    s.mesh.geometry.computeVertexNormals();
  }
}

// Splinters: thin slivers flung from each new crack.
const MAX = 90;
const sliver = new InstancedMesh(new BoxGeometry(0.012, 0.11, 0.008), split, MAX);
sliver.castShadow = true;
sliver.count = 0;
woodGroup.add(sliver);
interface Bit { p: Vector3; v: Vector3; q: Quaternion; w: Vector3; s: number; rest: boolean }
let bits: Bit[] = [];
const G = 60;
const m4 = new Matrix4(), dq = new Quaternion(), sc = new Vector3(), tmp = new Object3D();

function burst(k: number) {
  if (reduced()) return;
  const edge = edges[order[k - 1]] ?? 0;
  const n = 10 + Math.floor(Math.random() * 8);
  for (let i = 0; i < n && bits.length < MAX; i++) {
    const out = Math.random() < 0.5 ? -1 : 1;
    bits.push({
      p: new Vector3(edge, (0.3 + Math.random() * 0.6) * (H - 0.1), out * (D / 2) * Math.random()),
      v: new Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 5, out * (2 + Math.random() * 4)),
      q: new Quaternion().setFromAxisAngle(new Vector3(Math.random(), Math.random(), Math.random()).normalize(), Math.random() * 6),
      w: new Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30),
      s: 0.4 + Math.random() * 0.9, rest: false,
    });
  }
}

// One frame of splinter flight. face: the ram face height. Returns true while any fly.
export function stepWood(dt: number, face: number) {
  let flying = false;
  // A new split eases each stave to its new bow, not in one jump.
  let easing = false;
  const t = reduced() ? 1 : Math.min(1, dt * 10);
  for (const s of staves) {
    if (Math.abs(s.goalDir - s.dir) + Math.abs(s.goalWeight - s.weight) < 1e-3) { s.dir = s.goalDir; s.weight = s.goalWeight; continue; }
    s.dir += (s.goalDir - s.dir) * t;
    s.weight += (s.goalWeight - s.weight) * t;
    easing = true;
  }
  if (easing) shapeWood(shownD);
  for (const b of bits) {
    if (b.rest) {
      // A ram face over a resting sliver presses it flat.
      if (Math.abs(b.p.x) < 1.15 && Math.abs(b.p.z) < 0.6 && b.p.y > face) b.p.y = face;
      continue;
    }
    flying = true;
    b.v.y -= G * dt;
    b.p.addScaledVector(b.v, dt);
    dq.setFromAxisAngle(sc.copy(b.w).normalize(), b.w.length() * dt);
    b.q.premultiply(dq);
    // The bed top, or the floor off its edge.
    const onBed = Math.abs(b.p.x) < 1.6 && Math.abs(b.p.z) < 0.75;
    const ground = onBed ? 0.006 : -0.894;
    if (b.p.y < ground) {
      b.p.y = ground;
      b.v.y *= -0.25; b.v.x *= 0.5; b.v.z *= 0.5; b.w.multiplyScalar(0.4);
      // A slow sliver lies down flat at a random heading.
      if (b.v.lengthSq() < 0.5) {
        b.rest = true;
        tmp.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
        b.q.copy(tmp.quaternion);
      }
    }
  }
  sliver.count = bits.length;
  bits.forEach((b, i) => sliver.setMatrixAt(i, m4.compose(b.p, b.q, sc.setScalar(b.s))));
  sliver.instanceMatrix.needsUpdate = true;
  return flying || easing;
}

// A fresh block, new grain splits, no splinters.
export function newWood() { bits = []; sliver.count = 0; build(); shapeWood(0); }
build();
