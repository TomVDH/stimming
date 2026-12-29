// The sunk shafts' numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { MID, PALLETS, WALL } from './dims.ts';

const APRON = 3.85;
setSite({
  id: 'shaft',
  label: 'A cutaway of a street with two round parking shafts under it, fourteen levels deep, with a lift in the middle of each. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The lift digs out the car and brings it up to its cabin, then the car drives out and a new car comes in.',
  pallets: PALLETS,
  // One car waits outside each cabin. A car that leaves comes back as the next arrival.
  cars: PALLETS + MID.length * (1 + LINE),
  line: LINE,
  // The doors look away from the cut, so the street runs into the distance.
  doors: MID.map((x, i) => ({ wall: WALL, z: -x, way: i ? 1 : -1, turn: -Math.PI / 2 })),
  apron: APRON,
  reach: APRON - WALL,
  // The cabins stand far apart, so each one has its own barrier.
  gate: [0, 1],
  beacon: 1.05,
  sun: { left: -33, right: 21, bottom: -37, top: 29, far: 90 },
  view: { az: -26, dist: 100, y: 18, lx: 0, ly: -17, fov: 30, fit: 24 },
  swing: 65,
  wide: { fit: 6, fov: 3 },
});
