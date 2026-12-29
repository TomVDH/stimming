// The Paternoster's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { FACE, LOOPS, loopX, PALLETS } from './dims.ts';

const each = Array.from({ length: LOOPS }, (_, g) => g);
setSite({
  id: 'paternoster',
  label: 'Four tall loops of car cabins on chains, side by side, like big wheels pulled long. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The whole loop turns the short way round until the car is at the bottom. The car drives out at the front, and a new car drives in at the back.',
  pallets: PALLETS,
  // One car waits outside each way in.
  cars: PALLETS + LOOPS * (1 + LINE),
  line: LINE,
  // First the way out of each loop, at the front, then its way in, at the back.
  doors: [
    ...each.map(g => ({ wall: -FACE, z: loopX(g), way: 1, turn: Math.PI / 2, through: 'out' as const })),
    ...each.map(g => ({ wall: -FACE, z: -loopX(g), way: 1, turn: 1.5 * Math.PI, through: 'in' as const })),
  ],
  // A straight lane starts at the middle of its pallet.
  apron: -FACE,
  reach: 0,
  gate: [...each.map(() => -1), ...each],
  beacon: 1.05,
  sun: { left: -42, right: 36, bottom: -36, top: 36, far: 120 },
  view: { az: -28, dist: 100, y: 22, lx: 0, ly: 16.8, fov: 28.5, fit: 21 },
  swing: Infinity,
  wide: { fit: 12, fov: 5, az: -42 },
});
