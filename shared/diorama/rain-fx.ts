// The block rain's front: the knobs of rain.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { amount: 1, wide: 0.42, near: 0.7, lamps: 3 };
export const BLOCKRAIN_FX = {
  id: 'blockrain', group: 'Block rain', defaults: D,
  role: 'effect',
  takes: { dt: 'step(dt, rain, wind)', rain: 'step(dt, rain, wind)', wind: 'step(dt, rain, wind)', ambient: 'fill.color', lamps: 'uLampK' },
  partners: ['blocklight', 'puddlemirror', 'wetground'],
  needs: ['precip'],
  neutral: { amount: 0 },
  rows: [
    ['amount', 'Density', 0, 1, 0.01, D.amount, 'How many of the drops fall.'],
    ['wide', 'Far intensity', 0, 1.5, 0.01, D.wide, 'How bright the drops over the whole block are.'],
    ['near', 'Near intensity', 0, 1.5, 0.01, D.near, 'How bright the denser drops round the point in view are.'],
    ['lamps', 'Lamp intensity', 0, 10, 0.1, D.lamps, 'How strongly the street lamps light the drops.'],
  ],
  units: { amount: [100, ' %', 0], wide: [1, '×', 2], near: [1, '×', 2], lamps: [1, '×', 1] },
  sections: [['Drops', ['amount', 'wide', 'near']], ['Light', ['lamps']]],
} as const satisfies FxSpec;
