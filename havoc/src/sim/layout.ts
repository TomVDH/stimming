// Village, roads, farms, fields, trees and harbor on the terrain.
// Phase 1 plans roads and buildings; grading follows; phase 2 fills the land.
import { fsin, fcos, fatan2 } from './fmath.ts';
import { heightAt, slopeDeg } from './terrain.ts';
import { depthAt } from './water.ts';
import { FINE, FLUID, HALF } from './grid.ts';
import { createNoise } from './noise.ts';
import { planYards, inYard } from './yards.ts';
import type { Point } from './grid.ts';
import type { Yard } from './yards.ts';
import type { Skeleton } from './skeleton.ts';
import type { Terrain } from './terrain.ts';
import type { Fluid } from './water.ts';
import type { Rng } from './rng.ts';
import type { Hasher } from './hash.ts';

export { DECOR, YARD_STYLES } from './yards.ts';

// A yawed rectangle: w spans its width, d its depth.
export interface Obb extends Point { w: number; d: number; yaw: number }
// A hedge, a fence or a wall from a to b.
export interface Line { ax: number; az: number; bx: number; bz: number }

export type BuildingKind = 'house' | 'shop' | 'church' | 'pub' | 'barn' | 'windmill' | 'lighthouse';

export interface Building extends Obb {
  id: number;
  kind: BuildingKind;
  // The grading writes the height of the pad.
  y?: number;
  town?: boolean;
}

export interface Road {
  id: number;
  pts: Point[];
  w: number;
  kind: string;
  village?: boolean;
  town?: boolean;
}

export interface Span { a: Point; b: Point; road: number }

export interface Field {
  id: number;
  poly: Point[];
  cx: number;
  cz: number;
  crop: string;
  rowDir: number;
}

export interface Tree extends Point { r: number; kind: string }
export interface Stall extends Point { yaw: number }
export interface Boat extends Point { yaw: number }
export interface Market extends Point { r: number; stalls: Stall[] }
export type Pier = [Point, Point];

export interface RoadNode extends Point { id: number }
export interface RoadEdge { a: number; b: number; len: number; road: number }

// Phase 1: roads and buildings, before the land fills in.
export interface LayoutPlan {
  square: Point;
  roads: Road[];
  buildings: Building[];
  market: Market;
  beach: Point;
  harborRoot: Point;
  bridgeNear: Point;
  green: Obb;
  bridges: Span[];
  yards?: Yard[];
}

export interface Layout {
  roads: Road[];
  roadGraph: { nodes: RoadNode[]; edges: RoadEdge[] };
  buildings: Building[];
  market: Market;
  fields: Field[];
  pastures: number[];
  hedges: Line[];
  walls: Line[];
  yards: Yard[];
  fences: Line[];
  yardHedges: Line[];
  trees: Tree[];
  lamps: Point[];
  bridges: Span[];
  harbor: Point & { piers: Pier[]; boats: Boat[] };
  crossings: number[];
  points: Record<'plateau' | 'square' | 'pasture' | 'coast' | 'harbor', Point>;
  landmarks: { church: number; pub: number; windmill: number; lighthouse: number; volcanoHill: Point };
}

interface HouseSlot extends Point { rx: number; rz: number; order: number; town?: boolean }

const DEG = Math.PI / 180;
const sq = (v: number) => v * v;
const dist = (ax: number, az: number, bx: number, bz: number) => Math.sqrt(sq(ax - bx) + sq(az - bz));
// Direction for a compass angle: 0 is north (-z), 90 degrees is east (+x).
const dir = (a: number) => [fsin(a), -fcos(a)];

export const CROPS = ['wheat', 'pasture', 'rapeseed', 'corn', 'plough'];
const KINDS = ['house', 'shop', 'church', 'pub', 'barn', 'windmill', 'lighthouse'];

export function distToSegment(ax: number, az: number, bx: number, bz: number, x: number, z: number) {
  const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
  const u = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)) : 0;
  return dist(ax + u * ex, az + u * ez, x, z);
}

export function distToPolyline(pts: Point[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) best = Math.min(best, distToSegment(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, x, z));
  return best;
}

function segsCross(a: Point, b: Point, c: Point, d: Point) {
  const o = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

// Splits crossing road segments at their meeting point, in both roads.
// The shared vertex becomes one graph node, so routes can turn there.
function knitRoads(roads: Road[]) {
  for (let pass = 0; pass < 200; pass++) {
    let found = null;
    outer: for (let i = 0; i < roads.length; i++) {
      const A = roads[i].pts;
      for (let a = 0; a < A.length - 1; a++) {
        for (let j = i; j < roads.length; j++) {
          const B = roads[j].pts;
          for (let b = j === i ? a + 2 : 0; b < B.length - 1; b++) {
            if (segsCross(A[a], A[a + 1], B[b], B[b + 1])) { found = { i, a, j, b }; break outer; }
          }
        }
      }
    }
    if (!found) return;
    const { i, a, j, b } = found;
    const p = roads[i].pts[a], q = roads[i].pts[a + 1], c = roads[j].pts[b], d = roads[j].pts[b + 1];
    const den = (q.x - p.x) * (d.z - c.z) - (q.z - p.z) * (d.x - c.x);
    const t = ((c.x - p.x) * (d.z - c.z) - (c.z - p.z) * (d.x - c.x)) / den;
    const x = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t };
    // Insert the later index first, so the earlier splice stays valid in one road.
    if (i === j && b > a) { roads[j].pts.splice(b + 1, 0, { ...x }); roads[i].pts.splice(a + 1, 0, { ...x }); }
    else { roads[i].pts.splice(a + 1, 0, { ...x }); roads[j].pts.splice(b + 1, 0, { ...x }); }
  }
}

// Distance from segment pq to a polygon's edges; zero when they cross.
export function segToPoly(p: Point, q: Point, poly: Point[]) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (segsCross(p, q, a, b)) return 0;
    best = Math.min(best, distToSegment(p.x, p.z, q.x, q.z, a.x, a.z), distToSegment(a.x, a.z, b.x, b.z, p.x, p.z), distToSegment(a.x, a.z, b.x, b.z, q.x, q.z));
  }
  return best;
}

export function pointInPoly(poly: Point[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

// Axes of a yawed rectangle: u spans the width, v (the facing) spans the depth.
const axes = (r: Obb) => [[fcos(r.yaw), -fsin(r.yaw)], [fsin(r.yaw), fcos(r.yaw)]];

// Separating-axis test for two yawed rectangles; margin is the minimum gap.
export function obbOverlap(a: Obb, b: Obb, margin = 0) {
  const A = axes(a), B = axes(b);
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const [ax, az] of [...A, ...B]) {
    const proj = (r: Obb, R: number[][]) => (r.w / 2 + margin / 2) * Math.abs(R[0][0] * ax + R[0][1] * az) + (r.d / 2 + margin / 2) * Math.abs(R[1][0] * ax + R[1][1] * az);
    if (Math.abs(dx * ax + dz * az) >= proj(a, A) + proj(b, B)) return false;
  }
  return true;
}

export function insideObb(r: Obb, x: number, z: number, inflate = 0) {
  const [[ux, uz], [vx, vz]] = axes(r);
  const dx = x - r.x, dz = z - r.z;
  return Math.abs(dx * ux + dz * uz) <= r.w / 2 + inflate && Math.abs(dx * vx + dz * vz) <= r.d / 2 + inflate;
}

// Splits each segment into equal parts no longer than step; corners stay exact.
function densify(pts: Point[], step = 20) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const n = Math.max(1, Math.ceil(dist(a.x, a.z, b.x, b.z) / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  return out;
}

const clampSlab = (p: Point, m = 6) => ({ x: Math.min(HALF - m, Math.max(-HALF + m, p.x)), z: Math.min(HALF - m, Math.max(-HALF + m, p.z)) });

// Phase 1: roads, the square and every building.
export function planLayout(skel: Skeleton, terrain: Terrain, fluid: Fluid, rng: Rng): LayoutPlan {
  const S = { x: skel.plateau.x, z: skel.plateau.z };
  const at = (a: number, r: number) => { const [dx, dz] = dir(a); return { x: S.x + dx * r, z: S.z + dz * r }; };
  const land = (x: number, z: number, minH = 0.8) => Math.abs(x) < HALF - 12 && Math.abs(z) < HALF - 12 && heightAt(terrain, x, z) > minH && depthAt(fluid, x, z) < 0.05;
  const roads: Road[] = [];
  const addRoad = (pts: Point[], w: number, kind: string) => { const r: Road = { id: roads.length, pts: densify(pts.map((p) => clampSlab(p))), w, kind }; roads.push(r); return r; };

  // An English village: a winding high street, a green beside it, and lanes off it.
  const vr = rng.fork('village');
  const a0 = vr.range(-15, 15) * DEG;
  const [fx, fz] = dir(a0), [rx, rz] = dir(a0 + 90 * DEG);
  const phase = vr.range(0, 6.28);
  const hs = (t: number) => {
    const side = 26 * fsin(t * 2.8 + phase);
    return { x: S.x + fx * 165 * t + rx * side, z: S.z + fz * 165 * t + rz * side };
  };
  // Junction parameters stay exact vertices, so the road graph joins there.
  const T = { south: -1, west: -0.5, laneB: -0.3, east: -0.6, green: 0.1, laneA: 0.5, laneC: 0.75, north: 1 };
  const ts = [...new Set([-1, -0.85, -0.8, -0.6, -0.5, -0.3, -0.15, 0, 0.1, 0.25, 0.4, 0.5, 0.62, 0.75, 0.88, 0.95, 1])].sort((a, b) => a - b);
  const high = addRoad(ts.map(hs), 7, 'main');
  high.village = true;
  const G = { x: hs(T.green).x + rx * 42, z: hs(T.green).z + rz * 42 };
  // A lane: starts on the high street and wanders off to one side.
  const lane = (t: number, side: number, len: number, bendDeg: number) => {
    const p0 = hs(t), pts = [p0];
    let ang = a0 + side * 90 * DEG;
    for (let k = 1; k <= 5; k++) {
      ang += (bendDeg / 5) * DEG + vr.range(-8, 8) * DEG;
      const [dx, dz] = dir(ang), prev = pts[pts.length - 1];
      pts.push({ x: prev.x + dx * len / 5, z: prev.z + dz * len / 5 });
    }
    const r = addRoad(pts, 5, 'lane');
    return Object.assign(r, { village: true, raw: pts });
  };
  // Lanes leave the high street on both sides; spurs branch off the lanes.
  const lanes = [
    lane(T.laneA, 1, vr.range(110, 140), -35), lane(T.laneB, -1, vr.range(100, 130), 30), lane(T.laneC, -1, vr.range(80, 110), -25),
    lane(-0.85, 1, vr.range(90, 120), 25), lane(0.25, -1, vr.range(90, 120), -30), lane(0.95, 1, vr.range(70, 100), 30),
  ];
  for (const l of lanes) {
    const base = l.raw[3], prev = l.raw[2];
    const ang = fatan2(base.x - prev.x, base.z - prev.z) + (vr.float() < 0.5 ? 1 : -1) * vr.range(50, 75) * DEG;
    const len = vr.range(50, 85), mid = { x: base.x + fsin(ang) * len / 2, z: base.z + fcos(ang) * len / 2 };
    const end = { x: mid.x + fsin(ang + vr.range(-0.4, 0.4)) * len / 2, z: mid.z + fcos(ang + vr.range(-0.4, 0.4)) * len / 2 };
    const spur = addRoad([base, mid, end], 4, 'lane');
    spur.village = true;
  }

  // Main roads leave from the high street.
  const north = hs(T.north), south = hs(T.south), westJ = hs(T.west), eastJ = hs(T.east);
  addRoad([north, { x: north.x - 20, z: S.z - 380 }, { x: S.x - 50, z: -600 }, { x: S.x - 40, z: -HALF + 6 }], 7, 'main');
  addRoad([eastJ, { x: eastJ.x + 160, z: eastJ.z + 10 }, { x: S.x + 330, z: S.z + 30 }, { x: HALF - 6, z: S.z + 60 }], 7, 'main');
  const beach = { x: south.x + 10, z: skel.coastZ(south.x + 10) - 30 };
  addRoad([south, beach], 6, 'main');
  let near = skel.river[0];
  for (const p of skel.river) if (dist(p.x, p.z, S.x, S.z) < dist(near.x, near.z, S.x, S.z)) near = p;
  const harborRoot = { x: skel.harbor.x, z: skel.coastZ(skel.harbor.x) - 18 };
  addRoad([westJ, { x: near.x + 30, z: near.z }, { x: near.x - 30, z: near.z }, { x: (near.x + harborRoot.x) / 2 - 40, z: (near.z + harborRoot.z) / 2 }, harborRoot], 7, 'main');

  // The seaside town: a quay street along the shore and two streets climbing inland.
  const quayPts: Point[] = [];
  for (let dx = -130; dx <= 110; dx += 30) {
    const x = harborRoot.x + dx;
    quayPts.push(dx === -10 ? harborRoot : { x, z: skel.coastZ(x) - 20 });
  }
  const quay = addRoad(quayPts, 6, 'lane');
  quay.town = true;
  for (const k of [1, 6]) {
    const q = quayPts[k];
    const up = addRoad([q, { x: q.x + vr.range(-12, 12), z: q.z - 40 }, { x: q.x + vr.range(-20, 20), z: q.z - 80 }], 5, 'lane');
    up.town = true;
  }

  // Lanes and spurs that cross another road get a real junction there.
  knitRoads(roads);

  const buildings: Building[] = [];
  const roadClear = (b: Building) => roads.every((r) => distToPolyline(r.pts, b.x, b.z) > r.w / 2 + Math.max(b.w, b.d) / 2 + 1);
  let reservedAreas: Obb[] = [];
  const fits = (b: Building) => buildings.every((o) => !obbOverlap(o, b, 2)) && reservedAreas.every((o) => !obbOverlap(o, b, 3)) && roadClear(b);
  const cornersDry = (b: Building) => {
    const [[ux, uz], [vx, vz]] = axes(b);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([s, t]) => land(b.x + ux * s * b.w / 2 + vx * t * b.d / 2, b.z + uz * s * b.w / 2 + vz * t * b.d / 2));
  };
  const facing = (b: Building, tx: number, tz: number) => fatan2(tx - b.x, tz - b.z);
  const place = (b: Building) => { if (land(b.x, b.z) && cornersDry(b) && fits(b)) { buildings.push(b); return true; } return false; };

  // The green stays open; nothing is built on it.
  reservedAreas = [{ x: G.x, z: G.z, w: 50, d: 46, yaw: a0 }];
  const civicFits = (b: Building) => buildings.every((o) => !obbOverlap(o, b, 2)) && roadClear(b);
  const putCivic = (kind: BuildingKind, x: number, z: number, w: number, d: number, tx: number, tz: number) => {
    const b: Building = { id: 0, kind, x, z, w, d, yaw: 0 };
    b.yaw = facing(b, tx, tz);
    // Civic slots slide outward until they clear roads and neighbours.
    for (let k = 0; k < 30 && !civicFits(b); k++) { b.x += (x - tx) * 0.04; b.z += (z - tz) * 0.04; }
    buildings.push(b);
    return b;
  };
  // Church and pub try a fan of spots around the green before sliding outward.
  const aroundGreen = (kind: BuildingKind, w: number, d: number, pref: number) => {
    for (const r of [38, 46, 54, 62]) {
      for (const da of [0, -20, 20, -40, 40, -60, 60]) {
        const [dx, dz] = dir(pref + da * DEG);
        const b: Building = { id: 0, kind, x: G.x + dx * r, z: G.z + dz * r, w, d, yaw: 0 };
        b.yaw = facing(b, G.x, G.z);
        if (civicFits(b) && reservedAreas.every((o) => !obbOverlap(o, b, 3))) { buildings.push(b); return b; }
      }
    }
    const [dx, dz] = dir(pref);
    return putCivic(kind, G.x + dx * 40, G.z + dz * 40, w, d, G.x, G.z);
  };
  aroundGreen('church', 12, 24, a0);
  aroundGreen('pub', 11, 9, a0 + 90 * DEG);
  for (const t of [-0.12, 0.02, 0.16, 0.3]) {
    const p = hs(t);
    putCivic('shop', p.x - rx * 11, p.z - rz * 11, 9, 8, p.x, p.z);
  }

  // Farms sit in open land away from the village.
  const farmRng = rng.fork('farms');
  const farmSpots: (Point & { k: number })[] = [];
  for (let z = -520; z < skel.coastZ(0) - 60; z += 40) {
    for (let x = -700; x <= 700; x += 40) {
      const jx = x + farmRng.range(-12, 12), jz = z + farmRng.range(-12, 12);
      if (dist(jx, jz, S.x, S.z) < 280 || slopeDeg(terrain, jx, jz) > 10 || !land(jx, jz, 1.2)) continue;
      if (dist(jx, jz, skel.volcano.x, skel.volcano.z) < skel.volcano.r) continue;
      // Barn plots stay clear of the river banks.
      if (distToPolyline(skel.river, jx, jz) < 45) continue;
      farmSpots.push({ x: jx, z: jz, k: farmRng.u32() });
    }
  }
  farmSpots.sort((a, b) => a.k - b.k);
  const barns: Building[] = [];
  for (const s of farmSpots) {
    if (barns.length === 3) break;
    if (barns.some((o) => dist(o.x, o.z, s.x, s.z) < 260)) continue;
    const b: Building = { id: 0, kind: 'barn', x: s.x, z: s.z, w: 14, d: 20, yaw: farmRng.range(0, 2 * Math.PI) };
    if (place(b)) barns.push(b);
  }
  // A lane joins each barn to the nearest road vertex.
  for (const b of barns) {
    let best = roads[0].pts[0];
    for (const r of roads) for (const p of r.pts) if (dist(p.x, p.z, b.x, b.z) < dist(best.x, best.z, b.x, b.z)) best = p;
    const front = { x: b.x + fsin(b.yaw) * (b.d / 2 + 6), z: b.z + fcos(b.yaw) * (b.d / 2 + 6) };
    addRoad([front, best], 4, 'lane');
  }

  const windmill: Building = { id: 0, kind: 'windmill', x: skel.ridge.x, z: skel.ridge.z, w: 8, d: 8, yaw: 0 };
  for (let k = 0; k < 40 && !place(windmill); k++) { windmill.x += 6; windmill.z += 4; }
  const lh: Building = { id: 0, kind: 'lighthouse', x: skel.harbor.x - 110, z: 0, w: 7, d: 7, yaw: 0 };
  lh.z = skel.coastZ(lh.x) - 14;
  for (let k = 0; k < 60 && !place(lh); k++) { lh.z -= 3; lh.x += k % 2 ? 4 : -4; }

  // Houses line the village streets first, then the main roads.
  const houseRng = rng.fork('houses');
  const slots: HouseSlot[] = [];
  const along = (r: Road, offset: number, from: number, to: number, step: number) => {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      const L = dist(a.x, a.z, b.x, b.z);
      for (let s = step / 2; s < L; s += step) {
        const x = a.x + (b.x - a.x) * s / L, z = a.z + (b.z - a.z) * s / L;
        const dS = dist(x, z, S.x, S.z);
        if (dS < from || dS > to) continue;
        const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
        for (const side of [1, -1]) slots.push({ x: x + nx * offset * side, z: z + nz * offset * side, rx: x, rz: z, order: dS + houseRng.range(0, 8) });
      }
    }
  };
  // Terraces front the high street; lane cottages sit back; strays line the main roads.
  const villageRoads = roads.filter((r) => r.village);
  along(villageRoads[0], 10, 0, 220, 10.5);
  for (const r of villageRoads.slice(1)) along(r, 12, 0, 320, 14);
  for (const s2 of slots) s2.order = dist(s2.x, s2.z, G.x, G.z) + houseRng.range(0, 25);
  const mainFrom = slots.length;
  for (const r of roads.filter((x) => !x.village && !x.town && x.kind === 'main')) along(r, 18, 170, 520, 20);
  for (let k = mainFrom; k < slots.length; k++) slots[k].order += 1000;
  const townFrom = slots.length;
  for (const r of roads.filter((x) => x.town)) along(r, 10, 0, 2000, 11);
  // A second row behind the front keeps the town quota on tight coasts.
  const secondRow = slots.length;
  for (const r of roads.filter((x) => x.town)) along(r, 21, 0, 2000, 11);
  for (let k = townFrom; k < slots.length; k++) { slots[k].town = true; slots[k].order = dist(slots[k].x, slots[k].z, harborRoot.x, harborRoot.z) + houseRng.range(0, 10); }
  for (let k = secondRow; k < slots.length; k++) slots[k].order += 400;
  slots.sort((a, b) => a.order - b.order);
  const quota: Record<'village' | 'town', number> = { village: 40, town: 16 };
  const got = { village: 0, town: 0 };
  for (const s of slots) {
    const who = s.town ? 'town' : 'village';
    if (got[who] === quota[who]) continue;
    const b: Building = { id: 0, kind: 'house', x: s.x, z: s.z, w: houseRng.range(7, 9.5), d: houseRng.range(6.5, 8.5), yaw: 0 };
    b.yaw = facing(b, s.rx, s.rz) + houseRng.range(-0.06, 0.06);
    if (s.town) b.town = true;
    if (slopeDeg(terrain, b.x, b.z) < 14 && place(b)) got[who]++;
  }
  buildings.forEach((b, i) => { b.id = i; });

  // Market stalls stand in two rows on the green.
  const market: Market = { x: G.x, z: G.z, r: 24, stalls: [] };
  for (let k = 0; k < 8; k++) {
    const u = (k % 4) * 8 - 12, v = k < 4 ? -6 : 6;
    const x = G.x + rx * u + fx * v, z = G.z + rz * u + fz * v;
    market.stalls.push({ x, z, yaw: fatan2(-fx * Math.sign(v), -fz * Math.sign(v)) });
  }
  return { square: G, roads, buildings, market, beach, harborRoot, bridgeNear: near, green: reservedAreas[0], bridges: [] };
}

// Flattens road beds and building plots, then refreshes the terrain baseline.
export function gradePlots(terrain: Terrain, plan: LayoutPlan, fluid: Fluid, skel: Skeleton) {
  const h = terrain.h, N = FINE.n;
  // Grading never touches the river channel, so its bed stays monotone.
  const channel = new Uint8Array(N * N);
  for (const p of skel.river) {
    const reach = p.w / 2 + 4;
    for (let iz = FINE.toIz(p.z - reach - 20); iz <= FINE.toIz(p.z + reach + 20); iz++) {
      for (let ix = FINE.toIx(p.x - reach - 20); ix <= FINE.toIx(p.x + reach + 20); ix++) {
        if (distToPolyline(skel.river, FINE.cx(ix), FINE.cz(iz)) < reach) channel[iz * N + ix] = 1;
      }
    }
  }
  const inChannel = (x: number, z: number) => channel[FINE.toIz(z) * N + FINE.toIx(x)] === 1;
  const blend = (cx: number, cz: number, reach: number, fn: (i: number, x: number, z: number) => void) => {
    const x0 = FINE.toIx(cx - reach), x1 = FINE.toIx(cx + reach), z0 = FINE.toIz(cz - reach), z1 = FINE.toIz(cz + reach);
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) if (!channel[iz * N + ix]) fn(iz * N + ix, FINE.cx(ix), FINE.cz(iz));
  };
  plan.bridges = [];
  for (const r of plan.roads) {
    const pts = densify(r.pts, 2);
    const raw = pts.map((p) => heightAt(terrain, p.x, p.z));
    const wet = pts.map((p) => depthAt(fluid, p.x, p.z) > 0.3 || heightAt(terrain, p.x, p.z) < 0.3 || inChannel(p.x, p.z));
    // A moving average gives the road bed a gentle grade.
    const bed = raw.map((_, i) => {
      let s = 0, n = 0;
      for (let k = Math.max(0, i - 5); k <= Math.min(raw.length - 1, i + 5); k++) if (!wet[k]) { s += raw[k]; n++; }
      return n ? s / n : raw[i];
    });
    let span: Span | null = null;
    pts.forEach((p, i) => {
      if (wet[i]) { span = span ?? { a: { ...p }, b: { ...p }, road: r.id }; span.b = { ...p }; return; }
      if (span) { plan.bridges.push(span); span = null; }
      const reach = r.w / 2 + 3;
      blend(p.x, p.z, reach, (j, x, z) => {
        const d = dist(x, z, p.x, p.z);
        const t = d <= r.w / 2 ? 1 : 1 - (d - r.w / 2) / 3;
        if (t > 0 && h[j] > 0.3) h[j] += (bed[i] - h[j]) * t * 0.5;
      });
    });
    if (span) plan.bridges.push(span);
  }
  // A blend ring never tilts the pad of a building graded before.
  const graded: Building[] = [];
  for (const b of plan.buildings) {
    let s = 0, n = 0;
    blend(b.x, b.z, Math.max(b.w, b.d), (j, x, z) => { if (insideObb(b, x, z)) { s += h[j]; n++; } });
    const target = n ? s / n : heightAt(terrain, b.x, b.z);
    blend(b.x, b.z, Math.max(b.w, b.d) / 2 + 8, (j, x, z) => {
      let t = 0;
      if (insideObb(b, x, z, 2)) t = 1;
      else for (let k = 1; k <= 6; k++) if (insideObb(b, x, z, 2 + k)) { t = 1 - k / 7; break; }
      if (t > 0 && (t === 1 || !graded.some((o) => insideObb(o, x, z, 1)))) h[j] += (target - h[j]) * t;
    });
    graded.push(b);
    b.y = target;
  }
  terrain.base = h.slice();
  const all = { x0: 0, z0: 0, x1: N - 1, z1: N - 1 };
  terrain.dirty = { ...all };
  terrain.bedDirty = { ...all };
}

const lerpP = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });

export function polyArea(p: Point[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.z - q.x * p[i].z; }
  return a / 2;
}

export function isConvex(p: Point[]) {
  const n = p.length, sign = polyArea(p) >= 0 ? 1 : -1;
  for (let k = 0; k < n; k++) {
    const a = p[k], b = p[(k + 1) % n], c = p[(k + 2) % n];
    if (((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) * sign < 0) return false;
  }
  return true;
}

// Moves every edge of a convex polygon inward by m metres.
export function insetPoly(p: Point[], m: number) {
  const n = p.length, sign = polyArea(p) >= 0 ? 1 : -1;
  const lines = p.map((a, i) => {
    const b = p[(i + 1) % n], len = dist(a.x, a.z, b.x, b.z) || 1;
    const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
    // The inward normal is the left normal on a positive-area polygon.
    return { x: a.x - dz * m * sign, z: a.z + dx * m * sign, dx, dz };
  });
  return lines.map((l1, i) => {
    const l0 = lines[(i + n - 1) % n];
    const den = l0.dx * l1.dz - l0.dz * l1.dx;
    if (Math.abs(den) < 1e-9) return { x: l1.x, z: l1.z };
    const t = ((l1.x - l0.x) * l1.dz - (l1.z - l0.z) * l1.dx) / den;
    return { x: l0.x + l0.dx * t, z: l0.z + l0.dz * t };
  });
}

// FLUID-grid cells where a field may lie: dry, gentle, off roads, plots and the village core.
function fieldMask(plan: LayoutPlan, skel: Skeleton, terrain: Terrain, fluid: Fluid, dry: (x: number, z: number, minH: number) => boolean) {
  const { square: S, roads, buildings } = plan;
  const n = FLUID.n, free = new Uint8Array(n * n), wet = new Uint8Array(n * n);
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const x = FLUID.cx(ix), z = FLUID.cz(iz);
      wet[iz * n + ix] = depthAt(fluid, x, z) > 0.02 ? 1 : 0;
      free[iz * n + ix] = Math.abs(x) <= HALF - 10 && Math.abs(z) <= HALF - 10 && dry(x, z, 0.4)
        && slopeDeg(terrain, x, z) <= 18 && dist(x, z, S.x, S.z) >= skel.plateau.r + 20 ? 1 : 0;
    }
  }
  // Water blocks its neighbours too, as depth blends across cells.
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      if (!wet[iz * n + ix]) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const jx = ix + dx, jz = iz + dz;
        if (jx >= 0 && jz >= 0 && jx < n && jz < n) free[jz * n + jx] = 0;
      }
    }
  }
  const block = (x0: number, z0: number, x1: number, z1: number, hit: (x: number, z: number) => boolean) => {
    for (let iz = FLUID.toIz(z0); iz <= FLUID.toIz(z1); iz++) {
      for (let ix = FLUID.toIx(x0); ix <= FLUID.toIx(x1); ix++) if (hit(FLUID.cx(ix), FLUID.cz(iz))) free[iz * n + ix] = 0;
    }
  };
  // Margins cover the half-diagonal of a 4 m cell.
  for (const r of roads) {
    const m = r.w / 2 + 6;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      block(Math.min(a.x, b.x) - m, Math.min(a.z, b.z) - m, Math.max(a.x, b.x) + m, Math.max(a.z, b.z) + m,
        (x, z) => distToSegment(a.x, a.z, b.x, b.z, x, z) < m);
    }
  }
  // The upstream river is a ribbon the solver does not hold.
  const river = skel.river;
  for (let i = 0; i < river.length - 1; i++) {
    const a = river[i], b = river[i + 1], m = Math.max(a.w, b.w) / 2 + 6;
    block(Math.min(a.x, b.x) - m, Math.min(a.z, b.z) - m, Math.max(a.x, b.x) + m, Math.max(a.z, b.z) + m,
      (x, z) => distToSegment(a.x, a.z, b.x, b.z, x, z) < m);
  }
  for (const y of plan.yards ?? []) {
    const xs = y.poly.map((p) => p.x), zs = y.poly.map((p) => p.z);
    block(Math.min(...xs) - 6, Math.min(...zs) - 6, Math.max(...xs) + 6, Math.max(...zs) + 6, (x, z) => inYard([y], x, z, 5));
  }
  for (const b of buildings) {
    const m = Math.max(b.w, b.d) / 2 + 8;
    block(b.x - m, b.z - m, b.x + m, b.z + m, (x, z) => insideObb(b, x, z, 7));
  }
  return free;
}

// Every village has these, so a gap is a planning fault.
function found<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`the layout has no ${what}`);
  return v;
}

// Phase 2: fields, hedges, walls, trees, lamps, harbor and graph, on the final water.
export function fillLayout(plan: LayoutPlan, skel: Skeleton, terrain: Terrain, fluid: Fluid, rng: Rng): Layout {
  const { square: S, roads, buildings } = plan;
  const onRoad = (x: number, z: number, m: number) => roads.some((r) => distToPolyline(r.pts, x, z) < r.w / 2 + m);
  const onPlot = (x: number, z: number, m: number) => buildings.some((b) => insideObb(b, x, z, m));
  const dry = (x: number, z: number, minH: number) => heightAt(terrain, x, z) > minH && depthAt(fluid, x, z) <= 0.05;

  // Back gardens come before the fields, so fields keep off them.
  const garden = planYards(plan, terrain, fluid, rng);
  plan.yards = garden.yards;

  // Fields: a warped lattice of shared corners, split down into a quilt.
  const fr = rng.fork('fields');
  const free = fieldMask(plan, skel, terrain, fluid, dry);
  // Exact road test: mask cells miss roads that clip a corner.
  const clearOfRoads = (poly: Point[]) => roads.every((r) => r.pts.every((p, i) => !pointInPoly(poly, p.x, p.z)
    && (i === r.pts.length - 1 || segToPoly(p, r.pts[i + 1], poly) >= r.w / 2 + 1)));
  const fits = (poly: Point[]) => {
    const xs = poly.map((p) => p.x), zs = poly.map((p) => p.z);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 3) {
      for (let z = Math.min(...zs); z <= Math.max(...zs); z += 3) {
        if (pointInPoly(poly, x, z) && !free[FLUID.idx(FLUID.toIx(x), FLUID.toIz(z))]) return false;
      }
    }
    return clearOfRoads(poly);
  };
  const warp = createNoise(rng.fork('quilt')).warp;
  const ang = fr.range(-14, 14) * DEG, ca = fcos(ang), sa = fsin(ang);
  const lines = (lo: number, hi: number) => { const out = [lo]; while (out[out.length - 1] < hi) out.push(out[out.length - 1] + fr.range(85, 190)); return out; };
  const cols = lines(-960, 960), rows = lines(-960, 960);
  // Each corner moves once, so the four patches around it stay stitched.
  const corner = cols.map((x) => rows.map((z) => {
    const [wx, wz] = warp(x + fr.range(-14, 14), z + fr.range(-14, 14), 45, 0.004);
    return { x: wx * ca - wz * sa, z: wx * sa + wz * ca };
  }));
  const patches: Point[][] = [];
  const place = (q: Point[], depth: number) => {
    const area = Math.abs(polyArea(q));
    if (area < 1800 || q.every((p) => Math.abs(p.x) > HALF || Math.abs(p.z) > HALF)) return;
    const field = insetPoly(q, 1.5);
    // Some big patches split anyway, so field sizes vary.
    const splitAnyway = area > 16000 && fr.float() < 0.35;
    if (!splitAnyway && isConvex(q) && isConvex(field) && fits(field)) { patches.push(field); return; }
    if (depth >= 6) return;
    // Split across the longer pair of edges, off centre.
    const t = fr.range(0.35, 0.65), u = t + fr.range(-0.1, 0.1);
    if (dist(q[0].x, q[0].z, q[1].x, q[1].z) + dist(q[3].x, q[3].z, q[2].x, q[2].z) >= dist(q[1].x, q[1].z, q[2].x, q[2].z) + dist(q[0].x, q[0].z, q[3].x, q[3].z)) {
      const a = lerpP(q[0], q[1], t), b = lerpP(q[3], q[2], u);
      place([q[0], a, b, q[3]], depth + 1);
      place([a, q[1], q[2], b], depth + 1);
    } else {
      const a = lerpP(q[1], q[2], t), b = lerpP(q[0], q[3], u);
      place([q[0], q[1], a, b], depth + 1);
      place([b, a, q[2], q[3]], depth + 1);
    }
  };
  for (let i = 0; i < cols.length - 1; i++) {
    // About one patch in five stays open grass between the fields.
    for (let j = 0; j < rows.length - 1; j++) if (fr.float() >= 0.2) place([corner[i][j], corner[i + 1][j], corner[i + 1][j + 1], corner[i][j + 1]], 0);
  }
  const fields: Field[] = patches.slice(0, 200).map((poly, i) => ({
    id: i + 1, poly, cx: poly.reduce((a, p) => a + p.x, 0) / 4, cz: poly.reduce((a, p) => a + p.z, 0) / 4, crop: CROPS[0], rowDir: 0,
  }));
  const weights = [0.26, 0.22, 0.14, 0.2, 0.18];
  for (const f of fields) {
    let u = fr.float(), c = 0;
    while (c < weights.length - 1 && u > weights[c]) { u -= weights[c]; c++; }
    f.crop = CROPS[c];
    f.rowDir = fr.range(0, Math.PI);
  }
  // Pastures sit nearest the barns; at least four exist.
  const barns = buildings.filter((b) => b.kind === 'barn');
  const nearBarn = (f: Field) => Math.min(...barns.map((b) => dist(b.x, b.z, f.cx, f.cz)));
  const byBarn = [...fields].sort((a, b) => nearBarn(a) - nearBarn(b));
  for (const f of byBarn) { if (fields.filter((x) => x.crop === 'pasture').length >= 4) break; f.crop = 'pasture'; }
  const pastures = fields.filter((f) => f.crop === 'pasture').map((f) => f.id);

  const hedges: Line[] = [], walls: Line[] = [...garden.walls];
  for (const f of fields) {
    for (let i = 0; i < 4; i++) {
      const a = f.poly[i], b = f.poly[(i + 1) % 4];
      (f.crop === 'pasture' ? walls : hedges).push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
    }
  }

  // Trees: woods on the hills, river banks, the village edge and farm orchards.
  const tr = rng.fork('trees');
  const trees: Tree[] = [];
  const inField = (x: number, z: number) => fields.some((f) => pointInPoly(f.poly, x, z));
  const tryTree = (x: number, z: number, kind: string, r: number) => {
    if (trees.length >= 400) return false;
    if (Math.abs(x) > HALF - 6 || Math.abs(z) > HALF - 6) return false;
    if (!dry(x, z, 0.5) || onRoad(x, z, 2) || onPlot(x, z, 3) || inField(x, z) || inYard(garden.yards, x, z, 1.5)) return false;
    if (trees.some((t) => sq(t.x - x) + sq(t.z - z) < 36)) return false;
    trees.push({ x, z, r, kind });
    return true;
  };
  // Placement order: river banks, village edge, orchards, then woods take what is left.
  for (let i = 0; i < skel.estuaryStart; i += 1) {
    const p = skel.river[i];
    for (const side of [1, -1]) tryTree(p.x + side * tr.range(12, 22), p.z + tr.range(-8, 8), 'poplar', tr.range(2.5, 4));
  }
  for (let k = 0; k < 120; k++) {
    const a = tr.range(0, 2 * Math.PI), d = tr.range(118, 168);
    tryTree(S.x + d * fcos(a), S.z + d * fsin(a), 'oak', tr.range(3, 5));
  }
  for (const b of barns) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) tryTree(b.x - 30 + i * 9, b.z + 26 + j * 9, 'apple', 2.5);
  }
  for (let wood = 0; wood < 4; wood++) {
    const cx = tr.range(-650, 650), cz = tr.range(-700, -260), rad = tr.range(60, 95);
    for (let k = 0; k < 160; k++) {
      const a = tr.range(0, 2 * Math.PI), d = rad * Math.sqrt(tr.float());
      tryTree(cx + d * fcos(a), cz + d * fsin(a), tr.float() < 0.8 ? 'oak' : 'poplar', tr.range(3, 5.5));
    }
  }
  for (let k = 0; trees.length < 200 && k < 4000; k++) tryTree(tr.range(-740, 740), tr.range(-740, skel.coastZ(0) - 20), 'oak', tr.range(3, 5));

  const lamps: Point[] = [];
  for (const r of roads.filter((x) => x.village)) {
    for (let i = 0; i < r.pts.length - 1; i += 1) {
      const a = r.pts[i], b = r.pts[i + 1], L = dist(a.x, a.z, b.x, b.z) || 1;
      const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
      if (i % 2 === 0) lamps.push({ x: a.x + nx * (r.w / 2 + 1.5), z: a.z + nz * (r.w / 2 + 1.5) });
    }
  }

  // The pier runs south from the harbor root; boats moor on both sides.
  const hr = plan.harborRoot;
  const cz0 = skel.coastZ(hr.x);
  // Three jetties run south from the quay; boats moor along both sides.
  const piers = [-55, 0, 55].map((dx): Pier => {
    const x = hr.x + dx, c = skel.coastZ(x);
    return [{ x, z: c - 2 }, { x, z: c + 62 }];
  });
  const boats: Boat[] = [];
  const br = rng.fork('boats');
  for (let k = 0; boats.length < 14 && k < 600; k++) {
    const p = piers[k % 3], side = Math.floor(k / 3) % 2 ? 1 : -1, row = Math.floor(k / 6);
    const x = p[0].x + side * (8 + br.range(0, 3)), z = p[0].z + 16 + row * 8;
    if (depthAt(fluid, x, z) > 1.8 && boats.every((b) => dist(b.x, b.z, x, z) > 7)) boats.push({ x, z, yaw: br.range(-0.3, 0.3) + (side > 0 ? Math.PI / 2 : -Math.PI / 2) });
  }

  // The road graph merges road vertices that share a position.
  const nodes: RoadNode[] = [], edges: RoadEdge[] = [], key = new Map<string, number>();
  const nodeAt = (p: Point) => {
    const k = `${Math.round(p.x * 2)},${Math.round(p.z * 2)}`;
    const known = key.get(k);
    if (known !== undefined) return known;
    const id = nodes.length;
    key.set(k, id);
    nodes.push({ id, x: p.x, z: p.z });
    return id;
  };
  for (const r of roads) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = nodeAt(r.pts[i]), b = nodeAt(r.pts[i + 1]);
      if (a !== b) edges.push({ a, b, len: dist(nodes[a].x, nodes[a].z, nodes[b].x, nodes[b].z), road: r.id });
    }
  }
  const degree = nodes.map(() => 0);
  for (const e of edges) { degree[e.a]++; degree[e.b]++; }
  const crossings = nodes.filter((n) => degree[n.id] >= 3 && dist(n.x, n.z, S.x, S.z) < 90).map((n) => n.id);

  const pasture = found(fields.find((f) => f.crop === 'pasture'), 'pasture');
  return {
    roads,
    roadGraph: { nodes, edges },
    buildings,
    market: plan.market,
    fields,
    pastures,
    hedges,
    walls,
    yards: garden.yards,
    fences: garden.fences,
    yardHedges: garden.hedges,
    trees,
    lamps,
    bridges: plan.bridges,
    harbor: { x: hr.x, z: hr.z, piers, boats },
    crossings,
    points: {
      plateau: { x: skel.plateau.x, z: skel.plateau.z },
      square: { x: S.x, z: S.z },
      pasture: { x: pasture.cx, z: pasture.cz },
      coast: { x: plan.beach.x, z: plan.beach.z },
      harbor: { x: hr.x, z: hr.z },
    },
    landmarks: {
      church: found(buildings.find((b) => b.kind === 'church'), 'church').id,
      pub: found(buildings.find((b) => b.kind === 'pub'), 'pub').id,
      windmill: buildings.find((b) => b.kind === 'windmill')?.id ?? -1,
      lighthouse: buildings.find((b) => b.kind === 'lighthouse')?.id ?? -1,
      volcanoHill: { x: skel.volcano.x, z: skel.volcano.z },
    },
  };
}

export function hashLayout(L: Layout, h: Hasher) {
  for (const b of L.buildings) { h.u32(KINDS.indexOf(b.kind)); h.f32(b.x); h.f32(b.z); h.f32(b.yaw); h.f32(b.w); h.f32(b.d); }
  for (const r of L.roads) for (const p of r.pts) { h.f32(p.x); h.f32(p.z); }
  for (const f of L.fields) { h.u32(CROPS.indexOf(f.crop)); for (const p of f.poly) { h.f32(p.x); h.f32(p.z); } }
  for (const t of L.trees) { h.f32(t.x); h.f32(t.z); }
  for (const b of L.harbor.boats) { h.f32(b.x); h.f32(b.z); }
  for (const y of L.yards) { for (const p of y.poly) { h.f32(p.x); h.f32(p.z); } h.u32(y.items.length); for (const d of y.items) { h.f32(d.x); h.f32(d.z); } }
}
