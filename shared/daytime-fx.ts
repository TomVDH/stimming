// Daytime's front: the knobs of daytime.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { hour: 23, tau: 0.6, cell: 0.025 };

export const DAYTIME_FX = {
  id: 'daytime', group: 'Daytime', defaults: D,
  role: 'driver',
  gives: ['hour', 'sun', 'moon', 'key', 'keyColour', 'keyLevel', 'ambient', 'day', 'night', 'stars', 'lamps', 'cloudLight'],
  partners: ['weather', 'clouddeck', 'sea'],
  units: { tau: [1, ' s', 2] },
  rows: [
    ['hour', 'Hour', 0, 24, 0.01, D.hour, 'The time of day.'],
    ['tau', 'Time constant', 0.1, 3, 0.01, D.tau, 'dayClock() eases the hour; low is quick.'],
    ['cell', 'Photocell width', 0.005, 0.2, 0.001, D.cell, 'photocell() width: how fast each lamp comes on.'],
  ],
  sections: [['Time', ['hour', 'tau']], ['Lamps', ['cell']]],
} as const satisfies FxSpec;
