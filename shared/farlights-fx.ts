// Far lights' front: the knobs of farlights-tsl.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { intensity: 1, size: 1, flicker: 1, leaves: 0.25, colour: 0.35, dance: 0.35 };

export const FARLIGHTS_FX = {
  id: 'farlights', group: 'Far lights', defaults: D,
  role: 'effect',
  takes: { lamps: 'set({ up })', time: 'set({ time })' },
  partners: ['daytime', 'surfaces', 'screenlight', 'fog'],
  neutral: { intensity: 0, flicker: 0, leaves: 0, colour: 0, dance: 0 },
  units: { intensity: [1, '\u00d7', 2], size: [1, ' px', 2], flicker: [1, '\u00d7', 2], leaves: [100, ' %', 0], colour: [100, ' %', 0], dance: [1, ' px', 2] },
  rows: [
    ['intensity', 'Intensity', 0, 4, 0.01, D.intensity, 'How bright the lamps are.'],
    ['size', 'Point size', 0.5, 4, 0.05, D.size, 'The smallest radius of a point. A larger point is dimmer, so its light stays the same.'],
    ['flicker', 'Flicker', 0, 3, 0.01, D.flicker, 'How much warm air makes the lights twinkle. It grows with distance; 1 is a mild evening.'],
    ['leaves', 'Behind leaves', 0, 1, 0.01, D.leaves, 'The share of lights that moving branches cover now and then.'],
    ['colour', 'Colour flicker', 0, 1, 0.01, D.colour, 'How far red and blue twinkle apart.'],
    ['dance', 'Image motion', 0, 2, 0.01, D.dance, 'How far a light jumps about at ten kilometres.'],
  ],
  sections: [['Light', ['intensity', 'size']], ['Air', ['flicker', 'colour', 'dance', 'leaves']]],
  // One file draws on both backends.
  backends: { webgpu: 'farlights-tsl.js', webgl2: 'farlights-tsl.js' },
} as const satisfies FxSpec;

export type FarLightsValues = { -readonly [K in keyof typeof FARLIGHTS_FX.defaults]: number };

/** Linear RGB of each sort of lamp, brightest channel 1. */
export const LAMP_COLOURS = {
  led: [1, 0.80, 0.56], sodium: [1, 0.42, 0.10], flood: [0.92, 0.97, 1], house: [1, 0.62, 0.30], beacon: [1, 0.05, 0.02],
} as const;

/**
 * How much a light twinkles, as the spread of the natural logarithm of its brightness.
 * It grows with distance to the power 11/12, as weak turbulence does (Rytov), and levels off near 0.6.
 */
export function twinkleSpread(metres: number, flicker: number = D.flicker): number {
  const s = 0.085 * flicker * (Math.max(metres, 0) / 1000) ** (11 / 12);
  return s / Math.sqrt(1 + (s / 0.6) ** 2);
}
