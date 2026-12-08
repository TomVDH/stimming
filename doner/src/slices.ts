// The slices: a sheet peels off, curls, drops and piles up.
// Each slice keeps the crust it had on the cone.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Quaternion, Vector3 } from 'three';
import { colAt, radiusAt, rowY } from './cone.ts';
import type { Cone } from './cone.ts';
import { fleshMaterial } from './flesh.ts';
import { COUNTER_Y, MEAT_H, R_BOT, R_TOP, scene, TRAY } from './scene/world.ts';

// Tuning, edited by the Dev sheet.
// curl: how tight a sheet rolls as it peels off.
export const SLICE = { curl: 1 };

// Scene units per metre: the cone stands 1.2 units, about 60 cm.
const G = 9.8 * 2;
// The oldest slices go first past this count.
const MAX = 120;
// Points across a sheet, and rows along it at most.
const K = 7;
const ROWS = 96;
// The bend at the blade, per unit length.
// The bend grows toward the far end, so the sheet rolls in.
const BEND = 1 / 0.9, GROW = 0.5;
// The cone leans out as it goes up.
const TAPER = (R_TOP - R_BOT) / MEAT_H;
// Seconds a landed sheet takes to lie down.
const SETTLE = 0.3;
// A long sheet crumples to this length in the tray.
const LAY = 0.5;
// The length of one fold in a crumpled sheet.
const FOLD = 0.08;

const mat = fleshMaterial(true);

// Writes the triangles of n rows; the crust side faces out.
function wind(idx: Uint16Array, n: number, sgn: number) {
  let o = 0;
  for (let k = 0; k < n - 1; k++) {
    for (let a = 0; a < K - 1; a++, o += 6) {
      const v = k * K + a;
      if (sgn > 0) idx.set([v, v + K, v + 1, v + 1, v + K, v + K + 1], o);
      else idx.set([v, v + 1, v + K, v + 1, v + K + 1, v + K], o);
    }
  }
}

// The sheet on the knife: rows in cut order, blade row last.
const live = {
  n: 0, sgn: 0, phi: 0, thick: 0,
  y: new Float32Array(ROWS), w: new Float32Array(ROWS), r: new Float32Array(ROWS),
  pos: new Float32Array(ROWS * K * 3), nrm: new Float32Array(ROWS * K * 3),
  spit: new Float32Array(ROWS * K * 3), brown: new Float32Array(ROWS * K),
  // Per point: the offset across and the length from the blade.
  prm: new Float32Array(ROWS * K * 2),
};
const liveGeo = new BufferGeometry();
const lPos = new BufferAttribute(live.pos, 3).setUsage(DynamicDrawUsage);
const lNrm = new BufferAttribute(live.nrm, 3).setUsage(DynamicDrawUsage);
const lSpit = new BufferAttribute(live.spit, 3).setUsage(DynamicDrawUsage);
const lBrown = new BufferAttribute(live.brown, 1).setUsage(DynamicDrawUsage);
const lIdx = new BufferAttribute(new Uint16Array((ROWS - 1) * (K - 1) * 6), 1);
liveGeo.setAttribute('position', lPos);
liveGeo.setAttribute('normal', lNrm);
liveGeo.setAttribute('aSpit', lSpit);
liveGeo.setAttribute('aBrown', lBrown);
liveGeo.setIndex(lIdx);
const liveMesh = new Mesh(liveGeo, mat);
liveMesh.frustumCulled = false;
liveMesh.visible = false;
scene.add(liveMesh);

// The row the knife reaches next, read before the cut.
const pend = { y: 0, r: 0, w: 0, d: 0, b: new Float32Array(K), p: new Float32Array(K * 3) };

// Reads row i at spit angle th before a cut at e.
export function sample(c: Cone, i: number, th: number, e: number) {
  const r = radiusAt(c, i, th), half = Math.acos(Math.min(1, e / r));
  pend.y = rowY(c, i);
  pend.r = r;
  pend.d = r - e;
  pend.w = 2 * Math.sqrt(Math.max(0, r * r - e * e));
  for (let a = 0; a < K; a++) {
    const t = th + (a / (K - 1) * 2 - 1) * half, k = i * c.na + colAt(c, t), ra = c.r[k];
    pend.b[a] = c.b[k];
    pend.p[a * 3] = ra * Math.sin(t);
    pend.p[a * 3 + 1] = pend.y;
    pend.p[a * 3 + 2] = ra * Math.cos(t);
  }
}

// Adds the read row; area is the meat the cut took.
export function keep(area: number) {
  if (live.n >= ROWS) return;
  const k = live.n++;
  live.y[k] = pend.y;
  live.r[k] = pend.r;
  // A thin segment holds two thirds of its chord times its depth.
  live.w[k] = Math.min(pend.w, 1.5 * area / Math.max(1e-4, pend.d));
  live.brown.set(pend.b, k * K);
  live.spit.set(pend.p, k * K * 3);
}

// Lays the sheet out from the blade, curling away from the meat.
// phi: world angle. yb: blade height. e: cut edge.
export function peel(phi: number, yb: number, e: number, thick: number) {
  const L = live, n = L.n;
  if (n < 2) return;
  const sgn = Math.sign(L.y[0] - yb) || 1;
  if (sgn !== L.sgn) { wind(lIdx.array as Uint16Array, ROWS, sgn); lIdx.needsUpdate = true; L.sgn = sgn; }
  L.phi = phi;
  L.thick = thick;
  // Out from the spit, and across the sheet.
  const sx = Math.sin(phi), cz = Math.cos(phi);
  const out = e + thick / 2, bx = out * sx, bz = out * cz;
  const k0 = SLICE.curl * BEND;
  const bend = (s: number) => sgn * TAPER + k0 * (s + s * s / (2 * GROW));
  let s = 0, X = 0, Y = 0, prev = yb;
  for (let k = n - 1; k >= 0; k--) {
    const ds = Math.abs(L.y[k] - prev);
    prev = L.y[k];
    const tm = bend(s + ds / 2);
    X += Math.sin(tm) * ds;
    Y += Math.cos(tm) * ds;
    s += ds;
    const th = bend(s), ct = Math.cos(th), st = Math.sin(th);
    // The outward normal of the sheet at this row.
    const nx = sx * ct, ny = -sgn * st, nz = cz * ct;
    const cx = bx + sx * X, cy = yb + sgn * Y, cw = bz + cz * X;
    for (let a = 0; a < K; a++) {
      const u = (a / (K - 1) - 0.5) * L.w[k], r = L.r[k];
      // The sides follow the round of the cone.
      const cup = u * u / (2 * r);
      const v = (k * K + a) * 3;
      L.pos[v] = cx + cz * u - nx * cup;
      L.pos[v + 1] = cy - ny * cup;
      L.pos[v + 2] = cw - sx * u - nz * cup;
      const mx = nx + cz * u / r, mz = nz - sx * u / r, l = 1 / Math.hypot(mx, ny, mz);
      L.nrm[v] = mx * l;
      L.nrm[v + 1] = ny * l;
      L.nrm[v + 2] = mz * l;
      L.prm[(k * K + a) * 2] = u;
      L.prm[(k * K + a) * 2 + 1] = s;
    }
  }
  for (const at of [lPos, lNrm, lSpit, lBrown]) at.needsUpdate = true;
  liveGeo.setDrawRange(0, (n - 1) * (K - 1) * 6);
  liveMesh.visible = true;
}

// The pile in the tray: a top height per cell.
const PX = 49, PZ = 43;
const DX = 2 * TRAY.x / (PX - 1), DZ = (TRAY.z1 - TRAY.z0) / (PZ - 1);
const pile = new Float32Array(PX * PZ).fill(TRAY.y);
const inTray = (x: number, z: number) => Math.abs(x) < TRAY.x && z > TRAY.z0 && z < TRAY.z1;

// The top of the pile, or the counter outside the tray.
function floorAt(x: number, z: number) {
  if (!inTray(x, z)) return COUNTER_Y;
  const fx = (x + TRAY.x) / DX, fz = (z - TRAY.z0) / DZ;
  const i = Math.min(PX - 2, Math.floor(fx)), j = Math.min(PZ - 2, Math.floor(fz));
  const tx = fx - i, tz = fz - j, n = j * PX + i;
  return (pile[n] * (1 - tx) + pile[n + 1] * tx) * (1 - tz) + (pile[n + PX] * (1 - tx) + pile[n + PX + 1] * tx) * tz;
}

// Raises the pile round a point to top.
function raise(x: number, z: number, top: number) {
  if (!inTray(x, z)) return;
  const i = Math.round((x + TRAY.x) / DX), j = Math.round((z - TRAY.z0) / DZ);
  for (let b = Math.max(0, j - 1); b <= Math.min(PZ - 1, j + 1); b++) {
    for (let a = Math.max(0, i - 1); a <= Math.min(PX - 1, i + 1); a++) pile[b * PX + a] = Math.max(pile[b * PX + a], top);
  }
}

const FALL = 0, LAND = 1, REST = 2;
interface Slice {
  m: Mesh;
  mode: number;
  thick: number;
  // Length, world angle at the cut, and row order.
  len: number;
  phi: number;
  sgn: number;
  // The world angle it lies at in the tray.
  h: number;
  // Speed, and spin as an axis times a rate.
  v: Vector3;
  w: Vector3;
  // Landing: time, and the points before and after.
  t: number;
  from: Float32Array | null;
  to: Float32Array | null;
  prm: Float32Array;
}
const slices: Slice[] = [];
const p = new Vector3(), ax = new Vector3(), dq = new Quaternion();

// The knife lets go: the sheet falls out and down.
export function drop() {
  const L = live, n = L.n;
  liveMesh.visible = false;
  L.n = 0;
  if (n < 2) return;
  const cnt = n * K, pos = L.pos.slice(0, cnt * 3);
  // The mesh sits at the sheet's middle, so it tumbles round it.
  let mx = 0, my = 0, mz = 0;
  for (let v = 0; v < cnt * 3; v += 3) { mx += pos[v]; my += pos[v + 1]; mz += pos[v + 2]; }
  mx /= cnt; my /= cnt; mz /= cnt;
  for (let v = 0; v < cnt * 3; v += 3) { pos[v] -= mx; pos[v + 1] -= my; pos[v + 2] -= mz; }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(L.nrm.slice(0, cnt * 3), 3));
  g.setAttribute('aSpit', new BufferAttribute(L.spit.slice(0, cnt * 3), 3));
  g.setAttribute('aBrown', new BufferAttribute(L.brown.slice(0, cnt), 1));
  const idx = new Uint16Array((n - 1) * (K - 1) * 6);
  wind(idx, n, L.sgn);
  g.setIndex(new BufferAttribute(idx, 1));
  const m = new Mesh(g, mat);
  m.position.set(mx, my, mz);
  m.frustumCulled = false;
  scene.add(m);
  const sx = Math.sin(L.phi), cz = Math.cos(L.phi);
  // It falls out from the meat, its top tipping forward.
  slices.push({
    m, mode: FALL, thick: L.thick, len: L.prm[1], phi: L.phi, sgn: L.sgn, h: 0,
    v: new Vector3(sx * 0.35, 0, cz * 0.35), w: new Vector3(cz, 0, -sx).multiplyScalar(1.5),
    t: 0, from: null, to: null, prm: L.prm.slice(0, cnt * 2),
  });
  L.sgn = 0;
  while (slices.length > MAX) {
    const o = slices.shift()!;
    scene.remove(o.m);
    o.m.geometry.dispose();
  }
}

function fall(s: Slice, dt: number) {
  const m = s.m;
  s.v.y -= G * dt;
  m.position.addScaledVector(s.v, dt);
  const a = s.w.length();
  dq.setFromAxisAngle(ax.copy(s.w).divideScalar(a), a * dt);
  m.quaternion.premultiply(dq);
  // The sheet lands when any point reaches the floor below it.
  const pos = m.geometry.getAttribute('position').array as Float32Array;
  for (let v = 0; v < pos.length; v += 3) {
    p.fromArray(pos, v).applyQuaternion(m.quaternion).add(m.position);
    if (p.y < floorAt(p.x, p.z) + s.thick / 2) { land(s); return; }
  }
}

// The sheet flops down on the pile, crumpled if it is long.
function land(s: Slice) {
  const m = s.m, pos = m.geometry.getAttribute('position').array as Float32Array, cnt = pos.length / 3;
  const from = new Float32Array(pos.length), to = new Float32Array(pos.length);
  let ox = 0, oz = 0;
  for (let v = 0; v < cnt; v++) {
    p.fromArray(pos, v * 3).applyQuaternion(m.quaternion).add(m.position).toArray(from, v * 3);
    ox += p.x / cnt;
    oz += p.z / cnt;
  }
  m.position.set(0, 0, 0);
  m.quaternion.identity();
  // It lies out from the spit, turned a little to one side.
  const h = s.phi + (Math.random() - 0.5) * 1.2, hx = Math.sin(h), hz = Math.cos(h);
  s.h = h;
  const lay = Math.min(s.len * 0.9, LAY);
  // Folds take up the length the tray has no room for.
  const amp = FOLD * Math.sqrt(Math.max(0, s.len / lay - 1)) / Math.PI;
  const k = lay / Math.max(1e-3, s.len), ph = Math.random() * 6.3, ph2 = Math.random() * 6.3;
  // Most sheets land crust up; the rest show the fresh cut.
  const up = Math.random() < 0.6;
  const flip = up === s.sgn > 0 ? -1 : 1;
  ox += hx * lay * 0.25;
  oz += hz * lay * 0.25;
  const over = inTray(ox, oz);
  for (let v = 0; v < cnt; v++) {
    const u = s.prm[v * 2] * flip, a = (s.prm[v * 2 + 1] - s.len / 2) * k;
    const wob = Math.sin(a * 18 + ph) * 0.008;
    to[v * 3] = ox + hx * a + hz * (u + wob);
    to[v * 3 + 2] = oz + hz * a - hx * (u + wob);
  }
  // Inside the tray the sheet stays clear of the walls.
  if (over) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let v = 0; v < cnt; v++) {
      x0 = Math.min(x0, to[v * 3]); x1 = Math.max(x1, to[v * 3]);
      z0 = Math.min(z0, to[v * 3 + 2]); z1 = Math.max(z1, to[v * 3 + 2]);
    }
    const lx = TRAY.x - 0.02, fx = Math.max(0, -lx - x0) - Math.max(0, x1 - lx);
    const fz = Math.max(0, TRAY.z0 + 0.02 - z0) - Math.max(0, z1 - TRAY.z1 + 0.02);
    for (let v = 0; v < cnt; v++) { to[v * 3] += fx; to[v * 3 + 2] += fz; }
  }
  const base = new Float32Array(cnt);
  for (let v = 0; v < cnt; v++) {
    const a = (s.prm[v * 2 + 1] - s.len / 2) * k;
    // The folds are uneven in size and spacing.
    const f = a / FOLD * Math.PI * 2 + ph + 1.4 * Math.sin(a * 11 + ph2);
    const lift = amp * (0.75 + 0.5 * Math.sin(a * 7 + ph2)) * (0.5 - 0.5 * Math.cos(f));
    base[v] = floorAt(to[v * 3], to[v * 3 + 2]);
    to[v * 3 + 1] = base[v] + s.thick / 2 + lift;
  }
  // The pile rises by the sheet, and by part of its folds.
  for (let v = 0; v < cnt; v++) raise(to[v * 3], to[v * 3 + 2], base[v] + s.thick * 1.5 + (to[v * 3 + 1] - base[v]) * 0.3);
  s.from = from;
  s.to = to;
  s.t = 0;
  s.mode = LAND;
}

function settle(s: Slice, dt: number) {
  s.t = Math.min(1, s.t + dt / SETTLE);
  // It speeds up as it falls flat, then stops.
  const e = s.t * s.t, g = s.m.geometry, at = g.getAttribute('position') as BufferAttribute;
  const pos = at.array as Float32Array, from = s.from!, to = s.to!;
  for (let i = 0; i < pos.length; i++) pos[i] = from[i] + (to[i] - from[i]) * e;
  at.needsUpdate = true;
  g.computeVertexNormals();
  if (s.t >= 1) { s.mode = REST; s.from = s.to = null; }
}

export function stepSlices(dt: number) {
  for (const s of slices) {
    if (s.mode === FALL) fall(s, dt);
    else if (s.mode === LAND) settle(s, dt);
  }
}

export const slicesFalling = () => slices.some(s => s.mode !== REST);

// Takes up to n slices that lie still, newest first.
// The pile sinks to the slices left.
export function take(n: number) {
  const out: { m: Mesh; h: number }[] = [];
  for (let i = slices.length - 1; i >= 0 && out.length < n; i--) {
    if (slices[i].mode !== REST) continue;
    const [s] = slices.splice(i, 1);
    out.push({ m: s.m, h: s.h });
  }
  if (!out.length) return out;
  pile.fill(TRAY.y);
  for (const s of slices) {
    if (s.mode !== REST) continue;
    const pos = s.m.geometry.getAttribute('position').array as Float32Array;
    for (let v = 0; v < pos.length; v += 3) raise(pos[v], pos[v + 2], pos[v + 1] + s.thick / 2);
  }
  return out;
}

// Reset clears the tray, the pile and the knife.
export function sweep() {
  for (const s of slices) { scene.remove(s.m); s.m.geometry.dispose(); }
  slices.length = 0;
  pile.fill(TRAY.y);
  live.n = 0;
  live.sgn = 0;
  liveMesh.visible = false;
}
