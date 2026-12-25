// Daytime's front: the knobs of daytime.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { hour: 23, tau: 0.6, cell: 0.025 };

export const DAYTIME_FX = {
  id: 'daytime', group: 'Daytime', defaults: D,
  role: 'driver',
  gives: ['hour', 'sun', 'moon', 'key', 'keyColour', 'keyLevel', 'ambient', 'day', 'night', 'stars', 'lamps', 'cloudLight'],
  partners: ['weather', 'clouddeck', 'sea', 'fog'],
  units: { tau: [1, ' s', 2] },
  rows: [
    ['hour', 'Time of day', 0, 24, 0.01, D.hour, 'The hour on the scene\u2019s clock. The sun, the sky and the lamps follow it.'],
    ['tau', 'Clock ease', 0.1, 3, 0.01, D.tau, 'How long the clock takes to reach a new hour. Low is quick.'],
    ['cell', 'Lamp fade-in', 0.005, 0.2, 0.001, D.cell, 'How gently each lamp comes on at dusk. Low is a hard switch.'],
  ],
  sections: [['Time', ['hour', 'tau']], ['Lamps', ['cell']]],
} as const satisfies FxSpec;
