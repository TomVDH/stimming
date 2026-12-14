// Contour map terrain: one square grid of heights in metres, on the CPU.
// The brush raises or digs; the sea floods in from the open edges.

import { drain } from './fill.js?v=20261213i';

export const N = 512;
// Metres per cell: the sheet is about 20 km across.
export const CELL = 40;
export const H_MIN = -420, H_MAX = 1900;
// Contour interval and index interval in metres.
export const STEP = 20, INDEX = 100;
// The kinds of land that New can make.
export const KINDS = ['coast', 'continent', 'archipelago', 'blank'];
// The sheet's half-width on the globe in radians; the globe shader uses it too.
export const PATCH = 0.55;
// The Strangereal egg: the sheet's centre on the mask, in degrees, and the mask size.
export const EGG_LON0 = 25.3, EGG_LAT0 = 10.5, MASK_W = 1024, MASK_H = 624;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- seeded gradient noise ---------- */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(rand) {
  const p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  for (let i = 0; i < 256; i++) { const a = rand() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  // Perlin gradient noise, about -0.7 to 0.7.
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const g = (i, j, dx, dy) => { const h = p[p[X + i] + Y + j]; return gx[h] * dx + gy[h] * dy; };
    const u = fade(xf), v = fade(yf);
    const a = g(0, 0, xf, yf) + u * (g(1, 0, xf - 1, yf) - g(0, 0, xf, yf));
    const b = g(0, 1, xf, yf - 1) + u * (g(1, 1, xf - 1, yf - 1) - g(0, 1, xf, yf - 1));
    return a + v * (b - a);
  };
}

/* ---------- the Strangereal relief ---------- */
// 3D gradient noise on the unit sphere, so the relief has no seam. About -1 to 1.
function noise3(x, y, z) {
  const hs = (i, j, k) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0;
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return (h ^ (h >>> 16)) & 15;
  };
  // Twelve cube-edge gradients; four repeat to fill sixteen.
  const gd = (h, a, b, c) => {
    const u = h < 8 ? a : b, v = h < 4 ? b : h === 12 || h === 14 ? a : c;
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  };
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + (b - a) * t;
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const a = x - X, b = y - Y, c = z - Z, u = fade(a), v = fade(b), w = fade(c);
  const g = (i, j, k) => gd(hs(X + i, Y + j, Z + k), a - i, b - j, c - k);
  return lerp(
    lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v),
    lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
function fbm3(x, y, z, oct) {
  let s = 0, a = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += a * noise3(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 1.7; y = y * 2.03 - 3.1; z = z * 2.03 + 5.3; }
  return s / n;
}

// Distance in pixels to the nearest cell where want(c) is false; x wraps.
function distField(mask, want) {
  const W = MASK_W, H = MASK_H, d = new Float32Array(W * H), D2 = Math.SQRT2;
  for (let c = 0; c < W * H; c++) d[c] = want(mask[c]) ? 1e6 : 0;
  // Two sweeps each way; the second carries distance across the seam.
  for (let rep = 0; rep < 2; rep++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = y * W + x, l = y * W + (x + W - 1) % W;
      let v = Math.min(d[c], d[l] + 1);
      if (y > 0) { const r = c - W; v = Math.min(v, d[r] + 1, d[(y - 1) * W + (x + W - 1) % W] + D2, d[(y - 1) * W + (x + 1) % W] + D2); }
      d[c] = v;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const c = y * W + x, r = y * W + (x + 1) % W;
      let v = Math.min(d[c], d[r] + 1);
      if (y < H - 1) { v = Math.min(v, d[c + W] + 1, d[(y + 1) * W + (x + 1) % W] + D2, d[(y + 1) * W + (x + W - 1) % W] + D2); }
      d[c] = v;
    }
  }
  return d;
}

// A box blur of radius r on a mask-sized field; x wraps, y clamps.
function blurWrap(a, r) {
  const W = MASK_W, H = MASK_H, t = new Float32Array(W * H), o = new Float32Array(W * H), k = 2 * r + 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += a[y * W + (x + i + W) % W];
    t[y * W + x] = s / k;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += t[clamp(y + i, 0, H - 1) * W + x];
    o[y * W + x] = s / k;
  }
  return o;
}

// The one fixed relief of the egg's world, in metres, one value a mask pixel.
// Broad lowlands, long mountain belts, a shelf and a deep floor.
let reliefOf = null, relief = null;
export function eggRelief(mask) {
  if (reliefOf === mask) return relief;
  const W = MASK_W, H = MASK_H, out = new Float32Array(W * H);
  const dl = distField(mask, v => v), ds = distField(mask, v => !v), up = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const lat = (80 - (y + 0.5) / H * 160) * Math.PI / 180, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W * 360 - 180) * Math.PI / 180, c = y * W + x;
      const px = cl * Math.sin(lon), py = sl, pz = cl * Math.cos(lon);
      if (mask[c]) {
        const d = dl[c];
        // A warp bends the belts so they wander like real ranges.
        const wx = fbm3(px * 3 + 7, py * 3, pz * 3, 3) * 0.35, wy = fbm3(px * 3, py * 3 + 7, pz * 3, 3) * 0.35;
        const qx = px + wx, qy = py + wy, qz = pz - wx;
        // Lowlands: a gentle rise inland with low rolling hills.
        let hh = 12 + 110 * (1 - Math.exp(-d / 10)) + 80 * Math.pow(0.5 + 0.5 * fbm3(px * 14, py * 14, pz * 14, 3), 2) * Math.min(1, d / 3);
        // Belts: soft swells where a noise field crosses zero.
        const b1 = 1 - Math.abs(fbm3(qx * 4.5, qy * 4.5, qz * 4.5, 3));
        const b2 = 1 - Math.abs(fbm3(qx * 7 + 3, qy * 7 - 2, qz * 7 + 9, 3));
        // Only some lands carry ranges; a slow field turns them on.
        const on = smooth(-0.2, 0.3, fbm3(px * 2.2 - 4, py * 2.2 + 1, pz * 2.2 + 6, 2));
        const belt = Math.max(Math.pow(smooth(0.5, 1, b1), 2.5) * (0.3 + 0.7 * on), 0.6 * Math.pow(smooth(0.6, 1, b2), 3) * on);
        up[c] = belt * smooth(0, 6, d);
        out[c] = hh;
      } else {
        const d = ds[c];
        out[c] = -40 - 30 * smooth(0, 2, d) - 320 * smooth(2, 14, d) + 25 * fbm3(px * 8, py * 8, pz * 8, 2);
      }
    }
  }
  // A blur rounds the belts; the uplift adds up to about 1000 m.
  const soft = blurWrap(blurWrap(up, 3), 3);
  for (let c = 0; c < W * H; c++) if (mask[c]) out[c] = Math.min(out[c] + 1000 * soft[c], H_MAX - 80);
  reliefOf = mask; relief = out;
  return out;
}

// A separable box blur of radius r, repeated; edges clamp.
function blur(a, r, passes) {
  let src = a;
  const t = new Float32Array(N * N), w = 2 * r + 1;
  for (let p = 0; p < passes; p++) {
    const dst = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += src[y * N + clamp(x + k, 0, N - 1)];
      t[y * N + x] = s / w;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += t[clamp(y + k, 0, N - 1) * N + x];
      dst[y * N + x] = s / w;
    }
    src = dst;
  }
  return src;
}

// The planet's height at a unit direction, in metres. Mirrors the globe shader.
const fr = x => x - Math.floor(x);
function hash3(x, y, z) {
  x = fr(x * 0.1031); y = fr(y * 0.1031); z = fr(z * 0.1031);
  const t = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  x += t; y += t; z += t;
  return fr((x + y) * z);
}
const m = (a, b, t) => a + (b - a) * t;
function vnoise3(px, py, pz) {
  const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
  let fx = px - ix, fy = py - iy, fz = pz - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = m(m(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx), m(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx), fy);
  const b = m(m(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx), m(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx), fy);
  return m(a, b, fz);
}
function planetFbm(x, y, z) {
  let s = 0, a = 0.5;
  for (let k = 0; k < 5; k++) { s += a * vnoise3(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 1.7; z = z * 2.03 + 1.7; a *= 0.5; }
  return s;
}
// A planet seed shifts every noise lookup by a fixed offset; seed 0 is the first planet.
// o[3] moves the coast level, so about 28 percent of each new planet is land.
const offs = new Map(), NO_OFF = [0, 0, 0, 0.56], LAND = 0.28;
export function planetOff(seed = 0) {
  if (!seed) return NO_OFF;
  let o = offs.get(seed);
  if (o) return o;
  const r = mulberry(seed);
  o = [r() * 400 - 200, r() * 400 - 200, r() * 400 - 200, 0.56];
  // A coarse lon and lat grid, weighted by area, finds the level.
  const vs = [], ws = [];
  for (let j = 0; j < 32; j++) {
    const lat = (0.5 - (j + 0.5) / 32) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < 64; i++) {
      const lon = ((i + 0.5) / 64 - 0.5) * 2 * Math.PI, x = cl * Math.sin(lon), z = cl * Math.cos(lon);
      vs.push(planetFbm(x * 2.1 + 4 + o[0], y * 2.1 + 4 + o[1], z * 2.1 + 4 + o[2])); ws.push(cl);
    }
  }
  const idx = vs.map((_, k) => k).sort((a, b) => vs[b] - vs[a]), tot = ws.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (const k of idx) { acc += ws[k]; if (acc >= LAND * tot) { o[3] = vs[k]; break; } }
  offs.set(seed, o);
  return o;
}
export function planetH(x, y, z, seed = 0) {
  const o = planetOff(seed);
  return (planetFbm(x * 2.1 + 4 + o[0], y * 2.1 + 4 + o[1], z * 2.1 + 4 + o[2]) - o[3]) * 3600;
}

/* ---------- map-scale detail, fixed to the planet ---------- */
// Neighbouring sheets agree, because detail reads the planet point, not the sheet cell.
// The globe shader mirrors these functions; change both together.
// DS scales the 3D noise to the old 2D noise's spread.
export const DS = 0.8;
// One corner's gradient dot, as in noise3; the hash runs in 32-bit integers.
function gdot(i, j, k, a, b, c) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = (h ^ (h >>> 16)) & 15;
  const u = h < 8 ? a : b, v = h < 4 ? b : h === 12 || h === 14 ? a : c;
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
}
// The same value as noise3, with no closures, for the sheet cut.
function noiseD(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const a = x - X, b = y - Y, c = z - Z;
  const u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10);
  const g000 = gdot(X, Y, Z, a, b, c), g100 = gdot(X + 1, Y, Z, a - 1, b, c);
  const g010 = gdot(X, Y + 1, Z, a, b - 1, c), g110 = gdot(X + 1, Y + 1, Z, a - 1, b - 1, c);
  const g001 = gdot(X, Y, Z + 1, a, b, c - 1), g101 = gdot(X + 1, Y, Z + 1, a - 1, b, c - 1);
  const g011 = gdot(X, Y + 1, Z + 1, a, b - 1, c - 1), g111 = gdot(X + 1, Y + 1, Z + 1, a - 1, b - 1, c - 1);
  const x00 = g000 + (g100 - g000) * u, x10 = g010 + (g110 - g010) * u, x01 = g001 + (g101 - g001) * u, x11 = g011 + (g111 - g011) * u;
  const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}
// Frequencies per radian: the old sheet scales over the patch's half-width.
export const K_MT = 3.1 / PATCH, K_LD = 14 / PATCH, K_SD = 10 / PATCH, K_RK = 7 / PATCH;
// Ridged 3D noise for mountain ranges, five octaves.
function ridged3(x, y, z) {
  let sum = 0, amp = 0.6, f = 1, w = 1;
  for (let o = 0; o < 5; o++) {
    let r = 1 - Math.abs(noiseD(x * f, y * f, z * f) * DS * 1.5);
    r *= r * w;
    w = clamp(r * 1.6, 0, 1);
    sum += r * amp; amp *= 0.5; f *= 2.03;
  }
  return sum;
}
// A normalised 3D fbm with a lacunarity and a gain.
function fbmD(x, y, z, oct, lac = 2, gain = 0.5) {
  let sum = 0, amp = 1, f = 1, norm = 0;
  for (let o = 0; o < oct; o++) { sum += noiseD(x * f, y * f, z * f) * DS * amp; norm += amp; amp *= gain; f *= lac; }
  return sum / norm;
}
// The map height at a planet point over its base height, in metres.
export function planetDetail(x, y, z, base, seed = 0) {
  const o = planetOff(seed);
  let m;
  if (base > 0) {
    const mount = Math.min(1.2, ridged3(x * K_MT + 7 + o[1], y * K_MT - 2 + o[2], z * K_MT + 3 + o[0]));
    m = base + 900 * Math.pow(mount, 1.5) * smooth(0, 600, base) + 240 * fbmD(x * K_LD + 11.3 + o[2], y * K_LD - 4.1 + o[0], z * K_LD + 2.7 + o[1], 4) * smooth(0, 80, base);
    // Detail must not flip the coast.
    m = Math.max(m, base * 0.15);
  } else {
    m = base + 80 * fbmD(x * K_SD + 5 + o[0], y * K_SD + 1 + o[2], z * K_SD - 3 + o[1], 3) * smooth(0, 80, -base);
    m = Math.min(m, base * 0.15);
  }
  return clamp(m, H_MIN, H_MAX);
}
// The planet's map height on a lon and lat grid, W by H, in the planet's frame.
// Row 0 is the north edge; texel centres sit half a texel in. The globe samples it.
export function bakePlanet(W, H, seed = 0) {
  const out = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const lat = (0.5 - (j + 0.5) / H) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W - 0.5) * 2 * Math.PI, x = cl * Math.sin(lon), z = cl * Math.cos(lon);
      out[j * W + i] = planetDetail(x, y, z, planetH(x, y, z, seed), seed);
    }
  }
  return out;
}
// The rock grain at a planet point.
export const planetRock = (x, y, z, seed = 0) => { const o = planetOff(seed); return 0.62 + 0.8 * (0.5 + fbmD(x * K_RK + 11 + o[0], y * K_RK - 4 + o[1], z * K_RK + 6 + o[2], 4, 2.1, 0.55)); };

/* ---------- stored sheets ---------- */
// The planet keeps each sheet the user made or edited.
// A stored sheet: { id, world (column-major 3x3), cen, h (Float32), rock (Uint8), sea }.
// Its weight eases in over its last 6 percent, as the sheet melts into the globe.
export const KEEP_FEATHER = 0.06 * N;
// A new front this close to a stored sheet's middle takes that sheet back whole.
export const REUSE_ANG = 6 * 2 * PATCH / N;
// The angle from a sheet's middle to its corner is about 0.78 rad.
const COS_REACH = Math.cos(0.79), COS_PAIR = Math.cos(1.6);
// Rock grain packs into one byte, 0.5 to 1.5.
export const packRock = r => { const o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = clamp(Math.round((r[i] - 0.5) * 255), 0, 255); return o; };
export const unpackRock = q => { const o = new Float32Array(q.length); for (let i = 0; i < q.length; i++) o[i] = 0.5 + q[i] / 255; return o; };
// The planet direction of a sheet's middle: the third column of its frame.
export const cenOf = w => [w[6], w[7], w[8]];
// Samples a stored sheet at a planet point. Returns its weight, 0 outside.
// o[0] takes the height and o[1] the rock grain.
export function sampleStored(e, x, y, z, o) {
  const c = e.cen;
  if (c[0] * x + c[1] * y + c[2] * z < COS_REACH) return 0;
  const w = e.world, lx = w[0] * x + w[1] * y + w[2] * z, ly = w[3] * x + w[4] * y + w[5] * z, lz = w[6] * x + w[7] * y + w[8] * z;
  if (lz <= 0) return 0;
  const cx = (Math.atan2(lx, lz) / PATCH * 0.5 + 0.5) * N - 0.5, cy = (-Math.asin(clamp(ly, -1, 1)) / PATCH * 0.5 + 0.5) * N - 0.5;
  const ed = Math.min(cx + 0.5, N - 0.5 - cx, cy + 0.5, N - 0.5 - cy);
  if (ed <= 0) return 0;
  const fx0 = clamp(cx, 0, N - 1.001), fy0 = clamp(cy, 0, N - 1.001), i = Math.floor(fx0), j = Math.floor(fy0), fx = fx0 - i, fy = fy0 - j, k = j * N + i;
  const h = e.h, a = h[k] + (h[k + 1] - h[k]) * fx, b = h[k + N] + (h[k + N + 1] - h[k + N]) * fx;
  o[0] = a + (b - a) * fy;
  o[1] = e.rock ? 0.5 + e.rock[k] / 255 : 1;
  return smooth(0, KEEP_FEATHER, ed);
}
// The stored sheet whose middle lies within REUSE_ANG of a frame's middle, or null.
export function findReuse(list, w) {
  const c = cenOf(w), lim = Math.cos(REUSE_ANG);
  let best = null, bd = lim;
  for (const e of list) { const d = e.cen[0] * c[0] + e.cen[1] * c[1] + e.cen[2] * c[2]; if (d >= bd) { bd = d; best = e; } }
  return best;
}
// The stored sheets that may overlap a sheet with frame w.
export const nearStored = (list, w) => { const c = cenOf(w); return (list || []).filter(e => e.cen[0] * c[0] + e.cen[1] * c[1] + e.cen[2] * c[2] > COS_PAIR); };
// Rows j0 to j1 of the planet grid: the base heights with the stored sheets laid over, oldest first.
export function stampPlanet(base, out, W, H, list, j0, j1) {
  const o = [0, 0];
  for (let j = j0; j <= j1; j++) {
    const lat = (0.5 - (j + 0.5) / H) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W - 0.5) * 2 * Math.PI, x = cl * Math.sin(lon), z = cl * Math.cos(lon), c = j * W + i;
      let v = base[c];
      for (const e of list) { const k = sampleStored(e, x, y, z, o); if (k > 0) v += (o[0] - v) * k; }
      out[c] = v;
    }
  }
}
// The planet grid's rows that a sheet with frame w can touch, as [j0, j1].
export function rowsOf(w, H) {
  const lat = Math.asin(clamp(w[7], -1, 1));
  const j0 = Math.floor((0.5 - (lat + 0.8) / Math.PI) * H - 0.5), j1 = Math.ceil((0.5 - (lat - 0.8) / Math.PI) * H - 0.5);
  return [clamp(j0, 0, H - 1), clamp(j1, 0, H - 1)];
}
// Float to half float, round to nearest, for a grid the GPU takes as is.
export function halfOf(a) {
  const f = new Float32Array(1), u = new Uint32Array(f.buffer), o = new Uint16Array(a.length);
  for (let i = 0; i < a.length; i++) {
    f[0] = a[i];
    const x = u[0], s = (x >>> 16) & 0x8000;
    let e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
    if (e <= 0) { o[i] = s; continue; }
    if (e >= 31) { o[i] = s | 0x7c00; continue; }
    m += 0x1000;
    if (m & 0x800000) { m = 0; e++; }
    o[i] = s | (e << 10) | (m >>> 13);
  }
  return o;
}

export function makeTerrain() {
  const h = new Float32Array(N * N);
  // wet: 0 dry; 1 to 255 the water reached here, 255 long ago.
  const wet = new Uint8Array(N * N);
  // The rock: a fixed grain that makes brushed hills uneven.
  const rock = new Float32Array(N * N);
  // Dirty boxes for the upload: [x0, y0, x1, y1], inclusive.
  const dirtyH = [N, N, -1, -1], dirtyW = [N, N, -1, -1];
  let front = [], ramp = new Set(), seed = 1;
  // The sea surface in metres; the sea floods the cells below it.
  let sea = 0, strikes = 0;
  // fit: the sheet's edge matches the planet, so it melts into the globe's own land.
  let fit = false;

  const mark = (d, x0, y0, x1, y1) => {
    d[0] = Math.min(d[0], x0); d[1] = Math.min(d[1], y0);
    d[2] = Math.max(d[2], x1); d[3] = Math.max(d[3], y1);
  };
  const take = d => { const r = d[2] < d[0] ? null : d.slice(); d[0] = d[1] = N; d[2] = d[3] = -1; return r; };

  /* ---------- land kinds ---------- */
  // Fills h and rock for the continent, archipelago and blank kinds.
  function fillKind(kind, rand, g) {
    const { n1, n2, n4, fbm, ridged } = g;
    const TAU = Math.PI * 2;
    // The island chain: centres, radii, stretch, height and shelf width.
    let isl = [];
    let cont = null;
    if (kind === 'continent') {
      const r0 = 0.55 + rand() * 0.15;
      // One or two peninsulas stretch the outline along an angle.
      const caps = Array.from({ length: 1 + Math.floor(rand() * 2) }, () => ({ a: rand() * TAU - Math.PI, w: 0.22 + rand() * 0.15, k: 0.28 + rand() * 0.22 }));
      // One or two mountain spines run through the centre.
      const spines = Array.from({ length: 1 + Math.floor(rand() * 2) }, (_, i) => ({ a: rand() * Math.PI, o: i ? (rand() - 0.5) * 0.7 : (rand() - 0.5) * 0.2, w: 0.13 + rand() * 0.06, p: 0.8 + rand() * 0.4 }));
      cont = { r0, caps, spines };
    } else if (kind === 'archipelago') {
      const K = 5 + Math.floor(rand() * 5);
      const a0 = rand() * TAU, dx = Math.cos(a0), dy = Math.sin(a0);
      const len = 1.25 + rand() * 0.3, bow = (rand() - 0.5) * 0.9;
      const ox = (rand() - 0.5) * 0.2, oy = (rand() - 0.5) * 0.2;
      for (let k = 0; k < K; k++) {
        const t = (k + 0.5 + (rand() - 0.5) * 0.5) / K, q = (t - 0.5) * len, arc = bow * (1 - (2 * t - 1) ** 2);
        const jit = (rand() - 0.5) * 0.12;
        isl.push({
          x: ox + dx * q - dy * (arc + jit), y: oy + dy * q + dx * (arc + jit),
          r: 0.07 + 0.17 * rand() ** 1.6, st: 1 + rand() * 0.6, sa: rand() * Math.PI,
          hi: 60 + rand() * 180, sm: 1.9 + rand() * 1.6,
        });
      }
      // The three largest islands carry a peak.
      [...isl].sort((a, b) => b.r - a.r).slice(0, 3).forEach(o => { o.hi = 500 + rand() * 600; o.pk = true; });
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = i / N * 2 - 1, v = j / N * 2 - 1, c = j * N + i;
        rock[c] = 0.62 + 0.8 * (0.5 + fbm(n4, u * 7 + 11, v * 7 - 4, 4, 2.1, 0.55));
        let m;
        if (kind === 'blank') {
          // An even sea floor with a soft swell and a few deep troughs.
          const sw = clamp(fbm(n4, u * 3 + 2, v * 3 - 1, 4) * 2.4, -1, 1);
          const tr = smooth(0.1, 0.32, -fbm(n2, u * 1.4 + 5, v * 1.4 + 9, 3));
          m = -180 + 40 * sw - 140 * tr;
        } else if (kind === 'continent') {
          const wx = fbm(n1, u * 1.6 + 3.1, v * 1.6 + 1.7, 4) * 0.5;
          const wy = fbm(n1, u * 1.6 - 5.2, v * 1.6 + 8.3, 4) * 0.5;
          const px = u + wx * 0.6, py = v + wy * 0.6, r = Math.hypot(px, py), th = Math.atan2(py, px);
          // The radius grows toward each peninsula.
          let R = cont.r0;
          for (const k of cont.caps) { let d = Math.abs(th - k.a) % TAU; if (d > Math.PI) d = TAU - d; R += k.k * Math.exp(-((d / k.w) ** 2)); }
          const shape = R - r + fbm(n2, u * 2.4 + wx, v * 2.4 + wy, 5) * 0.3;
          if (shape > 0) {
            const inland = smooth(0, 0.45, shape);
            // A band mask around each spine line lifts the ranges.
            let band = 0;
            for (const sp of cont.spines) {
              const perp = -(px + wx * 0.4) * Math.sin(sp.a) + (py + wy * 0.4) * Math.cos(sp.a) - sp.o;
              band = Math.max(band, Math.exp(-((perp / sp.w) ** 2)) * sp.p);
            }
            const mount = ridged(u * 1.9 + wx * 0.8, v * 1.9 + wy * 0.8) * inland * Math.min(1, band);
            m = 30 + 260 * Math.pow(Math.min(1, shape), 1.3) + 140 * smooth(0, 0.5, shape) * (0.5 + fbm(n4, u * 5, v * 5, 4)) +
              1250 * Math.pow(mount, 1.5) + 50 * fbm(n4, u * 9, v * 9, 3) * inland;
            m *= smooth(0, 0.03, shape);
          } else {
            // The shelf falls gently, then the slope drops away from the coast.
            const sd = -shape;
            m = -60 * Math.min(1, sd / 0.12) - 360 * smooth(0.1, 0.5, sd) + 15 * fbm(n4, u * 6, v * 6, 3);
          }
        } else {
          const wx = fbm(n1, u * 1.8 + 3.1, v * 1.8 + 1.7, 4) * 0.35;
          const wy = fbm(n1, u * 1.8 - 5.2, v * 1.8 + 8.3, 4) * 0.35;
          const px = u + wx, py = v + wy, nz = fbm(n2, u * 3 + wx, v * 3 + wy, 5) * 0.3;
          let best = -9, xmin = 99, hi = 0, pk = false;
          for (const o of isl) {
            const dx = px - o.x, dy = py - o.y, ca = Math.cos(o.sa), sa = Math.sin(o.sa);
            const d = Math.hypot((dx * ca + dy * sa) / o.st, -dx * sa + dy * ca) / o.r;
            const sh = 1 - d + nz;
            if (sh > best) { best = sh; hi = o.hi; pk = !!o.pk; }
            xmin = Math.min(xmin, (d - 1) / (o.sm - 1));
          }
          if (best > 0) {
            const mt = pk ? 0.7 + 0.6 * ridged(u * 2.4 + wx, v * 2.4 + wy) : 1;
            m = hi * mt * Math.pow(Math.min(1, best), 1.25) + 25 * fbm(n4, u * 9, v * 9, 3) * smooth(0, 0.3, best);
            m *= smooth(0, 0.03, best);
          } else {
            m = -60 * Math.min(1, Math.max(0, xmin)) - 340 * smooth(1, 3.4, xmin) + 15 * fbm(n4, u * 6, v * 6, 3);
          }
        }
        h[c] = clamp(m, H_MIN, H_MAX);
      }
    }
  }

  // Fills h and rock from the Strangereal mask around Osea.
  function fillStrange(mask, g) {
    const { n2, n4, fbm, ridged } = g;
    const f = new Float32Array(N * N), r = new Float32Array(N * N), D = 180 / Math.PI;
    const rel = eggRelief(mask);
    const at = (a, x, y) => a[clamp(y, 0, MASK_H - 1) * MASK_W + ((x % MASK_W) + MASK_W) % MASK_W];
    const m = (x, y) => at(mask, x, y), q = (x, y) => at(rel, x, y);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = i / N * 2 - 1, v = j / N * 2 - 1;
        const lon = EGG_LON0 + u * PATCH * D, lat = EGG_LAT0 - v * PATCH * D;
        // Texel centres sit half a pixel in, as on the GPU.
        const x = (lon + 180) / 360 * MASK_W - 0.5, y = (80 - lat) / 160 * MASK_H - 0.5;
        const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
        const a = m(x0, y0) + (m(x0 + 1, y0) - m(x0, y0)) * fx, b = m(x0, y0 + 1) + (m(x0 + 1, y0 + 1) - m(x0, y0 + 1)) * fx;
        f[j * N + i] = a + (b - a) * fy;
        const ra = q(x0, y0) + (q(x0 + 1, y0) - q(x0, y0)) * fx, rb = q(x0, y0 + 1) + (q(x0 + 1, y0 + 1) - q(x0, y0 + 1)) * fx;
        r[j * N + i] = ra + (rb - ra) * fy;
      }
    }
    // A soft coast from a blurred mask; a wide blur measures the way inland.
    const soft = blur(f, 3, 3), wide = blur(f, 14, 2);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = i / N * 2 - 1, v = j / N * 2 - 1, c = j * N + i;
        rock[c] = 0.62 + 0.8 * (0.5 + fbm(n4, u * 7 + 11, v * 7 - 4, 4, 2.1, 0.55));
        // The warp gives the coast a natural edge.
        const shape = (soft[c] - 0.5) * 2 + fbm(n2, u * 5 + 2, v * 5 - 3, 4) * 0.3;
        let hh;
        if (shape > 0) {
          // The world relief gives the lowland and a soft range envelope.
          const inl = clamp((wide[c] - 0.5) * 2, 0, 1), base = Math.max(r[c], 15);
          const env = smooth(120, 1100, base), low = Math.min(base, 120 + 60 * env);
          // Inside the envelope, ridged noise makes the peaks and valleys.
          const rg = ridged(u * 2.6 + 1.3, v * 2.6 - 0.7);
          hh = low + 35 * fbm(n4, u * 6, v * 6, 4) * (0.4 + inl) +
            env * (180 + 1150 * rg * rg + 90 * fbm(n4, u * 9, v * 9, 3));
          hh *= smooth(0, 0.15, shape);
        } else {
          // The shelf falls to -60 m near the coast, then the floor drops.
          const far = clamp((0.5 - wide[c]) * 2, 0, 1);
          hh = -60 * Math.min(1, -shape / 0.3) - 340 * smooth(0.05, 0.9, far) + 15 * fbm(n4, u * 6, v * 6, 3);
        }
        h[c] = clamp(hh, H_MIN, H_MAX);
      }
    }
  }

  // The sheet cut from the planet: its far-land noise, plus map-scale detail.
  // All noise reads the planet point, so two sheets agree where they overlap.
  function fillWorld(w, ps = 0) {
    for (let j = 0; j < N; j++) {
      const v = (j + 0.5) / N * 2 - 1, lat = -v * PATCH, cl = Math.cos(lat), yl = Math.sin(lat);
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N * 2 - 1, lon = u * PATCH, c = j * N + i;
        const xl = cl * Math.sin(lon), zl = cl * Math.cos(lon);
        // The world matrix is column-major; it turns the sheet's frame into the planet's.
        const x = w[0] * xl + w[3] * yl + w[6] * zl, y = w[1] * xl + w[4] * yl + w[7] * zl, z = w[2] * xl + w[5] * yl + w[8] * zl;
        rock[c] = planetRock(x, y, z, ps);
        h[c] = planetDetail(x, y, z, planetH(x, y, z, ps), ps);
      }
    }
  }
  // The planet point of a cell centre in frame w.
  const pointOf = (w, i, j, p) => {
    const v = (j + 0.5) / N * 2 - 1, u = (i + 0.5) / N * 2 - 1, lat = -v * PATCH, lon = u * PATCH, cl = Math.cos(lat);
    const xl = cl * Math.sin(lon), yl = Math.sin(lat), zl = cl * Math.cos(lon);
    p[0] = w[0] * xl + w[3] * yl + w[6] * zl; p[1] = w[1] * xl + w[4] * yl + w[7] * zl; p[2] = w[2] * xl + w[5] * yl + w[8] * zl;
  };
  // Lays stored sheets over a cut sheet, oldest first, each feathered at its own edge.
  // It runs after the drain, so a stored pit keeps its water.
  function overlayStored(w, list) {
    list = nearStored(list, w);
    if (!list.length) return;
    const p = [0, 0, 0], o = [0, 0];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      pointOf(w, i, j, p);
      const c = j * N + i;
      for (const e of list) {
        const k = sampleStored(e, p[0], p[1], p[2], o);
        if (k > 0) { h[c] += (o[0] - h[c]) * k; rock[c] += (o[1] - rock[c]) * k; }
      }
    }
  }
  // Eases a made land's outer band into the planet, so it sits in its ocean.
  // The band is the outer 12 percent of the sheet; the outer 4 percent is the planet itself.
  // The target is the planet, with any stored sheet there laid over it.
  function blendPlanet(pl) {
    const w = pl.world, ps = pl.seed || 0, list = nearStored(pl.stored, w);
    const B0 = 0.04 * N, B1 = 0.12 * N, S = 2, M = N / S + 1, WARP = 9;
    // The planet runs on every second cell only, in the band; a bilinear read fills the rest.
    const ph = new Float32Array(M * M), pr = new Float32Array(M * M), p = [0, 0, 0], o = [0, 0];
    for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
      const i = Math.min(a * S, N - 1), j = Math.min(b * S, N - 1);
      if (Math.min(i, j, N - 1 - i, N - 1 - j) > B1 + WARP + S) continue;
      pointOf(w, i, j, p);
      let hv = planetDetail(p[0], p[1], p[2], planetH(p[0], p[1], p[2], ps), ps), rv = planetRock(p[0], p[1], p[2], ps);
      for (const e of list) { const k = sampleStored(e, p[0], p[1], p[2], o); if (k > 0) { hv += (o[0] - hv) * k; rv += (o[1] - rv) * k; } }
      ph[b * M + a] = hv; pr[b * M + a] = rv;
    }
    const at2 = (g, x, y) => {
      const a = Math.min(Math.floor(x), M - 2), b = Math.min(Math.floor(y), M - 2), fx = x - a, fy = y - b, k = b * M + a;
      const u = g[k] + (g[k + 1] - g[k]) * fx, v = g[k + M] + (g[k + M + 1] - g[k + M]) * fx;
      return u + (v - u) * fy;
    };
    // t is 1 at the edge and 0 inside; a slow noise makes the band's inner line ragged.
    const t = new Float32Array(N * N), hb = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = j * N + i, e = Math.min(i, j, N - 1 - i, N - 1 - j);
      hb[c] = h[c];
      if (e > B1 + WARP) continue;
      const tt = 1 - smooth(B0, B1, e + WARP * noiseD(i / 37 + 0.5, j / 37 + 0.5, 3.7 + ps % 97) * 1.4);
      if (tt <= 0) continue;
      t[c] = tt;
      const x = Math.min(i / S, M - 1), y = Math.min(j / S, M - 1);
      hb[c] = h[c] + (at2(ph, x, y) - h[c]) * tt;
      rock[c] += (at2(pr, x, y) - rock[c]) * tt;
    }
    // Coast rule: in the band a cell takes the sign of the smoothed field, so no slivers form.
    const sm = blur(hb, 3, 1);
    for (let c = 0; c < N * N; c++) {
      const tt = t[c];
      if (tt <= 0) { continue; }
      const v = hb[c], s0 = sm[c], f = s0 > 0 ? Math.max(v, s0 * 0.15) : Math.min(v, s0 * 0.15);
      const k = smooth(0, 0.15, tt) * (1 - smooth(0.85, 1, tt));
      h[c] = clamp(v + (f - v) * k, H_MIN, H_MAX);
    }
  }

  /* ---------- a new land ---------- */
  // A coast runs across the sheet; hills rise to one side, the sea lies on the other.
  // Other kinds: a continent, an island chain, or open sea.
  // The hidden kind 'strangereal' needs the land mask: one byte a pixel, 1 is land.
  function generate(s = (Math.random() * 1e9) | 0, kind = 'coast', mask = null, opts = null) {
    seed = s;
    if (!KINDS.includes(kind) && !(kind === 'strangereal' && mask) && !(kind === 'world' && opts?.world)) kind = 'coast';
    const rand = mulberry(s);
    const n1 = makeNoise(rand), n2 = makeNoise(rand), n3 = makeNoise(rand), n4 = makeNoise(rand);
    const fbm = (nz, x, y, oct, lac = 2, gain = 0.5) => {
      let sum = 0, amp = 1, f = 1, norm = 0;
      for (let o = 0; o < oct; o++) { sum += nz(x * f, y * f) * amp; norm += amp; amp *= gain; f *= lac; }
      return sum / norm;
    };
    const ridged = (x, y) => {
      let sum = 0, amp = 0.6, f = 1, w = 1;
      for (let o = 0; o < 5; o++) {
        let r = 1 - Math.abs(n3(x * f, y * f) * 1.5);
        r *= r * w;
        w = clamp(r * 1.6, 0, 1);
        sum += r * amp; amp *= 0.5; f *= 2.03;
      }
      return sum;
    };
    if (kind === 'strangereal') fillStrange(mask, { n2, n4, fbm, ridged });
    else if (kind === 'world') fillWorld(opts.world, opts.pseed || 0);
    else if (kind !== 'coast') fillKind(kind, rand, { n1, n2, n4, fbm, ridged });
    else {
      // The coast's direction and the land's side change with each seed.
      const ang = rand() * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      const off = 0.08 + rand() * 0.12;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const u = i / N * 2 - 1, v = j / N * 2 - 1;
          // A warp bends the coast into bays and capes.
          const wx = fbm(n1, u * 1.6 + 3.1, v * 1.6 + 1.7, 4) * 0.55;
          const wy = fbm(n1, u * 1.6 - 5.2, v * 1.6 + 8.3, 4) * 0.55;
          const a = (u + wx) * ca + (v + wy) * sa;
          // shape > 0 is land; it rises inland.
          let shape = off - a * 0.62 + fbm(n2, u * 2.4 + wx, v * 2.4 + wy, 5) * 0.42;
          const inland = smooth(0.0, 0.7, shape);
          const mount = ridged(u * 1.9 + wx * 0.8, v * 1.9 + wy * 0.8) * inland;
          let m;
          if (shape > 0) {
            // Lowlands stay flat; hills and ridges rise inland.
            m = 520 * Math.pow(shape, 1.45) + 900 * mount * mount + 60 * fbm(n4, u * 9, v * 9, 3) * inland;
          } else {
            // The sea floor falls gently, then steeply past the shelf.
            m = -60 * Math.min(1, -shape * 6) - 380 * Math.pow(Math.max(0, -shape - 0.08), 1.2) + 20 * fbm(n4, u * 6, v * 6, 3);
          }
          h[j * N + i] = clamp(m, H_MIN, H_MAX);
          rock[j * N + i] = 0.62 + 0.8 * (0.5 + fbm(n4, u * 7 + 11, v * 7 - 4, 4, 2.1, 0.55));
        }
      }
    }
    // A made land off the egg eases into the planet round it.
    if (opts?.planet && kind !== 'world' && kind !== 'strangereal') blendPlanet(opts.planet);
    fit = kind === 'world' || (!!opts?.planet && kind !== 'strangereal');
    // Noise leaves pits everywhere; a real land drains, bar its large basins.
    drain(h, N);
    // Stored sheets lie over a cut after the drain, so their pits keep their water.
    if (kind === 'world' && opts.stored?.length) overlayStored(opts.world, opts.stored);
    floodAll();
    mark(dirtyH, 0, 0, N - 1, N - 1);
    mark(dirtyW, 0, 0, N - 1, N - 1);
  }

  /* ---------- the sea ---------- */
  // The open sea starts at the sheet's edges.
  // Water spreads through cells below zero; it marks the shore cells next to it.
  function floodAll() {
    wet.fill(0);
    front = [];
    ramp.clear();
    const q = [];
    const seedCell = c => { if (!wet[c] && h[c] < sea) { wet[c] = 255; q.push(c); } };
    for (let i = 0; i < N; i++) { seedCell(i); seedCell((N - 1) * N + i); seedCell(i * N); seedCell(i * N + N - 1); }
    for (let k = 0; k < q.length; k++) {
      const c = q[k], x = c % N, y = (c - x) / N;
      const nb = [x > 0 ? c - 1 : -1, x < N - 1 ? c + 1 : -1, y > 0 ? c - N : -1, y < N - 1 ? c + N : -1];
      for (const d of nb) {
        if (d < 0 || wet[d]) continue;
        wet[d] = 255;
        if (h[d] < sea) q.push(d);
      }
    }
  }

  // One layer of the flood: each front cell wets its four neighbours.
  // Returns the count of cells that the water reached.
  function floodStep() {
    if (!front.length) return 0;
    const next = [];
    let reached = 0, x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (const c of front) {
      if (!(h[c] < sea)) continue;
      const x = c % N, y = (c - x) / N;
      const nb = [x > 0 ? c - 1 : -1, x < N - 1 ? c + 1 : -1, y > 0 ? c - N : -1, y < N - 1 ? c + N : -1];
      for (const d of nb) {
        if (d < 0 || wet[d]) continue;
        wet[d] = 1;
        ramp.add(d);
        reached++;
        if (h[d] < sea) next.push(d);
        const dx = d % N, dy = (d - dx) / N;
        if (dx < x0) x0 = dx; if (dx > x1) x1 = dx; if (dy < y0) y0 = dy; if (dy > y1) y1 = dy;
      }
    }
    front = next;
    if (reached) mark(dirtyW, x0, y0, x1, y1);
    return reached;
  }

  // New water ages to full over about half a second.
  function age(dt) {
    if (!ramp.size) return;
    const add = Math.max(1, Math.round(dt * 420));
    let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (const c of ramp) {
      const v = Math.min(255, wet[c] + add);
      wet[c] = v;
      if (v >= 255) ramp.delete(c);
      const x = c % N, y = (c - x) / N;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    mark(dirtyW, x0, y0, x1, y1);
  }

  /* ---------- the brush ---------- */
  // Adds a Gaussian bump at (cx, cy) in cells: amount in metres at the centre.
  // Returns the change at the centre cell.
  function brush(cx, cy, sigma, amount) {
    const r = Math.ceil(sigma * 3);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(N - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(N - 1, Math.ceil(cy + r));
    if (x1 < x0 || y1 < y0) return 0;
    const k = -0.5 / (sigma * sigma);
    let crossed = 0;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, c = y * N + x;
        const g = Math.exp((dx * dx + dy * dy) * k);
        if (g < 0.002) continue;
        const old = h[c];
        // The rock grain shapes raised land; it digs evenly.
        const nv = clamp(old + amount * g * (amount > 0 ? rock[c] : 1), H_MIN, H_MAX);
        h[c] = nv;
        if ((old < sea) !== (nv < sea)) crossed++;
        // A cell that falls below the sea next to water joins the flood.
        if (nv < sea && wet[c] && !(old < sea)) front.push(c);
      }
    }
    mark(dirtyH, x0, y0, x1, y1);
    // Water already in the box spreads into the new low ground.
    if (amount < 0) {
      for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x++) {
        const c = y * N + x;
        if (h[c] < sea && wet[c] === 255 && edgeDry(c)) front.push(c);
      }
    }
    return crossed;
  }
  // Softens the land round (cx, cy): each cell moves toward its local mean.
  // k is the share of the way it moves at the centre, 0 to 1.
  const tmp = new Float32Array(N * N), tmp2 = new Float32Array(N * N);
  function soften(cx, cy, sigma, k) {
    const r = Math.ceil(sigma * 2.5), m = 3;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(N - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(N - 1, Math.ceil(cy + r));
    if (x1 < x0 || y1 < y0) return 0;
    const bx0 = Math.max(0, x0 - m), bx1 = Math.min(N - 1, x1 + m), by0 = Math.max(0, y0 - m), by1 = Math.min(N - 1, y1 + m);
    // A box blur of radius m, in two passes.
    for (let y = by0; y <= by1; y++) for (let x = x0; x <= x1; x++) {
      let s = 0, n = 0;
      for (let i = Math.max(0, x - m); i <= Math.min(N - 1, x + m); i++) { s += h[y * N + i]; n++; }
      tmp[y * N + x] = s / n;
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let s = 0, n = 0;
      for (let j = Math.max(by0, y - m); j <= Math.min(by1, y + m); j++) { s += tmp[j * N + x]; n++; }
      tmp2[y * N + x] = s / n;
    }
    const q = -0.5 / (sigma * sigma);
    let crossed = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = y * N + x, dx = x - cx, dy = y - cy;
      const g = Math.exp((dx * dx + dy * dy) * q);
      if (g < 0.01) continue;
      const old = h[c], nv = old + (tmp2[c] - old) * Math.min(1, k * g);
      h[c] = nv;
      if ((old < sea) !== (nv < sea)) crossed++;
      if (nv < sea && wet[c] && !(old < sea)) front.push(c);
    }
    mark(dirtyH, x0, y0, x1, y1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = y * N + x;
      if (h[c] < sea && wet[c] === 255 && edgeDry(c)) front.push(c);
    }
    return crossed;
  }

  /* ---------- the meteor ---------- */
  // Plans a crater at (cx, cy) with radius r in cells: the height offsets of its box.
  // Each offset adds to the land, so a crater in the sea leaves a seamount ring.
  function craterPlan(cx, cy, r) {
    const rand = mulberry(7919 + 104729 * ++strikes);
    const reach = Math.ceil(r * 2.5) + 2;
    const x0 = Math.max(0, Math.floor(cx - reach)), x1 = Math.min(N - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach)), y1 = Math.min(N - 1, Math.ceil(cy + reach));
    const w = x1 - x0 + 1, hh = y1 - y0 + 1;
    const off = new Float32Array(w * hh), base = new Float32Array(w * hh);
    // Bowl depth in metres: about 90 m at r = 10.
    const d = 9 * r;
    // Big craters (r over 14) get a flat floor and a central peak.
    const big = smooth(14, 18, r);
    // The rim wobbles with three lobes of 6 to 10 per turn.
    const lobes = [0, 1, 2].map(() => ({ k: 6 + Math.floor(rand() * 5), p: rand() * 6.283 }));
    // Ejecta rays: 7 to 11 thin streaks at random angles.
    const rays = Array.from({ length: 7 + Math.floor(rand() * 5) }, () => ({ a: rand() * 6.283, s: 0.5 + 0.5 * rand(), wd: 0.04 + 0.04 * rand() }));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
        const wob = 1 + 0.07 * Math.sin(lobes[0].k * th + lobes[0].p) + 0.05 * Math.sin(lobes[1].k * th + lobes[1].p) + 0.04 * Math.sin(lobes[2].k * th + lobes[2].p);
        const u = dist / (r * wob);
        let v = 0;
        if (u < 1) {
          const bowl = 1 - u * u;
          // The flat floor clips the bowl's depth.
          const prof = bowl + (Math.min(1, bowl * 1.8) - bowl) * big;
          v = -d * prof + 0.25 * d * u ** 6;
          // The central peak stands on the floor.
          v += big * 0.3 * d * Math.exp(-0.5 * (dist / (0.15 * r)) ** 2);
        } else {
          // The rim falls off over 0.6 r outside.
          v = 0.25 * d * Math.exp(-((((u - 1) * r * wob) / (0.6 * r)) ** 2));
          // Ejecta: rays out to 2.5 r, 4 m high, fading outward.
          if (dist < 2.5 * r) {
            let ray = 0;
            for (const q of rays) {
              let da = Math.abs(th - q.a) % 6.283;
              if (da > 3.1416) da = 6.283 - da;
              ray = Math.max(ray, q.s * Math.exp(-((da / q.wd) ** 2)));
            }
            v += 4 * ray * (1 - (dist - r) / (1.5 * r)) ** 1.5;
          }
        }
        const i = (y - y0) * w + x - x0;
        off[i] = v;
        base[i] = h[y * N + x];
      }
    }
    return { x0, y0, x1, y1, w, off, base };
  }
  // Sets the crater's box to its base heights plus k of the offsets, k 0 to 1.
  function craterApply(p, k) {
    for (let y = p.y0; y <= p.y1; y++) {
      for (let x = p.x0; x <= p.x1; x++) {
        const c = y * N + x, i = (y - p.y0) * p.w + x - p.x0;
        const old = h[c], nv = clamp(p.base[i] + p.off[i] * k, H_MIN, H_MAX);
        h[c] = nv;
        // A cell that falls below the sea next to water joins the flood.
        if (nv < sea && wet[c] && !(old < sea)) front.push(c);
      }
    }
    mark(dirtyH, p.x0, p.y0, p.x1, p.y1);
    // Water already in the box spreads into the new low ground.
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) {
      const c = y * N + x;
      if (h[c] < sea && wet[c] === 255 && edgeDry(c)) front.push(c);
    }
  }
  // One whole impact at once.
  function crater(cx, cy, r) { craterApply(craterPlan(cx, cy, r), 1); }

  // Moves the sea surface and floods again from the edges.
  function setSea(v, flood = true) {
    sea = v;
    if (flood) { floodAll(); mark(dirtyW, 0, 0, N - 1, N - 1); }
  }

  // True when a neighbour is low ground the water has not reached.
  function edgeDry(c) {
    const x = c % N, y = (c - x) / N;
    return (x > 0 && !wet[c - 1] && h[c - 1] < sea) || (x < N - 1 && !wet[c + 1] && h[c + 1] < sea) ||
      (y > 0 && !wet[c - N] && h[c - N] < sea) || (y < N - 1 && !wet[c + N] && h[c + N] < sea);
  }

  // Bilinear height at (x, y) in cells.
  function at(x, y) {
    x = clamp(x, 0, N - 1.001); y = clamp(y, 0, N - 1.001);
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, c = j * N + i;
    const a = h[c] + (h[c + 1] - h[c]) * fx, b = h[c + N] + (h[c + N + 1] - h[c + N]) * fx;
    return a + (b - a) * fy;
  }
  // The gradient in metres per cell, by central differences on the bilinear field.
  function grad(x, y) {
    const e = 1;
    return [(at(x + e, y) - at(x - e, y)) / (2 * e), (at(x, y + e) - at(x, y - e)) / (2 * e)];
  }
  // True when the water has reached this spot.
  function wetAt(x, y) {
    const i = clamp(Math.round(x), 0, N - 1), j = clamp(Math.round(y), 0, N - 1);
    return wet[j * N + i] > 0;
  }

  // The whole grid changed; flood says the sea must find its place again.
  function refresh(flood = false) {
    mark(dirtyH, 0, 0, N - 1, N - 1);
    if (flood) { floodAll(); mark(dirtyW, 0, 0, N - 1, N - 1); }
  }

  return {
    h, wet, generate, floodStep, age, brush, soften, at, grad, wetAt, refresh,
    craterPlan, craterApply, crater, setSea,
    // Marks a box of heights changed by another module, such as lava.
    touchH: (x0, y0, x1, y1) => mark(dirtyH, x0, y0, x1, y1),
    get sea() { return sea; },
    takeDirtyH: () => take(dirtyH), takeDirtyW: () => take(dirtyW),
    get flooding() { return front.length > 0 || ramp.size > 0; },
    get frontSize() { return front.length; },
    get seed() { return seed; },
    get fit() { return fit; },
    rock,
    // Takes a sheet cut elsewhere: the arrays of a world generate. Marks it all dirty.
    adopt(f) {
      h.set(f.h); wet.set(f.wet); rock.set(f.rock);
      front = []; ramp.clear(); sea = 0; fit = true;
      if (f.seed !== undefined) seed = f.seed;
      mark(dirtyH, 0, 0, N - 1, N - 1);
      mark(dirtyW, 0, 0, N - 1, N - 1);
    },
  };
}

/* ---------- the globe's geometry ---------- */
// Pure maths, so the page, the worker and the tests share it.
const wrapA = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// The turn as a column-major 3x3: yaw about the axis, then pitch, then a small roll.
export function turnMat(yaw, pitch, roll = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch);
  const m = [c, 0, -s, s * sb, cb, c * sb, s * cb, -sb, c * cb];
  if (!roll) return m;
  const cr = Math.cos(roll), sr = Math.sin(roll);
  for (let i = 0; i < 3; i++) { const a = m[i], b = m[3 + i]; m[i] = cr * a + sr * b; m[3 + i] = -sr * a + cr * b; }
  return m;
}
// The screen point of a direction P in the sheet's frame, for a turn and a disc. z > 0 faces us.
export function globePoint(P, yaw, pitch, r, cx, cy, roll = 0) {
  const m = turnMat(yaw, pitch, roll);
  const n = [0, 1, 2].map(i => m[i * 3] * P[0] + m[i * 3 + 1] * P[1] + m[i * 3 + 2] * P[2]);
  return [cx + r * n[0], cy - r * n[1], n[2]];
}
// The yaw and pitch that put P under the stage point (x, y), for a fixed roll.
// Past the limb it aims at the limb. The maths is exact: yaw comes from the x equation,
// pitch from the y and z pair, and the nearer of two roots wins.
export function solveTurn(P, x, y, r, cx, cy, yaw0 = 0, pitch0 = 0, roll = 0) {
  let qx = (x - cx) / r, qy = (y - cy) / r;
  const d = Math.hypot(qx, qy);
  if (d > 0.999) { qx *= 0.999 / d; qy *= 0.999 / d; }
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const mx = qx, my = -qy, mz = Math.sqrt(Math.max(0, 1 - mx * mx - my * my));
  const nx = cr * mx - sr * my, ny = sr * mx + cr * my, nz = mz;
  const rho = Math.max(Math.hypot(P[0], P[2]), 1e-9), psi = Math.atan2(P[0], P[2]);
  const a = Math.asin(Math.max(-1, Math.min(1, nx / rho)));
  let best = [yaw0, pitch0], bestCost = Infinity;
  for (const yaw of [psi - a, psi - Math.PI + a]) {
    const Qz = Math.sin(yaw) * P[0] + Math.cos(yaw) * P[2];
    const pitch = wrapA(Math.atan2(Qz, P[1]) - Math.atan2(nz, ny));
    const cost = Math.abs(wrapA(yaw - yaw0)) + Math.abs(pitch - pitch0) + (Math.abs(pitch) > 1.3 ? 10 + Math.abs(pitch) : 0);
    if (cost < bestCost) { bestCost = cost; best = [yaw, pitch]; }
  }
  best[1] = Math.max(-1.3, Math.min(1.3, best[1]));
  return best;
}
// The turn, in the frame of a sheet cut for turn req, that shows what turn cur shows.
// A turn is [yaw, pitch, roll]. The result is exact, so the globe's image does not change.
export function frontIn(req, cur) {
  const a = turnMat(req[0], req[1], req[2] || 0), b = turnMat(cur[0], cur[1], cur[2] || 0);
  // M = a^T b, column by column.
  const col = j => [0, 1, 2].map(i => a[i * 3] * b[j * 3] + a[i * 3 + 1] * b[j * 3 + 1] + a[i * 3 + 2] * b[j * 3 + 2]);
  return turnOf([...col(0), ...col(1), ...col(2)]);
}
// The turn [yaw, pitch, roll] whose matrix is the column-major 3x3 M.
export function turnOf(M) {
  const v = [M[6], M[7], M[8]], u = [M[0], M[1], M[2]];
  const yaw = Math.atan2(v[0], v[2]), pitch = -Math.asin(Math.max(-1, Math.min(1, v[1])));
  const A = turnMat(yaw, pitch);
  const roll = Math.atan2(A[3] * u[0] + A[4] * u[1] + A[5] * u[2], A[0] * u[0] + A[1] * u[1] + A[2] * u[2]);
  return [yaw, pitch, roll];
}
// The sheet cell of a direction in the sheet's frame, and the direction of a cell.
export function cellOfDir(L) {
  const lon = Math.atan2(L[0], L[2]), lat = Math.asin(Math.max(-1, Math.min(1, L[1])));
  return [(lon / PATCH * 0.5 + 0.5) * N - 0.5, (-lat / PATCH * 0.5 + 0.5) * N - 0.5];
}
export function dirOfCell(cx, cy) {
  const lon = ((cx + 0.5) / N * 2 - 1) * PATCH, lat = -((cy + 0.5) / N * 2 - 1) * PATCH, cl = Math.cos(lat);
  return [cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)];
}
