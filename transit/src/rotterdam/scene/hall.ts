// The station hall under its leaning steel: five flat roofs from the height map, the walls between them, two feet, and the glass fronts.
import { fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { GLASS, leanOf, STEEL } from '../dims.ts';
import type { RoofName } from '../dims.ts';
import { layer } from '../layer.ts';
import { ROOFS } from '../map.ts';
import { band, body, lay, PARTS, post } from './grey.ts';

const NAMES = Object.keys(ROOFS) as RoofName[], CELL = 1.6;
/** Boxes under a leaning roof, for the distance field. They lie inside the steel. */
function under(name: RoofName) {
  const { line } = ROOFS[name], y = leanOf(name), xs = line.map(p => p[0]), zs = line.map(p => p[1]), out: { lo: [number, number, number]; hi: [number, number, number] }[] = [];
  for (let x = Math.min(...xs); x < Math.max(...xs); x += CELL) for (let z = Math.min(...zs); z < Math.max(...zs); z += CELL) {
    if (!within([x + CELL / 2, z + CELL / 2], line)) continue;
    const high = Math.min(y(x, z), y(x + CELL, z), y(x, z + CELL), y(x + CELL, z + CELL)) - 0.05;
    out.push({ lo: [x, high - STEEL, z], hi: [x + CELL, high, z + CELL] });
  }
  return out;
}
/** The underside of the steel over a point. */
export function underside(p: Point) {
  const over = NAMES.filter(n => within(p, ROOFS[n].line)), far = (n: RoofName) => nearest([...ROOFS[n].line, ROOFS[n].line[0]], p).d;
  // Between two roofs the nearer one counts.
  return Math.min(...(over.length ? over : [NAMES.reduce((a, b) => (far(b) < far(a) ? b : a))]).map(n => leanOf(n)(...p) - STEEL));
}
/** The two ends of the steel's high edge, and its tip. */
const BACK: Point = [168, 6.9], FOOT: Point = [203.4, 142.5], TIP: Point = [208.2, 161.6], WEST: Point = [124.3, 113.5];
/** Builds the leaning roofs, the wall between the top and the valley behind it, and the two feet. */
export function steel() {
  for (const name of NAMES) { const y = leanOf(name); body('zinc', ROOFS[name].line, (x, z) => y(x, z) - STEEL, y, under(name)); }
  PARTS.box('zinc', 238, GLASS.x1, 15.3, 16.3, 0, 29.5);
  const top = leanOf('top'), low = leanOf('valley'), v = ([x, z]: Point, y: number) => [x, y, z];
  // The high edge falls to the valley as one wall, seen from both sides.
  const wall = [v(BACK, low(...BACK) - STEEL), v(FOOT, low(...FOOT) - STEEL), v(FOOT, top(...FOOT) - STEEL), v(BACK, top(...BACK) - STEEL)];
  PARTS.into('big', () => PARTS.add(faces([wall, [...wall].reverse()]), 'zinc'));
  // From the tip, the edge comes down to the east foot.
  const lip = [v(FOOT, low(...FOOT) - STEEL), v(TIP, top(...TIP) - STEEL), v(FOOT, top(...FOOT) - STEEL)];
  PARTS.add(faces([lip, [...lip].reverse()]), 'zinc');
  post('zinc', FOOT[0] - 0.4, FOOT[1] - 0.6, 1.32, 3, 1.6, 0, low(...FOOT) - 0.3);
  post('zinc', WEST[0] + 0.7, WEST[1] - 1.4, 1.45, 2.6, 1.2, 0, top(...WEST) - STEEL);
}
/** Builds the glass fronts with their posts, from the ground to the steel. */
export function fronts() {
  const line: Point[] = [[124, 26.4], [124, 44.9], [129.9, 112.6], [194.8, 114.3], [205.7, 60.5], [238, 57.3], [238, 26.4]], way = fine(line, 2.7), top = (x: number, z: number) => underside([x, z]);
  PARTS.into('pane', () => band('glass', way, -0.05, 0.05, 0, top, false));
  for (const p of way) post('steel', p[0], p[1], 0, 0.18, 0.18, 0, top(...p));
  for (const y of [4.2, 8.4]) way.slice(1).forEach((b, i) => { if (Math.min(top(...b), top(...way[i])) > y + 0.3) band('steel', [way[i], b], -0.09, 0.09, y, y + 0.18, false); });
}
/** Builds the shops and the two office floors on both sides of the hall. */
export function offices() {
  for (const l of [[[124.6, 26.6], [143, 26.6], [140, 45], [125.8, 45]], [[172, 26.6], [177.5, 45], [205.4, 56], [237.6, 53.4], [237.6, 26.6]]] as Point[][]) {
    const at = layer([l]);
    lay('pale', at, 0, 3.9);
    for (const y of [4, 8.4]) lay('floor', at, y, y + 0.45);
    PARTS.into('pane', () => band('glass', [...l, l[0]], -0.04, 0.04, 4.4, 12.4, false));
  }
}
