// Saturn's rings as numbers: optical depth, colour and dust by radius.
// Edges and gaps after Cassini (Colwell and others, 2009, Saturn from Cassini-Huygens, ch. 13), rounded.
// Optical depths are normal, at visible light; ringlets are a fixed hash.
import { R_KM } from './bands.ts';

// The profile spans the D ring's inner edge to past the F ring, in km.
export const RING_IN = 66000, RING_OUT = 141500;
// The profile's texels, inside out.
export const RING_N = 4096;

// [inner km, outer km, optical depth, single-scatter albedo, sRGB colour 0 to 255, dust share 0 to 1]
type Band = [number, number, number, number, [number, number, number], number];
const BANDS: Band[] = [
  // D ring: faint dust.
  [66900, 74500, 0.002, 0.6, [228, 224, 216], 1],
  // C ring: dark grey ice, thin.
  [74658, 92000, 0.1, 0.25, [196, 188, 178], 0.1],
  // B ring: bright warm ice, dense to opaque.
  [92000, 99000, 1.3, 0.6, [236, 214, 182], 0],
  [99000, 104500, 2.6, 0.6, [240, 218, 186], 0],
  [104500, 110000, 4.5, 0.62, [242, 220, 188], 0],
  [110000, 117580, 2.4, 0.6, [238, 216, 186], 0],
  // The Cassini Division: thin, grey, a little blue.
  [117580, 122170, 0.1, 0.3, [184, 188, 196], 0.3],
  // A ring: medium, greyer than B.
  [122170, 136775, 0.55, 0.55, [226, 212, 192], 0.05],
];
// Gaps with nothing in them: [inner km, outer km].
const GAPS: [number, number][] = [[77800, 77950], [87350, 87620], [117580, 117800], [133423, 133745], [136485, 136527]];
// Narrow ringlets and plateaus in the thin rings: [centre km, half width km, optical depth].
const RINGLETS: [number, number, number][] = [
  [84750, 90, 0.4], [85700, 70, 0.35], [86400, 80, 0.38], [88700, 110, 0.4], [89200, 60, 0.3], [89800, 90, 0.42], [90600, 120, 0.4],
  [87490, 30, 0.8], [117700, 50, 0.9], [120000, 40, 0.25], [120700, 40, 0.3],
];
// The F ring: a bright core in a dust sheath.
const F_KM = 140180;

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Smooth noise in 0 to 1 over cells of size w km.
function noise(r: number, w: number, seed: number) {
  const x = r / w, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  return hash(i + seed) + (hash(i + 1 + seed) - hash(i + seed)) * s;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

export type RingAt = { tau: number; albedo: [number, number, number]; dust: number };

// The ring at radius r, in km.
export function ringAt(r: number): RingAt {
  let tau = 0, alb: [number, number, number] = [0, 0, 0], dust = 0;
  for (const [a, b, t, w, c, d] of BANDS) {
    if (r < a || r >= b) continue;
    tau = t; dust = d;
    alb = c.map(v => lin(v) * w) as [number, number, number];
  }
  // Ringlets: many scales, strongest in the B ring.
  if (r >= 92000 && r < 117580) tau *= 0.55 + 0.6 * noise(r, 420, 3) + 0.35 * noise(r, 95, 7) + 0.2 * noise(r, 23, 11);
  else if (r >= 74658 && r < 92000) tau *= 0.6 + 0.5 * noise(r, 300, 13) + 0.3 * noise(r, 40, 17);
  // The A ring thins outward and ripples with density waves.
  else if (r >= 122170 && r < 136775) tau *= (1.15 - 0.35 * smooth(126000, 136000, r)) * (0.85 + 0.2 * noise(r, 60, 19) + 0.1 * Math.sin(r / 9));
  // The Cassini Division's outer ramp.
  if (r >= 120500 && r < 122170) tau += 0.25 * smooth(120500, 122170, r);
  // The C ring ramps up into the B ring.
  if (r >= 90500 && r < 92000) tau += 0.3 * smooth(90500, 92000, r);
  // Ringlets differ in brightness too: dense rings show it where depth no longer does.
  const shine = 0.82 + 0.22 * noise(r, 650, 23) + 0.12 * noise(r, 140, 29) + 0.06 * noise(r, 35, 31);
  alb = alb.map(v => v * shine) as [number, number, number];
  for (const [c, h, t] of RINGLETS) if (Math.abs(r - c) < h) { tau = Math.max(tau, t); dust = Math.min(dust, 0.1); }
  for (const [a, b] of GAPS) if (r >= a && r < b) tau = 0;
  // The F ring: a core about 50 km wide and a sheath of dust.
  const f = (r - F_KM) / 30, g = (r - F_KM) / 350;
  const fTau = 0.5 * Math.exp(-f * f) + 0.012 * Math.exp(-g * g);
  if (fTau > 1e-4) {
    tau += fTau;
    dust = Math.max(dust, 0.7);
    alb = [0.6, 0.58, 0.55];
  }
  return { tau, albedo: alb, dust };
}

// The profile, two rows: albedo in RGB and optical depth in A; then dust in R.
export function ringData(n = RING_N): Float32Array {
  const out = new Float32Array(n * 2 * 4);
  for (let i = 0; i < n; i++) {
    const r = RING_IN + (RING_OUT - RING_IN) * (i + 0.5) / n;
    const { tau, albedo, dust } = ringAt(r);
    out.set([...albedo, tau], i * 4);
    out.set([dust, 0, 0, 1], (n + i) * 4);
  }
  return out;
}

// The profile's ends in Saturn radii.
export const RING_R0 = RING_IN / R_KM, RING_R1 = RING_OUT / R_KM;
