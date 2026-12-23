// Resting pieces big enough to cut, the bar first.
import { type Box3I, type StageRay, type Vec2, type VoxelHit } from './types.ts';
import { game } from './state.ts';
import { voxelHit } from './scene.ts';
import { rot } from './pieces.ts';
import { box, COORD } from './bar.ts';
import { OX, OZ, type Piece, type Vec3 } from './values.ts';
export const CUT_MIN = 40;

/* ---------- frames: each piece maps grid cells to the stage ---------- */
// Grid coordinates are the bar's original cell indices.
// The bar never moves; other pieces carry a turn and a shift.
export function toStage(pc: Piece, g: Vec3, out: Vec3): Vec3 {
  const x = g[0] - OX, y = g[1], z = g[2] - OZ;
  if (pc === game.bar) { out[0] = x; out[1] = y; out[2] = z; return out; }
  const r = rot(...pc.q), o = pc.c0, c = pc.c, dx = x - o[0], dy = y - o[1], dz = z - o[2];
  out[0] = c[0] + r[0] * dx + r[1] * dy + r[2] * dz;
  out[1] = c[1] + r[3] * dx + r[4] * dy + r[5] * dz;
  out[2] = c[2] + r[6] * dx + r[7] * dy + r[8] * dz;
  return out;
}
export function dirToStage(pc: Piece, v: Vec3, out: Vec3): Vec3 {
  if (pc === game.bar) { out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; return out; }
  const r = rot(...pc.q), x = v[0], y = v[1], z = v[2];
  out[0] = r[0] * x + r[1] * y + r[2] * z;
  out[1] = r[3] * x + r[4] * y + r[5] * z;
  out[2] = r[6] * x + r[7] * y + r[8] * z;
  return out;
}
// A stage ray in a piece's grid coordinates.
export function rayIn(rs: StageRay, pc: Piece): StageRay {
  if (pc === game.bar) return { o: [rs.o[0] + OX, rs.o[1], rs.o[2] + OZ], d: rs.d };
  const r = rot(...pc.q), c = pc.c, o0 = pc.c0, d = rs.d;
  const dx = rs.o[0] - c[0], dy = rs.o[1] - c[1], dz = rs.o[2] - c[2];
  return {
    o: [r[0] * dx + r[3] * dy + r[6] * dz + o0[0] + OX, r[1] * dx + r[4] * dy + r[7] * dz + o0[1], r[2] * dx + r[5] * dy + r[8] * dz + o0[2] + OZ],
    d: [r[0] * d[0] + r[3] * d[1] + r[6] * d[2], r[1] * d[0] + r[4] * d[1] + r[7] * d[2], r[2] * d[0] + r[5] * d[1] + r[8] * d[2]],
  };
}
export function bounds(pc: Piece): Box3I {
  if (pc === game.bar) return box;
  const lo: Vec3 = [99, 99, 99], hi: Vec3 = [-1, -1, -1];
  for (const id of pc.cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
  }
  return { lo, hi };
}
export function cuttable() {
  return game.pieces.filter(pc => (pc === game.bar ? pc.cells.length > 0 : !pc.dead && !pc.frozen && !pc.held && !pc.awake && !pc.kin && pc.ncell >= CUT_MIN));
}
// The nearest piece a stage ray meets, with its face.
export function hitAny(rs: StageRay) {
  let best: { pc: Piece; hit: VoxelHit; r: StageRay } | null = null;
  for (const pc of cuttable()) {
    const r = rayIn(rs, pc), h = voxelHit(r, pc);
    if (h && (!best || h.t < best.hit.t)) best = { pc, hit: h, r };
  }
  return best;
}
// The grid axis that points up now, if the piece lies square.
export function upAxis(pc: Piece): Vec2 | null {
  if (pc === game.bar) return [1, 1];
  const r = rot(...pc.q), up = [r[3], r[4], r[5]];
  let a = 0;
  for (let i = 1; i < 3; i++) if (Math.abs(up[i]) > Math.abs(up[a])) a = i;
  return Math.abs(up[a]) > 0.85 ? [a, Math.sign(up[a])] : null;
}
