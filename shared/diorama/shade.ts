// The edges of the sun's shadows on a diorama's block, traced in a picture of half the frame's size.
// First the block draws what it is at each of those pixels. Then one flat pass sends the rays, so no hidden part costs any.
import { Camera, FloatType, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three';
import type { DirectionalLight, Material, PerspectiveCamera, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { makeLowPass } from '../vehicles/pass.js';
import { SHADE_GLSL, TRACE } from '../vehicles/trace.js';
import { FOLK_GLSL } from './folk.js';
import { BLOCKSHADE_FX } from './shade-fx.js';
import { TONES } from './parts.js';

/** GLSL: GUTTER is true on a gutter band. The shadow map misses the low curb beside it, so each of its pixels takes the rays. */
const GUTTER_GLSL = `#define GUTTER (abs(vTone - ${Object.keys(TONES).indexOf('curb')}.0) < 0.5 && vP.y < 0.05)`;
/** GLSL: the traced edge at this pixel. far is the point's distance from the eye, and edge what the shadow map gives. */
export const SHADE_READ = /* glsl */`
uniform highp sampler2D uShade;
uniform vec2 uShadeAt;
float shadeAt(float far, float edge) {
  vec2 n = vec2(textureSize(uShade, 0)), at = gl_FragCoord.xy / uShadeAt * n - 0.5, b = floor(at), k = at - b;
  // This surface as a plane tells how far each texel's point should be. A point of another surface has no say.
  vec2 lean = vec2(dFdx(far), dFdy(far)), wide = uShadeAt / n;
  float room = 0.35 * (abs(lean.x) + abs(lean.y)) * wide.y + 0.04, sum = 0.0, all = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1);
    vec2 t = texelFetch(uShade, clamp(ivec2(b) + o, ivec2(0), ivec2(n) - 1), 0).rg;
    vec2 w = mix(1.0 - k, k, vec2(o));
    float v = (w.x * w.y + 0.01) * step(abs(t.g - far - dot(lean, (vec2(o) - k) * wide)), room);
    sum += v * t.r;
    all += v;
  }
  return all > 0.002 ? sum / all : smoothstep(0.25, 0.7, edge);
}
`;
/** Makes the pass. key is the sun or the moon. The block's materials come from cut.ts. values holds the knobs of BLOCKSHADE_FX: call tune() after a change. */
export function makeShade({ renderer, camera, key, values = { ...BLOCKSHADE_FX.defaults } }: { renderer: WebGLRenderer; camera: PerspectiveCamera; key: DirectionalLight; values?: Record<string, number> }) {
  const pass = makeLowPass(renderer, { layer: 8, share: () => values.share, exact: true, sun: key }), uTraceWide = { value: 0 };
  /** Takes the knobs again. */
  const tune = () => { uTraceWide.value = values.wide; };
  tune();
  // The answer: the sun's share, and how far the point is from the eye.
  const target = new WebGLRenderTarget(4, 4, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  const uniforms = { uShade: { value: target.texture }, uShadeAt: pass.frame };
  // The eye's own axes; x and y reach to the edge of the frame.
  const eye = { uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() } };
  const flat = new Scene(), lens = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2));
  sheet.frustumCulled = false;
  flat.add(sheet);
  /** Adds the block's meshes. edge is how far the shadow map looks round a point, and top the height over which nothing stands.
   * near is GLSL with mirNear(), which tells how far off a point may be for its ray. */
  function block(meshes: Mesh[], own: Record<string, { value: unknown }>, edge: number, top: number, near: string) {
    const make = (from: Material) => {
      const m = new MeshLambertMaterial({ side: from.side });
      m.onBeforeCompile = s => {
        // The walls that sink and the lines that fade do so here too.
        (from.userData.cut as (s: WebGLProgramParametersWithUniforms) => void)(s);
        Object.assign(s.uniforms, own);
        s.vertexShader = 'attribute float aTone;\nflat varying float vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = aTone;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 uKey;\nflat varying float vTone;\n${GUTTER_GLSL}\nvoid main() {`)
          .replace('#include <lights_lambert_fragment>', `
  vec3 own = inverseTransformDirection(normal, viewMatrix);
  float open = 1.0;
  if (dot(own, uKey) > 0.0) {
    DirectionalLightShadow map = directionalLightShadows[0];
    open = getShadow(directionalShadowMap[0], map.shadowMapSize, map.shadowIntensity, map.shadowBias, ${edge.toFixed(1)}, vDirectionalShadowCoord[0]);
    if (GUTTER) open = min(open, 0.99);
  }
  // A face turned from the sun has no say, or its light would leak onto the ground at its foot.
  gl_FragColor = vec4(open, dot(own, uKey) > 0.0 ? length(vP - cameraPosition) : 0.0, own.xz * 0.5 + 0.5 + vec2(own.y < 0.0 ? 2.0 : 0.0, 0.0));
  return;
#include <lights_lambert_fragment>`);
      };
      m.customProgramCacheKey = () => `shade|${from.customProgramCacheKey()}`;
      return m;
    };
    for (const mesh of meshes) pass.add(mesh, make);
    sheet.material = new ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { ...own, ...eye, uTraceWide, uSeen: { value: pass.texture } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `#include <common>
varying vec2 vAt;
uniform highp sampler2D uSeen;
uniform vec3 uKey, uX, uY, uZ;
uniform vec4 uReach;
uniform float uSunWide, uTraceWide;
${near}${TRACE}${SHADE_GLSL}${FOLK_GLSL}
void main() {
  vec4 a = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
  float open = a.r;
  if (open > 0.0 && open < 0.999 && a.g > 0.0 && mirNear(a.g) > 0.0) {
    vec3 own = vec3((a.b >= 1.5 ? a.b - 2.0 : a.b) * 2.0 - 1.0, 0.0, a.a * 2.0 - 1.0);
    own.y = sqrt(max(0.0, 1.0 - dot(own.xz, own.xz))) * (a.b >= 1.5 ? -1.0 : 1.0);
    vec3 from = cameraPosition + normalize(uZ + uX * vAt.x + uY * vAt.y) * a.g + own * 0.015;
    float past = triShade(from, uKey, uSunWide * uTraceWide, min(uKey.z > 0.0 ? (uReach.w - from.z) / uKey.z : 500.0, (${top.toFixed(1)} - from.y) / uKey.y));
    if (past > 0.0) past *= folkShade(from, uKey, uSunWide * uTraceWide);
    // Too many vehicles in line with the sun: the wide look serves, with a firmer edge.
    open = past < -0.5 ? smoothstep(0.25, 0.7, open) : past;
  }
  gl_FragColor = vec4(open, a.g, 0.0, 1.0);
}` });
  }
  /** Draws the picture. on is false for a view that needs no rays. */
  function draw(scene: Scene, on: boolean) {
    pass.draw(scene, camera, on && values.share > 0);
    if (!pass.frame.value.x) return;
    const { width, height } = pass.target, e = camera.matrixWorld, p = camera.projectionMatrix.elements;
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    e.extractBasis(eye.uX.value, eye.uY.value, eye.uZ.value);
    eye.uX.value.divideScalar(p[0]);
    eye.uY.value.divideScalar(p[5]);
    eye.uZ.value.negate();
    // A ShaderMaterial gets the place of the camera that draws it.
    lens.position.setFromMatrixPosition(e);
    renderer.setRenderTarget(target);
    renderer.render(flat, lens);
    renderer.setRenderTarget(null);
  }
  const ready = (scene: Scene) => Promise.all([pass.ready(scene, camera), renderer.compileAsync(flat, lens)]);
  return { values, tune, uniforms, block, draw, ready };
}
export type Shade = ReturnType<typeof makeShade>;
