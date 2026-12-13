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

// Where the web hangs from: two stems and two far points out of view.
export const STEMS = { left: -1.02, right: 1.46 };
const ANCHORS: Vec2[] = [
  [STEMS.left, 0.74], [0.32, 1.62], [STEMS.right, 0.52],
  [STEMS.right, -0.86], [0.28, -1.55], [STEMS.left, -0.62],
];
export const HUB: Vec2 = [0.16, 0.06];
// The mean big-drop radius.
export const R_MEAN = 0.0135;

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

  const anchors = ANCHORS.map(([x, y]) => node(x, y, 1));
  const hub = node(HUB[0], HUB[1]);

  // The radials: angle, length, frame side and a list of junctions by radius.
  const nRad = 27, a0 = R() * Math.PI * 2;
  const rad = Array.from({ length: nRad }, (_, i) => {
    const a = a0 + (i + (R() - 0.5) * 0.45) * (Math.PI * 2 / nRad);
    return { a, ...hitFrame(a), js: [] as { r: number; id: number }[] };
  });
  const junction = (i: number, r: number) => {
    const q = rad[i], id = node(HUB[0] + Math.cos(q.a) * r, HUB[1] + Math.sin(q.a) * r);
    q.js.push({ r, id });
    return id;
  };
  const silk: { ids: number[]; size: number; gap: number }[] = [];

  // The hub: a tight, irregular mesh.
  for (let k = 0; k < 3 * nRad; k++) {
    const i = k % nRad, j = (i + 1) % nRad, r = 0.024 + 0.016 * (k / nRad) + 0.004 * R();
    chain(junction(i, r), junction(j, r + 0.003), 0.05, 0.0022, 0.38);
  }

  // The capture spiral: rungs from radial to radial, outward, past a free zone.
  const pitch = 0.078;
  let r = 0.2;
  for (let k = 0; k < nRad * 60 && r < 1.9; k++) {
    const i = k % nRad, j = (i + 1) % nRad;
    const r2 = r + pitch * (0.92 + 0.16 * R()) / nRad * (1 + 0.25 * r);
    // Near the frame the spiral stops on a radial.
    if (r2 < rad[j].t * 0.95 && r < rad[i].t * 0.95) {
      silk.push({ ids: chain(junction(i, r), junction(j, r2), 0.42, 0.0021, 0.36), size: 1, gap: 5.2 });
    }
    r = r2;
  }

  // Each radial: hub to frame through its junctions, nearly straight.
  const onSide: { u: number; id: number }[][] = ANCHORS.map(() => []);
  for (const q of rad) {
    const end = node(HUB[0] + Math.cos(q.a) * q.t, HUB[1] + Math.sin(q.a) * q.t);
    onSide[q.side].push({ u: q.u, id: end });
    q.js.sort((m, n) => m.r - n.r);
    const ids: number[] = [];
    let prev = hub;
    for (const j of [...q.js, { r: q.t, id: end }]) { ids.push(...chain(prev, j.id, 0.01, 0.0026, 0.42)); prev = j.id; }
    silk.push({ ids, size: 0.6, gap: 9 });
  }

  // The frame: taut lines between anchors, through the radials' ends.
  for (let i = 0; i < ANCHORS.length; i++) {
    const pts = [anchors[i], ...onSide[i].sort((m, n) => m.u - n.u).map(p => p.id), anchors[(i + 1) % ANCHORS.length]];
    const ids: number[] = [];
    for (let k = 1; k < pts.length; k++) ids.push(...chain(pts[k - 1], pts[k], 0.02, 0.0034, 0.5));
    silk.push({ ids, size: 1.3, gap: 4.2 });
  }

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
