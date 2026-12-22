// The approach uses a compressed clock above the 260 km dive.
import { ALT_TOP, JETS, R, SUN_AZ, type Vec3 } from './world.js';

const WIDE = 2.1;
const BOARD = WIDE + 7.8;
const CLOSE = 2.55;
const CLOSE_METRES = 210;
const DURATION = BOARD + 0.4;
export const BELT_WIDTH = 4096;

// Carry the cut through black, even on release or resume.
export const boarding = (t: number) => t * DURATION >= BOARD - 0.34 && t < 1;
export function advanceApproach(t: number, dt: number, speed: number) {
  return Math.min(1, t + dt * (boarding(t) ? 1 : speed) / DURATION);
}

const unit = (v: number[]) => {
  const d = Math.hypot(...v);
  return v.map(x => x / d);
};
const cross = (a: number[], b: number[]) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const blend = (a: number[], b: number[], k: number) => a.map((x, i) => x + k * (b[i] - x));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x*b[i], 0);
const ease = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Approach the capsule where the dive starts. Only the camera moves. */
export function approachView(progress: number, tan: number[], yaw: number, pitch: number, lean: number) {
  const seconds = progress * DURATION;
  if (seconds >= BOARD) return { light: ease(BOARD + 0.035, DURATION, seconds), exterior: null };
  const light = 1 - ease(BOARD - 0.2, BOARD - 0.035, seconds);
  const [tx, ty] = tan;
  // Look across the night side towards the sunlit cloud tops.
  const az = (SUN_AZ - 6 + yaw) * Math.PI / 180;
  const el = Math.max(8, Math.min(42, 19 + pitch)) * Math.PI / 180;
  const line = [-Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)];
  // Compress the interplanetary leg. Resolve the final metres at full scale.
  const reveal = ease(0, WIDE, seconds);
  const travel = Math.min(1, Math.max(0, seconds - WIDE) / (BOARD - WIDE - CLOSE));
  const rush = Math.max(0, (seconds - BOARD + CLOSE) / CLOSE);
  const bank = ease(0.32, 0.86, travel);
  const from = unit(blend(line, [-0.02, 0.17, 1], bank));
  const radius = 0.43 * Math.min(ty * 0.37, tx * 0.345);
  const wide = Math.hypot(1 / radius, Math.cos(el)) - Math.sin(el);
  const range = 1.19 * R * 1000;
  const metres = seconds < WIDE ? range * Math.pow(wide / 1.19, 1 - reveal)
    : rush > 0 ? 0.59 * Math.pow(CLOSE_METRES / 0.59, 1 - rush)
    : CLOSE_METRES * Math.pow(range / CLOSE_METRES, 1 - Math.pow(travel, 2.24));
  const cam = from.map(x => x * metres / 1000) as Vec3;
  cam[1] += ALT_TOP;
  // Keep the probe below the crest. Centre it before banking.
  const horizontal = [Math.cos(az), 0, Math.sin(az)];
  const lift = cross(line, horizontal);
  const roll = -0.62 + 0.74 * reveal;
  const open = horizontal.map((x,i) => x * Math.cos(roll) + lift[i] * Math.sin(roll));
  const zoom = (0.43 + 0.57 * ease(0.12, 0.85, travel)) * (1 - 0.28 * lean);
  const offset = (1 - ease(0.04, 0.36, travel)) * zoom;
  const crest = from.map((v,i) => v + offset * (-0.29*tx*open[i] + 0.12*ty*lift[i]));
  const centre = unit([cam[0], cam[1] + R, cam[2]]);
  const aim = unit(blend(centre, crest, reveal));
  const fwd = aim.map(x => -x);
  const vertical = unit(cross(blend(open, [1, 0, 0], bank), fwd));
  const right = cross(fwd, vertical).map(v => v * tx * zoom);
  const up = vertical.map(v => v * ty * zoom);
  const z = dot(from, aim);
  const project = (axis: number[]) => -dot(from, axis) / (z * dot(axis, axis));
  const probe = [project(right), project(up), Math.min(15000, metres * z)];
  const h = Math.hypot(cam[0], R + cam[1], cam[2]) - R;
  return { light, exterior: { cam, fwd, right, up, probe, globe: ease(660, 1850, h) } };
}

// Longitude wraps. Cartesian noise keeps the polar caps continuous.
export const BELTS_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D uVol;
in vec2 vUv;
out vec4 o;
const float PI = 3.14159265;
${JETS}
vec2 oval(vec2 p, vec2 centre, vec2 size, float turn) {
  vec2 q = p - centre;
  q.x = fract(q.x + 0.5) - 0.5;
  q /= size;
  float a = turn * exp(-dot(q,q));
  return p + size * (mat2(cos(a), sin(a), -sin(a), cos(a)) * q - q);
}
void main() {
  vec2 p = vUv;
  // Shear carries the belts around the larger anticyclones.
  p = oval(p, vec2(0.572, 0.403), vec2(0.047, 0.041), 4.6);
  p = oval(p, vec2(0.479, 0.554), vec2(0.022, 0.028), -3.9);
  p = oval(p, vec2(0.652, 0.597), vec2(0.026, 0.029), -4.4);
  p = oval(p, vec2(0.424, 0.307), vec2(0.019, 0.02), 4.1);
  p = oval(p, vec2(0.552, 0.245), vec2(0.014, 0.016), 3.7);
  float lon = p.x * 2.0 * PI, lat = (p.y - 0.5) * PI;
  vec3 n = vec3(cos(lon) * cos(lat), sin(lat), sin(lon) * cos(lat));
  vec4 a = textureLod(uVol, n * vec3(1.9, 5.0, 1.9), 0.0);
  vec4 b = textureLod(uVol, n * 6.0 + 0.48 * a.gba, 0.0);
  vec4 c = textureLod(uVol, n * vec3(11.0, 24.0, 11.0) + 0.37 * b.agb, 0.0);
  vec4 d = textureLod(uVol, n * 51.0 + c.bag * 0.49, 0.0);
  float vort = smoothstep(0.2, 0.72, a.a);
  float y = lat + (0.012 + 0.044 * vort) * (b.a - 0.5)
    + 0.016 * (a.a - 0.5) + 0.012 * (c.a - 0.5) + 0.004 * (d.a - 0.5);
  float jet = 0.5 + 0.19 * cos(39.0*y + 2.0*sin(y*9.0)) + 0.12 * sin(93.0*y)
    + 0.09 * cos(179.0*y) + 0.06 * sin(355.0*y) + 0.04 * cos(571.0*y)
    + 0.16 * sin(y*11.0 + 1.8*a.a);
  float frost = jet + 0.38 * (b.b - 0.5) + 0.27 * (c.b - 0.5) + 0.26 * (d.b - 0.5);
  float teal = 0.5 + 0.3 * sin(21.0*y + 0.7) + 0.16 * sin(88.0*y) + 0.22 * (a.a - 0.5);
  float lilac = smoothstep(0.36, 0.87, 0.38 * cos(28.0*y + 0.2) + 0.78 * b.a);
  float south = southKm((vUv.y-0.5)*PI);
  float join = 0.68*(1.0-smoothstep(1100.0,8900.0,abs(south)));
  float z = south + 880.0*(b.a-0.5) + 380.0*(c.a-0.5) + 180.0*(d.a-0.5);
  frost = mix(frost,0.64-0.29*jetBelt(z)+0.38*(d.b-0.5),join);
  teal = mix(teal,0.85-0.54*jetKind(z),join);
  lilac *= 1.0-join;
  o = vec4(frost, teal, lilac, d.g);
}`;

// The local storm map replaces the orbital atlas near the descent.
export const GLOBE = /* glsl */`
uniform sampler2D uBelts, uMap;
uniform float uGlobe, uPixA, uT;
vec3 globeAt(vec3 p, vec3 rd, float t) {
  vec3 n = normalize(p - PC);
  float lat = asin(clamp(dot(n, AXIS), -1.0, 1.0));
  float lon = atan(n.x, dot(n, vec3(0.0, -AXIS.z, AXIS.y)));
  vec2 uv = vec2(lon / 6.2831853, lat / 3.14159265) + 0.5;
  uv.x -= uT * (0.00038 + 0.000055 * sin(39.0 * lat));
  float facing = max(0.001, -dot(n,rd));
  float lod = log2(max(1.0, t * uPixA * ${BELT_WIDTH}.0 / (6.2831853 * R * sqrt(facing))));
  vec4 w = textureLod(uBelts, uv, lod);
  vec3 base = mix(vec3(0.11,0.24,0.32), vec3(0.26,0.51,0.47), w.g);
  base = mix(base, vec3(0.43,0.32,0.54), 0.68*w.b);
  vec3 ice = mix(vec3(0.75,0.89,0.85), vec3(1.0,0.92,0.79), w.g);
  vec3 alb = mix(base, ice, smoothstep(0.24, 0.84, w.r));
  alb *= 0.66 + 0.6*w.r + 0.22*(w.a-0.5);
  float local = (1.0 - smoothstep(3200.0, 7100.0, length(p.xz - ST_C))) * step(0.0,n.y);
  if (local > 0.0) {
    // Intersect the deck height instead of the one-bar sphere.
    vec4 m = textureLod(uMap, mapUV(p.xz), 0.0);
    vec2 xz = p.xz - rd.xz*(6.0+14.0*m.r)/max(0.2,facing);
    m = textureLod(uMap, mapUV(xz), 0.0);
    float sr = length((xz-ST_C)/ST_AX);
    float spiral = 1.0 - smoothstep(0.37,1.30,sr);
    vec3 storm = mix(vec3(0.86,0.9,0.88), pal(m.g), mix(m.b,1.0,0.19*spiral));
    float relief = 0.51 + 0.54 * smoothstep(0.01, 0.92, m.r);
    relief += 0.36*(w.a-0.5)*(1.0-spiral);
    relief *= mix(0.058,1.0,smoothstep(0.04,0.24,sr));
    alb = mix(alb,storm*relief,local);
  }
  float mu = dot(n,SUN);
  float day = smoothstep(-0.14, 0.18, mu);
  float shade = ringShadow(p);
  float direct = pow(max(0.0,mu),0.68);
  vec3 light = (0.18 * day + 2.1 * direct) * shade * vec3(1.0,0.97,0.9);
  light += vec3(0.012,0.025,0.04) * (0.42 + 0.58 * cos(lat));
  // Forward scattering warms the backlit crest above the cold belts.
  float back = smoothstep(0.54,0.96,dot(rd,SUN));
  vec3 limb = mix(vec3(0.32,0.63,0.71),vec3(1.0,0.66,0.35),back);
  limb *= 0.02 + day * (0.19 + 0.54 * shade);
  vec3 col = mix(alb * light, limb, 0.78 * pow(max(0.0,1.0-facing), 3.2));
  return col + vec3(3.6,1.93,0.82)*day*back*exp(-facing*16.0);
}
`;
