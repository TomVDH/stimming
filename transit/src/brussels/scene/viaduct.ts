// The viaduct: the deck on its walls and columns, the tracks, and the platforms with their roofs.
import { fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { BLOCK, canopies, CANOPY, CLIMB, COLUMNS, DECK, freePost, REFUGE, SHED, STREET, UPS } from '../dims.ts';
import { HALTS, PLATFORMS, TRACKS, TRAM_WAYS, TRAMS, VIADUCT } from '../map.ts';
import { band, body, column, PARTS, post, vault } from './grey.ts';

// Half the way between the two rails.
const GAUGE = 0.75;
const { x0, x1 } = BLOCK, { ceiling, top, rail, platform, wall } = DECK;
const corners = ({ a, b, c, d }: Hole): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** A box of the deck for the distance field, without the holes of the stairs. */
function around(box: ReturnType<typeof strips>[number]): ReturnType<typeof strips> {
  const mid = (box.lo[0] + box.hi[0]) / 2, holes = UPS.map(u => u.hole).filter(h => mid > h.a && mid < h.b).sort((p, q) => p.c - q.c), out: ReturnType<typeof strips> = [];
  let z = box.lo[2];
  for (const { c, d } of holes) { if (c <= z || d >= box.hi[2]) continue; out.push({ lo: [box.lo[0], box.lo[1], z], hi: [box.hi[0], box.hi[1], c] }); z = d; }
  return [...out, { lo: [box.lo[0], box.lo[1], z], hi: box.hi }];
}
/** Builds the stairs from the hall up to the platforms, with a rail round each hole. */
export function climbs() {
  const { top: x1, foot, w } = CLIMB, n = Math.round((platform - STREET.walk) / 0.17), run = (x1 - foot) / n, rise = (platform - STREET.walk) / n;
  for (const { z, hole } of UPS) {
    for (let i = 0; i < n; i++) PARTS.box('pale', foot + i * run, foot + (i + 1) * run, STREET.walk + (i + 1) * rise - 0.3, STREET.walk + (i + 1) * rise, z - w / 2, z + w / 2);
    for (const s of [-1, 1]) {
      const at = z + s * (w / 2 + 0.06);
      PARTS.prism('steel', [[foot, STREET.walk], [foot, STREET.walk + 1], [x1, platform + 1], [x1, platform - 0.4], [foot + 0.8, STREET.walk]], 'z', at - 0.04, at + 0.04);
      PARTS.box('steel', hole.a, x1, platform, platform + 1, at - 0.04, at + 0.04);
    }
    PARTS.box('steel', hole.a - 0.08, hole.a, platform, platform + 1, z - w / 2 - 0.1, z + w / 2 + 0.1);
  }
}
/** Builds the deck, what holds it, and the low wall at its two sides. */
export function viaduct() {
  for (const line of [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past]) {
    // The stairs to the platforms come up through the deck of the station.
    const cuts = line === VIADUCT.deck ? UPS.map(u => corners(u.hole)) : [];
    body('pale', line, ceiling, top, strips(line, ceiling, top, 2).flatMap(b => cuts.length ? around(b) : [b]), cuts);
    body('bed', line, top, top + 0.04, [], cuts);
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
  for (let x = x0 + 6; x < -38; x += 8) for (let z = -112; z < 22; z += 8) if (freePost(x, z)) post('pale', x, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  // The covered street: round columns on both sides of the trams and the buses, and a row along the hall. None stands where the trams turn into their tunnel.
  for (let z = -84; z < 22; z += 8) {
    for (const x of COLUMNS(z)) column('pale', x, z, 0.55, STREET.walk, ceiling);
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
  body('floor', REFUGE, 0, STREET.walk);
  // A platform is too low for the distance field: its shadow comes from the shadow map.
  PLATFORMS.forEach(({ line }, i) => body('floor', line, top, platform, [], UPS.filter(u => u.i === i).map(u => corners(u.hole))));
  for (const line of canopies()) {
    body('steel', line, CANOPY.y, CANOPY.y + CANOPY.thick, strips(line, CANOPY.y, CANOPY.y + CANOPY.thick, 2.5));
    // One row of posts stands along the middle.
    for (let x = x0 + 5; x < CANOPY.end - 2; x += 9) {
      const zs = Array.from({ length: 200 }, (_, i) => -125 + i).filter(z => within([x, z], line));
      if (zs.length > 1 && !(x > CLIMB.foot && x < CLIMB.top + 1.5)) post('steel', x, (zs[0] + zs[zs.length - 1]) / 2, 0, 0.3, 0.3, platform, CANOPY.y);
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
