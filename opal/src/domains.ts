// Opal domains: the CPU's view of the cells of ordered silica spheres.
// The shared part (shared/opal.js) builds the table; the sound reads the same cells.
// Each cell flashes one spectral colour when the light meets its lattice.
import { N_OPAL, type OpalCell } from '../../shared/opal.js';
import { surfaceAt, type Cut } from './cuts.ts';

// The soft box's spread, seen inside the stone, in radians.
export const BOX_SIGMA = 0.045;

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Cell = OpalCell;

const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const norm: (p: Vec3) => Vec3 = p => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
// GLSL refract: i and n are unit vectors, eta the index ratio.
function refract(i: Vec3, n: Vec3, eta: number): Vec3 {
  const c = dot(n, i), k = 1 - eta * eta * (1 - c * c);
  if (k < 0) return [0, 0, 0];
  const f = eta * c + Math.sqrt(k);
  return [eta * i[0] - f * n[0], eta * i[1] - f * n[1], eta * i[2] - f * n[2]];
}

// The flash of each cell at its centre, as the shader sees it.
// cam and light are in the tray's frame: the eye's place, the light's direction.
// width is the stone's flash width, as in the shader.
// It returns the cells whose flash rose past the mark since the last call.
export function flares(cells: Cell[], cam: Vec3, light: Vec3, cut: Cut, width = 1) {
  const out = [];
  for (const c of cells) {
    const { p: P, n: N } = surfaceAt(cut, c.x, c.y);
    const rd = norm([P[0] - cam[0], P[1] - cam[1], P[2] - cam[2]]);
    const din = refract(rd, N, 1 / N_OPAL);
    const lin = refract([-light[0], -light[1], -light[2]], N, 1 / N_OPAL);
    const h = norm([-din[0] - lin[0], -din[1] - lin[1], -din[2] - lin[2]]);
    const sw = c.sig * width, se = sw * sw + BOX_SIGMA * BOX_SIGMA;
    const lobe = Math.exp(-(1 - dot(h, c.n)) / se) * c.g;
    const lam = c.l0 * Math.abs(dot(lin, c.n));
    if (c.armed && lobe > 0.55 && lam > 410 && lam < 700) { c.armed = false; out.push({ c, lobe, lam }); }
    else if (lobe < 0.2) c.armed = true;
    c.lobe = lobe;
  }
  return out;
}
