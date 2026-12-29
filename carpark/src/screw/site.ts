// The screw tower's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { CELL, DOOR_BAY, HOLE, PALLETS } from './dims.ts';

const APRON = 3.85;
setSite({
  id: 'screw',
  label: 'A round parking tower built like a giant screw, half of it in the ground, with a cutaway of its pit and a street on each side. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to turn the view. The whole tower turns, and climbs or sinks on its thread, until the car stands at its door. Then the car drives out and a new car comes in.',
  pallets: PALLETS,
  // One car waits outside each door. A car that leaves comes back as the next arrival.
  cars: PALLETS + DOOR_BAY.length * (1 + LINE),
  line: LINE,
  // The doors stand on opposite sides, each with its own street.
  doors: DOOR_BAY.map((_, i) => ({ wall: -HOLE, z: 0, way: 1, turn: i * Math.PI })),
  apron: APRON,
  reach: HOLE - CELL + APRON,
  gate: [0, 1],
  beacon: 1.05,
  sun: { left: -33, right: 28, bottom: -33, top: 28, far: 90 },
  view: { az: -24, dist: 100, y: 22, lx: 0, ly: -1.5, fov: 32, fit: 20 },
  // The soil hides the pit from the back.
  swing: 65,
  wide: { fit: 18, fov: 9 },
});
