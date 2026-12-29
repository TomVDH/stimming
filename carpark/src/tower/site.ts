// The tower's numbers for the kit.
import { setSite } from '../site.ts';
import { BAY, PALLETS, R, rowZ, X0 } from './dims.ts';

// A straight lane starts at the middle of its end bay.
const APRON = -BAY.L / 2, LINE = 4;
const each = Array.from({ length: R }, (_, r) => r);
setSite({
  id: 'tower',
  label: 'A cutaway of a robot parking tower, ten bays wide, eight floors high and four rows deep. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the tower. Each row slides its pallets until the car reaches the way out on the left. The car drives out there, and a new car drives in on the right.',
  pallets: PALLETS,
  // An empty pallet stands at each way in. One car waits outside it, and a rush hour brings a line behind that.
  cars: PALLETS + R * LINE,
  line: LINE,
  // First the way out of each row, on the left, then its way in, on the right.
  doors: [
    ...each.map(r => ({ wall: X0, z: rowZ(r), way: 1, turn: 0, through: 'out' as const })),
    ...each.map(r => ({ wall: X0, z: -rowZ(r), way: 1, turn: Math.PI, through: 'in' as const })),
  ],
  apron: APRON,
  reach: 0,
  gate: [...each.map(() => -1), ...each],
  beacon: 1.05,
  sun: { left: -45, right: 45, bottom: -24, top: 28, far: 90 },
  view: { az: -28, dist: 88, y: 18, lx: 1, ly: 8.5, fov: 30, fit: 42 },
  swing: Infinity,
  wide: { dist: 10, lx: 8, ly: 0, fit: 12 },
});
