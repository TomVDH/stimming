// The clay wall: a strip of segments from the foot to the rim.
// Pure maths, no three.js: tests/pottery-clay.test.mjs runs it.

export interface Clay {
  n: number;
  // Per segment: wall centre radius, wall thickness, height, volume.
  r: Float64Array;
  t: Float64Array;
  dl: Float64Array;
  v: Float64Array;
  // Per segment: the sideways shift of its top over its foot, in the clay's own frame.
  sx: Float64Array;
  sz: Float64Array;
}

// The fresh lump: an opened, squat, thick ring of clay on a floor.
export const LUMP = { r: 0.42, t: 0.3, h: 0.34, floor: 0.12 };
// The pull: thinning per unit of hand travel, the hand's reach, the thinnest wall.
export const PULL = { rate: 1.1, reach: 0.12, min: 0.05 };
// The wobble.
// dead: the drift from the centre line that does no harm.
// drift and yank: shear per unit of hand travel, from drift and from a fast pull.
// safe: the pull speed that adds no wobble, in units a second.
// grow: wobble growth a second per unit of instability; tip: the slenderness where growth starts.
// centre: how fast a steady pull on the centre line takes shear out.
// max: the largest rim shift.
export const WOBBLE = { dead: 0.08, drift: 0.5, yank: 0.06, safe: 1.4, grow: 0.3, tip: 1.8, centre: 8, max: 0.3 };
// The foot segments thin less, so the pot keeps a base.
const FOOT = 3;

const TAU = Math.PI * 2;

export function makeClay(n = 48, lump = LUMP): Clay {
  const f = () => new Float64Array(n);
  const c: Clay = { n, r: f(), t: f(), dl: f(), v: f(), sx: f(), sz: f() };
  for (let i = 0; i < n; i++) {
    // The top of the lump leans in a little, as a lump does.
    const s = i / (n - 1);
    c.r[i] = lump.r - 0.05 * s * s;
    c.t[i] = lump.t * (1 - 0.25 * s);
    c.dl[i] = lump.h / n;
    c.v[i] = TAU * c.r[i] * c.t[i] * c.dl[i];
  }
  return c;
}

// The wall height, foot to rim.
export function height(c: Clay): number {
  let h = 0;
  for (let i = 0; i < c.n; i++) h += c.dl[i];
  return h;
}

// The total clay volume. A pull keeps it.
export function volume(c: Clay): number {
  let v = 0;
  for (let i = 0; i < c.n; i++) v += c.v[i];
  return v;
}

// The hand at height `at` rises by `lift`.
// The wall under the hand thins, and that clay goes up.
// Returns the height the wall gains.
export function pull(c: Clay, at: number, lift: number, p = PULL): number {
  if (lift <= 0) return 0;
  const h0 = height(c);
  let y = 0;
  for (let i = 0; i < c.n; i++) {
    const mid = y + c.dl[i] / 2;
    y += c.dl[i];
    const d = (mid - at) / p.reach;
    let w = Math.exp(-d * d);
    if (i < FOOT) w *= 0.3 + 0.7 * i / FOOT;
    if (w < 1e-4) continue;
    const t = Math.max(p.min, c.t[i] * (1 - Math.min(0.5, p.rate * lift * w)));
    if (t >= c.t[i]) continue;
    c.t[i] = t;
    // The volume stays, so a thinner segment grows taller.
    c.dl[i] = c.v[i] / (TAU * c.r[i] * t);
  }
  return height(c) - h0;
}

// The hand's weight on segment i, at height `at`.
function reachOf(c: Clay, at: number, reach: number): Float64Array {
  const w = new Float64Array(c.n);
  let y = 0;
  for (let i = 0; i < c.n; i++) {
    const d = (y + c.dl[i] / 2 - at) / reach;
    y += c.dl[i];
    w[i] = Math.exp(-d * d);
  }
  return w;
}

// Pushes the wall sideways near the hand, toward angle `ang` in the clay frame.
// A thin wall bends more than a thick one, and the top more than the foot.
export function push(c: Clay, at: number, amount: number, ang: number, p = PULL) {
  if (amount <= 0) return;
  const w = reachOf(c, at, p.reach);
  const ux = Math.cos(ang), uz = Math.sin(ang);
  const h = height(c);
  let y = 0;
  for (let i = 0; i < c.n; i++) {
    y += c.dl[i];
    if (i < FOOT || w[i] < 1e-4) continue;
    // The wall bends near the rim; the foot holds.
    const up = (y / h) * (y / h);
    const k = amount * w[i] * up * Math.min(4, LUMP.t / c.t[i]) * c.dl[i];
    c.sx[i] += ux * k;
    c.sz[i] += uz * k;
  }
  clampRim(c);
}

// A steady pull on the centre line takes shear out under the hand.
export function centre(c: Clay, at: number, lift: number, wb = WOBBLE, p = PULL) {
  if (lift <= 0) return;
  const w = reachOf(c, at, p.reach);
  for (let i = 0; i < c.n; i++) {
    const keep = Math.max(0, 1 - wb.centre * lift * w[i]);
    c.sx[i] *= keep;
    c.sz[i] *= keep;
  }
}

// Slenderness: tall and thin is high, the fresh lump is low.
export function slender(c: Clay): number {
  let t = 0;
  for (let i = 0; i < c.n; i++) t += c.t[i];
  // The root keeps the growth gentle on very tall walls.
  return Math.sqrt(height(c) * LUMP.t / (t / c.n) / LUMP.h);
}

// Past the tip, the wobble feeds itself while the wheel turns.
// Returns true while the shear changes.
export function grow(c: Clay, dt: number, wb = WOBBLE): boolean {
  const k = wb.grow * (slender(c) - wb.tip);
  if (k <= 0 || dt <= 0) return false;
  const f = 1 + k * dt;
  let any = false;
  for (let i = 0; i < c.n; i++) {
    if (c.sx[i] === 0 && c.sz[i] === 0) continue;
    c.sx[i] *= f;
    c.sz[i] *= f;
    any = true;
  }
  if (any) clampRim(c);
  return any;
}

// The rim's shift from the wheel axis.
export function rimShift(c: Clay): number {
  let x = 0, z = 0;
  for (let i = 0; i < c.n; i++) { x += c.sx[i]; z += c.sz[i]; }
  return Math.hypot(x, z);
}

function clampRim(c: Clay, wb = WOBBLE) {
  const m = rimShift(c);
  if (m <= wb.max) return;
  const f = wb.max / m;
  for (let i = 0; i < c.n; i++) { c.sx[i] *= f; c.sz[i] *= f; }
}
