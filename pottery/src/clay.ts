// The clay wall: a strip of segments from the foot to the rim.
// Pure maths, no three.js: tests/pottery-clay.test.mjs runs it.

export interface Clay {
  n: number;
  // Per segment: wall centre radius, wall thickness, height, volume.
  r: Float64Array;
  t: Float64Array;
  dl: Float64Array;
  v: Float64Array;
}

// The fresh lump: an opened, squat, thick ring of clay on a floor.
export const LUMP = { r: 0.42, t: 0.3, h: 0.34, floor: 0.12 };
// The pull: thinning per unit of hand travel, the hand's reach, the thinnest wall.
export const PULL = { rate: 1.1, reach: 0.12, min: 0.05 };
// The foot segments thin less, so the pot keeps a base.
const FOOT = 3;

const TAU = Math.PI * 2;

export function makeClay(n = 48, lump = LUMP): Clay {
  const c: Clay = { n, r: new Float64Array(n), t: new Float64Array(n), dl: new Float64Array(n), v: new Float64Array(n) };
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
