// The cabin behind the instrument studies: the camera of the stills and the bent frame.
// The camera is fitted to twelve known points. Metres and radians. After gasgiant/src/cabin.ts.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, k) => a + (b - a)*k;
export const smooth = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
const EYE = [-0.13698, 0.00779, 0.37283], YAW = 0.28807, PITCH = 0.05281, ROLL = 0.12553, F = 0.5941;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
export const eye = EYE;
// A still is 1264 by 688 pixels.
export function project(a, b, c) {
  const x = a - EYE[0], y = b - EYE[1], z = c - EYE[2];
  const x1 = cy*x + sy*z, z1 = cy*z - sy*x, y1 = cp*y + sp*z1, z2 = cp*z1 - sp*y;
  return [632 + (cr*x1 + sr*y1)/-z2/F*352, 336 - (cr*y1 - sr*x1)/-z2/F*352, -z2];
}
// The unit ray through a pixel of the still.
export function rayAt(sx, sy_) {
  const X = (sx - 632)/352*F, Y = (336 - sy_)/352*F, x1 = cr*X - sr*Y, y1 = sr*X + cr*Y;
  const y = cp*y1 + sp, z1 = sp*y1 - cp, x = cy*x1 - sy*z1, z = sy*x1 + cy*z1, l = Math.hypot(x, y, z);
  return [x/l, y/l, z/l];
}
// bow, rail, cheek and soft are the frame's bend, from frameBend() and furnaceLoad() in world.ts.
export const DEPTHS = [
  { km: 20, bar: 1.84, k: 196, pulse: 44, bow: 0, rail: 0, cheek: 0, soft: 0 },
  { km: 205, bar: 43.6, k: 485, pulse: 47, bow: 0, rail: 0, cheek: 0, soft: 0 },
  { km: 400, bar: 240, k: 790, pulse: 58, bow: 0, rail: 0, cheek: 0, soft: 0 },
  { km: 575, bar: 680, k: 1063, pulse: 96, bow: 0.73, rail: 0, cheek: 0, soft: 0.112 },
  { km: 626, bar: 875, k: 1143, pulse: 148, bow: 1, rail: 1, cheek: 1, soft: 0.12 },
];
const hinge = (x, l, r, bend) => Math.max(0, 1 - (Math.sqrt(x*x + bend*bend) - bend)/(x < 0 ? l : r));
// Where the bent frame has a point of the straight frame. z is the depth in the recess, 0 to 0.123.
export const bent = (x, y, z, d) => project(...bent3(x, y, z, d));
export function bent3(x, y, z, d) {
  const deep = clamp(z/0.123), give = mix(0.28, 1, deep), fan = mix(0.060, 0.013, deep);
  const arcX = Math.max(0, 1 - (x - 0.04)**2/0.21), arcY = Math.max(0, 1 - (y - 0.03)**2/0.034);
  const bowY = (d.bow + d.soft)*(1 - 0.45*d.rail), bowX = (d.bow + d.soft)*(1 - 0.45*d.cheek);
  const top = bowY*(0.004 + 0.019*arcX) + 0.057*d.rail*hinge(x - 0.092, 0.43, 0.26, fan);
  const side = bowX*(0.003 + 0.011*arcY) + 0.035*d.cheek*hinge(y - 0.055, 0.2, 0.13, 0.6*fan);
  const qx = x/0.41, qy = y/0.213;
  return [x - give*(side*clamp(qx) - 0.005*(bowX + d.cheek)*clamp(-qx)), y - give*(top*clamp(qy) - 0.006*(bowY + d.rail)*clamp(-qy)), -z];
}
// The recess's eight corners at depth z, clockwise from the upper left.
export function corners(z) {
  const x = mix(0.461, 0.410, z/0.123), y = mix(0.254, 0.213, z/0.123);
  return [[0.082 - x, y], [x - 0.082, y], [x, y - 0.082], [x, 0.161 - y], [x - 0.344, -y], [0.344 - x, -y], [-x, 0.161 - y], [-x, y - 0.082]];
}
// A point on the recess: side 0 to 7 with the corners' order, t along that side, z deep.
export const wall = (side, t, z, d) => project(...wall3(side, t, z, d));
export function wall3(side, t, z, d) {
  const c = corners(z), a = c[side], b = c[(side + 1)%8];
  return bent3(mix(a[0], b[0], t), mix(a[1], b[1], t), z, d);
}
const fract = x => x - Math.floor(x);
const h12 = (x, y) => { let a = fract(x*0.1031), b = fract(y*0.1031), c = a; const k = a*(b + 33.33) + b*(c + 33.33) + c*(a + 33.33); a += k; b += k; c += k; return fract((a + b)*c); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f*f*(3 - 2*f); g = g*g*(3 - 2*g); return mix(mix(h12(i, j), h12(i + 1, j), f), mix(h12(i, j + 1), h12(i + 1, j + 1), f), g); };
export function random(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
