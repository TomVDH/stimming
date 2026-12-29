// The cutaway's front: the knobs of cut.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { time: 0.6, angle: 14 };
export const CUTAWAY_FX = {
  id: 'cutaway', group: 'Cutaway', defaults: D,
  role: 'part',
  partners: ['blockskin', 'blocklight', 'vehicles'],
  rows: [
    ['time', 'Opening time', 0.1, 3, 0.05, D.time, 'How long a wall takes to sink or to rise.'],
    ['angle', 'Opening angle', 0, 40, 1, D.angle, 'How far past a wall\'s edge the camera turns before the wall sinks.'],
  ],
  units: { time: [1, ' s', 2], angle: [1, '°', 0] },
  sections: [['Walls', ['time', 'angle']]],
} as const satisfies FxSpec;
