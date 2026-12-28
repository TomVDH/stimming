// The fountain's front: the knobs of fountain.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { amount: 1, rise: 1, spread: 1.6, width: 1.6, pattern: 1, sink: 0.6, period: 7, splash: 0.7, light: 1, lamps: 1.5, drift: 1 };
export const FOUNTAIN_FX = {
  id: 'fountain', group: 'Fountain', defaults: D,
  role: 'effect',
  takes: { dt: 'step(dt, wind)', wind: 'step(dt, wind)', key: 'key.position', keyColour: 'key.color', ambient: 'fill.color', lamps: 'uLampK' },
  partners: ['blocklight', 'blockrain', 'puddlemirror'],
  needs: ['precip'],
  neutral: { amount: 0 },
  rows: [
    ['amount', 'Density', 0, 1, 0.01, D.amount, 'How many of the drops fly.'],
    ['rise', 'Height', 0.2, 3, 0.01, D.rise, 'How high the jets rise, against the height the scene gives them.'],
    ['spread', 'Spread', 0, 12, 0.1, D.spread, 'How far a jet opens to the sides.'],
    ['width', 'Drop size', 0.4, 4, 0.05, D.width, 'The radius of a drop.'],
    ['pattern', 'Pattern', 0, 2, 1, D.pattern, 'How the jets change with time.'],
    ['sink', 'Pattern depth', 0, 1, 0.01, D.sink, 'How far a jet sinks between two waves or bursts. At 0 % it never sinks.'],
    ['period', 'Period', 1, 20, 0.1, D.period, 'The time from one wave or burst to the next.'],
    ['splash', 'Splash', 0, 1, 0.01, D.splash, 'The drops, the foam and the rings where the water lands.'],
    ['light', 'Intensity', 0, 3, 0.01, D.light, 'How bright the sun and the sky make the water.'],
    ['lamps', 'Lamp intensity', 0, 10, 0.1, D.lamps, 'How strongly the street lamps light the water.'],
    ['drift', 'Wind drift', 0, 3, 0.01, D.drift, 'How far the wind carries the drops.'],
  ],
  names: { pattern: ['Steady', 'Wave', 'Bursts'] },
  nameTips: { pattern: ['Every jet keeps its height.', 'A wave of height runs over the jets.', 'Each jet stops and starts, so the water flies in pieces.'] },
  units: { amount: [100, ' %', 0], rise: [1, '×', 2], spread: [1, '°', 1], width: [1, ' cm', 1], sink: [100, ' %', 0], period: [1, ' s', 1], splash: [100, ' %', 0], light: [1, '×', 2], lamps: [1, '×', 1], drift: [1, '×', 2] },
  sections: [['Jets', ['amount', 'rise', 'spread', 'width', 'splash']], ['Motion', ['pattern', 'sink', 'period', 'drift']], ['Light', ['light', 'lamps']]],
} as const satisfies FxSpec;
