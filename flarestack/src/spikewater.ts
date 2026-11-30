// Spike stimming-z1lv: a physically based sea on the live FFT.
// Light keeps real ratios: one sun irradiance feeds the sky, the mirror, the water body and the foam.
// Surface optics follow Bruneton, Neyret and Holzschuch 2010 (ocean lighting from slope statistics).
import { ACESFilmicToneMapping, BackSide, ClampToEdgeWrapping, FloatType, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { Texture } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AIR, R_EARTH, sunLight } from '../../shared/air.js';
import { createFFT } from './sea/fft.ts';
import { DISP, ringMesh } from './sea/sea.ts';
import { fillH0, seaAt, SPIKE_CASCADES } from './sea/spectrum.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('c');
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const floats = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
if (!floats) $('fail').hidden = false;
renderer.toneMapping = ACESFilmicToneMapping;

/* ---------- light ---------- */
// The sun's irradiance above the air, in the spike's own unit.
const E0 = 12;
// The solid angle of the sun's disc, in steradians.
const SUN_SR = 6.8e-5;
const sun = new Vector3(), sunE = new Vector3(), skyE = new Vector3();

// The sky map: the upper half of the sky, radiance per direction.
// u is the bearing; v is the square root of the height, so the horizon gets more rows.
const SKY_W = 256, SKY_H = 64;
const skyRT = new WebGLRenderTarget(SKY_W, SKY_H, {
  type: floats ? FloatType : HalfFloatType, format: RGBAFormat, depthBuffer: false,
  minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, generateMipmaps: true,
});
const skyBake = new RawShaderMaterial({
  glslVersion: GLSL3, depthTest: false, depthWrite: false,
  uniforms: { uSun: { value: sun }, uE0: { value: E0 }, uRes: { value: new Vector3(SKY_W, SKY_H, 0) } },
  vertexShader: /* glsl */`in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */`
precision highp float;
uniform vec3 uSun, uRes;
uniform float uE0;
out vec4 o;
${AIR}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  float y = uv.y * uv.y, a = (uv.x - 0.5) * 6.2831853, c = sqrt(1.0 - y * y);
  vec3 L, T;
  // The eye stands 5 m over the sea.
  arScatter(vec3(0.0, AR_R + 0.005, 0.0), vec3(cos(a) * c, y, sin(a) * c), 1e9, uSun, uE0, L, T);
  o = vec4(L, 1.0);
}`,
});
const quadScene = new Scene(), quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new Mesh(new PlaneGeometry(2, 2), skyBake);
quad.frustumCulled = false;
quadScene.add(quad);

function bakeSky() {
  renderer.setRenderTarget(skyRT);
  renderer.render(quadScene, quadCam);
  renderer.setRenderTarget(null);
  // The direct sun at the surface, after the air.
  const t = sunLight([0, R_EARTH + 0.005, 0], [sun.x, sun.y, sun.z]);
  sunE.set(t[0], t[1], t[2]).multiplyScalar(E0);
  // The sky's irradiance on a flat sea: radiance times height, summed over the dome.
  if (floats) {
    const px = new Float32Array(SKY_W * SKY_H * 4);
    renderer.readRenderTargetPixels(skyRT, 0, 0, SKY_W, SKY_H, px);
    const sum = [0, 0, 0];
    for (let j = 0; j < SKY_H; j++) {
      const v = (j + 0.5) / SKY_H, y = v * v, dOmega = (2 * Math.PI / SKY_W) * (2 * v / SKY_H);
      for (let i = 0; i < SKY_W; i++) for (let c = 0; c < 3; c++) sum[c] += px[(j * SKY_W + i) * 4 + c] * y * dOmega;
    }
    skyE.set(sum[0], sum[1], sum[2]);
  } else skyE.copy(sunE).multiplyScalar(0.15);
}

/* ---------- sea ---------- */
const SKY_GLSL = /* glsl */`
uniform sampler2D uSky;
vec3 skyL(vec3 d, float lod) {
  float y = clamp(d.y, 0.0, 1.0);
  return textureLod(uSky, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, sqrt(y)), lod).rgb;
}`;
const VS = /* glsl */`
varying vec3 vW;
varying vec2 vP;
${DISP}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float r = length(position.xz);
  vec3 s = disp(w.xz, smoothstep(900.0, 300.0, r), smoothstep(150.0, 50.0, r));
  vP = w.xz;
  vW = vec3(w.x + s.x, s.y, w.z + s.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FS = /* glsl */`
precision highp float;
uniform sampler2D uD0, uD1, uD2, uD3;
uniform vec4 uSizes4, uVar;
uniform vec3 uSun, uSunE, uSkyE, uReflect, uAbsorb;
uniform float uVarFine, uHs, uFoam, uSight, uTime, uFold, uFoldW, uBreakup, uFoamGain;
varying vec3 vW;
varying vec2 vP;
const float PI = 3.14159265;
${DISP}
${SKY_GLSL}
float erfc(float x) { return 2.0 * exp(-x * x) / (2.319 * x + sqrt(4.0 + 1.52 * x * x)); }
// Smith shadowing for a Gaussian slope field with variance s2 per axis.
float lambda(float c, float s2) {
  float v = c / sqrt(max((1.0 - c * c) * 2.0 * s2, 1e-8));
  return max(0.0, (exp(-v * v) - v * sqrt(PI) * erfc(v)) / (2.0 * v * sqrt(PI)));
}
// The sun's mirror image, spread by the slopes no pixel resolves. Returns a BRDF value.
float sunGlitter(vec3 L, vec3 V, vec3 N, float s2) {
  vec3 H = normalize(L + V);
  float zH = max(dot(H, N), 1e-3), zL = max(dot(L, N), 0.01), zV = max(dot(V, N), 0.01);
  float tan2 = (1.0 - zH * zH) / (zH * zH);
  float p = exp(-0.5 * tan2 / s2) / (2.0 * PI * s2);
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
  return min(F * p / ((1.0 + lambda(zL, s2) + lambda(zV, s2)) * zV * zH * zH * zH * zH * 4.0), 4000.0);
}
// Fresnel, averaged over the slope field.
float meanFresnel(float cosV, float sigma) {
  return 0.02 + 0.98 * pow(1.0 - cosV, 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 x) { vec2 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
void main() {
  vec3 d = vW - cameraPosition;
  float dist = length(d);
  d /= dist;
  vec3 V = -d;
  // A cascade leaves the shape with distance and joins the roughness.
  float far1 = smoothstep(3500.0, 1500.0, dist), far2 = smoothstep(900.0, 300.0, dist), far3 = smoothstep(90.0, 25.0, dist);
  vec3 c = disp(vP, far1, far2);
  // Slopes come straight from the transform: R and G slope, B and A the sideways stretch.
  // Only the two long cascades break into foam; the short waves shape the light.
  vec4 g = texture2D(uD0, vP / uSizes4.x) + texture2D(uD1, vP / uSizes4.y) * far1;
  vec4 ga = g + texture2D(uD2, vP / uSizes4.z) * far2 + texture2D(uD3, vP / uSizes4.w) * far3;
  // The sideways shift squeezes a crest, so its slope steepens.
  vec2 stretch = max(1.0 + uChopK * ga.zw, 0.25);
  vec3 N = normalize(vec3(-ga.x / stretch.x, 1.0, -ga.y / stretch.y));
  // Slope variance per axis: ripples under the FFT, plus each faded cascade.
  float s2 = 0.5 * (uVarFine + (1.0 - far1) * uVar.y + (1.0 - far2) * uVar.z + (1.0 - far3) * uVar.w);
  float sigma = sqrt(s2), cosV = max(dot(V, N), 0.0);
  float Fm = meanFresnel(cosV, sigma);
  // 1. The sun in the mirror.
  vec3 col = uSunE * sunGlitter(uSun, V, N, s2) * max(dot(uSun, N), 0.0);
  // 2. The sky in the mirror, blurred by the same slopes.
  vec3 R = reflect(d, N);
  R.y = abs(R.y);
  col += Fm * skyL(R, log2(max(1.0, sigma * 163.0)));
  // 3. The water body: light that went in, scattered, and came back out.
  vec3 Ed = uSunE * max(uSun.y, 0.0) + uSkyE;
  col += (1.0 - Fm) * 0.55 * uReflect * Ed / PI;
  // A thin crest passes sunlight: the path through it is short, so little is absorbed.
  float crest = smoothstep(0.1, 0.8, c.y / max(uHs * 0.3, 0.1));
  float toSun = pow(max(dot(d, normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), 3.0);
  col += (1.0 - Fm) * uSunE * exp(-uAbsorb * 1.2) * crest * toSun * 0.02;
  // 4. Foam: a matt white layer over the water.
  // The fold measure J drops under 1 where a crest is squeezed; under uFold it breaks.
  float J = (1.0 + uChopK * g.z) * (1.0 + uChopK * g.w);
  float fresh = clamp((uFold - J) / uFoldW, 0.0, 1.0);
  float old = texture2D(uFoamMap, vP / uSizes.x).r;
  // Fresh caps sit on the upper wave; old foam drifts down and gathers in the hollows.
  float hRel = c.y / max(uHs * 0.3, 0.1);
  float upper = smoothstep(0.0, 0.6, hRel), hollow = smoothstep(0.4, -0.6, hRel);
  float amount = clamp(fresh * mix(0.4, 1.0, upper) + old * (mix(0.35, 1.0, upper) * 0.6 + hollow * 0.65), 0.0, 1.0) * uFoam * uFoamGain;
  // Buoy Business's breakup: soft, faded and smeared, never a hard edge.
  // Streaks smear the foam downwind: noise stretched along the wind, drifting with it.
  vec2 wq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  float streak = vn(wq * vec2(0.06, 0.4) + vec2(uTime * 0.12, 0.0)) * 0.65 + vn(wq * vec2(0.18, 1.2) + vec2(uTime * 0.3, 0.0)) * 0.35;
  // Two noises multiplied leave thin dark veins; breakup sets how much they show.
  float n1 = vn(vP * 0.5 + uTime * 0.08) * 2.0 - 1.0, n2 = vn(vP * 1.1 + 5.3 - uTime * 0.11) * 2.0 - 1.0;
  // A wide ramp keeps the holes soft: the foam fades into them.
  float veins = mix(0.55, mix(0.55, smoothstep(0.0, 0.45, abs(n1 * n2)), clamp(uBreakup, 0.0, 1.0)), far2);
  float total = amount * (0.35 + streak) * veins;
  // Thin streaks trail far behind the whitecaps on a rough sea.
  total += smoothstep(0.6, 0.85, streak) * clamp(old * 1.5, 0.0, 1.0) * 0.35 * veins * uFoam * uFoamGain;
  // A bright core with translucent edges.
  float foam = smoothstep(0.03, 0.9, total) * 0.85;
  vec3 Nf = normalize(N + vec3(0.0, 1.0, 0.0));
  col = mix(col, 0.75 * (uSunE * max(dot(Nf, uSun), 0.0) + uSkyE) / PI, foam);
  // 5. The air between the eye and the sea.
  float T = exp(-dist / uSight);
  col = col * T + skyL(vec3(d.x, 0.02, d.z), 2.0) * (1.0 - T);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v3 = (x = 0, y = 0, z = 0) => ({ value: new Vector3(x, y, z) });
const tex = () => ({ value: null as Texture | null });
const U = {
  uC0: tex(), uC1: tex(), uC2: tex(), uFoamMap: tex(), uSky: { value: skyRT.texture as Texture },
  uSizes: v3(SPIKE_CASCADES[0].size, SPIKE_CASCADES[1].size, SPIKE_CASCADES[2].size),
  uD0: tex(), uD1: tex(), uD2: tex(), uD3: tex(),
  uSizes4: { value: new Vector4(...SPIKE_CASCADES.map(c => c.size)) },
  uChopK: { value: 1 }, uHs: { value: 1 }, uFoam: { value: 1 }, uTime: { value: 0 }, uFold: { value: 0.7 }, uFoldW: { value: 0.1 }, uBreakup: { value: 1 }, uFoamGain: { value: 1.3 },
  uSun: { value: sun }, uSunE: { value: sunE }, uSkyE: { value: skyE },
  uReflect: v3(), uAbsorb: v3(), uVar: { value: new Vector4() }, uVarFine: { value: 0.01 }, uSight: { value: 30000 },
};
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1, 0.5, 40000);
camera.position.set(0, 4, 40);
const sea = new Mesh(ringMesh(), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U }));
sea.frustumCulled = false;
scene.add(sea);
// The sky dome shows the same map, plus the sun's disc at its true radiance.
const dome = new Mesh(new SphereGeometry(30000, 48, 24), new ShaderMaterial({
  side: BackSide, depthWrite: false, uniforms: { uSky: U.uSky, uSun: U.uSun, uSunE: U.uSunE },
  vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
precision highp float;
uniform vec3 uSun, uSunE;
varying vec3 vD;
${SKY_GLSL}
void main() {
  vec3 d = normalize(vD);
  vec3 col = skyL(d, 0.0) + uSunE / ${SUN_SR} * smoothstep(0.99998, 0.999992, dot(d, uSun));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
}));
dome.renderOrder = -1;
scene.add(dome);

/* ---------- water and weather ---------- */
// Absorption a and backscatter bb per metre, for red, green and blue.
// The water's own colour is 0.33 bb / (a + bb): the share of light that comes back.
const WATERS: Record<string, { a: number[]; bb: number[] }> = {
  ocean: { a: [0.4, 0.065, 0.025], bb: [0.0015, 0.0025, 0.004] },
  north: { a: [0.45, 0.12, 0.2], bb: [0.008, 0.01, 0.012] },
};
function setWater(key: string) {
  const w = WATERS[key];
  U.uAbsorb.value.fromArray(w.a);
  U.uReflect.value.set(...(w.a.map((a, i) => 0.33 * w.bb[i] / (a + w.bb[i])) as [number, number, number]));
}
// How many spreads above the mean a bell curve's upper share p starts (Abramowitz and Stegun 26.2.23).
const tail = (p: number) => { const t = Math.sqrt(-2 * Math.log(p)); return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t); };
const fft = createFFT(renderer, SPIKE_CASCADES, true);
U.uC0.value = fft.out(0); U.uC1.value = fft.out(1); U.uC2.value = fft.out(2);
U.uD0.value = fft.deriv(0); U.uD1.value = fft.deriv(1); U.uD2.value = fft.deriv(2); U.uD3.value = fft.deriv(3);
// At a low angle a pixel covers a long strip of sea; this keeps the slopes sharp along it.
for (let i = 0; i < 4; i++) fft.deriv(i).anisotropy = renderer.capabilities.getMaxAnisotropy();
let foamLife = 3;
function setWeather(k: number) {
  const s = seaAt(k);
  // The spike keeps waves down to 0.15 m in the FFT.
  const slope = fft.cascades.map((c, i) => { const v = fillH0(c.data, i, s.systems, SPIKE_CASCADES[i], 0.025); c.h0.needsUpdate = true; return v; });
  U.uVar.value.fromArray(slope);
  // Cox and Munk: the whole sea's slope variance from the wind at 10 m.
  // What the FFT does not carry is the ripples' share.
  const wind = 3 + 19 * k;
  U.uVarFine.value = Math.max(0.002, 0.003 + 0.00512 * wind - slope[0] - slope[1] - slope[2] - slope[3]);
  U.uChopK.value = s.chop;
  U.uHs.value = s.hs;
  // Monahan: the share of the sea under whitecaps, from the wind.
  const cover = 3.84e-6 * wind ** 3.41;
  // J is close to a bell curve round 1; its spread is the chop times the slope spread.
  // The fold limit sits where a third of the cover is breaking at once; the rest is old foam.
  const spread = s.chop * Math.sqrt(slope[0] + slope[1]);
  // The maps smooth the sharpest folds, so the measured spread is under the full one.
  U.uFold.value = 1 - 0.8 * spread * tail(Math.max(1e-6, cover / 3));
  U.uFoldW.value = 0.3 * spread;
  // More foam shows in rough weather; a high gain makes hard white blobs.
  U.uFoamGain.value = 1 + 0.5 * k;
  U.uSight.value = 40000 - 32000 * k;
  foamLife = s.foamLife;
}
function setSun() {
  const el = +$<HTMLInputElement>('elev').value * Math.PI / 180, az = +$<HTMLInputElement>('azim').value * Math.PI / 180;
  // Bearing 0 puts the sun straight ahead, over -z.
  sun.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  bakeSky();
}

/* ---------- controls and loop ---------- */
const orbit = new OrbitControls(camera, canvas);
orbit.target.set(0, 3, 0);
orbit.maxPolarAngle = Math.PI * 0.52;
$('elev').addEventListener('input', setSun);
$('azim').addEventListener('input', setSun);
$('wind').addEventListener('input', e => setWeather(+(e.target as HTMLInputElement).value));
$('water').addEventListener('change', e => setWater((e.target as HTMLSelectElement).value));
$('breakup').addEventListener('input', e => { U.uBreakup.value = +(e.target as HTMLInputElement).value; });
$('foam').addEventListener('change', e => { U.uFoam.value = (e.target as HTMLInputElement).checked ? 1 : 0; });
const setEV = () => { renderer.toneMappingExposure = 2 ** +$<HTMLInputElement>('ev').value; };
$('ev').addEventListener('input', setEV);
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize(); setEV(); setWater('ocean'); setWeather(0.45); setSun();

let last = 0, raf = 0;
function frame(now: number) {
  raf = 0;
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  U.uTime.value += dt;
  orbit.update();
  sea.position.set(camera.position.x, 0, camera.position.z);
  dome.position.copy(camera.position);
  fft.run(U.uTime.value, dt, U.uChopK.value, foamLife, U.uFold.value, U.uFoldW.value);
  U.uFoamMap.value = fft.foam();
  renderer.render(scene, camera);
  if (!document.hidden) raf = requestAnimationFrame(frame);
}
// A hidden tab stops the loop.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) { last = 0; raf = requestAnimationFrame(frame); } });
raf = requestAnimationFrame(frame);
