// The balance barge's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { HOME, PALLETS, QUAY } from './dims.ts';

const APRON = 3.85;
setSite({
  id: 'barge',
  label: 'A cutaway of a floating car park between two quays, eight bays long and seven levels high, half of it under the water, with a crane in each half. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. A crane brings the car to its end of the barge, and the other crane moves a second car the other way to keep the barge level. Then the car drives out and a new car comes in.',
  pallets: PALLETS,
  // One car waits on each quay. A car that leaves comes back as the next arrival.
  cars: PALLETS + 2 * (1 + LINE),
  line: LINE,
  // A door on each quay, each with its own street.
  doors: [0, 1].map(i => ({ wall: -QUAY, z: 0, way: 1, turn: i * Math.PI })),
  apron: APRON,
  reach: QUAY - HOME + APRON,
  gate: [0, 1],
  beacon: 1.05,
  sun: { left: -42, right: 38, bottom: -34, top: 26, far: 95 },
  view: { az: -24, dist: 100, y: 27, lx: 0, ly: -4, fov: 29, fit: 27 },
  // The hull is open only at the cut.
  swing: 65,
  wide: { fit: 18, fov: 10 },
});
