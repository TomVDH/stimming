// The numbers of the robot valet field for the kit.
import { LINE, setSite } from '../site.ts';
import { CABINS, cellX, cellZ, COLS, EDGE, FACE, HOLDERS } from './dims.ts';

const WALL = -(cellX(COLS - 1) + FACE), ways = CABINS.map(cellZ);
setSite({
  id: 'field',
  label: 'An open car park at an airport, at night. Cars stand bumper to bumper in long rows. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. Pairs of flat robots drive under the cars and lift them by the wheels. The cars in front go to other rows first. Then the car goes to a cabin on the left and drives out. A new car comes in at a cabin on the right.',
  pallets: HOLDERS,
  // More holders than parking places stand empty, so some cars are always outside.
  cars: HOLDERS,
  line: LINE,
  // The ways out look left and the ways in look right.
  doors: [...ways.map(z => ({ wall: WALL, z, way: 1, turn: 0, through: 'out' as const })), ...ways.map(z => ({ wall: WALL, z: -z, way: 1, turn: Math.PI, through: 'in' as const }))],
  // A straight lane starts at the middle of the cabin.
  apron: -FACE,
  reach: 0,
  gate: [-1, -1, -1, 0, 1, 2],
  beacon: 1.55,
  sun: { left: -EDGE.x - 14, right: EDGE.x + 14, bottom: -40, top: 36, far: 130 },
  view: { az: -24, dist: 88, y: 46, lx: 0, ly: 0, fov: 30, fit: 28 },
  swing: Infinity,
  wide: { lx: 9, fit: 14, fov: 7 },
});
