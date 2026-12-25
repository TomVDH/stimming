// Glow's front: the options of bloomChain().render() in glow.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { threshold: 0.8, cap: 6, levels: 5, strength: 0.6, falloff: 0, knee: 0 };

export const GLOW_FX = {
  id: 'glow', role: 'pass', needs: ['flashguard'], group: 'Glow', defaults: D,
  neutral: { strength: 0 },
  units: { falloff: [100, ' %', 0], knee: [100, ' %', 0] },
  rows: [
    ['threshold', 'Threshold', 0, 2, 0.001, D.threshold, 'Light above this level blooms.'],
    ['cap', 'Clamp', 1, 64, 0.1, D.cap, 'The most one pixel adds to the bloom.'],
    ['levels', 'Mip levels', 2, 6, 1, D.levels, 'Blur steps. More steps make a wider glow.'],
    ['strength', 'Strength', 0, 2, 0.001, D.strength, 'How much bloom is mixed into the picture. 0 is off.'],
    ['falloff', 'Falloff', 0, 1, 0.01, D.falloff, 'Weakens the wide levels, so the glow stays tight.'],
    ['knee', 'Soft knee', 0, 1, 0.01, D.knee, 'Eases light in round the threshold, as a share of it.'],
  ],
  sections: [['Bloom', ['strength', 'levels', 'falloff']], ['Bright pass', ['threshold', 'knee', 'cap']]],
} as const satisfies FxSpec;
