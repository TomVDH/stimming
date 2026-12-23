// The wing's shape as plain numbers: outline, section, bend and winglet.
// Aircraft frame: x to the nose, y up, z out of the left window, in metres.
type Vec3 = [number, number, number];
export interface WingletPt { le: number; c: number; y: number; z: number; ny: number; nz: number }

const D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// The wing starts at the fuselage and folds up into the winglet at Z_FOLD.
export const Z_ROOT = 1.2, Z_FOLD = 24;
// The winglet's length along its own curve; TIP_SPAN is the whole span so measured.
const LET_S = 3.7;
export const TIP_SPAN = Z_FOLD + LET_S;

// The upper skin's crest: dihedral plus a bend that grows outboard.
export const flex = (z: number) => { const s = z - Z_ROOT; return -2.6 + 0.06 * s + 0.0018 * s * s; };

// Each edge is the sum of its sweep, so it curves with no corners.
// Leading edge: a swept glove at the root, 26.5 degrees, then a raked tip.
const leSlope = (z: number) => Math.tan(26.5 * D2R) + 0.42 * (1 - ease(1.2, 5.2, z)) + 0.1 * ease(19, 25, z);
// Trailing edge: straight to a soft kink behind the engine, then swept.
const teSlope = (z: number) => 0.2 * ease(6.6, 9.6, z) + 0.07 * ease(19, 25, z);
const STEP = 0.05, EDGE: [number, number][] = [[9.9, -1.2]];
for (let i = 0; Z_ROOT + i * STEP < 25; i++) {
  const z = Z_ROOT + (i + 0.5) * STEP, p = EDGE[i];
  EDGE.push([p[0] - leSlope(z) * STEP, p[1] - teSlope(z) * STEP]);
}
// The leading and trailing edge x at span z.
export function edges(z: number): [number, number] {
  const f = clamp((z - Z_ROOT) / STEP, 0, EDGE.length - 1.001), i = Math.floor(f);
  return [lerp(EDGE[i][0], EDGE[i + 1][0], f - i), lerp(EDGE[i][1], EDGE[i + 1][1], f - i)];
}

// Half thickness at chord fraction s, for thickness ratio 1.
// A NACA 00xx form, warped so its crest sits at 37 percent of the chord.
export const half = (s0: number) => {
  const s = s0 * (0.72 + 0.28 * s0);
  return 5 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4);
};
// The aft part carries more camber, so the skin falls away to the flaps.
export const camber = (s: number) => 0.056 * s * (1 - s) + 0.07 * s ** 3 * (1 - s);
// The wing thins from root to tip, and its nose turns down outboard.
const thick = (z: number) => lerp(0.145, 0.1, clamp((z - Z_ROOT) / (Z_FOLD - Z_ROOT)) ** 0.8);
const twist = (z: number) => 0.052 * (1 - clamp((z - Z_ROOT) / (Z_FOLD - Z_ROOT)));
export function frame(z: number) {
  const [le, te] = edges(z), c = le - te, t = thick(z);
  return { le, c, t, tw: twist(z), yc: flex(z) - (t * half(0.37) + camber(0.37)) * c };
}
// A point on the skin at chord fraction s and span z; side is 1 above, -1 below.
export function skin(s: number, z: number, side: number): Vec3 {
  const f = frame(z);
  return [f.le - s * f.c, f.yc + (camber(s) + side * f.t * half(s) - (s - 0.37) * f.tw) * f.c, z];
}

// The winglet, after the A350's: the wing turns up into a tall, raked sail.
// It starts on the wing's own edges and slopes, so no joint shows.
// The cant turns from 9 to 82 degrees over the first 60 percent.
export const WINGLET = (() => {
  const N = 96, f0 = frame(Z_FOLD);
  const cant = (u: number) => (9.3 + 72.7 * ease(0, 0.6, u)) * D2R;
  const sl0 = Math.atan(leSlope(Z_FOLD)) / D2R, st0 = Math.atan(teSlope(Z_FOLD)) / D2R;
  const tab = [{ le: f0.le, te: f0.le - f0.c, y: f0.yc, z: Z_FOLD }];
  for (let i = 1; i <= N; i++) {
    const u = (i - 0.5) / N, ds = LET_S / N, p = tab[i - 1], ph = cant(u);
    const sl = (sl0 + (48 - sl0) * u * u) * D2R, st = (st0 + (29 - st0) * u) * D2R;
    tab.push({ le: p.le - Math.tan(sl) * ds, te: p.te - Math.tan(st) * ds, y: p.y + Math.sin(ph) * ds, z: p.z + Math.cos(ph) * ds });
  }
  return (u: number): WingletPt => {
    const f = clamp(u) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = tab[i], b = tab[i + 1], ph = cant(u);
    // The leading edge rounds over to meet the trailing edge at the point.
    const te = lerp(a.te, b.te, k), full = lerp(a.le, b.le, k) - te, r = clamp((u - 0.8) / 0.2);
    const c = 0.21 + (full - 0.21) * Math.sqrt(1 - r * r);
    return { le: te + c, c, y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), ny: Math.cos(ph), nz: -Math.sin(ph) };
  };
})();
