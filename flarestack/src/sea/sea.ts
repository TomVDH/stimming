// The sea: a ring mesh under the camera, shaped by a live FFT ocean.
// The ocean follows Buoy Business; the mirror and the glint come from the shared water bundle.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Texture, WebGLRenderer } from 'three';
import { WATER } from '../../../shared/water.js';
import { createFFT } from './fft.ts';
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
// One roller: xy is its direction, z its length, w its relative height.
vec3 roller(vec2 p, vec4 w, float r) {
  float k = 6.2832 / w.z, om = sqrt(9.81 * k), run = dot(w.xy, p);
  float ph = k * run - om * uTime;
  // A group travels at half the wave speed, so big sets arrive and pass.
  float grp = 0.6 + 0.4 * sin(k * 0.125 * run - om * 0.0625 * uTime + w.z);
  // The height changes along the crest, so no crest is endless.
  float along = 0.75 + 0.25 * sin(k * 0.21 * dot(vec2(-w.y, w.x), p) + w.z * 1.7);
  // A roller fades out where the mesh is too coarse for it.
  float a = uHero * w.w * grp * along * smoothstep(14.0 * w.z, 7.0 * w.z, r);
  float side = -1.6 * a * sin(ph);
  return vec3(w.x * side, a * cos(ph), w.y * side);
}
vec3 wave(vec2 p, float f1, float f2, float r) {
  return disp(p, f1, f2) * uFft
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
const FS = /* glsl */`
precision highp float;
uniform float uFocal, uChop, uHs, uFoam, uFogNear, uFogFar;
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir, uFoamCol;
varying vec3 vW;
varying vec2 vP;
${WATER}
${DISP}
${HERO}
// The mirrored sky: the horizon band, then the palette up to the zenith.
vec3 skyAt(vec3 r) {
  return mix(uBand, mix(uMid, uZen, smoothstep(0.05, 0.6, r.y)), smoothstep(0.0, 0.07, r.y));
}
float vn(vec2 p) { return wtNoised(p).x; }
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
  // Gusts ruffle the water in long patches; between them it lies slick.
  vec2 wq0 = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  float rough = smoothstep(0.35, 0.7, vn(wq0 * vec2(0.006, 0.02) + vec2(uTime * 0.03, 0.0)) * 0.6 + vn(wq0 * vec2(0.02, 0.07) - vec2(uTime * 0.05, 0.0)) * 0.4);
  rough = mix(0.5, rough, far1);
  float sig2 = 0.0004 + rough * 0.006 + ((1.0 - far2) * 0.004 + (1.0 - far1) * 0.006) * uHs;
  // Slick water mirrors at a low angle; ruffled water mirrors less, and wider.
  float F = (0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0)) * mix(1.0, 0.55, rough);
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  vec3 sk = mix(skyAt(r), mix(uMid, uZen, 0.4), rough * 0.7);
  sk = mix(sk, vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), 0.65) * 0.5;
  // Relief: troughs darken and crests brighten, so height reads from far away.
  float hk = smoothstep(-0.4 * uHs, 0.4 * uHs, c.y);
  vec3 body = uDeep * (0.5 + 0.5 * hk);
  // Light passes through the thin tops of steep waves: a bottle-green glow.
  float crest = smoothstep(0.2 * uHs, 0.9 * uHs, c.y) * clamp((1.0 - nB.y) * 6.0, 0.0, 1.0);
  float toKey = 0.35 + 0.65 * pow(max(dot(normalize(d.xz), normalize(uKeyDir.xz + 1e-4)), 0.0), 2.0);
  body += vec3(0.008, 0.045, 0.036) * uKey * crest * toKey;
  // The key light: a wide soft sheen, and a tight glint on the fine waves.
  vec3 rF = reflect(d, nF);
  rF.y = abs(rF.y);
  vec3 col = mix(body, sk, F) + uKey * F * (0.05 * pow(max(dot(r, uKeyDir), 0.0), 6.0) + wtGlint(rF, uKeyDir, sig2, 0.03));
  // Whitecaps, after Buoy Business: foam where the surface folds, on the upper wave.
  float J = (px.x / e) * (pz.z / e) - (px.z / e) * (pz.x / e);
  float hRel = c.y / max(uHs * 0.3, 0.1);
  float upper = smoothstep(0.0, 0.6, hRel), hollow = smoothstep(0.4, -0.6, hRel);
  float fresh = clamp((0.72 - J) * 3.0, 0.0, 1.0) * mix(0.4, 1.0, upper);
  // Old foam stays where a crest broke, and gathers in the hollows.
  float old = texture2D(uFoamMap, vP / uSizes.x).r;
  float mask = clamp(fresh + old * (mix(0.35, 1.0, upper) * 0.6 + hollow * 0.65), 0.0, 1.0) * uFoam;
  // Streaks run downwind; two noises multiplied cut holes, so foam reads as lace.
  vec2 wq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  float streak = vn(wq * vec2(0.06, 0.4) + vec2(uTime * 0.12, 0.0)) * 0.65 + vn(wq * vec2(0.18, 1.2) + vec2(uTime * 0.3, 0.0)) * 0.35;
  float n1 = vn(vP * 0.5 + uTime * 0.08) * 2.0 - 1.0, n2 = vn(vP * 1.1 + 5.3 - uTime * 0.11) * 2.0 - 1.0;
  float cells = mix(0.55, smoothstep(0.02, 0.2, abs(n1 * n2)), far2);
  float total = mask * (0.35 + streak) * cells;
  // Thin streaks trail behind the whitecaps on a rough sea.
  total += smoothstep(0.6, 0.85, streak) * clamp(old * 1.5, 0.0, 1.0) * 0.35 * cells * uFoam;
  float foam = smoothstep(0.05, 0.6, total) * 0.9;
  col = mix(col, uFoamCol, foam);
  // The same fog as the scene, so the sea meets the sky at the horizon.
  col = mix(col, uBand, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v3 = () => ({ value: new Vector3() });
const tex = () => ({ value: null as Texture | null });
export const seaU = {
  uTime: { value: 0 }, uFocal: { value: 1000 }, uHero: { value: 0 }, uFft: { value: 1 },
  uC0: tex(), uC1: tex(), uC2: tex(), uFoamMap: tex(),
  uSizes: { value: new Vector3(CASCADES[0].size, CASCADES[1].size, CASCADES[2].size) },
  uChopK: { value: 1 }, uChop: { value: 0 }, uHs: { value: 1 }, uFoam: { value: 1.3 },
  uFogNear: { value: 300 }, uFogFar: { value: 9000 },
  uZen: v3(), uMid: v3(), uBand: v3(), uDeep: v3(), uKey: v3(), uKeyDir: v3(), uFoamCol: v3(),
};
export const sea = new Mesh(ringMesh(), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: seaU }));
sea.frustumCulled = false;

// The Weather slider's start: a fresh breeze.
export const WEATHER0 = 0.35;
let weather = WEATHER0, stale = true, foamLife = 3, lastT = 0;
export function setWeather(k: number) { weather = k; stale = true; }
// Heavy water moves slower than real waves of the same size.
const SLOW = 0.6;
export function stepSea(dt: number) { seaU.uTime.value += dt * SLOW; }

// The rollers' height at a point, for the camera; it matches roller() in the shader.
export function rollerHeight(x: number, z: number) {
  const t = seaU.uTime.value;
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = 0.75 + 0.25 * Math.sin(k * 0.21 * (dx * z - dz * x) + len * 1.7);
    h += seaU.uHero.value * rel * grp * along * Math.cos(k * run - om * t);
  }
  return h;
}

let fft: ReturnType<typeof createFFT> | null = null;
// Runs the wave transform for this frame; call it before the scene draws.
export function runSea(renderer: WebGLRenderer) {
  if (!fft) {
    fft = createFFT(renderer);
    seaU.uC0.value = fft.out(0);
    seaU.uC1.value = fft.out(1);
    seaU.uC2.value = fft.out(2);
  }
  if (stale) {
    // A new weather value changes each wave's size and keeps its phase.
    const s = seaAt(weather);
    fft.cascades.forEach((c, i) => { fillH0(c.data, i, s.systems); c.h0.needsUpdate = true; });
    seaU.uChopK.value = s.chop;
    // Heavy weather: the rollers grow and the FFT drops to detail.
    const sm = Math.min(1, Math.max(0, (weather - 0.3) / 0.7)), ease = sm * sm * (3 - 2 * sm);
    seaU.uHero.value = 4.5 * weather ** 1.4;
    seaU.uFft.value = 1 - 0.5 * ease;
    seaU.uHs.value = s.hs * seaU.uFft.value + seaU.uHero.value * 1.2;
    // Foam is off in heavy weather until the shape is right.
    seaU.uFoam.value = 1.3 * (1 - Math.min(1, Math.max(0, (weather - 0.4) / 0.3)));
    foamLife = s.foamLife;
    seaU.uChop.value = 0.03 + 0.08 * weather;
    stale = false;
  }
  // The foam fades by sea time, so a sleeping sea keeps its foam.
  const t = seaU.uTime.value;
  fft.run(t, Math.max(0, t - lastT), seaU.uChopK.value, foamLife);
  lastT = t;
  seaU.uFoamMap.value = fft.foam();
}
