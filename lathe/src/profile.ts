// The turned piece as a radius profile along the spin axis.
// Pure logic: no three.js, so the node tests can load it.

export interface Profile {
  // Stations along the axis, evenly spaced from -len/2 to len/2.
  n: number;
  len: number;
  // Radius at each station.
  r: Float32Array;
  // The thinnest radius a cut can leave.
  rMin: number;
  // Torn fibres at each station, 0 to 1; a clean cut below them takes them off.
  tear: Float32Array;
  // The first and last station a cut touched since the last mesh update.
  lo: number;
  hi: number;
}

export function makeProfile(n: number, len: number, r0: number, rMin: number): Profile {
  return { n, len, r: new Float32Array(n).fill(r0), tear: new Float32Array(n), rMin, lo: 0, hi: n - 1 };
}

// The axis position of station i.
export const stationX = (p: Profile, i: number) => -p.len / 2 + (i / (p.n - 1)) * p.len;

// The station index nearest to axis position x, unclamped.
export const stationAt = (p: Profile, x: number) => Math.round(((x + p.len / 2) / p.len) * (p.n - 1));

// The radius under axis position x; 0 past either end.
export function radiusAt(p: Profile, x: number): number {
  const i = stationAt(p, x);
  return i < 0 || i >= p.n ? 0 : p.r[i];
}

export interface Cut {
  // The tool tip: axis position and distance from the axis.
  x: number;
  tip: number;
  // The half width of the round nose.
  half: number;
  // How deep the nose curves: 1 is a half circle, 0 is flat across.
  cup?: number;
  // The most radius one station can lose in this step.
  bite: number;
}

// Cuts the profile with a round or flat nose and returns the removed volume.
export function cut(p: Profile, c: Cut): number {
  const dx = p.len / (p.n - 1);
  const a = Math.max(0, stationAt(p, c.x - c.half));
  const b = Math.min(p.n - 1, stationAt(p, c.x + c.half));
  let vol = 0;
  for (let i = a; i <= b; i++) {
    const off = stationX(p, i) - c.x;
    if (Math.abs(off) > c.half) continue;
    // The nose is a half circle, flattened by cup: the edge rises away from the tip.
    const edge = c.tip + (c.cup ?? 1) * (c.half - Math.sqrt(c.half * c.half - off * off));
    const old = p.r[i];
    const next = Math.max(p.rMin, edge, old - c.bite);
    // Float32 storage rounds; a step under a micron is no cut.
    if (next >= old - 1e-6) continue;
    p.r[i] = next;
    // Four millimetres of clean cut take the whole tear off.
    p.tear[i] *= Math.max(0, 1 - (old - next) / 0.004);
    vol += Math.PI * (old * old - next * next) * dx;
    if (i < p.lo) p.lo = i;
    if (i > p.hi) p.hi = i;
  }
  return vol;
}

// A catch: the edge digs in round x and tears the fibres out.
// rand gives 0 to 1; returns the removed volume.
export function tear(p: Profile, x: number, half: number, depth: number, rand: () => number): number {
  const dx = p.len / (p.n - 1);
  const a = Math.max(0, stationAt(p, x - half));
  const b = Math.min(p.n - 1, stationAt(p, x + half));
  let vol = 0;
  for (let i = a; i <= b; i++) {
    const u = (stationX(p, i) - x) / half;
    if (Math.abs(u) > 1) continue;
    // Deepest in the middle, ragged station to station.
    const bell = 1 - u * u;
    const old = p.r[i];
    const next = Math.max(p.rMin, old - depth * bell * (0.4 + 0.6 * rand()));
    p.tear[i] = Math.max(p.tear[i], Math.min(1, bell * 1.5));
    vol += Math.PI * (old * old - next * next) * dx;
    p.r[i] = next;
    if (i < p.lo) p.lo = i;
    if (i > p.hi) p.hi = i;
  }
  return vol;
}

// Marks the whole profile clean, after a mesh update.
export function clean(p: Profile) {
  p.lo = p.n;
  p.hi = -1;
}

// Puts a fresh blank back.
export function refill(p: Profile, r0: number) {
  p.r.fill(r0);
  p.tear.fill(0);
  p.lo = 0;
  p.hi = p.n - 1;
}
