// The light lines: two beams through the glass, as legs for the renderer.
import { trace, FILM_X, stopRadius } from './optics.ts';

// Three wavelengths add up to white where they lie together.
const WAVES: { l: number; c: [number, number, number] }[] = [
  { l: 0.630, c: [1, 0.10, 0.02] },
  { l: 0.540, c: [0.04, 0.86, 0.10] },
  { l: 0.460, c: [0.02, 0.08, 0.96] },
];
// Warm light leaves the bird's head, and cool light its feet.
const TINTS: [number, number, number][] = [[1.0, 0.80, 0.52], [0.42, 0.70, 1.0]];
const COUNT = 11;

// from holds the two points that the light leaves.
export function lightLines(from: [number, number][], shift: number, stop: number, gain: number): Float32Array {
  const out: number[] = [];
  from.forEach(([x0, y0], b) => {
    const tint = TINTS[b];
    for (let i = 0; i < COUNT; i++) {
      const h = (i / (COUNT - 1) * 2 - 1) * 12.2, angle = Math.atan2(h - y0, shift - x0);
      for (const w of WAVES) {
        const p = trace(x0, y0, angle, { l: w.l, stop: Math.min(stop, stopRadius(2) + 0.05), shift, film: FILM_X });
        for (let k = 0; k + 1 < p.x.length; k++) {
          // Light shows in satin glass; in air only the dust catches it.
          const g = gain * (p.medium[k] >= 0 ? 1 : k ? 0.42 : 0.3);
          out.push(p.x[k], p.y[k], p.x[k + 1], p.y[k + 1], w.c[0] * tint[0] * g, w.c[1] * tint[1] * g, w.c[2] * tint[2] * g, 0);
        }
      }
    }
  });
  return new Float32Array(out);
}
// The width of a point of the bird on the film, in millimetres.
export function blur(x: number, shift: number, stop: number) {
  const at = (h: number) => { const p = trace(x, 0, Math.atan2(h, shift - x), { shift, film: FILM_X }); return p.y[p.y.length - 1]; };
  return Math.abs(at(6) - at(-6)) * stop / stopRadius(2) * 2;
}
