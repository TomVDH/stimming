// Surge's front: a dense cloud that runs over the ground, and no renderer. Both backends take these keys.
// surge-tsl.ts is the main version, for WebGPU. surge.ts is its WebGL2 twin. surge-map.ts says when the front reaches each place.
// Volcano's ash flow is the reference. Lengths are metres.
import type { FxSpec } from './fx-spec.js';

/** The cloud's numbers. The first four shape its run over the ground; a change there makes a new map. */
export const SURGE = {
  speed: 90, release: 300, friction: 0.24, ragged: 170,
  height: 260, lobe: 130, depth: 0.95, fine: 0.5, overhang: 0.6,
  roll: 0.55, rise: 7, growth: 1.1, life: 110,
  density: 0.03, colour: 0,
};
export type SurgeValues = { -readonly [K in keyof typeof SURGE]: number };
/** What each colour of the cloud throws back, in linear light: ash, snow, dry dust. */
export const SURGE_TINTS: readonly (readonly [number, number, number])[] = [[0.25, 0.222, 0.2], [0.9, 0.92, 0.95], [0.56, 0.4, 0.25]];
/** The knobs that surgeMap() reads. */
export const SURGE_RUN = ['speed', 'release', 'friction'] as const;

export const SURGE_FX = {
  id: 'surge', role: 'effect', group: 'Surge', defaults: SURGE,
  takes: { key: 'sunDir', keyColour: 'sun', ambient: 'sky', time: 'to(seconds)' }, partners: ['daytime', 'explosion', 'volnoise'],
  neutral: { depth: 0, fine: 0, overhang: 0, ragged: 0, growth: 0 },
  units: {
    speed: [1, ' m/s', 0], release: [1, ' m', 0], friction: [1, '', 2], ragged: [1, ' m', 0], height: [1, ' m', 0], lobe: [1, ' m', 0], overhang: [100, ' %', 0],
    rise: [1, ' m/s', 1], growth: [1, '\u00d7', 2], life: [1, ' s', 0], density: [100, ' % per m', 1],
  },
  names: { colour: ['Ash', 'Snow', 'Dust'] },
  nameTips: { colour: ['Grey-brown volcanic ash.', 'Dry snow of an avalanche.', 'Pale brown desert dust.'] },
  rows: [
    ['speed', 'Top speed', 10, 150, 1, SURGE.speed, 'The fastest that the front runs, on a steep and open slope.'],
    ['release', 'Release height', 0, 1500, 10, SURGE.release, 'How high the cloud falls from before it runs. More carries it over ridges.'],
    ['friction', 'Friction', 0.05, 0.6, 0.01, SURGE.friction, 'Height lost per metre run. More stops the cloud sooner.'],
    ['ragged', 'Front lobes', 0, 500, 5, SURGE.ragged, 'How far tongues of the front run ahead of the rest.'],
    ['height', 'Cloud height', 20, 800, 5, SURGE.height, 'How high the head of the cloud stands.'],
    ['lobe', 'Billow size', 20, 400, 5, SURGE.lobe, 'The width of one billow.'],
    ['depth', 'Billow depth', 0, 1.6, 0.01, SURGE.depth, 'How deep the creases cut into the cloud.'],
    ['fine', 'Detail', 0, 1, 0.01, SURGE.fine, 'Small billows on the big ones.'],
    ['overhang', 'Overhang', 0, 1, 0.01, SURGE.overhang, 'How far the nose leans out over the ground ahead.'],
    ['roll', 'Roll', 0, 3, 0.05, SURGE.roll, 'How fast the billows ride along with the front. 0 leaves them behind.'],
    ['rise', 'Rise speed', 0, 25, 0.5, SURGE.rise, 'How fast the billows climb behind the front.'],
    ['growth', 'Growth', 0, 3, 0.05, SURGE.growth, 'How much taller the cloud grows in its first minute.'],
    ['life', 'Settling time', 15, 400, 5, SURGE.life, 'How long the cloud stands at one place before it thins out.'],
    ['density', 'Density', 0.004, 0.08, 0.001, SURGE.density, 'How fast the cloud blocks light.'],
    ['colour', 'Colour', 0, 2, 1, SURGE.colour, 'What the cloud is made of.'],
  ],
  sections: [
    ['Run', ['speed', 'release', 'friction', 'ragged']], ['Billow shape', ['height', 'lobe', 'depth', 'fine', 'overhang']],
    ['Billow motion', ['roll', 'rise', 'growth', 'life']], ['Cloud', ['density', 'colour']],
  ],
  backends: { webgl2: 'surge.js', webgpu: 'surge-tsl.js' },
} as const satisfies FxSpec;

/** The values as three vectors, as both shaders read them. */
export function surgeKnobs(v: SurgeValues) {
  return {
    a: [v.height, v.lobe, v.depth, v.fine],
    b: [v.density, v.roll, v.rise, v.life],
    c: [v.ragged, v.overhang, v.growth, 0],
    tint: SURGE_TINTS[Math.round(v.colour)] ?? SURGE_TINTS[0]!,
  } as const;
}
