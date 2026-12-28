// The land and the water: the shelf with its streets, the wall behind it, the yard, the shore, the harbour, the houses and the trees.
import { CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Shape, Vector2 } from 'three';
import { fine, nearest } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces, strips } from '../../shapes.ts';
import { BASE, BED, BLOCK, PLAZA, ROAD, street, wall, WATER, YARD } from '../dims.ts';
import { HOUSES, LOTS, PLAZA as DECK, ROADS, ROCKS, SHORE, TOWERS, TREES, WALL } from '../map.ts';
import { drape, level, pieces } from './drape.ts';
import { band, body, PARTS } from './grey.ts';

const { x0, x1, back, front } = BLOCK, XS = WALL.map(r => r[0]);
/** The cut face at an end of the block. It lies a finger's width outside all else. */
function end(x: number, shore: number) {
  const { top, foot } = wall(x), line: Point[] = [];
  for (let z = front; z > top; z -= 5) line.push([z, street(x, z)]);
  line.push([top, street(x, top)], [foot, YARD], [shore, YARD], [shore, BED], [front, BED]);
  PARTS.add(new ExtrudeGeometry(new Shape(line.map(([z, y]) => new Vector2(-z, y))), { depth: 0.03, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x > 0 ? x : x - 0.03, 0, 0), 'soil');
}
/** Builds the ground: the shelf, its wall, the yard and the bed of the harbour. */
export function soil() {
  PARTS.box('soil', x0, x1, BASE, BED, back, front);
  drape('floor', XS.slice(1).map((x, i): Point[] => [[XS[i], wall(XS[i]).top], [x, wall(x).top], [x, front], [XS[i], front]]), 0);
  const fronts: number[][][] = [], behind: number[][][] = [], boxes: { lo: [number, number, number]; hi: [number, number, number] }[] = [];
  XS.slice(1).forEach((b, i) => {
    const a = XS[i], u = wall(a), v = wall(b);
    fronts.push([[a, BED, front], [b, BED, front], [b, street(b, front), front], [a, street(a, front), front]]);
    behind.push([[b, YARD, v.foot], [a, YARD, u.foot], [a, street(a, u.top), u.top], [b, street(b, v.top), v.top]]);
    // The shelf as steps, for the distance field.
    const from = Math.max(u.top, v.top), n = Math.max(1, Math.round((front - from) / 16)), d = (front - from) / n;
    if (b - a > 1.5) for (let k = 0; k < n; k++) boxes.push({ lo: [a, BED, from + k * d], hi: [b, Math.min(...[a, b].flatMap(x => [street(x, from + k * d), street(x, from + (k + 1) * d)])) - 0.05, from + (k + 1) * d] });
  });
  PARTS.add(faces(fronts), 'soil');
  PARTS.known('wall', faces(behind), boxes);
  const yard: Point[] = [...XS.map((x): Point => [x, wall(x).foot]), ...[...SHORE].reverse()];
  body('bed', yard, BED, YARD, strips(yard, BED, YARD, 1.5));
  end(x0, SHORE[0][1]);
  end(x1, SHORE[SHORE.length - 1][1]);
  // Rock slopes from the land's edge into the water.
  for (const r of ROCKS) body('wall', r, BED, (x, z) => nearest(SHORE, [x, z]).d < 1 ? YARD - 0.05 : WATER - 1);
}
/** Fills the harbour. scene/water.ts lays the water's surface on it, so this ends a little lower. */
export function harbour() {
  const line: Point[] = [...SHORE, [x1, back], [x0, back]];
  body('teal', line, BED, WATER - 0.1, strips(line, BED, WATER, 1.5));
}
/** Builds the streets, the harbour road and the car parks. */
export function streets() {
  for (const { name, wide, line } of ROADS) {
    const row = pieces(line, -wide / 2, wide / 2);
    if (name === 'West Waterfront Road') level('road', row, YARD + ROAD); else drape('road', row, ROAD);
  }
  const [upper, ...lower] = LOTS;
  body('road', upper, (x, z) => street(x, z) - 0.8, (x, z) => street(x, z) + ROAD, strips(upper, -3, 0, 6).map(({ lo, hi }) => ({ lo, hi: [hi[0], street(hi[0], lo[2]) - 0.1, hi[2]] as [number, number, number] })));
  for (const l of lower) body('road', l, YARD - 0.2, YARD + ROAD);
  // A low wall stands where the shelf ends in the open: at the car park and beside the big house.
  const rim = fine(XS.filter(x => x >= 55).map((x): Point => [x, wall(x).top + 0.2]), 5);
  band('pale', rim, -0.12, 0.12, street, (x, z) => street(x, z) + 1.05, false);
}
/** Builds the houses. The two towers on the city side sink when the view comes over them, so they stay out of the distance field. */
export function houses() {
  for (const { line, low, high } of HOUSES) body('pale', line, low, high, strips(line, low, high, 1));
  // The big house has a smaller storey on its roof.
  PARTS.box('wall', 126, 142, HOUSES[0].high, HOUSES[0].high + 5.2, 82, 104);
  for (const { line, high } of TOWERS) PARTS.into('front', () => body('pale', line, -1, high));
}
/** A plain tree: a trunk and a round crown. */
function tree(x: number, z: number, y: number, tall: number) {
  PARTS.add(new CylinderGeometry(0.12, 0.17, tall * 0.5, 6).translate(x, y + tall * 0.25, z), 'bark');
  PARTS.add(new IcosahedronGeometry(tall * 0.27, 2).scale(1, 1.2, 1).translate(x, y + tall * 0.66, z), 'leaf');
}
/** Plants the trees of the map. Most of them stand on the plaza. */
export function trees() {
  for (const [x, z] of TREES) { const deck = z < 50 && z > -53 && x < Math.max(...DECK.map(p => p[0])); tree(x, z, deck ? PLAZA.top : YARD, 6 + (x * 7.3 + z * 3.1) % 1.5); }
}
