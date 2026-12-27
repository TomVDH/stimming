// The approach uses a compressed clock above the 260 km dive.
import { ALT_TOP, DECK, JETS, R, SHUT, SUN_AZ, type Vec3 } from './world.js';
import { CLOUDS } from '../../shared/clouds.js';

const BOARD = 9.9;
// The zoom gathers speed for this long, then holds it to the pod.
const GATHER = 3.4;
// The frame settles on the crest, then swings behind the pod. The two overlap.
const SETTLE = 2.9, SWING = 1.3, BEHIND = 7.35;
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
  const reveal = ease(0, SETTLE, seconds);
  const travel = Math.min(1, Math.max(0, seconds - SWING) / (BEHIND - SWING));
  const bank = ease(0.32, 0.86, travel);
  const from = unit(blend(line, [-0.02, 0.17, 1], bank));
  const radius = 0.43 * Math.min(ty * 0.37, tx * 0.345);
  const wide = Math.hypot(1 / radius, Math.cos(el)) - Math.sin(el);
  const first = wide * R * 1000;
  // One curve covers the whole way: each second divides the distance by the same factor.
  const start = Math.min(1, seconds / GATHER);
  const run = GATHER * start ** 3 * (1 - start / 2) + Math.max(0, seconds - GATHER);
  const metres = first * Math.pow(0.59 / first, run / (BOARD - GATHER / 2));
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
  // The approach accelerates through altitude bands on a logarithmic scale.
  const globe = ease(Math.log(420), Math.log(9600), Math.log(h));
  return { light, exterior: { cam, fwd, right, up, probe, globe } };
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
uniform sampler2D uBelts, uMap, uSwirl;
uniform float uGlobe, uPixA, uT;
// 1: the rings throw no shadow on the clouds.
uniform float uClear;
// 1: close to the planet, each flash follows its band.
uniform float uStreak;
// 1: one storm in the belts has a sharp, dark eye.
uniform float uPupil;
// 1: the great storm's eye melts into its arms.
uniform float uMelt;
// Thunderstorms in the bands: atlas place, radius in km, light.
uniform vec4 uBandBolt[4];
${SHUT}
${CLOUDS}
${DECK}
vec4 globeAt(vec3 p, vec3 rd, float t, float camH) {
  vec3 n = normalize(p - PC);
  float lat = asin(clamp(dot(n, AXIS), -1.0, 1.0));
  float lon = atan(n.x, dot(n, vec3(0.0, -AXIS.z, AXIS.y)));
  vec2 uv = vec2(lon / 6.2831853, lat / 3.14159265) + 0.5;
  uv.x -= uT * (0.00038 + 0.000055 * sin(39.0 * lat));
  float facing = max(0.001, -dot(n,rd));
  float lod = log2(max(1.0, t * uPixA * ${BELT_WIDTH}.0 / (6.2831853 * R * sqrt(facing))));
  float ring = 0.0;
  vec2 whirl = vec2(0.0);
  if (uPupil > 0.0) {
    // The oval's own size and place in BELTS_FS.
    whirl = vec2(fract(uv.x-0.479+0.5)-0.5, uv.y-0.554)/vec2(0.022,0.028);
    ring = length(whirl);
    // The far lens blurs the belts. The eye keeps its cloud arms.
    lod = max(0.0, lod-2.4*uPupil*exp(-0.3*ring*ring));
  }
  vec4 w = textureLod(uBelts, uv, lod);
  vec3 base = mix(vec3(0.11,0.24,0.32), vec3(0.26,0.51,0.47), w.g);
  base = mix(base, vec3(0.43,0.32,0.54), 0.68*w.b);
  vec3 ice = mix(vec3(0.75,0.89,0.85), vec3(1.0,0.92,0.79), w.g);
  vec3 alb = cloudColour(mix(base, ice, smoothstep(0.24, 0.84, w.r)));
  alb *= 0.66 + 0.6*w.r + 0.22*(w.a-0.5);
  if (uPupil > 0.0) {
    // The cloud frays the eye's edge. A pale wall stands round it.
    ring = ring / eyeScale() + 0.34*(w.r-0.5);
    alb *= 1.0+uPupil*(0.3*exp(-9.0*(ring-0.62)*(ring-0.62))-0.86*(1.0-smoothstep(0.08,0.5,ring)));
    // The telescope resolves the same wall inside the distant oval.
    vec2 polar = whirl * vec2(0.63, -0.52) * clamp(1.0 + 0.68*(w.r-0.5), 0.74, 1.26);
    float lip = eyeLip(length(polar), eyeOpen());
    if (lip > 0.0) {
      vec4 m = mapAt(ST_C + ST_AX*polar);
      float crest = smoothstep(0.52,1.26,m.r);
      alb = mix(alb, 1.94*deckTint(m.g, m.b, 1.0), 0.70*lip*crest);
    }
  }
  float range = length(p.xz - ST_C);
  float local = (1.0 - smoothstep(3200.0, 7100.0, range)) * step(0.0,n.y);
  // Resolve the eye first. Keep the distant bands on the globe for longer.
  float globe = mix(uGlobe, uGlobe*uGlobe, local);
  float face = 1.0;
  if (local > 0.0) {
    // Project the same cloud tops that the march will meet.
    float mip = max(0.0, log2(max(1.0, t*uPixA*0.25)));
    float top = 6.0 + 14.0*mapAt(p.xz).r;
    top += swH(rollAt(p.xz,mip))*max(1.0-stormLeft(),smoothstep(300.0,1150.0,range));
    vec2 xz = p.xz - rd.xz*top/max(0.1,facing);
    vec4 m = mapAt(xz);
    float sr = length((xz-ST_C)/ST_AX);
    float spiral = 1.0 - smoothstep(0.37,1.30,sr/stormLeft());
    float roll = swH(rollAt(xz,mip));
    face = deckFace(xz,m.r,roll,spiral,mip);
    vec3 storm = deckTint(m.g, min(1.0,m.b+0.1), spiral);
    float relief = 0.77 + 0.38 * smoothstep(0.01, 0.92, m.r);
    relief += 0.042*roll*(1.0-spiral);
    float wall = sr/eyeOpen(), rise = smoothstep(0.04,0.24,wall);
    if (uMelt > 0.0) {
      // The dark winds out along the storm's three arms.
      vec2 e = (xz-ST_C)/ST_AX;
      float arm = sin(3.0*atan(e.y,e.x+1e-7)-7.05*log(max(wall,0.01))+0.3*roll);
      rise = smoothstep(0.0,0.46,wall+0.32*arm*wall*(1.0-smoothstep(0.2,0.55,wall)));
      // Cloud fills the eye as it shuts.
      rise = mix(rise,1.0,0.85*smoothstep(0.1,1.05,uShut));
    }
    // The ridges catch light before the floor of the eye.
    float lip = eyeLip(sr, eyeOpen());
    rise = mix(rise, smoothstep(-0.09,0.68,m.r), lip);
    float sunward = dot((xz-ST_C)/ST_AX, normalize(SUN.xz+1e-5));
    relief *= 1.0 + lip * (0.18 + (1.28 + sunward)*smoothstep(0.68,1.39,m.r));
    relief *= mix(0.058,1.0,rise);
    alb = mix(alb,storm*relief,local);
  }
  float mu = dot(n,SUN);
  float day = smoothstep(-0.14, 0.18, mu);
  float shade = mix(ringShadow(p), 1.0, uClear);
  float direct = pow(0.5*(mu+sqrt(mu*mu+0.0016)),0.68)*day;
  vec3 light = (0.18 * day + 2.1 * direct) * shade * vec3(1.0,0.97,0.9);
  light += vec3(0.012,0.025,0.04) * (0.42 + 0.58 * cos(lat));
  vec3 limb = cloudColour(vec3(0.32,0.63,0.71));
  limb *= 0.02 + day * (0.19 + 0.54 * shade);
  vec3 farDeck = mix(alb * light, limb, 0.78 * pow(max(0.0,1.0-facing), 3.2));
  // Bring up the forward-scattered light as the camera clears the night side.
  float approach = 1.0 - smoothstep(log(4200.0),log(44000.0),log(camH));
  // Each flash lights its cloud from inside. The band texture shapes the glow.
  vec3 bolt = vec3(0.0);
  for (int k=0;k<4;k++) {
    vec4 f = uBandBolt[k];
    if (f.w<=0.0) continue;
    vec2 d = vec2((fract(uv.x-f.x+0.5)-0.5)*6.2831853*cos(lat),(uv.y-f.y)*3.14159265)*R/f.z;
    d = d*vec2(mix(0.52,0.32,uStreak),1.0)+0.9*vec2(w.a-0.5,w.r-0.5);
    float q = dot(d,d);
    float core = exp(-3.0*q);
    bolt += f.w*(1.4*vec3(0.86,0.92,1.0)*core+0.8*vec3(0.22,0.32,0.6)*exp(-0.62*q));
  }
  // Close up, the dark belts cut through the glow.
  float cut = mix(0.22+1.25*smoothstep(0.26,0.8,w.r), 0.07+1.4*smoothstep(0.34,0.68,w.r), uStreak);
  bolt *= cut*(0.55+0.9*w.a)*sqrt(facing);
  farDeck += bolt*(1.0-approach);
  float phase = clPhase(dot(rd,SUN));
  float beam = 1.06*phase*shade*mix(1.0,face,0.56*local);
  vec3 nearDeck = alb * vec3(0.81,0.95,0.93) * (beam + 0.67);
  float slant = 900.0+2500.0*(1.0-smoothstep(0.06,0.34,facing));
  float haze = 0.85*(1.0-exp(-min(t,slant)*0.85/1100.0));
  nearDeck = mix(nearDeck,deckHaze(phase),haze);
  return vec4(mix(farDeck,nearDeck,approach*day),globe);
}
`;
