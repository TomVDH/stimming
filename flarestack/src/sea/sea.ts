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
const VS = /* glsl */`
varying vec3 vW;
varying vec2 vP;
${DISP}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // A cascade fades out of the mesh where the rings are too wide for it.
  float r = length(position.xz);
  vec3 s = disp(w.xz, smoothstep(900.0, 300.0, r), smoothstep(150.0, 50.0, r));
  vP = w.xz;
  vW = vec3(w.x + s.x, s.y, w.z + s.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FS = /* glsl */`
precision highp float;
uniform float uTime, uFocal, uChop, uHs, uFoam, uFogNear, uFogFar;
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir, uFoamCol;
varying vec3 vW;
varying vec2 vP;
${WATER}
${DISP}
// The mirrored sky: the horizon band, then the palette up to the zenith.
vec3 skyAt(vec3 r) {
  return mix(uBand, mix(uMid, uZen, smoothstep(0.05, 0.6, r.y)), smoothstep(0.0, 0.07, r.y));
}
float vn(vec2 p) { return wtNoised(p).x; }
void main() {
  vec3 d = vW - cameraPosition;
  float dist = length(d);
  d /= dist;
  // Far detail fades out; roughness stands in for it, so the far sea never shimmers.
  float far1 = smoothstep(3500.0, 1500.0, dist), far2 = smoothstep(900.0, 300.0, dist);
  float e = 0.6 + dist * 0.0009;
  vec3 c = disp(vP, far1, far2);
  vec3 px = vec3(e, 0.0, 0.0) + disp(vP + vec2(e, 0.0), far1, far2) - c;
  vec3 pz = vec3(0.0, 0.0, e) + disp(vP + vec2(0.0, e), far1, far2) - c;
  vec3 n = normalize(cross(pz, px));
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(600.0, 4000.0, dist) * 0.45));
  // Ripples under the FFT's reach come from the shared chop.
  // Heavy water: weak ripples and a tight sheen, so the surface reads thick.
  float foot = wtFoot(dist, -d.y, uFocal), sig2 = 0.0004;
  vec2 fine = wtChopN(vP, uTime, foot, uChop * 0.25, 7, sig2);
  n = normalize(n + vec3(-fine.x, 0.0, -fine.y));
  sig2 += ((1.0 - far2) * 0.004 + (1.0 - far1) * 0.006) * uHs;
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  float F = wtFresnel(d, n);
  // Relief: troughs darken and crests brighten, so height reads from far away.
  float hk = smoothstep(-0.4 * uHs, 0.4 * uHs, c.y);
  // The mirror takes a grey, dimmed sky; the body stays near black.
  vec3 sk = skyAt(r);
  sk = mix(sk, vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), 0.65) * 0.5;
  vec3 col = mix(uDeep * (0.5 + 0.5 * hk), sk, F) + uKey * wtGlint(r, uKeyDir, sig2, 0.03) * F;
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
  uTime: { value: 0 }, uFocal: { value: 1000 },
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
    seaU.uHs.value = s.hs;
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
