// Tarp wrap sim: a scaffold tarp in a storm, in plain JS.
// It has no imports, so node can test it.
// Units are metres, kilograms and seconds.
// x runs along the face, y is up, z points to the street.
// The cloth kit follows washline/core.js (K4).

export const BAY = 2.4, LIFT = 2;
export const BAYS = 7, LIFTS = 4;
// The tarp starts one lift up; the bottom lift stays open.
export const TOP = 10, FOOT = 2;
export const WIDE = BAYS * BAY;
// Points per bay, per lift, and in the loose hem.
const PB = 8, PL = 7, HEM = 4;
export const COLS = BAYS * PB + 1, ROWS = LIFTS * PL + 1 + HEM;
export const H = 1 / 120;
const ITER = 6;
// The sheet is cut a little wide, so it can fill.
const SLACK = 1.03;
// Reinforced poly sheet: light, stiff in bend, and it sheds motion fast.
const SHEET = { bend: 0.45, damp: 0.988, kgm2: 0.3 };
const RHO_C = 1.2 * 0.9;
const G = 9.8;
// A gust front crosses the face at a real wind speed.
const GUST_SPEED = 9, GUST_LIFE = 4.5, GUST_MAX = 4;
// Near a tube line the sheet stays in front of the tube.
// CLEAR is over one point spacing, so no link spans a tube behind it.
const CLEAR = 0.36, FREE = 0.9, DEEP = 0.3;

/** The storm's mean speed along the face, in m/s. */
export const STORM = 13;
/** The slow swell that lifts and drops the whole storm, round 0.72. shared/tarp.js moves the other tarps with the same one. */
export const swellAt = t => 0.72 + 0.28 * Math.sin(t * 0.41 + 0.6) * Math.sin(t * 0.17 + 2.1);

export function makeTarp() {
  const n = COLS * ROWS, dx = WIDE / (COLS - 1), dy = LIFT / PL;
  const s = {
    n, cols: COLS, rows: ROWS, dx, dy, t: 0, acc: 0,
    // The storm: mean speed in m/s, and its level from 0 to 1.
    wind: STORM, level: 1, lean: 0,
    x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n),
    px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n),
    ax: new Float32Array(n), ay: new Float32Array(n), az: new Float32Array(n),
    inv: new Float32Array(n).fill(1),
    gusts: [],
  };
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
    const p = i * COLS + j;
    s.x[p] = s.px[p] = j * dx - WIDE / 2;
    s.y[p] = s.py[p] = TOP - i * dy;
    // Ties hold the sheet at each tube crossing.
    if (j % PB === 0 && i % PL === 0 && i <= LIFTS * PL) s.inv[p] = 0;
  }
  const A = [], B = [], R = [], K = [];
  const link = (a, b, k) => { A.push(a); B.push(b); R.push(Math.hypot(s.x[a] - s.x[b], s.y[a] - s.y[b]) * SLACK); K.push(k); };
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
    const p = i * COLS + j;
    if (j < COLS - 1) link(p, p + 1, 1);
    if (i < ROWS - 1) link(p, p + COLS, 1);
    if (i < ROWS - 1 && j < COLS - 1) { link(p, p + COLS + 1, 0.9); link(p + 1, p + COLS, 0.9); }
    if (j < COLS - 2) link(p, p + 2, -1);
    if (i < ROWS - 2) link(p, p + 2 * COLS, -1);
  }
  s.a = Int32Array.from(A); s.b = Int32Array.from(B); s.rest = Float32Array.from(R); s.k = Float32Array.from(K);
  const T = [];
  for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < COLS - 1; j++) {
    const p = i * COLS + j;
    T.push(p, p + COLS, p + 1, p + 1, p + COLS, p + COLS + 1);
  }
  s.tris = Uint16Array.from(T);
  return s;
}

// A drag sends one front from (x, y) along (dx, dy); power runs 0 to 1.
export function gust(s, x, y, dx, dy, power = 1) {
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  if (s.gusts.length >= GUST_MAX) s.gusts.shift();
  s.gusts.push({ x, y, dx: dx / d, dy: dy / d, t0: s.t, power: Math.min(2, Math.max(0.1, power)) });
}

// The wind at a place on the face: along x, up, and out of the wall.
const wOut = [0, 0, 0];
export function windAt(s, x, y) {
  const t = s.t, U = s.wind * s.level;
  const swell = swellAt(t) + 0.12 * Math.sin(t * 0.9 + x * 0.05);
  // Long waves travel downwind, slower than the wind itself.
  const a = Math.sin(x * 0.42 - t * 2.3 + y * 0.11);
  const b = Math.sin(x * 0.95 - t * 4.6 - y * 0.37 + 1.7);
  const c = Math.sin(x * 0.21 - t * 1.05 + y * 0.6 + 4.0);
  // The wall wind swings between push and suction.
  let wz = U * swell * (0.16 + 0.3 * c + 0.22 * a + 0.1 * b);
  let wx = U * swell * (1 + 0.25 * a), wy = U * swell * 0.12 * b;
  for (const g of s.gusts) {
    const age = t - g.t0, rx = x - g.x, ry = y - g.y;
    const along = rx * g.dx + ry * g.dy - age * GUST_SPEED, side = rx * -g.dy + ry * g.dx;
    const fade = Math.min(1, age * 5) * Math.max(0, 1 - age / GUST_LIFE);
    const k = g.power * fade * Math.exp(-(side * side) / 20);
    // Pressure leads the front; suction follows it.
    const front = Math.exp(-(along * along) / 3.2) - 0.55 * Math.exp(-((along + 3.2) * (along + 3.2)) / 5);
    wz += 15 * k * front;
    wx += 7 * k * g.dx * Math.exp(-(along * along) / 8);
    wy += 7 * k * g.dy * Math.exp(-(along * along) / 8);
  }
  wOut[0] = wx; wOut[1] = wy; wOut[2] = wz;
  return wOut;
}

// Drag on each triangle pushes its three corners.
function forces(s) {
  const { x, y, z, px, py, pz, ax, ay, az, tris } = s;
  ax.fill(0); ay.fill(0); az.fill(0);
  const im = 1 / (SHEET.kgm2 * s.dx * s.dy), ih = 1 / H;
  let wx = 0, wy = 0, wz = 0;
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    const e1x = x[b] - x[a], e1y = y[b] - y[a], e1z = z[b] - z[a];
    const e2x = x[c] - x[a], e2y = y[c] - y[a], e2z = z[c] - z[a];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1e-9, area = l * 0.5;
    nx /= l; ny /= l; nz /= l;
    // Both triangles of one grid cell share one wind sample.
    if (i % 6 === 0) { const w = windAt(s, x[b], y[b]); wx = w[0]; wy = w[1]; wz = w[2]; }
    const vx = wx - (x[a] - px[a] + x[b] - px[b] + x[c] - px[c]) * ih / 3;
    const vy = wy - (y[a] - py[a] + y[b] - py[b] + y[c] - py[c]) * ih / 3;
    const vz = wz - (z[a] - pz[a] + z[b] - pz[b] + z[c] - pz[c]) * ih / 3;
    const vn = vx * nx + vy * ny + vz * nz;
    const f = 0.5 * RHO_C * vn * Math.abs(vn) * area * im / 3;
    ax[a] += nx * f; ay[a] += ny * f; az[a] += nz * f;
    ax[b] += nx * f; ay[b] += ny * f; az[b] += nz * f;
    ax[c] += nx * f; ay[c] += ny * f; az[c] += nz * f;
  }
}

function integrate(s) {
  const h2 = H * H, MAX = 0.05, d = SHEET.damp;
  for (let p = 0; p < s.n; p++) {
    if (!s.inv[p]) continue;
    let sx = (s.x[p] - s.px[p]) * d + s.ax[p] * h2;
    let sy = (s.y[p] - s.py[p]) * d + (s.ay[p] - G) * h2;
    let sz = (s.z[p] - s.pz[p]) * d + s.az[p] * h2;
    // A capped step keeps a hard gust from a blow-up.
    const m = Math.hypot(sx, sy, sz);
    if (m > MAX) { const f = MAX / m; sx *= f; sy *= f; sz *= f; }
    s.px[p] = s.x[p]; s.py[p] = s.y[p]; s.pz[p] = s.z[p];
    s.x[p] += sx; s.y[p] += sy; s.z[p] += sz;
  }
}

// The deepest a point may go: 0 near a tube, the wall's depth far off.
function floorAt(x, y) {
  const u = (x + WIDE / 2) / BAY;
  const ds = Math.abs(u - Math.min(BAYS, Math.max(0, Math.round(u)))) * BAY;
  const dl = Math.abs(y - Math.min(LIFTS + 1, Math.max(1, Math.round(y / LIFT))) * LIFT);
  const t = Math.min(1, Math.max(0, (Math.min(ds, dl) - CLEAR) / (FREE - CLEAR)));
  return -DEEP * t * t * (3 - 2 * t);
}

function solve(s) {
  const { x, y, z, inv, a: A, b: B, rest: R, k: K } = s;
  for (let it = 0; it < ITER; it++) {
    for (let i = 0, m = A.length; i < m; i++) {
      const a = A[i], b = B[i], wa = inv[a], wb = inv[b], ws = wa + wb;
      if (!ws) continue;
      const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      // A sheet pulls but does not push: a short link stays slack.
      if (K[i] > 0 && d < R[i]) continue;
      const k = ((d - R[i]) / (d * ws)) * (K[i] < 0 ? SHEET.bend * 0.25 : K[i]);
      x[a] += dx * k * wa; y[a] += dy * k * wa; z[a] += dz * k * wa;
      x[b] -= dx * k * wb; y[b] -= dy * k * wb; z[b] -= dz * k * wb;
    }
    // The tubes stop the sheet; the wall stops it between them.
    for (let p = 0; p < s.n; p++) {
      const lo = floorAt(x[p], y[p]);
      if (z[p] < lo) z[p] = lo;
    }
  }
}

function tick(s) {
  s.t += H;
  while (s.gusts.length && s.t - s.gusts[0].t0 > GUST_LIFE) s.gusts.shift();
  forces(s);
  integrate(s);
  solve(s);
}

// Advances by dt in fixed steps; a long frame drops the rest.
export function stepTarp(s, dt, maxSteps = 5) {
  s.acc += dt;
  let n = 0;
  while (s.acc >= H && n < maxSteps) { tick(s); s.acc -= H; n++; }
  if (s.acc > H) s.acc = 0;
  // The rain leans with the strongest live gust.
  let lean = 0;
  for (const g of s.gusts) {
    const age = s.t - g.t0;
    lean += g.dx * g.power * Math.min(1, age * 4) * Math.max(0, 1 - age / GUST_LIFE);
  }
  s.lean += (lean - s.lean) * Math.min(1, dt * 3);
  return n;
}

// Runs a fixed count of steps, for a still or a test.
export function settle(s, steps) {
  for (let i = 0; i < steps; i++) tick(s);
}
