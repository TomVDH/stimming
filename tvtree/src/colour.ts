import { Color, LinearSRGBColorSpace, Vector3 } from 'three';
import { clamp, D2R, type Vec3 } from './util.ts';

/* ---------- colour: OKLCH in, linear sRGB out ---------- */
function lin(L: number, C: number, h: number): Vec3 {
  const a = C * Math.cos(h * D2R), b = C * Math.sin(h * D2R);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Chroma shrinks until the colour fits sRGB.
export function linear(L: number, C: number, h: number): Vec3 {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return [clamp(c[0]), clamp(c[1]), clamp(c[2])];
}
export const PAL = {
  bark: linear(0.27, 0.08, 318), barkTip: linear(0.38, 0.1, 330), barkRim: linear(0.78, 0.09, 245),
  leaf: linear(0.42, 0.1, 168), leafLit: linear(0.62, 0.13, 150),
  cream: linear(0.8, 0.04, 85), dark: linear(0.2, 0.012, 270), cord: linear(0.17, 0.01, 280),
  bgTop: linear(0.095, 0.03, 288), bgMid: linear(0.13, 0.04, 298), bgLow: linear(0.075, 0.02, 280),
  key: linear(0.95, 0.04, 75), rim: linear(0.8, 0.09, 245), sky: linear(0.42, 0.05, 280), ground: linear(0.18, 0.03, 330),
};
// Cheerful set colours as lightness, chroma and hue.
// Neighbours on the tree differ in hue and lightness.
export const SET_COLS: Vec3[] = [[0.66, 0.17, 28], [0.77, 0.14, 86], [0.68, 0.17, 148], [0.7, 0.13, 238], [0.64, 0.17, 302], [0.76, 0.14, 352],
  [0.8, 0.16, 118], [0.72, 0.12, 200], [0.66, 0.15, 272], [0.72, 0.17, 52], [0.78, 0.11, 172], [0.62, 0.2, 330]];
// The lantern flame.
export const WARM = linear(0.86, 0.12, 62);

export const col3 = (c: Vec3) => new Color().setRGB(c[0], c[1], c[2], LinearSRGBColorSpace);
export const V = (c: Vec3) => new Vector3(...c);
