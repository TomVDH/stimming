// Where the strip lamps hang, how far each is on, and their light level at any point.
// The lit surfaces, the mirrors and the haze read this one map.
import { B, F, R } from '../park.ts';
import { type N, T } from '../gpu.ts';
import { APART, BAY, LINES, rowZ, tall, X0 } from './dims.ts';

// A strip's half length, and its height over the floor line.
export const STRIP = { half: 1.2, high: BAY.H - 0.335 };
// Two rows share a lit beam line, so the light has no step where two rows meet.
// On an inner line the strip hangs beside the beam, clear of a crossing car.
export const HUNG = Array.from({ length: R }, (_, r) => {
  const line = r % 2 ? r + 1 : r, inner = line % R > 0;
  return { z: LINES[line] + (r % 2 ? 1 : -1) * (inner ? 0.14 : 0.03), top: BAY.H - (inner ? 0.12 : 0.26) };
});

export const LAMPS = B * F * R;
/** How far each strip is on, 0 to 1: bay b on floor f in row r is at ( r * F + f ) * B + b. */
export const ON = new Float32Array(LAMPS).fill(1);
const lampOn = T.uniformArray(ON, 'float'), lampZ = T.uniformArray(HUNG.map(h => h.z), 'float');
/** How much of the indoor light the lamps give, by the hour. */
export const share = T.uniform(0);

const { abs, clamp, floor, int, mix, smoothstep, step } = T;
const rowAt = (z: N) => clamp(floor(z.negate().add(rowZ(0) + APART / 2).div(APART)), 0, R - 1);
/** The z of the strip that lights a point at z. */
export const stripZ = (z: N) => lampZ.element(int(rowAt(z)));
/** Strip i counts the bays and floors of one row; z gives the row. Two rows meet at the same level on their border. */
export const lampAt = T.Fn(([i, z]: N[]) => {
  const row = rowAt(z).toVar(), off = z.negate().add(rowZ(0)).sub(row.mul(APART)).toVar();
  const beside = clamp(row.add(step(0, off).mul(2).sub(1)), 0, R - 1);
  const at = (r: N) => lampOn.element(int(r.mul(B * F).add(i).add(0.5)));
  return mix(at(row), at(beside), smoothstep(-0.8, 0.8, abs(off).sub(APART / 2)));
});
/** The lamps' level at p, 0 to 1. Two bays meet at the same level on their border. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const at = clamp(p.x.sub(X0).div(BAY.L), 0, B - 0.001).toVar(), b = floor(at).toVar(), off = at.sub(b).sub(0.5).toVar();
  const row = clamp(floor(p.y.div(BAY.H)), 0, F - 1).mul(B).toVar(), beside = clamp(b.add(step(0, off).mul(2).sub(1)), 0, B - 1);
  return mix(lampAt(row.add(b), p.z), lampAt(row.add(beside), p.z), smoothstep(0, 0.5, abs(off)).mul(0.5));
});
/** 1 inside the tower. The walls, the roof and the open faces bound the light. */
export const inside = (p: N) => smoothstep(X0 - 0.28, X0 - 0.1, p.x).mul(smoothstep(-X0 + 0.1, -X0 + 0.28, p.x).oneMinus()).mul(step(p.y, tall + 0.005));
