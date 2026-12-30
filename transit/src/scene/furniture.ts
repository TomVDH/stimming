// The stop poles and the bollards, after Belgian ones. lamps.ts adds the lamp posts.
import { CylinderGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { BOLLARDS, STOP_POLES } from '../furniture.ts';
import type { StopPole } from '../furniture.ts';
import { FLOOR } from '../dims.ts';
import { add, box } from './grey.ts';
import type { Tone } from './grey.ts';

// The colours of the lines.
const LINES: Tone[] = ['green', 'pink', 'blue', 'red', 'teal'];
// The plate: its width, its lower and upper edge over the ground, and its thickness.
const PLATE = { wide: 0.46, y0: 2.28, y1: 2.98, thick: 0.03 }, HIGH = 3.05, R = 0.035;
/** One stop: a yellow pole, a white plate that people on the pavement see from both ways, and a timetable. */
function stop({ x, y, z, out, tram, lines }: StopPole) {
  add(new CylinderGeometry(R, R, HIGH, 10).translate(x, y + HIGH / 2, z), 'yellow');
  const { wide, y0, y1, thick } = PLATE, at = (v: number) => z + out * (R + 0.01 + v), t = thick / 2;
  box('white', x - t, x + t, y + y0, y + y1, at(0), at(wide));
  // Each side has the same picture. v runs from the pole outward and h up from the plate's foot.
  for (const s of [-1, 1]) {
    const layer = (tone: Tone, v0: number, v1: number, h0: number, h1: number, k = 1) => {
      const r = Math.min(0.02, (h1 - h0) / 3), a = Math.min(at(v0), at(v1)), b = Math.max(at(v0), at(v1));
      const line = [[a + r, h0], [b - r, h0], [b, h0 + r], [b, h1 - r], [b - r, h1], [a + r, h1], [a, h1 - r], [a, h0 + r]].map(([u, h]) => new Vector2(-s * u, y + y0 + h));
      add(new ShapeGeometry(new Shape(s > 0 ? line.reverse() : line)).rotateY(s * Math.PI / 2).translate(x + s * (t + 0.003 * k), 0, 0), tone);
    };
    // The head: a yellow and a black field, then the dark band for the name.
    layer('yellow', 0.05, 0.17, 0.59, 0.65);
    layer('black', 0.19, 0.25, 0.59, 0.65);
    layer('black', 0.03, wide - 0.03, 0.49, 0.555);
    // A small bus or tram.
    layer('black', 0.31, 0.41, 0.6, 0.655);
    layer('white', 0.32, 0.4, 0.623, 0.645, 2);
    if (tram) layer('black', 0.355, 0.365, 0.655, 0.675);
    lines.forEach((c, i) => layer(LINES[c], 0.05 + (i % 2) * 0.19, 0.21 + (i % 2) * 0.19, 0.35 - Math.floor(i / 2) * 0.13, 0.44 - Math.floor(i / 2) * 0.13));
  }
  // The timetable hangs on the pole at the height of the eyes.
  box('zinc', x - 0.03, x + 0.03, y + 1.1, y + 1.72, at(-0.01), at(0.34));
  for (const s of [-1, 1]) box('white', x + s * 0.03, x + s * 0.034, y + 1.14, y + 1.68, at(0.02), at(0.31));
}
/** One bollard: black, with a white band near the top. */
function bollard([x, z]: [number, number]) {
  const y = FLOOR.pavement, part = (tone: Tone, r0: number, r1: number, a: number, b: number) => add(new CylinderGeometry(r1, r0, b - a, 8, 1, tone === 'white').translate(x, y + (a + b) / 2, z), tone);
  part('black', 0.055, 0.05, 0, 0.92);
  part('black', 0.05, 0.022, 0.92, 0.96);
  part('white', 0.054, 0.0535, 0.72, 0.82);
}
/** Adds the stop poles and the bollards to the block. */
export function furniture() {
  STOP_POLES.forEach(stop);
  BOLLARDS.forEach(bollard);
}
