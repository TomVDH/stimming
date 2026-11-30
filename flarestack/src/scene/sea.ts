// The sea: a ring mesh under the camera, lifted by the swell.
// The shared water bundle shades it per pixel.
// The sky in the mirror is a plain gradient until step 3 of the plan.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import { WATER } from '../../../shared/water.js';
import { weather } from '../../../shared/weather.js';

// Rings grow by GROW per step, so triangles stay about one size on screen.
const RINGS = 260, SEGS = 384, R0 = 3, GROW = 1.036;
function ringMesh() {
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

const VS = /* glsl */`
uniform float uTime, uSwell, uSets;
varying vec3 vW;
varying float vH;
${WATER}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // A wave shorter than two ring steps fades out of the height.
  float foot = length(position.xz) * 0.02;
  w.y = wtSwell(w.xz, uTime, foot, uSwell * wtSets(w.xz, uTime, uSets)).z;
  vW = w.xyz;
  vH = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`
precision highp float;
uniform float uTime, uFocal, uSwell, uChop, uSets, uFoam, uFogNear, uFogFar;
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir, uFoamCol;
varying vec3 vW;
varying float vH;
${WATER}
// The mirrored sky: the horizon band, then the palette up to the zenith.
vec3 skyAt(vec3 r) {
  return mix(uBand, mix(uMid, uZen, smoothstep(0.05, 0.6, r.y)), smoothstep(0.0, 0.07, r.y));
}
void main() {
  vec3 d = vW - cameraPosition;
  float dist = length(d);
  d /= dist;
  float foot = wtFoot(dist, -d.y, uFocal);
  float sig2;
  vec2 slope = wtWavesN(vW.xz, uTime, foot, uSwell, uChop, uSets, 7, sig2);
  vec3 n = wtNormal(slope);
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  float F = wtFresnel(d, n);
  vec3 col = mix(uDeep, skyAt(r), F) + uKey * wtGlint(r, uKeyDir, sig2, 0.03) * F;
  // Whitecaps, after Fog horn: foam on the highest crests, torn into streaks.
  if (uFoam > 0.0) {
    vec2 p = vW.xz;
    float tall = vH / max(uSwell * 16.0, 0.05);
    // Far foam loses its streaks and keeps its cover, so it never aliases.
    float lump = mix(wtNoised(p * 0.3 + vec2(uTime * 0.25, 0.0)).x, 0.5, smoothstep(2.0, 10.0, foot));
    float near = 1.0 - smoothstep(0.5, 2.5, foot);
    float torn = smoothstep(0.34, 0.62, wtNoised(p * vec2(0.5, 1.7) + vec2(uTime * 0.4, 0.0)).x);
    // Fine holes make lace of the streaks, where a pixel can show them.
    torn *= 1.0 - 0.6 * near * smoothstep(0.45, 0.7, wtNoised(p * vec2(2.3, 5.1) + vec2(uTime * 0.6, 3.0)).x);
    torn = mix(0.35, torn, near);
    float foam = smoothstep(0.45, 0.85, tall + (lump - 0.5) * 0.9) * torn * uFoam * (1.0 - smoothstep(30.0, 150.0, foot));
    col = mix(col, uFoamCol, min(1.0, foam * 1.15));
  }
  // The same fog as the scene, so the sea meets the sky at the horizon.
  col = mix(col, uBand, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v3 = () => ({ value: new Vector3() });
export const seaU = {
  uTime: { value: 0 }, uFocal: { value: 1000 },
  uSwell: { value: 0 }, uChop: { value: 0 }, uSets: { value: 0 }, uFoam: { value: 0 },
  uFogNear: { value: 300 }, uFogFar: { value: 9000 },
  uZen: v3(), uMid: v3(), uBand: v3(), uDeep: v3(), uKey: v3(), uKeyDir: v3(), uFoamCol: v3(),
};
export const sea = new Mesh(ringMesh(), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: seaU }));
sea.frustumCulled = false;

// The Weather slider's start: a fresh breeze.
export const WEATHER0 = 0.35;
// Open-sea gain over weather()'s lake values.
const OCEAN = 2.2;
export function setWeather(k: number) {
  const w = weather(k);
  seaU.uSwell.value = w.swell * OCEAN;
  seaU.uChop.value = w.chop;
  seaU.uSets.value = w.sets;
  // Whitecaps start at a strong breeze and cover most crests in a storm.
  const f = Math.min(1, Math.max(0, (k - 0.3) / 0.6));
  seaU.uFoam.value = f * f * (3 - 2 * f);
}
setWeather(WEATHER0);
export function stepSea(dt: number) { seaU.uTime.value += dt; }
