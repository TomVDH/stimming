// Block water's front: the knobs of water.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { waves: 1, ringSize: 0.6, mirror: 1, share: 0.5, keep: 0.5, sky: 0.4, deep: 1, glitter: 0.07, lamps: 1, wake: 1, foam: 1, foamLife: 20 };
export const BLOCKWATER_FX = {
  id: 'blockwater', group: 'Block water', defaults: D,
  role: 'effect',
  takes: { seaTime: 'take(now)', lakeSwell: 'take(now)', lakeChop: 'take(now)', lakeSets: 'take(now)', rings: 'take(now)', key: 'key.position', keyColour: 'key.color', ambient: 'fill.color', lamps: 'uLampK' },
  partners: ['blocklight', 'blockskin', 'blockrain', 'puddlemirror'],
  needs: ['water', 'wetground'],
  neutral: { waves: 0, mirror: 0, glitter: 0, wake: 0, foam: 0 },
  rows: [
    ['waves', 'Wave slope', 0, 3, 0.01, D.waves, 'How steep the waves are, against what the weather asks for.'],
    ['ringSize', 'Ripple size', 0.1, 3, 0.01, D.ringSize, '1 makes rain rings up to 1.4 m wide.'],
    ['mirror', 'Reflections', 0, 1, 0.01, D.mirror, 'How much of the scene the water mirrors; at 0 % only the sky shows.'],
    ['share', 'Resolution', 0.1, 1, 0.05, D.share, 'The size of the mirror picture against the frame.'],
    ['keep', 'Smoothing', 0, 0.95, 0.01, D.keep, 'How much of the last mirror picture stays; high calms small lamps.'],
    ['sky', 'Sky intensity', 0, 2, 0.01, D.sky, 'How bright the sky is in the water.'],
    ['glitter', 'Sun glitter', 0, 1, 0.01, D.glitter, 'How bright the sun or the moon breaks on the waves.'],
    ['deep', 'Water brightness', 0, 3, 0.01, D.deep, 'How bright the water is under its surface.'],
    ['lamps', 'Lamp intensity', 0, 5, 0.01, D.lamps, 'How strongly the lamps light the water itself.'],
    ['wake', 'Wake waves', 0, 3, 0.01, D.wake, 'How high the waves are that a boat leaves.'],
    ['foam', 'White water', 0, 2, 0.01, D.foam, 'How much white water a boat leaves.'],
    ['foamLife', 'White water life', 2, 60, 1, D.foamLife, 'How long the white water stays before most of it is gone.'],
  ],
  units: { waves: [1, '×', 2], ringSize: [1, '×', 2], mirror: [100, ' %', 0], share: [100, ' %', 0], keep: [100, ' %', 0], sky: [1, '×', 2], glitter: [100, ' %', 0], deep: [1, '×', 2], lamps: [1, '×', 2], wake: [1, '×', 2], foam: [1, '×', 2], foamLife: [1, ' s', 0] },
  sections: [['Waves', ['waves', 'ringSize']], ['Mirror', ['mirror', 'share', 'keep', 'sky']], ['Light', ['glitter', 'deep', 'lamps']], ['Wake', ['wake', 'foam', 'foamLife']]],
} as const satisfies FxSpec;
