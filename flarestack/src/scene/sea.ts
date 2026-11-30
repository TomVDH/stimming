// The sea: one flat plane, shaded per pixel with the shared water bundle.
// The sky in the mirror is a plain gradient until step 3 of the plan.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { WATER } from '../../../shared/water.js';
import { weather } from '../../../shared/weather.js';

const VS = /* glsl */`
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`
precision highp float;
uniform float uTime, uFocal, uSwell, uChop, uSets, uFogNear, uFogFar;
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir;
varying vec3 vW;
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
  // The same fog as the scene, so the sea meets the sky at the horizon.
  col = mix(col, uBand, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v3 = () => ({ value: new Vector3() });
export const seaU = {
  uTime: { value: 0 }, uFocal: { value: 1000 },
  uSwell: { value: 0 }, uChop: { value: 0 }, uSets: { value: 0 },
  uFogNear: { value: 300 }, uFogFar: { value: 9000 },
  uZen: v3(), uMid: v3(), uBand: v3(), uDeep: v3(), uKey: v3(), uKeyDir: v3(),
};
export const sea = new Mesh(new PlaneGeometry(60000, 60000), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: seaU }));
sea.rotation.x = -Math.PI / 2;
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
}
setWeather(WEATHER0);
export function stepSea(dt: number) { seaU.uTime.value += dt; }
