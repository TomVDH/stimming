// Far lightning: strikes in the storm, 6 to 14 km out, in front of the camera.
// Most strikes flash inside the cloud; some send a bolt down to the sea.
// No strike comes under Weather 0.5, or with reduced motion.
import { AdditiveBlending, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { Camera } from 'three';
import { reduced } from '../../../shared/stim.js';
import { SKY } from '../../../shared/sky.js';

// The bolt card's width and height in metres; the height is the cloud base.
const W = 520, H = 900;
// level is the flash's strength now, 0 to about 1; at is where it is.
export const strike = { level: 0, at: new Vector3(), bolt: false };
export const boltU = { uLAt: { value: new Vector3() }, uLLevel: { value: 0 }, uLSeed: { value: 0 }, uLFade: { value: 1 } };
let wait = 6, age = 99, again = 0, forced = false;
// The Dev button: a bolt now, in any weather.
export function sendStrike() { forced = true; wait = 0; }
const fwd = new Vector3();
// One flash: a fast rise and a quarter-second fall. A weaker second stroke may follow.
// Two strokes at most, 0.4 s apart: the sky never flickers faster than that.
const pulse = (t: number) => t < 0 ? 0 : Math.min(1, t / 0.03) * Math.exp(-Math.max(0, t - 0.03) / 0.22);
export function stepLightning(dt: number, weather: number, camera: Camera) {
  age += dt;
  strike.level = pulse(age) + again * pulse(age - 0.4);
  if (strike.level < 0.004) strike.level = 0;
  if (reduced() || (weather < 0.5 && !forced)) return;
  wait -= dt;
  if (wait > 0) return;
  // A harder storm strikes more often: every 14 s at first, every 3.5 s at the top.
  const k = (weather - 0.5) / 0.5;
  wait = (14 - 10.5 * k) * (0.4 + 1.2 * Math.random());
  // The strike lands in the half of the sky that the camera faces.
  camera.getWorldDirection(fwd);
  const a = Math.atan2(fwd.x, fwd.z) + (Math.random() - 0.5) * 2.4, d = 6000 + 8000 * Math.random();
  strike.bolt = forced || Math.random() < 0.3;
  forced = false;
  strike.at.set(camera.position.x + Math.sin(a) * d, strike.bolt ? 700 : 1500, camera.position.z + Math.cos(a) * d);
  again = Math.random() < 0.6 ? 0.55 : 0;
  age = 0;
  boltU.uLSeed.value = Math.random() * 40;
  boltU.uLAt.value.set(strike.at.x, 0, strike.at.z);
  // Haze takes the far bolts.
  boltU.uLFade.value = 1 - 0.6 * (d - 6000) / 8000;
}

const VS = /* glsl */`
uniform vec3 uLAt;
varying vec2 vQ;
void main() {
  // The card stands upright and turns about its own height to face the camera.
  vec3 to = cameraPosition - uLAt;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x));
  vQ = vec2(position.x, position.y + 0.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(uLAt + right * position.x * ${W.toFixed(1)} + vec3(0.0, vQ.y * ${H.toFixed(1)}, 0.0), 1.0);
}`;
const FS = /* glsl */`
precision highp float;
uniform float uLLevel, uLSeed, uLFade;
varying vec2 vQ;
${SKY}
// How far a point is from a jagged channel that runs up the card.
float channel(vec2 q, float seed, float sway) {
  float path = (skFbm(vec2(q.y * 4.0 + seed, seed * 3.1), 4) - 0.47) * sway + (skFbm(vec2(q.y * 26.0 + seed * 7.0, 1.3), 3) - 0.44) * 0.06;
  return abs(q.x - path);
}
void main() {
  // The main channel runs from the cloud to the sea; one branch leaves it half way and dies out.
  float d = channel(vQ, uLSeed, 0.55);
  float b = channel(vQ + vec2(0.12 * (0.62 - vQ.y), 0.0), uLSeed + 11.0, 0.8);
  float branch = step(vQ.y, 0.62) * smoothstep(0.2, 0.6, vQ.y);
  float core = exp(-d * 420.0) + 0.5 * branch * exp(-b * 520.0);
  float glow = exp(-d * 26.0) * 0.14;
  float edge = smoothstep(0.5, 0.35, abs(vQ.x));
  vec3 col = vec3(0.74, 0.82, 1.0) * (core * 26.0 + glow * 3.0) * uLLevel * uLFade * edge;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const boltMesh = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: boltU, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
}));
boltMesh.frustumCulled = false;
boltMesh.renderOrder = 6;
boltMesh.visible = false;
