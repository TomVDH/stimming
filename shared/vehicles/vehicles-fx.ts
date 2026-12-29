// The shared vehicles' front: the knobs of index.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';
import { BUS_SPRINGS, SPRINGS } from './springs.js';

const D = { mirror: 0.45, trace: 0, rays: 0.4, inside: 0.55, lamps: 2.4, beam: 1, glass: 0.4, tint: 0, ...SPRINGS, busRate: BUS_SPRINGS.rate, busDamp: BUS_SPRINGS.damp, busHigh: BUS_SPRINGS.high };

export const VEHICLES_FX = {
  id: 'vehicles', group: 'Vehicles', defaults: D,
  // Only the cars draw on WebGPU so far.
  backends: { webgpu: 'vehicles/mirror-tsl.js', webgl2: 'vehicles/index.js' },
  neutral: { mirror: 0, inside: 0, lamps: 0, beam: 0 },
  rows: [
    ['mirror', 'Mirror', 0, 2, 0.01, D.mirror, 'How strongly paint, glass and metal mirror the place around them.'],
    ['trace', 'Traced reflections', 0, 1, 0.01, D.trace, 'How much paint, glass and metal mirror the real place. 0 is the plain room. The toy must trace the rays.'],
    ['rays', 'Reflection resolution', 0.1, 1, 0.05, D.rays, 'The size of the picture that holds the traced reflections, as a share of the frame.'],
    ['inside', 'Light inside', 0, 2, 0.01, D.inside, 'How bright the seats and walls are inside a bus or a train.'],
    ['lamps', 'Lamps', 0, 6, 0.01, D.lamps, 'How bright the head lamps, tail lamps and signs are.'],
    ['beam', 'Headlamp beams', 0, 3, 0.01, D.beam, 'How brightly the headlamps light the road at night. The toy must place the beams.'],
    ['glass', 'Glass', 0, 1, 0.01, D.glass, 'How dark the windows of a bus or a train are. 0 is clear.'],
    ['tint', 'Window tint', 0, 1, 0.01, D.tint, 'How much darker the side and rear windows are than the windscreen. 1 is black.'],
    ['rate', 'Bounce (a second)', 0.6, 3, 0.05, D.rate, 'How often a car body swings on its springs in one second.'],
    ['damp', 'Damper', 0.05, 1, 0.01, D.damp, 'How fast a swing stops. 1 stops it at once.'],
    ['high', 'Weight height (m)', 0.2, 1.2, 0.05, D.high, 'The height of a car\'s weight. A high weight leans and dives more.'],
    ['busRate', 'Bounce (a second)', 0.6, 3, 0.05, D.busRate, 'How often a bus body swings on its springs in one second.'],
    ['busDamp', 'Damper', 0.05, 1, 0.01, D.busDamp, 'How fast a bus stops its swing. 1 stops it at once.'],
    ['busHigh', 'Weight height (m)', 0.2, 2, 0.05, D.busHigh, 'The height of a bus\'s weight. A high weight leans and dives more.'],
  ],
  sections: [['Look', ['mirror', 'trace', 'rays', 'inside', 'lamps', 'beam', 'glass', 'tint']], ['Car springs', ['rate', 'damp', 'high']], ['Bus springs', ['busRate', 'busDamp', 'busHigh']]],
} as const satisfies FxSpec;
