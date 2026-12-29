// The Pencil towers' numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { FACE, PALLETS, TOWERS, towerX } from './dims.ts';

const each = Array.from({ length: TOWERS }, (_, t) => t);
setSite({
  id: 'pencil',
  label: 'Three slim parking towers in the gaps between small houses, on a street in Japan at night. Each tower has one lift, with one car on each side of it on every floor. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The lift brings the car down, and it drives out at the front. A new car drives in at the back, and the lift takes it up on the way to the next one.',
  pallets: PALLETS,
  // One car waits outside each way in.
  cars: PALLETS + TOWERS * (1 + LINE),
  line: LINE,
  // First the way out of each tower, at the front, then its way in, at the back.
  doors: [
    ...each.map(t => ({ wall: -FACE, z: towerX(t), way: 1, turn: Math.PI / 2, through: 'out' as const })),
    ...each.map(t => ({ wall: -FACE, z: -towerX(t), way: 1, turn: 1.5 * Math.PI, through: 'in' as const })),
  ],
  // A straight lane starts at the middle of its pallet.
  apron: -FACE,
  reach: 0,
  gate: [...each.map(() => -1), ...each],
  beacon: 1.55,
  sun: { left: -46, right: 42, bottom: -34, top: 38, far: 125 },
  view: { az: -26, dist: 100, y: 24, lx: 0, ly: 15.4, fov: 28.5, fit: 28 },
  swing: Infinity,
  wide: { fit: 10, fov: 4, az: -42 },
});
