// The barrel's profile: parts as polygons in (x, radius), in millimetres.
// Each part turns about the axis, so one profile gives the cut face and the shell.
// Moving parts ride with the glass; fixed parts stay with the mount.
import { STOP_X } from './optics.ts';

type Pt = [number, number];
// Materials: raw metal, brass, black steel or plastic.
const METAL = 0, BRASS = 1, BLACK = 2;
interface Part { mat: number; pts: Pt[] }

// Thread teeth from x0 to x1: base radius r, crest r + h.
function teeth(x0: number, x1: number, r: number, pitch: number, h: number): Pt[] {
  const dir = Math.sign(x1 - x0), n = Math.floor(Math.abs(x1 - x0) / pitch), out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + dir * pitch * i;
    out.push([x, r], [x + dir * pitch * 0.42, r + h], [x + dir * pitch * 0.58, r + h]);
  }
  out.push([x0 + dir * pitch * n, r]);
  return out;
}

export const HELIX = { pitch: 1.5, x0: 12, x1: 26.6, r0: 19.3, r1: 21.35 };

const MOVING: Part[] = [
  // The filter rim, threaded inside.
  { mat: METAL, pts: [[-5.2, 18.0], [-5.2, 19.3], [-4.9, 19.6], [1.3, 19.6], [1.3, 15.4], [0.4, 14.5], [-1.4, 15.9], [-1.4, 17.4], ...teeth(-1.5, -4.9, 17.4, 0.75, 0.42)] },
  // The front retaining ring, screwed into the cell.
  { mat: BLACK, pts: [[2.97, 12.86], [1.5, 13.4], ...teeth(1.5, 3.1, 14.85, 0.5, 0.28), [3.14, 13.32]] },
  // The front cell.
  { mat: METAL, pts: [[1.45, 14.98], ...teeth(1.5, 3.3, 14.98, 0.5, 0.28), [3.35, 13.32], [9.7, 13.32], [9.7, 12.2], [14.96, 12.2], [14.96, 9.6], [15.5, 9.6], [15.5, 16.88], [1.45, 16.88]] },
  // The spacer between the first glass and the doublet.
  { mat: BLACK, pts: [[4.79, 12.7], [4.93, 13.2], [9.56, 13.2], [9.56, 12.3], [8.32, 12.3], [8.14, 12.0], [6.6, 12.55]] },
  // The iris housing, its rear plate and its cam ring.
  { mat: METAL, pts: [[15.62, 9.4], [16.3, 9.4], [16.3, 14.6], [18.25, 14.6], [18.25, 16.88], [15.62, 16.88]] },
  { mat: BLACK, pts: [[16.98, 9.4], [17.42, 9.4], [17.42, 14.42], [16.98, 14.42]] },
  { mat: BRASS, pts: [[17.56, 11.4], [18.16, 11.4], [18.16, 14.42], [17.56, 14.42]] },
  // The rear cell and its shoulder.
  { mat: METAL, pts: [[17.58, 9.2], [18.42, 9.2], [18.42, 10.72], [30.6, 10.72], ...teeth(30.7, 32.9, 11.2, 0.5, 0.28), [32.95, 12.6], [21.4, 12.6], ...teeth(21.4, 18.7, 12.6, 0.75, 0.4).slice(1), [18.35, 12.4], [18.35, 11.2], [17.58, 11.2]] },
  { mat: BLACK, pts: [[26.03, 10.0], [25.8, 10.6], [28.9, 10.6], [28.88, 10.0], [27.5, 10.3]] },
  { mat: BLACK, pts: [[30.8, 10.05], [30.7, 10.62], ...teeth(30.7, 32.6, 11.07, 0.5, 0.28), [32.75, 10.8]] },
  // The main block holds both cells.
  { mat: METAL, pts: [[1.45, 17.0], [1.45, 19.5], [10.2, 19.5], [10.2, 18.2], [22, 18.2], [22, 12.75], ...teeth(21.4, 18.7, 12.75, 0.75, 0.4), [18.38, 12.75], [18.38, 17.0]] },
  // The aperture ring, its ball and its spring hole.
  { mat: METAL, pts: [[1.7, 19.72], [1.7, 22.3], [2.2, 22.9], [4.4, 22.9], [4.9, 22.2], [8.8, 22.2], [9.4, 21.6], [9.4, 19.72], [8.1, 19.72], [8.1, 21.3], [7.1, 21.3], [7.1, 19.72]] },
  { mat: BRASS, pts: [[7.22, 19.75], [7.35, 20.15], [7.6, 20.28], [7.85, 20.15], [7.98, 19.75], [7.85, 19.58], [7.35, 19.58]] },
  // The helicoid carries the block forward.
  { mat: BRASS, pts: [[10.35, 18.32], [10.35, 20.0], [12, 20.2], ...teeth(12, 29.6, 20.2, HELIX.pitch, 0.78), [30.2, 20.0], [30.2, 18.32]] },
];
const FIXED: Part[] = [
  // The focus ring, threaded inside, and its grip.
  { mat: METAL, pts: [[11.2, 21.3], [11.2, 24.2], [11.9, 25.5], [13.2, 26.6], [13.35, 25.8], [24.7, 25.8], [24.85, 26.6], [26, 25.6], [26.7, 25.2], [26.7, 20.32], ...teeth(25.5, 12, 20.32, HELIX.pitch, 0.78), [11.6, 20.5]] },
  { mat: BLACK, pts: [[13.45, 25.88], [13.45, 27.1], [13.7, 27.35], [24.35, 27.35], [24.6, 27.1], [24.6, 25.88]] },
  // The mount barrel, with a screw.
  { mat: METAL, pts: [[26.85, 23.2], [26.85, 25.3], [28, 26.2], [36, 26.2], [36.6, 25], [40.1, 25], [40.1, 27.4], [42.2, 27.4], [42.2, 22.2], [38.5, 22.2], [38.5, 21.6], [31.1, 21.6], [31.1, 23.2], [30.45, 23.2], [30.45, 25.4], [29.05, 25.4], [29.05, 23.2]] },
  { mat: BRASS, pts: [[29.2, 22.3], [29.2, 25.25], [30.3, 25.25], [30.3, 22.3]] },
  // The steel bayonet.
  { mat: METAL, pts: [[42.35, 18.7], [42.35, 26], [43.4, 26], [43.4, 21], [45.2, 21], [45.2, 20.1], [43.5, 19.4], [43.5, 18.7]] },
  // The ribbed baffle stops stray light.
  { mat: BLACK, pts: [[33.6, 20.2], [33.6, 21.45], [42.2, 21.45], [42.2, 16], [41.5, 16.8], [41.2, 16.3], [40.2, 17.3], [39.9, 16.8], [38.9, 17.8], [38.6, 17.3], [37.6, 18.3], [37.3, 17.8], [36.3, 18.8], [36, 18.3], [35, 19.3], [34.7, 18.8]] },
];

// A baked sheet: its corner and size in millimetres, and its texels.
export interface Sheet { x: number; r: number; w: number; h: number; W: number; H: number; data: Float32Array }

/* ---------- distance transform ---------- */
const INF = 1e20;
// One row of the exact squared distance transform (Felzenszwalb and Huttenlocher).
function edt1(g: Float64Array, off: number, step: number, n: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 0; q < n; q++) f[q] = g[off + q * step];
  for (let q = 1, k = 0; q < n; q++) {
    let s = 0;
    do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    v[++k] = q; z[k] = s; z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    g[off + q * step] = f[r] + (q - r) * (q - r);
  }
}
function edt(g: Float64Array, W: number, H: number) {
  const n = Math.max(W, H), f = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < W; x++) edt1(g, x, W, H, f, v, z);
  for (let y = 0; y < H; y++) edt1(g, y * W, 1, W, f, v, z);
}

/* ---------- bake ---------- */
// Texels per millimetre.
const RES = 24;
// Three channels hold the signed distance to each material, in millimetres.
// The fourth holds a tone per part.
function bake(parts: Part[], x: number, r: number, w: number, h: number): Sheet {
  const W = Math.round(w * RES), H = Math.round(h * RES), data = new Float32Array(W * H * 4).fill(9);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('no 2D canvas');
  const outer = new Float64Array(W * H), inner = new Float64Array(W * H);
  for (let m = 0; m < 3; m++) {
    g.clearRect(0, 0, W, H);
    for (const [k, p] of parts.entries()) {
      if (p.mat !== m) continue;
      g.fillStyle = `rgb(${Math.round(((k * 0.618034 + 0.3) % 1) * 255)} 0 0)`;
      g.beginPath();
      p.pts.forEach(([px, pr], i) => { const X = (px - x) * RES, Y = (pr - r) * RES; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
      g.closePath();
      g.fill();
    }
    const px = g.getImageData(0, 0, W, H).data;
    // The coverage of an edge texel gives a distance finer than a texel.
    for (let i = 0; i < W * H; i++) {
      const a = px[i * 4 + 3] / 255, d = 0.5 - a;
      outer[i] = a === 1 ? 0 : a === 0 ? INF : Math.max(0, d) ** 2;
      inner[i] = a === 1 ? INF : a === 0 ? 0 : Math.max(0, -d) ** 2;
    }
    edt(outer, W, H);
    edt(inner, W, H);
    for (let i = 0; i < W * H; i++) {
      data[i * 4 + m] = Math.max(-8, Math.min(8, (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / RES));
      if (px[i * 4 + 3] > 127) data[i * 4 + 3] = px[i * 4] / 255;
    }
  }
  return { x, r, w, h, W, H, data };
}
export const bakeMoving = () => bake(MOVING, -6, 8.5, 40, 15);
export const bakeFixed = () => bake(FIXED, 10.5, 15, 35.5, 13.5);

// The zones that a drag can turn, as x range and radius range.
export const RINGS = {
  aperture: { x0: 1.2, x1: 9.8, r0: 19, r1: 23.5, moves: true },
  focus: { x0: 11, x1: 27, r0: 20.2, r1: 28, moves: false },
};
// Blades run between these radii, at the stop.
export const IRIS = { x: STOP_X, out: 14.3 };
