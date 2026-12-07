// The foam fluid: a flat 2D fluid that carries foam as dye.
// The method follows Salmon run's fine fluid: carry, force, vorticity confinement,
// a pressure solve, then a MacCormack step for the dye, so trails stay sharp.
// It covers one square of sea round the close rig.
import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget } from 'three';
import type { IUniform, Texture, WebGLRenderer } from 'three';

// Cells per side, and the side in metres.
const N = 768;
export const FLUID_L = 512;
// An even count leaves the pressure in the first target.
const JACOBI = 16;
// Vorticity confinement: how hard the eddies are kept spinning.
const EPS = 2;
// Foam fades in this many seconds of sea time.
const LIFE = 10;

const VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uVel, uDye, uPrs, uDiv, uCurl, uHat;
uniform float uDt, uBreak, uLegR;
// Each leg in the fluid's frame: xy its place, zw its speed. The waves sway it.
uniform vec4 uLegs[4];
// How high each wave climbs its leg, 0 to 1.
uniform vec4 uLegC;
// The surface drift down the wind, in m/s.
uniform vec2 uDrift;
const float L = ${FLUID_L.toFixed(1)}, PX = ${(1 / N).toFixed(8)}, DX = ${(FLUID_L / N).toFixed(6)};
const int TOP = ${N - 1};
// How open the water is at p: 0 inside a leg, 1 just off its skin. lv is that leg's speed.
float openAt(vec2 p, out vec2 lv) {
  float o = 1.0;
  lv = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    float k = smoothstep(uLegR, uLegR + 0.8, length(p - uLegs[i].xy));
    if (k < o) { o = k; lv = uLegs[i].zw; }
  }
  return o;
}
`;
// spill is the sea's own GLSL: spillAll(p, r) gives the breaking crest in x.
const forceFS = (spill: string) => HEAD + spill + /* glsl */`
void main() {
  vec2 p = (vUv - 0.5) * L;
  // The flow carries itself, and settles to the surface drift.
  float keep = exp(-uDt * 0.35);
  vec2 v = texture2D(uVel, vUv - texture2D(uVel, vUv).xy * uDt / L).xy * keep + uDrift * (1.0 - keep);
  // A breaking crest shoves the water forward, in uneven bursts.
  float core = max(spillAll(p, 0.0).x * uBreak, rogueSpill(p).x);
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
  vec2 v = texture2D(uVel, vUv).xy - 0.5 * vec2(r - l, t - b), lv;
  // The water in a leg moves with the leg, so the flow parts round it and sheds eddies.
  float o = openAt((vUv - 0.5) * L, lv);
  gl_FragColor = vec4(mix(lv, v, o), 0.0, 1.0);
}`;
const CURL_FS = HEAD + /* glsl */`
vec2 V(ivec2 p) { return texelFetch(uVel, clamp(p, ivec2(0), ivec2(TOP)), 0).xy; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float w = (V(p + ivec2(1, 0)).y - V(p - ivec2(1, 0)).y - V(p + ivec2(0, 1)).x + V(p - ivec2(0, 1)).x) / (2.0 * DX);
  gl_FragColor = vec4(w, 0.0, 0.0, 1.0);
}`;
const VORT_FS = HEAD + /* glsl */`
float W(ivec2 p) { return texelFetch(uCurl, clamp(p, ivec2(0), ivec2(TOP)), 0).x; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 g = vec2(abs(W(p + ivec2(1, 0))) - abs(W(p - ivec2(1, 0))), abs(W(p + ivec2(0, 1))) - abs(W(p - ivec2(0, 1))));
  vec2 n = g / (length(g) + 1e-5);
  // The push turns round each eddy's centre, so the eddy keeps its spin.
  vec2 v = texelFetch(uVel, p, 0).xy + uDt * ${EPS.toFixed(1)} * DX * vec2(n.y, -n.x) * W(p);
  gl_FragColor = vec4(v, 0.0, 1.0);
}`;
// The first half of a MacCormack step: a plain backward look.
const CARRY_FS = HEAD + /* glsl */`
void main() {
  gl_FragColor = texture2D(uDye, vUv - texelFetch(uVel, ivec2(gl_FragCoord.xy), 0).xy * uDt / L);
}`;
// The dye: r is foam, g is a streak dye that gives the foam its grain.
const dyeFS = (spill: string) => HEAD + spill + /* glsl */`
void main() {
  ivec2 x = ivec2(gl_FragCoord.xy);
  vec2 p = (vUv - 0.5) * L, mv = texelFetch(uVel, x, 0).xy * uDt / L;
  // The correction undoes most of the blur a plain backward look adds.
  vec4 d = texelFetch(uHat, x, 0) + 0.5 * (texelFetch(uDye, x, 0) - texture2D(uHat, vUv + mv));
  // Keep the result inside the four texels the backward look read.
  ivec2 i = ivec2(floor(gl_FragCoord.xy - mv / PX - 0.5));
  vec4 s0 = texelFetch(uDye, clamp(i, ivec2(0), ivec2(TOP)), 0), s1 = texelFetch(uDye, clamp(i + ivec2(1, 0), ivec2(0), ivec2(TOP)), 0);
  vec4 s2 = texelFetch(uDye, clamp(i + ivec2(0, 1), ivec2(0), ivec2(TOP)), 0), s3 = texelFetch(uDye, clamp(i + ivec2(1, 1), ivec2(0), ivec2(TOP)), 0);
  d = clamp(d, min(min(s0, s1), min(s2, s3)), max(max(s0, s1), max(s2, s3)));
  // A crest breaks in uneven patches, so the foam starts broken.
  float core = spillAll(p, 0.0).x * uBreak * (0.6 + 0.4 * vn(p * 0.11 + uTime * 0.15));
  // The rogue wave lays its own white water, at any weather.
  core = max(core, rogueSpill(p).x);
  // The water breaks white round each leg.
  for (int i = 0; i < 4; i++) {
    vec2 o = p - uLegs[i].xy, rel = uLegs[i].zw - uDrift;
    float r = length(o), sp = length(rel);
    float ring = smoothstep(uLegR - 0.3, uLegR + 0.4, r) * smoothstep(uLegR + 5.5, uLegR + 1.0, r);
    // The leg shoves the water on its leading face; a fast surge breaks it.
    float surge = smoothstep(0.1, 0.8, sp) * (0.3 + 0.7 * max(dot(o / max(r, 0.01), rel / max(sp, 0.01)), 0.0));
    // A crest climbs the leg and falls back as foam all round it; small waves always slap it.
    float lap = max(max(surge, uLegC[i]), 0.3);
    // The white comes in broken bursts, never as a clean ring.
    core = max(core, ring * lap * smoothstep(0.35, 0.75, vn(o * 0.5 + vec2(uTime * 0.9, -uTime * 0.6))));
  }
  // New streak dye from moving noise; a breaking crest renews it fast.
  float src = vn(p * 0.35 + vec2(uTime * 0.11, uTime * 0.07)) * 0.6 + vn(p * 1.1 - uTime * 0.23) * 0.4;
  d.g = mix(d.g, src, clamp(uDt * (0.05 + 2.0 * core), 0.0, 1.0));
  // A breaking crest lays fresh foam, never past its own cover; then it only fades.
  d.r = max(d.r * exp(-uDt / ${LIFE.toFixed(1)}), core);
  gl_FragColor = vec4(d.rg, 0.0, 1.0);
}`;

// shared holds the sea's uniforms that the spill code reads: uTime, uRed and uRogue.
export function createFoamFluid(renderer: WebGLRenderer, spill: string, shared: Record<string, IUniform>) {
  const target = () => new WebGLRenderTarget(N, N, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false,
  });
  let velA = target(), velB = target(), dyeA = target(), dyeB = target(), prsA = target(), prsB = target();
  const div = target(), curl = target(), hat = target();
  const u = {
    uVel: { value: null as Texture | null }, uDye: { value: null as Texture | null },
    uPrs: { value: null as Texture | null }, uDiv: { value: div.texture as Texture },
    uCurl: { value: curl.texture as Texture }, uHat: { value: hat.texture as Texture },
    uDt: { value: 0 }, uBreak: { value: 0 }, ...shared,
    uLegs: { value: [0, 1, 2, 3].map(() => new Vector4(1e4, 1e4, 0, 0)) }, uLegC: { value: new Vector4() },
    uLegR: { value: 0 }, uDrift: { value: new Vector2() },
  };
  const mat = (fragmentShader: string) => new ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms: u, depthTest: false, depthWrite: false });
  const force = mat(forceFS(spill)), diverge = mat(DIV_FS), jacobi = mat(JACOBI_FS), project = mat(PROJECT_FS), dye = mat(dyeFS(spill));
  const curlM = mat(CURL_FS), vort = mat(VORT_FS), carry = mat(CARRY_FS);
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
    // The legs, their climb and the drift: the sea sets them before each step.
    legs: u.uLegs.value, climb: u.uLegC.value, drift: u.uDrift.value,
    setLegR(r: number) { u.uLegR.value = r; },
    // One step of sea time; breakK is how much the rollers break.
    step(dt: number, breakK: number) {
      if (dt <= 0) return;
      // A slow frame takes two steps, so the foam keeps pace with the waves.
      if (dt > 0.05) { this.step(dt / 2, breakK); dt /= 2; }
      const keep = renderer.getRenderTarget();
      u.uDt.value = Math.min(dt, 0.05);
      u.uBreak.value = breakK;
      u.uVel.value = velA.texture; u.uDye.value = dyeA.texture;
      pass(force, velB);
      u.uVel.value = velB.texture;
      pass(curlM, curl);
      pass(vort, velA);
      u.uVel.value = velA.texture;
      pass(diverge, div);
      for (let i = 0; i < JACOBI; i++) {
        u.uPrs.value = prsA.texture;
        pass(jacobi, prsB);
        [prsA, prsB] = [prsB, prsA];
      }
      u.uPrs.value = prsA.texture;
      pass(project, velB);
      [velA, velB] = [velB, velA];
      u.uVel.value = velA.texture;
      pass(carry, hat);
      pass(dye, dyeB);
      [dyeA, dyeB] = [dyeB, dyeA];
      renderer.setRenderTarget(keep);
    },
  };
}
