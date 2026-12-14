// Dew web: one orb web as a graph of nodes and silk edges, built from a seed.
// World units: the stage's height spans 2; y points up.
// Drops sit on edges at a fraction along them.

export type Vec2 = [number, number];

export interface Web {
  n: number;
  // Node positions now, last step and at rest; pinned nodes never move.
  x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array;
  rx: Float32Array; ry: Float32Array; pin: Uint8Array;
  ne: number;
  ea: Uint32Array; eb: Uint32Array; el: Float32Array; ew: Float32Array; ealpha: Float32Array;
  // Drops: edge (or -1 when free), fraction, radius, seed, state, free position and velocity.
  nd: number;
  de: Int32Array; dt: Float32Array; dr: Float32Array; ds: Float32Array; dst: Uint8Array;
  dx: Float32Array; dy: Float32Array; dvx: Float32Array; dvy: Float32Array;
  // Each drop's home: edge, fraction and full radius; and its dryness scale, 1 wet to 0 dry.
  he: Int32Array; ht: Float32Array; hr: Float32Array; dk: Float32Array;
}

// Drop states.
export const ON = 0, FALLING = 1, GONE = 2;

// A small seeded random source, so a web comes back the same.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The branches the web hangs between: segments a to b, widths at each end.
export interface Branch { a: Vec2; b: Vec2; wa: number; wb: number }
export const BRANCHES: Branch[] = [
  { a: [-1.55, -1.35], b: [-0.98, 0.18], wa: 0.038, wb: 0.028 },
  { a: [-0.98, 0.18], b: [-0.56, 1.3], wa: 0.028, wb: 0.018 },
  { a: [-0.98, 0.18], b: [-1.5, 0.74], wa: 0.016, wb: 0.009 },
  { a: [-1.5, 1.04], b: [0.36, 1.3], wa: 0.022, wb: 0.015 },
  { a: [0.36, 1.3], b: [1.6, 1.12], wa: 0.015, wb: 0.01 },
  { a: [1.42, -1.6], b: [1.14, -0.2], wa: 0.034, wb: 0.026 },
  { a: [1.14, -0.2], b: [1.26, 0.98], wa: 0.026, wb: 0.016 },
  { a: [1.14, -0.2], b: [1.6, 0.1], wa: 0.013, wb: 0.008 },
  { a: [-1.6, -1.52], b: [1.6, -1.66], wa: 0.02, wb: 0.024 },
];
// The nearest point to p on any branch's centre line.
function onBranch(p: Vec2): Vec2 {
  let best: Vec2 = p, bd = Infinity;
  for (const { a, b } of BRANCHES) {
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey)));
    const q: Vec2 = [a[0] + ex * t, a[1] + ey * t], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}
// The web's size against the scene; the frame shrinks about C.
const K = 0.6, C: Vec2 = [0.12, 0.0];
const sk = ([x, y]: Vec2): Vec2 => [C[0] + (x - C[0]) * K, C[1] + (y - C[1]) * K];
// The frame: seven corners, a polygon wider below the hub.
const ANCHORS: Vec2[] = ([
  [-0.78, 0.84], [0.1, 1.02], [0.92, 0.8], [1.04, -0.12],
  [0.9, -0.98], [0.16, -1.24], [-0.74, -0.76],
] as Vec2[]).map(sk);
// Each corner's anchor line runs straight to the nearest branch.
const TETHERS: Vec2[] = ANCHORS.map(onBranch);
// The frame sides bow in by this share of their length.
const BOW = 0.065;
// The hub sits high: a real web is wider below its hub.
export const HUB: Vec2 = sk([0.12, 0.3]);
// The mean big-drop radius.
export const R_MEAN = 0.0058;

// The first hit of a ray from the hub on the frame: distance, side and place on it.
function hitFrame(a: number): { t: number; side: number; u: number } {
  const dx = Math.cos(a), dy = Math.sin(a);
  let best = { t: Infinity, side: 0, u: 0 };
  for (let i = 0; i < ANCHORS.length; i++) {
    const [ax, ay] = ANCHORS[i], [bx, by] = ANCHORS[(i + 1) % ANCHORS.length];
    const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const wx = ax - HUB[0], wy = ay - HUB[1];
    const t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
    if (t > 0 && u >= 0 && u <= 1 && t < best.t) best = { t, side: i, u };
  }
  // The radials pull each side in a little, most at its middle.
  const L = Math.hypot(ANCHORS[(best.side + 1) % ANCHORS.length][0] - ANCHORS[best.side][0], ANCHORS[(best.side + 1) % ANCHORS.length][1] - ANCHORS[best.side][1]);
  best.t -= BOW * L * 4 * best.u * (1 - best.u);
  return best;
}

export function makeWeb(seed = 7): Web {
  const R = rng(seed);
  const X: number[] = [], Y: number[] = [], P: number[] = [];
  const EA: number[] = [], EB: number[] = [], EW: number[] = [], EAL: number[] = [];
  const DE: number[] = [], DT: number[] = [], DR: number[] = [], DS: number[] = [];

  const node = (x: number, y: number, pin = 0) => { X.push(x); Y.push(y); P.push(pin); return X.length - 1; };

  // A sagging chain of edges from node a to node b; returns its edge ids.
  function chain(a: number, b: number, sagK: number, w: number, alpha: number): number[] {
    const ax = X[a], ay = Y[a], bx = X[b], by = Y[b];
    const L = Math.hypot(bx - ax, by - ay), sag = sagK * L * L;
    const cx = (ax + bx) / 2, cy = (ay + by) / 2 - 2 * sag;
    const n = Math.max(1, Math.min(12, Math.ceil(L / 0.028)));
    const ids: number[] = [];
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const cur = i === n ? b : node(u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by);
      EA.push(prev); EB.push(cur); EW.push(w); EAL.push(alpha);
      ids.push(EA.length - 1);
      prev = cur;
    }
    return ids;
  }

  // Beads along a chain: big drops with small satellites between.
  function bead(ids: number[], size: number, gap: number) {
    const lens = ids.map(e => Math.hypot(X[EB[e]] - X[EA[e]], Y[EB[e]] - Y[EA[e]]));
    const L = lens.reduce((s, v) => s + v, 0);
    const put = (s: number, r: number) => {
      let k = 0;
      while (k < ids.length - 1 && s > lens[k]) { s -= lens[k]; k++; }
      DE.push(ids[k]); DT.push(Math.min(1, s / Math.max(1e-9, lens[k]))); DR.push(r); DS.push(R());
    };
    let s = R() * gap * R_MEAN;
    while (s < L) {
      // Drops near the low middle of a span grow a little bigger.
      const mid = 1 - Math.abs(2 * s / L - 1);
      const r = size * R_MEAN * Math.exp((R() - 0.5) * 0.7) * (1 + 0.25 * mid);
      put(s, r);
      const step = r * (gap * (0.8 + 0.5 * R()));
      const n = R() < 0.6 ? 1 : 2;
      for (let k = 1; k <= n; k++) {
        const ss = s + step * k / (n + 1);
        if (ss < L) put(ss, r * (0.18 + 0.14 * R()));
      }
      s += step;
    }
  }

  const anchors = ANCHORS.map(([x, y]) => node(x, y));
  const tethers: number[][] = [];
  anchors.forEach((a, i) => tethers.push(chain(a, node(TETHERS[i][0], TETHERS[i][1], 1), 0, 0.0034, 0.5)));
  const hub = node(HUB[0], HUB[1]);

  // The radials: angle, length, frame side, start radius and junctions.
  // Spacing is uneven; the web is denser below the hub.
  type Rad = { a: number; t: number; side: number; u: number; s0: number; js: { r: number; id: number }[] };
  const nPrim = 32, a0 = R() * Math.PI * 2;
  const rad: Rad[] = [];
  {
    // Warp even steps so that more angles fall below the hub.
    const raw = Array.from({ length: nPrim }, (_, i) => a0 + (i + (R() - 0.5) * 0.4) * (Math.PI * 2 / nPrim));
    for (const t of raw) {
      const a = t - 0.12 * Math.cos(t);
      rad.push({ a, ...hitFrame(a), s0: 0, js: [] });
    }
  }
  const wrap = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  rad.sort((m, n) => wrap(m.a) - wrap(n.a));
  // Split radials fill wide gaps; each forks off a neighbour part way out.
  const prim = rad.slice();
  for (let i = 0; i < prim.length; i++) {
    const p = prim[i], q = prim[(i + 1) % prim.length];
    const gap = wrap(q.a - p.a);
    if (gap * Math.min(p.t, q.t) > 0.21 * K) {
      const a = p.a + gap * (0.4 + 0.2 * R());
      rad.push({ a, ...hitFrame(a), s0: (0.32 + 0.3 * R()) * K, js: [] });
    }
  }
  rad.sort((m, n) => wrap(m.a) - wrap(n.a));
  const nRad = rad.length;
  // Each radial bends the rings in or out a little, so they wave.
  // One side bulges; a slow noise wobbles the rest.
  const bendRaw = rad.map(() => (R() - 0.5) * 2), lean = R() * Math.PI * 2;
  const bend = bendRaw.map((v, i) => 1 + 0.015 * Math.sin(rad[i].a + lean) + 0.025 * (v + bendRaw[(i + 1) % nRad] * 0.5 + bendRaw[(i + nRad - 1) % nRad] * 0.5) / 2);
  const junction = (i: number, r: number) => {
    const q = rad[i], rb = r < 0.08 * K ? r : r * bend[i];
    const id = node(HUB[0] + Math.cos(q.a) * rb, HUB[1] + Math.sin(q.a) * rb);
    q.js.push({ r, id });
    return id;
  };
  const silk: { ids: number[]; size: number; gap: number }[] = [];

  // The hub: a tight, irregular mesh on the full radials.
  const full = rad.map((q, i) => (q.s0 === 0 ? i : -1)).filter(i => i >= 0);
  for (let k = 0; k < 3 * full.length; k++) {
    const i = full[k % full.length], j = full[(k + 1) % full.length];
    const r = (0.022 + 0.017 * (k / full.length) + 0.006 * R()) * K;
    chain(junction(i, r), junction(j, r + 0.003 + 0.003 * R()), 0.05, 0.0022, 0.38);
  }

  // Torn patches: rungs near these points are missing.
  const holes = Array.from({ length: 2 }, () => {
    const a = R() * Math.PI * 2, d = (0.35 + 0.7 * R()) * K;
    return { x: HUB[0] + Math.cos(a) * d, y: HUB[1] + Math.sin(a) * d, r: (0.03 + 0.05 * R()) * K };
  });
  const torn = (x: number, y: number) => holes.some(h => Math.hypot(x - h.x, y - h.y) < h.r * (0.7 + 0.6 * R())) || R() < 0.008;

  // The capture spiral, outward from a free zone.
  // Where the frame blocks it, the thread turns back.
  // The turnbacks fill the wide lower part of the web.
  const lim = rad.map(q => q.t - 0.03 * K);
  const next = (i: number, d: number, r: number) => {
    let j = i;
    for (let n = 0; n < nRad; n++) {
      j = (j + d + nRad) % nRad;
      if (rad[j].s0 < r) return j;
    }
    return -1;
  };
  {
    let i = 0, d = 1, r = (0.17 + 0.05 * R()) * K, stuck = 0, lapK = 1;
    const pitch = 0.024;
    for (let k = 0; k < nRad * 120 && r < 2; k++) {
      let j = next(i, d, r);
      if (j < 0) break;
      // Now and then the thread skips a radial.
      if (R() < 0.01) { const j2 = next(j, d, r); if (j2 >= 0 && j2 !== i) j = j2; }
      // Each lap takes its own pitch.
      if (d > 0 && j < i) lapK = 0.85 + 0.3 * R();
      const r2 = r + pitch * lapK * (0.85 + 0.3 * R()) / nRad * (1 + 0.35 * r);
      if (r < lim[i] && r2 < lim[j]) {
        const x0 = HUB[0] + Math.cos(rad[i].a) * r, y0 = HUB[1] + Math.sin(rad[i].a) * r;
        if (!torn(x0, y0)) silk.push({ ids: chain(junction(i, r), junction(j, r2), 0.7, 0.0018, 0.2), size: 0.9, gap: 5.6 });
        i = j; r = r2;
      } else {
        // Turn back a short way out, at the last radial with room.
        d = -d; r += pitch * (0.35 + 0.3 * R());
        let n = 0;
        while (r >= lim[i] && n++ < nRad) { const b = next(i, d, r); if (b < 0) break; i = b; }
        if (r >= lim[i] || ++stuck > 400) break;
      }
    }
  }

  // A split radial forks off a full neighbour, a little nearer the hub.
  const forks = new Map<Rad, number>();
  rad.forEach((q, k) => {
    if (q.s0 === 0) return;
    const nb = [(k + nRad - 1) % nRad, (k + 1) % nRad].find(o => rad[o].s0 === 0) ?? (k + 1) % nRad;
    forks.set(q, junction(nb, q.s0 * 0.85));
  });

  // Each radial: hub to frame through its junctions, nearly straight.
  const onSide: { u: number; id: number }[][] = ANCHORS.map(() => []);
  for (const q of rad) {
    const end = node(HUB[0] + Math.cos(q.a) * q.t, HUB[1] + Math.sin(q.a) * q.t);
    onSide[q.side].push({ u: q.u, id: end });
    q.js.sort((m, n) => m.r - n.r);
    const ids: number[] = [];
    let prev = hub;
    if (q.s0 > 0) prev = forks.get(q)!;
    for (const j of [...q.js, { r: q.t, id: end }]) { ids.push(...chain(prev, j.id, 0.01, 0.0022, 0.3)); prev = j.id; }
    silk.push({ ids, size: 0.6, gap: 9 });
  }

  // The frame: taut lines between anchors, through the radials' ends.
  for (let i = 0; i < ANCHORS.length; i++) {
    const pts = [anchors[i], ...onSide[i].sort((m, n) => m.u - n.u).map(p => p.id), anchors[(i + 1) % ANCHORS.length]];
    const ids: number[] = [];
    for (let k = 1; k < pts.length; k++) ids.push(...chain(pts[k - 1], pts[k], 0.004, 0.0034, 0.5));
    silk.push({ ids, size: 1.1, gap: 4.6 });
  }
  for (const ids of tethers) silk.push({ ids, size: 1.1, gap: 4.6 });

  for (const s of silk) bead(s.ids, s.size, s.gap);

  const n = X.length, ne = EA.length, nd = DE.length;
  const f32 = (a: number[]) => new Float32Array(a);
  const x = f32(X), y = f32(Y);
  const el = new Float32Array(ne);
  for (let e = 0; e < ne; e++) el[e] = Math.hypot(x[EB[e]] - x[EA[e]], y[EB[e]] - y[EA[e]]);
  return {
    n, x, y, px: f32(X), py: f32(Y), rx: f32(X), ry: f32(Y), pin: new Uint8Array(P),
    ne, ea: new Uint32Array(EA), eb: new Uint32Array(EB), el, ew: f32(EW), ealpha: f32(EAL),
    nd, de: new Int32Array(DE), dt: f32(DT), dr: f32(DR.map(r => r * 0.9)), ds: f32(DS), dst: new Uint8Array(nd),
    dx: new Float32Array(nd), dy: new Float32Array(nd), dvx: new Float32Array(nd), dvy: new Float32Array(nd),
    he: new Int32Array(DE), ht: f32(DT), hr: f32(DR), dk: new Float32Array(nd).fill(1),
  };
}
