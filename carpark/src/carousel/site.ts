// The Carousel's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { FACE, PALLETS } from './dims.ts';

setSite({
  id: 'carousel',
  label: 'A round open pit with three levels of cars, cut open at the front. On each level three rings of cars lie round one lift. A bridge crosses the pit. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The rings turn until the car and the gaps of the inner rings stand in one line, like a safe. Then the car goes to the lift and up to the bridge. It drives out on the left, and a new car drives in on the right.',
  pallets: PALLETS,
  // One car waits outside the way in.
  cars: PALLETS + 1 * (1 + LINE),
  line: LINE,
  doors: [{ wall: -FACE, z: 0, way: 1, turn: 0, through: 'out' }, { wall: -FACE, z: 0, way: 1, turn: Math.PI, through: 'in' }],
  // A straight lane starts at the middle of the lift.
  apron: -FACE,
  reach: 0,
  gate: [-1, 0],
  beacon: 1.05,
  sun: { left: -42, right: 36, bottom: -40, top: 32, far: 110 },
  view: { az: -20, dist: 74, y: 37, lx: 0, ly: -4.6, fov: 30, fit: 23 },
  // The soil hides the pit from the back.
  swing: 65,
  wide: { lx: 8, fit: 14, fov: 11 },
});
