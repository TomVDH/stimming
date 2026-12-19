// The light lines: two beams through the glass, as legs for the renderer.
import { trace, FILM_X, stopRadius } from './optics.ts';

// Three wavelengths add up to white where they lie together.
const WAVES: { l: number; c: [number, number, number] }[] = [
  { l: 0.630, c: [1, 0.10, 0.02] },
  { l: 0.540, c: [0.04, 0.86, 0.10] },
  { l: 0.460, c: [0.02, 0.08, 0.96] },
];
const DEG = Math.PI / 180;
// A sun on the axis, and the sky above it.
const BEAMS: { angle: number; tint: [number, number, number]; count: number }[] = [
  { angle: 0, tint: [1.0, 0.80, 0.52], count: 13 },
  { angle: -12 * DEG, tint: [0.42, 0.70, 1.0], count: 13 },
];
const X0 = -90;

export function lightLines(shift: number, stop: number, gain: number): Float32Array {
  const out: number[] = [];
  const open = stopRadius(2);
  for (const b of BEAMS) {
    for (let i = 0; i < b.count; i++) {
      const h = (i / (b.count - 1) * 2 - 1) * 12.3, y0 = h - Math.tan(b.angle) * (shift - X0);
      for (const w of WAVES) {
        const p = trace(X0, y0, b.angle, { l: w.l, stop: Math.min(stop, open + 0.05), shift, film: FILM_X });
        for (let k = 0; k + 1 < p.x.length; k++) {
          // Light shows in satin glass; in air only the dust catches it.
          const g = gain * (p.medium[k] >= 0 ? 1 : 0.42);
          out.push(p.x[k], p.y[k], p.x[k + 1], p.y[k + 1], w.c[0] * b.tint[0] * g, w.c[1] * b.tint[1] * g, w.c[2] * b.tint[2] * g, 0);
        }
      }
    }
  }
  return new Float32Array(out);
}
