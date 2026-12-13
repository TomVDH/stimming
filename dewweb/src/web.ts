// Dew web: one orb web, built once from a seed.
// World units: the stage's short side spans 2; y points up.
// Threads come out as straight pieces of sagging curves; drops sit on them.

export type Vec2 = [number, number];

export interface Web {
  // Per thread piece: x0, y0, x1, y1, width, alpha.
  threads: Float32Array;
  nThreads: number;
  // Per drop: x, y, radius, seed.
  drops: Float32Array;
  nDrops: number;
}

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

// The first hit of a ray from the hub on the frame polygon.
function hitFrame(frame: Vec2[], a: number): number {
  const dx = Math.cos(a), dy = Math.sin(a);
  let best = Infinity;
  for (let i = 0; i < frame.length; i++) {
    const [ax, ay] = frame[i], [bx, by] = frame[(i + 1) % frame.length];
    const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const wx = ax - HUB[0], wy = ay - HUB[1];
    const t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}

export function makeWeb(seed = 7): Web {
  const R = rng(seed);
  const threads: number[] = [], drops: number[] = [];
  // The mean big-drop radius; the dawn grows it later.
  const rMean = 0.0135;

  // Puts beads along a curve: big drops with small ones between.
  function bead(pts: Vec2[], size: number, gap: number) {
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = lens[lens.length - 1];
    const at = (s: number): Vec2 => {
      let i = 1;
      while (i < lens.length - 1 && lens[i] < s) i++;
      const f = (s - lens[i - 1]) / Math.max(1e-9, lens[i] - lens[i - 1]);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    };
    let s = R() * gap * rMean;
    while (s < L) {
      // Drops near the low middle of a span grow a little bigger.
      const mid = 1 - Math.abs(2 * s / L - 1);
      const r = size * rMean * Math.exp((R() - 0.5) * 0.7) * (1 + 0.25 * mid);
      const [x, y] = at(s);
      // A drop hangs below its thread.
      drops.push(x, y - r * 0.32, r, R());
      const step = r * (gap * (0.8 + 0.5 * R()));
      // One or two small satellite drops fill the gap.
      const n = R() < 0.6 ? 1 : 2;
      for (let k = 1; k <= n; k++) {
        const ss = s + step * k / (n + 1);
        if (ss >= L) break;
        const rs = r * (0.18 + 0.14 * R());
        const [sx, sy] = at(ss);
        drops.push(sx, sy - rs * 0.3, rs, R());
      }
      s += step;
    }
  }

  // A thread from a to b that sags under gravity and its load.
  function thread(a: Vec2, b: Vec2, sagK: number, w: number, alpha: number, beads: [number, number] | null) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const sag = sagK * L * L;
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 - 2 * sag;
    const n = Math.max(1, Math.min(10, Math.ceil(L / 0.025)));
    const pts: Vec2[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]);
    }
    for (let i = 0; i < n; i++) threads.push(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, alpha);
    if (beads) bead(pts, beads[0], beads[1]);
  }

  // The frame: taut lines between the anchors, with large drops.
  for (let i = 0; i < ANCHORS.length; i++) thread(ANCHORS[i], ANCHORS[(i + 1) % ANCHORS.length], 0.02, 0.0034, 0.5, [1.3, 4.2]);

  // The radials: hub to frame, nearly straight, sparsely beaded.
  const nRad = 27, ang: number[] = [], len: number[] = [];
  const a0 = R() * Math.PI * 2;
  for (let i = 0; i < nRad; i++) {
    const a = a0 + (i + (R() - 0.5) * 0.45) * (Math.PI * 2 / nRad);
    ang.push(a);
    len.push(hitFrame(ANCHORS, a));
  }
  const rp = (i: number, r: number): Vec2 => [HUB[0] + Math.cos(ang[i]) * r, HUB[1] + Math.sin(ang[i]) * r];
  for (let i = 0; i < nRad; i++) thread(rp(i, 0.012), rp(i, len[i]), 0.01, 0.0026, 0.42, [0.6, 9]);

  // The hub: a tight, irregular mesh.
  for (let k = 0; k < 3 * nRad; k++) {
    const i = k % nRad, j = (i + 1) % nRad, r = 0.02 + 0.012 * (k / nRad) + 0.004 * R();
    thread(rp(i, r), rp(j, r + 0.003), 0.05, 0.0022, 0.38, null);
  }

  // The capture spiral: rungs from radial to radial, outward, past a free zone.
  const pitch = 0.078;
  let r = 0.2;
  for (let k = 0; k < nRad * 60; k++) {
    const i = k % nRad, j = (i + 1) % nRad;
    const step = pitch * (0.92 + 0.16 * R()) / nRad * (1 + 0.25 * r);
    const r2 = r + step;
    // Near the frame the spiral stops on a radial.
    if (r2 > len[j] * 0.95 || r > len[i] * 0.95) { r = r2; continue; }
    thread(rp(i, r), rp(j, r2), 0.42, 0.0021, 0.36, [1, 5.2]);
    r = r2;
    if (r > 1.9) break;
  }

  return {
    threads: new Float32Array(threads), nThreads: threads.length / 6,
    drops: new Float32Array(drops), nDrops: drops.length / 4,
  };
}
