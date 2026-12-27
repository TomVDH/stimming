// The viaduct: the deck on its walls and columns, the tracks, the platforms with their roofs, and trains as plain boxes.
import { fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BLOCK, BOXES, canopies, CANOPY, DECK, SHED, STREET } from '../dims.ts';
import { PLATFORMS, TRACKS, TRAMS, VIADUCT } from '../map.ts';
import { WAYS } from '../tracks.ts';
import { band, body, cars, column, PARTS, post, vault } from './grey.ts';

// Half the way between the two rails.
const GAUGE = 0.75;
const { x0, x1 } = BLOCK, { ceiling, top, rail, platform, wall } = DECK;
/** Builds the deck, what holds it, and the low wall at its two sides. */
export function viaduct() {
  for (const line of [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past]) {
    body('pale', line, ceiling, top, strips(line, ceiling, top, 2));
    body('bed', line, top, top + 0.04);
    // The wall stands along the sides, and not where the deck goes on.
    line.forEach((b, i) => {
      const a = line[(i || line.length) - 1], along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), ends = Math.abs(a[0] - b[0]) < 0.1 && (a[0] < x0 || a[0] > x1);
      if (along && !ends) band('pale', [a, b], -0.15, 0.15, top - 0.1, wall, false);
    });
  }
  for (const line of [VIADUCT.east, VIADUCT.pastFoot]) body('wall', line, 0, ceiling, strips(line, 0, ceiling, 4));
  // Under the station the hall is open: columns, a floor, and a wall on the north side.
  body('floor', VIADUCT.west, 0, STREET.walk, []);
  const line = VIADUCT.west, north = line.slice(-2);
  band('wall', north, -0.3, 0.3, STREET.walk, ceiling);
  for (let x = x0 + 6; x < -38; x += 8) for (let z = -112; z < 22; z += 8) post('pale', x, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  // The covered street: round columns behind the tram platforms, and a row along the hall.
  for (let z = -84; z < 22; z += 8) { column('pale', -17.6, z, 0.55, STREET.walk, ceiling); column('pale', -3.4, z, 0.55, STREET.walk, ceiling); post('pale', -35.8, z, 0, 0.8, 0.8, STREET.walk, ceiling); }
  // The bridge over the second street stands on two rows.
  for (const x of [151.5, 164]) for (let z = -33; z < 24; z += 7) column('pale', x, z, 0.5, 0, ceiling);
}
/** Two rails on a line. */
function rails(line: readonly Point[], high: number, deep = 0.17) {
  for (const s of [-1, 1]) band('rail', line, s * GAUGE - 0.04, s * GAUGE + 0.04, high - deep, high, false);
}
/** Lays the train tracks on the deck, and the tram tracks in the street. */
export function tracks() {
  for (const line of TRACKS) rails(line, rail);
  for (const line of TRAMS) rails(line, STREET.road + 0.02, 0.1);
}
/** Builds the platforms, their long low roofs, and the arched roof on the west side. */
export function platforms() {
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
/** Puts trains, trams and buses in the place as plain boxes, to show their size. */
export function boxes() {
  const { train, tram, bus } = BOXES, at = (way: Point[], x: number) => nearest(way, way.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)).s;
  // The way's number from the back, where the nose stands, and how many cars.
  for (const [n, x, count] of [[1, 34, 6], [3, -20, 4], [6, 5, 5], [9, 20, 5], [12, 44, 6], [15, 10, 4], [18, 150, 4]]) {
    const way = fine(WAYS.filter(w => w.length > 4)[n], 3), nose = at(way, x), long = count * (train.long + train.gap);
    cars('blue', way, Math.max(0, nose - long), count, train, rail);
  }
  const street = (line: Point[], start: number) => cars('ochre', fine(line, 2), start, 5, tram, STREET.road);
  const longest = [...TRAMS].sort((a, b) => Math.hypot(b[0][0] - b[b.length - 1][0], b[0][1] - b[b.length - 1][1]) - Math.hypot(a[0][0] - a[a.length - 1][0], a[0][1] - a[a.length - 1][1]));
  street(longest.find(l => l.every(p => p[0] > 10) && l.some(p => p[1] > 40))!, 40);
  street([[-9.1, -40], [-9.1, 20]], 6);
  street([[-13.1, -40], [-13.1, 20]], 20);
  for (const [a, b] of [[[96, 58.5], [84, 58.3]], [[-29, -20], [-28.6, -8]], [[66, -90], [54, -94]], [[118, 72], [130, 72]]] as [Point, Point][]) cars('white', [a, b], 0, 1, bus, STREET.road);
}
export { fine };
