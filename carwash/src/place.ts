// Load order: gl runs first.
import './gl.ts';
import { linFit } from '../../shared/stim.js';
import { STOPS } from './bar.ts';

// Tunnel positions, in metres from the entrance. The car moves toward larger numbers.
export const A = { soak: 1.3, foam: 3.4, mitt: 5.5, wrap: 7.9, top: 9.9, rinse: 12.2, wax: 14.2, spot: 15.6, blow: 17.0, end: 19.0 };
export const ARCHES = [A.soak, A.foam, A.mitt, A.wrap, A.top, A.rinse, A.wax, A.spot, A.blow];
// The car waits at the door and stops out in the desert.
export const S0 = STOPS.entry, S1 = STOPS.desert;
// A conveyor pulls at about 0.33 m/s: the whole run takes 80 s.
export const SPEED = 0.33;
// Past the roll-off the driver rolls out at walking pace.
export const ROLLOFF = 18.7, DRIVE = 0.9;
// The car, from the driver's eye: u is metres ahead, y metres up, x to the right.
// The windscreen leans back 31 degrees. Its cowl edge is 1.15 m ahead and 0.34 m down;
// its header is 0.4 m ahead and 0.12 m up. On the glass, gx runs across and gh up the rake.
export const WS = { cu: 1.15, cy: -0.34, hu: 0.4, hy: 0.12, len: 0, ru: 0, ry: 0 };
WS.len = Math.hypot(WS.cu - WS.hu, WS.hy - WS.cy);
WS.ru = (WS.cu - WS.hu) / WS.len;
WS.ry = (WS.hy - WS.cy) / WS.len;
export const glassY = (u: number) => WS.cy + (WS.cu - u) * WS.ry / WS.ru;
// How far up the rake the glass is u metres ahead of the eye.
export const ghAt = (u: number) => (WS.cu - u) / WS.ru;
export const bonnetY = (u: number) => WS.cy - 0.02 - 0.128 * (u - WS.cu);
export const NOSE = 2.4;
// The glass map, in glass metres: its corner and its size.
export const GMAP = [-0.76, -0.06, 1.52, 1.0];
// Both pane models use the same pivots and blade reaches.
export const BLADES = [[-0.4, 0.012, 0.12, 0.58], [0.04, 0.004, 0.1, 0.55]] as const;

const f3 = (x: number) => x.toFixed(4);
export const CONSTS = `
const float HW = 2.3, CH = 3.6, TL = ${f3(A.end)}, EX = -0.36, EY = 1.2, DW = 2.05, DH = 3.15;
const float CU = ${f3(WS.cu)}, HU = ${f3(WS.hu)}, BN = ${f3(NOSE)}, BK = 0.128, BC = ${f3(WS.cy - 0.02 + 0.128 * WS.cu)}, CX = 0.36;
const float A_SOAK = ${f3(A.soak)}, A_FOAM = ${f3(A.foam)}, A_MITT = ${f3(A.mitt)}, A_WRAP = ${f3(A.wrap)}, A_TOP = ${f3(A.top)};
const float A_RINSE = ${f3(A.rinse)}, A_WAX = ${f3(A.wax)}, A_SPOT = ${f3(A.spot)}, A_BLOW = ${f3(A.blow)};
const float AK[9] = float[9](${ARCHES.map(f3).join(', ')});
// The windscreen: the middle of its cowl edge, the rake up the glass, the outward normal.
const vec3 G0 = vec3(CX, ${f3(WS.cy)}, ${f3(-WS.cu)});
const vec3 GR = vec3(0.0, ${f3(WS.ry)}, ${f3(WS.ru)}), GN = vec3(0.0, ${f3(WS.ru)}, ${f3(-WS.ry)});
const float GLEN = ${f3(WS.len)}, GBOW = 0.035;
// The glass map: its corner and size in glass metres.
const vec4 GM = vec4(${GMAP.map(f3).join(', ')});
// The wiper pivots under the cowl, in glass metres; each blade's inner and outer reach.
${BLADES.map(([x, y, inner, outer], i) => `const vec2 PIV${i + 1} = vec2(${x}, ${y}), BL${i + 1} = vec2(${inner}, ${outer});`).join('\n')}
`;
export const NOISE = `
float cwH(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cwN(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(cwH(i), cwH(i + vec2(1, 0)), u.x), mix(cwH(i + vec2(0, 1)), cwH(i + vec2(1, 1)), u.x), u.y);
}
float cwFbm2(vec2 p) { return 0.62 * cwN(p) + 0.38 * cwN(p * 2.03 + 17.1); }
float cwFbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * cwN(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
// The windscreen in GLSL: where a view ray meets it, and how wide it is.
export const GLASS_GL = `
float glassHW(float gh) { return mix(0.72, 0.62, clamp(gh / GLEN, 0.0, 1.0)); }
// The glass bows forward a little in the middle.
float glassBow(float gx) { return GBOW * (1.0 - min(gx * gx / 0.56, 1.0)); }
// A view ray from the eye meets the windscreen: returns t, then gx across and gh up the rake.
// o is the eye in the car's frame; d is the ray, already turned by the camera.
vec3 glassHit(vec3 o, vec3 d) {
  float dn = dot(d, GN);
  if (dn <= 1e-4) return vec3(-1.0, 0.0, -9.0);
  float c = dot(G0 - o, GN);
  float t = (c + glassBow(o.x + d.x * (c / dn) - CX)) / dn;
  vec3 P = o + d * t;
  return vec3(t, P.x - CX, dot(P - G0, GR));
}
`;

// The place in GLSL: the atlas, where things stand, the lamps and the paints.
const v3 = (c: number[]) => `vec3(${c.map(f3).join(', ')})`;
const GAL = [0.74, -0.64, -0.19].map((x, i, v) => x / Math.hypot(...v));
export const PLACE_GL = `
const vec2 ATLAS = vec2(1024.0, 1408.0);
const vec4 PYLON_R = vec4(0.0, 768.0, 512.0, 256.0), PRICE_R = vec4(512.0, 768.0, 512.0, 256.0);
const vec4 SIDE_R = vec4(0.0, 1024.0, 1024.0, 128.0), NEON_AT = vec4(0.0, 1152.0, 1024.0, 256.0);
// The canopy: its front edge, half width, and the underside at the wall and at the edge.
const float CZ = -5.2, CXW = 3.6, CY0 = 3.75, CY1 = 4.64;
// The sodium lamp's head and its pole; the pylon's plane and middle.
const vec3 LAMP = vec3(4.2, 5.9, -8.0);
const vec2 POLE = vec2(5.2, -8.0);
const float PYZ = -1.5, PYX = -7.0;
// The cashier's booth, the canopy bulbs, the road's edges, the telephone line.
const vec3 BTH0 = vec3(-7.2, 0.0, -7.4), BTH1 = vec3(-5.85, 2.52, -6.2);
const vec3 BULB1 = vec3(-1.3, 3.45, -2.4), BULB2 = vec3(1.3, 3.5, -2.9);
const vec3 EXL1 = vec3(-2.7, 1.65, TL + 3.0), EXL2 = vec3(2.7, 1.65, TL + 3.0);
const float ROAD0 = -15.6, ROAD1 = -9.2, POLEX = -17.0;
const vec3 GALAXY = ${v3(GAL)};
// Each arch's lamp: 0 twin tubes, 1 caged bulbs. Dead tubes or bulbs, as bits.
const int FX[9] = int[9](0, 0, 1, 1, 1, 0, 0, 1, 1);
const int DEAD[9] = int[9](0, 0, 0, 0, 2, 0, 1, 1, 0);
// Lamps and paints in linear light.
const vec3 WARM = ${v3(linFit(0.8, 0.13, 65))}, NEONR = ${v3(linFit(0.62, 0.25, 28))}, NEONB = ${v3(linFit(0.68, 0.15, 248))};
const vec3 HEADC = ${v3(linFit(0.93, 0.05, 85))}, TAILC = ${v3(linFit(0.52, 0.21, 27))};
const vec3 STUCCO = ${v3(linFit(0.8, 0.035, 85))}, DADO = ${v3(linFit(0.5, 0.06, 175))}, SOFFIT = ${v3(linFit(0.72, 0.05, 195))};
const vec3 PAINTR = ${v3(linFit(0.45, 0.14, 28))}, RUST = ${v3(linFit(0.42, 0.1, 50))};
`;
