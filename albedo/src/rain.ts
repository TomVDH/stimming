// Rain on the frame: shared/precip.js streaks, drawn over the finished scene.
// It is its own pass, so the water's mirror never shows the streaks.
import { AdditiveBlending, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2 } from 'three';
import type { Camera, WebGLRenderer } from 'three';
import { PRECIP, precipDir } from '../../shared/precip.js';
import { U } from './setup.ts';

// air is weather()'s rain in the air, 0 to 1; dir is the fall on the frame.
const R = {
  uAir: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uDir: { value: new Vector2(0, -1) },
  uFogC: U.uFogC, uLampK: U.uLampK,
};
const VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FS = /* glsl */`
uniform float uAir, uT, uAsp, uLampK;
uniform vec2 uDir;
uniform vec3 uFogC;
varying vec2 vUv;
${PRECIP}
void main() {
  float w = ppRain(vUv, uAsp, uT, uAir, uDir, 3);
  // The drops take the haze's light; at night the quay's lamps below light them too.
  vec3 lit = uFogC * 0.3 + vec3(1.0, 0.5, 0.14) * uLampK * 0.08 * smoothstep(0.7, 0.0, vUv.y);
  gl_FragColor = vec4(lit * w, 1.0);
}`;
const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: R,
  depthTest: false, depthWrite: false, blending: AdditiveBlending,
}));
quad.frustumCulled = false;
const scene = new Scene();
scene.add(quad);

// Sets the rain from weather()'s air and wind.
export function setRain(air: number, wind: number) {
  R.uAir.value = air;
  const [x, y] = precipDir(wind);
  R.uDir.value.set(x, y);
}

// Draws the rain over the frame; no rain draws nothing.
export function drawRain(renderer: WebGLRenderer, camera: Camera, t: number, asp: number) {
  if (R.uAir.value <= 0) return;
  R.uT.value = t;
  R.uAsp.value = asp;
  const clear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.render(scene, camera);
  renderer.autoClear = clear;
}

export const freeRain = () => { quad.geometry.dispose(); (quad.material as ShaderMaterial).dispose(); };
