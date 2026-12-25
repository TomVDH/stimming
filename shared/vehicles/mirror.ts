// Traced reflections for the shared vehicles on WebGL2, in a small picture of their own.
// Cars and glass draw into that picture first: one ray for each of its pixels. Their own shaders then only read it.
// The ray meets the triangles of the eight nearest vehicles, and those of the place that fixed() takes as rest (trace.ts).
// A ray that hits nothing keeps the plain room.
//
// The host sets up V.boxes as trace.ts says. Then it does this:
//   const R = makeRayPass(renderer, { area, glsl, uniforms, values: V.values, far });
//     glsl holds two functions, and what they need:
//       vec3 mirLight(vec3 p, vec3 n, vec3 tone)    the light that a surface of this tone at p sends back
//       vec3 mirSoft(vec3 p, vec3 d)                the light from all that lies in direction d, blurred
//     far is a pixel's size in metres from which the soft light takes the ray's place
//   R.add(mesh) for each mesh whose material has userData.mirror 'sharp'
//   pastes MIRROR_READ and mirSoft() into those materials, and puts mirrorUse('p', 'n') before <lights_fragment_end>
//   gives them R.uniforms, and uTrace from V.trace
//   where it is 'soft', pastes mirSoft() alone and puts mirrorBlur('p', 'n') there. No ray goes out.
//   calls R.draw(scene, camera, close) before the scene, when all the vehicles of the frame stand
import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MeshNormalMaterial, Vector2, WebGLRenderTarget } from 'three';
import type { Camera, IUniform, PerspectiveCamera, Material, Mesh, Scene, WebGLRenderer } from 'three';
import { CELL, NEAR, TRACE } from './trace.js';
import type { MirrorArea } from './trace.js';

const n = (v: number) => v.toFixed(2);
/** The function mirrorRay(). reach is the longest ray in metres. */
export const mirrorGLSL = ({ lo, hi, floors }: MirrorArea, { reach = 40 } = {}) => {
  const cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL);
  return /* glsl */`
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
/** GLSL that a sharp material needs to read the picture, next to mirSoft(). uRaySize.x is 0 while no picture is drawn. */
export const MIRROR_READ = 'uniform float uTrace;\nuniform sampler2D uRayPic;\nuniform vec2 uRaySize;\n';
/** Puts the picture's light in the place of the room's. A rough part reads a smaller mip. */
export const mirrorUse = (p: string, n: string) => /* glsl */`
if (uTrace > 0.0 && material.roughness < 0.45) {
  bool mirFar = uRaySize.x < 1.0;
  vec2 mirAt = gl_FragCoord.xy / max(uRaySize, 1.0);
  vec4 mirPlain = mirFar ? vec4(mirSoft(${p}, inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix)), 1.0) : vec4(0.0);
  float mirK = uTrace * (1.0 - smoothstep(0.35, 0.45, material.roughness));
  vec4 mirPic = (mirFar ? mirPlain : textureLod(uRayPic, mirAt, 6.0 * material.roughness)) * mirK;
  radiance = radiance * (1.0 - mirPic.a) + mirPic.rgb * 2.0 * uMirror;
  #ifdef USE_CLEARCOAT
  vec4 mirCoat = (mirFar ? mirPlain : textureLod(uRayPic, mirAt, 0.0)) * mirK;
  clearcoatRadiance = clearcoatRadiance * (1.0 - mirCoat.a) + mirCoat.rgb * 2.0 * uMirror;
  #endif
}
`;
// The meshes of the picture stand on this layer too.
const LAYER = 7, TINT = new Color();
/** Keeps the picture of the traced reflections. values.rays is its size as a share of the frame. */
export function makeRayPass(renderer: WebGLRenderer, { area, glsl, uniforms, values, far, fade = '' }: { area: MirrorArea; glsl: string; uniforms: Record<string, IUniform>; values: Record<string, number>; far: number; fade?: string }) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const own = { uRayPic: { value: target.texture }, uRaySize: { value: new Vector2(1, 1) } }, size = new Vector2();
  const list: { mesh: Mesh; was: Material; ray: Material }[] = [], made = new Map<string, Material>();
  const rays = mirrorGLSL(area);
  function make(from: Material): Material {
    const m = new MeshNormalMaterial(), move = from.userData.move as Material['onBeforeCompile'];
    m.onBeforeCompile = (s, r) => {
      move.call(m, s, r);
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'varying vec3 vRayP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRayP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = `#include <common>\nvarying vec3 vRayP;\n${TRACE}${glsl}${rays}` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${fade}`)
        .replace('gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );', `
  vec3 n3 = inverseTransformDirection(normal, viewMatrix), d3 = reflect(normalize(vRayP - cameraPosition), n3), p3 = vRayP + n3 * 0.02;
  float near = 1.0 - smoothstep(${n(far * 0.8)}, ${n(far)}, min(length(dFdx(vRayP)), length(dFdy(vRayP))));
  vec4 soft = vec4(mirSoft(p3, d3), 1.0), hit = near > 0.0 ? mirrorRay(p3, d3) : soft;
  hit = mix(soft, vec4(hit.rgb * hit.a, hit.a), near);
  gl_FragColor = vec4(min(hit.rgb, vec3(20.0)), hit.a);`).replace('gl_FragColor.a = 1.0;', '');
    };
    m.customProgramCacheKey = () => `ray|${from.customProgramCacheKey()}`;
    return m;
  }
  return {
    uniforms: own,
    /** Adds a mesh that mirrors sharply. Its material tells in userData.move how its points move. */
    add(mesh: Mesh) {
      const was = mesh.material as Material, key = `${was.customProgramCacheKey()}`;
      mesh.layers.enable(LAYER);
      let ray = made.get(key);
      if (!ray) made.set(key, ray = make(was));
      list.push({ mesh, was, ray });
    },
    /** Draws the picture for this frame. close is the distance to the nearest vehicle that may show, in metres. */
    draw(scene: Scene, camera: PerspectiveCamera, close = 0) {
      renderer.getDrawingBufferSize(own.uRaySize.value);
      // From afar every pixel takes the soft light, so no picture is needed.
      const wide = 2 * close / camera.projectionMatrix.elements[5] / own.uRaySize.value.y;
      if (!values.trace || !list.length || wide > far) { own.uRaySize.value.set(0, 0); return; }
      const k = Math.min(1, Math.max(0.05, values.rays));
      size.copy(own.uRaySize.value).multiplyScalar(k).round().max(size.clone().set(4, 4));
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const mask = camera.layers.mask, back = scene.background, shade = renderer.shadowMap.needsUpdate, clear = renderer.getClearAlpha(), tint = renderer.getClearColor(TINT).getHex();
      for (const q of list) q.mesh.material = q.ray;
      camera.layers.set(LAYER);
      scene.background = null;
      // This view has only the shiny parts, so it must not draw the shadows.
      renderer.shadowMap.needsUpdate = false;
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(tint, clear);
      renderer.shadowMap.needsUpdate = shade;
      scene.background = back;
      camera.layers.mask = mask;
      for (const q of list) q.mesh.material = q.was;
    },
    /** Builds the shaders beside the page. */
    async ready(scene: Scene, camera: Camera) {
      for (const q of list) q.mesh.material = q.ray;
      const mask = camera.layers.mask;
      camera.layers.set(LAYER);
      renderer.setRenderTarget(target);
      const done = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.mask = mask;
      for (const q of list) q.mesh.material = q.was;
      await done;
    },
  };
}
export type RayPass = ReturnType<typeof makeRayPass>;
/** The light from the ray's direction, blurred, in the place of the room's. */
export const mirrorBlur = (p: string, n: string) => /* glsl */`
if (uTrace > 0.0 && material.roughness < 0.45)
  radiance = mix(radiance, mirSoft(${p}, inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix)) * 2.0 * uMirror, 0.6 * uTrace);
`;
