// The Shader bench's Explosion card: shared/explosion.js on its own WebGL2 canvas, three 0.170.
// The card adds the ground or the sea, a sky and a camera. The module owns the smoke, its light and the shock wave.
import * as THREE from 'three';
import { blastAt, createExplosion, EXPLOSION_GLSL, FAN_GLSL, SHOCK_GLSL, SLOPE_GLSL } from '../shared/explosion.js';
import { BURSTS, SHOTS, shotClock } from './burstshots.js';
import { OUTPUT } from '../shared/output.js';
import { atmosphereFor } from '../shared/atmosphere.js';
import { hazeSun, makeSkyBakeGL, smokeSun, SKYBAKE_GLSL } from '../shared/atmosphere-gl.js';
import { detail } from '../shared/detail.js';
import { quality } from '../shared/stim.js';

// The box is 4.5 km wide and 6.2 km tall. The knobs' unit is 70 m, whatever the grid.
const UNIT = 70, WIDE = 64 * UNIT, TALL = 88 * UNIT;
/** Cells across and up, tiles per atlas row, and the march's steps. */
const GRIDS = [{ across: 64, up: 88, tiles: 11, steps: 72 }, { across: 80, up: 110, tiles: 11, steps: 96 }];
/** The smoke's share of the picture's size, from sharp to fast. A slow machine steps down. */
const SHARP = [0.72, 0.6, 0.5, 0.42];
const STEP = 1 / 30;
/** The shot's age at which the next one starts, by kind. */
const AGAIN = { eruption: 150, giant: 215, desert: 90, ocean: 85, underwater: 70, fertilizer: 72, bomb: 50, oil: 100, gas: 50, fuelair: 55, quarry: 45, fireworks: 60, grain: 60, rocket: 58, meteor: 60, asteroid: 80, moon: 60, implosion: 45, paint: 45, frozen: 45 };
/** Pieces, burning or bare rock, for the kinds that throw them: their speed, how hard they fall, when they leave, and how many of them glow. */
const BITS = { eruption: [0.8, 26, 0, 1], fertilizer: [0.95, 45, 5, 0.5], bomb: [1.15, 75, 0, 0.4], oil: [0.75, 45, 0, 1], gas: [0.8, 45, 0, 1], fuelair: [0.7, 60, 2.6, 0.5], quarry: [0.75, 85, 0.35, 0], grain: [0.8, 60, 3.95, 0.3], implosion: [1.1, 70, 5.2, 0.15], frozen: [1.15, 70, 0, 0.45] };
/** The ground after each kind: the burnt patch's radius in the gas's world, how dark it is, and how far things break, in real metres. */
const SCAR = { desert: [1500, 0.6, 0], fertilizer: [1500, 0.6, 235], bomb: [900, 0.8, 26], oil: [1000, 0.75, 0], gas: [1100, 0.7, 30], fuelair: [1500, 0.75, 75], fireworks: [900, 0.5, 34], grain: [700, 0.35, 0], rocket: [1100, 0.6, 44], asteroid: [2300, 0.85, 0], moon: [2100, -0.55, 0], implosion: [1300, 0.5, 30], paint: [1500, 1, 0], frozen: [800, 0.7, 15] };
/** What stands round each kind: 0 is the bare plain. */
const PLACE = { eruption: 1, giant: 1, bomb: 2, oil: 3, gas: 4, fertilizer: 5, fuelair: 6, quarry: 7, grain: 8, fireworks: 9, rocket: 10, frozen: 11, implosion: 2 };
/** The kinds that come out of the volcano's vent. */
const VENTS = new Set(['eruption', 'giant']);
/** What the ground is: 0 a dry lake bed, 1 snow and dark forest, 2 the Moon, 3 a white studio. */
const SOIL = { meteor: 1, moon: 2, paint: 3 };
/** The sun's height in degrees by day and at dusk; the night has a plain sky of its own. */
const SUNS = [27, 3.6], NIGHT = { sky: [0.05, 0.062, 0.1], top: [0.004, 0.007, 0.02], foot: [0.016, 0.022, 0.045] };
/** The lens stands far off, as cameras did: the view is flat and the cloud is tall. */
const FAR = 15500, HALF = Math.atan(2994 / FAR);

const VIEW = /* glsl */`
uniform vec2 uRes;
uniform vec3 uCam;
uniform mat3 uBasis;
uniform float uTan;
vec3 rayAt(vec2 px) { return normalize(uBasis * vec3((px * 2.0 - uRes) / uRes.y * uTan, -1.0)); }`;

/** The volcano's height and the foot's radius, in metres. */
const CONE = 1500, FOOT = 4300;
// The volcano under the Eruption: steep at the top, gullied, with a crater. uCone is 0 on flat land.
const CONE_AT = /* glsl */`
uniform float uCone, uConeK;
float coneAt(vec2 p) {
  // uConeK shrinks the mountain where a world metre stands for more.
  p /= uConeK;
  float r = length(p), k = clamp(1.0 - r / ${FOOT.toFixed(1)}, 0.0, 1.0);
  if (k <= 0.0) return 0.0;
  vec2 d = p / max(r, 1.0);
  // Gullies start under the rim and widen on the way down.
  float g = abs(vn3(vec3(d * 7.0, r * 0.0006)) * 2.0 - 1.0) * 0.6 + abs(vn3(vec3(d * 17.0, r * 0.0016 + 4.0)) * 2.0 - 1.0) * 0.4;
  float h = ${CONE.toFixed(1)} * pow(k, 1.75) - (1.0 - g) * 105.0 * smoothstep(150.0, 900.0, r) * k;
  h += (vn3(vec3(p * 0.006, 2.0)) - 0.5) * 34.0 * smoothstep(120.0, 500.0, r) * k;
  // The crater, with an uneven rim.
  float rim = 175.0 + 40.0 * (vn3(vec3(d * 2.0, 9.0)) - 0.5);
  return max(h - 150.0 * smoothstep(rim, rim * 0.35, r) - 42.0 * smoothstep(rim * 1.6, rim, r) * vn3(vec3(d * 4.0, 5.0)), 0.0) * uConeK;
}`;
const LAND = /* glsl */`${CONE_AT}
// The way to the cone along a ray, or -1.
float coneHit(vec3 ro, vec3 rd) {
  float B = dot(ro.xz, rd.xz), A = dot(rd.xz, rd.xz), D = B * B - A * (dot(ro.xz, ro.xz) - ${(FOOT * FOOT).toFixed(1)} * uConeK * uConeK);
  if (abs(uCone - 1.0) > 0.5 || D <= 0.0) return -1.0;
  float t = max((-B - sqrt(D)) / A, 0.0), t1 = (-B + sqrt(D)) / A, was = t;
  for (int i = 0; i < 90; i++) {
    vec3 p = ro + rd * t;
    float gap = p.y - coneAt(p.xz);
    if (gap < 1.0) {
      for (int j = 0; j < 5; j++) { float m = 0.5 * (was + t); vec3 q = ro + rd * m; if (q.y < coneAt(q.xz)) t = m; else was = m; }
      return t;
    }
    was = t;
    t += clamp(gap * 0.55, 6.0, 400.0);
    if (t > t1 || p.y > ${(CONE + 60).toFixed(1)} * uConeK && rd.y > 0.0) break;
  }
  return -1.0;
}
// Buildings, tanks and rock, in real metres. uMetre is how many real metres one metre of the gas's world stands for.
uniform float uMetre;
// The blast front's radius and how far it breaks things, in real metres; then the quarry's shot, 0 to 1 along the face, and its slide.
uniform vec4 uWreck;
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float can(vec3 p, float r, float h) { vec2 q = vec2(length(p.xz) - r, abs(p.y - h * 0.5) - h * 0.5); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)) - r; }
// A low house with a pitched roof.
float hut(vec3 p, vec3 b) { float d = box(p - vec3(0.0, b.y, 0.0), b), y = p.y - b.y * 2.0; return min(d, max(max(abs(p.x) - b.x * 1.08, y + abs(p.z) * 0.6 - b.z * 0.66), -y)); }
// A pole with a cross bar.
float pole(vec3 p) { return min(rod(p, vec3(0.0), vec3(0.0, 9.0, 0.0), 0.16), rod(p, vec3(-1.2, 8.2, 0.0), vec3(1.2, 8.2, 0.0), 0.1)); }
// The distance to the nearest thing; m is its colour: 1 white paint, 2 concrete, 3 rust and brick, 4 rock, 5 wood, 6 yellow paint, 7 grass, 8 blue paint.
float whole(vec3 p, out float m) {
  float d = 1e5, e;
  m = 2.0;
  if (uCone < 2.5) {
    e = hut(p - vec3(-44.0, 0.0, 6.0), vec3(5.0, 1.7, 3.4)); if (e < d) { d = e; m = 2.0; }
    e = hut(p - vec3(39.0, 0.0, -26.0), vec3(6.5, 1.6, 3.6)); if (e < d) { d = e; m = 3.0; }
    e = box(p - vec3(27.0, 0.9, 15.0), vec3(2.3, 0.75, 1.0)); if (e < d) { d = e; m = 6.0; }
    vec3 q = p; q.x = mod(p.x + 14.0, 28.0) - 14.0; q.z += 34.0;
    e = max(pole(q), abs(p.x) - 100.0); if (e < d) { d = e; m = 5.0; }
  } else if (uCone < 3.5) {
    // A tank farm; the one in the middle has gone.
    vec2 c = clamp(floor(p.xz / vec2(62.0, 58.0) + 0.5), vec2(-2.0, -1.0), vec2(2.0, 0.0));
    vec3 q = p; q.xz -= c * vec2(62.0, 58.0);
    if (abs(c.x) + abs(c.y) > 0.5) { e = min(can(q, 20.0, 15.0), can(q - vec3(0.0, 15.0, 0.0), 19.2, 0.9)); d = e; m = 1.0; }
    e = can(q, 21.5, 2.2) ; e = max(e, -can(q, 20.6, 5.0)); if (e < d) { d = e; m = 3.0; }
    e = rod(p, vec3(-150.0, 1.2, 26.0), vec3(150.0, 1.2, 26.0), 0.8); if (e < d) { d = e; m = 1.0; }
  } else if (uCone < 4.5) {
    // Round gas tanks on legs, and two long ones.
    for (int i = 0; i < 4; i++) {
      vec3 q = p - vec3(i < 2 ? -62.0 - float(i) * 34.0 : 58.0 + float(i - 2) * 34.0, 0.0, -14.0);
      e = length(q - vec3(0.0, 14.0, 0.0)) - 10.5; if (e < d) { d = e; m = 1.0; }
      vec3 l = q; l.xz = abs(l.xz) - 7.0; e = rod(l, vec3(0.0), vec3(0.0, 13.0, 0.0), 0.55); if (e < d) { d = e; m = 2.0; }
    }
    e = min(rod(p, vec3(-36.0, 4.2, 26.0), vec3(-14.0, 4.2, 26.0), 2.9), rod(p, vec3(20.0, 4.2, 28.0), vec3(42.0, 4.2, 28.0), 2.9)); if (e < d) { d = e; m = 1.0; }
  } else if (uCone < 5.5) {
    // A chemical works: the store in the middle, sheds, a row of silos with a conveyor, tanks, a pipe bridge and a chimney.
    e = hut(p, vec3(30.0, 8.0, 13.0)); if (e < d) { d = e; m = 2.0; }
    e = hut(p - vec3(-98.0, 0.0, -14.0), vec3(38.0, 8.5, 15.0)); if (e < d) { d = e; m = 3.0; }
    e = hut(p - vec3(-86.0, 0.0, 38.0), vec3(24.0, 5.0, 9.0)); if (e < d) { d = e; m = 2.0; }
    e = hut(p - vec3(168.0, 0.0, 26.0), vec3(36.0, 7.0, 13.0)); if (e < d) { d = e; m = 3.0; }
    vec3 q = p - vec3(84.0, 0.0, -34.0); q.x -= 14.6 * clamp(floor(q.x / 14.6 + 0.5), -2.0, 3.0);
    e = min(can(q, 7.1, 38.0), length(vec3(q.x, (q.y - 38.0) * 1.9, q.z)) - 7.1); if (e < d) { d = e; m = 2.0; }
    e = min(box(p - vec3(91.3, 44.5, -34.0), vec3(46.0, 1.9, 2.2)), rod(p, vec3(46.0, 44.0, -34.0), vec3(18.0, 6.0, -20.0), 1.5)); if (e < d) { d = e; m = 3.0; }
    e = min(can(p - vec3(62.0, 0.0, 34.0), 9.0, 11.0), can(p - vec3(86.0, 0.0, 36.0), 9.0, 11.0)); if (e < d) { d = e; m = 1.0; }
    e = min(rod(p, vec3(-60.0, 7.5, 24.0), vec3(130.0, 7.5, 24.0), 0.55), rod(p, vec3(-60.0, 8.9, 24.0), vec3(130.0, 8.9, 24.0), 0.4)); if (e < d) { d = e; m = 1.0; }
    q = p - vec3(35.0, 0.0, 24.0); q.x -= 19.0 * clamp(floor(q.x / 19.0 + 0.5), -5.0, 5.0);
    e = rod(q, vec3(0.0), vec3(0.0, 8.4, 0.0), 0.35); if (e < d) { d = e; m = 2.0; }
    e = rod(p, vec3(-150.0, 0.0, -26.0), vec3(-150.0, 66.0, -26.0), 2.6); if (e < d) { d = e; m = 3.0; }
    e = min(box(p - vec3(-34.0, 1.9, 50.0), vec3(5.6, 1.4, 1.3)), box(p - vec3(-16.0, 1.9, 52.0), vec3(5.6, 1.4, 1.3))); if (e < d) { d = e; m = 6.0; }
  } else if (uCone < 6.5) {
    vec3 q = p; q.xz -= clamp(floor(p.xz / vec2(38.0, 44.0) + 0.5), vec2(-3.0, -1.0), vec2(3.0, 0.0)) * vec2(38.0, 44.0);
    e = hut(q, vec3(5.5, 1.8, 3.6)); if (length(p.xz) > 30.0) { d = e; m = 2.0; }
    q = p; q.x = mod(p.x + 22.0, 44.0) - 22.0; q.z -= 42.0;
    e = max(pole(q), abs(p.x) - 150.0); if (e < d) { d = e; m = 5.0; }
  } else if (uCone < 7.5) {
    // A quarry: two benches of rock, with fallen stone at the foot, and a truck.
    float w = (vn3(vec3(p.x * 0.07, p.y * 0.03, 1.0)) - 0.5) * 8.0 + (vn3(vec3(p.x * 0.3, p.y * 0.07, 4.0)) - 0.5) * 1.8 + (vn3(vec3(p.x * 0.9, p.y * 0.8, 6.0)) - 0.5) * 0.5;
    float gone = smoothstep(0.0, 32.0, uWreck.z - p.x) * uWreck.w * smoothstep(54.0, 44.0, abs(p.x)) * (6.0 + 7.0 * vn3(vec3(p.x * 0.12, 2.0, p.y * 0.1))), a = max(p.y - 19.0 - w * 0.12, p.z + 13.0 + gone + w + p.y * 0.18), b = max(p.y - 37.0 - w * 0.15, p.z + 47.0 + w + p.y * 0.12);
    d = min(a, b) * 0.6; m = 4.0;
    e = max((p.y - max(0.0, 6.0 - max(p.z + 13.0, -5.0) * 0.55 - w * 0.6 + gone * 1.1 * smoothstep(20.0, -6.0, p.z) + (gone > 0.5 ? 1.6 * vn3(vec3(p.xz * 0.5, 7.0)) : 0.0))) * 0.7, abs(p.x) - 170.0); if (e < d) { d = e; m = 4.0; }
    vec3 q = p - vec3(52.0, 0.0, 22.0);
    e = min(box(q - vec3(0.0, 3.4, 0.0), vec3(4.6, 1.5, 2.7)), box(q - vec3(4.6, 3.6, 0.0), vec3(1.3, 1.5, 2.2))); if (e < d) { d = e; m = 6.0; }
    for (int i = -1; i < 2; i++) { e = length(vec2(length(q.xy - vec2(float(i) * 3.6, 1.4)), 0.0)) - 1.4; e = max(e, abs(q.z) - 2.6); if (e < d) { d = e; m = 5.0; } }
  } else if (uCone < 8.5) {
    // A grain terminal: a row of silos, a gallery on top, a tall house at the end, and rail cars. uWreck.z is how far the fire has come.
    float i = clamp(floor(p.x / 14.6 + 0.5), -3.0, 4.0);
    vec3 q = p; q.x -= i * 14.6;
    bool burst = i * 14.6 > uWreck.z;
    float rag = burst ? 36.0 * (0.5 + 0.3 * h31(vec3(i, 2.0, 5.0))) + 9.0 * vn3(vec3(atan(q.z, q.x) * 2.3 + i, i, 3.0)) : 36.0;
    e = can(q, 7.15, rag);
    if (burst) e = max(e, -can(q - vec3(0.0, 3.0, 0.0), 6.3, 80.0)) * 0.7;
    if (e < d) { d = e; m = 2.0; }
    float x1 = min(66.0, uWreck.z - 5.0);
    if (x1 > -50.0) { e = box(p - vec3((x1 - 51.0) * 0.5, 39.0, 0.0), vec3((x1 + 51.0) * 0.5, 2.9, 3.6)); if (e < d) { d = e; m = 3.0; } }
    float tall = uWreck.w > 0.0 ? 25.0 + 11.0 * vn3(vec3(p.xz * 0.35, 2.0)) : 58.0;
    e = box(p - vec3(-62.0, tall * 0.5, 0.0), vec3(8.5, tall * 0.5, 8.5)) * (uWreck.w > 0.0 ? 0.6 : 1.0); if (e < d) { d = e; m = 2.0; }
    q = p - vec3(-10.0, 0.0, 21.0); q.x -= 17.0 * clamp(floor(q.x / 17.0 + 0.5), -3.0, 4.0);
    e = min(box(q - vec3(0.0, 3.3, 0.0), vec3(7.4, 1.9, 1.5)), box(q - vec3(0.0, 1.0, 0.0), vec3(6.0, 0.5, 0.9))); if (e < d) { d = e; m = 3.0; }
    e = hut(p - vec3(-98.0, 0.0, 8.0), vec3(11.0, 3.6, 6.5)); if (e < d) { d = e; m = 1.0; }
  } else if (uCone < 9.5) {
    // A fireworks depot: grass mounds over the stores, sheds, stacked containers and a fence.
    e = hut(p, vec3(15.0, 4.2, 8.5)); if (e < d) { d = e; m = 1.0; }
    vec3 q = p - vec3(-72.0, 0.0, -22.0); q.x -= 27.0 * clamp(floor(q.x / 27.0 + 0.5), -1.0, 1.0);
    e = (length(q / vec3(10.0, 6.0, 15.0)) - 1.0) * 6.0; if (e < d) { d = e; m = 7.0; }
    e = box(q - vec3(0.0, 2.2, 14.0), vec3(3.6, 2.3, 0.7)); if (e < d) { d = e; m = 2.0; }
    q = p - vec3(66.0, 0.0, 6.0); vec2 c = vec2(clamp(floor(q.x / 13.4 + 0.5), -1.0, 2.0), clamp(floor(q.y / 2.65), 0.0, 1.0));
    if (c.x > 1.5) c.y = 0.0;
    e = box(q - vec3(c.x * 13.4, c.y * 2.65 + 1.3, 0.0), vec3(6.05, 1.27, 1.22)); if (e < d) { d = e; m = h31(vec3(c, 2.0)) < 0.35 ? 3.0 : h31(vec3(c, 2.0)) < 0.7 ? 6.0 : 8.0; }
    e = hut(p - vec3(58.0, 0.0, -34.0), vec3(12.0, 3.0, 5.0)); if (e < d) { d = e; m = 2.0; }
    q = p; q.x = mod(p.x + 6.0, 12.0) - 6.0; q.z -= 36.0;
    e = max(rod(q, vec3(0.0), vec3(0.0, 2.6, 0.0), 0.09), abs(p.x) - 110.0); if (e < d) { d = e; m = 5.0; }
  } else if (uCone < 10.5) {
    // A launch pad: the rocket, its tower, three lightning masts, a water tower and round tanks.
    bool there = uWreck.x <= 0.0;
    if (there) {
      e = min(can(p - vec3(0.0, 4.0, 0.0), 2.7, 47.0), length(vec3(p.x, (p.y - 51.0) * 0.36, p.z)) - 2.7); if (e < d) { d = e; m = 1.0; }
      vec3 b = p; b.x = abs(b.x) - 4.6;
      e = min(can(b - vec3(0.0, 4.0, 0.0), 1.75, 28.0), length(vec3(b.x, (b.y - 32.0) * 0.4, b.z)) - 1.75); if (e < d) { d = e; m = 6.0; }
      e = min(box(p - vec3(-9.0, 40.0, 0.0), vec3(6.0, 0.6, 0.9)), box(p - vec3(-9.0, 24.0, 0.0), vec3(5.0, 0.6, 0.9))); if (e < d) { d = e; m = 3.0; }
    }
    vec3 q = p - vec3(-17.0, 0.0, 0.0), g = q; g.xz = abs(g.xz) - 3.2; g.y -= clamp(floor(q.y / 6.0 + 0.5), 0.0, 10.0) * 6.0;
    e = max(min(length(g.xz) - 0.5, max(abs(g.y) - 0.45, min(abs(g.x), abs(g.z)) - 0.4)), max(max(abs(q.x), abs(q.z)) - 3.8, q.y - 62.0)); if (e < d) { d = e; m = 3.0; }
    e = box(p - vec3(-3.0, 1.2, 0.0), vec3(24.0, 1.6, 15.0)); if (e < d) { d = e; m = 2.0; }
    e = min(rod(p, vec3(-52.0, 0.0, -22.0), vec3(-52.0, 82.0, -22.0), 0.55), min(rod(p, vec3(46.0, 0.0, -26.0), vec3(46.0, 82.0, -26.0), 0.55), rod(p, vec3(30.0, 0.0, 44.0), vec3(30.0, 82.0, 44.0), 0.55))); if (e < d) { d = e; m = 1.0; }
    e = min(length(p - vec3(82.0, 34.0, -18.0)) - 6.5, rod(p, vec3(82.0, 0.0, -18.0), vec3(82.0, 30.0, -18.0), 1.5)); if (e < d) { d = e; m = 1.0; }
    e = min(length(p - vec3(-96.0, 9.0, 8.0)) - 8.0, length(p - vec3(-116.0, 9.0, 4.0)) - 8.0); if (e < d) { d = e; m = 1.0; }
    e = hut(p - vec3(110.0, 0.0, 20.0), vec3(13.0, 5.0, 8.0)); if (e < d) { d = e; m = 2.0; }
  } else {
    // A filling station by a road: a roof on posts, pumps, a shop, a sign, cars, and the tanker at the middle.
    vec3 q = p - vec3(-24.0, 0.0, 2.0);
    e = box(q - vec3(0.0, 5.7, 0.0), vec3(9.5, 0.45, 5.6)); if (e < d) { d = e; m = 1.0; }
    e = box(q - vec3(0.0, 5.7, 0.0), vec3(9.6, 0.2, 5.7)); if (e < d) { d = e; m = 3.0; }
    vec3 g = q; g.xz = abs(g.xz) - vec2(6.6, 3.2); e = rod(g, vec3(0.0), vec3(0.0, 5.4, 0.0), 0.22); if (e < d) { d = e; m = 2.0; }
    g = q; g.x = abs(g.x) - 3.6; e = box(g - vec3(0.0, 0.9, 0.0), vec3(0.5, 0.9, 0.35)); if (e < d) { d = e; m = 3.0; }
    e = box(p - vec3(-42.0, 2.1, -9.0), vec3(8.5, 2.1, 4.6)); if (e < d) { d = e; m = 1.0; }
    e = min(rod(p, vec3(27.0, 0.0, 6.0), vec3(27.0, 9.5, 6.0), 0.28), box(p - vec3(27.0, 9.4, 6.0), vec3(2.2, 1.7, 0.3))); if (e < d) { d = e; m = 6.0; }
    if (uWreck.x <= 0.0) { e = min(rod(p, vec3(-4.6, 2.1, 0.0), vec3(3.2, 2.1, 0.0), 1.25), box(p - vec3(5.8, 1.6, 0.0), vec3(1.2, 1.35, 1.2))); if (e < d) { d = e; m = 1.0; } }
    for (int i = 0; i < 3; i++) { vec3 c = p - (i == 0 ? vec3(17.0, 0.0, 9.0) : i == 1 ? vec3(-21.0, 0.0, 9.5) : vec3(38.0, 0.0, -7.0)); e = min(box(c - vec3(0.0, 0.75, 0.0), vec3(2.2, 0.42, 0.9)), box(c - vec3(-0.2, 1.3, 0.0), vec3(1.15, 0.36, 0.78))); if (e < d) { d = e; m = i == 0 ? 6.0 : i == 1 ? 8.0 : 3.0; } }
    q = p; q.x = mod(p.x + 14.0, 28.0) - 14.0; q.z += 24.0;
    e = max(pole(q), abs(p.x) - 75.0); if (e < d) { d = e; m = 5.0; }
  }
  return d;
}
// The same things after the front has passed: walls down to a heap, tanks leaning.
float things(vec3 p, out float m) {
  if (uWreck.y <= 0.0 || abs(uCone - 7.5) < 1.0) return whole(p, m);
  float r = length(p.xz), hit = smoothstep(0.0, 25.0, uWreck.x - r) * smoothstep(uWreck.y * 1.15, uWreck.y * 0.75, r + 14.0 * (vn3(vec3(p.xz * 0.05, 3.0)) - 0.5));
  if (hit <= 0.0) return whole(p, m);
  float low = mix(1.0, 0.1 + 0.16 * vn3(vec3(p.xz * 0.35, 1.0)), hit);
  vec3 q = vec3(p.xz + (vec2(vn3(vec3(p.xz * 0.3, 5.0)), vn3(vec3(p.xz * 0.3, 9.0))) - 0.5) * 5.0 * hit, p.y / low).xzy;
  return whole(q, m) * low * 0.7;
}
/** How far out and how high the things stand, in real metres. */
vec2 reach() { return uCone < 2.5 ? vec2(110.0, 12.0) : uCone < 3.5 ? vec2(175.0, 18.0) : uCone < 4.5 ? vec2(125.0, 26.0) : uCone < 5.5 ? vec2(215.0, 69.0) : uCone < 6.5 ? vec2(170.0, 11.0) : uCone < 7.5 ? vec2(230.0, 44.0) : uCone < 8.5 ? vec2(116.0, 60.0) : uCone < 9.5 ? vec2(125.0, 12.0) : uCone < 10.5 ? vec2(128.0, 84.0) : vec2(82.0, 12.0); }
// The way to them along a ray in the gas's world, or -1.
float thingHit(vec3 ro, vec3 rd, out float m) {
  m = 0.0;
  if (uCone < 1.5) return -1.0;
  ro *= uMetre;
  vec2 far = reach();
  float A = dot(rd.xz, rd.xz), Bq = dot(ro.xz, rd.xz), D = Bq * Bq - A * (dot(ro.xz, ro.xz) - far.x * far.x);
  if (D <= 0.0) return -1.0;
  float t = max((-Bq - sqrt(D)) / A, 0.0), t1 = (-Bq + sqrt(D)) / A;
  float y0 = (far.y - ro.y) / rd.y, y1 = -ro.y / rd.y;
  t = max(t, min(y0, y1)); t1 = min(t1, max(y0, y1));
  for (int i = 0; i < 100; i++) {
    if (t > t1) break;
    float d = things(ro + rd * t, m);
    if (d < 0.00006 * t) return t / uMetre;
    t += max(d * 0.9, 0.02);
  }
  return -1.0;
}
// The sun past the things, 1 in full light.
float thingShade(vec3 p, vec3 l) {
  if (uCone < 1.5) return 1.0;
  p *= uMetre;
  vec2 far = reach();
  float t = 0.6, s = 1.0, m;
  for (int i = 0; i < 26; i++) {
    vec3 q = p + l * t;
    if (q.y > far.y || dot(q.xz, q.xz) > far.x * far.x * 1.3) break;
    float d = things(q, m);
    s = min(s, d * 14.0 / t);
    if (s < 0.01) return 0.0;
    t += clamp(d, 0.5, 12.0);
  }
  return clamp(s, 0.0, 1.0);
}`;

// uFlip draws the view from under the sea, for its reflection.
const march = head => /* glsl */`${head}
// Coloured shells light the smoke round them: a place and a reach squared, and a colour.
uniform vec4 uLampP[4];
uniform vec3 uLampC[4];
uniform int uLamps;
vec3 exLight(vec3 p) { vec3 c = vec3(0.0); for (int i = 0; i < uLamps; i++) { vec3 q = uLampP[i].xyz - p; c += uLampC[i] * exp(-dot(q, q) / uLampP[i].w); } return c; }
float exMask(vec3 p) { return 1.0; }
${EXPLOSION_GLSL}${FAN_GLSL}${VIEW}
uniform float uFlip;
uniform sampler2D uStillA;
out vec4 o;
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy), eye = uCam;
  float tHit, tEnd = 1e6;
  if (uFlip > 0.5) {
    if (dir.y > -1e-4) { o = vec4(0.0); return; }
    eye += dir * (-uCam.y / dir.y);
    dir.y = -dir.y;
  } else tEnd = textureLod(uStillA, gl_FragCoord.xy / uRes, 0.0).a;
  o = exMarch(eye, dir, tEnd, tHit);
  // Thrown rock and dust stand round the cloud.
  if (uExFan.x > 0.0) { vec4 f = exFan(eye, dir, vec3(0.0), tEnd); o = f + o * (1.0 - f.a); }
}`;

// One part of the gas alone: what the ray crosses, in false colour.
const part = head => /* glsl */`${head}${VIEW}
uniform sampler2D uExDye;
uniform float uPart;
out vec4 o;
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy), inv = 1.0 / dir, a = (BMIN - uCam) * inv, b = (BMIN + NF * CELL - uCam) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  vec4 sum = vec4(0.0);
  float hot = 0.0;
  if (t1 > t0) for (int i = 0; i < 96; i++) {
    vec4 s = S(uExDye, (uCam + dir * mix(t0, t1, (float(i) + 0.5) / 96.0) - BMIN) / CELL);
    sum += s * (t1 - t0) / 96.0 / 900.0;
    hot = max(hot, s.g);
  }
  vec3 c = uPart < 1.5 ? vec3(1.0 - exp(-sum.r)) : uPart < 2.5 ? clamp(vec3(hot * 0.45, hot * 0.3 - 0.5, hot * 0.25 - 1.2), 0.0, 1.0) : vec3(1.0, 0.45, 0.1) * (1.0 - exp(-sum.a)) + vec3(0.2, 0.55, 1.0) * (1.0 - exp(-sum.b));
  o = vec4(mix(vec3(0.03, 0.032, 0.04), vec3(1.0), c), 1.0);
}`;

// The still part of the scene, drawn again only when the view, the light or the wreckage changes.
// a: colour, or the finished sky; the distance. b: the normal; the share of sun past still things. c: what it is (0 sky, 1 plain, 2 cone, 3 thing, 4 sea); two values of its own.
const scenery = head => /* glsl */`${head}
#define texture2D texture
${SKYBAKE_GLSL}${VIEW}${LAND}
uniform vec3 uTop, uFoot, uSun, uSunD, uSky;
uniform float uSea, uPhys;
// The ground: 0 a dry lake bed, 1 snow and forest, 2 the Moon, 3 a white studio. Then the haze for each metre, stars, and high cloud.
uniform float uSoil;
uniform vec3 uAirK;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
layout(location = 2) out vec4 c4;
// How far light goes through this air before a third is left, in metres: blue goes first.
const vec3 CLEAR = vec3(118000.0, 86000.0, 55000.0);
vec3 airAt(vec3 dir) {
  if (uPhys > 0.0) return sbAt(dir) * uPhys;
  // Night: a plain sky with stars.
  vec3 c = mix(uFoot, uTop, pow(clamp(dir.y * 1.9, 0.0, 1.0), 0.55)), q = dir * 420.0, id = floor(q);
  float h = h31(id), d = length(fract(q) - 0.5);
  return c + vec3(0.8, 0.88, 1.0) * uAirK.y * step(0.9965, h) * smoothstep(0.32, 0.05, d) * fract(h * 7919.0) * 0.35 * smoothstep(0.02, 0.2, dir.y);
}
// High ice cloud, drawn out by the wind.
vec3 iceAt(vec3 dir) {
  dir.y = max(dir.y, 0.0005);
  vec3 sky = airAt(normalize(dir));
  if (uSoil > 1.5 && uSoil < 2.5) {
    // The Earth hangs over the hills, lit from the same side.
    vec3 e = normalize(vec3(-0.5, 0.172, -0.86)), x = normalize(cross(e, vec3(0.0, 1.0, 0.0))), y = cross(x, e);
    vec2 q = vec2(dot(dir, x), dot(dir, y)) / 0.0135;
    float r = length(q), px = uTan * 2.0 / uRes.y / 0.0135;
    if (r < 1.0 + px) {
      vec3 n = vec3(q, sqrt(max(1.0 - r * r, 0.0)));
      float day = smoothstep(-0.08, 0.35, dot(n, normalize(vec3(-0.8, 0.45, 0.35)))), land = smoothstep(0.5, 0.56, vn3(n * 2.6 + 3.0) * 0.6 + vn3(n * 6.0) * 0.4), cloud = smoothstep(0.48, 0.72, vn3(vec3(n.x * 3.0, n.y * 7.0, n.z * 3.0) + 9.0) * 0.6 + vn3(n * 13.0) * 0.4);
      vec3 c = mix(mix(vec3(0.02, 0.09, 0.3), vec3(0.16, 0.17, 0.07), land), vec3(0.9), cloud);
      sky = mix(sky, c * day * 1.5 + vec3(0.1, 0.25, 0.6) * day * pow(1.0 - n.z, 3.0), smoothstep(1.0 + px, 1.0 - px, r));
    }
  }
  if (uAirK.z > 0.0 && dir.y > 0.02) {
    vec2 w = dir.xz / (dir.y + 0.06);
    float c = vn3(vec3(w.x * 1.1 + w.y * 0.5, w.y * 0.35, 2.0)) * 0.55 + vn3(vec3(w.x * 4.3 + w.y, w.y * 1.1, 5.0)) * 0.3 + vn3(vec3(w.x * 13.0, w.y * 3.0, 8.0)) * 0.15;
    sky += (uSky * 0.75 + uSun * 0.16) * smoothstep(0.5, 0.86, c) * smoothstep(0.02, 0.14, dir.y) * 0.55;
  }
  return sky;
}
// Fractal noise on the ground.
float fbm(vec2 p) { return vn3(vec3(p, 0.0)) * 0.5 + vn3(vec3(p * 2.07, 3.0)) * 0.26 + vn3(vec3(p * 4.3, 7.0)) * 0.14 + vn3(vec3(p * 8.9, 11.0)) * 0.1; }
float ridgeAt(float x, float f) { float ridge = 1.0 - abs(vn3(vec3(x * 0.55, f, 0.0)) * 2.0 - 1.0); return 0.004 + 0.0125 * pow(ridge, 1.5) * (0.45 + vn3(vec3(x * 0.21, f, 4.0))) + 0.0022 * vn3(vec3(x * 2.7, f, 8.0)) + 0.0009 * vn3(vec3(x * 9.0, f, 9.0)); }
// Bare hills beyond the plain, three ranges deep; each is paler with distance.
vec3 hills(vec3 dir, vec3 sky, vec3 air) {
  if (uSea > 0.5 || uSoil > 2.5 || dir.y > 0.06 || dir.y < -0.03) return sky;
  float az = atan(dir.x, -dir.z);
  for (int i = 2; i >= 0; i--) {
    float km = 26.0 + float(i) * 17.0, f = float(i), x = az * (26.0 + f * 7.0) + f * 31.7;
    float h = ridgeAt(x, f);
    float top = h * (1.0 + f * 0.22), px = uTan * 2.0 / uRes.y, in1 = smoothstep(top + px, top - px, dir.y);
    if (in1 <= 0.0) continue;
    // Gullies run down the slopes and catch the low sun on one side.
    float g = vn3(vec3(x * 5.0 + dir.y * 260.0, dir.y * 420.0, f)) - vn3(vec3(x * 5.0 + 0.35 + dir.y * 260.0, dir.y * 420.0, f));
    if (uSoil > 1.5) g = (ridgeAt(x + 0.09, f) - h) * 190.0 * dir.y / top + (fbm(vec2(x * 9.0, dir.y * 240.0)) - 0.5) * 0.16;
    vec3 rock = (uSoil < 0.5 ? vec3(0.23, 0.17, 0.13) : uSoil < 1.5 ? mix(vec3(0.07, 0.085, 0.08), vec3(0.62, 0.66, 0.72), smoothstep(0.4, 0.95, dir.y / top)) : vec3(0.17, 0.168, 0.162)) * (uSky * 1.1 + uSun * clamp(0.32 + g * 1.5, 0.02, 1.0) * 1.6);
    sky = mix(sky, mix(air, rock, exp(-km * 1000.0 * min(uAirK.x * 1e4, 1.0) / CLEAR)), in1);
  }
  return sky;
}
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy), air = airAt(normalize(vec3(dir.x, 0.004, dir.z)));
  a = vec4(hills(dir, iceAt(dir), air), 1e6);
  b = vec4(0.0, 1.0, 0.0, 1.0);
  c4 = vec4(0.0);
  float tEnd = 1e6;
  if (dir.y < -1e-4) {
    float t = -uCam.y / dir.y;
    tEnd = t;
    vec3 p = uCam + dir * t;
    if (uSea > 0.5) { a = vec4(0.0, 0.0, 0.0, t); c4 = vec4(4.0, 0.0, 0.0, 0.0); }
    else {
      // A dry lake bed: washes of pale clay, gravel and low scrub. Detail melts where a pixel covers it.
      float px = t * uTan * 2.0 / uRes.y / max(-dir.y, 0.02);
      float wash = fbm(p.xz * 0.00042 + 5.0), mid = fbm(p.xz * 0.0031), fineK = exp(-px * 0.02);
      vec3 col = mix(vec3(0.4, 0.31, 0.215), vec3(0.56, 0.47, 0.35), smoothstep(0.42, 0.62, wash)) * (0.72 + 0.55 * mid);
      float e = max(8.0, px * 0.6), h0 = fbm(p.xz * 0.012), hx = fbm((p.xz + vec2(e, 0.0)) * 0.012) - h0, hz = fbm((p.xz + vec2(0.0, e)) * 0.012) - h0;
      float bush = smoothstep(0.6, 0.72, vn3(vec3(p.xz * 0.06, 1.0))) * smoothstep(0.35, 0.6, mid) * (1.0 - smoothstep(0.45, 0.6, wash));
      float sr = length(p.xz);
      a = vec4(col, t);
      b = vec4(normalize(vec3(-hx * 9.0 / e, 1.0, -hz * 9.0 / e)), uSun.r > 0.0 ? thingShade(p + vec3(0.0, 0.5, 0.0), uSunD) : 1.0);
      if (uSoil > 0.5) bush = 0.0;
      if (uSoil > 0.5 && uSoil < 1.5) {
        // Snow with dark forest in patches, cut by a frozen river.
        float wood = smoothstep(0.46, 0.53, fbm(p.xz * 0.00055 + 9.0) + 0.1 * (vn3(vec3(p.xz * 0.02, 2.0)) - 0.5)), river = abs(vn3(vec3(p.xz * 0.00022, 4.0)) - 0.5);
        wood *= smoothstep(0.012, 0.022, river);
        a.rgb = mix(vec3(0.74, 0.78, 0.84) * (0.88 + 0.2 * mid), vec3(0.05, 0.064, 0.055) * (0.6 + 0.9 * vn3(vec3(p.xz * 0.05, 1.0))), wood * 0.94);
      } else if (uSoil > 1.5 && uSoil < 2.5) {
        // Grey dust with craters of every size.
        vec2 g = vec2(0.0);
        float rim = 0.0, size = 2600.0;
        for (int i = 0; i < 6; i++) {
          vec2 c = floor(p.xz / size), f = p.xz / size - c - 0.5 - 0.22 * (vec2(h31(vec3(c, float(i))), h31(vec3(c, float(i) + 9.0))) - 0.5);
          float R = 0.1 + 0.16 * h31(vec3(c, float(i) + 4.0)), k = length(f) / R, keep = exp(-px / (size * 0.12)) * step(0.35, h31(vec3(c, float(i) + 7.0))) * smoothstep(500.0, 1100.0, length(p.xz));
          // The slope: down inside the bowl, up at the rim, then flat.
          float slopeK = k < 1.0 ? k * 0.75 : -0.6 * exp(-(k - 1.0) * 5.0);
          g += f / max(length(f), 1e-3) * slopeK * keep;
          rim += exp(-pow((k - 1.05) * 5.0, 2.0)) * keep;
          size *= 0.43;
        }
        a.rgb = vec3(0.19, 0.186, 0.178) * (0.72 + 0.5 * fbm(p.xz * 0.0011)) * (1.0 + 0.18 * rim);
        b.xyz = normalize(vec3(-g.x, 1.0, -g.y) + vec3(-hx, 0.0, -hz) * 5.0 / e);
      } else if (uSoil > 2.5) { a.rgb = vec3(0.78); b.xyz = vec3(0.0, 1.0, 0.0); }
      // The scrub's cover, and the way out for the scorch, in streaks.
      c4 = vec4(1.0, bush * mix(0.35, 0.8, fineK), sr * (0.75 + 0.5 * vn3(vec3(normalize(p.xz + 1e-3) * 7.0, sr * 0.0006))), 0.0);
    }
  }
  float rock = coneHit(uCam, dir);
  if (rock > 0.0 && rock < tEnd) {
    tEnd = rock;
    vec3 p = uCam + dir * rock;
    float e = max(9.0, rock * uTan * 2.0 / uRes.y), h0 = coneAt(p.xz), r = length(p.xz), lit = 1.0, low = smoothstep(1100.0, 300.0, p.y);
    vec3 n = normalize(vec3(h0 - coneAt(p.xz + vec2(e, 0.0)), e, h0 - coneAt(p.xz + vec2(0.0, e))));
    if (uSun.r > 0.0) for (int i = 1; i < 9; i++) { vec3 q = p + uSunD * float(i * i) * 26.0; lit = min(lit, clamp((q.y - coneAt(q.xz)) / (float(i * i) * 3.0) + 0.6, 0.0, 1.0)); }
    // Bare ash over dark lava, with scrub at the foot.
    float patchy = vn3(vec3(p.xz * 0.004, 3.0)) * 0.6 + vn3(vec3(p.xz * 0.021, 6.0)) * 0.4;
    vec3 col = mix(vec3(0.115, 0.1, 0.095), vec3(0.2, 0.165, 0.14), smoothstep(0.35, 0.7, patchy));
    col = mix(col, vec3(0.085, 0.09, 0.05), low * smoothstep(0.4, 0.65, vn3(vec3(p.xz * 0.013, 8.0))));
    a = vec4(col, rock);
    b = vec4(n, lit);
    // Where fresh lava spills over the rim and down the gullies.
    c4 = vec4(2.0, smoothstep(0.72, 0.9, 1.0 - abs(vn3(vec3(p.xz / max(r, 1.0) * 6.0, r * 0.0012)) * 2.0 - 1.0)) * smoothstep(620.0, 160.0, r), 0.0, 0.0);
  }
  float m, thing = thingHit(uCam, dir, m);
  if (thing > 0.0 && thing < tEnd) {
    vec3 p = uCam + dir * thing, q = p * uMetre;
    float k, e = max(max(0.12, thing * uMetre * 0.00035), thing * uMetre * uTan * 2.0 / uRes.y);
    vec3 n = normalize(vec3(things(q + vec3(e, 0, 0), k) - things(q - vec3(e, 0, 0), k), things(q + vec3(0, e, 0), k) - things(q - vec3(0, e, 0), k), things(q + vec3(0, 0, e), k) - things(q - vec3(0, 0, e), k)));
    float worn = vn3(q * vec3(0.7, 0.16, 0.7)) * 0.6 + vn3(q * 2.3) * 0.4;
    vec3 col = m < 1.5 ? vec3(0.66, 0.65, 0.61) : m < 2.5 ? vec3(0.42, 0.4, 0.37) : m < 3.5 ? vec3(0.34, 0.17, 0.11) : m < 4.5 ? mix(vec3(0.33, 0.265, 0.19), vec3(0.52, 0.45, 0.35), vn3(q * vec3(0.03, 0.42, 0.03))) : m < 5.5 ? vec3(0.16, 0.12, 0.09) : m < 6.5 ? vec3(0.6, 0.4, 0.06) : m < 7.5 ? vec3(0.16, 0.17, 0.07) : vec3(0.06, 0.16, 0.3);
    a = vec4(col * (0.72 + 0.5 * worn), thing);
    b = vec4(n, uSun.r > 0.0 ? thingShade(p + n * max(0.4, thing * uMetre * 0.0005) / uMetre, uSunD) : 1.0);
    c4 = vec4(3.0, 0.0, 0.0, 0.0);
  }
}`;

const show = head => /* glsl */`${head}
#define texture2D texture
${SKYBAKE_GLSL}${SHOCK_GLSL}${VIEW}${CONE_AT}
float exGround(vec2 xz) { return coneAt(xz); }
${SLOPE_GLSL}${OUTPUT}
uniform sampler2D uExDye, uSmoke, uMirror, uGlow, uStillA, uStillB, uStillC;
// Scorched ground: its radius and how dark.
uniform vec2 uScar;
uniform vec3 uTop, uFoot, uSun, uSunD, uSky, uFireAt, uFire, uFlash;
uniform float uDim, uSea, uTime, uPhys, uMetre;
// The ground: 0 a dry lake bed, 1 snow and forest, 2 the Moon, 3 a white studio. Then the haze for each metre, stars, and high cloud.
uniform float uSoil;
uniform vec3 uAirK;
// Flying pieces, drawn apart: light, and cover in alpha. Then the share of them that flies in front of the smoke.
uniform sampler2D uBits;
uniform float uFrontal;
// Paint on the ground: three pigments.
uniform vec3 uInk[3];
out vec4 o;
// A cubic read of a small level, so the glow stays round.
vec4 bsp(float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n; float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x; return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }
vec3 soft(vec2 uv, float lod) {
  vec2 ts = vec2(textureSize(uGlow, int(lod))), p = uv * ts - 0.5, f = fract(p);
  p -= f;
  vec4 xc = bsp(f.x), yc = bsp(f.y), c = p.xxyy + vec2(-0.5, 1.5).xyxy, w = vec4(xc.xz + xc.yw, yc.xz + yc.yw), o = (c + vec4(xc.yw, yc.yw) / w) / ts.xxyy;
  float sx = w.x / (w.x + w.y), sy = w.z / (w.z + w.w);
  return mix(mix(textureLod(uGlow, o.yw, lod).rgb, textureLod(uGlow, o.xw, lod).rgb, sx), mix(textureLod(uGlow, o.yz, lod).rgb, textureLod(uGlow, o.xz, lod).rgb, sx), sy);
}
// How far light goes through this air before a third is left, in metres: blue goes first.
const vec3 CLEAR = vec3(118000.0, 86000.0, 55000.0);
vec3 airAt(vec3 dir) {
  if (uPhys > 0.0) return sbAt(dir) * uPhys;
  // Night: a plain sky with stars.
  vec3 c = mix(uFoot, uTop, pow(clamp(dir.y * 1.9, 0.0, 1.0), 0.55)), q = dir * 420.0, id = floor(q);
  float h = h31(id), d = length(fract(q) - 0.5);
  return c + vec3(0.8, 0.88, 1.0) * uAirK.y * step(0.9965, h) * smoothstep(0.32, 0.05, d) * fract(h * 7919.0) * 0.35 * smoothstep(0.02, 0.2, dir.y);
}
// The fire's and the flash's light in the air, most of all round the fire and low down.
vec3 lightInAir(vec3 dir) {
  float near = max(dot(dir, normalize(uFireAt - uCam)), 0.0);
  return uFire * 0.012 * pow(near, 400.0) + uFlash * (0.05 + 0.16 * exp(-max(dir.y, 0.0) * 5.0) + 0.5 * pow(near, 45.0) + 1.2 * pow(near, 700.0));
}
// The sea's slope: long swell and small waves, each smoothed where a pixel covers it.
vec2 slope(vec2 p, float t) {
  vec2 s = vec2(0.0);
  float px = t * uTan * 2.0 / uRes.y, k = 6.2832 / 310.0;
  // Patches of wind break the pattern.
  p += (vec2(vn3(vec3(p * 0.0021, 1.0)), vn3(vec3(p * 0.0021, 9.0))) - 0.5) * 160.0;
  for (int i = 0; i < 9; i++) {
    // The waves run with the wind, spread to both sides.
    float a = 0.6 + sin(float(i) * 2.4) * 1.15;
    vec2 d = vec2(cos(a), sin(a));
    float w = sqrt(9.81 * k), keep = exp(-px * px * k * k * 1.4);
    s += d * cos(dot(d, p) * k + uTime * w + float(i) * 1.7 + 1.3 * sin(dot(p, d.yx) * k * 0.31)) * 0.05 * keep;
    k *= 1.71;
  }
  return s;
}
// The cloud's shadow at a point.
float under(vec3 p) {
  if (uSun.r <= 0.0) return 1.0;
  float sh = 0.0;
  for (int i = 0; i < 12; i++) { vec3 c = (p + uSunD * (float(i) + 0.6) * 460.0 - BMIN) / CELL; if (all(greaterThan(c, vec3(0.0))) && all(lessThan(c, NF))) { vec4 s = S(uExDye, c); sh += s.r + s.b; } }
  return exp(-sh * 1.3);
}
void main() {
  vec3 eyeDir = rayAt(gl_FragCoord.xy), bend;
  vec2 uv = gl_FragCoord.xy / uRes;
  // The shell bends the view behind it and catches a little light.
  float shell = exShell(uCam, eyeDir, bend);
  // The ground hides the part of the shell that lies beyond it.
  if (dot(uExFront.xyz - uCam, eyeDir) > texelFetch(uStillA, ivec2(gl_FragCoord.xy), 0).a) shell = 0.0;
  if (texelFetch(uStillC, ivec2(gl_FragCoord.xy), 0).x > 0.5) bend = vec3(0.0);
  ivec2 at = clamp(ivec2(gl_FragCoord.xy - (bend * uBasis).xy * 0.006 / uTan * uRes.y), ivec2(0), ivec2(uRes) - 1);
  vec4 A = texelFetch(uStillA, at, 0), N = texelFetch(uStillB, at, 0), K = texelFetch(uStillC, at, 0);
  vec3 dir = eyeDir, air = airAt(normalize(vec3(dir.x, 0.004, dir.z))) + uFlash * 0.21 * min(uAirK.x * 1e4, 1.0), clay = uSoil < 0.5 ? vec3(0.4, 0.31, 0.215) : uSoil < 1.5 ? vec3(0.8, 0.83, 0.88) : uSoil < 2.5 ? vec3(0.19) : vec3(0.78);
  vec3 dust = uSea > 0.5 ? vec3(0.8) * (uSky * 1.2 + uSun * (0.35 + max(uSunD.y, 0.0))) : clay * (uSky * 1.2 + uSun * (0.3 + max(uSunD.y, 0.0)));
  float t = A.a, tEnd = t;
  vec3 bg;
  if (K.x < 0.5) bg = A.rgb + lightInAir(dir) * min(uAirK.x * 1e4, 1.0);
  else {
    vec3 p = uCam + dir * t, n = N.xyz, L = uFireAt - p, through = exp(-t * uAirK.x / CLEAR);
    float d2 = dot(L, L), lit = N.w * under(p), face = dot(n, L * inversesqrt(d2));
    vec3 fire = uFire * 2.0e6 / (d2 + 1.0e6) + uFlash * 2.4e7 / (d2 + 4.0e6);
    if (K.x > 3.5) {
      vec2 g = slope(p.xz, t);
      n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 r = reflect(dir, n);
      r.y = abs(r.y);
      float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(-dir, n), 0.0, 1.0), 5.0);
      // The waves smear the cloud's reflection up and down.
      vec4 m = vec4(0.0);
      for (int i = 0; i < 5; i++) m += textureLod(uMirror, uv + vec2(g.x * 0.12, g.y * 0.25 - (float(i) - 1.0) * 0.012), 0.0) * 0.2;
      vec3 sky = (airAt(normalize(vec3(r.x, max(r.y, 0.0005), r.z))) + lightInAir(r)) * (1.0 - m.a) + m.rgb;
      // The sun's and the fire's glitter, wide where waves are smaller than a pixel.
      vec3 h = normalize(uSunD - dir), hf = normalize(normalize(L) - dir);
      sky += uSun * lit * 5.0 * pow(max(dot(n, h), 0.0), 260.0) + (uFire * 0.25 + uFlash * 0.8) * pow(max(dot(n, hf), 0.0), 90.0) * 4.0e6 / (d2 + 3.0e6);
      vec3 deep = vec3(0.012, 0.045, 0.06) * (uSky * 1.6 + uSun * max(uSunD.y, 0.0) * 1.4 * lit + fire * (L.y * inversesqrt(d2) * 0.35 + 0.15));
      bg = mix(deep, sky, fres);
    } else if (K.x < 1.5) {
      // Burnt and blown clean round the blast.
      float burnt = uScar.y * smoothstep(uScar.x, uScar.x * 0.25, K.z);
      vec3 col = mix(A.rgb * (1.0 - 0.72 * burnt), vec3(0.085, 0.08, 0.05), K.y * (1.0 - burnt));
      if (uSoil > 2.5) {
        // Paint lands in splashes: long drops outward, each of one pigment.
        vec2 w = p.xz / 260.0, h = normalize(p.xz + 1e-3);
        float k = vn3(vec3(h * 2.4, 6.0)), far = length(p.xz) / uScar.x, blot = vn3(vec3(h * 26.0, far * 5.0)) * 0.55 + vn3(vec3(w * 2.3, 3.0)) * 0.45;
        vec3 ink = k > 0.54 ? uInk[1] : k < 0.42 ? uInk[2] : uInk[0];
        col = mix(A.rgb, ink, smoothstep(0.0, 0.03, blot - 0.36 - far * 0.42) * smoothstep(0.02, 0.5, uScar.y));
      }
      bg = col * (uSky * 1.15 + uSun * max(dot(n, uSunD), 0.0) * 2.0 * lit + fire * (L.y * inversesqrt(d2) * 0.7 + 0.3));
    } else if (K.x < 2.5) {
      vec3 near = uFire * 0.55e6 / (d2 + 0.16e6) + uFlash * 3.0e6 / (d2 + 1.0e6);
      float run = K.y > 0.0 ? K.y * smoothstep(0.35, 0.7, vn3(vec3(p.xz * 0.02, uTime * 0.05))) : 0.0;
      bg = A.rgb * (uSky * (0.5 + 0.6 * n.y) + uSun * max(dot(n, uSunD), 0.0) * 2.0 * lit + near * (max(face, 0.0) * 0.8 + 0.2)) + vec3(1.0, 0.24, 0.035) * run * min(length(uFire) * 0.9, 1.6);
    } else bg = A.rgb * (uSky * (0.55 + 0.6 * n.y) + uSun * max(dot(n, uSunD), 0.0) * 2.0 * lit + clay * uSun * max(uSunD.y, 0.0) * 0.5 * max(0.4 - n.y, 0.0) + fire * (max(face, 0.0) * 0.9 + 0.1));
    bg = mix(air, bg, through);
  }
  // Pieces fly on their own arcs, some behind the smoke and some in front.
  vec4 bits = texelFetch(uBits, ivec2(gl_FragCoord.xy), 0);
  bg = bits.rgb * (1.0 - uFrontal) + bg * (1.0 - bits.a * (1.0 - uFrontal));
  bg *= 1.0 + 0.09 * shell;
  bg += (air * 0.045 + uFlash * 0.08) * shell;
  vec4 front, back;
  vec3 dustLit = dust * 1.1 + clay * (uFire * 0.4 + uFlash * 1.5);
  if (abs(uCone - 1.0) < 0.5) {
    // On the volcano the ring runs down the slopes: the near side stands before the smoke.
    float tDust;
    vec4 ring = exDustOver(uCam, eyeDir, tEnd, dustLit, tDust);
    front = tDust < dot(uExFront.xyz - uCam, eyeDir) ? ring : vec4(0.0); back = ring - front;
  } else exDust(uCam, eyeDir, tEnd, dustLit, front, back);
  bg = back.rgb + bg * (1.0 - back.a);
  // A small tent filter softens the march's grain.
  vec2 e = 1.0 / vec2(textureSize(uSmoke, 0));
  vec4 s = texture(uSmoke, uv) * 0.4 + 0.15 * (texture(uSmoke, uv + vec2(e.x, 0.0)) + texture(uSmoke, uv - vec2(e.x, 0.0)) + texture(uSmoke, uv + vec2(0.0, e.y)) + texture(uSmoke, uv - vec2(0.0, e.y)));
  // The cloud stands in the same air.
  vec3 there = exp(-length(uCam - vec3(0.0, 2000.0, 0.0)) * uAirK.x / (CLEAR * 1.3));
  vec3 c = s.rgb * there + air * s.a * (1.0 - there) + bg * (1.0 - s.a);
  c = front.rgb + c * (1.0 - front.a);
  c = bits.rgb * uFrontal + c * (1.0 - bits.a * uFrontal);
  c += soft(uv, 1.0) * 0.04 + soft(uv, 2.0) * 0.05 + soft(uv, 3.0) * 0.055 + soft(uv, 4.0) * 0.06 + soft(uv, 5.0) * vec3(0.07, 0.055, 0.045);
  // The eye closes down for the flash.
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= pow(max(lum, 1e-4) / 0.35, 0.16);
  o = vec4(ouFilmAces(c, 0.72 * uDim, gl_FragCoord.xy), 1.0);
}`;

// The light over white, small, for the glow round the fire. Its mips are the blur.
const bright = head => /* glsl */`${head}
uniform sampler2D uSmoke, uBits;
uniform vec2 uRes;
out vec4 o;
void main() {
  vec3 c = texture(uSmoke, gl_FragCoord.xy / uRes).rgb + texture(uBits, gl_FragCoord.xy / uRes).rgb * 0.8;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(min(c, vec3(9.0)) * smoothstep(0.9, 2.4, l), 1.0);
}`;

// One flying piece: a short streak from where it was to where it is, in pixels.
const SPARK_VS = /* glsl */`
precision highp float;
in vec3 position;
in vec4 aSeg, aCol;
in float aSize;
uniform vec2 uRes;
out vec2 vAt;
flat out vec2 vLong;
flat out vec4 vCol;
void main() {
  vec2 d = aSeg.xy - aSeg.zw;
  float l = length(d), pad = aSize + 1.5;
  vec2 x = l > 1e-3 ? d / l : vec2(1.0, 0.0), y = vec2(-x.y, x.x);
  vAt = vec2(mix(-pad, l + pad, position.x), (position.y * 2.0 - 1.0) * pad);
  vLong = vec2(l, aSize);
  vCol = aCol;
  gl_Position = vec4((aSeg.zw + x * vAt.x + y * vAt.y) / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;
const SPARK_FS = /* glsl */`
precision highp float;
in vec2 vAt;
flat in vec2 vLong;
flat in vec4 vCol;
out vec4 o;
void main() {
  float w = clamp(vAt.x / max(vLong.x, 1e-3), 0.0, 1.0), on = smoothstep(vLong.y + 1.2, vLong.y * 0.3, length(vec2(vAt.x - w * vLong.x, vAt.y)));
  // A burning piece trails off; a solid one does not.
  o = vec4(vCol.rgb * on * (vCol.a > 0.0 ? 1.0 : 0.25 + 0.75 * w), vCol.a * on);
}`;
/** The most pieces that one frame draws. */
const SPARKS = 1600;

/**
 * Builds the Explosion card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} canvas
 * @param {{ view(v: Record<string, number>): void }} ctx
 */
export async function make(canvas, ctx) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const fine = quality() === 'high' ? 1 : 0, G = GRIDS[fine];
  const ex = createExplosion(THREE, renderer, { cells: [G.across, G.up, G.across], tiles: G.tiles, cell: WIDE / G.across, unit: UNIT, steps: G.steps, noise: 96, boxMin: [-WIDE / 2, 0, -WIDE / 2] });
  const clock = shotClock(ex);
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(0, TALL * 0.365, 0), basis = new THREE.Matrix4();
  const view = { uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye }, uBasis: { value: new THREE.Matrix3() }, uTan: { value: Math.tan(HALF) } };
  const V3 = () => ({ value: new THREE.Vector3() });
  const rt = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const smoke = rt(), mirror = rt(), glow = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: ex.fluid.vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const size = new THREE.Vector2(1, 1), mirrorSize = new THREE.Vector2(1, 1), at = { value: size }, flip = { value: 0 }, steps = ex.uniforms.uExSteps;
  const cone = { value: 0 }, coneK = { value: 1 }, metre = { value: 1 }, wreck = { value: new THREE.Vector4() };
  const lampsU = { uLampP: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uLampC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uLamps: { value: 0 } };
  // Distances run past a half float, so the still part takes full floats.
  const ground = new THREE.WebGLRenderTarget(2, 2, { count: 3, type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mMarch = raw(march(ex.head), { ...ex.uniforms, ...ex.fan, ...lampsU, ...view, uRes: at, uFlip: flip, uStillA: { value: ground.textures[0] } });
  const bitsRt = rt(), sparkRes = { value: view.uRes.value };
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 2, 1, 3]);
  const [aSeg, aCol, aSize] = [4, 4, 1].map(n => new THREE.InstancedBufferAttribute(new Float32Array(SPARKS * n), n).setUsage(THREE.DynamicDrawUsage));
  quad.setAttribute('aSeg', aSeg); quad.setAttribute('aCol', aCol); quad.setAttribute('aSize', aSize);
  const mSpark = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SPARK_VS, fragmentShader: SPARK_FS, uniforms: { uRes: sparkRes }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const sparks = new THREE.Mesh(quad, mSpark), sparkScene = new THREE.Scene(), noCam = new THREE.Camera();
  sparks.frustumCulled = false; sparkScene.add(sparks); renderer.setClearColor(0x000000, 0);
  const soil = { value: 0 }, airK = { value: new THREE.Vector3(1, 1, 1) };
  const S = {
    ...view, uCone: cone, uConeK: coneK, uSoil: soil, uAirK: airK, uBits: { value: bitsRt.texture }, uInk: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uExDye: ex.uniforms.uExDye, ...ex.shock, uMetre: metre, uStillA: { value: ground.textures[0] }, uStillB: { value: ground.textures[1] }, uStillC: { value: ground.textures[2] },
    uFrontal: { value: 0 }, uSmoke: { value: smoke.texture }, uMirror: { value: mirror.texture }, uGlow: { value: glow.texture }, uScar: { value: new THREE.Vector2() }, uFlash: V3(), uDim: { value: 1 }, uSea: { value: 0 }, uTime: { value: 0 }, uPhys: { value: 0 },
    uTop: V3(), uFoot: V3(), uSun: V3(), uSunD: V3(), uSky: V3(), uFireAt: V3(), uFire: V3(),
  };
  const sky = makeSkyBakeGL(THREE, renderer);
  Object.assign(S, sky.u);
  const mBright = raw(bright(ex.head), { uSmoke: { value: smoke.texture }, uBits: { value: bitsRt.texture }, uRes: { value: new THREE.Vector2(1, 1) } });
  const mStill = raw(scenery(ex.head), { ...view, ...sky.u, uSoil: soil, uAirK: airK, uCone: cone, uConeK: coneK, uMetre: metre, uWreck: wreck, uTop: S.uTop, uFoot: S.uFoot, uSun: S.uSun, uSunD: S.uSunD, uSky: S.uSky, uSea: S.uSea, uPhys: S.uPhys });
  const mShow = raw(show(ex.head), S), mPart = raw(part(ex.head), { ...view, uExDye: ex.uniforms.uExDye, uPart: { value: 0 } });

  let v = { kind: 'eruption', power: 0.7, yaw: 25, pitch: 3, zoom: 1, light: 1, rate: 1, wind: 0.1, show: 0, go: 0, goes: 0, version: 2 }, calm = 1;
  let lit = '';
  /** Bakes the sky for the picked time of day, and takes the sun's and the sky's light from the same air. */
  const light = () => {
    lit = `${v.light},${soil.value}`;
    const el = (SUNS[Math.round(v.light)] ?? -90) * Math.PI / 180, day = el > 0;
    // By day the sun stands over the left shoulder; at dusk it is ahead on the left, so the cloud has a lit rim.
    const [x, z] = el < 0.2 ? [-0.93, -0.37] : [-0.84, 0.54];
    S.uSunD.value.set(Math.cos(el) * x, Math.sin(el), Math.cos(el) * z);
    if (day) {
      const dir = S.uSunD.value.toArray(), air = { haze: 1 / 90, hazeKm: 1.1, smoke: el < 0.2 ? 0.14 : 0.03 }, a = atmosphereFor(dir, [0, -1, 0], { multi: true, eyeKm: 0.3 });
      sky.render({ dir, eyeKm: 0.3, ...air });
      const dim = hazeSun(dir[1], air.haze, air.hazeKm), red = smokeSun(dir[1], air.smoke);
      S.uPhys.value = a.exposure;
      S.uSun.value.set(...a.sunLight.map((x, i) => x * a.exposure * 0.19 * dim * red[i]));
      S.uSky.value.set(...a.ambient.map(x => x * a.exposure * 1.05));
    } else {
      S.uPhys.value = 0;
      S.uSun.value.set(0, 0, 0); S.uSky.value.set(...NIGHT.sky); S.uTop.value.set(...NIGHT.top); S.uFoot.value.set(...NIGHT.foot);
    }
    if (soil.value === 2) {
      // No air: a black sky, a white sun and no light from above.
      S.uPhys.value = 0;
      S.uSunD.value.set(-0.86, 0.36, 0.36).normalize();
      S.uSun.value.set(2.5, 2.42, 2.3); S.uSky.value.setScalar(0.012); S.uTop.value.setScalar(0); S.uFoot.value.setScalar(0);
    } else if (soil.value === 3) {
      // The studio: a big soft light, and a white wall that has no corner.
      const k = [1, 0.55, 0.16][Math.round(v.light)] ?? 1;
      S.uPhys.value = 0;
      S.uSunD.value.set(-0.62, 0.66, 0.42).normalize();
      S.uSun.value.setScalar(0.8 * k); S.uSky.value.setScalar(0.42 * k); S.uTop.value.setScalar(0.92 * k); S.uFoot.value.setScalar(1.22 * k);
    }
    ex.uniforms.uExSky.value.copy(S.uSky.value).multiplyScalar(day ? 0.72 : 1); ex.uniforms.uExSun.value.copy(S.uSun.value).multiplyScalar(1.12); ex.uniforms.uExSunD.value.copy(S.uSunD.value);
  };
  const look = () => {
    // A stopped shot: the camera flies once round it.
    const h = ex.held, y = v.yaw * Math.PI / 180 + 2 * Math.PI * h * h * (3 - 2 * h), p = v.pitch * Math.PI / 180, d = FAR / v.zoom;
    eye.set(Math.sin(y) * Math.cos(p) * d, Math.max(60, 180 + Math.sin(p) * d), Math.cos(y) * Math.cos(p) * d);
    // A closer view of a small shot keeps the ground in the frame.
    aim.y = TALL * 0.365 / (PLACE[v.kind] > 1 || SOIL[v.kind] || BURSTS[v.kind] ? Math.max(1, v.zoom) : 1);
    if (v.kind === 'meteor') aim.y = 1850;
    view.uBasis.value.setFromMatrix4(basis.lookAt(eye, aim, new THREE.Vector3(0, 1, 0)));
    cone.value = PLACE[v.kind] ?? 0; coneK.value = v.kind === 'giant' ? 1 / SHOTS.giant.scale : 1;
    metre.value = SHOTS[v.kind].scale;
    S.uSea.value = SHOTS[v.kind].ground === 'sea' ? 1 : 0;
    soil.value = SOIL[v.kind] ?? 0;
    airK.value.set(soil.value > 1 ? 0 : Math.min(metre.value, 2.6), soil.value === 3 ? 0 : 1, soil.value > 1 ? 0 : 1);
    if (`${v.light},${soil.value}` !== lit) light();
    // Pale clay throws more light back up than the sea does.
    ex.uniforms.uExBounce.value.copy(S.uSun.value).multiplyScalar(Math.max(S.uSunD.value.y, 0) * (S.uSea.value ? 0.1 : soil.value === 2 ? 0 : 0.5)).addScaledVector(S.uSky.value, S.uSea.value ? 0.12 : 0.3);
    ex.wind.set(-30 * v.wind, -6 * v.wind);
  };
  let drawn = '';
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const flip3 = new THREE.Matrix3(), pt = new THREE.Vector3(), cover = [0, 0, 0];
  let count = 0, scrW = 1, scrH = 1, tanV = 1;
  const onScreen = p => { pt.set(p[0], p[1], p[2]).sub(eye).applyMatrix3(flip3); const k = scrH / 2 / (-pt.z * tanV); return [pt.x * k + scrW / 2, pt.y * k + scrH / 2]; };
  /** One piece from the point b to the point a. size is in pixels of a 900-pixel picture; cover 0 is light alone. */
  const put = (a, b, size, r, g, bl, cov = 0) => {
    if (count >= SPARKS) return;
    const [x, y] = onScreen(a), [x0, y0] = onScreen(b), n = count++;
    aSeg.setXYZW(n, x, y, x0, y0); aCol.setXYZW(n, r, g, bl, cov); aSize.setX(n, size * scrH / 900);
  };
  /** Burning pieces go from yellow to red. */
  const ember = (a, b, size, t, k) => { const y = Math.exp(-t * 1.2); put(a, b, size, k, k * (0.24 + 0.42 * y), k * (0.05 + 0.23 * y)); };
  const solid = (a, b, size, r, g, bl, cov = 0.94) => put(a, b, size, r * cover[0] * cov, g * cover[1] * cov, bl * cover[2] * cov, cov);
  /** A direction from two random numbers: any way round, between two heights. */
  const way = (i, lo, hi) => { const a = rnd(i, 1) * 6.2832, up = lo + (hi - lo) * rnd(i, 2); return [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)]; };
  const COLOURS = [[1, 0.16, 0.1], [0.15, 1, 0.28], [0.2, 0.42, 1], [1, 0.72, 0.18], [0.85, 0.2, 1], [0.95, 0.95, 1]];
  /** The kinds whose pieces need more than a throw from the middle. */
  const FLY = {
    // Shells burst at random in and over the smoke, each in one colour. At most three go off in a second.
    fireworks(t) {
      let lit = 0;
      for (let s = 0; s < 50; s++) {
        const from = 0.7 + s * 0.36 + 0.25 * rnd(s, 11) + s * s * 0.004, u = t - from;
        if (u < 0 || u > 3.4) continue;
        const c = [(rnd(s, 12) - 0.5) * 2700, 350 + 2500 * rnd(s, 13) ** 1.3, (rnd(s, 14) - 0.5) * 1100], hue = COLOURS[Math.floor(rnd(s, 15) * 6)], R = 300 + 420 * rnd(s, 16), n = 44;
        const at = (d, w) => { const k = R * (1 - Math.exp(-w * 2.3)); return [c[0] + d[0] * k, c[1] + d[1] * k - 42 * w * w, c[2] + d[2] * k]; };
        for (let i = 0; i < n; i++) {
          const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + s, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q], a0 = at(d, u), low = a0[1] < 0;
          if (low) continue;
          const k = Math.exp(-u * 1.05) * 4.2 * (u > 1.6 ? 0.6 + 0.8 * rnd(i + Math.floor(u * 14) * 7, s) : 1), white = Math.exp(-u * 5);
          put(a0, at(d, Math.max(0, u - 0.24)), 1.5, k * (hue[0] + white), k * (hue[1] + white), k * (hue[2] + white));
        }
        if (lit < 4 && u < 1.6) { const k = Math.exp(-u * 2.0) * 4.4; lampsU.uLampP.value[lit].set(...c, (R * 1.5) ** 2); lampsU.uLampC.value[lit].set(...hue).multiplyScalar(k); lit++; }
      }
      lampsU.uLamps.value = lit;
    },
    // Burning lumps of the tanks arc out, each on a rope of white smoke.
    rocket(t0) {
      const t = t0 - 2.4;
      if (t < 0 || t > 16) return;
      for (let i = 0; i < 17; i++) {
        const d = way(i, 0.45, 1.35), v0 = 420 + 460 * rnd(i, 3), drag = 0.16, at = u => { const k = v0 * (1 - Math.exp(-u * drag)) / drag; return [d[0] * k, 480 + d[1] * k - 21 * u * u, d[2] * k]; }, end = 2.6 + 3 * rnd(i, 4), GAP = 0.16;
        for (let j = 26; j >= 0; j--) {
          const born = (Math.floor(t / GAP) - j) * GAP;
          if (born < 0.05 || born > end) continue;
          const old = t - born, a = at(Math.min(t, born + GAP)), b = at(born), rise = 14 * old;
          if (b[1] < 0) continue;
          a[1] += rise; b[1] += rise;
          const c = 0.62 * Math.exp(-old * 0.34) * Math.min(1, 2.2 - 1.9 * born / end);
          if (c > 0.02) solid(a, b, 2.2 + 5.2 * Math.sqrt(old), 1.9, 1.85, 1.8, Math.min(c, 0.8));
        }
        if (t < end + 1) { const a = at(t); if (a[1] > 0) ember(a, at(Math.max(0, t - 0.1)), 2.6, t * 0.5, 7 * Math.exp(-t * 0.4)); }
      }
    },
    meteor(t) {
      const b = blastAt('meteor', t, v.power), a = [b.shift[0] * UNIT, b.height * UNIT, 0];
      if (t < 3.6) { const k = 3 + 9 * (t / 3.6) ** 2; put(a, [a[0] + 260, a[1] + 340, 0], 2.4 + 2.2 * t / 3.6, k, k * 0.86, k * 0.66); }
      const u = t - 3.6;
      if (u > 0 && u < 6) for (let i = 0; i < 46; i++) {
        const q = way(i, -0.6, 0.5), v0 = 90 + 420 * rnd(i, 3), at = w => { const k = (1 - Math.exp(-w * 0.8)) / 0.8; return [280 + (q[0] * v0 - 330) * k, 36 * UNIT + (q[1] * v0 - 260) * k - 9 * w * w, q[2] * v0 * k]; };
        ember(at(u), at(Math.max(0, u - 0.3)), 0.9 + 0.8 * rnd(i, 4), u, 3.4 * Math.exp(-u * (0.7 + rnd(i, 5))));
      }
    },
    // Molten rock goes up on long arcs and rains down round the hole.
    asteroid(t0) {
      if (t0 < 1.2) { const b = blastAt('asteroid', t0, v.power), a = [b.shift[0] * UNIT, b.height * UNIT, 0]; put(a, [a[0] + 420, a[1] + 1500, 0], 5, 13, 11, 8.4); return; }
      const t = t0 - 1.2;
      if (t > 34) return;
      for (let i = 0; i < 620; i++) {
        const d = way(i, 0.62, 1.28), v0 = (110 + 260 * rnd(i, 3) ** 1.6) * (0.75 + 0.4 * v.power), at = u => [d[0] * v0 * u + d[0] * 300, 60 + d[1] * v0 * u - 2.4 * u * u, d[2] * v0 * u + d[2] * 300], a = at(t);
        if (a[1] < 0) continue;
        ember(a, at(Math.max(0, t - 0.4)), 0.75 + 1.15 * rnd(i, 4) ** 2, t * 0.12, 3.2 * Math.exp(-t * (0.05 + 0.1 * rnd(i, 5))));
      }
    },
    // Rocks in perfect arcs: no air slows them.
    moon(t) {
      const grey = 0.55;
      for (let i = 0; i < 120; i++) {
        const d = way(i, 0.6, 1.1), v0 = 70 + 190 * rnd(i, 3), at = u => [d[0] * v0 * u, 10 + d[1] * v0 * u - 3 * u * u, d[2] * v0 * u], a = at(t);
        if (a[1] > 0) solid(a, at(Math.max(0, t - 0.08)), 0.8 + 1.1 * rnd(i, 4) ** 3, grey, grey, grey);
      }
    },
    implosion(t) {
      // Straw, boards and stones slide in along the ground and rise into the knot.
      if (t < 5.2) for (let i = 0; i < 260; i++) {
        const d = way(i, 0, 0), from = 0.3 + 1.4 * rnd(i, 3), to = from + 1.6 + 1.2 * rnd(i, 4), R = 500 + 1900 * rnd(i, 5), at = u => { const k = Math.min(1, Math.max(0, (u - from) / (to - from))) ** 2.6, w = 0.9 * k * k; return [(d[0] * Math.cos(w) - d[2] * Math.sin(w)) * R * (1 - k), 12 + 410 * k * k, (d[2] * Math.cos(w) + d[0] * Math.sin(w)) * R * (1 - k)]; };
        if (t < from || t > to) continue;
        solid(at(t), at(t - 0.05), 0.8 + 1.2 * rnd(i, 6), 0.32, 0.26, 0.2);
      }
      throwOut(t);
    },
    paint(t) {
      for (let i = 0; i < 420; i++) {
        const d = way(i, 0.05, 1.35), v0 = 420 + 900 * rnd(i, 3), at = u => { const k = v0 * (1 - Math.exp(-u * 0.35)) / 0.35; return [d[0] * k, 380 + d[1] * k - 95 * u * u, d[2] * k]; }, a = at(t);
        if (a[1] < 0) continue;
        const ink = S.uInk.value[i % 3];
        solid(a, at(Math.max(0, t - 0.07)), 1 + 2.4 * rnd(i, 4) ** 2, ink.x * 1.5, ink.y * 1.5, ink.z * 1.5, 1);
      }
    },
  };
  /** Pieces thrown from the middle, or off the quarry's face: BITS has the numbers. */
  function throwOut(age, many = 34) {
    const [push = 0, drop = 0, from = 0, hot = 0] = BITS[v.kind] ?? [], t = age - from, k = push * (0.7 + 0.5 * v.power), row = v.kind === 'quarry', up0 = v.kind === 'eruption';
    if (!push || t <= 0 || t > 11) return;
    const fy = up0 ? CONE : row ? 330 : 150, fz = row ? -280 : 0;
    for (let i = 0; i < many; i++) {
      const d = way(i, 0.35, 1.3), v0 = (330 + 620 * rnd(i, 3)) * k, fade = 0.35 + 0.8 * rnd(i, 6);
      // In the quarry a piece leaves when its own hole fires.
      const along = fade / 0.4 - 1.875, u = row ? t - (along + 1) * 1.35 : t;
      if (u <= 0) continue;
      const at = w => {
        const q = v0 * w * Math.exp(-w * 0.12), p = [d[0] * q + (v.kind === 'grain' ? -1260 : 0), d[1] * q, d[2] * q];
        // Rock comes off the whole face, forward and not far up.
        if (row) { p[0] = p[0] * 0.35 + along * 1000; p[1] *= 0.8; p[2] = Math.abs(p[2]) * 0.9; }
        return [p[0], p[1] + fy - drop * w * w, p[2] + fz];
      }, a = at(u);
      if (a[1] < (up0 ? CONE * Math.max(0, 1 - Math.hypot(a[0], a[2]) / FOOT) ** 1.75 : 0)) continue;
      const b = at(Math.max(0, u - (row ? 0.05 : 0.16))), size = 0.9 + 1.1 * rnd(i, 4);
      if (rnd(i, 5) > hot) solid(a, row ? b : at(Math.max(0, u - 0.05)), size * (row ? 1.6 : 1), 0.2, 0.16, 0.12); else ember(a, b, size, t, Math.exp(-t * fade) * 3.2);
    }
  }
  /** Puts the flying pieces on the screen, in a picture of their own. */
  const fly = () => {
    count = 0; lampsU.uLamps.value = 0;
    flip3.copy(view.uBasis.value).transpose();
    scrW = view.uRes.value.x; scrH = view.uRes.value.y; tanV = view.uTan.value;
    const { uSky: a, uSun: b } = S; cover[0] = a.value.x + b.value.x * 0.5; cover[1] = a.value.y + b.value.y * 0.5; cover[2] = a.value.z + b.value.z * 0.5;
    if (ex.age >= 0) { if (FLY[v.kind]) FLY[v.kind](ex.age); else throwOut(ex.age, v.kind === 'frozen' ? 170 : v.kind === 'grain' ? 90 : 34); }
    quad.instanceCount = count;
    for (const [q, n] of [[aSeg, 4], [aCol, 4], [aSize, 1]]) { q.clearUpdateRanges(); q.addUpdateRange(0, count * n); q.needsUpdate = count > 0; }
    renderer.setRenderTarget(bitsRt); renderer.clear();
    if (count) renderer.render(sparkScene, noCam);
    S.uFrontal.value = { quarry: 1, moon: 0.7, paint: 0.75, frozen: 0.5, fireworks: 0.55, rocket: 0.6, asteroid: 0.6, implosion: 0.6, meteor: 0.8 }[v.kind] ?? 0;
  };
  const draw = () => {
    if (v.show > 0) { mPart.uniforms.uPart.value = v.show; ex.fluid.pass(mPart, null); return; }
    const { at: fire, heat, flash } = ex.light;
    S.uFireAt.value.set(fire[0], Math.max(fire[1], 60), fire[2]);
    S.uFire.value.set(1, 0.42, 0.14).multiplyScalar(heat * 1.5);
    S.uFlash.value.set(1, 0.84, 0.62).multiplyScalar(flash * 5 * calm);
    fly();
    const [scar = 0, dark = 0, breaks = 0] = SCAR[v.kind] ?? [], age = Math.max(0, clock.age - (VENTS.has(v.kind) || BURSTS[v.kind] ? 0 : blastAt(v.kind, 0, 0.5).start));
    S.uScar.value.set(scar * (0.8 + 0.3 * v.power), dark * Math.min(1, age / 0.6));
    if (v.kind === 'paint') { const u = ex.uniforms; S.uInk.value[0].copy(u.uExTint.value); S.uInk.value[1].copy(u.uExDust.value); S.uInk.value[2].copy(u.uExThird.value); }
    if (ex.held > 0 && ex.held <= 1) look();
    wreck.value.set(breaks ? Math.min(700, Math.round(ex.shock.uExFront.value.w * metre.value / 3) * 3) * (age > 0 && ex.shock.uExFrontK.value.x > 0 || age > 3 ? 1 : 0) : 0, breaks * (0.7 + 0.45 * v.power), v.kind === 'quarry' ? Math.round(Math.min(120, -55 + age * 32)) : v.kind === 'grain' ? 65 - 14.6 * Math.min(8, Math.max(0, Math.floor((ex.age + 0.4) / 0.45))) : 0, v.kind === 'quarry' ? Math.round(Math.min(1, Math.max(0, (age - 0.6) / 4)) * 60) / 60 : v.kind === 'grain' && age > 0.1 ? 1 : 0);
    S.uDim.value = 1 / (1 + 1.6 * flash * calm);
    const now = [soil.value, ...wreck.value, ...eye, v.zoom, v.light, v.kind, ...view.uRes.value].join();
    if (now !== drawn) { drawn = now; ex.fluid.pass(mStill, ground); }
    at.value = size; flip.value = 0; steps.value = G.steps;
    ex.fluid.pass(mMarch, smoke);
    if (S.uSea.value) {
      at.value = mirrorSize; flip.value = 1; steps.value = 40;
      ex.fluid.pass(mMarch, mirror);
    }
    ex.fluid.pass(mBright, glow);
    ex.fluid.pass(mShow, null);
  };
  const fire = () => { look(); clock.fire(v, VENTS.has(v.kind) ? (CONE - 190) * coneK.value : 0); };
  const step = dt => { if (clock.age < 0 || clock.age > (AGAIN[v.kind] ?? 32)) fire(); S.uTime.value += dt; clock.tick(dt); };
  // ?dev hands the gas to a test script.
  if (new URLSearchParams(location.search).has('dev')) globalThis.__explosion = { ex, step, draw, marches: [mMarch, mShow] };

  const sizes = () => {
    size.copy(view.uRes.value).multiplyScalar(SHARP[D.rung] * (fine ? 1.2 : 1)).ceil();
    smoke.setSize(size.x, size.y);
  };
  const D = detail({ steps: 3, settle: 2, onChange: () => sizes() });
  let raf = 0, playing = false, shown = false, last = 0, target = 0, told = 0, frames = 0;
  /** Tells the panel the shot's age, the shock front and the frame rate, twice a second. */
  const tell = now => {
    frames++;
    if ((playing || target > 0) && now - told < 500) return;
    ctx.read?.({ age: clock.age, front: ex.shock.uExFrontK.value.x > 0.002 ? ex.shock.uExFront.value.w * SHOTS[v.kind].scale : 0, fps: Math.min(999, Math.round(frames * 1000 / (now - told))) });
    told = now; frames = 0;
  };
  const run = now => {
    raf = 0;
    if (!(playing || target > 0) || !shown || document.hidden) return;
    // A jump runs the gas fast, in coarse steps, until the picked moment.
    if (target > 0) {
      for (let i = 0; i < 6 && clock.age < target; i++) clock.step(Math.min(1 / 15, Math.max(0.01, target - clock.age)));
      if (clock.age >= target) target = 0;
      draw(); tell(now);
      last = now;
      raf = requestAnimationFrame(run);
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dt > 0) step(dt * v.rate);
    draw();
    D.frame(dt); tell(now);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && (playing || target > 0) && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.4 + 540) % 360) - 180, pitch = Math.max(0, Math.min(60, v.pitch + e.movementY * 0.25));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    look();
    if (shown && !playing) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  // Reduced motion dims the flash.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = () => { calm = still.matches ? 0.2 : 1; };
  still.addEventListener('change', ease); ease();
  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The smoke draws smaller (SHARP). */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(view.uRes.value);
      mirrorSize.copy(view.uRes.value).multiplyScalar(0.25).ceil();
      sizes();
      mirror.setSize(mirrorSize.x, mirrorSize.y); ground.setSize(view.uRes.value.x, view.uRes.value.y); bitsRt.setSize(view.uRes.value.x, view.uRes.value.y); drawn = '';
      const g = mBright.uniforms.uRes.value.copy(view.uRes.value).multiplyScalar(0.25).ceil();
      glow.setSize(g.x, g.y);
      if (shown) draw();
    },
    set(next) {
      const was = v;
      v = { ...v, ...next };
      clock.set(v);
      look();
      if (v.goes !== was.goes) { fire(); target = v.go; kick(); }
      else if (v.kind !== was.kind || v.power !== was.power || v.version !== was.version) { target = 0; fire(); }
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) { if (clock.age < 0) fire(); clock.step(STEP); } draw(); },
    /** One step on, while paused. */
    step() { step(STEP); draw(); told = 0; tell(performance.now()); },
    /** Sets the shot off again. */
    again() { target = 0; fire(); draw(); },
    clear() { this.again(); },
    dispose() {
      document.removeEventListener('visibilitychange', kick);
      still.removeEventListener('change', ease);
      ex.dispose(); smoke.dispose(); mirror.dispose(); glow.dispose(); ground.dispose(); bitsRt.dispose(); quad.dispose(); mSpark.dispose(); mStill.dispose(); mBright.dispose(); mMarch.dispose(); mShow.dispose(); mPart.dispose(); sky.dispose(); renderer.dispose();
    },
  };
}
