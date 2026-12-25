// The block light's front: the knobs of the diorama's light, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { room: 1.6, sun: 0.03 };
export const BLOCKLIGHT_FX = {
  id: 'blocklight', group: 'Block light', defaults: D,
  role: 'effect',
  takes: { key: 'uKey', keyColour: 'uKeyC', ambient: 'uSky', lamps: 'uLampK' },
  partners: ['probegi', 'vehicles'],
  neutral: { room: 0, sun: 0 },
  rows: [
    ['room', 'Room light', 0, 6, 0.05, D.room, 'How bright the lit ceilings indoors and underground are.'],
    ['sun', 'Shadow softness', 0, 0.2, 0.002, D.sun, 'How fast a shadow\'s edge widens with the way from what casts it.'],
  ],
  units: { room: [1, '×', 2] },
  sections: [['Light', ['room', 'sun']]],
} as const satisfies FxSpec;
