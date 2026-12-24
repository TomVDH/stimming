// The tower's numbers for the kit.
import { setSite } from '../site.ts';
import { B, bayX, EXITS, F, PALLETS, rowZ, X0 } from './dims.ts';

const APRON = 3.85, LINE = 4;
setSite({
  id: 'tower',
  label: 'A cutaway of a robot parking tower, ten bays wide, eight floors high and four rows deep. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the tower. The tower slides its pallets until the car reaches the exit, then the car drives out and a new car comes in.',
  pallets: PALLETS,
  // One car waits outside each door, and a rush hour brings a line behind it.
  // A car that leaves comes back as the next arrival.
  cars: PALLETS + EXITS.length * (1 + LINE),
  line: LINE,
  doors: EXITS.map((e, i) => ({ wall: X0, z: rowZ(Math.floor(e / (B * F))), way: i ? 1 : -1, turn: 0 })),
  apron: APRON,
  reach: bayX(EXITS[0] % B) - X0 + APRON,
  gate: [0, 0],
  beacon: 1.05,
  sun: { left: -45, right: 29, bottom: -24, top: 28, far: 90 },
  view: { az: -32, dist: 90, y: 18, lx: -6, ly: 8.5, fov: 30, fit: 40 },
  swing: Infinity,
  wide: { dist: 12, lx: -14, ly: 0, fit: 8 },
});
