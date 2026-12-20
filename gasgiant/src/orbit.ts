// The approach uses a compressed clock above the 260 km dive.
import { ALT_TOP, AXIS, R, type Vec3 } from './world.js';

export const APPROACH_SECONDS = 11;
export const BELT_WIDTH = 4096;

const unit = (v: number[]) => {
  const d = Math.hypot(...v);
  return v.map(x => x / d);
};
const cross = (a: number[], b: number[]) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const blend = (a: number[], b: number[], k: number) => a.map((x, i) => x + k * (b[i] - x));
const ease = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Follow the landing meridian, then pitch up towards the storm. */
export function approachView(t: number, port: { fwd: number[]; right: number[]; up: number[]; tan: number[] },
  yaw: number, pitch: number, lean: number) {
  const [tx, ty] = port.tan;
  // A longer lens keeps the near arc in front of the globe.
  const lens = 0.36 + 0.64 * ease(0.05, 0.60, t);
  const radius = 0.36 * Math.min(ty * 0.62, tx * 0.76);
  const start = R * (Math.hypot(1, 1 / radius) - 1);
  const h = ALT_TOP * Math.pow(start / ALT_TOP, 1 - ease(-0.06, 1, t) ** 1.45);
  const drift = 1 - ease(0, 0.55, t);
  const az = (14 + yaw) * Math.PI / 180;
  const el = (15 + pitch) * Math.PI / 180;
  const n = unit([Math.sin(az) * drift, 1 - drift + Math.cos(az) * Math.cos(el) * drift, -Math.sin(el) * drift]);
  const cam: Vec3 = [n[0] * (R + h), n[1] * (R + h) - R, n[2] * (R + h)];
  const east = unit(cross(AXIS, n)), north = cross(n, east);
  const roll = 0.31 * (1 - ease(0.15, 0.68, t));
  const horizontal = east.map((x, i) => x * Math.cos(roll) + north[i] * Math.sin(roll));
  // Pitch with the storm's bearing until the pilot levels out.
  const tilt = Math.atan2(750, h) / Math.atan2(750, ALT_TOP);
  const angle = Math.acos(Math.max(-1, Math.min(1, -port.fwd[1])));
  const turn = tilt * angle;
  const fwd = unit(n.map((x, i) => port.fwd[i] * Math.sin(turn) - x * Math.sin(angle - turn)));
  const up = unit(cross(blend(horizontal, unit(port.right), tilt), fwd));
  const zoom = lens * (1 - 0.38 * lean * (1 - tilt));
  const right = cross(fwd, up).map(x => x * tx * zoom);
  return { cam, fwd, right, up: up.map(x => x * ty * zoom),
    globe: ease(660, 2800, h), frame: 1 - ease(ALT_TOP, 560, h) };
}

// Longitude wraps. Cartesian noise keeps the polar caps continuous.
export const BELTS_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D uVol;
in vec2 vUv;
out vec4 o;
const float PI = 3.14159265;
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
  float local = (1.0 - smoothstep(1250.0, 6800.0, length(p.xz - ST_C))) * step(0.0,n.y);
  if (local > 0.0) {
    // Keep the storm anchored while small banks distort the local bands.
    vec4 tuft = textureLod(uBelts, p.xz / 14800.0 + vec2(0.57,0.5), 0.0);
    vec4 m = textureLod(uMap, mapUV(p.xz + (tuft.ga - 0.5) * 110.0), 0.0);
    vec3 storm = mix(vec3(0.86,0.9,0.88), pal(m.g), clamp(m.b,0.0,1.0));
    float relief = 0.12 + 0.95 * smoothstep(0.01, 0.92, m.r);
    alb = mix(alb, storm * relief * (0.54 + 0.56 * tuft.r + 0.38 * tuft.a), local);
  }
  float mu = dot(n,SUN);
  float day = smoothstep(-0.14, 0.18, mu);
  float shade = ringShadow(p);
  float direct = pow(max(0.0,mu),0.68);
  vec3 light = (0.18 * day + 2.1 * direct) * shade * vec3(1.0,0.97,0.9);
  light += vec3(0.012,0.025,0.04) * (0.42 + 0.58 * cos(lat));
  vec3 limb = vec3(0.32,0.63,0.71) * (0.02 + day * (0.19 + 0.54 * shade));
  return mix(alb * light, limb, 0.78 * pow(max(0.0,1.0-facing), 3.2));
}
`;
