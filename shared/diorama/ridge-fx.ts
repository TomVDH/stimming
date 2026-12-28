// Far ridge's front: the knobs of ridge.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { gain: 1, high: 1, drop: 22, haze: 18, foot: 480, cloud: 1 };
export const FARRIDGE_FX = {
  id: 'farridge', group: 'Far ridge', defaults: D,
  role: 'effect',
  takes: { ambient: 'fill.color', cover: 'cover()' },
  partners: ['cutaway', 'blockrain', 'weather', 'daytime'],
  neutral: { gain: 0 },
  rows: [
    ['gain', 'Intensity', 0, 3, 0.01, D.gain, 'How bright the outlines are against the dark.'],
    ['high', 'Height scale', 0.2, 3, 0.01, D.high, '1 keeps the true angles over the horizon.'],
    ['drop', 'Offset down', 0, 80, 0.5, D.drop, 'How far the foot stands under the street.'],
    ['haze', 'Haze distance', 4, 60, 0.5, D.haze, 'Outlines farther off than this are paler.'],
    ['foot', 'Foot fade', 0, 1500, 10, D.foot, 'The land under this height fades out.'],
    ['cloud', 'Cloud fade', 0, 1, 0.01, D.cloud, 'How much rain clouds hide the tops.'],
  ],
  units: { gain: [1, '×', 2], high: [1, '×', 2], drop: [1, ' m', 1], haze: [1, ' km', 1], foot: [1, ' m', 0], cloud: [100, ' %', 0] },
  sections: [['Light', ['gain', 'haze', 'foot', 'cloud']], ['Place', ['high', 'drop']]],
} as const satisfies FxSpec;
