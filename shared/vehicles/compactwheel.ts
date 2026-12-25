// The wheel of the compact sedan: a five-spoke alloy, its brake and its tyre. Units are metres.
// It stands round its own middle, its axle along z and its face to +z.
import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Path, Shape, Vector2 } from 'three';
import { pack, sheet, smooth, solid, trace, unit } from './meshwork.js';
import type { Coat, P, Tri } from './meshwork.js';

// The spokes wear silver paint. Only the lip is bare metal.
const SILVER = 0xbcc1c4;
/** One wheel. r: the radius of its tyre. */
export function compactWheel(r = 0.298): [Coat, BufferGeometry][] {
  const q = r * 0.675, w = 0.0975, out: Tri[] = [], at = (rad: number, a: number) => [rad * q * Math.cos(a), rad * q * Math.sin(a)], vec = (p: P) => new Vector2(p[0], p[1]);
  /** Turns a line of radius and z round the axle. side: the way it looks at each point. */
  const turn = (line: P[], m: Coat, side: P, n = 64) => out.push(...sheet(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return line.map(([rad, z]) => [rad * Math.cos(a), rad * Math.sin(a), z]); }), m, i => { const a = i / n * 2 * Math.PI; return [side[0] * Math.cos(a), side[0] * Math.sin(a), side[1]]; }, { shut: true, g: 9 }));

  // The face: a disc with five soft windows.
  const disc = new Shape(Array.from({ length: 60 }, (_, i) => vec(at(1.0, i / 30 * Math.PI))));
  for (let i = 0; i < 5; i++) {
    const a = (i + 0.5) / 5 * 2 * Math.PI + Math.PI / 2;
    disc.holes.push(new Path(trace([[0.415, -0.24], [0.375, -0.1], [0.37, 0], [0.375, 0.1], [0.415, 0.24], [0.63, 0.36], [0.8, 0.42], [0.85, 0.37], [0.868, 0.18], [0.872, 0], [0.868, -0.18], [0.85, -0.37], [0.8, -0.42], [0.63, -0.36], [0.415, -0.24]].map(([rad, b]) => at(rad, a + b)), 3).map(vec)));
  }
  const face = solid(new ExtrudeGeometry(disc, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelOffset: -0.008, bevelSegments: 4, curveSegments: 1 }).translate(0, 0, w - 0.045), SILVER).filter(t => t.v[0].n[2] > -0.5);
  smooth(face, 0.6);
  // The front is flat, but it shades like a shallow dish.
  for (const t of face) if (t.v.every(v => v.n[2] > 0.985)) for (const v of t.v) v.n = unit([-0.03 * v.p[0] / q ** 2, -0.03 * v.p[1] / q ** 2, 1]);
  out.push(...face);
  // The lip of the rim, its deep barrel and the dark behind the spokes.
  turn([[q * 0.94, w - 0.02], [q * 0.955, w - 0.008], [q * 0.975, w - 0.001], [q * 1.0, w + 0.001], [q * 1.02, w - 0.003], [q * 1.025, w - 0.014]], 'alloy', [0, 1]);
  turn([[q * 0.945, w - 0.018], [q * 0.92, w - 0.05], [q * 0.9, w - 0.1], [q * 0.92, w - 0.15]], SILVER, [-1, 0]);
  turn([[q * 0.93, w - 0.13], [0.01, w - 0.13]], 'dark', [0, 1], 32);
  // The brake: a ring of steel, its hub and the caliper.
  turn([[q * 0.66, w - 0.1], [q * 0.66, w - 0.082], [q * 0.65, w - 0.08], [q * 0.36, w - 0.08], [q * 0.35, w - 0.066], [0.01, w - 0.066]], 'steel', [0, 1], 48);
  const caliper = new Shape(trace([...Array.from({ length: 7 }, (_, i) => at(0.76, 0.35 + i * 0.13)), null, ...Array.from({ length: 7 }, (_, i) => at(0.45, 1.13 - i * 0.13))], 1).map(vec));
  out.push(...solid(new ExtrudeGeometry(caliper, { depth: 0.035, bevelEnabled: false }).translate(0, 0, w - 0.098), 0x3a3d40).filter(t => t.v[0].n[2] > -0.5));

  // A long groove in each spoke, four nuts in dark wells, and a plain cap.
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 2 * Math.PI + Math.PI / 2, groove = trace([[0.4, -0.012], [0.42, -0.03], [0.6, -0.026], [0.84, -0.02], [0.86, 0], [0.84, 0.02], [0.6, 0.026], [0.42, 0.03], [0.4, 0.012]].map(([rad, b]) => at(rad, a + b * 0.8)), 2);
    const shape = new Shape(groove.map(vec));
    out.push(...solid(new ExtrudeGeometry(shape, { depth: 0.0006, bevelEnabled: false }).translate(0, 0, w - 0.006), 0x54595d).filter(t => t.v[0].n[2] > 0.5));
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(0.245, (i + 0.5) / 2 * Math.PI);
    out.push(...solid(new CylinderGeometry(0.0165, 0.0165, 0.001, 24).rotateX(Math.PI / 2).translate(x, y, w - 0.0056), 'dark').filter(t => t.v[0].n[2] > 0.5));
    out.push(...solid(new CylinderGeometry(0.0085, 0.0105, 0.009, 6).rotateX(Math.PI / 2).translate(x, y, w - 0.002), 'steel').filter(t => t.v[0].n[2] > -0.5));
  }
  turn([[0.029, w - 0.007], [0.028, w - 0.001], [0.026, w + 0.0005], [0.023, w - 0.0005], [0.021, w - 0.002], [0.001, w - 0.0005]], 'bright', [0, 1], 32);

  // The tyre: a round shoulder, a bead, and grooves round the tread.
  const half = [[q * 1.015, w - 0.012], [q * 1.05, w - 0.001], [q * 1.075, w - 0.002], [q * 1.09, w + 0.002], [r - 0.055, w + 0.004], [r - 0.034, w + 0.002], [r - 0.03, w - 0.0005], [r - 0.02, w - 0.004], [r - 0.009, w - 0.013], [r - 0.003, w - 0.024], [r - 0.001, w - 0.034]];
  const groove = (z: number) => [[r, z + 0.0045], [r - 0.006, z + 0.0035], [r - 0.006, z - 0.0035], [r, z - 0.0045]];
  turn([...half, ...groove(0.045), ...groove(0.015), ...groove(-0.015), ...groove(-0.045), ...[...half].reverse().map(([a, z]) => [a, -z])], 'tyre', [1, 0]);
  // Short cuts across both shoulders.
  for (let i = 0; i < 76; i++) for (const s of [1, -1]) {
    const line = [[r - 0.0125, w - 0.009], [r - 0.0035, w - 0.0225], [r + 0.0002, w - 0.046]], a = i / 38 * Math.PI + (s < 0 ? 0.04 : 0);
    out.push(...sheet([-0.006, 0.006].map(b => line.map(([rad, z], k) => { const c = a + b + 0.02 * k; return [(rad + 0.0006) * Math.cos(c), (rad + 0.0006) * Math.sin(c), s * z]; })), 'dark', [Math.cos(a), Math.sin(a), 0.5 * s]));
  }
  return pack(out);
}
