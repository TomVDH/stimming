/* ---------- shard bodies: rigid plates over a height field ---------- */
// Contacts are solved on velocity, with accumulated impulses.
// A thin skin catches a contact one step before it touches.
import { lerp } from '../ui/bar.ts';
import { type Body, type BrickBody, type Contact, type Vec3, type Vec4 } from '../types.ts';
import { game } from '../state.ts';
import { thudSound, tinkle } from '../sound.ts';
import { CT, reduce } from '../main.ts';
import { FB, FD, T } from './cracks.ts';
export const H = 1 / 240, REC = 4, CAP = 720, HS = 0.012, MU = 0.5, ITER = 5, SKIN = 0.003, SLOP = 0.0006;
export const qrot = <T extends number[] | Float64Array>(q: Vec4, x: number, y: number, z: number, o: T, k = 0): T => {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z;
  o[k] = x + 2 * (qy * cz - qz * cy);
  o[k + 1] = y + 2 * (qz * cx - qx * cz);
  o[k + 2] = z + 2 * (qx * cy - qy * cx);
  return o;
};
export const tv: Vec3 = [0, 0, 0], kv: Vec3 = [0, 0, 0], pv: Vec3 = [0, 0, 0];
// The world inverse inertia is R·diag(ii)·Rᵀ, built once per step.
export function inertia(b: Body | BrickBody) {
  const [x, y, z, w] = b.q, I = b.iw, d = b.ii;
  const R = [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
  ];
  for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) {
    I[3 * i + j] = I[3 * j + i] = R[3 * i] * d[0] * R[3 * j] + R[3 * i + 1] * d[1] * R[3 * j + 1] + R[3 * i + 2] * d[2] * R[3 * j + 2];
  }
}
export function iinv(b: Body | BrickBody, x: number, y: number, z: number, o: Vec3) {
  const I = b.iw;
  o[0] = I[0] * x + I[1] * y + I[2] * z;
  o[1] = I[3] * x + I[4] * y + I[5] * z;
  o[2] = I[6] * x + I[7] * y + I[8] * z;
  return o;
}
// Effective mass along n at arm r: 1/m + (r×n)·I⁻¹(r×n).
export function kOf(b: Body | BrickBody, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number) {
  const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx;
  iinv(b, cx, cy, cz, kv);
  return b.im + cx * kv[0] + cy * kv[1] + cz * kv[2];
}
export function pointVel(b: Body | BrickBody, c: Contact) {
  const v = b.v, w = b.w;
  pv[0] = v[0] + w[1] * c.rz - w[2] * c.ry;
  pv[1] = v[1] + w[2] * c.rx - w[0] * c.rz;
  pv[2] = v[2] + w[0] * c.ry - w[1] * c.rx;
  return pv[0] * c.nx + pv[1] * c.ny + pv[2] * c.nz;
}
export function push(b: Body | BrickBody, c: Contact, jx: number, jy: number, jz: number) {
  const v = b.v, w = b.w;
  v[0] += jx * b.im; v[1] += jy * b.im; v[2] += jz * b.im;
  iinv(b, c.ry * jz - c.rz * jy, c.rz * jx - c.rx * jz, c.rx * jy - c.ry * jx, kv);
  w[0] += kv[0]; w[1] += kv[1]; w[2] += kv[2];
}

export function hfInit() {
  const nx = Math.ceil((2 * game.XB) / HS), nz = Math.ceil((game.ZMAX - game.Z0) / HS);
  game.hf = { nx, nz, h: new Float32Array(nx * nz) };
  // The frame's bottom bar is a sill shards can land on.
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -game.XB + (i + 0.5) * HS, z = game.Z0 + (j + 0.5) * HS;
    if (Math.abs(x) <= game.FW / 2 && Math.abs(z) <= FD / 2) game.hf.h[j * nx + i] = FB;
  }
}
export const cellH = (i: number, j: number) => (i < 0 || j < 0 || i >= game.hf!.nx || j >= game.hf!.nz ? 0 : game.hf!.h[j * game.hf!.nx + i]);
// Bilinear reads keep cell edges from rocking small shards.
export function ground(x: number, z: number) {
  const u = (x + game.XB) / HS - 0.5, w = (z - game.Z0) / HS - 0.5, i = Math.floor(u), j = Math.floor(w), fu = u - i, fw = w - j;
  const a = cellH(i, j) + (cellH(i + 1, j) - cellH(i, j)) * fu, b = cellH(i, j + 1) + (cellH(i + 1, j + 1) - cellH(i, j + 1)) * fu;
  return a + (b - a) * fw;
}
// A resting shard raises the floor under its outline.
export function stamp(b: Body) {
  const n = b.poly.length / 2, W = new Float64Array(n * 3);
  for (let k = 0; k < n; k++) {
    qrot(b.q, b.poly[2 * k], b.poly[2 * k + 1], 0, W, 3 * k);
    W[3 * k] += b.p[0]; W[3 * k + 1] += b.p[1]; W[3 * k + 2] += b.p[2];
  }
  const N = qrot(b.q, 0, 0, 1, [0, 0, 0]), flat = Math.abs(N[1]) > 0.25;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = -1e9;
  for (let k = 0; k < n; k++) {
    x0 = Math.min(x0, W[3 * k]); x1 = Math.max(x1, W[3 * k]);
    z0 = Math.min(z0, W[3 * k + 2]); z1 = Math.max(z1, W[3 * k + 2]);
    top = Math.max(top, W[3 * k + 1]);
  }
  const i0 = Math.max(0, Math.floor((x0 + game.XB) / HS)), i1 = Math.min(game.hf!.nx - 1, Math.floor((x1 + game.XB) / HS));
  const j0 = Math.max(0, Math.floor((z0 - game.Z0) / HS)), j1 = Math.min(game.hf!.nz - 1, Math.floor((z1 - game.Z0) / HS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -game.XB + (i + 0.5) * HS, z = game.Z0 + (j + 0.5) * HS;
    let inside = false;
    for (let k = 0, m = n - 1; k < n; m = k++) {
      const zk = W[3 * k + 2], zm = W[3 * m + 2];
      if ((zk > z) !== (zm > z) && x < ((W[3 * m] - W[3 * k]) * (z - zk)) / (zm - zk) + W[3 * k]) inside = !inside;
    }
    if (!inside) continue;
    const y = flat ? b.p[1] - (N[0] * (x - b.p[0]) + N[2] * (z - b.p[2])) / N[1] + T / (2 * Math.abs(N[1])) : top;
    const c = j * game.hf!.nx + i;
    if (y > game.hf!.h[c]) game.hf!.h[c] = Math.min(y, top + T);
  }
}
export function contact(b: Body | BrickBody, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, d: number) {
  if (game.nCT >= CT.length) return;
  const c = CT[game.nCT++];
  c.rx = rx; c.ry = ry; c.rz = rz; c.nx = nx; c.ny = ny; c.nz = nz; c.d = d;
  c.jn = c.jx = c.jy = c.jz = 0;
  c.kn = kOf(b, rx, ry, rz, nx, ny, nz);
}
// The solver returns the hardest landing speed, for the sound.
export function solve(b: Body | BrickBody) {
  let hit = 0;
  for (let i = 0; i < game.nCT; i++) {
    const c = CT[i], vn = pointVel(b, c);
    // A gap may close this step, but no more.
    c.tgt = c.d > 0 ? -c.d / H : 0;
    // A hard landing bounces a little.
    if (-vn * H >= c.d) {
      hit = Math.max(hit, -vn);
      if (vn < -1.1) c.tgt = -0.28 * vn;
    }
    const tx = pv[0] - c.nx * vn, ty = pv[1] - c.ny * vn, tz = pv[2] - c.nz * vn, ts = Math.hypot(tx, ty, tz);
    c.kt = ts > 1e-6 ? kOf(b, c.rx, c.ry, c.rz, tx / ts, ty / ts, tz / ts) : c.kn;
  }
  for (let it = 0; it < ITER; it++) {
    for (let i = 0; i < game.nCT; i++) {
      const c = CT[i];
      let vn = pointVel(b, c);
      const jn = Math.max(c.jn + (c.tgt - vn) / c.kn, 0), dj = jn - c.jn;
      c.jn = jn;
      if (dj) push(b, c, c.nx * dj, c.ny * dj, c.nz * dj);
      // Friction cancels the slide, inside the cone.
      vn = pointVel(b, c);
      const ox = c.jx, oy = c.jy, oz = c.jz;
      let ax = ox - (pv[0] - c.nx * vn) / c.kt, ay = oy - (pv[1] - c.ny * vn) / c.kt, az = oz - (pv[2] - c.nz * vn) / c.kt;
      const lim = MU * c.jn, al = Math.hypot(ax, ay, az);
      if (al > lim) { const k = lim / al; ax *= k; ay *= k; az *= k; }
      c.jx = ax; c.jy = ay; c.jz = az;
      push(b, c, ax - ox, ay - oy, az - oz);
    }
  }
  return hit;
}
export const grav = () => (reduce ? 17 : 8.4);
export function substep() {
  const g = grav(), now = game.sim!.t;
  let moving = 0;
  for (const b of game.bodies) {
    if (b.sleep || b.hang) continue;
    moving++;
    if (now < b.rel) continue;
    if (b.sweep) {
      b.p[0] += H*b.sweep;
      b.p[1] -= H*.6;
      if (Math.abs(b.p[0])>game.XB+b.size || b.p[1]<-b.size) b.sleep=true;
    } else if (game.tool==='magnet' && game.using) {
      const a = now*4 + b.cx*31 + b.cy*15, r = .07+.25*Math.abs(Math.sin(b.cy*21));
      const target = [game.using.at.x+Math.sin(a)*r,1+game.using.at.y+Math.cos(a)*r,.23+.12*Math.sin(b.cx*20)];
      for(let j=0;j<3;j++) {
        b.v[j] += ((target[j]-b.p[j])*95-b.v[j]*13)*H;
        b.p[j] += b.v[j]*H;
      }
    } else stepBody(b, game.glass==='molten' ? g*.36 : g, now);
  }
  game.sim!.t += H;
  return moving;
}
// One body, one step: gravity, contacts, damping, sleep.
export function stepBody(b: Body | BrickBody, g: number, now: number) {
  const p = b.p, q = b.q, v = b.v, w = b.w;
  v[1] -= g * H;
  inertia(b);
  // Contacts: hull points near the floor or a wall.
  // The skin grows with speed, so fast shards never sink in.
  const skin = SKIN + (Math.hypot(v[0], v[1], v[2]) + Math.hypot(w[0], w[1], w[2]) * b.size) * H * 1.5;
  const P = b.cp, n = P.length / 3;
  let onFloor = false, py = 0, pxl = 0, pxr = 0, pzf = 0, pzb = 0;
  game.nCT = 0;
  for (let k = 0; k < n; k++) {
    qrot(q, P[3 * k], P[3 * k + 1], P[3 * k + 2], tv);
    const rx = tv[0], ry = tv[1], rz = tv[2], x = rx + p[0], y = ry + p[1], z = rz + p[2];
    const d = y - ground(x, z);
    if (d < skin) { contact(b, rx, ry, rz, 0, 1, 0, d); onFloor = true; py = Math.max(py, -d); }
    if (x < -game.XB + skin) { contact(b, rx, ry, rz, 1, 0, 0, x + game.XB); pxl = Math.max(pxl, -game.XB - x); }
    if (x > game.XB - skin) { contact(b, rx, ry, rz, -1, 0, 0, game.XB - x); pxr = Math.max(pxr, x - game.XB); }
    if (z > game.ZMAX - skin) { contact(b, rx, ry, rz, 0, 0, -1, game.ZMAX - z); pzf = Math.max(pzf, z - game.ZMAX); }
    if (z < game.Z0 + skin) { contact(b, rx, ry, rz, 0, 0, 1, z - game.Z0); pzb = Math.max(pzb, game.Z0 - z); }
  }
  const hit = game.nCT ? solve(b) : 0;
  if (hit > 0.6 && now - b.hit > 0.05) { b.hit = now; if (b.brick) thudSound(p[0] / game.XB, hit / 4); else tinkle(b.size, hit, p[0] / game.XB); }
  // Contact damping: rocking dies quickly, slow shards settle.
  if (onFloor) {
    const s2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, w2 = w[0] ** 2 + w[1] ** 2 + w[2] ** 2;
    const kl = Math.exp(-(s2 < 0.04 ? 9 : 1.2) * H), ka = Math.exp(-(w2 < 4 ? 14 : 5) * H);
    v[0] *= kl; v[1] *= kl; v[2] *= kl;
    w[0] *= ka; w[1] *= ka; w[2] *= ka;
  }
  p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
  // Spin advances the orientation, renormalised each step.
  const dx = 0.5 * H * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), dy = 0.5 * H * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]);
  const dz = 0.5 * H * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), dw = -0.5 * H * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]);
  q[0] += dx; q[1] += dy; q[2] += dz; q[3] += dw;
  const ql = Math.hypot(q[0], q[1], q[2], q[3]);
  q[0] /= ql; q[1] /= ql; q[2] /= ql; q[3] /= ql;
  // Overlap eases out by position alone, so it adds no speed.
  const ease = (e: number) => (e > SLOP ? Math.min(e - SLOP, 0.006) * 0.35 : 0);
  p[1] += ease(py);
  p[0] += ease(pxl) - ease(pxr);
  p[2] += ease(pzb) - ease(pzf);
  // A shard sleeps once it rests or has lain long enough.
  const s2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, w2 = w[0] ** 2 + w[1] ** 2 + w[2] ** 2;
  b.still = onFloor && s2 < 0.006 && w2 < 0.6 ? b.still + H : 0;
  if (onFloor) b.lain += H;
  if (b.still > 0.1 || (b.lain > 2.2 && s2 < 0.09 && w2 < 2) || now - b.rel > 6) {
    b.sleep = true;
    v.fill(0);
    w.fill(0);
    if (!b.brick) stamp(b);
  }
}
export function record() {
  // Keep the live pose at the end even after a long magnet gesture.
  if (game.frames.length >= CAP) game.frames.pop();
  const f = new Float32Array(game.bodies.length * 7);
  game.bodies.forEach((b, i) => { f.set(b.p, i * 7); f.set(b.q, i * 7 + 3); });
  game.frames.push(f);
}
// Playback reads recorded frames, blending between neighbours.
export function applyFrame(s: number) {
  const i0 = Math.floor(s), i1 = Math.min(game.frames.length - 1, i0 + 1), f = s - i0, A = game.frames[i0], B = game.frames[i1];
  game.bodies.forEach((b, i) => {
    const o = i * 7, sg = A[o + 3] * B[o + 3] + A[o + 4] * B[o + 4] + A[o + 5] * B[o + 5] + A[o + 6] * B[o + 6] < 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) b.p[k] = lerp(A[o + k], B[o + k], f);
    for (let k = 0; k < 4; k++) b.q[k] = lerp(A[o + 3 + k], sg * B[o + 3 + k], f);
    const ql = Math.hypot(...b.q);
    for (let k = 0; k < 4; k++) b.q[k] /= ql;
  });
}
export function stepSim(dt: number) {
  game.sim!.acc += dt;
  const n = Math.min(8, Math.floor(game.sim!.acc / H));
  game.sim!.acc = n === 8 ? 0 : game.sim!.acc - n * H;
  let moving = 1;
  for (let k = 0; k < n && moving; k++) {
    moving = substep();
    if (++game.sim!.steps % REC === 0) record();
  }
  if (!moving) { record(); game.sim!.active = false; }
}
