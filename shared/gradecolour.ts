// The grade before the tone curve: white balance, primaries, contrast, saturation and vibrance.
// Scene-linear sRGB in and out. Plain maths, no renderer.
// No step leaves sRGB: a channel that crosses 0 would bend inside one cell of the table.
// Primaries and contrast work on ACEScct, the log encoding that ACES grades in, so every stop counts the same.
// Offset, lift, gamma and gain follow OpenColorIO's GradingPrimary, video style.
// Saturation and vibrance scale the chroma of Oklab, so hue and lightness hold.
//
// Use:
//   const f = gradeBefore(gradeLook({ temp: 30, sat: 1.2 }));   // null when every amount is at rest
import { REC709, bradford, invert3, luma, mul3, times3, toXYZ, type M3, type Rgb } from './colourspace.js';
import { WHEELS, type GradeLook } from './grade-fx.js';

/* ---------- white balance ---------- */
/** D65 in mired: the light that the sRGB screen calls white. */
export const D65_MIRED = 1e6 / 6504;
/** A blackbody's place in the CIE 1960 plane, by Krystek's fit (1985). */
export function planckUv(kelvin: number): [number, number] {
  const T = kelvin, T2 = T * T;
  return [(0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T2) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T2),
    (0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T2) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T2)];
}
export const uvToXy = ([u, v]: readonly [number, number]): [number, number] => { const d = 2 * u - 8 * v + 4; return [3 * u / d, 2 * v / d]; };
const xyToUv = ([x, y]: readonly [number, number]): [number, number] => { const d = -2 * x + 12 * y + 3; return [4 * x / d, 6 * y / d]; };
const D65: readonly [number, number] = [REC709[6], REC709[7]], D65_UV = xyToUv(D65), NEAR = planckUv(6504);
/** The white that lies a shift and a tint away from D65, in the CIE 1960 plane. Tint is Duv times -1000. */
export function whiteUv(mired: number, tint: number): [number, number] {
  const p = planckUv(1e6 / (D65_MIRED + mired)), u = D65_UV[0] + p[0] - NEAR[0], v = D65_UV[1] + p[1] - NEAR[1];
  // Tint runs square to the blackbody line at D65: plus is magenta.
  const a = planckUv(6000), b = planckUv(7000), du = a[0] - b[0], dv = a[1] - b[1], k = tint / 1000 / Math.hypot(du, dv);
  return [u + dv * k, v - du * k];
}
const XYZ = toXYZ(REC709), RGB = invert3(XYZ);
/** The white balance as a matrix on linear sRGB, by Bradford adaptation. Grey keeps its luminance. */
export function balance(temp: number, tint: number): M3 {
  const to = (m: number, t: number) => uvToXy(whiteUv(m, t));
  // A cooling shift is the warming one undone, so plus and minus cancel.
  const warm = temp >= 0 ? bradford(D65, to(temp, 0)) : bradford(to(-temp, 0), D65);
  const m = times3(RGB, times3(times3(bradford(D65, to(0, tint)), warm), XYZ)), y = luma(mul3(m, [1, 1, 1]));
  return m.map(x => x / y);
}

/* ---------- primaries ---------- */
const CCT_A = 10.5402377416545, CCT_B = 0.0729055341958355;
/** ACEScct, S-2016-001: a log curve over a straight toe. */
export const toCct = (x: number) => (x <= 0.0078125 ? CCT_A * x + CCT_B : (Math.log2(x) + 9.72) / 17.52);
export const fromCct = (y: number) => (y <= 0.155251141552511 ? (y - CCT_B) / CCT_A : 2 ** Math.min(16, y * 17.52 - 9.72));
const GREY = toCct(0.18), SPAN = 2 * (GREY - CCT_B);
/** Light to the wheels' scale: black is 0, 18 % grey 0.5, and six stops over grey 1. */
export const toWheel = (x: number) => (toCct(x) - CCT_B) / SPAN;
export const fromWheel = (t: number) => fromCct(t * SPAN + CCT_B);

/** How far a full puck moves a channel, for each wheel. */
const REACH: Readonly<Record<Wheel, number>> = { offset: 0.15, lift: 0.15, gamma: 0.4, gain: 0.4 };
type Wheel = (typeof WHEELS)[number];
/** The four wheels on one channel. Lift leaves the white end where it is, and gain leaves black. */
function channel({ offset, lift, gamma, gain }: Readonly<Record<Wheel, number>>) {
  const up = offset + lift, slope = 1 / (1 / gain + lift), power = 1 / gamma;
  return (t: number) => { const x = (t + up) * slope; return x < 0 ? x : x ** power; };
}
const REST: Readonly<Record<Wheel, number>> = { offset: 0, lift: 0, gamma: 1, gain: 1 };
/** A puck's push on red, green and blue. 18 % grey keeps its luminance. */
export function puck(k: Wheel, amount: number, hue: number): Rgb {
  if (!amount) return [0, 0, 0];
  const c = [0, 120, 240].map(a => amount * REACH[k] * Math.cos((hue - a) * Math.PI / 180));
  const at = (x: number, y: number) => fromWheel(channel({ ...REST, [k]: REST[k] + x - y })(0.5));
  // More of y is less light, so halving finds the one that holds grey.
  let lo = -0.6, hi = 0.6;
  for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (luma([at(c[0], y), at(c[1], y), at(c[2], y)]) > 0.18) lo = y; else hi = y; }
  return c.map(x => x - lo) as [number, number, number];
}
/** The wheels of a look, for each channel. A tint scales gamma and gain, and adds to offset and lift. */
function wheels(v: GradeLook) {
  const push = Object.fromEntries(WHEELS.map(k => [k, puck(k, v[`${k}C`], v[`${k}H`])])) as Record<Wheel, Rgb>;
  return [0, 1, 2].map(i => channel({ offset: v.offset + push.offset[i], lift: v.lift + push.lift[i], gamma: v.gamma * (1 + push.gamma[i]), gain: v.gain * (1 + push.gain[i]) }));
}

/* ---------- saturation ---------- */
const LMS: M3 = [0.4122214708, 0.5363325363, 0.0514459929, 0.2119034982, 0.6806995451, 0.1073969566, 0.0883024619, 0.2817188376, 0.6299787005];
const LAB: M3 = [0.2104542553, 0.793617785, -0.0040720468, 1.9779984951, -2.428592205, 0.4505937099, 0.0259040371, 0.7827717662, -0.808675766];
const LMS_RGB = invert3(LMS), LAB_LMS = invert3(LAB);
/** Linear sRGB to Oklab, by Björn Ottosson. */
export const toOklab = (c: Rgb) => mul3(LAB, mul3(LMS, c).map(Math.cbrt));
export const fromOklab = (c: readonly number[]) => mul3(LMS_RGB, mul3(LAB_LMS, c).map(x => x * x * x));
/** The hue that vibrance spares, in Oklab degrees: the middle of the skin tones. */
export const SKIN_HUE = 62;
/** The chroma gain of a colour: chroma over lightness, and its Oklab hue in degrees. */
export function chromaGain(v: Pick<GradeLook, 'sat' | 'vib'>, ratio: number, hue: number): number {
  if (!v.vib) return v.sat;
  const far = ((hue - SKIN_HUE + 540) % 360 - 180) / 22;
  return v.sat * (1 + v.vib * Math.exp(-((ratio / 0.15) ** 2)) * (1 - 0.6 * Math.exp(-far * far)));
}

/* ---------- the edge of sRGB ---------- */
/** How near a colour stands to the edge of sRGB: 0 is grey, 1 the edge. */
const reach = (c: Rgb, y: number) => 1 - Math.min(c[0], c[1], c[2]) / y;
/**
 * A step that pushes a colour outward stops short of the edge of sRGB.
 * The colour keeps its luminance and the direction from grey. A step at rest changes nothing.
 */
export function eased(f: (c: Rgb) => Rgb): (c: Rgb) => Rgb {
  return c => {
    const o = f(c), y0 = luma(c), y = luma(o);
    if (y0 <= 1e-9 || y <= 1e-9) return o;
    const was = reach(c, y0), now = reach(o, y), room = 1 - was;
    if (now <= was) return o;
    const k = (room > 1e-9 ? was + room * (1 - Math.exp((was - now) / room)) : was) / now;
    return [y + (o[0] - y) * k, y + (o[1] - y) * k, y + (o[2] - y) * k];
  };
}

/* ---------- the whole of it ---------- */
/** White balance, wheels, contrast, then saturation. Null when each rests. */
export function gradeBefore(v: GradeLook): ((c: Rgb) => Rgb) | null {
  const steps: ((c: Rgb) => Rgb)[] = [];
  if (v.temp || v.tint) { const m = balance(v.temp, v.tint); steps.push(eased(c => mul3(m, c))); }
  if (v.gamma !== 1 || v.gain !== 1 || v.offset || v.lift || WHEELS.some(k => v[`${k}C`])) {
    const f = wheels(v);
    steps.push(c => [fromWheel(f[0](toWheel(c[0]))), fromWheel(f[1](toWheel(c[1]))), fromWheel(f[2](toWheel(c[2])))]);
  }
  if (v.contrast !== 1) {
    const at = GREY + v.pivot / 17.52, f = (x: number) => fromCct((toCct(x) - at) * v.contrast + at);
    steps.push(c => [f(c[0]), f(c[1]), f(c[2])]);
  }
  if (v.sat !== 1 || v.vib) {
    steps.push(eased(c => {
      const [L, a, b] = toOklab(c), C = Math.hypot(a, b);
      if (L <= 1e-6) return c;
      const k = chromaGain(v, C / L, Math.atan2(b, a) * 180 / Math.PI);
      return fromOklab([L, a * k, b * k]);
    }));
  }
  return steps.length ? c => steps.reduce((x, f) => f(x), c) : null;
}
