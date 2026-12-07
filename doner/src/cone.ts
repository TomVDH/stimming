// The döner cone: radius and crust on a grid. Pure.
// A cell is one row up and one column round the spit.
// Spit angle 0 faces +z; the angle grows toward +x.

export interface Cone {
  // Rows from the bottom up, and columns round the spit.
  nh: number;
  na: number;
  // Height of the bottom row, and the step between rows.
  y0: number;
  dy: number;
  // Radius per cell, row by row.
  r: Float32Array;
  // Crust brown per cell, 0 to 1.
  b: Float32Array;
  // Rows changed since the last rebuild; lo above hi means none.
  lo: number;
  hi: number;
  // Rows whose crust changed colour since the last rebuild.
  tlo: number;
  thi: number;
}

// The knife never cuts closer to the spit than this.
export const CORE = 0.05;
const TAU = Math.PI * 2;

export function makeCone(nh: number, na: number, y0: number, h: number): Cone {
  return { nh, na, y0, dy: h / (nh - 1), r: new Float32Array(nh * na), b: new Float32Array(nh * na), lo: 0, hi: nh - 1, tlo: nh, thi: -1 };
}

// A small seeded random source, so a seed gives the same cone.
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stacks fresh meat: wider at the top, lumpy, ridged by layers.
// The crust is brown all round, as on a turned spit.
export function stack(c: Cone, rBot: number, rTop: number, seed: number) {
  const rnd = rand(seed);
  // Lumps round the spit: whole waves, so the seam closes.
  const lumps = Array.from({ length: 5 }, (_, n) => ({ k: 2 + n * 2 + Math.floor(rnd() * 2), ph: rnd() * TAU, amp: 0.012 + rnd() * 0.012, fy: 2 + rnd() * 5, py: rnd() * TAU }));
  // Ridges up the spit, where the stacked slices meet.
  const layers = 34 + rnd() * 10, lph = rnd() * TAU;
  for (let i = 0; i < c.nh; i++) {
    const t = i / (c.nh - 1);
    // The top and bottom edges round off a little.
    const ends = Math.min(1, t * 9, (1 - t) * 12);
    const base = (rBot + (rTop - rBot) * t) * (0.94 + 0.06 * Math.sqrt(ends));
    for (let j = 0; j < c.na; j++) {
      const th = j / c.na * TAU;
      let f = 1 + 0.004 * Math.sin(t * layers * TAU + lph + Math.sin(th * 3) * 0.6);
      for (const l of lumps) f += l.amp * Math.sin(l.k * th + l.ph) * Math.sin(t * l.fy + l.py);
      c.r[i * c.na + j] = base * f;
      c.b[i * c.na + j] = 1;
    }
  }
  c.lo = 0;
  c.hi = c.nh - 1;
}

export const rowY = (c: Cone, i: number) => c.y0 + i * c.dy;
// The nearest row to a height; it may fall outside the cone.
export const rowAt = (c: Cone, y: number) => Math.round((y - c.y0) / c.dy);
// The nearest column to a spit angle, wrapped round.
export const colAt = (c: Cone, th: number) => ((Math.round(th / TAU * c.na) % c.na) + c.na) % c.na;
export const radiusAt = (c: Cone, i: number, th: number) => c.r[Math.max(0, Math.min(c.nh - 1, i)) * c.na + colAt(c, th)];

// Cuts row i with a flat blade at spit angle th.
// The blade edge lies e from the axis.
// The blade lies across the angle; the cut is a flat chord.
// Returns the area the row loses.
export function cutRow(c: Cone, i: number, th: number, e: number): number {
  if (i < 0 || i >= c.nh) return 0;
  e = Math.max(CORE, e);
  const da = TAU / c.na;
  let area = 0;
  for (let j = 0; j < c.na; j++) {
    const cs = Math.cos(j * da - th);
    // The back half never meets the blade.
    if (cs <= 0.05) continue;
    const lim = e / cs, k = i * c.na + j, r = c.r[k];
    // Float storage rounds a cut cell a hair above its limit.
    if (r <= lim + 1e-6) continue;
    area += (r * r - lim * lim) * 0.5 * da;
    c.r[k] = lim;
    c.b[k] = 0;
  }
  if (area > 0) { c.lo = Math.min(c.lo, i); c.hi = Math.max(c.hi, i); }
  return area;
}

// Browns the cells that face the heater at world angle hot.
// psi is the spit turn; half is the heat's half width.
// rate is how fast a cell mid-heat browns.
export function heat(c: Cone, psi: number, hot: number, half: number, rate: number, dt: number) {
  const da = TAU / c.na, edge = Math.cos(half), k = rate * dt;
  for (let j = 0; j < c.na; j++) {
    // The heat is strongest in the middle and fades to its edge.
    const f = (Math.cos(j * da + psi - hot) - edge) / (1 - edge);
    if (f <= 0) continue;
    const g = 1 - Math.exp(-k * f);
    for (let i = 0; i < c.nh; i++) {
      const n = i * c.na + j, b = c.b[n];
      if (b >= 1) continue;
      // A crust this close to done is done; it stops the work.
      c.b[n] = b + (1 - b) * g > 0.995 ? 1 : b + (1 - b) * g;
      if (i < c.tlo) c.tlo = i;
      if (i > c.thi) c.thi = i;
    }
  }
}

// Marks every row as built.
export function clean(c: Cone) { c.lo = c.tlo = c.nh; c.hi = c.thi = -1; }
