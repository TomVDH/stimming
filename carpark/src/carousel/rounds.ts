// The nine rings that turn: a steel frame with rails for each car, dark plates between them, and a gap in yellow.
import { type BufferGeometry, CylinderGeometry, Group } from 'three';
import { bare, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { CELLS, EDGE, GAPS, LEVELS, levelY, MID } from './dims.ts';
import { at, hoop, plate, yellow } from './shapes.ts';

const SIDE = 1.13, WHEEL = 0.13;
/** Where the wheels run under each ring, from the middle. */
export const TRACKS = EDGE.map(([a, b]) => [a + 0.75, b - 0.75]);
const rings: Group[][] = CELLS.map((n, i) => {
  const [a, b] = EDGE[i], out = MID[i], long = b - a - 0.06, step = 2 * Math.PI / n;
  const paint = [...hoop(a, a + 0.12, -0.26, 0), ...hoop(b - 0.12, b, -0.26, 0)], rails: BufferGeometry[] = [], gold: BufferGeometry[] = [], wheels: BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    // The gap has rails too, so a car of an outer ring can cross.
    for (const s of [-1, 1]) {
      at(rails, k * step, 0.12, 0.03, long, s * SIDE, -0.015, out);
      at(paint, k * step, 0.08, 0.2, long - 0.2, s * SIDE, -0.13, out);
      if (k === GAPS[i]) at(gold, k * step, 0.14, 0.03, long, s * (SIDE - 0.16), -0.03, out);
    }
    for (const r of TRACKS[i]) {
      wheels.push(new CylinderGeometry(WHEEL, WHEEL, 0.1, 20).rotateX(Math.PI / 2).translate(0, -0.26 - WHEEL / 2, r).rotateY((k + 0.5) * step));
      at(paint, (k + 0.5) * step, 0.26, 0.14, 0.18, 0, -0.17, r);
    }
  }
  const one = new Group();
  weld(paint, painted, one);
  weld([...rails, ...wheels], bare, one);
  weld(hoop(a + 0.12, b - 0.12, -0.08, -0.045), plate, one);
  if (gold.length) weld(gold, yellow, one);
  return Array.from({ length: LEVELS }, (_, l) => {
    const o = l ? one.clone() : one;
    o.position.y = levelY(l);
    scene.add(o);
    return o;
  });
});
/** Turns ring i of level l to angle a. */
export const setRing = (l: number, i: number, a: number) => { rings[i][l].rotation.y = a; };
