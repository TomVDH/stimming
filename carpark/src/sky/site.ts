// The Sky garage's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { FACE, FLATS, LIFT, signOf } from './dims.ts';

setSite({
  id: 'sky',
  label: 'A glass tower of flats at night. Each flat has a glass room for its car, beside the living room. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The car goes down in one lift, and its owner goes down in another one. When both are on the street, the car drives out at the front. Then someone comes home at the back, and the car and the driver go up.',
  pallets: FLATS,
  // One car waits outside each way in.
  cars: FLATS + 2 * (1 + LINE),
  line: LINE,
  // First the way out of each side, at the front, then its way in, at the back.
  doors: [
    ...[0, 1].map(s => ({ wall: -FACE, z: signOf(s) * LIFT, way: 1, turn: Math.PI / 2, through: 'out' as const })),
    ...[0, 1].map(s => ({ wall: -FACE, z: -signOf(s) * LIFT, way: 1, turn: 1.5 * Math.PI, through: 'in' as const })),
  ],
  // A straight lane starts at the middle of its pallet.
  apron: -FACE,
  reach: 0,
  gate: [-1, -1, 0, 1],
  beacon: 1.55,
  sun: { left: -44, right: 40, bottom: -36, top: 40, far: 125 },
  view: { az: -22, dist: 108, y: 25, lx: 0, ly: 18.8, fov: 28.5, fit: 24 },
  swing: Infinity,
  wide: { fit: 14, fov: 5, az: -42 },
});
