// The ridge's colour: a stack of chitin shelves with gaps between.
// A transfer matrix gives the reflectance at each wavelength.
// The result bakes into a small table: view angle by gap index.

// Chitin shelf and gap, in nm, from Morpho cross-sections.
export const SHELF = { n: 1.56, d: 70, gap: 145, count: 8, fill: 0.55 };
// Table size: columns for cos of the angle, rows for the gap index.
export const LUT_W = 64, LUT_H = 32;
// The gap index runs from air to past ethanol.
export const N_AIR = 1.0, N_WET = 1.4;

// CIE 1931 colour-matching fits (Wyman, Sloan and Shirley, 2013).
function g(x: number, mu: number, s1: number, s2: number) {
  const t = (x - mu) / (x < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
}
function cmf(l: number) {
  const x = 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2);
  const y = 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1);
  const z = 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8);
  return [x, y, z];
}

// Reflectance of the stack, s and p averaged, at one wavelength.
// c0 is the cos of the angle in the gap medium.
export function reflect(lam: number, c0: number, nGap: number, jitter = 0): number {
  let sum = 0;
  for (const pol of [0, 1]) {
    // The matrix as four complex numbers: re, im pairs.
    let a = [1, 0], b = [0, 0], c = [0, 0], d = [1, 0];
    const s0 = Math.sqrt(Math.max(0, 1 - c0 * c0)) * nGap;
    const eta = (n: number) => {
      const ct = Math.sqrt(Math.max(1e-6, 1 - (s0 / n) ** 2));
      return { ct, e: pol === 0 ? n * ct : n / ct };
    };
    const e0 = eta(nGap).e;
    for (let k = 0; k < SHELF.count * 2; k++) {
      const shelf = k % 2 === 0;
      // A shelf covers only part of the ridge's width: mix its index.
      const n = shelf ? SHELF.fill * SHELF.n + (1 - SHELF.fill) * nGap : nGap;
      // Each pair varies a little: real stacks are not exact.
      const wob = 1 + jitter * Math.sin(k * 2.39 + 1.3);
      const th = (shelf ? SHELF.d : SHELF.gap) * wob;
      const { ct, e } = eta(n);
      const del = 2 * Math.PI * n * th * ct / lam;
      const cs = Math.cos(del), sn = Math.sin(del);
      // Layer matrix: [[cs, i sn / e], [i e sn, cs]].
      const m12 = [0, sn / e], m21 = [0, e * sn];
      const mul = (p: number[], q: number[]) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
      const add = (p: number[], q: number[]) => [p[0] + q[0], p[1] + q[1]];
      const na = add([a[0] * cs, a[1] * cs], mul(b, m21));
      const nb = add(mul(a, m12), [b[0] * cs, b[1] * cs]);
      const nc = add([c[0] * cs, c[1] * cs], mul(d, m21));
      const nd = add(mul(c, m12), [d[0] * cs, d[1] * cs]);
      a = na; b = nb; c = nc; d = nd;
    }
    // Both ends are the gap medium.
    const num = [e0 * a[0] + e0 * e0 * b[0] - c[0] - e0 * d[0], e0 * a[1] + e0 * e0 * b[1] - c[1] - e0 * d[1]];
    const den = [e0 * a[0] + e0 * e0 * b[0] + c[0] + e0 * d[0], e0 * a[1] + e0 * e0 * b[1] + c[1] + e0 * d[1]];
    sum += (num[0] ** 2 + num[1] ** 2) / (den[0] ** 2 + den[1] ** 2);
  }
  return sum / 2;
}

const lin = (v: number) => v;
// Linear sRGB from XYZ, D65.
function rgb([x, y, z]: number[]) {
  return [
    lin(3.2406 * x - 1.5372 * y - 0.4986 * z),
    lin(-0.9689 * x + 1.8758 * y + 0.0415 * z),
    lin(0.0557 * x - 0.2040 * y + 1.0570 * z),
  ];
}

// One colour: the stack under white light, in linear sRGB.
export function colour(c0: number, nGap: number) {
  const xyz = [0, 0, 0];
  let norm = 0;
  for (let l = 380; l <= 720; l += 10) {
    // Three jitters stand in for the spread of real shelves.
    const r = (reflect(l, c0, nGap, 0) + reflect(l, c0, nGap, 0.08) + reflect(l, c0, nGap, -0.08)) / 3;
    const m = cmf(l);
    xyz[0] += r * m[0]; xyz[1] += r * m[1]; xyz[2] += r * m[2];
    norm += m[1];
  }
  return rgb(xyz.map(v => v / norm)).map(v => Math.max(0, v));
}

// The table as RGBA16F-ready floats, row by row.
export function bakeLut() {
  const out = new Float32Array(LUT_W * LUT_H * 4);
  for (let j = 0; j < LUT_H; j++) {
    const n = N_AIR + (N_WET - N_AIR) * j / (LUT_H - 1);
    for (let i = 0; i < LUT_W; i++) {
      const c0 = 0.2 + 0.8 * i / (LUT_W - 1);
      const [r, gg, b] = colour(c0, n);
      out.set([r, gg, b, 1], (j * LUT_W + i) * 4);
    }
  }
  return out;
}
