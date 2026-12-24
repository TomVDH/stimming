// Starburst: the diffraction pattern of an aperture, worked out from its shape.
// No renderer. filmcam-gl.ts and filmcam-tsl.ts draw the result at each named light.
//
// Far from an aperture, light falls as the square of the aperture's Fourier transform (Fraunhofer).
// A longer wavelength draws the same pattern larger, so a sum over the spectrum gives the colours.
// Method: Hullin, Eisemann, Seidel and Lee, Physically-Based Real-Time Lens Flare Rendering, SIGGRAPH 2011.
//
// The result is polar: angle across, log of the radius down. A point and its opposite are equal, so half a turn fills it.
// Each texel holds light times radius squared: a spike stays level, and half floats hold it.

/** What stands in the light's path. source is an index into SPIKE_NAMES. */
export type StarSpec = {
  source: number;
  /** Aperture blades, and the curve of each edge: 1 is a circle. */
  blades: number; round: number;
  /** Dispersion: 1 is the real spectrum, 0 draws every wavelength as green. */
  ca: number;
  /** Woven mesh: the distance between its orders, as a share of the pattern's radius. */
  gap: number;
};
/** The picture's width over half a turn, and its height over the radius. */
export const STAR_W = 1024, STAR_H = 256;
/** The transform's size, and the largest radius of the pattern in its samples. */
const N = 1024, HALF = N / 2, RIM = 372;
/** The smallest radius in the picture, as a share of the pattern's. */
export const STAR_MIN = 0.75 / RIM;
/** The two ends of visible light and its middle, in nm. */
const WAVE = [400, 700, 550] as const;

/** Linear sRGB of one wavelength: the CIE 1931 fit by Wyman, Sloan and Shirley. */
export function waveRgb(nm: number): [number, number, number] {
  const g = (m: number, a: number, b: number) => { const t = (nm - m) * (nm < m ? a : b); return Math.exp(-0.5 * t * t); };
  const x = 0.362 * g(442, 0.0624, 0.0374) + 1.056 * g(599.8, 0.0264, 0.0323) - 0.065 * g(501.1, 0.049, 0.0382);
  const y = 0.821 * g(568.8, 0.0213, 0.0247) + 0.286 * g(530.9, 0.0613, 0.0322), z = 1.217 * g(437, 0.0845, 0.0278) + 0.681 * g(459, 0.0385, 0.0725);
  // A pure colour lies outside the screen's range: white takes it back in.
  const c = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z], low = Math.min(0, ...c);
  return [c[0] - low, c[1] - low, c[2] - low];
}

/** The dirt on the glass: how many specks and scratches, and the specks' radius in samples. */
const DUST = { specks: 130, hairs: 10, small: 0.8, large: 5 } as const;

/** How wide each set of a filter's grooves is cut, in samples. */
const CUT = [0.9, 0.62, 0.78, 0.5] as const;

// A fixed draw from 0 to 1.
const toss = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** How much light passes at (x, y), 0 to 1. One aperture radius is R samples. */
function opening(s: StarSpec, R: number): (x: number, y: number) => number {
  const inside = (d: number) => clamp01(0.5 - d);
  const disc = (x: number, y: number) => inside(Math.hypot(x, y) - R);
  /** The distance to a line through p at angle a. */
  const off = (x: number, y: number, a: number, p = 0) => Math.abs(x * Math.sin(a) - y * Math.cos(a) - p);
  const bar = (d: number, w: number) => clamp01(d - w + 0.5);
  switch (s.source) {
    // A cross-screen filter: sparse fine grooves, a set for each direction.
    // No two sets are cut alike, and no groove runs quite true: each ray is a brush.
    case 1: case 2: case 3: {
      const sets = s.source + 1, a0 = s.source === 1 ? Math.PI / 4 : 0;
      const cut = Array.from({ length: sets * 16 }, (_, i) => ({
        a: a0 + (i % sets) * Math.PI / sets + (toss(i + 90) + toss(i + 190) - 1) * 0.028, p: (toss(i) * 1.9 - 0.95) * R,
        w: CUT[i % sets] * (0.6 + 0.8 * toss(i + 60)),
      }));
      return (x, y) => { let t = disc(x, y); if (t > 0) for (const c of cut) t *= bar(off(x, y, c.a, c.p), c.w); return t; };
    }
    // A reflector: its second mirror and the four vanes that hold it.
    case 4: return (x, y) => disc(x, y) * (1 - inside(Math.hypot(x, y) - R * 0.3)) * bar(off(x, y, 0), 2.2) * bar(off(x, y, Math.PI / 2), 2.2);
    // Eighteen hexagonal segments with gaps, and three struts.
    case 5: {
      const pitch = R * 0.385, flat = pitch / 2 - 1.1, at: [number, number][] = [];
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) at.push([(q + r / 2) * pitch, r * pitch * Math.sqrt(3) / 2]);
      return (x, y) => {
        let t = 0;
        for (const [u, v] of at) {
          const a = Math.abs(x - u), b = Math.abs(y - v);
          t = Math.max(t, inside(Math.max(a, a * 0.5 + b * 0.8660254) - flat));
        }
        if (y > 0) return t * bar(off(x, y, Math.PI / 2), 2.4);
        return t * bar(off(x, y, Math.PI / 2 + (x > 0 ? 0.52 : -0.52)), 2.4);
      };
    }
    // Sheer cloth: threads both ways across a soft round opening.
    case 6: {
      const step = 2 * Math.PI * Math.max(0.02, s.gap) * RIM / N, soft = R * 0.62;
      const thread = (x: number) => { const c = 0.5 + 0.5 * Math.cos(x * step); return c * c * c; };
      return (x, y) => Math.exp(-(x * x + y * y) / (soft * soft)) * (1 - 0.8 * (thread(x) + thread(y) - 0.7 * thread(x) * thread(y)) / 1.3);
    }
    // Blades never close to a perfect polygon: each sits a little out, and turned.
    // Two facing blades that are not parallel split their spike in two.
    default: {
      const n = Math.max(3, Math.round(s.blades)), step = 2 * Math.PI / n;
      const edge = Array.from({ length: n }, (_, i) => 1 - 0.05 * toss(i + 5)), tilt = Array.from({ length: n }, (_, i) => (toss(i + 25) - 0.5) * 0.09), bow = Array.from({ length: n }, (_, i) => Math.min(1, s.round + 0.09 * toss(i + 65)));
      return (x, y) => {
        const r = Math.hypot(x, y), a = ((Math.atan2(y, x) - 0.2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), i = Math.floor(a / step) % n, t = a - (i + 0.5) * step;
        const flat = Math.cos(step / 2) / Math.cos(t), k = flat + (1 - flat) * bow[i];
        return inside((r - R * edge[i] * k) * Math.cos(t) + r * Math.sin(t) * tilt[i]);
      };
    }
  }
}

/**
 * Dust and short scratches on the glass: the light each sample keeps, a row at a time.
 * Each speck adds fine threads between the spikes.
 */
function dust(size: number): Float32Array {
  const keep = new Float32Array(size * size).fill(1), R = size / 2;
  const speck = (x: number, y: number, r: number) => {
    for (let j = Math.max(0, Math.floor(y - r - 1)); j <= Math.min(size - 1, y + r + 1); j++) for (let i = Math.max(0, Math.floor(x - r - 1)); i <= Math.min(size - 1, x + r + 1); i++)
      keep[j * size + i] = Math.min(keep[j * size + i], clamp01(Math.hypot(i + 0.5 - x, j + 0.5 - y) - r + 0.5));
  };
  for (let i = 0; i < DUST.specks; i++) {
    const a = toss(i + 200) * 2 * Math.PI, d = Math.sqrt(toss(i + 400)) * R;
    speck(R + Math.cos(a) * d, R + Math.sin(a) * d, DUST.small + (DUST.large - DUST.small) * toss(i + 600) ** 3);
  }
  for (let i = 0; i < DUST.hairs; i++) {
    let a = toss(i + 800) * 2 * Math.PI, x = R * (0.3 + 1.4 * toss(i + 820)), y = R * (0.3 + 1.4 * toss(i + 840));
    const bend = (toss(i + 860) - 0.5) * 0.03, long = R * (0.15 + 0.35 * toss(i + 880));
    for (let t = 0; t < long; t++) { speck(x, y, 0.45); x += Math.cos(a); y += Math.sin(a); a += bend; }
  }
  return keep;
}

/** Fourier transform in place, n a power of two. */
function fft(re: Float64Array, im: Float64Array, cos: Float64Array, sin: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const a = re[i], b = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = b; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, hop = n / len;
    for (let i = 0; i < n; i += len) for (let j = 0, k = 0; j < h; j++, k += hop) {
      const p = i + j, q = p + h, a = re[q] * cos[k] - im[q] * sin[k], b = re[q] * sin[k] + im[q] * cos[k];
      re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b;
    }
  }
}

/** The light of one wavelength over the half plane x >= 0: HALF + 1 columns of N, zero in the middle. */
function pattern(s: StarSpec): Float32Array {
  const cos = new Float64Array(HALF), sin = new Float64Array(HALF), R = HALF / 2 - 2, open = opening(s, R);
  // A telescope and a cloth keep their exact patterns.
  const keep = s.source < 4 ? dust(HALF) : null, pass = (x: number, y: number) => (keep ? keep[y * HALF + x + HALF / 2] : 1);
  for (let i = 0; i < HALF; i++) { cos[i] = Math.cos(-2 * Math.PI * i / N); sin[i] = Math.sin(-2 * Math.PI * i / N); }
  const wide = HALF + 1, re = new Float64Array(N), im = new Float64Array(N), rows = new Float32Array(HALF * wide * 2);
  // Only the aperture's own rows hold light. One transform takes two real rows.
  for (let y = 0; y < HALF; y += 2) {
    re.fill(0); im.fill(0);
    for (let x = -HALF / 2; x < HALF / 2; x++) { const i = (x + N) % N; re[i] = open(x + 0.5, y - HALF / 2 + 0.5) * pass(x, y); im[i] = open(x + 0.5, y - HALF / 2 + 1.5) * pass(x, y + 1); }
    fft(re, im, cos, sin);
    for (let x = 0; x < wide; x++) {
      const m = (N - x) % N, i = (y * wide + x) * 2, j = i + wide * 2;
      rows[i] = (re[x] + re[m]) / 2; rows[i + 1] = (im[x] - im[m]) / 2;
      rows[j] = (im[x] + im[m]) / 2; rows[j + 1] = (re[m] - re[x]) / 2;
    }
  }
  const out = new Float32Array(wide * N);
  for (let x = 0; x < wide; x++) {
    re.fill(0); im.fill(0);
    for (let y = 0; y < HALF; y++) { const i = (y * wide + x) * 2, at = (y - HALF / 2 + N) % N; re[at] = rows[i]; im[at] = rows[i + 1]; }
    fft(re, im, cos, sin);
    for (let y = 0; y < N; y++) { const a = re[y], b = im[y]; out[x * N + ((y + HALF) % N)] = a * a + b * b; }
  }
  return out;
}

/** The starburst as RGBA floats, STAR_W by STAR_H. Light at radius r is the texel over r squared. */
export function starburst(s: StarSpec): Float32Array {
  const P = pattern(s), out = new Float32Array(STAR_W * STAR_H * 4), line = new Float32Array(HALF + 1);
  // The spectrum at each radius: where each wavelength reads, and its colour.
  const reads = Array.from({ length: STAR_H }, (_, j) => {
    const r = RIM * STAR_MIN ** (1 - (j + 0.5) / STAR_H), n = Math.max(24, Math.ceil(r * 0.6 * s.ca)), at = new Float32Array(n), rgb = new Float32Array(n * 3), sum = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const nm = WAVE[0] + (WAVE[1] - WAVE[0]) * (i + 0.5) / n, c = waveRgb(nm);
      at[i] = Math.min(HALF - 1.01, r * WAVE[2] / (WAVE[2] + (nm - WAVE[2]) * s.ca));
      for (let k = 0; k < 3; k++) { rgb[i * 3 + k] = c[k]; sum[k] += c[k]; }
    }
    for (let i = 0; i < n * 3; i++) rgb[i] /= sum[i % 3];
    return { n, at, rgb };
  });
  for (let i = 0; i < STAR_W; i++) {
    const a = ((i + 0.5) / STAR_W - 0.5) * Math.PI, cx = Math.cos(a), cy = Math.sin(a);
    for (let r = 0; r <= HALF; r++) {
      const x = cx * r, y = Math.min(N - 1.01, cy * r + HALF), x0 = Math.min(HALF - 1, Math.floor(x)), y0 = Math.floor(y), u = x - x0, v = y - y0, p = x0 * N + y0;
      line[r] = ((P[p] * (1 - v) + P[p + 1] * v) * (1 - u) + (P[p + N] * (1 - v) + P[p + N + 1] * v) * u) * r * r;
    }
    for (let j = 0; j < STAR_H; j++) {
      const { n, at, rgb } = reads[j], o = (j * STAR_W + i) * 4;
      let R = 0, G = 0, B = 0;
      for (let k = 0; k < n; k++) { const t = at[k], f = t | 0, l = line[f] + (line[f + 1] - line[f]) * (t - f); R += l * rgb[k * 3]; G += l * rgb[k * 3 + 1]; B += l * rgb[k * 3 + 2]; }
      out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = 1;
    }
  }
  // Every source draws its spikes at one brightness, so the amount alone sets it.
  const seen: number[] = [];
  for (let j = STAR_H >> 1; j < STAR_H * 0.95; j += 3) for (let i = 0; i < STAR_W; i++) seen.push(out[(j * STAR_W + i) * 4 + 1]);
  const top = seen.sort((x, y) => x - y)[Math.floor(seen.length * 0.99)] || 1;
  for (let i = 0; i < out.length; i++) if (i % 4 < 3) out[i] /= top;
  return out;
}
/** A float array as half floats, for a texture. */
export function halfFloats(a: Float32Array): Uint16Array {
  const f = new Float32Array(1), bits = new Uint32Array(f.buffer), out = new Uint16Array(a.length);
  for (let i = 0; i < a.length; i++) {
    // Nothing here is below zero.
    f[0] = Math.min(65000, a[i]);
    const e = (bits[0] >>> 23) - 112;
    out[i] = e > 0 ? (e << 10) | ((bits[0] >>> 13) & 1023) : Math.round(f[0] * 16777216);
  }
  return out;
}

/** Starbursts a renderer holds at once. */
export const STAR_LAYERS = 6;
/**
 * Keeps the last STAR_LAYERS starbursts and works out a new one when a light asks for it.
 * put takes the layer and its half floats. next() starts a frame.
 */
export function starBank(put: (layer: number, texels: Uint16Array) => void) {
  const held = Array.from({ length: STAR_LAYERS }, () => ({ key: '', source: -1, used: -1 }));
  let frame = 0;
  return {
    next() { frame++; },
    /** The layer that holds a starburst. */
    layer(s: StarSpec): number {
      const spec = { ...s, round: Math.round(s.round * 50) / 50, ca: Math.round(s.ca * 20) / 20, gap: Math.round(s.gap * 100) / 100 };
      const key = [s.source, s.source ? 0 : `${s.blades} ${spec.round}`, spec.ca, s.source === 6 ? spec.gap : 0].join();
      let i = held.findIndex(x => x.key === key);
      if (i < 0) {
        i = held.reduce((old, x, j) => (x.used < held[old].used ? j : old), 0);
        // A full frame shares: the closest starburst stands in.
        if (held[i].used === frame) return Math.max(0, held.findIndex(x => x.source === s.source));
        Object.assign(held[i], { key, source: s.source });
        put(i, halfFloats(starburst(spec)));
      }
      held[i].used = frame;
      return i;
    },
  };
}
