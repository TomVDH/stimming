// The road signs at the roundabout: give way, over the blue sign with three arrows. They follow Belgian practice.
import { CylinderGeometry, ExtrudeGeometry, Matrix4, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { FLOOR } from '../dims.ts';
import { RING_SIGNS } from '../lanes.ts';
import { add } from './grey.ts';
import type { Tone } from './grey.ts';

type Line = [number, number][];
const outline = (l: Line) => new Shape(l.map(p => new Vector2(...p)));
const face = (l: Line, z: number) => new ShapeGeometry(outline(l)).translate(0, 0, z);
// The step between two layers of paint, in metres.
const COAT = 0.012;
/** Points round a circle, from angle a to b. */
const round = (r: number, a: number, b: number, n: number): Line => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [r * Math.cos(t), r * Math.sin(t)]; });
/** A triangle that stands on its tip. r runs from its middle to a corner. */
const wedge = (r: number): Line => [Math.PI / 6, 5 * Math.PI / 6, 3 * Math.PI / 2].map(t => [r * Math.cos(t), r * Math.sin(t)]);
/** One of the three arrows, r metres round the middle. It turns to the left, as the traffic does. */
function arrow(r: number, from: number): Line {
  const to = from + 1.25, w = r * 0.12;
  return [...round(r + w, from, to, 6), [(r + 2.6 * w) * Math.cos(to), (r + 2.6 * w) * Math.sin(to)], [r * Math.cos(to + 0.5), r * Math.sin(to + 0.5)], [(r - 2.6 * w) * Math.cos(to), (r - 2.6 * w) * Math.sin(to)], ...round(r - w, to, from, 6)];
}
// Heights over the pavement: the blue disc's middle, the triangle's middle and the post's top.
const DISC = 2.3, WEDGE = 3.05, TOP = 3.35;

/** Adds the signs. */
export function signs() {
  for (const { x, z, dx, dz } of RING_SIGNS) {
    const turn = new Matrix4().makeRotationY(Math.atan2(-dx, -dz)).setPosition(x, FLOOR.pavement, z);
    const put = (g: BufferGeometry, tone: Tone, y = 0) => add(g.translate(0, y, 0).applyMatrix4(turn), tone);
    put(new CylinderGeometry(0.035, 0.035, TOP, 10).translate(0, TOP / 2, 0), 'steel');
    // Each plate is grey at its back.
    const plate = (l: Line, y: number) => put(new ExtrudeGeometry(outline(l), { depth: 0.02, bevelEnabled: false }).translate(0, 0, 0.04), 'steel', y);
    plate(round(0.35, 0, 2 * Math.PI, 28).slice(1), DISC);
    put(face(round(0.35, 0, 2 * Math.PI, 28).slice(1), 0.06 + COAT), 'white', DISC);
    put(face(round(0.33, 0, 2 * Math.PI, 28).slice(1), 0.06 + 2 * COAT), 'blue', DISC);
    for (let i = 0; i < 3; i++) put(face(arrow(0.21, i * 2 * Math.PI / 3), 0.06 + 3 * COAT), 'white', DISC);
    plate(wedge(0.52), WEDGE);
    put(face(wedge(0.52), 0.06 + COAT), 'red', WEDGE);
    put(face(wedge(0.33), 0.06 + 2 * COAT), 'white', WEDGE);
  }
}
