/* ---------- pieces: particles held rigid by shape matching ---------- */
import { clamp, rnd } from './util.ts';
import { type LaunchField, type Stroke } from './types.ts';
import { buildGeometry } from './surface.ts';
import { game } from './state.ts';
import { crumb, crumble, crunch, thunk } from './sound.ts';
import { GUST_DIR, nowS, reduce } from './main.ts';
import { dirToStage } from './frames.ts';
import { offMat, windAt } from './blow.ts';
import { box, COORD, crumbleCells, exposure, groups, measure, owner, TS } from './bar.ts';
import { K, NX, NY, NZ, OX, OZ, type Piece, type Quat, SY, SZ, type Vec3 } from './values.ts';
export const PMAX = 60000;
export const PX = new Float32Array(PMAX), PY = new Float32Array(PMAX), PZ = new Float32Array(PMAX);
export const QX = new Float32Array(PMAX), QY = new Float32Array(PMAX), QZ = new Float32Array(PMAX);
export const VX = new Float32Array(PMAX), VY = new Float32Array(PMAX), VZ = new Float32Array(PMAX);
export const RX = new Float32Array(PMAX), RY = new Float32Array(PMAX), RZ = new Float32Array(PMAX);
export const PR = new Float32Array(PMAX), PO = new Int32Array(PMAX);
// PS marks particles that touch other pieces.
// PT marks particles touching the board last substep.
export const PS = new Uint8Array(PMAX), PT = new Uint8Array(PMAX);
export const awake: Piece[] = [];
// Units are cells; gravity runs a little slower than real.
export const GRAV = 700, SUBH = 1 / 360, MU_S = 0.75, MU_K = 0.5;
// Mat size in world units, then in cells.
// Its top is y = 0.
export const BW = 40, BD = 26, BT = 0.5, BWc = BW / K, BDc = BD / K, BTc = BT / K;
export const HT = 4096, hStart = new Int32Array(HT + 1), hList = new Int32Array(PMAX);
export const hashOf = (x: number, y: number, z: number) => (Math.imul(x, 92837111) ^ Math.imul(y, 689287499) ^ Math.imul(z, 283923481)) & (HT - 1);
export const RM9 = new Float64Array(9);
export function rot(w: number, x: number, y: number, z: number) {
  const r = RM9;
  r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y - w * z); r[2] = 2 * (x * z + w * y);
  r[3] = 2 * (x * y + w * z); r[4] = 1 - 2 * (x * x + z * z); r[5] = 2 * (y * z - w * x);
  r[6] = 2 * (x * z - w * y); r[7] = 2 * (y * z + w * x); r[8] = 1 - 2 * (x * x + y * y);
  return r;
}
// A piece cut apart hands its cells on and leaves the board.
export function retire(pc: Piece) {
  pc.dead = true;
  pc.ncell = pc.n = 0;
  pc.cells = [];
  pc.mesh!.removeFromParent();
  pc.mesh!.geometry.dispose();
  const i = awake.indexOf(pc);
  if (i >= 0) awake.splice(i, 1);
  pc.awake = false;
}
// Static friction holds small slips.
// Kinetic friction trims larger ones.
export function rub(p: number, nx: number, ny: number, nz: number, pen: number, wa: number, q: number, wb: number) {
  let rx = PX[p] - QX[p], ry = PY[p] - QY[p], rz = PZ[p] - QZ[p];
  if (q >= 0) { rx -= PX[q] - QX[q]; ry -= PY[q] - QY[q]; rz -= PZ[q] - QZ[q]; }
  const rn = rx * nx + ry * ny + rz * nz;
  const tx = rx - rn * nx, ty = ry - rn * ny, tz = rz - rn * nz, tl = Math.hypot(tx, ty, tz);
  if (tl < 1e-9) return;
  const k = tl < MU_S * pen ? 1 : Math.min(1, (MU_K * pen) / tl);
  PX[p] -= tx * k * wa; PY[p] -= ty * k * wa; PZ[p] -= tz * k * wa;
  if (q >= 0) { PX[q] += tx * k * wb; PY[q] += ty * k * wb; PZ[q] += tz * k * wb; }
}
export function board(p: number, pc: Piece, first: boolean) {
  const x = PX[p], z = PZ[p], floor = Math.abs(x) < BWc / 2 && Math.abs(z) < BDc / 2 ? 0 : -BTc;
  const pen = floor + PR[p] - PY[p];
  if (pen <= 0) { if (first) PT[p] = 0; return; }
  if (first) {
    if (!PT[p] && VY[p] < -10 * TS) pc.impact = Math.max(pc.impact, -VY[p]);
    PT[p] = 1;
  }
  PY[p] += pen;
  rub(p, 0, 1, 0, pen, 1, -1, 0);
}
// The best rotation from rest to now, refined from last step's.
export function match(pc: Piece) {
  const s = pc.start, e = s + pc.n, n = pc.n;
  let cx = 0, cy = 0, cz = 0;
  for (let p = s; p < e; p++) { cx += PX[p]; cy += PY[p]; cz += PZ[p]; }
  cx /= n; cy /= n; cz /= n;
  let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
  for (let p = s; p < e; p++) {
    const x = PX[p] - cx, y = PY[p] - cy, z = PZ[p] - cz, rx = RX[p], ry = RY[p], rz = RZ[p];
    a00 += x * rx; a01 += x * ry; a02 += x * rz;
    a10 += y * rx; a11 += y * ry; a12 += y * rz;
    a20 += z * rx; a21 += z * ry; a22 += z * rz;
  }
  let [qw, qx, qy, qz] = pc.q;
  for (let it = 0; it < 4; it++) {
    const r = rot(qw, qx, qy, qz);
    const ox = r[3] * a20 - r[6] * a10 + r[4] * a21 - r[7] * a11 + r[5] * a22 - r[8] * a12;
    const oy = r[6] * a00 - r[0] * a20 + r[7] * a01 - r[1] * a21 + r[8] * a02 - r[2] * a22;
    const oz = r[0] * a10 - r[3] * a00 + r[1] * a11 - r[4] * a01 + r[2] * a12 - r[5] * a02;
    const den = Math.abs(r[0] * a00 + r[3] * a10 + r[6] * a20 + r[1] * a01 + r[4] * a11 + r[7] * a21 + r[2] * a02 + r[5] * a12 + r[8] * a22) + 1e-9;
    const wx = ox / den, wy = oy / den, wz = oz / den, w = Math.hypot(wx, wy, wz);
    if (w < 1e-9) break;
    const hs = Math.sin(w / 2) / w, dw = Math.cos(w / 2), dx = wx * hs, dy = wy * hs, dz = wz * hs;
    const nw = dw * qw - dx * qx - dy * qy - dz * qz;
    const nx = dw * qx + dx * qw + dy * qz - dz * qy;
    const ny = dw * qy - dx * qz + dy * qw + dz * qx;
    const nz = dw * qz + dx * qy - dy * qx + dz * qw;
    const l = Math.hypot(nw, nx, ny, nz);
    qw = nw / l; qx = nx / l; qy = ny / l; qz = nz / l;
  }
  pc.q[0] = qw; pc.q[1] = qx; pc.q[2] = qy; pc.q[3] = qz;
  pc.c[0] = cx; pc.c[1] = cy; pc.c[2] = cz;
  const r = rot(qw, qx, qy, qz);
  for (let p = s; p < e; p++) {
    const rx = RX[p], ry = RY[p], rz = RZ[p];
    PX[p] = cx + r[0] * rx + r[1] * ry + r[2] * rz;
    PY[p] = cy + r[3] * rx + r[4] * ry + r[5] * rz;
    PZ[p] = cz + r[6] * rx + r[7] * ry + r[8] * rz;
  }
}
export function place(pc: Piece) {
  const r = rot(...pc.q), c = pc.c, o = pc.c0;
  pc.mesh!.matrix.set(
    r[0], r[1], r[2], c[0] - (r[0] * o[0] + r[1] * o[1] + r[2] * o[2]),
    r[3], r[4], r[5], c[1] - (r[3] * o[0] + r[4] * o[1] + r[5] * o[2]),
    r[6], r[7], r[8], c[2] - (r[6] * o[0] + r[7] * o[1] + r[8] * o[2]),
    0, 0, 0, 1,
  );
  pc.mesh!.matrixWorldNeedsUpdate = true;
}
// Scored pieces rebuild their skin a few times a second.
export const dirty = new Set<Piece>();

export function spawn(cells: number[]): Piece {
  const pc: Piece = { id: game.pieces.length, cells, mesh: null, start: 0, n: 0, ncell: cells.length, q: [1, 0, 0, 0], c0: [0, 0, 0], c: [0, 0, 0], awake: false, dead: false, still: 0, age: 0, impact: 0, snd: -1 };
  game.pieces.push(pc);
  for (const id of cells) owner[id] = pc.id;
  return pc;
}
// Particles at cell centres, plus the extreme corners for the board.
// A child of a moved piece starts in its parent's pose.
export function arm(pc: Piece, f: LaunchField, loose: boolean, parent: Piece | null = null) {
  pc.start = game.pN;
  for (const c of pc.cells) {
    const p = game.pN++;
    PX[p] = COORD[0][c] + 0.5 - OX; PY[p] = COORD[1][c] + 0.5; PZ[p] = COORD[2][c] + 0.5 - OZ;
    PR[p] = 0.5; PO[p] = pc.id; PT[p] = 0;
    let s = 0;
    for (let d = 0; d < 6 && !s; d++) if (exposure(c, d, pc.id)) s = 1;
    PS[p] = s;
  }
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) for (let sz = -1; sz <= 1; sz += 2) {
    let best = -1e9, bx = 0, by = 0, bz = 0;
    for (const c of pc.cells) {
      const x = COORD[0][c] + (sx > 0 ? 1 : 0) - OX, y = COORD[1][c] + (sy > 0 ? 1 : 0), z = COORD[2][c] + (sz > 0 ? 1 : 0) - OZ;
      const v = sx * x + sy * y + sz * z;
      if (v > best) { best = v; bx = x; by = y; bz = z; }
    }
    const p = game.pN++;
    PX[p] = bx; PY[p] = by; PZ[p] = bz; PR[p] = 0; PO[p] = pc.id; PS[p] = 0; PT[p] = 0;
  }
  pc.n = game.pN - pc.start;
  let cx = 0, cy = 0, cz = 0;
  for (let p = pc.start; p < game.pN; p++) { cx += PX[p]; cy += PY[p]; cz += PZ[p]; }
  cx /= pc.n; cy /= pc.n; cz /= pc.n;
  pc.c0 = [cx, cy, cz];
  pc.c = [cx, cy, cz];
  for (let p = pc.start; p < game.pN; p++) { RX[p] = PX[p] - cx; RY[p] = PY[p] - cy; RZ[p] = PZ[p] - cz; }
  if (parent) {
    const r = rot(...parent.q).slice(), o = parent.c0, c = parent.c;
    for (let p = pc.start; p < game.pN; p++) {
      const x = PX[p] - o[0], y = PY[p] - o[1], z = PZ[p] - o[2];
      PX[p] = c[0] + r[0] * x + r[1] * y + r[2] * z;
      PY[p] = c[1] + r[3] * x + r[4] * y + r[5] * z;
      PZ[p] = c[2] + r[6] * x + r[7] * y + r[8] * z;
    }
    const x = cx - o[0], y = cy - o[1], z = cz - o[2];
    pc.q = parent.q.slice() as Quat;
    pc.c = [c[0] + r[0] * x + r[1] * y + r[2] * z, c[1] + r[3] * x + r[4] * y + r[5] * z, c[2] + r[6] * x + r[7] * y + r[8] * z];
    [cx, cy, cz] = pc.c;
  }
  // Crumbs get their own little jolt and spin.
  // Physics time runs fast.
  // So speeds grow by TS and spins shrink by TS.
  const k = reduce ? 0.4 : 1, kv = k * TS, kw = k / TS;
  let jx = 0, jy = 0, jz = 0, wx = 0, wy = 0, wz = 0;
  if (loose) {
    jx = rnd(-2.5, 2.5) * kv; jy = rnd(2, 6) * kv; jz = rnd(-2.5, 2.5) * kv;
    wx = rnd(-6, 6) * kw; wy = rnd(-3, 3) * kw; wz = rnd(-6, 6) * kw;
  }
  for (let p = pc.start; p < game.pN; p++) {
    const x = PX[p], y = PY[p], z = PZ[p];
    QX[p] = x; QY[p] = y; QZ[p] = z;
    const rx = x - f.fx, ry = y - f.fy, rz = z - f.fz, sx = x - cx, sy = y - cy, sz = z - cz;
    VX[p] = f.nx * f.push + (f.wy * rz - f.wz * ry) + jx + (wy * sz - wz * sy);
    VY[p] = f.ny * f.push + (f.wz * rx - f.wx * rz) + jy + (wz * sx - wx * sz);
    VZ[p] = f.nz * f.push + (f.wx * ry - f.wy * rx) + jz + (wx * sy - wy * sx);
  }
  // A slab tips exactly about its foot, then joins the others.
  if (f.tip && !loose) pc.kin = { ...f.tip, th: 0, bounced: false };
  const mesh = new game.THREE.Mesh(buildGeometry(pc.id, pc.cells, true), game.barMat);
  mesh.matrixAutoUpdate = false;
  game.stage.add(mesh);
  pc.mesh = mesh;
  place(pc);
  wakePiece(pc);
}
export function wakePiece(pc: Piece) {
  if (pc.awake || pc === game.bar || pc.frozen || pc.dead || pc.held) return;
  pc.awake = true;
  pc.still = 0;
  pc.age = 0;
  for (let p = pc.start, e = p + pc.n; p < e; p++) { QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p]; }
  awake.push(pc);
}
export function hashBuild() {
  hStart.fill(0);
  for (const pc of game.pieces) {
    if (pc === game.bar || pc.frozen) continue;
    for (let p = pc.start, e = p + pc.ncell; p < e; p++) if (PS[p]) hStart[hashOf(Math.floor(PX[p]), Math.floor(PY[p]), Math.floor(PZ[p]))]++;
  }
  for (let i = 1; i <= HT; i++) hStart[i] += hStart[i - 1];
  for (const pc of game.pieces) {
    if (pc === game.bar || pc.frozen) continue;
    for (let p = pc.start, e = p + pc.ncell; p < e; p++) if (PS[p]) hList[--hStart[hashOf(Math.floor(PX[p]), Math.floor(PY[p]), Math.floor(PZ[p]))]] = p;
  }
}
// Sphere against the cells of the bar on the board.
export function barHit(p: number) {
  const r = PR[p];
  let x = PX[p] + OX, y = PY[p], z = PZ[p] + OZ;
  if (x < box.lo[0] - 1 || x > box.hi[0] + 2 || y > box.hi[1] + 2 || z < box.lo[2] - 1 || z > box.hi[2] + 2) return;
  const x0 = x, y0 = y, z0 = z;
  const i0 = Math.max(0, Math.floor(x - r)), i1 = Math.min(NX - 1, Math.floor(x + r));
  const j0 = Math.max(0, Math.floor(y - r)), j1 = Math.min(NY - 1, Math.floor(y + r));
  const k0 = Math.max(0, Math.floor(z - r)), k1 = Math.min(NZ - 1, Math.floor(z + r));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    if (owner[i + SY * j + SZ * k] !== game.bar.id) continue;
    const dx = x - clamp(x, i, i + 1), dy = y - clamp(y, j, j + 1), dz = z - clamp(z, k, k + 1), d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2), s = (r - d) / d;
      x += dx * s; y += dy * s; z += dz * s;
    } else {
      // A centre inside a cell leaves by its nearest face.
      const f = [x - i, i + 1 - x, y - j, j + 1 - y, z - k, k + 1 - z];
      let m = 0;
      for (let q = 1; q < 6; q++) if (f[q] < f[m]) m = q;
      const push = f[m] + r;
      if (m === 0) x -= push; else if (m === 1) x += push; else if (m === 2) y -= push; else if (m === 3) y += push; else if (m === 4) z -= push; else z += push;
    }
  }
  const mx = x - x0, my = y - y0, mz = z - z0, ml = Math.hypot(mx, my, mz);
  if (!ml) return;
  PX[p] = x - OX; PY[p] = y; PZ[p] = z - OZ;
  rub(p, mx / ml, my / ml, mz / ml, ml, 1, -1, 0);
}
export function contacts(first: boolean) {
  for (const pc of awake) for (let p = pc.start, e = p + pc.ncell; p < e; p++) {
    if (!PS[p]) continue;
    const ix = Math.floor(PX[p]), iy = Math.floor(PY[p]), iz = Math.floor(PZ[p]);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const h = hashOf(ix + a, iy + b, iz + c);
      for (let k = hStart[h], ke = hStart[h + 1]; k < ke; k++) {
        const q = hList[k], o = game.pieces[PO[q]];
        if (o === pc) continue;
        let dx = PX[p] - PX[q], dy = PY[p] - PY[q], dz = PZ[p] - PZ[q];
        const d2 = dx * dx + dy * dy + dz * dz;
        // A tipping slab shoves crumbs aside but stops at anything big.
        if (pc.kin) { if (d2 < 0.8 && o.ncell * 4 >= pc.ncell) pc.release = true; continue; }
        if ((o.awake && !o.kin && q < p) || d2 >= 1 || d2 < 1e-12) continue;
        const d = Math.sqrt(d2), pen = 1 - d;
        dx /= d; dy /= d; dz /= d;
        if (first) {
          const vn = (VX[p] - VX[q]) * dx + (VY[p] - VY[q]) * dy + (VZ[p] - VZ[q]) * dz;
          if (vn < -20 * TS) pc.impact = Math.max(pc.impact, -vn * 0.6);
          if (!o.awake && vn < -9 * TS) wakePiece(o);
        }
        // Lighter pieces give way more.
        const wa = o.awake && !o.kin ? o.ncell / (o.ncell + pc.ncell) : 1, wb = 1 - wa;
        PX[p] += dx * pen * wa; PY[p] += dy * pen * wa; PZ[p] += dz * pen * wa;
        if (wb) { PX[q] -= dx * pen * wb; PY[q] -= dy * pen * wb; PZ[q] -= dz * pen * wb; }
        rub(p, dx, dy, dz, pen, wa, wb ? q : -1, wb);
      }
    }
  }
}
// A tipping slab turns about its foot under gravity's torque.
export function tip(pc: Piece, h: number) {
  const k = pc.kin!;
  k.w += ((GRAV * (k.hc * Math.sin(k.th) - k.d * Math.cos(k.th))) / k.k2) * h;
  k.th += k.w * h;
  if (k.th >= Math.PI / 2) {
    // Flat on its face: one small bounce, then it rests.
    k.th = Math.PI / 2;
    pc.impact = Math.max(pc.impact, k.w * k.tall * (k.bounced ? 0.5 : 1));
    if (!k.bounced && k.w > 2 * TS && !reduce) { k.w *= -0.2; k.bounced = true; }
    else pc.soft = true;
  }
  const s = Math.sin(k.th / 2), q = pc.q, F = k.foot, o = pc.c0;
  q[0] = Math.cos(k.th / 2); q[1] = k.axis[0] * s; q[2] = 0; q[3] = k.axis[2] * s;
  const r = rot(q[0], q[1], q[2], q[3]);
  for (let p = pc.start, e = p + pc.n; p < e; p++) {
    const x = o[0] + RX[p] - F[0], y = o[1] + RY[p] - F[1], z = o[2] + RZ[p] - F[2];
    QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p];
    PX[p] = F[0] + r[0] * x + r[1] * y + r[2] * z;
    PY[p] = F[1] + r[3] * x + r[4] * y + r[5] * z;
    PZ[p] = F[2] + r[6] * x + r[7] * y + r[8] * z;
  }
  const x = o[0] - F[0], y = o[1] - F[1], z = o[2] - F[2];
  pc.c[0] = F[0] + r[0] * x + r[1] * y + r[2] * z;
  pc.c[1] = F[1] + r[3] * x + r[4] * y + r[5] * z;
  pc.c[2] = F[2] + r[6] * x + r[7] * y + r[8] * z;
}
export function substep(h: number) {
  const damp = 1 - (reduce ? 2.4 : 0.35) * h;
  for (const pc of awake) {
    if (pc.kin) { tip(pc, h); continue; }
    // A nearly still piece is damped hard, so piles stop jittering.
    const dk = pc.slow && !pc.wind ? 1 - 9 * h : damp;
    // The gust pushes high particles harder, so crumbs tumble.
    const wa = (pc.wind || 0) * 1300 * h, wl = (pc.wind || 0) * 520 * h, cy = pc.c[1];
    for (let p = pc.start, e = p + pc.n; p < e; p++) {
      VY[p] -= GRAV * h;
      if (wa) {
        const k = 1 + 0.6 * (PY[p] - cy);
        VX[p] += GUST_DIR[0] * wa * k; VZ[p] += GUST_DIR[1] * wa * k; VY[p] += wl;
      }
      VX[p] *= dk; VY[p] *= dk; VZ[p] *= dk;
      QX[p] = PX[p]; QY[p] = PY[p]; QZ[p] = PZ[p];
      PX[p] += VX[p] * h; PY[p] += VY[p] * h; PZ[p] += VZ[p] * h;
    }
  }
  hashBuild();
  for (let it = 0; it < 2; it++) {
    for (const pc of awake) {
      if (pc.kin) continue;
      for (let p = pc.start, e = p + pc.n; p < e; p++) {
        board(p, pc, !it);
        if (PS[p]) barHit(p);
      }
    }
    contacts(!it);
    for (const pc of awake) if (!pc.kin) match(pc);
  }
  const ih = 1 / h;
  for (const pc of awake) {
    // Landing soaks up most of the swing.
    // A collision just lets go.
    const keep = pc.soft ? 0.08 : 1;
    if (pc.soft || pc.release) pc.kin = null;
    pc.soft = pc.release = false;
    for (let p = pc.start, e = p + pc.n; p < e; p++) {
      let vx = (PX[p] - QX[p]) * ih * keep, vy = (PY[p] - QY[p]) * ih * keep, vz = (PZ[p] - QZ[p]) * ih * keep;
      const s2 = vx * vx + vy * vy + vz * vz;
      const cap = 160 * TS;
      if (s2 > cap * cap) { const k = cap / Math.sqrt(s2); vx *= k; vy *= k; vz *= k; }
      VX[p] = vx; VY[p] = vy; VZ[p] = vz;
    }
  }
}
export function physics(dt: number) {
  if (!awake.length) return false;
  // A frame with no time passed has nothing to step.
  if (dt < 1e-4) return true;
  const n = Math.min(16, Math.max(1, Math.ceil(dt / SUBH - 0.01)));
  for (const pc of awake) pc.wind = game.gust && pc.blow ? windAt(pc.c[0], pc.c[2]) * pc.gk! : 0;
  for (let s = 0; s < n; s++) substep(dt / n);
  const t = nowS();
  for (let k = awake.length - 1; k >= 0; k--) {
    const pc = awake[k];
    pc.age += dt;
    // Rest is judged by this frame's movement and turn.
    const c = pc.c, q = pc.q, lc = pc.lc || (pc.lc = c.slice() as Vec3), lq = pc.lq || (pc.lq = q.slice() as Quat);
    const lin = Math.hypot(c[0] - lc[0], c[1] - lc[1], c[2] - lc[2]) / dt;
    const turn = (2 * Math.acos(Math.min(1, Math.abs(lq[0] * q[0] + lq[1] * q[1] + lq[2] * q[2] + lq[3] * q[3])))) / dt;
    for (let i = 0; i < 4; i++) { lq[i] = q[i]; if (i < 3) lc[i] = c[i]; }
    const motion = lin + 3 * turn;
    pc.still = motion < 0.7 * TS ? pc.still + 1 : 0;
    pc.slow = motion < 3 * TS;
    place(pc);
    // Landings: slabs thunk, crumbs tick.
    if (pc.impact > 12 * TS && t - pc.snd > 0.09) {
      pc.snd = t;
      if (pc.ncell >= 80) thunk(pc.impact / (95 * TS), pc.ncell >= 200);
      // A popped cube crunches on its first two landings.
      else if ((pc.pops as number) > 0) { pc.pops!--; crunch(clamp(pc.impact / (70 * TS)) * 0.5); }
      else crumb(clamp(pc.impact / (60 * TS)) * 0.75, 0, pc.ncell > 20 ? 0.85 : 1.15);
    }
    pc.impact = 0;
    // A blown crumb leaves once it is well past the mat's edge.
    if (pc.blow && offMat(pc.c[0], pc.c[2], game.gust ? 10 : 1) && (!game.gust || pc.c[1] < 0)) { retire(pc); continue; }
    // Reduced motion settles pieces sooner.
    if (!pc.kin && !pc.wind && (pc.still > (reduce ? 6 : 14) || pc.age > (reduce ? 3 : 6))) {
      pc.awake = false;
      pc.slow = false;
      pc.lc = pc.lq = null;
      for (let p = pc.start, e = p + pc.n; p < e; p++) VX[p] = VY[p] = VZ[p] = 0;
      awake.splice(k, 1);
    }
  }
  return true;
}
// The knife's push: away from the bar, tipping over the outer foot.
export function launchField(cells: number[], st: Stroke): LaunchField {
  const lo: Vec3 = [99, 99, 99], hi: Vec3 = [-1, -1, -1], m: Vec3 = [0, 0, 0];
  for (const id of cells) for (let a = 0; a < 3; a++) {
    const c = COORD[a][id];
    if (c < lo[a]) lo[a] = c;
    if (c > hi[a]) hi[a] = c;
    m[a] += c + 0.5;
  }
  for (let a = 0; a < 3; a++) m[a] /= cells.length;
  const k = reduce ? 0.6 : 1;
  const f: LaunchField = { nx: 0, ny: 0, nz: 0, push: 0, wx: 0, wy: 0, wz: 0, fx: m[0] - OX, fy: m[1], fz: m[2] - OZ };
  // A moved piece just eases apart along the cut.
  if (st.pc !== game.bar) return nudge(m, st);
  if (st.p !== 1) {
    const a = st.p, side = m[a] > st.c ? 1 : -1, n: Vec3 = [0, 0, 0];
    n[a] = side;
    const thick = hi[a] - lo[a] + 1, tall = hi[1] - lo[1] + 1, tips = thick < tall * 0.9;
    const foot: Vec3 = [m[0], lo[1], m[2]];
    foot[a] = side > 0 ? hi[a] + 1 : lo[a];
    f.fx = foot[0] - OX; f.fy = foot[1]; f.fz = foot[2] - OZ;
    f.nx = n[0]; f.nz = n[2];
    f.push = (tips ? 1.5 : 4 * k) * TS;
    // Spin from the energy that lifts the centre over the foot.
    const hc = m[1] - lo[1], rc = Math.hypot(hc, Math.abs(foot[a] - m[a]));
    const need = Math.sqrt(2 * GRAV * (rc - hc)) / rc, spin = tips ? need * rnd(1.25, 1.45) : need * 0.35 * k;
    f.wx = n[2] * spin;
    f.wz = -n[0] * spin;
    if (tips && lo[1] === 0) {
      // Inertia about the foot, per unit mass, from the cells.
      let k2 = 1 / 6;
      for (const id of cells) k2 += ((COORD[a][id] + 0.5 - foot[a]) ** 2 + (COORD[1][id] + 0.5) ** 2) / cells.length;
      const eng = Math.sqrt((2 * GRAV * (rc - hc)) / k2);
      f.tip = { foot: [f.fx, f.fy, f.fz], axis: [n[2], 0, -n[0]], hc, d: Math.abs(foot[a] - m[a]), k2, tall, w: eng * rnd(1.15, 1.35) };
    }
  } else {
    // Under a horizontal cut, pieces skid on with the blade.
    f.push = rnd(12, 20) * k * TS;
    if (st.t === 0) f.nx = st.dirT; else f.nz = st.dirT;
    f.ny = 0.15;
  }
  return f;
}
// A moved piece's halves ease apart along the cut normal.
export function nudge(m: Vec3, st: Stroke): LaunchField {
  const n: Vec3 = [0, 0, 0], w: Vec3 = [0, 0, 0];
  n[st.p] = m[st.p] > st.c ? 1 : -1;
  dirToStage(st.pc, n, w);
  return { nx: w[0], ny: w[1] + 0.3, nz: w[2], push: (reduce ? 1.2 : 2.5) * TS, wx: 0, wy: 0, wz: 0, fx: 0, fy: 0, fz: 0 };
}
export function split(st: Stroke) {
  const pc = st.pc, onBoard = pc === game.bar, comps = groups(pc.cells);
  if (comps.length < 2) { dirty.add(pc); return; }
  // On the board, the part standing widest stays put.
  // Elsewhere the largest part barely moves.
  let keep = 0, best = -1;
  comps.forEach((cs, k) => {
    let foot = 0;
    if (onBoard) for (const id of cs) if (COORD[1][id] === 0) foot++;
    const sc = foot * 65536 + cs.length;
    if (sc > best) { best = sc; keep = k; }
  });
  // Particles run out after many cuts.
  // Then the cut waits for a new bar.
  if (!onBoard && game.pN + pc.cells.length + 8 * (comps.length + 8) > PMAX) { dirty.add(pc); return; }
  const made: [Piece, LaunchField, boolean][] = [], flat = st.p === 1;
  if (onBoard) game.bar.cells = comps[keep];
  else retire(pc);
  comps.forEach((cs, k) => {
    if (onBoard && k === keep) return;
    const whole = launchField(cs, st), parts = crumbleCells(cs);
    if (!onBoard && k === keep) whole.push *= 0.2;
    // Crumbs ride half the slab's swing, so they pile close by.
    const ride = flat || !onBoard ? whole : { ...whole, push: whole.push * 0.5, wx: whole.wx * 0.5, wz: whole.wz * 0.5 };
    let low = 99;
    for (const id of cs) low = Math.min(low, COORD[1][id]);
    for (const part of parts) {
      const base = parts.length === 1 || (onBoard ? part.some(id => COORD[1][id] === low) : part.length * 2 > cs.length);
      made.push([spawn(part), base && !flat && onBoard ? launchField(part, st) : ride, (flat && onBoard) || !base]);
    }
  });
  measure();
  for (const [npc, f, loose] of made) arm(npc, f, loose, onBoard ? null : pc);
  if (onBoard) rebuild(game.bar);
  // Pieces near the cut, or stacked off the board, may lose support.
  const near = made.map(m => m[0].c);
  for (const o of game.pieces) {
    if (o.dead || !o.cells.length) continue;
    if (o.c && (o.c[1] > 3.3 || near.some(c => Math.abs(c[0] - o.c[0]) + Math.abs(c[2] - o.c[2]) < 13.5))) wakePiece(o);
  }
  for (const sh of game.shavings) if (!sh.growing) sh.rest = false;
  const crumbs = made.filter(m => m[2]).length;
  crumb(0.9, 0, 0.8);
  if (crumbs) crumble(Math.min(14, 3 + crumbs * 2));
}
export function rebuild(pc: Piece) {
  dirty.delete(pc);
  if (pc.dead || !pc.mesh) return;
  const g = buildGeometry(pc.id, pc.cells, pc !== game.bar);
  pc.mesh.geometry.dispose();
  pc.mesh.geometry = g;
}
export function rebuildDirty() {
  for (const pc of [...dirty]) rebuild(pc);
}
