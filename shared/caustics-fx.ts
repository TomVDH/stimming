// Caustics' front: the knobs of caustics.ts and its ray maths, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { gain: 1, ior: 4 / 3, disp: 0.025, contrast: 1.5, cap: 18 };

export const CAUSTICS_FX = {
  id: 'caustics', role: 'part', takes: { key: 'draw({ light })' }, partners: ['waters'], group: 'Caustics', defaults: D,
  neutral: { gain: 0, disp: 0, contrast: 1 },
  units: { ior: [1, '', 3], disp: [1, '', 3], cap: [1, '×', 0] },
  rows: [
    ['gain', 'Slope gain', 0, 4, 0.01, D.gain, 'Scales the slope of the water before the light bends; 0 is flat water with even light.'],
    ['ior', 'Index of refraction', 1, 2, 0.001, D.ior, 'How much the water bends light; water is 1.333, and 1 does not bend it.'],
    ['disp', 'Dispersion', 0, 0.1, 0.001, D.disp, 'Bends blue more than red, so bright lines get colour fringes; real water is near 0.003.'],
    ['contrast', 'Contrast', 0.5, 3, 0.05, D.contrast, 'The exponent on the light; above 1, bright lines sharpen and the shade deepens.'],
    ['cap', 'Peak limit', 1, 64, 1, D.cap, 'The brightest that a line can get, against flat water.'],
  ],
  sections: [['Refraction', ['gain', 'ior', 'disp']], ['Light', ['contrast', 'cap']]],
} as const satisfies FxSpec;

export type CausticsValues = { -readonly [K in keyof typeof CAUSTICS_FX.defaults]: number };

/** Air over water index for red, green and blue. Red bends least. */
export const csEta = ({ ior, disp }: Pick<CausticsValues, 'ior' | 'disp'>): [number, number, number] =>
  [Math.min(1, 1 / ior + disp), 1 / ior, 1 / ior - disp];

/**
 * The light ray under the water, as a unit vector. y points up.
 * @param light  The direction to the light, as a unit vector.
 * @param slope  The slope of the water along x and z.
 */
export function csRay(light: readonly [number, number, number], slope: readonly [number, number], eta: number): [number, number, number] {
  const l = Math.hypot(slope[0], 1, slope[1]), n = [-slope[0] / l, 1 / l, -slope[1] / l] as const;
  const c = light[0] * n[0] + light[1] * n[1] + light[2] * n[2];
  const k = eta * c - Math.sqrt(Math.max(0, 1 - eta * eta * (1 - c * c)));
  return [k * n[0] - eta * light[0], k * n[1] - eta * light[1], k * n[2] - eta * light[2]];
}

/** The depth in metres where a wave of this steepest slope and length focuses light from overhead. */
export const csFocus = (slope: number, length: number, eta: number): number => length / (2 * Math.PI * slope * (1 - eta));
