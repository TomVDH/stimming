// The glass silo's numbers for the kit.
import { LINE, setSite } from '../site.ts';
import { ARM, CELL, DOOR_BAY, GLASS, PALLETS } from './dims.ts';

const APRON = ARM;
setSite({
  id: 'silo',
  label: 'A cutaway of a round glass parking tower, sixteen levels high, with one lift in the middle and a street on each side. Tap a car, or press Enter for a random car. Drag, or press the left and right arrow keys, to walk round the tower. The lift rises and turns to the car and brings it to a door, then the car drives out and a new car comes in.',
  pallets: PALLETS,
  // One car waits outside each door. A car that leaves comes back as the next arrival.
  cars: PALLETS + DOOR_BAY.length * (1 + LINE),
  line: LINE,
  // The doors stand on opposite sides, each with its own street.
  doors: DOOR_BAY.map((_, i) => ({ wall: -GLASS, z: 0, way: 1, turn: i * Math.PI })),
  apron: APRON,
  reach: GLASS - CELL + APRON,
  gate: [0, 1],
  beacon: 1.05,
  sun: { left: -34, right: 34, bottom: -26, top: 40, near: -30, far: 100 },
  view: { az: -24, dist: 100, y: 31, lx: 0, ly: 20.5, fov: 30, fit: 20 },
  swing: Infinity,
  wide: { fit: 18, fov: 11 },
});
