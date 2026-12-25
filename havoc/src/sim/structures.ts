// Structures planned as pre-cut parts: tier 1 trim, tier 2 walls and roof, tier 3 base.
// The view builds its meshes from the same plans, so fracture matches the art.
import { read, GC } from './ground.ts';
import { createRng } from './rng.ts';
import { fsin, fcos, fatan2 } from './fmath.ts';
import { heightAt } from './terrain.ts';
import { sampleAt, SAMPLE, SAMPLE_LEN } from './hazards.ts';
import { RESPONSE } from './responses.ts';
import { push } from './events.ts';
import type { Point } from './grid.ts';
import type { Obb, Pier } from './layout.ts';
import type { World } from './world.ts';
import type { Hasher } from './hash.ts';

export type Shape = 'rbox' | 'wedge' | 'cyl' | 'cone' | 'sails';
export type Vec3 = [number, number, number];

export interface Part {
  id: number;
  name: string;
  tier: number;
  shape: Shape;
  size: Vec3;
  pos: Vec3;
  rotY: number;
  mass: number;
  // A palette key.
  color: string;
  glow: boolean;
  spin: boolean;
}

export interface StructurePlan {
  kind: string;
  w: number;
  d: number;
  height: number;
  parts: Part[];
  floats: boolean;
  doors: Point[];
}

export interface Placed extends Obb { kind: string; y: number; seed: number }
export interface Detached { part: number; ix: number; iz: number; imp: number }

export interface Structures {
  count: number;
  list: Placed[];
  plans: StructurePlan[];
  kind: Uint8Array;
  hp: Float32Array;
  state: Uint8Array;
  partStart: Int32Array;
  partCount: Int32Array;
  // home holds seven numbers per part: a position and a quaternion.
  parts: { count: number; bld: Int32Array; tier: Uint8Array; attached: Uint8Array; home: Float32Array };
  dirty: boolean;
  detached: Detached[];
  doors: Point[][];
}

export const KINDS_A = ['house', 'shop', 'church', 'pub', 'stall'];
export const KINDS_B = ['barn', 'windmill', 'lighthouse', 'pier', 'boat'];
const KINDS = [...KINDS_A, ...KINDS_B];
export const STALL_SIZE: [number, number] = [3.4, 2.2];
const OV = 0.35;

function part(parts: Part[], name: string, tier: number, shape: Shape, size: Vec3, pos: Vec3, color: string, extra: Partial<Pick<Part, 'rotY' | 'glow' | 'spin'>> = {}) {
  const [a, b, c] = size;
  // Mass is the bounding volume; density stays implicit.
  parts.push({ id: parts.length, name, tier, shape, size, pos, rotY: extra.rotY ?? 0, mass: Math.max(0.01, a * b * c * (shape === 'rbox' ? 1 : 0.5)), color, glow: extra.glow ?? false, spin: extra.spin ?? false });
}

// Base, four walls, a gable roof with a ridge cap, and optional trim.
function boxHouse(parts: Part[], w: number, d: number, wallH: number, roofH: number, wall: string, roof: string, z0 = 0) {
  const top = 0.6 + wallH;
  part(parts, 'base', 3, 'rbox', [w, 0.6, d], [0, 0.3, z0], 'stone');
  part(parts, 'wallFront', 2, 'rbox', [w, wallH, 0.4], [0, 0.6 + wallH / 2, z0 + d / 2 - 0.2], wall);
  part(parts, 'wallBack', 2, 'rbox', [w, wallH, 0.4], [0, 0.6 + wallH / 2, z0 - d / 2 + 0.2], wall);
  part(parts, 'wallLeft', 2, 'rbox', [0.4, wallH, d - 0.8], [-w / 2 + 0.2, 0.6 + wallH / 2, z0], wall);
  part(parts, 'wallRight', 2, 'rbox', [0.4, wallH, d - 0.8], [w / 2 - 0.2, 0.6 + wallH / 2, z0], wall);
  const half = w / 2 + OV;
  part(parts, 'roofRight', 2, 'wedge', [half, roofH, d + 0.5], [half / 2, top + roofH / 2, z0], roof);
  part(parts, 'roofLeft', 2, 'wedge', [half, roofH, d + 0.5], [-half / 2, top + roofH / 2, z0], roof, { rotY: Math.PI });
  part(parts, 'ridge', 1, 'rbox', [0.45, 0.3, d + 0.5], [0, top + roofH, z0], roof);
  return top;
}

function windows(parts: Part[], w: number, d: number, y: number, xs: number[], z0 = 0) {
  for (const x of xs) {
    part(parts, 'windowFront', 1, 'rbox', [1.0, 1.0, 0.14], [x, y, z0 + d / 2 + 0.02], 'roofSlate', { glow: true });
    part(parts, 'windowBack', 1, 'rbox', [1.0, 1.0, 0.14], [x, y, z0 - d / 2 - 0.02], 'roofSlate', { glow: true });
  }
}

export function planStructure(kind: string, seed: number, w: number, d: number): StructurePlan {
  const r = createRng(`structure/${kind}/${seed}`);
  const parts: Part[] = [];
  const wall = r.float() < 0.5 ? 'wallCream' : 'wallWhite';
  const roof = r.float() < 0.65 ? 'roofTerracotta' : 'roofSlate';
  let height;
  let floats = false;
  if (kind === 'barn') {
    const top = boxHouse(parts, w, d, 5, 0.85 * (w / 2), 'roofTerracotta', 'roofSlate');
    part(parts, 'barnDoor', 1, 'rbox', [4.5, 4.2, 0.2], [0, 2.7, d / 2 + 0.05], 'timber');
    part(parts, 'loftDoor', 1, 'rbox', [1.8, 1.6, 0.15], [0, top + 1.4, d / 2 + 0.02], 'timber');
    height = top + 0.85 * (w / 2);
  } else if (kind === 'windmill') {
    part(parts, 'base', 3, 'rbox', [w, 0.6, d], [0, 0.3, 0], 'stone');
    part(parts, 'tower', 2, 'cyl', [6, 10, 6], [0, 5.6, 0], 'wallWhite');
    part(parts, 'cap', 2, 'cone', [6.6, 3.2, 6.6], [0, 12.2, 0], 'roofSlate');
    part(parts, 'hub', 1, 'cyl', [0.9, 0.9, 0.9], [0, 10.2, 3.3], 'timber');
    // The sails turn in the view; they stay attached until tier 1 breaks.
    part(parts, 'sails', 1, 'sails', [14, 14, 0.3], [0, 10.2, 3.6], 'wallCream', { spin: true });
    height = 17.2;
  } else if (kind === 'lighthouse') {
    part(parts, 'base', 3, 'rbox', [w, 1, d], [0, 0.5, 0], 'stone');
    part(parts, 'tower', 2, 'cyl', [5, 16, 5], [0, 9, 0], 'wallWhite');
    part(parts, 'band', 1, 'cyl', [5.2, 2, 5.2], [0, 9, 0], 'roofTerracotta');
    part(parts, 'lamp', 1, 'cyl', [3.4, 2.2, 3.4], [0, 18.1, 0], 'waterShallow', { glow: true });
    part(parts, 'cap', 1, 'cone', [4.2, 2.2, 4.2], [0, 20.3, 0], 'roofTerracotta');
    height = 21.4;
  } else if (kind === 'pier') {
    part(parts, 'deck', 2, 'rbox', [w, 0.4, d], [0, 1.6, 0], 'timber');
    for (let z = -d / 2 + 2; z <= d / 2 - 2; z += 8) {
      for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) part(parts, 'piling', 3, 'cyl', [0.5, 4.4, 0.5], [x, -0.6, z], 'timber');
    }
    part(parts, 'bollard', 1, 'cyl', [0.4, 0.6, 0.4], [0, 2.1, d / 2 - 1], 'roofSlate');
    height = 2.4;
  } else if (kind === 'boat') {
    floats = true;
    const hull = r.pick(['waterDeep', 'roofTerracotta', 'wallWhite', 'rapeseed']);
    part(parts, 'keel', 3, 'rbox', [1.0, 0.4, 4.0], [0, -0.5, 0], 'timber');
    part(parts, 'hull', 2, 'rbox', [w - 0.2, 1.2, d - 0.8], [0, 0.3, 0], hull);
    part(parts, 'cabin', 1, 'rbox', [1.8, 1.2, 2.2], [0, 1.5, -0.8], 'wallWhite');
    part(parts, 'mast', 1, 'cyl', [0.16, 4.0, 0.16], [0, 3.0, 1.2], 'timber');
    height = 5;
  } else if (kind === 'church') {
    const navD = d - 6;
    const top = boxHouse(parts, w, navD, 7, 0.8 * (w / 2), 'stone', 'roofSlate', 3);
    part(parts, 'tower', 2, 'rbox', [5, 14, 5], [0, 7, -d / 2 + 2.6], 'stone');
    part(parts, 'steeple', 1, 'cone', [5.2, 9, 5.2], [0, 14 + 4.5, -d / 2 + 2.6], 'roofSlate');
    part(parts, 'door', 1, 'rbox', [1.8, 3.0, 0.15], [0, 2.1, d / 2 + 0.02], 'timber');
    for (const z of [-2, 3, 8]) {
      for (const side of [-1, 1]) part(parts, 'window', 1, 'rbox', [0.15, 2.4, 1.1], [side * (w / 2 + 0.02), 0.6 + 4, z], 'roofSlate', { glow: true });
    }
    height = Math.max(top + 0.8 * (w / 2), 23);
  } else if (kind === 'stall') {
    part(parts, 'crate', 3, 'rbox', [1.0, 0.5, 0.6], [0, 0.25, 0], 'timber');
    part(parts, 'table', 2, 'rbox', [3.0, 0.15, 1.6], [0, 0.9, 0], 'timber');
    for (const [x, z] of [[-1.5, -0.95], [1.5, -0.95], [-1.5, 0.95], [1.5, 0.95]]) part(parts, 'post', 2, 'cyl', [0.14, 2.3, 0.14], [x, 1.15, z], 'timber');
    const canopy = r.pick(['roofTerracotta', 'rapeseed', 'waterShallow', 'wallWhite']);
    part(parts, 'canopy', 1, 'rbox', [3.3, 0.12, 2.1], [0, 2.35, 0], canopy);
    height = 2.4;
  } else {
    const variant = kind === 'house' ? r.int(0, 3) : 0;
    const wallH = variant === 2 ? 5.6 : variant === 1 ? 3.2 : 3.0;
    const bodyD = kind === 'shop' ? d - 1.2 : d;
    const z0 = kind === 'shop' ? -0.6 : 0;
    const roofH = 0.75 * (w / 2) * (variant === 1 ? 0.7 : 1);
    const top = boxHouse(parts, w, bodyD, wallH, roofH, wall, roof, z0);
    part(parts, 'chimney', 1, 'rbox', [0.9, 2.0, 0.9], [w * 0.25, top + roofH * 0.45 + 0.6, z0 - bodyD * 0.2], 'stone');
    part(parts, 'door', 1, 'rbox', [1.1, 2.0, 0.15], [0, 1.6, z0 + bodyD / 2 + 0.02], 'timber');
    windows(parts, w, bodyD, 0.6 + Math.min(wallH, 3) * 0.6, [-w * 0.28, w * 0.28], z0);
    if (variant === 2) windows(parts, w, bodyD, 0.6 + wallH * 0.8, [-w * 0.28, w * 0.28], z0);
    if (kind === 'shop') part(parts, 'awning', 1, 'rbox', [w * 0.8, 0.12, 1.0], [0, 2.9, z0 + bodyD / 2 + 0.5], 'roofTerracotta');
    if (kind === 'pub') {
      part(parts, 'signPost', 1, 'cyl', [0.16, 3.2, 0.16], [w / 2 - 0.3, 1.6, d / 2 + 0.3], 'timber');
      part(parts, 'sign', 1, 'rbox', [0.12, 0.9, 1.2], [w / 2 - 0.3, 2.9, d / 2 - 0.2], 'rapeseed');
    }
    height = top + roofH;
  }
  // A door point stands just in front of each door part, where a person waits.
  const doors = parts.filter((p) => p.name === 'door').map((p) => ({ x: p.pos[0], z: p.pos[2] + 0.8 }));
  return { kind, w, d, height, parts, floats, doors };
}

// The pier runs from its root to its end; its deck sits at sea level.
function pierOf(pier: Pier, i: number): Placed {
  const [a, b] = pier;
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.sqrt(dx * dx + dz * dz);
  return { kind: 'pier', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: fatan2(dx, dz), w: 4, d: len, y: 0, seed: 3000 + i };
}

// Builds every structure from the layout, with home poses for each part.
export function createStructures(world: Pick<World, 'layout' | 'terrain'>): Structures {
  const { layout, terrain } = world;
  const list: Placed[] = [
    ...layout.buildings.map((b) => ({ kind: b.kind, x: b.x, z: b.z, yaw: b.yaw, w: b.w, d: b.d, y: b.y ?? heightAt(terrain, b.x, b.z), seed: b.id })),
    ...layout.market.stalls.map((s, i) => ({ kind: 'stall', x: s.x, z: s.z, yaw: s.yaw, w: STALL_SIZE[0], d: STALL_SIZE[1], y: heightAt(terrain, s.x, s.z), seed: 1000 + i })),
    ...layout.harbor.piers.map((p, i) => pierOf(p, i)),
    ...layout.harbor.boats.map((b, i) => ({ kind: 'boat', x: b.x, z: b.z, yaw: b.yaw, w: 3, d: 7, y: -0.2, seed: 2000 + i })),
  ];
  const plans = list.map((s) => planStructure(s.kind, s.seed, s.w, s.d));
  const count = list.length;
  const total = plans.reduce((n, p) => n + p.parts.length, 0);
  const S: Structures = {
    count,
    list,
    plans,
    kind: Uint8Array.from(list, (s) => KINDS.indexOf(s.kind)),
    hp: new Float32Array(count).fill(100),
    state: new Uint8Array(count),
    partStart: new Int32Array(count),
    partCount: new Int32Array(count),
    parts: { count: total, bld: new Int32Array(total), tier: new Uint8Array(total), attached: new Uint8Array(total).fill(1), home: new Float32Array(total * 7) },
    dirty: true,
    detached: [],
    // World door points per structure, from the plan doors.
    doors: list.map((s, i) => {
      const c = fcos(s.yaw), sn = fsin(s.yaw);
      return plans[i].doors.map((d) => ({ x: s.x + d.x * c + d.z * sn, z: s.z - d.x * sn + d.z * c }));
    }),
  };
  let k = 0;
  list.forEach((s, i) => {
    S.partStart[i] = k;
    S.partCount[i] = plans[i].parts.length;
    const c = fcos(s.yaw), sn = fsin(s.yaw);
    for (const p of plans[i].parts) {
      const [px, py, pz] = p.pos;
      // Yaw maps local +z to (sin yaw, cos yaw), as three's rotateY does.
      const o = k * 7, a = (s.yaw + p.rotY) / 2;
      S.parts.bld[k] = i;
      S.parts.tier[k] = p.tier;
      S.parts.home[o] = s.x + px * c + pz * sn;
      S.parts.home[o + 1] = s.y + py;
      S.parts.home[o + 2] = s.z - px * sn + pz * c;
      S.parts.home[o + 3] = 0;
      S.parts.home[o + 4] = fsin(a);
      S.parts.home[o + 5] = 0;
      S.parts.home[o + 6] = fcos(a);
      k++;
    }
  });
  return S;
}

export function hashStructures(S: Structures, h: Hasher) {
  h.array(S.hp);
  h.array(S.parts.attached);
}

const probe = new Float32Array(SAMPLE_LEN);

// Hazards cost hp; parts break off by tier as hp falls.
export function stepStructures(w: World) {
  const S = w.structures, B = RESPONSE.building;
  if (!w.bus.emitters.length) return;
  for (let i = 0; i < S.count; i++) {
    const s = S.list[i];
    sampleAt(w.bus, w, s.x, s.y + 2, s.z, probe);
    const loss = B.lossPerImp2 * probe[SAMPLE.IMP] * probe[SAMPLE.IMP] + 0.5 * probe[SAMPLE.HEAT];
    if (loss <= 0) continue;
    const before = S.hp[i];
    S.hp[i] = Math.max(0, before - loss);
    if (before === 100) push(w, s.kind + '.damaged', i, s.x, s.z);
    if (before >= B.tier2Below && S.hp[i] < B.tier2Below) push(w, s.kind + '.collapsed', i, s.x, s.z);
    for (let k = S.partStart[i]; k < S.partStart[i] + S.partCount[i]; k++) {
      const tier = S.parts.tier[k];
      const breaks = (tier === 1 && S.hp[i] < B.tier1Below) || (tier === 2 && S.hp[i] < B.tier2Below);
      if (breaks && S.parts.attached[k]) {
        S.parts.attached[k] = 0;
        // Debris (Task 12) takes detached parts from this queue.
        S.detached.push({ part: k, ix: probe[SAMPLE.IX], iz: probe[SAMPLE.IZ], imp: probe[SAMPLE.IMP] });
        S.dirty = true;
      }
    }
    // On stripped ground nothing stands: the rest goes, the base vaporises without debris.
    if (read(w.ground, GC.STRIPPED, s.x, s.z) >= 128) {
      for (let k = S.partStart[i]; k < S.partStart[i] + S.partCount[i]; k++) {
        if (S.parts.attached[k]) { S.parts.attached[k] = 0; S.dirty = true; }
      }
    }
  }
}
