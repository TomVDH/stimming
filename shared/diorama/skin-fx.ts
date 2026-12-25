// The block surfaces' front: the knobs of skin.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { detail: 1, relief: 0.8, shine: 0.7 };
export const SKIN_FX = {
  id: 'blockskin', group: 'Block surfaces', defaults: D,
  role: 'part',
  takes: { wet: 'uWet.x', rain: 'uWet.y', time: 'uWet.z' },
  partners: ['wetground'],
  neutral: { detail: 0, relief: 0, shine: 0 },
  rows: [
    ['detail', 'Detail', 0, 1, 0.01, D.detail, 'How much of each surface shows; 0 is one plain tone.'],
    ['relief', 'Relief', 0, 3, 0.01, D.relief, 'How deep the joints, the grit and the grain look.'],
    ['shine', 'Sky reflection', 0, 3, 0.01, D.shine, 'How strongly metal and glass mirror the sky.'],
  ],
  units: { detail: [100, ' %', 0], relief: [1, '×', 2], shine: [1, '×', 2] },
  sections: [['Surface', ['detail', 'relief', 'shine']]],
} as const satisfies FxSpec;
