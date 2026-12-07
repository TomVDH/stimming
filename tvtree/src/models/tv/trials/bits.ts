import { BoxGeometry, CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SetBuild } from '../parts.ts';

/* ---------- face parts the trial sets share ---------- */
// Sizes are before scale, like the kind specs.

// A dark cloth panel with upright trim slats.
export function grille(b: SetBuild, x: number, y: number, w: number, h: number, n: number) {
  const s = b.s;
  b.add('dark', new RoundedBoxGeometry(w * s, h * s, 0.012 * s, 2, 0.006 * s), x, y, b.zf);
  for (let i = 0; i < n; i++) {
    const sx = x + (i - (n - 1) / 2) * (w / n) * s;
    b.add('trim', new RoundedBoxGeometry(0.008 * s, h * 0.92 * s, 0.01 * s, 2, 0.003 * s), sx, y, b.zf + 0.008 * s);
  }
}
// A grid of round speaker holes.
export function holes(b: SetBuild, x: number, y: number, cols: number, rows: number, step = 0.02) {
  const s = b.s, r = step * 0.28 * s;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const hx = x + (i - (cols - 1) / 2) * step * s, hy = y - (j - (rows - 1) / 2) * step * s;
    b.add('dark', new CylinderGeometry(r, r, 0.006 * s, 10), hx, hy, b.zf + 0.001, Math.PI / 2);
  }
}
// A telescoping rod: three sections, each thinner, with a ball tip.
// tilt leans the rod sideways from upright.
export function rod(b: SetBuild, x: number, y: number, z: number, len: number, tilt: number) {
  const s = b.s, L = len * s, parts = [];
  let at = 0;
  for (const [f, r] of [[0.36, 0.006], [0.34, 0.0045], [0.3, 0.0032]]) {
    parts.push(new CylinderGeometry(r * s, r * s, f * L, 8).translate(0, at + (f * L) / 2, 0));
    // A ferrule marks each joint.
    parts.push(new CylinderGeometry(r * s * 1.5, r * s * 1.5, 0.008 * s, 8).translate(0, at, 0));
    at += f * L;
  }
  parts.push(new SphereGeometry(0.011 * s, 12, 8).translate(0, at, 0));
  for (const g of parts) b.add('metal', g.rotateZ(tilt), x, y, z);
}
// A big tuning dial: a chrome ring, a cream face and a pointer.
export function dial(b: SetBuild, x: number, y: number, r: number) {
  const s = b.s;
  b.add('metal', new TorusGeometry(r * s, 0.006 * s, 8, 36), x, y, b.zf + 0.004 * s);
  b.add('trim', new CylinderGeometry(r * s, r * s, 0.008 * s, 36), x, y, b.zf + 0.002 * s, Math.PI / 2);
  b.add('dark', new BoxGeometry(0.006 * s, r * 0.85 * s, 0.006 * s), x, y + r * 0.3 * s, b.zf + 0.008 * s, 0, -0.5);
  b.add('dark', new CylinderGeometry(r * 0.22 * s, r * 0.22 * s, 0.014 * s, 18), x, y, b.zf + 0.008 * s, Math.PI / 2);
}
// An upright rack handle: a bar on two short posts.
export function rackHandle(b: SetBuild, x: number, y: number, h: number) {
  const s = b.s, out = 0.032 * s;
  b.add('metal', new CapsuleGeometry(0.008 * s, h * s, 4, 10), x, y, b.zf + out);
  for (const sg of [-1, 1]) b.add('metal', new CapsuleGeometry(0.007 * s, out, 4, 10), x, y + (sg * h * s) / 2, b.zf + out / 2, Math.PI / 2);
}
// A row of square push buttons.
export function buttons(b: SetBuild, x: number, y: number, n: number, step = 0.03) {
  const s = b.s;
  for (let i = 0; i < n; i++) b.add('trim', new RoundedBoxGeometry(0.02 * s, 0.014 * s, 0.012 * s, 2, 0.003 * s), x + (i - (n - 1) / 2) * step * s, y, b.zf + 0.004 * s);
}
