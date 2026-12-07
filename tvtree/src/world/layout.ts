import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, lerp, type Vec3 } from '../util.ts';
import { KX, KY, TREE, treeGeometry, type BranchMeta } from '../models/tree.ts';
import { hookGeometry } from '../models/cord.ts';
import { isHang, type SeatDef } from '../models/tv/set.ts';
import { state } from '../state.ts';
import { H, bend, physics } from './physics.ts';
import { place, sets, type TvSet } from './sets.ts';
import { treeMesh } from './scenery.ts';

/* ---------- layout: the tree mesh, its collision segments and every rest point ---------- */
// A collision segment of one branch, with its wobble slot and radii.
export interface Seg { a: Vec3; b: Vec3; slot: number; ra: number; rb: number; ua: number; ub: number }
export let built = false;
export let treeMeta: BranchMeta[] = [];
export let treeSegs: Seg[] = [];
// The tree and every anchor follow the stage shape.
export function build() {
  built = true;
  const { g, meta } = treeGeometry();
  treeMeta = meta;
  treeMesh.geometry = g;
  treeSegs = [];
  TREE.forEach((br, bi) => {
    const m = meta[bi], n = Math.max(3, Math.ceil(m.mainLen / 0.12)), k = m.mainLen / m.len;
    const rad = (f: number) => lerp(br.r[0], br.r[1], Math.pow(f * k, 0.85)) + (bi === 0 ? 0.11 * Math.exp(-f * 16) : 0);
    for (let j = 0; j < n; j++) {
      const f0 = j / n, f1 = (j + 1) / n, a = m.main.getPointAt(f0), b = m.main.getPointAt(f1);
      treeSegs.push({
        a: [a.x, a.y, a.z], b: [b.x, b.y, b.z], slot: br.w, ra: rad(f0), rb: rad(f1),
        ua: bi ? m.along0 + (1 - m.along0) * f0 * k : 0, ub: bi ? m.along0 + (1 - m.along0) * f1 * k : 0,
      });
    }
  });
  for (const s of sets) placeRest(s);
  settle(240);
}
function placeRest(s: TvSet) {
  const def = s.def;
  if (isHang(def)) {
    const m = treeMeta[def.b], br = TREE[def.b], p = m.main.getPointAt(def.t), f = (def.t * m.mainLen) / m.len;
    const r = lerp(br.r[0], br.r[1], Math.pow(f, 0.85));
    // A steel ring wraps the branch; the cord drops from its lowest point.
    s.hookR = r + 0.011;
    s.rest = [p.x, p.y - s.hookR, p.z];
    if (s.knot) {
      s.knot.geometry.dispose();
      s.knot.geometry = hookGeometry(s.hookR);
      s.knot.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), m.main.getTangentAt(def.t));
    }
    s.along = m.along0 + (1 - m.along0) * f;
    s.slot = br.w;
    s.R = def.L + s.attach;
  } else {
    s.rest = def.wedge ? wedgeSeat(s, def, def.wedge) : [def.seat[0] * KX, def.seat[1] * KY, def.seat[2]];
    s.along = def.al || 0;
    s.slot = def.w || 0;
  }
  const a = bend(s.rest, s.along, s.slot, s.anchor);
  s.c = s.hang ? [a[0], a[1] - s.R, a[2]] : [a[0], a[1] - s.low, a[2]];
  s.n = [...s.c];
  s.v = [0, 0, 0];
  s.slack = 0;
  s.o = [0, 0, 0];
  s.ov = [0, 0, 0];
  s.seatP = [...a];
  s.seatV = [0, 0, 0];
  s.seatA = [0, 0, 0];
}
// A wedged set drops into the V until its box first meets the wood.
// The box is turned by its roll; every branch is tested in 3D.
function wedgeSeat(s: TvSet, def: SeatDef, wedge: [number, number]): Vec3 {
  const roll = def.roll || 0, cr = Math.cos(roll), sr = Math.sin(roll), z0 = def.seat[2];
  const cy0 = Math.cos(def.yaw), sy0 = Math.sin(def.yaw);
  const wood = TREE.map((br, bi) => {
    const m = treeMeta[bi], pts: [number, number, number, number][] = [];
    for (let j = 0; j <= 60; j++) {
      const t = j / 60, p = m.main.getPointAt(t);
      pts.push([p.x, p.y, p.z, lerp(br.r[0], br.r[1], Math.pow((t * m.mainLen) / m.len, 0.85)) + (bi ? 0 : 0.11 * Math.exp(-t * 16))]);
    }
    return pts;
  });
  // Points on the box faces, turned about the view axis.
  const box: Vec3[] = [];
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) for (let k = 0; k <= 4; k++) {
    const u = i / 6 - 0.5, v = j / 6 - 0.5, q = k / 4 - 0.5;
    if (Math.abs(u) < 0.5 && Math.abs(v) < 0.5 && Math.abs(q) < 0.5) continue;
    const x = u * s.w, y = v * s.h, z = q * s.d, rx = x * cr - y * sr, ry = x * sr + y * cr;
    box.push([rx * cy0 + z * sy0, ry, -rx * sy0 + z * cy0]);
  }
  const hits = (cx: number, cy: number) => wood.some(pts => {
    for (let j = 1; j < pts.length; j++) {
      const [ax, ay, az, ra] = pts[j - 1], [bx, by, bz, rb] = pts[j], dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz;
      for (const [px, py, pz] of box) {
        const qx = cx + px - ax, qy = cy + py - ay, qz = z0 + pz - az;
        const t = clamp((qx * dx + qy * dy + qz * dz) / l2), ex = qx - dx * t, ey = qy - dy * t, ez = qz - dz * t;
        if (ex * ex + ey * ey + ez * ez < lerp(ra, rb, t) ** 2) return true;
      }
    }
    return false;
  });
  // The centre follows the middle of the V as it climbs.
  const [L, R] = wedge.map(i => treeMeta[i].main);
  const mid = (y: number) => {
    const near = (c: CatmullRomCurve3) => { let b = c.getPointAt(0); for (let j = 1; j <= 60; j++) { const p = c.getPointAt(j / 60); if (Math.abs(p.y - y) < Math.abs(b.y - y)) b = p; } return b.x; };
    return (near(L) + near(R)) / 2;
  };
  const half = s.h / 2;
  for (let cy = treeMeta[0].main.getPointAt(1).y; cy < 3.2; cy += 0.006) {
    const cx = mid(cy - half * 0.5);
    if (!hits(cx, cy)) return [cx, cy + s.low, z0];
  }
  return [def.seat[0] * KX, def.seat[1] * KY, z0];
}
// Quiet steps let overlapping sets nudge apart before anyone looks.
export function settle(n: number) {
  const q = state.quiet;
  state.quiet = true;
  for (let i = 0; i < n; i++) {
    physics(H);
    for (const s of sets) place(s);
  }
  for (const s of sets) { s.v.fill(0); s.twv = 0; }
  state.quiet = q;
}
