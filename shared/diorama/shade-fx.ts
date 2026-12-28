// The traced shadows' front: the knobs of shade.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { share: 0.5, wide: 0.4 };
export const BLOCKSHADE_FX = {
  id: 'blockshade', group: 'Traced shadows', defaults: D,
  role: 'pass',
  takes: { key: 'uKey' },
  partners: ['blocklight', 'vehicles', 'folk'],
  neutral: { share: 0 },
  rows: [
    ['share', 'Resolution', 0, 1, 0.05, D.share, 'The size of the traced picture against the frame; 0 leaves the shadow map alone.'],
    ['wide', 'Edge softness', 0, 2, 0.05, D.wide, 'How soft a traced edge is, against the softness of the big shadows.'],
  ],
  units: { share: [100, ' %', 0], wide: [1, '×', 2] },
  sections: [['Rays', ['share', 'wide']]],
} as const satisfies FxSpec;
