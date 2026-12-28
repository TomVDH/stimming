// Krakatoa: how the front half of the mountain goes. Four blocks, each parted by the scar; the lowest goes first and pulls the next.
// The new ground lies under them from the start: a slab is the rock between the two grounds, and it rides down on the new one.
import { SCAR, GRID } from './land.js';

const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** When each block lets go, in seconds, from the lowest to the summit; the great blast; and when all of it lies still. */
export const LETS_GO = [3.5, 6.5, 9.5, 12.5], GREAT = 7, STILL = 60;
/** The fastest that rock slides here, in m/s. Real slides of this size passed 70. */
export const FAST = 80;

/** How far a block has slid, in metres, secs after it let go: it gathers speed for some ten seconds. */
export const slid = secs => (secs <= 0 ? 0 : FAST * (secs - 6 * (1 - Math.exp(-secs / 6))));
/** The slide t seconds after the break: each block's way, the front of the rubble down the scar, and the dust. */
export function slideAt(t) {
  const way = LETS_GO.map(at => slid(t - at)), front = 1500 + way[0] * 1.15;
  return {
    way, front: Math.min(front, 6200),
    // The ash cloud (ashcloud.js) comes through the dust and takes its place.
    // The dust: its front and its back down the scar, its height, and how thick it is.
    dust: { front: Math.min(front + 250, 5900), back: 500 - 700 * ease(8, 22, t) + 1700 * ease(34, 90, t), high: 60 + 210 * ease(4, 14, t) + 400 * ease(14, 38, t), thick: ease(3, 7.5, t) * (1 - ease(34, 84, t)) },
    // How hard the ground shakes and rumbles.
    rumble: ease(0.5, 5, t) * (1 - ease(20, 42, t)),
  };
}

const f = n => n.toFixed(5);
/** The ground while it slides. The host has uCut, uGrid and uBroken; aFall is the change from the old ground. */
export const SLIDE_GLSL = /* glsl */`
// Each block's way in metres; then 1 while the slide runs, and the front of the rubble.
uniform vec4 uWay;
uniform vec2 uSlide;
const vec2 DOWN = vec2(${f(Math.cos(SCAR))}, ${f(Math.sin(SCAR))});
float slH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float slN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(slH(i), slH(i + vec2(1, 0)), f.x), mix(slH(i + vec2(0, 1)), slH(i + vec2(1, 1)), f.x), f.y); }
// Which block holds a place: 0 is the lowest. A sum of its number and the side of the scar.
float slBlock(vec2 p) {
  float s = dot(p, DOWN) + 260.0 * (slN(p / 240.0) - 0.5) + 80.0 * (slN(p / 70.0 + 5.0) - 0.5);
  return s > 1050.0 ? 0.0 : s > 520.0 ? 1.0 : s > 20.0 ? 2.0 : 3.0;
}
float slSide(vec2 p) { float s = dot(p, DOWN); return dot(p, vec2(-DOWN.y, DOWN.x)) + 170.0 * (slN(vec2(s / 300.0, 3.0)) - 0.5) > 0.0 ? 1.0 : -1.0; }
float slThick(vec2 p) { return max(0.0, -textureLod(uCut, (p - uGrid.xy) / uGrid.zw + 0.5 / vec2(textureSize(uCut, 0)), 0.0).x); }
// How far the ground stands from the old one; rest gets the metres of old rock that still lie on the new ground.
float slideBy(vec3 at, float fall, out float rest) {
  rest = 0.0;
  if (uBroken <= 0.0) return 0.0;
  if (uSlide.x <= 0.0) return fall;
  float s = dot(at.xz, DOWN), grown = smoothstep(uSlide.y, uSlide.y - 700.0, s);
  float low = fall < 0.0 ? fall : fall * grown;
  if (s < -1100.0 || s > 5200.0 || abs(dot(at.xz, vec2(-DOWN.y, DOWN.x))) > 2200.0) return low;
  for (int k = 0; k < 4; k++) {
    float way = uWay[k];
    if (way > 2600.0) continue;
    for (int j = 0; j < 2; j++) {
      // The halves lean away from each other as they go.
      float side = j == 0 ? 1.0 : -1.0, turn = side * min(0.16, way * 0.0006);
      vec2 dir = DOWN + vec2(-DOWN.y, DOWN.x) * turn, from = at.xz - dir * way;
      if (slBlock(from) != float(k) || slSide(from) != side) continue;
      // A slab breaks up on its way: it thins, and its top goes rough.
      float broke = smoothstep(60.0, 900.0, way), t = slThick(from);
      rest += t * (1.0 - smoothstep(700.0, 2500.0, way)) * mix(1.0, 0.25 + 0.75 * slN(from / 110.0), broke);
    }
  }
  return low + rest;
}
`;
/** The grid of broken.bin, for uGrid. */
export const SLIDE_GRID = [GRID.x0, GRID.z0, GRID.w * GRID.dx, GRID.h * GRID.dx];

/** The dust over the slide, for the clouds' march. The host has uVol and exGround(). */
export const DUST_GLSL = /* glsl */`
// Its front and back down the scar and its height in metres, then how thick it is.
uniform vec4 uBank;
float bank(vec3 p) {
  vec2 d = vec2(${f(Math.cos(SCAR))}, ${f(Math.sin(SCAR))});
  float s = dot(p.xz, d), q = dot(p.xz, vec2(-d.y, d.x)) - 0.12 * max(0.0, s - 700.0);
  float along = min(uBank.x - s, s - uBank.y), side = 640.0 + 0.4 * max(0.0, s) - abs(q);
  if (min(along, side) < -600.0) return -0.6;
  // Heaps of dust, tallest a little behind the front.
  float heap = texture(uVol, vec3(p.xz / 2300.0, 0.71)).b, nose = 0.55 + 0.45 * smoothstep(1800.0, 300.0, uBank.x - s);
  float top = uBank.z * (0.35 + 1.15 * heap) * nose * smoothstep(-80.0, 520.0, along) * smoothstep(-80.0, 380.0, side);
  return min(top - (p.y - exGround(p.xz)), min(along, side) * 0.7 + 60.0) / 1000.0 - (1.0 - uBank.w) * 0.85;
}
`;
