// The viaduct: the deck on its walls and columns, the tracks, the platforms with their roofs, and the buses as plain boxes.
import { fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BLOCK, BOXES, canopies, CANOPY, DECK, SHED, STREET } from '../dims.ts';
import { HALTS, PLATFORMS, TRACKS, TRAM_WAYS, TRAMS, VIADUCT } from '../map.ts';
import { band, body, cars, column, PARTS, post, vault } from './grey.ts';

// Half the way between the two rails.
const GAUGE = 0.75;
const { x0, x1 } = BLOCK, { ceiling, top, rail, platform, wall } = DECK;
/** Builds the deck, what holds it, and the low wall at its two sides. */
export function viaduct() {
  for (const line of [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past]) {
    body('pale', line, ceiling, top, strips(line, ceiling, top, 2));
    body('bed', line, top, top + 0.04);
    // The wall stands along the sides, and not where the deck goes on or a track runs.
    line.forEach((b, i) => {
      const a = line[(i || line.length) - 1], along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), ends = Math.abs(a[0] - b[0]) < 0.1 && (a[0] < x0 || a[0] > x1);
      const free = () => fine([a, b], 1).every(p => TRACKS.every(t => nearest(t, p).d > 2));
      if (along && !ends && free()) band('pale', [a, b], -0.15, 0.15, top - 0.1, wall, false);
    });
  }
  // The strips for the distance field are thin, or the wall by the trams lies inside one and turns black.
  for (const line of [VIADUCT.east, VIADUCT.pastFoot]) body('wall', line, 0, ceiling, strips(line, 0, ceiling, 1));
  // Under the station the hall is open: columns, a floor, and a wall on the north side.
  body('floor', VIADUCT.west, 0, STREET.walk, []);
  const line = VIADUCT.west, north = line.slice(-2);
  band('wall', north, -0.3, 0.3, STREET.walk, ceiling);
  for (let x = x0 + 6; x < -38; x += 8) for (let z = -112; z < 22; z += 8) post('pale', x, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  // The covered street: round columns behind the tram platforms, and a row along the hall. None stands where the trams turn into their tunnel.
  for (let z = -84; z < 22; z += 8) {
    for (const x of [-17.6, -3.4]) if (TRAMS.every(t => nearest(t, [x, z]).d > 2.2)) column('pale', x, z, 0.55, STREET.walk, ceiling);
    post('pale', -35.8, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  }
  // The bridge over the second street stands on two rows: beside the trams, and on the strip between the two roads for cars.
  for (let z = -33; z < 24; z += 7) { column('pale', 151.5, z, 0.5, 0, ceiling); column('pale', 161.7 - 0.017 * z, z, 0.5, 0, ceiling); }
}
/** Two rails on a line. */
function rails(line: readonly Point[], high: number, deep = 0.17) {
  for (const s of [-1, 1]) band('rail', line, s * GAUGE - 0.04, s * GAUGE + 0.04, high - deep, high, false);
}
/** Lays the train tracks on the deck, and the tram tracks in the street. */
export function tracks() {
  for (const line of TRACKS) rails(line, rail);
  for (const line of TRAMS) rails(line, STREET.road + 0.02, 0.1);
  // The bed runs on into the tunnel's mouth, which ends in the dark.
  for (const way of [TRAM_WAYS.in, TRAM_WAYS.out]) band('bed', way.filter(p => p[0] > 1 && p[0] < 24), -1.8, 1.8, -0.1, STREET.road, false);
  band('black', [[21.1, -70.4], [19.6, -78.3]], -0.1, 0.1, 0, ceiling, false);
}
/** Builds the platforms of the trains with their long low roofs, the arched roof on the west side, and the two platforms of the trams. */
export function platforms() {
  for (const line of HALTS) body('floor', line, 0, STREET.halt);
  // A platform is too low for the distance field: its shadow comes from the shadow map.
  for (const { line } of PLATFORMS) body('floor', line, top, platform);
  for (const line of canopies()) {
    body('steel', line, CANOPY.y, CANOPY.y + CANOPY.thick, strips(line, CANOPY.y, CANOPY.y + CANOPY.thick, 2.5));
    // One row of posts stands along the middle.
    for (let x = x0 + 5; x < CANOPY.end - 2; x += 9) {
      const zs = Array.from({ length: 200 }, (_, i) => -125 + i).filter(z => within([x, z], line));
      if (zs.length > 1) post('steel', x, (zs[0] + zs[zs.length - 1]) / 2, 0, 0.3, 0.3, platform, CANOPY.y);
    }
  }
  const { y, x1: end, back, front, every } = SHED;
  PARTS.box('pale', x0 - 40, end, y, y + 0.4, back, front);
  for (let x = end - 4; x > x0 - 40; x -= every) {
    vault('zinc', [x, back + 1], [x, front - 0.3], 1.9, 1.2, y + 0.35);
    for (const z of [back + 0.6, -103, front - 0.6]) {
      const on = PLATFORMS.some(p => within([x, z], p.line)) || TRACKS.every(t => nearest(t, [x, z]).d > 2.2);
      if (on && x > x0) post('pale', x, z, 0, 0.6, 0.6, top, y);
    }
  }
}
/** Puts buses in the streets as plain boxes, to show their size. */
export function boxes() {
  const { bus } = BOXES;
  for (const [a, b] of [[[96, 58.5], [84, 58.3]], [[-29, -20], [-28.6, -8]]] as [Point, Point][]) cars('white', [a, b], 0, 1, bus, STREET.road);
}
