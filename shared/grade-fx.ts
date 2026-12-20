// Grade: exposure and the tone curve, from scene light to the screen. The front (GRADE_FX) and no renderer.
// tonemap.ts holds the curves. gradelut.ts bakes them into one 3D table that both backends read.
// grade-gl.ts draws it on raw WebGL2, grade-tsl.ts on WebGPURenderer.
// It stands last in a frame, before Film and Lens: those two work on the finished picture.
// With a film stock on, set curve to 0: the stock has its own tone curve.
//
// Use:
//   grade.set({ curve: 7, ev: 0.5 });          // AgX, half a stop up
import type { FxSpec } from './fx-spec.js';

/** The tone curves, in the order tonemap.ts lists them. */
export const CURVE_NAMES = ['None', 'Soft knee', 'Reinhard', 'Hable', 'ACES (Narkowicz)', 'ACES (Hill)', 'ACES 2.0', 'AgX', 'PBR Neutral'] as const;

export type GradeLook = {
  /** Stops of light before the curve. */
  ev: number;
  /** A place in CURVE_NAMES; 0 is none. */
  curve: number;
  /** The screen's share of white for 18 % grey; 0 is the curve's own. */
  mid: number;
  /** Soft knee: where the shoulder starts. */
  knee: number;
  /** Reinhard: the scene light that becomes white. */
  white: number;
  /** Hable: shoulder, linear strength, linear angle, toe, and the scene light that becomes white. */
  habShoulder: number; habLinear: number; habAngle: number; habToe: number; habWhite: number;
  /** AgX: stops below and above 18 % grey, the slope at grey, and the powers of toe and shoulder. */
  agxBlack: number; agxWhite: number; agxSlope: number; agxToe: number; agxShoulder: number;
  /** PBR Neutral: where the compression starts, and how fast it desaturates. */
  pbrStart: number; pbrDesat: number;
  /** Noise before the 8-bit screen, in steps of 1/255. */
  dither: number;
};

/** Every knob where the picture stays as it was. The curves' own constants stand at their published values. */
export const GRADE_OFF: Readonly<GradeLook> = {
  ev: 0, curve: 0, mid: 0, knee: 0.8, white: 4,
  habShoulder: 0.15, habLinear: 0.5, habAngle: 0.1, habToe: 0.2, habWhite: 11.2,
  agxBlack: 10, agxWhite: 6.5, agxSlope: 2, agxToe: 3, agxShoulder: 3.25,
  pbrStart: 0.8, pbrDesat: 0.15, dither: 0,
};
/** The range of each value, low then high. */
export const GRADE_RANGE: Readonly<Record<keyof GradeLook, readonly [number, number]>> = {
  ev: [-6, 6], curve: [0, CURVE_NAMES.length - 1], mid: [0, 0.5], knee: [0.3, 0.98], white: [1, 32],
  habShoulder: [0.05, 1], habLinear: [0.1, 1], habAngle: [0.01, 1], habToe: [0.05, 1], habWhite: [1, 32],
  agxBlack: [4, 14], agxWhite: [3, 10], agxSlope: [1.5, 4], agxToe: [1.2, 6], agxShoulder: [1.2, 6],
  pbrStart: [0.3, 0.95], pbrDesat: [0, 1], dither: [0, 2],
};

/** Fills the missing values from GRADE_OFF and clamps each to its range. */
export function gradeLook(o: Partial<GradeLook> = {}): GradeLook {
  const out = { ...GRADE_OFF };
  for (const k of Object.keys(out) as (keyof GradeLook)[]) {
    const [lo, hi] = GRADE_RANGE[k], x = o[k];
    if (Number.isFinite(x)) out[k] = Math.min(hi, Math.max(lo, x as number));
  }
  out.curve = Math.round(out.curve);
  return out;
}
/** True when a knob changes the picture. */
export const gradeOn = (v: GradeLook) => v.ev !== 0 || v.curve > 0 || v.dither > 0;
/** True when the grade needs the table: exposure alone is one multiply. */
export const gradeBaked = (v: GradeLook) => v.curve > 0;

/** The settings of each curve. ACES has none: its constants are the standard. */
export const CURVE_KEYS: readonly (readonly (keyof GradeLook)[])[] = [
  [], ['knee'], ['white'], ['habWhite', 'habShoulder', 'habLinear', 'habAngle', 'habToe'], [], [], [],
  ['agxWhite', 'agxBlack', 'agxSlope', 'agxShoulder', 'agxToe'], ['pbrStart', 'pbrDesat'],
];
const OWNED = new Set<string>(CURVE_KEYS.flat());
/** True for a knob that does nothing at these values, so a panel can hide it. */
export function gradeIdle(k: string, v: Record<string, number>): boolean {
  if (k === 'mid') return !(v.curve > 0);
  return OWNED.has(k) && !(CURVE_KEYS[Math.round(v.curve)] as readonly string[]).includes(k);
}

const D = { ...GRADE_OFF, dither: 1 };
const r = (k: keyof GradeLook) => [GRADE_RANGE[k][0], GRADE_RANGE[k][1]] as const;
/** Grade's front: both backends take these keys. The rows follow the light to the screen. */
export const GRADE_FX = {
  id: 'colour',
  group: 'Colour grade',
  defaults: D,
  neutral: { dither: 0 },
  rows: [
    ['ev', 'Exposure', ...r('ev'), 0.05, D.ev, 'In stops, before the tone curve.'],
    ['curve', 'Tone curve', ...r('curve'), 1, D.curve, 'Maps scene light to the range of the screen.'],
    ['mid', 'Mid-grey', ...r('mid'), 0.005, D.mid, 'Screen luminance of an 18 % grey card. Scales the light before the curve, so curves compare at one level. 0 is the curve\u2019s own.'],
    ['knee', 'Shoulder start', ...r('knee'), 0.01, D.knee, 'Level above which the curve rolls off. Below it the picture is unchanged.'],
    ['white', 'White point', ...r('white'), 0.1, D.white, 'Scene light that becomes white, per channel.'],
    ['habWhite', 'White point', ...r('habWhite'), 0.1, D.habWhite, 'Scene light that becomes white. W in the published curve.'],
    ['habShoulder', 'Shoulder strength', ...r('habShoulder'), 0.01, D.habShoulder, 'A in the published curve.'],
    ['habLinear', 'Linear strength', ...r('habLinear'), 0.01, D.habLinear, 'B in the published curve.'],
    ['habAngle', 'Linear angle', ...r('habAngle'), 0.01, D.habAngle, 'C in the published curve.'],
    ['habToe', 'Toe strength', ...r('habToe'), 0.01, D.habToe, 'D in the published curve.'],
    ['agxWhite', 'White point', ...r('agxWhite'), 0.1, D.agxWhite, 'Stops above 18 % grey that become white.'],
    ['agxBlack', 'Black point', ...r('agxBlack'), 0.1, D.agxBlack, 'Stops below 18 % grey that become black.'],
    ['agxSlope', 'Contrast', ...r('agxSlope'), 0.02, D.agxSlope, 'Slope of the curve at 18 % grey.'],
    ['agxShoulder', 'Shoulder power', ...r('agxShoulder'), 0.05, D.agxShoulder, 'High holds the slope longer, then rolls off sharply.'],
    ['agxToe', 'Toe power', ...r('agxToe'), 0.05, D.agxToe, 'High holds the slope longer, then falls off sharply.'],
    ['pbrStart', 'Compression start', ...r('pbrStart'), 0.01, D.pbrStart, 'Level above which highlights compress. Below it base colours stay as they are.'],
    ['pbrDesat', 'Desaturation', ...r('pbrDesat'), 0.01, D.pbrDesat, 'How fast a compressed highlight turns white.'],
    ['dither', 'Dither', ...r('dither'), 0.05, D.dither, 'Noise before rounding to 8 bits, so dark gradients show no bands. 1 is one step of 255.'],
  ],
  sections: [
    ['Tone mapping', ['curve', 'ev', 'mid', ...CURVE_KEYS.flat()]],
    ['Output', ['dither']],
  ],
  parts: { curve: ['mid', ...CURVE_KEYS.flat()] },
  names: { curve: CURVE_NAMES },
  backends: { webgl2: 'grade-gl.js', webgpu: 'grade-tsl.js' },
} satisfies FxSpec;

/** output.js's functions and their curve here. Its AgX tints grey, so AgX here cannot match it. */
const OLD_CURVES: Readonly<Record<string, number>> = { none: 0, knee: 1, ouKnee: 1, ouFilm: 4, ouAces: 4, ouFilmAces: 5, ouAcesFit: 5 };
/** The grade that draws a call of output.js. Null when its curve is not one of ours. */
export function gradeFromOutput(o: { exposure?: unknown; curve?: unknown }): Partial<GradeLook> | null {
  const curve = OLD_CURVES[String(o.curve)];
  if (curve === undefined) return null;
  return typeof o.exposure === 'number' && o.exposure > 0 ? { curve, ev: Math.log2(o.exposure) } : { curve };
}
