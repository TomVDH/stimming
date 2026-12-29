// The 50 mm: a double Gauss at f/2, six elements in four groups.
// Source: US patent 2,673,491 (Tronnier, 1954; expired), at F = 50.
// Lengths are millimetres. Light runs along +x; the first vertex is x = 0.

export interface Glass { nd: number; V: number; tint: [number, number, number] }
export interface Surface {
  // The vertex on the axis.
  x: number;
  // The radius of curvature. Positive centres lie to the right.
  R: number;
  // The polished face ends here; a flat ring runs on to the edge.
  a: number;
  // The clear radius that the mount leaves open.
  clear: number;
  // The glass behind the surface; -1 is air.
  after: number;
}
export interface Element { front: number; back: number; edge: number; glass: number }

const F = 50;
// Tints are absorption per millimetre, for red, green and blue.
export const GLASSES: Glass[] = [
  { nd: 1.67125, V: 47.1, tint: [0.0016, 0.0008, 0.0030] },
  { nd: 1.67125, V: 47.1, tint: [0.0016, 0.0008, 0.0030] },
  { nd: 1.69842, V: 30.1, tint: [0.0012, 0.0014, 0.0075] },
  { nd: 1.60266, V: 38.4, tint: [0.0014, 0.0010, 0.0045] },
  { nd: 1.65953, V: 57.0, tint: [0.0018, 0.0009, 0.0026] },
  { nd: 1.71740, V: 48.1, tint: [0.0018, 0.0010, 0.0034] },
];
// Radius, gap to the next surface, glass behind, polished radius, clear radius.
const ROWS: [number, number, number, number, number][] = [
  [0.58950, 0.07510, 0, 13.2, 12.8],
  [1.69660, 0.00235, -1, 13.2, 12.6],
  [0.38554, 0.08053, 1, 12.1, 11.95],
  [0.81537, 0.06550, 2, 12.1, 12.1],
  [0.25502, 0.10931 + 0.09481, -1, 9.0, 9.0],
  [-0.28992, 0.02362, 3, 8.7, 8.7],
  [0.81537, 0.12134, 4, 10.6, 10.6],
  [-0.40771, 0.00376, -1, 10.6, 9.95],
  [8.74182, 0.06443, 5, 10.6, 9.95],
  [-0.79459, 0, -1, 10.6, 9.95],
];
let at = 0;
export const SURFACES: Surface[] = ROWS.map(([R, gap, after, a, clear]) => {
  const s = { x: at * F, R: R * F, a, clear, after };
  at += gap;
  return s;
});
export const ELEMENTS: Element[] = [
  { front: 0, back: 1, edge: 13.2, glass: 0 },
  { front: 2, back: 3, edge: 12.1, glass: 1 },
  { front: 3, back: 4, edge: 12.1, glass: 2 },
  { front: 5, back: 6, edge: 10.6, glass: 3 },
  { front: 6, back: 7, edge: 10.6, glass: 4 },
  { front: 8, back: 9, edge: 10.6, glass: 5 },
];
// The iris sits in the air between surfaces 4 and 5.
export const STOP_X = SURFACES[4].x + 0.10931 * F;

/* ---------- glass ---------- */
const LF = 0.4861327, LD = 0.5875618, LC = 0.6562725;
const inv2 = (l: number) => 1 / (l * l);
// Cauchy's two terms, fitted to the index and the Abbe number.
export function indexOf(glass: number, l = LD) {
  if (glass < 0) return 1;
  const g = GLASSES[glass];
  return g.nd + (g.nd - 1) / g.V * (inv2(l) - inv2(LD)) / (inv2(LF) - inv2(LC));
}

/* ---------- paraxial ---------- */
// A thin ray at height 1 gives the focal length and the back focus.
export function paraxial(l = LD) {
  let y = 1, u = 0, n = 1, stopY = 1;
  SURFACES.forEach((s, i) => {
    const m = indexOf(s.after, l);
    u = (n * u - y * (m - n) / s.R) / m;
    n = m;
    if (i === 4) stopY = y + u * (STOP_X - s.x);
    const next = SURFACES[i + 1];
    if (next) y += u * (next.x - s.x);
  });
  return { f: -1 / u, bfd: -y / u, stopY };
}
// The stop as the film sees it: its place and its scale.
export function exitPupil(l = LD) {
  let ya = 0, ua = 1, yb = 1, ub = 0, n = 1, x = STOP_X;
  for (const s of SURFACES.slice(5)) {
    ya += ua * (s.x - x); yb += ub * (s.x - x); x = s.x;
    const m = indexOf(s.after, l);
    ua = (n * ua - ya * (m - n) / s.R) / m;
    ub = (n * ub - yb * (m - n) / s.R) / m;
    n = m;
  }
  return { x: x - ya / ua, scale: yb - ub * ya / ua };
}
const P = paraxial();
export const FOCAL = P.f;
const LAST = SURFACES[SURFACES.length - 1].x;
// The film sits a little inside the thin-ray focus, where the f/2 beam is smallest.
export const FILM_X = LAST + P.bfd - 0.05;

/* ---------- rings ---------- */
export const STOPS = [2, 2.8, 4, 5.6, 8, 11, 16];
// The iris opening for an f-number.
export const stopRadius = (N: number) => P.stopY * FOCAL / (2 * N);
// The nearest focus is 0.45 m.
export const EXT_MAX = FOCAL ** 2 / (450 - FOCAL);
// How far the glass moves forward to focus at s millimetres.
export const extension = (s: number) => (s === Infinity ? 0 : FOCAL ** 2 / (s - FOCAL));
export const distance = (ext: number) => (ext < 1e-6 ? Infinity : FOCAL + FOCAL ** 2 / ext);

/* ---------- the trace ---------- */
// end: film, the film plane; iris, a blade; mount, the barrel; lost, past the edge.
export interface Path { x: number[]; y: number[]; medium: number[]; end: 'film' | 'iris' | 'mount' | 'lost' }

// One ray in the cut plane. shift moves the glass; negative is toward the subject.
// medium[i] is the glass index along the leg from point i; -1 is air.
export function trace(x0: number, y0: number, angle: number, { l = LD, stop = Infinity, shift = 0, film = FILM_X } = {}): Path {
  const X = [x0], Y = [y0], M: number[] = [];
  let x = x0, y = y0, dx = Math.cos(angle), dy = Math.sin(angle), med = -1;
  const to = (nx: number, ny: number) => { M.push(med); X.push(nx); Y.push(ny); x = nx; y = ny; };
  const done = (end: Path['end']): Path => { M.push(-1); return { x: X, y: Y, medium: M, end }; };
  for (let i = 0; i < SURFACES.length; i++) {
    const s = SURFACES[i], sx = s.x + shift;
    if (i === 5) {
      const ix = STOP_X + shift, iy = y + dy / dx * (ix - x);
      if (Math.abs(iy) > stop) { to(ix, iy); return done('iris'); }
    }
    const cx = sx + s.R, fx = x - cx, b = fx * dx + y * dy, q = b * b - (fx * fx + y * y - s.R * s.R);
    if (q <= 0) return done('lost');
    const t = s.R > 0 ? -b - Math.sqrt(q) : -b + Math.sqrt(q);
    const hx = x + dx * t, hy = y + dy * t;
    // A ray past the clear radius ends on the mount.
    if (Math.abs(hy) > s.clear) {
      const mx = Math.min(hx, sx + sag(i, s.clear));
      to(mx, y + dy / dx * (mx - x));
      return done('mount');
    }
    to(hx, hy);
    let nx = (hx - cx) / s.R, ny = hy / s.R, c = -(dx * nx + dy * ny);
    if (c < 0) { nx = -nx; ny = -ny; c = -c; }
    const e = indexOf(med, l) / indexOf(s.after, l), k = 1 - e * e * (1 - c * c);
    if (k <= 0) return done('lost');
    const g = e * c - Math.sqrt(k);
    dx = e * dx + g * nx;
    dy = e * dy + g * ny;
    med = s.after;
  }
  to(film, y + dy / dx * (film - x));
  return done('film');
}

// How far a surface runs from its vertex at radius r.
export function sag(i: number, r: number) {
  const s = SURFACES[i], h = Math.min(r, s.a);
  return s.R - Math.sign(s.R) * Math.sqrt(s.R * s.R - h * h);
}
