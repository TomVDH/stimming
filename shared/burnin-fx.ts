// Burnt-in titles' front: the knobs of burnin-tsl.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = {
  light: 0.74, fresh: 0.6, tint: 0.55, reach: 0.7,
  ground: 0.022, pool: 0.94, spread: 175,
  soft: 1.1, register: 0.4, glow: 0.5,
  grain: 0.3, grainSize: 1.8, fps: 12, through: 0.35,
};
export const BURNIN_FX = {
  id: 'burnin', role: 'pass', group: 'Burnt-in titles', defaults: D,
  neutral: { fresh: 0, tint: 0, pool: 0, soft: 0, register: 0, glow: 0, grain: 0, through: 0 },
  units: { fps: [1, ' fps', 0], tint: [100, ' %', 0], reach: [100, ' %', 0], pool: [100, ' %', 0], through: [100, ' %', 0] },
  rows: [
    ['light', 'Title luminance', 0, 1.5, 0.01, D.light, 'Linear light of the letters.'],
    ['fresh', 'Type-on flare', 0, 2, 0.01, D.fresh, 'Extra light in a letter as it appears.'],
    ['tint', 'Scene tint', 0, 1, 0.01, D.tint, 'Share of the picture\u2019s own colour in the letters.'],
    ['reach', 'Tint sample width', 0, 1, 0.01, D.reach, '0 samples near the letters, 1 the whole picture.'],
    ['ground', 'Luminance ceiling', 0, 0.5, 0.005, D.ground, 'The most linear light behind the letters. A darker picture stays as it is.'],
    ['pool', 'Background density', 0, 1, 0.01, D.pool, 'Strength of the shade behind the letters.'],
    ['spread', 'Background feather', 10, 400, 5, D.spread, 'How far the shade runs past the letters, in thousandths of the frame height.'],
    ['soft', 'Edge blur', 0, 6, 0.05, D.soft, 'Radius in thousandths of the frame height.'],
    ['register', 'Lateral colour', 0, 4, 0.05, D.register, 'Red and blue offset, in thousandths of the frame height.'],
    ['glow', 'Halation', 0, 2, 0.01, D.glow, 'Light that spreads round the letters.'],
    ['grain', 'Grain', 0, 1, 0.01, D.grain, 'Grain strength in the letters.'],
    ['grainSize', 'Grain size', 0.5, 6, 0.1, D.grainSize, 'In thousandths of the frame height.'],
    ['fps', 'Grain rate', 1, 30, 1, D.fps, 'New grain each second.'],
    ['through', 'Scene texture', 0, 1, 0.01, D.through, 'Share of the picture\u2019s own noise and lines in the letters.'],
  ],
  sections: [
    ['Light', ['light', 'fresh', 'tint', 'reach']],
    ['Background', ['ground', 'pool', 'spread']],
    ['Optics', ['soft', 'register', 'glow']],
    ['Emulsion', ['grain', 'grainSize', 'fps', 'through']],
  ],
} as const satisfies FxSpec;
