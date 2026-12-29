// The numbers of the Autostacker for the kit.
import { LINE, setSite } from '../site.ts';
import { BELT, cellX, COLS, FACE, HOLDERS, PLOT } from './dims.ts';

const WALL = -(cellX(COLS - 1) + FACE);
setSite({
  id: 'stacker',
  label: 'A car park of 1961, eight floors high and cut open along its length. Belts and four lifts move the cars, with no pallets. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The car rolls onto a lift, goes down to the street, and leaves on a line of belts to the left. New cars come in on the right. Sometimes a belt jams. Tap the car that is stuck to free it.',
  pallets: HOLDERS,
  // More holders than parking places stand empty, so some cars are always outside.
  cars: HOLDERS,
  line: LINE,
  // The way out looks left and the way in looks right.
  doors: [{ wall: WALL, z: BELT, way: 1, turn: 0, through: 'out' }, { wall: WALL, z: -BELT, way: 1, turn: Math.PI, through: 'in' }],
  // A straight lane starts at the middle of the last belt.
  apron: -FACE,
  reach: 0,
  gate: [-1, 0],
  beacon: 1.55,
  sun: { left: -PLOT.x - 14, right: PLOT.x + 14, bottom: -22, top: 34, far: 120 },
  view: { az: -18, dist: 92, y: 21, lx: 0, ly: 10.5, fov: 30, fit: 36 },
  // The back of the building is a wall.
  swing: 65,
  wide: { lx: 10, fit: 14, fov: 8 },
});
