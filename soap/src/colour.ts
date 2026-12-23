/* ---------- colour: OKLCH in, sRGB out ---------- */
import { clamp } from './util.ts';
import { type SoapSpec } from './types.ts';
import { game } from './state.ts';
import { newBar } from './newbar.ts';
import { D2R, type Vec3 } from './values.ts';
export function lin(L: number, C: number, h: number): Vec3 {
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
export const gam = (x: number) => (x = clamp(x), x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export function rgb([L, C, h]: Vec3): Vec3 {
  let c = lin(L, C, h);
  // Chroma shrinks until the colour fits sRGB.
  for (let i = 0; i < 24 && (Math.min(c[0], c[1], c[2]) < -1e-4 || Math.max(c[0], c[1], c[2]) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return [gam(c[0]), gam(c[1]), gam(c[2])];
}
// Each soap: colours, finish, light and inner pattern, all OKLCH.
// mode: 0 plain, 1 three layers, 2 marbled swirl.
// speck: share of tiny cells that hold a fleck, and their size.
// trans: light through thin parts; chalk: a pale outer skin.
// clear: a cloudy soap glows where thin and deepens where thick.
// glass: a truly clear soap; glow: the soft light at its edges.
// hard: how the soap cracks, 0 wet squelch to 1 dry crunch.
export const SOAPS: SoapSpec[] = [
  { name: 'Mint', hard: 0.75, a: [0.8, 0.18, 160], sub: [0.58, 0.2, 160], rough: 0.62, spec: 0.5, sheen: 0.45, trans: 1.6, wrap: 0.6, chalk: 0, mode: 0, ink: [0.3, 0.07, 165] },
  { name: 'Amber', hard: 0.05, a: [0.78, 0.16, 74], sub: [0.72, 0.17, 66], rough: 0.1, spec: 1, sheen: 0.05, trans: 2.4, wrap: 0.9, chalk: 0, glass: 0.88, wax: 0.6, glow: 0.5, mode: 0, speck: [0.03, 2], sp: [0.88, 0.09, 80], ink: [0.27, 0.06, 50] },
  { name: 'Charcoal', hard: 1, a: [0.31, 0.008, 260], sub: [0.24, 0.012, 260], rough: 0.74, spec: 0.45, sheen: 0.35, trans: 0.25, wrap: 0.3, chalk: 0, glow: 0.08, mode: 0, speck: [0.05, 4.2], sp: [0.86, 0.03, 90], ink: [0.9, 0.05, 95] },
  { name: 'Layers', hard: 0.5, a: [0.94, 0.03, 95], b: [0.7, 0.19, 12], c: [0.52, 0.21, 300], sub: [0.62, 0.15, 340], rough: 0.55, spec: 0.5, sheen: 0.4, trans: 1.5, wrap: 0.6, chalk: 0, mode: 1, ink: [0.25, 0.06, 300] },
  // Coral is frosted: light sinks in, scatters and glows back out.
  { name: 'Coral', hard: 0.18, a: [0.85, 0.12, 42], sub: [0.52, 0.2, 20], rough: 0.4, spec: 0.7, sheen: 0.2, trans: 4.5, wrap: 1, chalk: 0, glass: 0.15, wax: 0.35, glow: 1.4, clear: 0.65, mode: 0, ink: [0.3, 0.08, 25] },
  { name: 'Swirl', hard: 0.28, a: [0.8, 0.11, 300], b: [0.5, 0.21, 306], c: [0.95, 0.03, 300], sub: [0.55, 0.14, 300], rough: 0.5, spec: 0.55, sheen: 0.4, trans: 1.7, wrap: 0.6, chalk: 0, mode: 2, ink: [0.25, 0.06, 300] },
];
export const css = ([L, C, h]: Vec3) => `oklch(${L} ${C} ${h})`;
// The chip dot hints at each soap's pattern.
export function swatchCss(v: SoapSpec) {
  if (v.mode === 1) return `linear-gradient(${css(v.c)} 0 33%, ${css(v.a)} 0 66%, ${css(v.b)} 0)`;
  if (v.mode === 2) return `repeating-linear-gradient(135deg, ${css(v.a)} 0 3px, ${css(v.b)} 0 5px)`;
  if (v.speck) return `radial-gradient(circle at 30% 40%, ${css(v.sp)} 0 1.2px, transparent 1.6px), radial-gradient(circle at 72% 65%, ${css(v.sp)} 0 1.2px, transparent 1.6px), ${css(v.a)}`;
  return css(v.a);
}

// A pick slides a fresh bar of that soap in.
// A pick during the load waits for the first bar to settle.
export function setSoap(i: number) {
  if (i === game.soapAt) return;
  game.soapAt = i;
  if (game.ready) newBar();
}
