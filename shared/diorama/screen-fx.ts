// The screen light's front: the knobs of screen.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { shade: 1, reach: 1.3, mirror: 1, steps: 28, far: 40, share: 0.5 };
export const BLOCKSCREEN_FX = {
  id: 'blockscreen', group: 'Block screen light', defaults: D,
  role: 'pass',
  takes: { wet: 'uWet' },
  partners: ['blocklight', 'puddlemirror', 'vehicles'],
  neutral: { shade: 0, mirror: 0 },
  rows: [
    ['shade', 'Contact shade', 0, 2, 0.05, D.shade, 'How dark a corner or the ground under a vehicle gets.'],
    ['reach', 'Shade reach', 0.2, 4, 0.05, D.reach, 'How far away a thing can be and still shade a point.'],
    ['mirror', 'Reflections', 0, 1, 0.05, D.mirror, 'How much paint, glass and wet ground mirror the picture itself.'],
    ['steps', 'Ray steps', 8, 64, 1, D.steps, 'How many looks each ray takes; few steps miss thin things.'],
    ['far', 'Ray length', 5, 80, 1, D.far, 'How far a ray goes before it takes the sky.'],
    ['share', 'Resolution', 0.2, 1, 0.05, D.share, 'The size of the small picture against the frame.'],
  ],
  units: { shade: [1, '×', 2], reach: [1, ' m', 2], mirror: [100, ' %', 0], far: [1, ' m', 0], share: [100, ' %', 0] },
  sections: [['Contact shade', ['shade', 'reach']], ['Reflections', ['mirror', 'steps', 'far']], ['Cost', ['share']]],
} as const satisfies FxSpec;
