// Traces six real lenses, surface by surface, and writes what Film needs to shared/lens.ts.
//   node tools/lenstrace.mjs           prints each lens's numbers
//   node tools/lenstrace.mjs --write   rewrites the LENSES table in shared/lens.ts, and shaderbench/lensart.js
// The prescriptions come from the patents named below, scaled to a focal length of 100.
// Each rim comes from the patent's drawing; a lens with no drawing to scale gets the rims its open beam needs.
// tests/filmcam.test.mjs checks the generated table against this trace.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const INF = Infinity;
/** Wavelengths in micrometres: the d, F and C lines, then Film's red, green and blue. */
const D = 0.5876, F = 0.4861, C = 0.6563, RGB = [0.61, 0.54, 0.46];

/**
 * A surface: radius, distance to the next, the index and Abbe number behind it (1 is air), and its rim.
 * cyl marks a cylinder that bends light across the frame only.
 */
const s = (r, d, n = 1, v = 0, rim = 0, cyl = false) => ({ r, d, n, v, rim, cyl });

const PLANAR = [
  s(84.66, 11.49, 1.717, 47.9), s(271.6, 0.17), s(48.3, 17.74, 1.62299, 58.12), s(INF, 2.53, 1.57501, 41.31), s(30.04, 14.36),
  s(INF, 14.36), s(-36.22, 3.72, 1.80518, 25.46), s(372.72, 14.86, 1.78443, 43.77), s(-61.25, 0.17),
  s(-161.78, 8.45, 1.78443, 43.77), s(-77.66, 0.17), s(238.6, 8.45, 1.717, 47.9), s(-113.71, 66),
];
const fish = k => k * 100;

/** stop is the surface index of the aperture. field is the half angle at the frame's corner, in degrees. */
export const PRESCRIPTIONS = [
  { key: 'biotar', patent: 'US 1,786,916 (Merté, 1930), example 1', f: 100, fno: 1.4, field: 20.5, stop: 5, blades: 10, surfaces: [
    s(86.19, 11.1, 1.64238, 48, 34.7), s(331.04, 1.7, 1, 0, 34.7), s(46.35, 16.07, 1.62377, 53, 29.5), s(-1118.78, 2.22, 1.56926, 42.5, 29.5), s(29.19, 9.79, 1, 0, 23),
    s(INF, 9.79), s(-39.81, 5.23, 1.64579, 34, 23), s(52.1, 22.2, 1.64238, 48, 29.5), s(-55, 11.74, 1, 0, 29.5),
    s(109.69, 11.62, 1.64238, 48, 29.5), s(-68.2, 2.74, 1.67292, 32.2, 29.5), s(-124.13, 0, 1, 0, 29.5),
  ] },
  { key: 'petzval', patent: 'US 2,500,046 (Schade, 1950)', f: 100, fno: 2, field: 14, stop: 3, blades: 14, surfaces: [
    s(70.97, 15, 1.523, 58.6, 25), s(-56.79, 4.5, 1.617, 38.5, 25), s(INF, 18.9, 1, 0, 25),
    s(INF, 30.4), s(119.91, 3.8, 1.649, 33.8, 16.7), s(40.87, 0.9, 1, 0, 16.7), s(46.87, 7.5, 1.697, 56.1, 16.7), s(-282.05, 0, 1, 0, 16.7),
  ] },
  { key: 'triplet', patent: 'US 2,503,751 (Litten, Aklin and Altman, 1950), figure 2', f: 100, fno: 1.9, field: 16, stop: 4, blades: 6, surfaces: [
    s(62.63, 25.56, 1.745, 43.8, 30.4), s(-348.5, 7.89, 1, 0, 30.4), s(-66.47, 4.51, 1.647, 29.6, 25.8), s(39.62, 10.4, 1, 0, 21),
    s(INF, 3.74), s(119.5, 19.92, 1.697, 56.2, 25.7), s(-52.41, 0, 1, 0, 25.7),
  ] },
  { key: 'planar', patent: 'DE 1,170,157 (Carl Zeiss, 1964)', f: 100, fno: 1.4, field: 20, stop: 5, blades: 6, surfaces: PLANAR },
  { key: 'anamorphic', patent: 'US 6,512,636 (2003), example 2: its front part, on the Planar', f: 100, fno: 2, field: 11, stop: 11, blades: 8, squeeze: 1.942, base: { surfaces: PLANAR, stop: 5 }, surfaces: [
    s(-151.881, 4.8, 1.6229, 60.06, 0, true), s(40, 13, 1.6241, 36.11, 0, true), s(137.505, 86.9, 1, 0, 0, true),
    s(INF, 4.4, 1.6241, 36.11), s(101.25, 11.2, 1.6229, 60.06, 0, true), s(-137.505, 4, 1, 0, 0, true), ...PLANAR,
  ] },
  { key: 'fisheye', patent: 'US 4,256,373 (Horimoto, 1981), embodiment 1', f: 100, fno: 2.8, field: 62, stop: 9, blades: 6, surfaces: [
    s(fish(4.7033), fish(0.1305), 1.713, 53.93), s(fish(0.8146), fish(0.5754)), s(fish(2.3433), fish(0.0979), 1.62041, 60.29), s(fish(0.7204), fish(0.3269)),
    s(fish(1.4258), fish(0.251), 1.71736, 29.42), s(fish(-8.7833), fish(0.0063)), s(fish(2.8016), fish(0.1632), 1.59551, 39.44), s(fish(-3.3885), fish(0.0653), 1.744, 44.9), s(fish(2.8217), fish(0.1305)),
    s(INF, 0), s(INF, fish(0.0916), 1.5186, 60.1), s(INF, fish(0.1958)), s(fish(-4.4012), fish(0.3269), 1.497, 81.6), s(fish(-0.9403), fish(0.0063)),
    s(fish(3.7044), fish(0.2943), 1.48749, 70.15), s(fish(-0.7556), fish(0.0916), 1.84666, 23.88), s(fish(-1.4548), 0),
  ] },
];

/** The index at a wavelength, from the d-line index and the Abbe number (Cauchy's two terms). */
const index = (g, w) => (g.n === 1 ? 1 : g.n + (g.n - 1) / g.v * (1 / w ** 2 - 1 / D ** 2) / (1 / F ** 2 - 1 / C ** 2));

/* ---------- near the axis: matrices ---------- */
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
const gap = d => [1, d, 0, 1];
/** Light meets surface q from index a into b; dir -1 is light on its way back. */
const bend = (q, a, b, dir) => [1, 0, q.cyl && !q.on || q.r === INF ? 0 : dir * (a - b) / (q.r * b), a / b];
const mirror = (q, dir) => [1, 0, q.cyl && !q.on || q.r === INF ? 0 : -2 * dir / q.r, 1];
/** The whole lens at one wavelength: height and angle in at the first surface, out at the last. */
function system(S, w = D, from = 0, to = S.length) {
  let m = [1, 0, 0, 1];
  for (let i = from; i < to; i++) {
    m = mul(bend(S[i], i ? index(S[i - 1], w) : 1, index(S[i], w), 1), m);
    if (i < to - 1) m = mul(gap(S[i].d), m);
  }
  return m;
}
/** Focal length and the distance from the last surface to the focus. */
export function focal(p, w = D) {
  const [a, , c] = system(p.surfaces, w);
  return { f: -1 / c, back: -a / c };
}

/* ---------- one ray, through every surface ---------- */
/** Traces a ray to the image plane. Null when a rim or the glass stops it. */
function trace(S, P, V, back, w, open) {
  let [x, y, z] = P, [l, m, n] = V, n1 = 1, at = null;
  for (let i = 0; i < S.length; i++) {
    const q = S[i], t0 = -z / n;
    x += l * t0; y += m * t0; z = 0;
    let nx = 0, ny = 0, nz = -1;
    if (q.r !== INF) {
      // A cylinder curves along x alone.
      const c = 1 / q.r, yy = q.cyl ? 0 : y, mm = q.cyl ? 0 : m;
      const A = c * (l * l + mm * mm + n * n), B = n - c * (x * l + yy * mm), E = c * (x * x + yy * yy);
      const g = B * B - A * E;
      if (g < 0) return null;
      const t = E / (B + Math.sqrt(g));
      x += l * t; y += m * t; z += n * t;
      nx = x * c; ny = q.cyl ? 0 : y * c; nz = z * c - 1;
    }
    if (open && q.rim && Math.hypot(x, y) > q.rim) return null;
    const n2 = index(q, w), k = n1 / n2, cos = -(nx * l + ny * m + nz * n), g = 1 - k * k * (1 - cos * cos);
    if (g < 0) return null;
    const h = k * cos - Math.sqrt(g);
    l = k * l + h * nx; m = k * m + h * ny; n = k * n + h * nz;
    n1 = n2;
    if (q.stop) at = [x, y];
    if (i < S.length - 1) z -= q.d;
  }
  const t = (back - z) / n;
  return { x: x + l * t, y: y + m * t, at };
}

/** Least squares: c in y = sum c[k] * base[k](x). */
export function fit(xs, ys, base) {
  const n = base.length, A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  xs.forEach((x, i) => { const b = base.map(f => f(x)); for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) A[r][c] += b[r] * b[c]; A[r][n] += b[r] * ys[i]; } });
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j]; }
  }
  return A.map((r, i) => r[n] / r[i]);
}

/** Reflectance of one face, head on: bare glass, or a quarter wave of magnesium fluoride tuned to w0. */
const bare = (a, b) => ((a - b) / (a + b)) ** 2;
function coated(a, b, w, w0) {
  const c = 1.38, r1 = (a - c) / (a + c), r2 = (c - b) / (c + b), p = Math.PI * w0 / w, k = 2 * r1 * r2 * Math.cos(p);
  return (r1 * r1 + r2 * r2 + k) / (1 + (r1 * r2) ** 2 + k);
}

/** One lens, traced: everything Film needs, in shares of the frame's half diagonal. */
export function traceLens(p) {
  if (p.base) return squeezed(p);
  const S = p.surfaces.map((q, i) => ({ ...q, stop: i === p.stop }));
  const { f, back } = focal({ surfaces: S });
  const toStop = system(S, D, 0, p.stop + 1), rad = Math.PI / 180, half = f / p.fno / 2;
  // The open aperture: the on-axis beam at the stop.
  const stopR = toStop[0] * half;
  // A lens with no rims in its drawing gets the ones its open beam needs.
  if (S.every(q => !q.rim)) {
    let m = [1, 0, 0, 1];
    S.forEach((q, i) => {
      m = mul(bend(q, i ? index(S[i - 1], D) : 1, index(q, D), 1), m);
      if (!q.stop) q.rim = p.key === 'fisheye' ? 0 : Math.abs(m[0] * half) * 1.03;
      m = mul(gap(q.d), m);
    });
    // A fisheye's front is wide enough for its whole field.
  }
  const z0 = -0.2 * f;
  // A ray at field angle a that starts at (x, y) off the axis, before the glass; across turns the field to x.
  const ray = (a, x, y, w = D, open = false, across = false) => {
    const V = across ? [Math.sin(a), 0, Math.cos(a)] : [0, Math.sin(a), Math.cos(a)];
    return trace(S, [x, y, 0], V, back, w, open);
  };
  // The chief ray crosses the middle of the stop: bisection finds where it starts.
  const chief = (a, w = D, across = false) => {
    let lo = -4 * f, hi = 4 * f, best = null;
    const N = 400;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const u = lo + (hi - lo) * i / N, r = across ? ray(a, u, 0, w, false, true) : ray(a, 0, u, w);
      const v = r ? r.at[across ? 0 : 1] : null;
      if (prev && v != null && prev.v * v <= 0 && Math.abs(v) + Math.abs(prev.v) < f) { best = [prev.u, u]; break; }
      prev = v == null ? null : { u, v };
    }
    if (!best) return null;
    let [a0, b0] = best;
    const val = u => (across ? ray(a, u, 0, w, false, true) : ray(a, 0, u, w)).at[across ? 0 : 1];
    const s0 = Math.sign(val(a0)) || 1;
    for (let i = 0; i < 50; i++) { const mid = (a0 + b0) / 2; if (Math.sign(val(mid)) === s0) a0 = mid; else b0 = mid; }
    const u = (a0 + b0) / 2, r = across ? ray(a, u, 0, w, false, true) : ray(a, 0, u, w);
    return { u, h: across ? r.x : r.y };
  };

  const angles = Array.from({ length: 12 }, (_, i) => (i + 1) / 12 * p.field * rad);
  const H = chief(angles[11]).h, T = Math.tan(angles[11]);
  // The frame the toy draws has straight lines: its radius goes by the angle's tangent.
  const rs = [], gs = [], light = [], slope = [];
  const area = (a, u) => {
    // How much of the beam the rims and the stop let through, and the beam's slopes on the film.
    let n = 0, top = -1, low = 1;
    const G = 71, R = half * 1.6, yy = [], yi = [], xx = [], xi = [], mid = ray(a, 0, u);
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const x = (i / (G - 1) * 2 - 1) * R, y = u + (j / (G - 1) * 2 - 1) * R / Math.cos(a) * (p.field > 45 ? 1.4 : 1), r = ray(a, x, y, D, true);
      if (!r || Math.hypot(...r.at) > Math.abs(stopR)) continue;
      n++;
      const px = r.at[0] / stopR, py = r.at[1] / stopR;
      top = Math.max(top, py); low = Math.min(low, py);
      yy.push(py); yi.push((r.y - mid.y) / H); xx.push(px); xi.push(r.x / H);
    }
    const sl = (p0, q0) => p0.reduce((t, v, i) => t + v * q0[i], 0) / Math.max(1e-9, p0.reduce((t, v) => t + v * v, 0));
    return { open: n * (2 * R / (G - 1)) ** 2 / Math.cos(a) * (p.field > 45 ? 1.4 : 1), top, low, t: sl(yy, yi), s: sl(xx, xi) };
  };
  const zero = area(0, 0), rows = [];
  for (const a of angles) {
    const c = chief(a), e = 1e-3, dh = (chief(a + e).h - chief(a - e).h) / (2 * e), q = area(a, c.u);
    rs.push(c.h / H);
    gs.push(Math.tan(a) / T / (c.h / H));
    // Brightness follows the beam's size and how far the lens spreads the angle.
    light.push(q.open * Math.cos(a) * Math.sin(a) / (c.h * dh) / (zero.open / f ** 2));
    slope.push([q.s, q.t]);
    rows.push({ r: c.h / H, ...q });
  }
  const even = [1, 2, 3].map(k => r => r ** (2 * k));
  // g is the picture's radius over the film's: it holds 1 at the corner.
  const g0 = Math.abs(H / (T * f)), all = [0, ...rs], ga = [g0, ...gs];
  const dist = fit(all, ga, [() => 1, ...even]);
  // The share of the light that stays with no rims: the rims come from the pupil's cuts.
  const cuts = side => {
    const at = rows.filter(q => (side === 'top' ? q.top < 0.93 : q.low > -0.93));
    if (at.length < 2) return [0, 2];
    // On the axis no rim cuts the beam, so the line starts at 1 or over.
    const ys = at.map(q => (side === 'top' ? q.top : -q.low)), line = fit(at.map(q => q.r), ys, [() => 1, r => r]);
    const k0 = Math.max(1, line[0]), k1 = fit(at.map(q => q.r), ys.map(y => y - k0), [r => r])[0];
    return k1 < 0 ? [-k1, k0] : [0, 2];
  };
  const rimA = cuts('top'), rimB = cuts('low');
  const seen = (r, stop = 1) => {
    // The stop's circle, cut by the two rims' shadows, as both shaders draw it.
    let n = 0, m = 0;
    for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) {
      const x = (i + 0.5) / 30 - 1, y = (j + 0.5) / 30 - 1;
      if (x * x + y * y > 1) continue;
      m++;
      if (Math.hypot(x * stop, y * stop + rimA[0] * r) <= rimA[1] && Math.hypot(x * stop, y * stop - rimB[0] * r) <= rimB[1]) n++;
    }
    return n / m;
  };
  const own = fit(rs, rs.map((r, i) => light[i] / Math.max(0.05, seen(r)) - 1), [even[0], even[1]]);
  const hue = w => chief(angles[11], w).h / H - focal({ surfaces: S }, w).f / f;
  const base = hue(RGB[1]);
  const ca = [hue(RGB[0]) - base, hue(RGB[2]) - base];
  // The blur at the corner, as a share of the half diagonal, across the radius and along it.
  const blur = [0, 1].map(k => fit(rs, slope.map(q => q[k] - (k ? zero.t : zero.s)), [even[0]])[0]);
  // The frame's width through the cylinders: the sweep ends at the squeeze times the frame's own angle.
  const sweep = () => {
    const top = Math.atan(T * p.squeeze * 0.87), as = Array.from({ length: 10 }, (_, i) => (i + 1) / 10 * top);
    const ok = as.map(a => [a, chief(a, D, true)]).filter(([, c]) => c), fx = ok[0][1].h / Math.tan(ok[0][0]);
    return fit(ok.map(([, c]) => Math.abs(c.h / H)), ok.map(([a, c]) => Math.tan(a) * fx / c.h - 1), [even[0], even[1]]);
  };
  return {
    key: p.key, patent: p.patent, fno: p.fno, blades: p.blades, dist, ...(p.squeeze ? { wide: sweep() } : {}), own, rims: [...rimA, ...rimB], ca, blur,
    ...ghosts(S, f, back, stopR, Math.abs(H)),
  };
}

/** A lens behind cylinders: the plain lens gives the height, the cylinders the width and the ghosts. */
function squeezed({ base, ...p }) {
  const all = traceLens(p), plain = traceLens({ ...p, ...base, squeeze: 0 });
  return { ...plain, squeeze: p.squeeze, wide: all.wide, ghosts: all.ghosts, pupils: all.pupils };
}

/** The ghosts of every highlight; with a named light's other pairs; with its double pairs. */
const MAIN = 6, PAIRS = 9, MOST = 16;
/** The ghosts: light that two faces reflect. Each is the picture again, scaled by m and blurred by b. */
function ghosts(S, f, back, stopR, H) {
  const N = S.length, out = [], on = S.map(q => ({ ...q, on: false }));
  const nIn = (i, w = D) => (i ? index(S[i - 1], w) : 1), face = i => Math.abs(nIn(i) - index(S[i], D)) > 0.01;
  // Project each rim onto the incident bundle, including the return leg.
  function path(turns, wave, cuts, angles) {
    let m = [1, 0, 0, 1], dir = 1, turn = 0, stop;
    for (let k = 0; k < N; k += dir) {
      const q = on[k], a = nIn(k, wave), b = index(q, wave);
      // Front reflections can precede the first aperture crossing.
      if (q.stop && !stop) stop = m;
      else if (cuts && (q.stop || q.rim)) cuts.push([m, q.stop ? stopR : q.rim, q.stop]);
      if (k === turns[turn]) {
        // Incident slope relative to the surface normal, inside the coating.
        const c = q.cyl ? 0 : dir / q.r, n = (dir > 0 ? a : b) / 1.38;
        if (angles) angles.push([(m[2] + c * m[0]) * n, (m[3] + c * m[1]) * n]);
        m = mul(mirror(q, dir), m);
        turn++;
        dir = -dir;
      } else m = mul(bend(q, dir > 0 ? a : b, dir > 0 ? b : a, dir), m);
      if (k < N - 1 || dir < 0) m = mul(gap(S[dir > 0 ? k : k - 1].d), m);
    }
    const image = mul(gap(back), m);
    const chief = a => a[1] - a[0] * stop[1] / stop[0];
    return { scale: chief(image) / (wave === D ? f : focal({ surfaces: S }, wave).f), radius: image[0] / stop[0] * stopR / H, stop, chief };
  }
  // Neighbouring faces carry coats of other colours, as in a real lens.
  const coat = q => [0.5, 0.56, 0.62][q % 3], tint = turns => RGB.map(w => turns.reduce((x, q) => x * coated(nIn(q, w), index(S[q], w), w, coat(q)), 1));
  const returned = turns => turns.reduce((x, q) => x * bare(nIn(q), index(S[q], D)), 1);
  const ghost = turns => { const { scale, radius } = path(turns, D); return { turns, m: scale, b: Math.abs(radius), k: returned(turns), tint: tint(turns) }; };
  // The shadows of the rims on a ghost: beam radius and shift, in units of the rim.
  const shadows = turns => {
    const cuts = [], angles = [], beam = path(turns, D, cuts, angles);
    return { beam, angles, rims: cuts.map(([m, radius, stop]) => {
      const a = m[0] * stopR / (beam.stop[0] * radius);
      const b = beam.chief(m) * H / (f * radius);
      return [Math.abs(a), b * Math.sign(a * beam.radius), +stop];
    }) };
  };
  for (let j = 1; j < N; j++) for (let i = 0; i < j; i++) {
    if (!face(i) || !face(j)) continue;
    out.push(ghost([j, i]));
  }
  // The eye sees a ghost by its light over its area. Four stops down, a ghost stands clear of the haze.
  const see = g => g.k / ((g.b / 4) ** 2 + 0.01), pick = [];
  out.sort((a, b) => see(b) - see(a));
  for (const g of out.filter(q => Math.abs(q.m) > 0.06 && Math.abs(q.m) < 3.2 && Math.abs(q.m - 1) > 0.05 && q.b > 0.03)) {
    // Two ghosts in one place read as one.
    if (pick.every(q => Math.abs(q.m - g.m) > 0.15)) pick.push(g);
    if (pick.length === MAIN) break;
  }
  // A named light draws more: a small ghost may stand inside a large one.
  const apart = (q, g) => Math.hypot((q.m - g.m) / 0.3, Math.log(q.b / g.b) / 0.7);
  for (const g of out.filter(q => Math.abs(q.m) > 0.03 && Math.abs(q.m) < 2.6 && Math.abs(q.m - 1) > 0.03 && q.b > 0.005)) {
    if (pick.length === PAIRS) break;
    if (pick.every(q => apart(q, g) > 0.4)) pick.push(g);
  }
  // Four reflections fill the gaps inside the frame, those with a clear beam first.
  const twice = [];
  for (const { turns: [j, i] } of out) for (const { turns: [l, k] } of out) {
    if (l <= i) continue;
    const g = ghost([j, i, l, k]);
    if (Math.abs(g.m) < 0.03 || Math.abs(g.m) > 1.25 || Math.abs(g.m - 1) < 0.05 || g.b < 0.02 || g.b > 1) continue;
    const wide = Math.max(...shadows(g.turns).rims.map(([a, b]) => Math.max(a, Math.abs(b))));
    if (wide > 2.5) continue;
    // Life returns under a hundredth of this. The lift lets a lamp show it.
    twice.push({ ...g, wide, k: returned([j, i]) * 0.45 });
  }
  while (pick.length < MOST && twice.length) {
    const far = twice.map(g => Math.min(...pick.map(q => apart(q, g))) / g.wide), at = far.indexOf(Math.max(...far));
    pick.push(...twice.splice(at, 1));
  }
  const pupils = pick.map(({ turns, m: scale }) => {
    const [j, i] = turns, { beam, angles, rims } = shadows(turns);
    const band = w => {
      const a = path(turns, w);
      return [a.scale - scale, Math.abs(a.radius / beam.radius)];
    };
    // Keep the strongest opposing cuts for glass and aperture separately.
    const sides = [];
    for (const stop of [0, 1]) for (const sign of [-1, 1]) {
      let best = [0, 0], reach = 0;
      for (const [a, b, aperture] of rims) {
        if (stop !== aperture || b * sign < 1e-6) continue;
        const edge = a + 0.85 * Math.abs(b);
        if (edge > reach) { reach = edge; best = [a, b]; }
      }
      sides.push(...best);
    }
    // Transmission losses on the two additional traversals of the lens.
    let transmission = 1;
    for (let k = i + 1; k < j; k++) transmission *= (1 - bare(nIn(k), index(S[k], D))) ** 2;
    // The beam meets j first. Store cosines in face order.
    const phase = angles.slice(0, 2).reverse().map(a => 1 / Math.hypot(1, beam.chief(a) * H / f));
    return [i, j, transmission, ...phase, ...band(RGB[0]), ...band(RGB[2]), ...sides];
  });
  return { ghosts: pick.map(g => { const t = Math.max(...g.tint); return [g.m, g.b, g.k / 0.005, ...g.tint.map(x => x / t)]; }), pupils };
}

/* ---------- the lens's section, for shaderbench/figs.js ---------- */
/** Follows a ray in the plane of the drawing. Gives its point on each surface and its last slope; null when the glass stops it. */
function follow(S, y, z, t) {
  const pts = [];
  let n1 = 1, at = 0;
  for (const q of S) {
    const sin = Math.sin(t), cos = Math.cos(t);
    if (q.r === INF) { y += -z * sin / cos; z = 0; } else {
      const b = (z - q.r) * cos + y * sin, c = (z - q.r) ** 2 + y * y - q.r ** 2, g = b * b - c;
      if (g < 0) return null;
      const d = -b - Math.sign(q.r) * Math.sqrt(g);
      z += d * cos; y += d * sin;
    }
    const tilt = q.r === INF ? 0 : Math.asin(Math.max(-1, Math.min(1, -y / q.r))), out = n1 / q.n * Math.sin(t - tilt);
    if (Math.abs(out) > 1) return null;
    t = Math.asin(out) + tilt; n1 = q.n;
    pts.push([at + z, y]);
    z -= q.d; at += q.d;
  }
  return { pts, t };
}
/** The open stop's radius. */
const openStop = p => Math.abs(system(p.surfaces, D, 0, p.stop + 1)[0]) * focal(p).f / p.fno / 2;
/** How far from the axis light reaches on each surface, through the open stop. */
function reach(p) {
  const S = p.surfaces, half = focal(p).f / p.fno / 2, stopR = openStop(p), far = S.map(q => q.rim);
  if (far.some(Boolean)) return far;
  if (p.key !== 'fisheye') {
    // The rims traceLens() takes: what the open beam needs.
    let m = [1, 0, 0, 1];
    return S.map((q, i) => {
      m = mul(bend({ ...q, on: true }, i ? index(S[i - 1], D) : 1, index(q, D), 1), m);
      const h = Math.abs(m[0] * half) * 1.03;
      m = mul(gap(q.d), m);
      return h;
    });
  }
  // A fisheye's front is as wide as its field asks.
  for (let a = 0; a <= 8; a++) for (let k = -900; k <= 900; k++) {
    const r = follow(S, k / 60 * half, -0.2 * half, p.field * Math.PI / 180 * a / 8);
    if (r && Math.abs(r.pts[p.stop][1]) <= stopR) r.pts.forEach(([, y], i) => { far[i] = Math.max(far[i], Math.abs(y) * 1.04); });
  }
  return far;
}
/** The drawing's box. */
const ART_W = 352, ART_H = 100;
/** The glass, the stop, a beam from infinity and the image plane, as SVG paths. */
export function drawLens(p) {
  const S = p.surfaces, far = reach(p), z = [0];
  for (const q of S) z.push(z.at(-1) + q.d);
  const sag = (q, h) => (q.r === INF ? 0 : q.r - Math.sign(q.r) * Math.sqrt(Math.max(0, q.r ** 2 - h * h)));
  const glass = [];
  S.forEach((q, i) => {
    if (q.n === 1 || i === S.length - 1) return;
    const e = S[i + 1];
    // Each face is ground to its own clear width; a flat rim takes it to the element's edge.
    let h = Math.max(far[i], far[i + 1]), ha = Math.min(far[i], 0.97 * Math.abs(q.r)), hb = Math.min(far[i + 1], 0.97 * Math.abs(e.r));
    while (h > 1 && z[i + 1] + sag(e, hb) - z[i] - sag(q, ha) < 0.8) { h *= 0.98; ha = Math.min(ha, h); hb = Math.min(hb, h); }
    glass.push({ h, ha, hb, a: q, b: e, za: z[i], zb: z[i + 1] });
  });
  const lo = Math.min(...glass.map(g => g.za + Math.min(0, sag(g.a, g.ha)))), hi = Math.max(...glass.map(g => g.zb + Math.max(0, sag(g.b, g.hb)))), tall = Math.max(...glass.map(g => g.h));
  const image = z[S.length - 1] + focal(p).back, lead = 0.3 * focal(p).f, mid = ART_H / 2;
  const k = Math.min((ART_W - 12) / (image - lo + lead), (mid - 4) / tall), X = v => +(6 + ((ART_W - 12) / k - image + lo - lead) / 2 * k + (v - lo + lead) * k).toFixed(1), Y = v => +(mid - v * k).toFixed(1);
  const face = (q, at, h, up) => (q.r === INF ? `L${X(at)} ${Y(up ? h : -h)}` : `A${+(Math.abs(q.r) * k).toFixed(1)} ${+(Math.abs(q.r) * k).toFixed(1)} 0 0 ${(q.r > 0) === up ? 1 : 0} ${X(at + sag(q, h))} ${Y(up ? h : -h)}`);
  const stopR = openStop(p), open = stopR * k, at = X(z[p.stop]);
  // The widest beam from infinity that the rims and the open stop let through.
  const fits = h => follow(S, h, lo - lead, 0)?.pts.every(([, y], i) => Math.abs(y) <= (i === p.stop ? stopR * 1.01 : far[i] * 1.02));
  let half = focal(p).f / p.fno / 2 * 1.2;
  for (let i = 0; i < 300 && !fits(half); i++) half *= 0.99;
  const ray = h => { const r = follow(S, h, lo - lead, 0), [zl, yl] = r.pts.at(-1); return `M${X(lo - lead)} ${Y(h)}${r.pts.map(([a, y]) => `L${X(a)} ${Y(y)}`).join('')}L${X(image)} ${Y(yl + Math.tan(r.t) * (image - zl))}`; };
  return {
    glass: glass.map(g => `M${X(g.za + sag(g.a, g.ha))} ${Y(-g.h)}V${Y(-g.ha)}${face(g.a, g.za, g.ha, true)}V${Y(g.h)}H${X(g.zb + sag(g.b, g.hb))}V${Y(g.hb)}${face(g.b, g.zb, g.hb, false)}V${Y(-g.h)}Z`),
    stop: `M${at} ${+(mid - open - 1).toFixed(1)}V${+Math.max(3, mid - open - 9).toFixed(1)}M${at} ${+(mid + open + 1).toFixed(1)}V${+Math.min(ART_H - 3, mid + open + 9).toFixed(1)}`,
    rays: [1, 0.5, -0.5, -1].map(x => ray(x * half)).join(''),
    image: `M${X(image)} ${mid - 22}V${mid + 22}`,
  };
}
const art = () => `// The lens sections in the Film card's figures, as SVG paths in a ${ART_W} x ${ART_H} box.
// tools/lenstrace.mjs --write draws them from the patents. Do not edit this file.
/** @type {Record<string, { glass: string[], stop: string, rays: string, image: string }>} */
export const LENS_ART = {
${PRESCRIPTIONS.map(p => { const a = drawLens(p); return `  ${p.key}: { stop: '${a.stop}', image: '${a.image}',\n    rays: '${a.rays}', glass: [\n${a.glass.map(g => `    '${g}',`).join('\n')}\n  ] },`; }).join('\n')}
};
`;

/** A value as source, its numbers to four figures. */
const src = x => (Array.isArray(x) ? `[${x.map(src).join(', ')}]` : typeof x === 'number' ? String(+x.toPrecision(4)) : `'${x}'`);
/** The LENSES table as source, one line a lens. */
export const table = () => PRESCRIPTIONS.map(p => `  { ${Object.entries(traceLens(p)).map(([k, v]) => `${k}: ${src(v)}`).join(', ')} },`).join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const p of PRESCRIPTIONS) { const q = focal(p); console.log(p.key.padEnd(11), 'f', q.f.toFixed(2), 'back', q.back.toFixed(2)); }
  const rows = table();
  if (!process.argv.includes('--write')) console.log(rows);
  else {
    const file = new URL('../shared/lens.ts', import.meta.url), old = readFileSync(file, 'utf8'), nl = old.includes('\r\n') ? '\r\n' : '\n';
    const next = old.replace(/(\/\/ <lenses>[^\n]*\n)[\s\S]*?([ \t]*\/\/ <\/lenses>)/, (_, a, b) => a + rows.replace(/\n/g, nl) + nl + b);
    writeFileSync(new URL('../shaderbench/lensart.js', import.meta.url), art());
    if (next === old) console.log('shared/lens.ts is current');
    else { writeFileSync(file, next); console.log('wrote shared/lens.ts'); }
  }
}
