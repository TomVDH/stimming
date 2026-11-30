// Lattice members from struts: a box boom and a square tower.
// The boom is ported from tarpwrap/rigs.js.
import { Vector3 } from 'three';
import type { P3, Struts } from './struts.ts';

export interface LatticeOptions {
  // The boom narrows to a point at each end.
  taper?: boolean;
  // Half width at b; the default is the half width at a.
  hw1?: number;
  // false leaves the zigzag braces out, for the far rig.
  braces?: boolean;
  color?: number;
}

// A lattice box boom from a to b: four chords, rails and zigzag braces.
export function lattice(st: Struts, a: P3, b: P3, hw: number, n: number, rad: number, o: LatticeOptions = {}) {
  const { taper = true, hw1 = hw, braces = true, color } = o;
  const A = new Vector3(...a), B = new Vector3(...b), u = B.clone().sub(A), len = u.length();
  u.normalize();
  const side = Math.abs(u.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), up = new Vector3().crossVectors(side, u).normalize();
  // The side must be square to the boom, or the section shears.
  side.crossVectors(u, up).normalize();
  const k = (t: number) => (hw + (hw1 - hw) * t) * (taper ? Math.min(1, 0.25 + t * n / 1.6, 0.25 + (1 - t) * n / 1.6) : 1);
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (i: number, j: number): P3 => { const q = Q[j], t = i / n; return A.clone().addScaledVector(u, len * t).addScaledVector(side, q[0] * k(t)).addScaledVector(up, q[1] * k(t)).toArray(); };
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    st.add(at(i, j), at(i + 1, j), rad, color);
    st.add(at(i + 1, j), at(i + 1, (j + 1) % 4), rad * 0.5, color);
    if (braces) st.add(at(i, (i + j) % 2 ? j : (j + 1) % 4), at(i + 1, (i + j) % 2 ? (j + 1) % 4 : j), rad * 0.45, color);
  }
}

// A square tower on a base centre c: four legs, girts, and X braces.
// hw0 and hw1 are the half widths at the base and the top.
export function tower(st: Struts, c: P3, h: number, hw0: number, hw1: number, n: number, rad: number, o: { cross?: boolean; color?: number } = {}) {
  const { cross = true, color } = o;
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (i: number, j: number): P3 => { const t = i / n, w = hw0 + (hw1 - hw0) * t; return [c[0] + Q[j][0] * w, c[1] + h * t, c[2] + Q[j][1] * w]; };
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    const j2 = (j + 1) % 4;
    st.add(at(i, j), at(i + 1, j), rad, color);
    st.add(at(i + 1, j), at(i + 1, j2), rad * 0.6, color);
    // One diagonal alone zigzags up the face.
    const flip = (i + j) % 2 === 1;
    st.add(at(i, flip ? j2 : j), at(i + 1, flip ? j : j2), rad * 0.45, color);
    if (cross) st.add(at(i, flip ? j : j2), at(i + 1, flip ? j2 : j), rad * 0.45, color);
  }
}
