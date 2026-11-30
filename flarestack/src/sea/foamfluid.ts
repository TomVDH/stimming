// The foam fluid: a flat 2D fluid that carries foam as dye.
// The method follows Fire and Cloud in a bottle: advect, force, pressure solve, dye transport.
// It covers one square of sea round the close rig.
import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, WebGLRenderTarget } from 'three';
import type { IUniform, Texture, WebGLRenderer } from 'three';

// Cells per side, and the side in metres.
const N = 512;
export const FLUID_L = 512;
// An even count leaves the pressure in the first target.
const JACOBI = 16;
// Foam fades in this many seconds of sea time.
const LIFE = 9;

const VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uVel, uDye, uPrs, uDiv;
uniform float uDt, uBreak;
const float L = ${FLUID_L.toFixed(1)}, PX = ${(1 / N).toFixed(8)};
`;
// spill is the sea's own GLSL: spillAll(p, r) gives the breaking crest in x.
const forceFS = (spill: string) => HEAD + spill + /* glsl */`
void main() {
  vec2 p = (vUv - 0.5) * L;
  // The flow carries itself, and slows down in time.
  vec2 v = texture2D(uVel, vUv - texture2D(uVel, vUv).xy * uDt / L).xy * exp(-uDt * 0.35);
  // A breaking crest shoves the water forward, in uneven bursts.
  float core = spillAll(p, 0.0).x * uBreak;
  v += vec2(0.939, 0.343) * core * (0.3 + 1.7 * vn(p * 0.09 + uTime * 0.2)) * 5.0 * uDt;
  // Foam stirs itself: a curl field has no sources, so it only swirls.
  vec3 nd = wtNoised(p * 0.07 + vec2(0.0, uTime * 0.06)), ne = wtNoised(p * 0.19 - vec2(uTime * 0.09, 0.0));
  float has = smoothstep(0.02, 0.4, texture2D(uDye, vUv).r);
  v += (vec2(nd.z, -nd.y) * 1.2 + vec2(ne.z, -ne.y) * 0.7) * has * uDt;
  gl_FragColor = vec4(v, 0.0, 1.0);
}`;
const DIV_FS = HEAD + /* glsl */`
void main() {
  float l = texture2D(uVel, vUv - vec2(PX, 0.0)).x, r = texture2D(uVel, vUv + vec2(PX, 0.0)).x;
  float b = texture2D(uVel, vUv - vec2(0.0, PX)).y, t = texture2D(uVel, vUv + vec2(0.0, PX)).y;
  gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;
const JACOBI_FS = HEAD + /* glsl */`
void main() {
  float l = texture2D(uPrs, vUv - vec2(PX, 0.0)).r, r = texture2D(uPrs, vUv + vec2(PX, 0.0)).r;
  float b = texture2D(uPrs, vUv - vec2(0.0, PX)).r, t = texture2D(uPrs, vUv + vec2(0.0, PX)).r;
  gl_FragColor = vec4((l + r + b + t - texture2D(uDiv, vUv).r) * 0.25, 0.0, 0.0, 1.0);
}`;
const PROJECT_FS = HEAD + /* glsl */`
void main() {
  float l = texture2D(uPrs, vUv - vec2(PX, 0.0)).r, r = texture2D(uPrs, vUv + vec2(PX, 0.0)).r;
  float b = texture2D(uPrs, vUv - vec2(0.0, PX)).r, t = texture2D(uPrs, vUv + vec2(0.0, PX)).r;
  gl_FragColor = vec4(texture2D(uVel, vUv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0);
}`;
const dyeFS = (spill: string) => HEAD + spill + /* glsl */`
void main() {
  vec2 p = (vUv - 0.5) * L;
  float d = texture2D(uDye, vUv - texture2D(uVel, vUv).xy * uDt / L).r * exp(-uDt / ${LIFE.toFixed(1)});
  // A breaking crest lays fresh foam; the flow smears it afterwards.
  gl_FragColor = vec4(max(d, spillAll(p, 0.0).x * uBreak), 0.0, 0.0, 1.0);
}`;

export function createFoamFluid(renderer: WebGLRenderer, spill: string, uTime: IUniform<number>) {
  const target = () => new WebGLRenderTarget(N, N, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false,
  });
  let velA = target(), velB = target(), dyeA = target(), dyeB = target(), prsA = target(), prsB = target();
  const div = target();
  const u = {
    uVel: { value: null as Texture | null }, uDye: { value: null as Texture | null },
    uPrs: { value: null as Texture | null }, uDiv: { value: div.texture as Texture },
    uDt: { value: 0 }, uBreak: { value: 0 }, uTime,
  };
  const mat = (fragmentShader: string) => new ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms: u, depthTest: false, depthWrite: false });
  const force = mat(forceFS(spill)), diverge = mat(DIV_FS), jacobi = mat(JACOBI_FS), project = mat(PROJECT_FS), dye = mat(dyeFS(spill));
  const quad = new Mesh(new PlaneGeometry(2, 2), force);
  quad.frustumCulled = false;
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(quad);
  const pass = (m: ShaderMaterial, to: WebGLRenderTarget) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(scene, cam);
  };
  return {
    texture: () => dyeA.texture as Texture,
    // One step of sea time; breakK is how much the rollers break.
    step(dt: number, breakK: number) {
      if (dt <= 0) return;
      const keep = renderer.getRenderTarget();
      u.uDt.value = Math.min(dt, 0.05);
      u.uBreak.value = breakK;
      u.uVel.value = velA.texture; u.uDye.value = dyeA.texture;
      pass(force, velB);
      u.uVel.value = velB.texture;
      pass(diverge, div);
      for (let i = 0; i < JACOBI; i++) {
        u.uPrs.value = prsA.texture;
        pass(jacobi, prsB);
        [prsA, prsB] = [prsB, prsA];
      }
      u.uPrs.value = prsA.texture;
      pass(project, velA);
      u.uVel.value = velA.texture;
      pass(dye, dyeB);
      [dyeA, dyeB] = [dyeB, dyeA];
      renderer.setRenderTarget(keep);
    },
  };
}
