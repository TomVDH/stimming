// The numbers of the garage under the library for the kit.
import { LINE, setSite } from '../site.ts';
import { cellZ, FACE, LIFTS, PALLETS } from './dims.ts';

const LANES = LIFTS.map(cellZ);
setSite({
  id: 'library',
  label: 'A public library on a plaza, with three wide parking levels under it. The ground is cut open in steps at the front, so each level shows an aisle. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. Flat robots drive under the parked cars, lift a pallet with its car, and bring it to one of three lifts. They share the aisles and never meet. The car drives out on the left, and a new car drives in on the right.',
  pallets: PALLETS,
  // One car waits outside each way in.
  cars: PALLETS + LANES.length * (1 + LINE),
  line: LINE,
  // The ways out look left and the ways in look right.
  doors: [...LANES.map(z => ({ wall: -FACE, z, way: 1, turn: 0, through: 'out' as const })), ...LANES.map(z => ({ wall: -FACE, z: -z, way: 1, turn: Math.PI, through: 'in' as const }))],
  // A straight lane starts at the middle of the lift.
  apron: -FACE,
  reach: 0,
  gate: [-1, -1, -1, 0, 1, 2],
  beacon: 1.05,
  sun: { left: -50, right: 46, bottom: -44, top: 36, far: 120 },
  view: { az: -20, dist: 88, y: 50, lx: 0, ly: -3.5, fov: 30, fit: 27 },
  // The soil hides the hall from the back.
  swing: 65,
  wide: { lx: 8, fit: 12, fov: 8 },
});
