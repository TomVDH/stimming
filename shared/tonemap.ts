// Tone curves: scene-linear sRGB in, the screen's linear sRGB out. Plain maths, no renderer.
// Each curve keeps its published constants, and grade-fx.ts gives them as knobs.
// Nothing is clipped here: the reader clips after its table, so no edge bends.
//
// Use:
//   const curve = toneCurve(gradeLook({ curve: 7 }));      // AgX
//   const out = curve([r, g, b]);
import { AP0, AP1, REC709, bradford, invert3, luma, mul3, times3, toXYZ, type M3, type Rgb } from './colourspace.js';
import type { GradeLook } from './grade-fx.js';

/** ACES 2.0 for the screen, from aces2.ts. */
export type Aces2 = (ap0: readonly number[]) => Rgb;

/** Every matrix here runs row by row. */
const ACES_IN: M3 = [0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777];
const ACES_OUT: M3 = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
const TO_2020: M3 = [0.6274, 0.3293, 0.0433, 0.0691, 0.9195, 0.0113, 0.0164, 0.088, 0.8956];
const FROM_2020: M3 = [1.6605, -0.5876, -0.0728, -0.1246, 1.1329, -0.0083, -0.0182, -0.1006, 1.1187];
const INSET: M3 = [0.856627153315983, 0.0951212405381588, 0.0482516061458583, 0.137318972929847, 0.761241990602591, 0.101439036467562, 0.11189821299995, 0.0767994186031903, 0.811302368396859];
const OUTSET: M3 = [1.1271005818144368, -0.11060664309660323, -0.016493938717834573, -0.1413297634984383, 1.157823702216272, -0.016493938717834257, -0.14132976349843826, -0.11060664309660294, 1.2519364065950405];

const TO_ACES = times3(bradford([REC709[6], REC709[7]], [AP0[6], AP0[7]]), toXYZ(REC709));
const TO_AP1 = times3(invert3(toXYZ(AP1)), TO_ACES), AP1_AP0 = times3(invert3(toXYZ(AP0)), toXYZ(AP1));
/** Linear sRGB to ACES2065-1. */
export const SRGB_AP0 = times3(AP1_AP0, TO_AP1);

/* ---------- the curves, one channel at a time ---------- */
const narkowicz = (x: number) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
const hill = (x: number) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081);
/** AgX's contrast curve, as the renderers fit it with a polynomial. */
export const agxFit = (x: number) => ((((((15.5 * x - 40.14) * x + 31.96) * x - 6.868) * x + 0.4298) * x + 0.1191) * x) - 0.00232;
/** AgX's contrast curve itself: a line through the pivot that bends into 0 and 1. */
export function agxSigmoid(x: number, at: number, level: number, slope: number, toe: number, shoulder: number): number {
  const up = x >= at, power = up ? shoulder : toe, room = up ? 1 - level : level;
  // A run at or under the room has no curve: the slope there stays just above it.
  const run = Math.max(room * 1.01, slope * (up ? 1 - at : at));
  const scale = run / ((run / room) ** power - 1) ** (1 / power), t = slope * Math.abs(x - at) / scale;
  return level + (up ? 1 : -1) * scale * t / (1 + t ** power) ** (1 / power);
}
/** Where the published curve puts 18 % grey. */
const AGX_LEVEL = 0.5, GREY = Math.log2(0.18);

function agx(v: GradeLook) {
  const span = v.agxBlack + v.agxWhite, at = v.agxBlack / span;
  // The knobs bend the fit by as much as they bend the true curve, so the defaults are the fit itself.
  const curve = (c: number) => {
    const x = Math.min(1, Math.max(0, (Math.log2(Math.max(c, 1e-10)) - GREY + v.agxBlack) / span));
    return agxFit(x) + agxSigmoid(x, at, AGX_LEVEL, v.agxSlope, v.agxToe, v.agxShoulder) - agxSigmoid(x, 10 / 16.5, AGX_LEVEL, 2, 3, 3.25);
  };
  return (c: Rgb): Rgb => {
    const i = mul3(INSET, mul3(TO_2020, c)), o = mul3(OUTSET, [curve(i[0]), curve(i[1]), curve(i[2])]);
    return mul3(FROM_2020, [Math.max(0, o[0]) ** 2.2, Math.max(0, o[1]) ** 2.2, Math.max(0, o[2]) ** 2.2]);
  };
}

function neutral(v: GradeLook) {
  const from = v.pbrStart - 0.04, d = 1 - from;
  return (c: Rgb): Rgb => {
    const x = Math.min(...c), off = x < 0.08 ? x - 6.25 * x * x : 0.04, p = Math.max(...c) - off;
    if (p < from) return [c[0] - off, c[1] - off, c[2] - off];
    const peak = 1 - d * d / (p + d - from), g = 1 / (v.pbrDesat * (p - peak) + 1), k = peak / p * g, w = peak * (1 - g);
    return [(c[0] - off) * k + w, (c[1] - off) * k + w, (c[2] - off) * k + w];
  };
}

/** A curve on each channel. It mirrors below 0, so a colour outside sRGB stays smooth. */
const each = (f: (x: number) => number) => {
  const g = (x: number) => (x < 0 ? -f(-x) : f(x));
  return (c: Rgb): Rgb => [g(c[0]), g(c[1]), g(c[2])];
};

/** The curve of a look, with no exposure. ACES 2.0 draws as ACES (Hill) until its transform is there. */
function curveOf(v: GradeLook, aces: Aces2 | null): (c: Rgb) => Rgb {
  switch (v.curve) {
    case 1: { const k = v.knee, d = 1 - k; return each(x => (x < k ? x : k + d * (1 - Math.exp((k - x) / d)))); }
    case 2: { const w = v.white * v.white; return each(x => x * (1 + x / w) / (1 + x)); }
    case 3: {
      const { habShoulder: A, habLinear: B, habAngle: C, habToe: D } = v, E = 0.02, F = 0.3;
      const f = (x: number) => (x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F) - E / F, k = 1 / f(v.habWhite);
      // The published curve doubles the light first.
      return each(x => f(2 * x) * k);
    }
    case 4: return each(narkowicz);
    case 6: if (aces) return c => aces(mul3(AP1_AP0, mul3(TO_AP1, c).map(x => Math.max(0, x))));
    // falls through
    case 5: { const f = each(hill); return c => mul3(ACES_OUT, f(mul3(ACES_IN, [c[0] / 0.6, c[1] / 0.6, c[2] / 0.6]))); }
    case 7: return agx(v);
    case 8: { const f = neutral(v); return c => f([Math.max(0, c[0]), Math.max(0, c[1]), Math.max(0, c[2])]); }
    default: return c => c;
  }
}

/** Scene light to the screen's light at a look, exposure apart. */
export function toneCurve(v: GradeLook, aces: Aces2 | null = null): (c: Rgb) => Rgb {
  const f = curveOf(v, aces);
  if (!v.curve || !(v.mid > 0)) return f;
  // Every curve rises, so halving finds the gain that puts 18 % grey at its level.
  let lo = -10, hi = 10;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, x = 0.18 * 2 ** m; if (luma(f([x, x, x])) < v.mid) lo = m; else hi = m; }
  const k = 2 ** ((lo + hi) / 2);
  return c => f([c[0] * k, c[1] * k, c[2] * k]);
}
