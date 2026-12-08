// The sea: a ring mesh under the camera, shaped by a live FFT ocean.
// The ocean follows Buoy Business; the mirror and the glint come from the shared water bundle.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import type { Texture, WebGLRenderer } from 'three';
import { WATER } from '../../../shared/water.js';
import { createFFT } from './fft.ts';
import { createFoamFluid, FLUID_L } from './foamfluid.ts';
import { SKYFN, skyU } from '../scene/sky.ts';
import { TUNE } from '../tune.ts';
import { weather as air } from '../../../shared/weather.js';
import { CASCADES, fillH0, seaAt } from './spectrum.ts';

// Rings grow by GROW per step, so triangles stay about one size on screen.
const RINGS = 460, SEGS = 512, R0 = 3, GROW = 1.02;
export function ringMesh() {
  const pos = new Float32Array((RINGS + 1) * SEGS * 3), idx = new Uint32Array(RINGS * SEGS * 6);
  for (let i = 0, o = 0; i <= RINGS; i++) {
    const r = R0 * (GROW ** i - 1);
    for (let j = 0; j < SEGS; j++, o += 3) {
      const a = j / SEGS * Math.PI * 2;
      pos[o] = Math.cos(a) * r;
      pos[o + 2] = Math.sin(a) * r;
    }
  }
  for (let i = 0, o = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
    const a = i * SEGS + j, b = i * SEGS + (j + 1) % SEGS, c = a + SEGS, d = b + SEGS;
    idx[o++] = a; idx[o++] = b; idx[o++] = c;
    idx[o++] = b; idx[o++] = d; idx[o++] = c;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// The sea's shift at a point: x and z sideways, y up.
export const DISP = /* glsl */`
uniform sampler2D uC0, uC1, uC2, uFoamMap;
uniform vec3 uSizes;
uniform float uChopK;
vec3 disp(vec2 p, float f1, float f2) {
  vec3 d = texture2D(uC0, p / uSizes.x).rgb + texture2D(uC1, p / uSizes.y).rgb * f1 + texture2D(uC2, p / uSizes.z).rgb * f2;
  return vec3(d.r * uChopK, d.b, d.g * uChopK);
}`;
// Hero rollers: a few long-crested waves in one direction carry the sea's weight.
// The FFT stays as surface detail on top.
// Each roller: direction x and z, length in metres, relative height.
const ROLLERS = [[0.939, 0.343, 260, 1], [0.892, 0.453, 190, 0.6], [0.982, 0.189, 140, 0.4], [0.825, 0.565, 95, 0.25]];
const HERO = /* glsl */`
uniform float uTime, uHero, uFft;
// Code red, 0 to 1: the top of the Weather slider.
uniform float uRed;
// One roller: xy is its direction, z its length, w its relative height.
vec3 roller(vec2 p, vec4 w, float r) {
  float k = 6.2832 / w.z, om = sqrt(9.81 * k), run = dot(w.xy, p);
  float ph = k * run - om * uTime;
  // A group travels at half the wave speed, so big sets arrive and pass.
  float grp = 0.6 + 0.4 * sin(k * 0.125 * run - om * 0.0625 * uTime + w.z);
  // The height changes along the crest, so no crest is endless.
  // Code red cuts the crests short: a confused sea of peaks.
  float along = mix(0.75, 0.55, uRed) + mix(0.25, 0.45, uRed) * sin(k * mix(0.21, 0.5, uRed) * dot(vec2(-w.y, w.x), p) + w.z * 1.7);
  // A roller fades out where the mesh is too coarse for it.
  float a = uHero * w.w * grp * along * smoothstep(14.0 * w.z, 7.0 * w.z, r);
  float side = -1.6 * a * sin(ph);
  return vec3(w.x * side, a * cos(ph), w.y * side);
}
// The rogue wave: one focused crest that runs down the wind through the near rig.
// x is its crest's distance past the rig, y its height, z its wavenumber, w how hard it breaks.
uniform vec4 uRogue;
vec3 rogue(vec2 p) {
  if (uRogue.y <= 0.0) return vec3(0.0);
  float ph = uRogue.z * (dot(p, vec2(0.939, 0.343)) - uRogue.x);
  // One crest with a deep trough before and after it; it is about 700 m wide.
  float a = uRogue.y * exp(-pow(ph / 3.46, 2.0) - pow(dot(p, vec2(-0.343, 0.939)) / 350.0, 2.0));
  float side = -1.3 * a * sin(ph);
  return vec3(0.939 * side, a * cos(ph), 0.343 * side);
}
vec3 wave(vec2 p, float f1, float f2, float r) {
  return disp(p, f1, f2) * uFft + rogue(p)
    + ${ROLLERS.map(w => `roller(p, vec4(${w.map(v => v.toFixed(3)).join(', ')}), r)`).join(' + ')};
}`;
const VS = /* glsl */`
varying vec3 vW;
varying vec2 vP;
${DISP}
${HERO}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // A cascade fades out of the mesh where the rings are too wide for it.
  float r = length(position.xz);
  vec3 s = wave(w.xz, smoothstep(900.0, 300.0, r), smoothstep(150.0, 50.0, r), r);
  vP = w.xz;
  vW = vec3(w.x + s.x, s.y, w.z + s.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
// Roller foam, shared with the foam fluid: it needs uTime and the water bundle.
const SPILL = /* glsl */`
float vn(vec2 p) { return wtNoised(p).x; }
// Foam of one roller: x is the breaking crest, y the trail behind it.
vec2 spill(vec2 p, vec4 w, float r) {
  float k = 6.2832 / w.z, om = sqrt(9.81 * k), run = dot(w.xy, p);
  float ph = k * run - om * uTime;
  float grp = 0.6 + 0.4 * sin(k * 0.125 * run - om * 0.0625 * uTime + w.z);
  float along = mix(0.75, 0.55, uRed) + mix(0.25, 0.45, uRed) * sin(k * mix(0.21, 0.5, uRed) * dot(vec2(-w.y, w.x), p) + w.z * 1.7);
  // Only the tallest waves of a group break; in code red nearly all of them do.
  float big = smoothstep(mix(0.45, 0.3, uRed), mix(0.85, 0.7, uRed), grp * along) * smoothstep(14.0 * w.z, 7.0 * w.z, r) * sqrt(w.w);
  // A crest breaks in pieces along its length; code red breaks it in more, shorter pieces.
  big *= smoothstep(mix(0.3, 0.25, uRed), mix(0.6, 0.5, uRed), vn(p * mix(0.015, 0.035, uRed) + w.z));
  // t is 0 on the crest and grows behind it.
  float t = fract(-ph / 6.2832);
  // In code red the white water tumbles down the front face.
  float cap = smoothstep(mix(0.93, 0.6, uRed), 1.0, cos(ph + 0.2 - 0.55 * uRed));
  return big * vec2(cap, exp(-t * mix(5.0, 3.5, uRed)) * (1.0 - smoothstep(0.85, 1.0, t)));
}
// The rogue wave's white water: x its breaking crest, y the foam it leaves behind.
vec2 rogueSpill(vec2 p) {
  if (uRogue.w <= 0.0) return vec2(0.0);
  float xi = dot(p, vec2(0.939, 0.343)) - uRogue.x, ph = uRogue.z * xi;
  float wide = exp(-pow(dot(p, vec2(-0.343, 0.939)) / 300.0, 2.0)) * uRogue.w;
  // The crest breaks down its front face, in pieces along its length.
  float cap = smoothstep(0.7, 1.0, cos(ph - 0.35)) * (1.0 - smoothstep(2.0, 3.0, abs(ph - 0.35)));
  cap *= 0.55 + 0.45 * smoothstep(0.25, 0.6, vn(p * 0.025 + uTime * 0.1));
  // Small churning lumps tumble down the face.
  cap *= 0.55 + 0.45 * vn(p * 0.16 + vec2(uTime * 0.7, -uTime * 0.4));
  // Behind it the sea stays white for a while.
  float trail = exp(min(xi, 0.0) / 200.0) * (1.0 - smoothstep(-60.0, 0.0, xi));
  return vec2(cap, trail * 0.8) * wide;
}
vec2 spillAll(vec2 p, float r) {
  return ${ROLLERS.map(w => `spill(p, vec4(${w.map(v => v.toFixed(3)).join(', ')}), r)`).join(' + ')};
}`;
const FS = /* glsl */`
precision highp float;
uniform float uFocal, uHs, uFoam, uBreak, uFogFar;
uniform sampler2D uFluid;
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir, uFoamCol;
varying vec3 vW;
varying vec2 vP;
${WATER}
${DISP}
${HERO}
${SKYFN}
${SPILL}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.3; a *= 0.5; }
  return s / 0.9375;
}
void main() {
  vec3 d = vW - cameraPosition;
  float dist = length(d);
  d /= dist;
  // Far detail fades out, so the far sea never shimmers.
  float far1 = smoothstep(3500.0, 1500.0, dist), far2 = smoothstep(900.0, 300.0, dist);
  float e = 0.6 + dist * 0.0009;
  vec3 c = wave(vP, far1, far2, dist);
  vec3 px = vec3(e, 0.0, 0.0) + wave(vP + vec2(e, 0.0), far1, far2, dist) - c;
  vec3 pz = vec3(0.0, 0.0, e) + wave(vP + vec2(0.0, e), far1, far2, dist) - c;
  vec3 nF = normalize(cross(pz, px));
  // The broad normal skips the short waves; the mirror reads it as soft gradients.
  float eb = 3.0 + dist * 0.004;
  vec3 cb = wave(vP, far1, 0.0, dist);
  vec3 bx = vec3(eb, 0.0, 0.0) + wave(vP + vec2(eb, 0.0), far1, 0.0, dist) - cb;
  vec3 bz = vec3(0.0, 0.0, eb) + wave(vP + vec2(0.0, eb), far1, 0.0, dist) - cb;
  vec3 nB = normalize(cross(bz, bx));
  vec3 n = normalize(mix(nB, nF, 0.3));
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(600.0, 4000.0, dist) * 0.45));

  /* ---- foam amount ---- */
  // Rollers: a soft cap on each breaking crest, and a long trail behind it.
  vec2 sp = spillAll(vP, dist);
  // Small whitecaps: where the FFT surface folds, and where it folded before.
  float J = (px.x / e) * (pz.z / e) - (px.z / e) * (pz.x / e);
  float hRel = c.y / max(uHs * 0.3, 0.1);
  float upper = smoothstep(0.0, 0.6, hRel);
  float caps = clamp((0.72 - J) * 2.0, 0.0, 1.0) * mix(0.3, 1.0, upper) + texture2D(uFoamMap, vP / uSizes.x).r * 0.45;
  // Near the rig the foam fluid carries the roller foam; far off a plain trail stands in.
  vec2 fu = vP / ${FLUID_L.toFixed(1)} + 0.5;
  float inFluid = smoothstep(0.0, 0.06, 0.5 - max(abs(fu.x - 0.5), abs(fu.y - 0.5)));
  vec2 dye = texture2D(uFluid, fu).rg * inFluid;
  float amount = clamp(uBreak * (sp.x * 0.9 + sp.y * 0.75) * (1.0 - inFluid) + caps * uFoam, 0.0, 1.05);
  vec2 wq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  // Code red: the wind tears the foam into long spume streaks over the whole sea.
  if (uRed > 0.0) {
    // The streaks meander, and they gather in patches; between the patches the water is dark.
    vec2 sq = wq + vec2(0.0, 14.0 * (fbm(wq * 0.012) - 0.5));
    float spume = smoothstep(0.55, 0.85, fbm(sq * vec2(0.01, 0.09) + vec2(uTime * 0.02, 0.0)));
    spume *= smoothstep(0.35, 0.65, fbm(wq * vec2(0.004, 0.015) + 7.0));
    amount = max(amount, uRed * spume * mix(0.9, 1.2, upper));
  }

  // The rogue wave breaks white; near the rig the foam fluid carries its trail.
  vec2 rg = rogueSpill(vP);
  amount = max(amount, rg.x + rg.y * (1.0 - inFluid));

  /* ---- foam pattern ---- */
  // Long smears run along the wind; a warped fine noise breaks them softly.
  float smear = fbm(wq * vec2(0.035, 0.2) + vec2(uTime * 0.05, 0.0));
  float bub = fbm(vP * 0.8 + smear * 2.0 - uTime * 0.04);
  float pat = mix(0.5, mix(smear, bub, 0.45), 0.25 + 0.75 * far2);
  // A wide ramp: foam thins out as a smear, never as a hard edge.
  float foam = smoothstep(1.3 - amount, 1.9 - amount, pat + 0.25);
  // Fluid foam, as in Salmon run: rafts where the flow gathers it, lace at the edges.
  foam = max(foam, smoothstep(0.12, 0.55, dye.r) * (0.45 + 0.55 * dye.g)) * 0.92;
  amount = max(amount, dye.r);
  // Air under the surface turns the water milky green round the foam.
  float veil = smoothstep(0.25, 1.0, amount);

  /* ---- water ---- */
  // Gusts ruffle the water in long patches; between them it lies slick.
  float rough = smoothstep(0.35, 0.7, vn(wq * vec2(0.006, 0.02) + vec2(uTime * 0.03, 0.0)) * 0.6 + vn(wq * vec2(0.02, 0.07) - vec2(uTime * 0.05, 0.0)) * 0.4);
  rough = mix(0.5, rough, far1);
  float sig2 = 0.0004 + rough * 0.006 + ((1.0 - far2) * 0.004 + (1.0 - far1) * 0.006) * uHs;
  // Slick water mirrors at a low angle; ruffled water mirrors less, and wider.
  float F = (0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0)) * mix(1.0, 0.55, rough);
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  // The mirror shows the same sky as the dome, clouds and all; ruffled water blurs it.
  vec3 sk = mix(skyColor(r, 3), skyColor(vec3(r.x, 0.5, r.z), 2), rough * 0.7) * 0.7;
  // Relief: troughs darken and crests brighten, so height reads from far away.
  float hk = smoothstep(-0.4 * uHs, 0.4 * uHs, c.y);
  vec3 body = uDeep * (0.5 + 0.5 * hk);
  // Light passes through the thin tops of steep waves: a bottle-green glow.
  float crest = smoothstep(0.05 * uHs, 0.8 * uHs, c.y) * clamp((1.0 - nB.y) * 6.0, 0.0, 1.0);
  float toKey = 0.35 + 0.65 * pow(max(dot(normalize(d.xz), normalize(uKeyDir.xz + 1e-4)), 0.0), 2.0);
  body += vec3(0.012, 0.07, 0.056) * uKey * crest * toKey;
  // The flare shines through the wave faces between the eye and the flame.
  vec3 toF = uSFlamePos[0] - vW;
  float dF = length(toF);
  float thru = pow(max(dot(d, toF / dF), 0.0), 3.0);
  float face = clamp((1.0 - nB.y) * 5.0, 0.0, 1.0) * smoothstep(-0.2 * uHs, 0.6 * uHs, c.y);
  vec3 flameIn = uSFlameCol[0] * 4.0 * 90000.0 / (dF * dF + 90000.0);
  body += vec3(0.05, 0.22, 0.2) * flameIn * (0.3 + thru) * face;
  body = mix(body, uFoamCol * vec3(0.1, 0.24, 0.22), veil * 0.45);
  // The key light: a wide soft sheen, and a tight glint on the fine waves.
  vec3 rF = reflect(d, nF);
  rF.y = abs(rF.y);
  vec3 spec = uKey * F * (0.08 * pow(max(dot(r, uKeyDir), 0.0), 6.0) + 1.35 * wtGlint(rF, uKeyDir, sig2, 0.03));
  // Foam is matt: it hides the mirror and the glint.
  vec3 col = mix(body, sk, F * (1.0 - 0.5 * veil)) + spec * (1.0 - foam);
  col = mix(col, uFoamCol * (0.55 + 0.2 * hk + 0.25 * bub), foam);
  // From below, the surface is a dim green ceiling that the flare and the key shine through.
  if (!gl_FrontFacing) col = uDeep * 2.5 + vec3(0.05, 0.22, 0.2) * (flameIn * (0.5 + thru) + uKey * 0.04) + uFoamCol * foam * 0.12;
  // Code red: spray torn off the crests hangs low over the water and races down the wind.
  if (uRed > 0.0) {
    float y0 = max(cameraPosition.y, 0.5);
    // The spray thins over 5 m of height; this is its sum along the eye ray.
    float sum = dist * 5.0 / y0 * (1.0 - exp(-y0 / 5.0));
    float bank = 0.35 + 1.3 * smoothstep(0.35, 0.75, fbm(wq * vec2(1.0 / 160.0, 1.0 / 45.0) - vec2(uTime * 0.3, 0.0)));
    col = mix(col, mix(uBand, uFoamCol * 0.8, 0.45), (1.0 - exp(-sum * bank / 350.0)) * uRed * 0.9);
  }
  // Haze: light dies out along the eye ray, so the far sea melts into the horizon.
  float haze = 1.0 - exp(-dist / (0.62 * uFogFar));
  // Grazing rays blur the line where the sea meets the sky.
  haze = max(haze, exp(-abs(d.y) * 120.0) * smoothstep(1500.0, 6000.0, dist) * 0.9);
  // The haze takes the glow of the flames and the blast, as the sky above it does.
  // Fog: the weather's fog layer between the eye and the sea.
  haze = max(haze, skHaze(cameraPosition, vW, uSFogD, uSFogH));
  col = mix(col, uBand + skyAir(normalize(vec3(d.x, 0.0, d.z))), haze);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v3 = () => ({ value: new Vector3() });
const tex = () => ({ value: null as Texture | null });
export const seaU = {
  uTime: { value: 0 }, uFocal: { value: 1000 }, uHero: { value: 0 }, uFft: { value: 1 }, uBreak: { value: 0 },
  uC0: tex(), uC1: tex(), uC2: tex(), uFoamMap: tex(), uFluid: tex(),
  uSizes: { value: new Vector3(CASCADES[0].size, CASCADES[1].size, CASCADES[2].size) },
  uChopK: { value: 1 }, uChop: { value: 0 }, uHs: { value: 1 }, uFoam: { value: 1.3 },
  uFogFar: { value: 15000 }, uRed: { value: 0 }, uRogue: { value: new Vector4() },
  ...skyU,
  uZen: v3(), uMid: v3(), uBand: v3(), uDeep: v3(), uKey: v3(), uKeyDir: v3(), uFoamCol: v3(),
};
export const sea = new Mesh(ringMesh(), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: seaU, side: DoubleSide }));
sea.frustumCulled = false;

// The Weather slider's start: a fresh breeze.
export const WEATHER0 = 0.35;
let weather = WEATHER0, stale = true, foamLife = 3, lastT = 0;
export function setWeather(k: number) { weather = k; stale = true; }
export const seaWeather = () => weather;
// Fog, 0 to 1 on the Settings slider; the top gives about 1 km of sight.
export const FOG_MAX = 0.4;
// k: the slider; d, h, vis and sunK: the shared weather() fog values.
export const FOG = { k: 0, d: 0, h: 200, vis: 1e5, sunK: 1 };
// Fog comes in still air: calm is the share of the wind that stays.
let calm = 1;
export function setFog(k: number) {
  const w = air(weather, { fog: FOG_MAX * k });
  Object.assign(FOG, { k, d: w.fogD, h: w.fogH, vis: w.vis, sunK: w.sunK });
  stale = true;
}
// Code red, 0 to 1: the top quarter of the Weather slider turns the sea brutal (Tom, 2026-12-06).
export const codeRed = () => { const k = Math.min(1, Math.max(0, (weather - 0.75) / 0.25)); return k * k * (3 - 2 * k); };
// The wind in m/s: a breeze to a gale, then a hurricane in code red.
export const windSpeed = () => (4 + 16 * weather + 18 * codeRed()) * calm;
// A Dev row changed: the next frame works the sea state out again.
export function retune() { stale = true; }
// Heavy water moves slower than real waves of the same size.
const SLOW = 0.6;
export function stepSea(dt: number) { seaU.uTime.value += dt * SLOW; stepRogue(); }

// The rogue wave (Tom, 2026-12-06): 320 m long; its height peaks as it reaches the near rig.
const ROGUE_K = 2 * Math.PI / 320, ROGUE_C = Math.sqrt(9.81 / ROGUE_K), ROGUE_TAU = 15;
const rogue = { t0: -1e9, a0: 0, next: -1 };
// Sends a rogue wave; its crest reaches the near rig 39 s of sea time from now.
export function sendRogue() {
  rogue.t0 = seaU.uTime.value + 2.6 * ROGUE_TAU;
  // Its crest stands 22 to 30 m high, so it buries the cellar deck at 20 m.
  rogue.a0 = Math.min(30, Math.max(22, 2.2 * seaU.uHero.value));
}
export const rogueLive = () => Math.abs(seaU.uTime.value - rogue.t0) < 3 * ROGUE_TAU;
function stepRogue() {
  const t = seaU.uTime.value, tt = t - rogue.t0, live = rogueLive();
  const a = live ? rogue.a0 * Math.exp(-((tt / ROGUE_TAU) ** 2)) : 0;
  // It breaks only near its peak.
  const b = Math.min(1, Math.max(0, (a / Math.max(rogue.a0, 1) - 0.55) / 0.3));
  seaU.uRogue.value.set(ROGUE_C * tt, a, ROGUE_K, b * b * (3 - 2 * b));
  // Code red sends one soon, then one every one to two minutes of sea time.
  if (codeRed() < 0.5) { rogue.next = -1; return; }
  if (live) return;
  if (rogue.next < 0) rogue.next = t + 15 + 15 * Math.random();
  else if (t > rogue.next) { sendRogue(); rogue.next = rogue.t0 + 3 * ROGUE_TAU + 60 + 60 * Math.random(); }
}
// The rogue's height at a point; sv takes its sideways shift and speed. It matches rogue() in the shader.
const SV = new Vector4();
function rogueAt(x: number, z: number, sv = SV) {
  const r = seaU.uRogue.value;
  sv.set(0, 0, 0, 0);
  if (r.y <= 0) return 0;
  const ph = r.z * (0.939 * x + 0.343 * z - r.x), across = -0.343 * x + 0.939 * z;
  const a = r.y * Math.exp(-((ph / 3.46) ** 2) - (across / 350) ** 2);
  const s = -1.3 * a * Math.sin(ph), v = 1.3 * a * ROGUE_K * ROGUE_C * Math.cos(ph);
  sv.set(0.939 * s, 0.343 * s, 0.939 * v, 0.343 * v);
  return a * Math.cos(ph);
}

// How hard the rogue's breaking face strikes a point now, 0 to 1.
// The face runs just ahead of the crest, so each leg takes its hit in turn.
export function rogueStrike(x: number, z: number) {
  const r = seaU.uRogue.value;
  if (r.y <= 0 || r.w <= 0) return 0;
  const ph = r.z * (0.939 * x + 0.343 * z - r.x), across = -0.343 * x + 0.939 * z;
  const a = r.y * Math.exp(-((ph / 3.46) ** 2) - (across / 350) ** 2);
  return Math.max(0, 1 - Math.abs(ph - 0.3) / 0.55) * r.w * Math.min(1, a / 15);
}

// The shared water noise, as wtH and wtNoised in shared/water.js.
const fr = (v: number) => v - Math.floor(v);
function wtH(x: number, y: number) {
  let qx = fr(x * 0.1031), qy = fr(y * 0.1031), qz = fr(x * 0.1031);
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  qx += d; qy += d; qz += d;
  return fr((qx + qy) * qz);
}
function vn(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = wtH(ix, iy), b = wtH(ix + 1, iy), c = wtH(ix, iy + 1), d = wtH(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const ss = (e0: number, e1: number, x: number) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// How white the breaking crests stand at a point; r is its distance from the camera.
// It matches spill() in the shader, so spray leaves the white caps.
export function crestCap(x: number, z: number, r: number) {
  const t = seaU.uTime.value, red = seaU.uRed.value;
  let c = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len), m = mix(0.015, 0.035, red);
    let big = ss(mix(0.45, 0.3, red), mix(0.85, 0.7, red), grp * along) * ss(14 * len, 7 * len, r) * Math.sqrt(rel);
    big *= ss(mix(0.3, 0.25, red), mix(0.6, 0.5, red), vn(x * m + len, z * m + len));
    c += big * ss(mix(0.93, 0.6, red), 1, Math.cos(ph + 0.2 - 0.55 * red));
  }
  return c * seaU.uBreak.value;
}

// How tall a roller stands along its crest; it matches roller() in the shader.
function alongK(k: number, across: number, len: number) {
  const red = seaU.uRed.value;
  return 0.75 - 0.2 * red + (0.25 + 0.2 * red) * Math.sin(k * (0.21 + 0.29 * red) * across + len * 1.7);
}
// The rollers' height at a point, for the camera; it matches roller() in the shader.
export function rollerHeight(x: number, z: number) {
  // The clouds keep their own clock, so their speed can change with no jump.
  skyU.uST.value += Math.max(0, seaU.uTime.value - lastT) * TUNE.cloudSpeed;
  return seaHeight(x, z);
}
// The rollers and the rogue at a point; it touches no clock.
export function seaHeight(x: number, z: number) {
  const t = seaU.uTime.value;
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len);
    h += seaU.uHero.value * rel * grp * along * Math.cos(k * run - om * t);
  }
  return h + rogueAt(x, z);
}

// The near rig's legs on the sea: x and z in metres, and their radius.
let legXZ: [number, number][] = [], legR = 0;
export function seaLegs(xz: [number, number][], r: number) { legXZ = xz; legR = r; }
export const legsOnSea = () => ({ xz: legXZ, r: legR });
// Where the rollers carry the water that stands at a leg, and how fast; it matches roller() in the shader.
// The foam lives where the water rests, so the leg sways in the foam's frame.
function legSway(x: number, z: number, t: number, out: Vector4) {
  let sx = 0, sz = 0, vx = 0, vz = 0, h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = alongK(k, dx * z - dz * x, len);
    const a = seaU.uHero.value * rel * grp * along, side = -1.6 * a * Math.sin(ph), sv = 1.6 * a * om * Math.cos(ph);
    sx += dx * side; sz += dz * side; vx += dx * sv; vz += dz * sv; h += a * Math.cos(ph);
  }
  h += rogueAt(x, z);
  out.set(x - sx - SV.x, z - sz - SV.y, -vx - SV.z, -vz - SV.w);
  return h;
}

let fft: ReturnType<typeof createFFT> | null = null;
let fluid: ReturnType<typeof createFoamFluid> | null = null;
// Runs the wave transform for this frame; call it before the scene draws.
export function runSea(renderer: WebGLRenderer) {
  if (!fft) {
    fft = createFFT(renderer);
    seaU.uC0.value = fft.out(0);
    seaU.uC1.value = fft.out(1);
    seaU.uC2.value = fft.out(2);
    fluid = createFoamFluid(renderer, `uniform float uTime, uRed;\nuniform vec4 uRogue;\n${WATER}\n${SPILL}`,
      { uTime: seaU.uTime, uRed: seaU.uRed, uRogue: seaU.uRogue });
  }
  if (stale) {
    // A new weather value changes each wave's size and keeps its phase.
    const s = seaAt(weather);
    fft.cascades.forEach((c, i) => { fillH0(c.data, i, s.systems); c.h0.needsUpdate = true; });
    seaU.uChopK.value = s.chop;
    // Fog stills the sea through the shared weather(): 1 with no fog.
    const w0 = air(weather), wf = air(weather, { fog: FOG_MAX * FOG.k });
    calm = w0.wind > 0 ? wf.wind / w0.wind : 1;
    // Heavy weather: the rollers grow and the FFT drops to detail.
    const sm = Math.min(1, Math.max(0, (weather - 0.3) / 0.7)), ease = sm * sm * (3 - 2 * sm);
    const red = seaU.uRed.value = codeRed();
    seaU.uHero.value = 4.5 * weather ** 1.4 * TUNE.waves * (1 + 0.4 * red) * (wf.swell / w0.swell);
    seaU.uFft.value = 1 - 0.5 * ease;
    seaU.uHs.value = s.hs * seaU.uFft.value + seaU.uHero.value * 1.2;
    // Rollers start to break in a strong wind; the small whitecaps follow the FFT's share.
    const br = Math.min(1, Math.max(0, (weather - 0.3) / 0.5));
    seaU.uBreak.value = br * br * (3 - 2 * br) * TUNE.foam * calm;
    seaU.uFoam.value = 0.8 * seaU.uFft.value * TUNE.foam;
    foamLife = s.foamLife;
    seaU.uChop.value = (0.03 + 0.08 * weather + 0.06 * red) * (wf.chop / w0.chop);
    // The sky is never clear here: broken cloud in a breeze, a full deck in a storm.
    skyU.uSCover.value = (0.55 + 0.45 * weather) * (1 - TUNE.clear);
    stale = false;
  }
  // The foam fades by sea time, so a sleeping sea keeps its foam.
  const t = seaU.uTime.value;
  // The clouds keep their own clock, so their speed can change with no jump.
  skyU.uST.value += Math.max(0, t - lastT) * TUNE.cloudSpeed;
  const lastT0 = lastT;
  fft.run(t, Math.max(0, t - lastT), seaU.uChopK.value, foamLife);
  lastT = t;
  seaU.uFoamMap.value = fft.foam();
  const dt = Math.max(0, t - lastT0);
  // The legs: a wave that climbs past half its height breaks white round the leg.
  const f = fluid!;
  f.setLegR(legR);
  legXZ.forEach(([x, z], i) => {
    const h = legSway(x, z, t, f.legs[i]) / Math.max(0.4, seaU.uHero.value);
    f.climb.setComponent(i, Math.min(1, Math.max(0, (h - 0.35) / 0.5)));
  });
  // Wind and waves drift the surface slowly down the wind.
  f.drift.set(0.939, 0.343).multiplyScalar((0.15 + 0.5 * weather + 0.8 * codeRed()) * calm);
  f.step(dt, seaU.uBreak.value);
  seaU.uFluid.value = fluid!.texture();
}
