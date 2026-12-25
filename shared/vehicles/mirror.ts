// Traced reflections for the shared vehicles on WebGL2: one ray a pixel.
// The ray meets the triangles of the eight nearest vehicles, and those of the place that fixed() takes as rest (trace.ts).
// Paint, glass and metal send a ray. A rough part, and a ray that hits nothing, keep the plain room.
//
// The host sets up V.boxes as trace.ts says. Then it does this:
//   pastes TRACE, two functions, then mirrorGLSL(area):
//     vec3 mirLight(vec3 p, vec3 n, vec3 tone)    the light that a surface of this tone at p sends back
//     vec3 mirSoft(vec3 p, vec3 d)                the light from all that lies in direction d, blurred
//   puts mirrorUse('p', 'n') before <lights_fragment_end>, with the point and its normal in the world
//   does so for each material whose userData.mirror is 'sharp', and gives it V.boxes.uniforms and uTrace from V.trace
//   where it is 'soft', pastes mirSoft() alone and puts mirrorBlur('p', 'n') there. No ray goes out.
import { CELL, NEAR } from './trace.js';
import type { MirrorArea } from './trace.js';

const n = (v: number) => v.toFixed(2);
/** The function mirrorRay(). reach is the longest ray in metres. */
export const mirrorGLSL = ({ lo, hi, floors }: MirrorArea, { reach = 40 } = {}) => {
  const cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL);
  return /* glsl */`
uniform float uTrace;
// The normal of the triangle at hit, on the side of the ray.
vec3 mirrorNormal(int hit, vec3 d) {
  vec3 g = normalize(cross(triAt(hit + 1).xyz, triAt(hit + 2).xyz));
  return dot(g, d) > 0.0 ? -g : g;
}
// The colour of the triangle at hit. paint is the copy's own.
vec3 mirrorTone(int hit, vec3 paint) {
  int c = int(triAt(hit).w);
  vec3 q = vec3(c >> 16, (c >> 8) & 255, c & 255) / 255.0;
  return q * q * (triAt(hit + 1).w > 0.5 ? paint : vec3(1.0));
}
// rgb is the light, and a runs from 1 at a hit to 0 where the ray finds nothing.
vec4 mirrorRay(vec3 p, vec3 d) {
  float t = ${n(reach)};
  vec3 g = vec3(0.0, 1.0, 0.0), tone = vec3(0.0);
  ivec2 c = clamp(ivec2((p.xz - vec2(${n(lo[0])}, ${n(lo[1])})) / ${n(CELL)}), ivec2(0), ivec2(${cols - 1}, ${rows - 1}));
  int level = ${floors.map(y => `(p.y > ${n(y)} ? 1 : 0)`).join(' + ') || '0'};
  bool found = false;
  // The vehicles come first, then the place. One call in the loop keeps the shader small.
  for (int i = 0; i <= ${NEAR}; i++) {
    vec3 o = p, v = d, paint = vec3(1.0);
    vec4 way = vec4(1.0, 0.0, uFixed.yz);
    if (i < ${NEAR}) {
      int id = int(texelFetch(uCells, ivec2(c.x * ${NEAR} + i, level * ${rows} + c.y), 0).r * 255.0 + 0.5) - 1;
      if (id < 0) { i = ${NEAR - 1}; continue; }
      triLocal(id, o, v, way);
      // A vehicle never mirrors itself.
      if (all(greaterThan(o, texelFetch(uCopies, ivec2(4, id), 0).xyz - 0.05)) && all(lessThan(o, texelFetch(uCopies, ivec2(5, id), 0).xyz + 0.05))) continue;
      // The walk starts at the side that the ray comes from, so the skin hides the inside.
      if (v.z > 0.0) way.zw += texelFetch(uCopies, ivec2(0, id), 0).w;
      paint = texelFetch(uCopies, ivec2(2, id), 0).rgb;
    }
    int hit = triRay(o, v, int(way.z), int(way.w), false, t);
    if (hit < 0) continue;
    g = mirrorNormal(hit, v);
    g = vec3(g.x * way.x - g.z * way.y, g.y, g.x * way.y + g.z * way.x);
    tone = mirrorTone(hit, paint);
    found = true;
  }
  return found ? vec4(mirLight(p + d * t, g, tone), 1.0 - smoothstep(${n(reach * 0.6)}, ${n(reach)}, t)) : vec4(0.0);
}
`;
};
/** Puts the ray's light in the place of the room's. Where near is 0 no ray goes out, and the soft light takes its place. */
export const mirrorUse = (p: string, n: string, near = '1.0') => /* glsl */`
if (uTrace > 0.0 && material.roughness < 0.45) {
  vec3 mirD = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix), mirP = ${p} + ${n} * 0.02;
  vec3 mirFar = mirSoft(mirP, mirD) * 2.0 * uMirror;
  float mirNear = ${near};
  vec4 mirHit = vec4(mirFar, 1.0);
  if (mirNear > 0.0) {
    mirHit = mirrorRay(mirP, mirD);
    mirHit = mix(vec4(mirFar, 1.0), vec4(mirHit.rgb * 2.0 * uMirror, mirHit.a), mirNear);
  }
  radiance = mix(radiance, mix(mirHit.rgb, mirFar, smoothstep(0.1, 0.45, material.roughness)), mirHit.a * uTrace);
  #ifdef USE_CLEARCOAT
  clearcoatRadiance = mix(clearcoatRadiance, mirHit.rgb, mirHit.a * uTrace);
  #endif
}
`;
/** The light from the ray's direction, blurred, in the place of the room's. */
export const mirrorBlur = (p: string, n: string) => /* glsl */`
if (uTrace > 0.0 && material.roughness < 0.45)
  radiance = mix(radiance, mirSoft(${p}, inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix)) * 2.0 * uMirror, 0.6 * uTrace);
`;
