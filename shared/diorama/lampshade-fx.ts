// The lamp shadows' front: the knobs of lampshade.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { strength: 2.5, size: 0.5 };
export const LAMPSHADE_FX = {
  id: 'lampshade', group: 'Lamp shadows', defaults: D,
  role: 'pass',
  takes: { lamps: 'uLampK' },
  partners: ['blockshade', 'blocklight', 'vehicles', 'folk'],
  neutral: { strength: 0 },
  rows: [
    ['strength', 'Strength', 0, 4, 0.1, D.strength, 'How dark a lamp\'s shadow is; 1 is true to life, and more reads better at night.'],
    ['size', 'Lamp size', 0.05, 2, 0.05, D.size, 'How wide a lamp is: a wider one makes softer shadows.'],
  ],
  units: { strength: [1, '×', 1], size: [1, ' m', 2] },
  sections: [['Shadows', ['strength', 'size']]],
} as const satisfies FxSpec;
