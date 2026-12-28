// The puddles' mirror's front: the knobs of puddle.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { share: 0.5, keep: 0.75, sky: 0.55 };
export const PUDDLEMIRROR_FX = {
  id: 'puddlemirror', group: 'Puddle mirror', defaults: D,
  role: 'pass',
  takes: { wet: 'uWet.x', rain: 'uWet.y', time: 'uWet.z', ambient: 'fill.color' },
  partners: ['blockskin', 'blocklight'],
  needs: ['wetground'],
  neutral: { share: 0 },
  rows: [
    ['share', 'Resolution', 0, 1, 0.05, D.share, 'The size of the mirror picture against the frame; 0 turns the mirror off.'],
    ['keep', 'Smoothing', 0, 0.95, 0.01, D.keep, 'How much of the last picture stays; high calms small bright lamps.'],
    ['sky', 'Sky intensity', 0, 2, 0.01, D.sky, 'How bright the sky is in the puddles.'],
  ],
  units: { share: [100, ' %', 0], keep: [100, ' %', 0], sky: [1, '×', 2] },
  sections: [['Mirror', ['share', 'keep', 'sky']]],
} as const satisfies FxSpec;
