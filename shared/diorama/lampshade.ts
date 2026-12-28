// Shadows of people and vehicles from the street lamps, by rays. screen.ts draws them into its half-size picture.
// Each point looks at the two lamps that light it most. The lamps' whole light there comes from soft.ts.
import { DataTexture, FloatType, NearestFilter, RedFormat, RGBAFormat, UnsignedByteType, Vector2 } from 'three';
import type { Boxes } from '../vehicles/trace.js';
import type { Folk } from './folk.js';
import { CELLS, makeLampMap, REACH, SLOTS } from './lampmap.js';
import type { LampMap } from './lampmap.js';
import { LAMPSHADE_FX } from './lampshade-fx.js';
import type { Soft } from './soft.js';

/** The rays go out while a pixel at the block's top is smaller than this, in metres. */
export const LAMPFINE = 0.14;
// The rays from one point over a lamp's face.
const RAYS = 8;
/** GLSL after TRACE, FOLK_GLSL, field() and the lamps' grid: lampOpen(), how much of the lamps' light gets past the people and the vehicles to p, on the side that n faces.
 * own is true on a vehicle, which casts nothing on itself. turn spreads the rays of neighbour points, from 0 to 1. */
export const LAMPSHADE_GLSL = /* glsl */`
uniform highp sampler2D uLampList, uLampCars, uLampFolk;
uniform vec2 uLampLo;
uniform float uLampSize, uLampStrong;
// The big parts of the block between p and a lamp.
bool lampSeen(vec3 p, vec3 l, float far) {
  float t = 0.3;
  for (int i = 0; i < 24 && t < far - 0.5; i++) {
    float h = field(p + l * t);
    if (h < 0.04) return false;
    t += max(h, 0.25);
  }
  return true;
}
// The share of a lamp's face that the vehicles over cell c leave open.
float lampCars(vec3 p, vec3 l, float far, ivec2 c, bool own, float turn) {
  vec3 X = normalize(abs(l.y) > 0.999 ? vec3(1.0, 0.0, 0.0) : vec3(l.z, 0.0, -l.x)), Y = cross(l, X);
  int mask = 0;
  for (int i = 0; i < ${SLOTS.car} && mask != ${(1 << RAYS) - 1}; i++) {
    int id = int(texelFetch(uLampCars, ivec2(c.x * ${SLOTS.car} + i, c.y), 0).r * 255.0 + 0.5) - 1;
    if (id < 0) break;
    vec3 o = p, v = l;
    vec4 way;
    triLocal(id, o, v, way);
    if (own && all(greaterThan(o, texelFetch(uCopies, ivec2(4, id), 0).xyz - 0.06)) && all(lessThan(o, texelFetch(uCopies, ivec2(5, id), 0).xyz + 0.06))) continue;
    vec3 r = 1.0 / mix(v, vec3(1e-7), lessThan(abs(v), vec3(1e-7))), q = (texelFetch(uCopies, ivec2(4, id), 0).xyz - 0.3 - o) * r, g = (texelFetch(uCopies, ivec2(5, id), 0).xyz + 0.3 - o) * r, s = min(q, g), e = max(q, g);
    if (max(max(s.x, s.y), max(s.z, 0.0)) > min(min(e.x, e.y), min(e.z, far))) continue;
    vec3 A = vec3(dot(X.xz, way.xy), X.y, dot(X.xz, vec2(-way.y, way.x))), B = vec3(dot(Y.xz, way.xy), Y.y, dot(Y.xz, vec2(-way.y, way.x)));
    int end = int(texelFetch(uCopies, ivec2(2, id), 0).w);
    for (int k = 0; k < ${RAYS}; k++) if ((mask & (1 << k)) == 0) {
      float h = float(k) * 2.399963 + turn * 6.2832, w = sqrt((float(k) + 0.5) / ${RAYS}.0) * 0.5 * uLampSize / far, t = far - 0.3;
      if (triRay(o, v + (A * cos(h) + B * sin(h)) * w, int(way.z), end, true, t) >= 0) mask |= 1 << k;
    }
  }
  float shut = 0.0;
  for (int k = 0; k < ${RAYS}; k++) shut += float((mask >> k) & 1);
  return 1.0 - shut / ${RAYS}.0;
}
// The same for the people over cell c.
float lampFolk(vec3 p, vec3 l, float far, ivec2 c) {
  vec3 side = normalize(vec3(l.z, 0.0, -l.x) + vec3(1e-5, 0.0, 0.0));
  float open = 1.0;
  for (int i = 0; i < ${SLOTS.folk}; i++) {
    ivec2 at = ivec2((c.x * ${SLOTS.folk} + i) * 2, c.y);
    int n = int(texelFetch(uLampFolk, at, 0).r * 255.0 + 0.5) + 256 * int(texelFetch(uLampFolk, at + ivec2(1, 0), 0).r * 255.0 + 0.5) - 1;
    if (n < 0) break;
    open = min(open, folkOne(n, p, l, side, 0.5 * uLampSize / far, far));
  }
  return open;
}
float lampOpen(vec3 p, vec3 n, bool own, float turn) {
  vec2 at = p.xz - uLampLo;
  ivec2 b = ivec2(floor(at / ${CELLS.lamp}.0)), c = ivec2(floor(at / ${CELLS.car}.0)), e = ivec2(floor(at / ${CELLS.folk}.0)), size = textureSize(uLampList, 0);
  if (b.x < 0 || b.y < 0 || b.x * ${SLOTS.lamp} >= size.x || b.y >= size.y) return 1.0;
  bool cars = texelFetch(uLampCars, ivec2(c.x * ${SLOTS.car}, c.y), 0).r > 0.0, folk = texelFetch(uLampFolk, ivec2(e.x * ${SLOTS.folk * 2}, e.y), 0).r + texelFetch(uLampFolk, ivec2(e.x * ${SLOTS.folk * 2} + 1, e.y), 0).r > 0.0;
  // No caster reaches most of the ground, so most points stop here.
  if (!cars && !folk) return 1.0;
  vec4 grid = gridAt(p + n * 0.6, 1.0);
  float all = grid.x + dot(grid.yzw, n);
  if (all < 0.004) return 1.0;
  // The two strongest lamps, and the light of the third.
  vec4 one = vec4(0.0), two = vec4(0.0);
  float third = 0.0;
  for (int i = 0; i < ${SLOTS.lamp}; i++) {
    vec4 s = texelFetch(uLampList, ivec2(b.x * ${SLOTS.lamp} + i, b.y), 0);
    if (s.w <= 0.0) break;
    vec3 l = s.xyz - p;
    float d = length(l);
    if (l.y < 0.3) continue;
    // The light as soft.ts adds it up.
    float k = s.w * LAMP_POWER / (d * d + 0.6) * smoothstep(0.0, 0.45, l.y / d) * max(0.25 + 0.5 * dot(l, n) / d, 0.0) * (1.0 - smoothstep(${(REACH * 0.7).toFixed(1)}, ${REACH.toFixed(1)}, length(l.xz)));
    if (k > one.w) { third = two.w; two = one; one = vec4(s.xyz, k); } else if (k > two.w) { third = two.w; two = vec4(s.xyz, k); } else third = max(third, k);
  }
  float dark = 0.0;
  for (int i = 0; i < 2; i++) {
    vec4 s = i == 0 ? one : two;
    // A lamp fades out before the next one takes its place.
    float share = min(s.w / all, 1.0) * smoothstep(0.0, 0.3, 1.0 - third / max(s.w, 1e-5));
    if (share < 0.02) continue;
    vec3 l = s.xyz - p;
    float far = length(l), open = 1.0;
    l /= far;
    if (cars) open = lampCars(p, l, far, c, own, turn);
    if (folk && open > 0.0) open *= lampFolk(p, l, far, e);
    if (open < 0.99 && lampSeen(p + n * 0.3, l, far)) dark += share * (1.0 - open);
  }
  return max(1.0 - dark * uLampStrong, 0.0);
}
`;
const table = (t: DataTexture) => { t.minFilter = t.magFilter = NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
/** Makes the tables of the lamps, the vehicles and the people. values holds the knobs of LAMPSHADE_FX. */
export function makeLampShade({ soft, folk, boxes, values = { ...LAMPSHADE_FX.defaults } }: { soft: Pick<Soft, 'room' | 'spots' | 'power'>; folk: Folk; boxes: Boxes; values?: Record<string, number> }) {
  const uniforms = { uLampList: { value: null as DataTexture | null }, uLampCars: { value: null as DataTexture | null }, uLampFolk: { value: null as DataTexture | null }, uLampLo: { value: new Vector2() }, uLampSize: { value: 0 }, uLampStrong: { value: 0 } };
  let map: LampMap | null = null;
  /** Reads the lamps, once the block stands. True when there are some. */
  function build(): boolean {
    const spots = soft.spots(), { low, wide } = soft.room;
    if (!spots.length) return false;
    map = makeLampMap([low[0], low[2]], [wide[0], wide[2]], spots);
    const { lamp, car, folk: who } = map.sizes;
    uniforms.uLampLo.value.set(...map.low);
    uniforms.uLampList.value = table(new DataTexture(map.lamps, lamp[0] * SLOTS.lamp, lamp[1], RGBAFormat, FloatType));
    uniforms.uLampCars.value = table(new DataTexture(map.cars, car[0] * SLOTS.car, car[1], RedFormat, UnsignedByteType));
    uniforms.uLampFolk.value = table(new DataTexture(map.folk, who[0] * SLOTS.folk * 2, who[1], RedFormat, UnsignedByteType));
    return true;
  }
  /** Puts all the vehicles and people of this frame in the tables. on is false by day. True when the rays have work. */
  function step(on: boolean): boolean {
    if (!map || !on || values.strength <= 0) return false;
    uniforms.uLampSize.value = values.size;
    uniforms.uLampStrong.value = values.strength;
    map.start();
    boxes.each((id, a, at) => map!.car(id, a[at], a[at + 1], a[at + 2], a[at + 4], a[at + 5], a.subarray(at + 16, at + 19), a.subarray(at + 20, at + 23)));
    folk.each((n, a, at) => map!.person(n, a[at], a[at + 1], a[at + 2], a[at + 3]));
    uniforms.uLampCars.value!.needsUpdate = uniforms.uLampFolk.value!.needsUpdate = true;
    return true;
  }
  return { values, uniforms, glsl: LAMPSHADE_GLSL.replace('LAMP_POWER', soft.power.toFixed(1)), build, step };
}
export type LampShade = ReturnType<typeof makeLampShade>;
