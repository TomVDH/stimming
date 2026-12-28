// The glass roof over the tracks: small gables along z with clear and solar panels, on beams and on columns with two arms.
import { ExtrudeGeometry, Shape, Vector2 } from 'three';
import { faces } from '../../shapes.ts';
import { BLOCK, DAM, GLASS, NORTH, STAIRS_Z } from '../dims.ts';
import { CITY, clear, COLUMN, columnsAt, FOLDS, SOLAR, slopeAt, WIDE } from '../glass.ts';
import { band, PARTS } from './grey.ts';

const { x0, x1, back, front, top } = GLASS, { valley: LOW, ridge: HIGH, rows, step } = FOLDS, BEAM = 15.65;
const zAt = (row: number) => FOLDS.back + row * step;
/** Builds the folds: each run of one kind of panel is one flat face on each side. */
export function glassRoof() {
  const solar: number[][][] = [], glass: number[][][] = [];
  for (let s = 0; s < 2 * FOLDS.count; s++) {
    const { valley, ridge } = slopeAt(s), put = (list: number[][][], runs: [number, number][], lift: number) => {
      for (const [a, b] of runs) {
        const f = [[valley, LOW + lift, zAt(a)], [valley, LOW + lift, zAt(b)], [ridge, HIGH + lift, zAt(b)], [ridge, HIGH + lift, zAt(a)]];
        list.push(s & 1 ? [...f].reverse() : f);
      }
    };
    put(solar, SOLAR[s], 0);
    put(glass, clear(s), 0);
  }
  // Solar panels are solid from both sides, and cast a shadow. Clear ones cast none.
  PARTS.add(faces([...solar, ...solar.map(f => [...f].reverse())]), 'steel');
  PARTS.into('pane', () => PARTS.add(faces([...glass, ...glass.map(f => [...f].reverse())]), 'glass'));
  // A deep pale beam lies in each valley, and a thin bar along each ridge.
  for (let i = 0; i <= FOLDS.count; i++) PARTS.box('zinc', FOLDS.x0 + WIDE * i - 0.12, FOLDS.x0 + WIDE * i + 0.12, BEAM, LOW + 0.06, FOLDS.back, CITY);
  for (let i = 0; i < FOLDS.count; i++) PARTS.box('zinc', FOLDS.x0 + WIDE * (i + 0.5) - 0.06, FOLDS.x0 + WIDE * (i + 0.5) + 0.06, HIGH - 0.12, HIGH + 0.04, FOLDS.back, CITY);
  // Steel closes the roof on all four sides.
  for (const [a, b, c, d] of [[x0, x1, back, FOLDS.back], [x0, x1, CITY, 0], [x0, FOLDS.x0 - 0.12, FOLDS.back, CITY], [FOLDS.x1 + 0.12, x1, FOLDS.back, CITY]]) PARTS.box('zinc', a, b, 16.2, 16.8, c, d);
  // Dark beams run along the tracks, one over each row of columns.
  for (const z of STAIRS_Z) PARTS.box('steel', x0, x1, BEAM - 0.6, BEAM, z - 0.28, z + 0.28);
}
/** Builds the columns. Where one stands over the stairs it stands on two legs, one on each side of them. */
export function columns() {
  const { deep, half, crotch } = COLUMN, right = half.map(([x, y]) => new Vector2(x, y)), line = [...right, ...crotch.map(([x, y]) => new Vector2(x, y)), ...crotch.slice(0, -1).reverse().map(([x, y]) => new Vector2(-x, y)), ...[...right].reverse().map(v => new Vector2(-v.x, v.y))];
  const whole = new ExtrudeGeometry(new Shape(line), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2);
  // Over the stairs the trunk starts higher, on an arch across them.
  const short = new ExtrudeGeometry(new Shape(line.map(v => new Vector2(v.x, Math.max(v.y, 8.4)))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2);
  const arch = new Shape([[-3.6, 4.4], [-3.0, 4.4], [-2.2, 6.6], [-1.1, 7.7], [0, 8], [1.1, 7.7], [2.2, 6.6], [3.0, 4.4], [3.6, 4.4], [2.9, 6.9], [1.6, 8.3], [0.4, 9.2], [-0.4, 9.2], [-1.6, 8.3], [-2.9, 6.9]].map(([x, y]) => new Vector2(x, y)));
  for (const z of STAIRS_Z) for (const { x, over } of columnsAt()) {
    const g = (over ? short : whole).clone().translate(x, 0, z), foot = over ? 8.4 : DAM.platform;
    PARTS.known('steel', g, [{ lo: [x - 0.4, foot, z - deep / 2], hi: [x + 0.4, 11.2, z + deep / 2] }]);
    if (over) PARTS.known('steel', new ExtrudeGeometry(arch, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4).rotateY(Math.PI / 2).translate(x, 0, z), []);
  }
}
/** Builds the glass walls: the whole north side, and the side to the bus stops. */
export function glassWalls() {
  PARTS.into('pane', () => { PARTS.box('glass', x0, x1, NORTH, top - 0.8, back - 0.04, back + 0.04); PARTS.box('glass', x0, 113, DAM.platform + 1, 15.2, 26.06, 26.14); });
  for (let i = 0; i <= FOLDS.count; i++) { const x = FOLDS.x0 + WIDE * i; PARTS.box('zinc', x - 0.1, x + 0.1, NORTH, top - 0.8, back + 0.05, back + 0.35); if (x < 113.5) PARTS.box('zinc', x - 0.1, x + 0.1, 0, 15.2, 26.2, 26.5); }
  band('zinc', [[BLOCK.x0 + 10.3, back + 0.2], [x1, back + 0.2]], -0.15, 0.15, 3.4, 3.7, false);
}
