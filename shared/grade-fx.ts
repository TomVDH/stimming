// Grade: exposure, white balance, primaries, curves, split tone and the tone curve, from scene light to the screen. The front (GRADE_FX) and no renderer.
// gradecolour.ts holds the grading, tonemap.ts the curves.
// gradelut.ts bakes both into one 3D table that both backends read.
// grade-gl.ts draws it on raw WebGL2, grade-tsl.ts on WebGPURenderer.
// It stands last in a frame, before Film and Lens: those two work on the finished picture.
// With a film stock on, set curve to 0: the stock has its own tone curve.
//
// Use:
//   grade.set({ curve: 7, ev: 0.5 });          // AgX, half a stop up
import type { FxSpec } from './fx-spec.js';

/** The tone curves, in the order tonemap.ts lists them. */
export const CURVE_NAMES = ['None', 'Soft knee', 'Reinhard', 'Hable', 'ACES (Narkowicz)', 'ACES (Hill)', 'ACES 2.0', 'AgX', 'PBR Neutral'] as const;

/** The overlays of gradecheck.ts. */
export const CHECK_NAMES = ['Off', 'False colour', 'Clipping'] as const;

/** The colour wheels. Each has a level for all channels, a tint and the tint's hue. */
export const WHEELS = ['offset', 'lift', 'gamma', 'gain'] as const;
type Wheel = (typeof WHEELS)[number];
/** The curves: luma, then each channel. Each has an amount and five points from black to 6 stops over grey. */
export const CURVES = ['curY', 'curR', 'curG', 'curB'] as const;
type Curve = (typeof CURVES)[number];
export const CURVE_POINTS = [0, 1, 2, 3, 4] as const;
/** Hue against saturation has a point at red, yellow, green, cyan, blue and magenta. */
export const HUE_POINTS = [0, 1, 2, 3, 4, 5] as const;

export type GradeLook = {
  /** Stops of light before the curve. */
  ev: number;
  /** White balance: mired toward orange, and Duv times -1000 toward magenta. */
  temp: number; tint: number;
  /** Slope over ACEScct, and the stops from 18 % grey that it turns about. */
  contrast: number; pivot: number;
  /** Chroma, and the chroma of weak colours. */
  sat: number; vib: number;
  /** Hue against saturation, as a share of its points. */
  hueSat: number;
  /** Split tone: the tint of shadows and of highlights, each hue, and the stops from 18 % grey where they meet. */
  shC: number; shH: number; hiC: number; hiH: number; split: number;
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
  /** What stands in place of the picture: a place in CHECK_NAMES. */
  check: number;
  /** Noise before the 8-bit screen, in steps of 1/255. */
  dither: number;
} & Record<Wheel | `${Wheel}C` | `${Wheel}H` | Curve | `${Curve}${(typeof CURVE_POINTS)[number]}` | `hueSat${(typeof HUE_POINTS)[number]}`, number>;

/** Every knob where the picture stays as it was. The curves' own constants stand at their published values. */
export const GRADE_OFF: Readonly<GradeLook> = {
  temp: 0, tint: 0,
  offset: 0, offsetC: 0, offsetH: 0, lift: 0, liftC: 0, liftH: 0, gamma: 1, gammaC: 0, gammaH: 0, gain: 1, gainC: 0, gainH: 0,
  contrast: 1, pivot: 0, sat: 1, vib: 0,
  // Each amount is 0, so these points wait: an S for luma, a cross-process set for the channels.
  curY: 0, curY0: 0, curY1: -0.5, curY2: 0, curY3: 0.4, curY4: 0,
  curR: 0, curR0: -0.2, curR1: -0.5, curR2: 0, curR3: 0.4, curR4: 0.2,
  curG: 0, curG0: 0, curG1: -0.3, curG2: 0, curG3: 0.3, curG4: 0,
  curB: 0, curB0: 0.4, curB1: 0.4, curB2: 0, curB3: -0.4, curB4: -0.5,
  hueSat: 0, hueSat0: 0, hueSat1: -0.2, hueSat2: -0.5, hueSat3: 0.3, hueSat4: 0.2, hueSat5: -0.3,
  shC: 0, shH: 200, hiC: 0, hiH: 35, split: 0,
  ev: 0, curve: 0, mid: 0, knee: 0.8, white: 4,
  habShoulder: 0.15, habLinear: 0.5, habAngle: 0.1, habToe: 0.2, habWhite: 11.2,
  agxBlack: 10, agxWhite: 6.5, agxSlope: 2, agxToe: 3, agxShoulder: 3.25,
  pbrStart: 0.8, pbrDesat: 0.15, check: 0, dither: 0,
};
/** The range of each value, low then high. */
export const GRADE_RANGE: Readonly<Record<keyof GradeLook, readonly [number, number]>> = {
  temp: [-200, 200], tint: [-40, 40],
  offset: [-0.3, 0.3], offsetC: [0, 1], offsetH: [0, 360], lift: [-0.3, 0.3], liftC: [0, 1], liftH: [0, 360],
  gamma: [0.5, 1.5], gammaC: [0, 1], gammaH: [0, 360], gain: [0.5, 1.5], gainC: [0, 1], gainH: [0, 360],
  contrast: [0.5, 2], pivot: [-4, 4], sat: [0, 2], vib: [-1, 1],
  curY: [0, 1], curY0: [-3, 3], curY1: [-3, 3], curY2: [-3, 3], curY3: [-3, 3], curY4: [-3, 3],
  curR: [0, 1], curR0: [-3, 3], curR1: [-3, 3], curR2: [-3, 3], curR3: [-3, 3], curR4: [-3, 3],
  curG: [0, 1], curG0: [-3, 3], curG1: [-3, 3], curG2: [-3, 3], curG3: [-3, 3], curG4: [-3, 3],
  curB: [0, 1], curB0: [-3, 3], curB1: [-3, 3], curB2: [-3, 3], curB3: [-3, 3], curB4: [-3, 3],
  hueSat: [0, 1], hueSat0: [-1, 1], hueSat1: [-1, 1], hueSat2: [-1, 1], hueSat3: [-1, 1], hueSat4: [-1, 1], hueSat5: [-1, 1],
  shC: [0, 1], shH: [0, 360], hiC: [0, 1], hiH: [0, 360], split: [-4, 4],
  ev: [-6, 6], curve: [0, CURVE_NAMES.length - 1], mid: [0, 0.5], knee: [0.3, 0.98], white: [1, 32],
  habShoulder: [0.05, 1], habLinear: [0.1, 1], habAngle: [0.01, 1], habToe: [0.05, 1], habWhite: [1, 32],
  agxBlack: [4, 14], agxWhite: [3, 10], agxSlope: [1.5, 4], agxToe: [1.2, 6], agxShoulder: [1.2, 6],
  pbrStart: [0.3, 0.95], pbrDesat: [0, 1], check: [0, CHECK_NAMES.length - 1], dither: [0, 2],
};

/** Fills the missing values from GRADE_OFF and clamps each to its range. */
export function gradeLook(o: Partial<GradeLook> = {}): GradeLook {
  const out = { ...GRADE_OFF };
  for (const k of Object.keys(out) as (keyof GradeLook)[]) {
    const [lo, hi] = GRADE_RANGE[k], x = o[k];
    if (Number.isFinite(x)) out[k] = Math.min(hi, Math.max(lo, x as number));
  }
  out.curve = Math.round(out.curve);
  out.check = Math.round(out.check);
  return out;
}
/** The amounts of the grading before the curve. At GRADE_OFF each does nothing. */
const AMOUNTS = ['temp', 'tint', ...WHEELS, 'offsetC', 'liftC', 'gammaC', 'gainC', 'contrast', 'sat', 'vib', 'shC', 'hiC'] as const;
/** True when a curve has an amount and a point off its line. */
export const curveOn = (v: GradeLook, k: Curve) => v[k] > 0 && CURVE_POINTS.some(i => v[`${k}${i}`] !== 0);
export const hueSatOn = (v: GradeLook) => v.hueSat > 0 && HUE_POINTS.some(i => v[`hueSat${i}`] !== 0);
/** True when a knob changes the picture. */
export const gradeOn = (v: GradeLook) => v.ev !== 0 || v.dither > 0 || v.check > 0 || gradeBaked(v);
/** True when the grade needs the table: exposure alone is one multiply. */
export const gradeBaked = (v: GradeLook) => v.curve > 0 || AMOUNTS.some(k => v[k] !== GRADE_OFF[k]) || CURVES.some(k => curveOn(v, k)) || hueSatOn(v);

/** The settings of each curve. ACES has none: its constants are the standard. */
export const CURVE_KEYS: readonly (readonly (keyof GradeLook)[])[] = [
  [], ['knee'], ['white'], ['habWhite', 'habShoulder', 'habLinear', 'habAngle', 'habToe'], [], [], [],
  ['agxWhite', 'agxBlack', 'agxSlope', 'agxShoulder', 'agxToe'], ['pbrStart', 'pbrDesat'],
];
const OWNED = new Set<string>(CURVE_KEYS.flat());
const points = (k: Curve) => CURVE_POINTS.map(i => `${k}${i}` as const);
const HUES = HUE_POINTS.map(i => `hueSat${i}` as const);
/** An amount's own settings. */
const PARTS = {
  offsetC: ['offsetH'], liftC: ['liftH'], gammaC: ['gammaH'], gainC: ['gainH'], contrast: ['pivot'],
  curY: points('curY'), curR: points('curR'), curG: points('curG'), curB: points('curB'), hueSat: HUES, shC: ['shH'], hiC: ['hiH', 'split'],
};
const PART_OF = Object.fromEntries(Object.entries(PARTS).flatMap(([by, list]) => list.map(k => [k, by as keyof GradeLook])));
/** True for a knob that does nothing at these values, so a panel can hide it. */
export function gradeIdle(k: string, v: Record<string, number>): boolean {
  if (k === 'mid') return !(v.curve > 0);
  // The place where two tints meet serves both.
  if (k === 'split') return !(v.shC > 0 || v.hiC > 0);
  if (PART_OF[k]) return v[PART_OF[k]] === GRADE_OFF[PART_OF[k]];
  return OWNED.has(k) && !(CURVE_KEYS[Math.round(v.curve)] as readonly string[]).includes(k);
}

const D = { ...GRADE_OFF, dither: 1 };
/** A wheel's three rows. */
const wheel = (k: Wheel, label: string, hint: string) => [
  [k, label, ...r(k), 0.005, D[k], hint],
  [`${k}C`, `${label} tint`, ...r(`${k}C`), 0.01, 0, 'Distance from the centre of the wheel. Grey keeps its luminance.'],
  [`${k}H`, `${label} hue`, ...r(`${k}H`), 1, 0, 'Direction on the wheel: 0 is red, 120 green, 240 blue.'],
] as const;
/** A curve's rows. */
const curve = (k: Curve, label: string, hint: string) => [
  [k, label, ...r(k), 0.01, 0, hint],
  ...(['Black', '\u22123 EV', 'Mid-grey', '+3 EV', '+6 EV'] as const).map((n, i) => {
    const p = points(k)[i];
    return [p, n, ...r(p), 0.05, D[p], i ? 'Shift of this point, in stops. The curve never turns back.' : 'Shift of black, in stops of the log scale. Plus gives matte blacks.'] as const;
  }),
] as const;
const r = (k: keyof GradeLook) => [GRADE_RANGE[k][0], GRADE_RANGE[k][1]] as const;
/** Grade's front: both backends take these keys. The rows follow the light to the screen. */
export const GRADE_FX = {
  id: 'colour', role: 'pass', partners: ['film'], takes: { exposure: 'ev' },
  group: 'Colour grade',
  defaults: D,
  neutral: { dither: 0 },
  units: { white: [1, '×', 1], habWhite: [1, '×', 1], agxWhite: [1, ' EV', 1], dither: [1, ' LSB', 2], sat: [100, ' %', 0], offsetC: [100, ' %', 0], offsetH: [1, '°', 0], liftC: [100, ' %', 0], liftH: [1, '°', 0], gammaC: [100, ' %', 0], gammaH: [1, '°', 0], gainC: [100, ' %', 0], gainH: [1, '°', 0], curY: [100, ' %', 0], curR: [100, ' %', 0], curG: [100, ' %', 0], curB: [100, ' %', 0], hueSat: [100, ' %', 0], shC: [100, ' %', 0], hiC: [100, ' %', 0], shH: [1, '°', 0], hiH: [1, '°', 0] },
  rows: [
    ['ev', 'Exposure', ...r('ev'), 0.05, D.ev, 'In stops, before the tone curve.'],
    ['curve', 'Tone curve', ...r('curve'), 1, D.curve, 'Maps scene light to the range of the screen.'],
    ['mid', 'Mid-grey', ...r('mid'), 0.005, D.mid, 'Screen luminance of an 18 % grey card, so curves compare at one level. 0 is the curve\u2019s own.'],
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
    ['temp', 'Temperature', ...r('temp'), 1, D.temp, 'Shifts the white along the blackbody line. Plus is warmer. \u2212159 makes 3200 K light neutral.'],
    ['tint', 'Tint', ...r('tint'), 0.5, D.tint, 'Shift of the white across the blackbody line, in thousandths of Duv. Plus is magenta, minus green.'],
    ...wheel('lift', 'Lift', 'Raises or lowers the shadows. The white end stays.'),
    ...wheel('gamma', 'Gamma', 'Raises or lowers the midtones. Black and the white end stay.'),
    ...wheel('gain', 'Gain', 'Scales the highlights. Black stays.'),
    ...wheel('offset', 'Offset', 'Moves every level by the same amount, as printer lights do.'),
    ['contrast', 'Contrast', ...r('contrast'), 0.01, D.contrast, 'Slope of the picture in stops, per channel. The pivot stays.'],
    ['pivot', 'Pivot', ...r('pivot'), 0.05, D.pivot, 'Level that contrast leaves alone, in stops from 18 % grey.'],
    ...curve('curY', 'Luma curve', 'How much of the curve acts. It moves luminance; hue and chromaticity hold.'),
    ...curve('curR', 'Red curve', 'How much of the curve acts on the red channel.'),
    ...curve('curG', 'Green curve', 'How much of the curve acts on the green channel.'),
    ...curve('curB', 'Blue curve', 'How much of the curve acts on the blue channel.'),
    ['hueSat', 'Hue vs saturation', ...r('hueSat'), 0.01, D.hueSat, 'How much of the curve acts. It scales the chroma of each hue, in Oklab.'],
    ...(['Red', 'Yellow', 'Green', 'Cyan', 'Blue', 'Magenta'] as const).map((n, i) => [HUES[i], n, ...r(HUES[i]), 0.01, D[HUES[i]], 'Change of chroma at this hue. \u2212100 % is grey.'] as const),
    ['shC', 'Shadow tint', ...r('shC'), 0.01, D.shC, 'Chroma added to the shadows. Luminance holds.'],
    ['shH', 'Shadow hue', ...r('shH'), 1, D.shH, 'Direction on the wheel: 0 is red, 120 green, 240 blue.'],
    ['hiC', 'Highlight tint', ...r('hiC'), 0.01, D.hiC, 'Chroma added to the highlights. Luminance holds.'],
    ['hiH', 'Highlight hue', ...r('hiH'), 1, D.hiH, 'Direction on the wheel: 0 is red, 120 green, 240 blue.'],
    ['split', 'Balance', ...r('split'), 0.05, D.split, 'Level where the two tints meet, in stops from 18 % grey.'],
    ['sat', 'Saturation', ...r('sat'), 0.01, D.sat, 'Chroma of every colour, in Oklab. Hue and lightness hold. 0 is monochrome.'],
    ['vib', 'Vibrance', ...r('vib'), 0.01, D.vib, 'Chroma of weak colours. Strong colours and skin tones move less.'],
    ['check', 'Overlay', ...r('check'), 1, D.check, 'Shows levels in place of the picture.'],
    ['dither', 'Dither', ...r('dither'), 0.05, D.dither, 'Noise before rounding to 8 bits, so dark gradients show no bands. 1 is one step of 255.'],
  ],
  sections: [
    ['Tone mapping', ['curve', 'ev', 'mid', ...CURVE_KEYS.flat()]],
    ['White balance', ['temp', 'tint']],
    ['Primaries', (['lift', 'gamma', 'gain', 'offset'] as const).flatMap(k => [k, `${k}C`, `${k}H`])],
    ['Contrast and saturation', ['contrast', 'pivot', 'sat', 'vib']],
    ['Curves', [...CURVES.flatMap(k => [k, ...points(k)]), 'hueSat', ...HUES]],
    ['Split tone', ['shC', 'shH', 'hiC', 'hiH', 'split']],
    ['Output', ['check', 'dither']],
  ],
  parts: { curve: ['mid', ...CURVE_KEYS.flat()], ...PARTS },
  names: { curve: CURVE_NAMES, check: CHECK_NAMES },
  nameTips: {
    curve: [
      'No curve: light over 1 clips.', 'Linear to the shoulder, then an exponential roll-off.', 'Extended Reinhard, per channel. Reinhard and others, 2002.',
      'Filmic curve with toe and shoulder, per channel. John Hable, 2010.', 'Fit of the ACES 1.0 curve, per channel. Krzysztof Narkowicz, 2015.',
      'Fit of the ACES 1.0 RRT and ODT with their matrices. Stephen Hill.', 'Academy output transform for SDR Rec.709 at 100 nits. Tone and chroma compress apart; hue holds.',
      'Troy Sobotka. Log curve per channel in an inset gamut: bright colours desaturate toward white.', 'Khronos. Colours under the compression start keep their value; highlights desaturate.',
    ],
    check: ['The picture.', 'A colour for each band of luma. Green is 18 % grey, pink one stop over it.', 'Pixels with a channel at 0 or 255 on an 8-bit screen.'],
  },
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
