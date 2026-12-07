// Rain: shared/precipfield.js drops in a box of air ahead of the camera, as Flare Stack draws them.
// The sky and the haze light the drops; the sun or the moon lights them on its forward lobe.
// It is its own pass after the scene, so the water's mirror never shows the drops.
import { AdditiveBlending, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { WebGLRenderer } from 'three';
import { PRECIPFIELD, PF_RAIN } from '../../shared/precipfield.js';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { RIGHT } from '../../shared/megacity/roads.js';
import { U } from './setup.ts';
import { deck } from './sky.ts';

// Flare Stack's kinds; the rain eases from drizzle through rain to a downpour.
const DRIZZLE = { ...PF_RAIN, fall: 3.2, radius: 0.0004, radiusVar: 0.0003, lobe: 0.85, count: 1.7, gain: 0.8 };
const RAIN = { ...PF_RAIN, count: 1, gain: 1 };
const DOWNPOUR = { ...PF_RAIN, fall: 9.6, radius: 0.0016, radiusVar: 0.0014, lobe: 0.78, count: 2.6, gain: 1.1 };
type Kind = typeof RAIN;
const KEYS = ['fall', 'radius', 'radiusVar', 'lobe', 'count', 'gain', 'expo'] as const;
const blend = (a: Kind, b: Kind, t: number) => Object.fromEntries(KEYS.map(k => [k, a[k] + (b[k] - a[k]) * t])) as Kind;
// Air 0 to 0.4 is drizzle to rain; 0.4 to 1 is rain to a downpour.
const kindAt = (air: number) => air < 0.4 ? blend(DRIZZLE, RAIN, air / 0.4) : blend(RAIN, DOWNPOUR, (air - 0.4) / 0.6);

// The most drops: 9,000 at rain, times the downpour's count.
const N = 9000, N_MAX = Math.ceil(N * DOWNPOUR.count);
// The box of air, in metres; its middle stands 15 m ahead of the camera.
const SIZE = new Vector3(40, 26, 40), AHEAD = 15;

const VS = /* glsl */`
${PRECIPFIELD}
${SHADE_GLSL}
uniform vec3 uSky, uFogC, uKeyC, uKeyD, uVel, uCam, uLo, uSize;
uniform vec2 uRes, uDrift;
uniform float uFall, uGain;
// uKind: fall speed, drop radius, its spread, exposure. uLobe: the forward lobe.
uniform vec4 uKind;
uniform float uLobe;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5);
  vec3 r2 = pfHash3(id * 2.91 + 7.0);
  float spd = 0.8 + 0.4 * r2.x;
  // The box wraps, so the drops hold their place as the camera moves.
  vec3 p = pfPlace(r, uLo, uSize, uDrift * spd, uFall * spd, vec3(0.0));
  vec3 vel = vec3(uVel.x, -uKind.x, uVel.z) * spd;
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.w, 1.0);
  if (c1.w < 0.4 || c0.w < 0.4) { gl_Position = pfOff; return; }
  vec3 v = normalize(uCam - p);
  // The sky and the haze light the drop from all sides.
  vec3 rad = (uSky + uFogC) * 0.5;
  // The sun or the moon lights it on the forward lobe; a cloud's shadow takes that away.
  rad += uKeyC * 3.1416 * pfPhase(dot(-uKeyD, v), uLobe) * cdShade(p, uKeyD);
  rad *= 0.05;
  float pxPerM = uRes.y * projectionMatrix[1][1] / (2.0 * c1.w);
  float rad0 = (uKind.y + uKind.z * r.x) * pxPerM;
  float w = pfWidth(rad0, 0.0, 26.0);
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfPlaneCorner(position.xy), uRes, 0.0);
  vQ = s.q; vLen = s.len; vW = s.w;
  // The drops thin out at the far side of the box, so its edge does not show.
  float edge = 1.0 - smoothstep(0.7, 1.0, c1.w / (uSize.x * 1.1));
  vCol = rad * edge * pfSpread(rad0, s.len, s.w) * uGain;
  gl_Position = s.pos;
}`;
const FS = /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

const R = {
  uSky: U.uSky, uFogC: U.uFogC, uKeyC: U.uKeyC, uKeyD: U.uKeyD,
  uVel: { value: new Vector3() }, uCam: { value: new Vector3() }, uLo: { value: new Vector3() }, uSize: { value: SIZE },
  uRes: { value: new Vector2(1, 1) }, uDrift: { value: new Vector2() }, uFall: { value: 0 }, uGain: { value: 1 },
  uKind: { value: new Vector4() }, uLobe: { value: 0.8 },
  ...deck.shadeU,
};
const quad = new PlaneGeometry(1, 1), geo = new InstancedBufferGeometry();
geo.index = quad.index;
geo.setAttribute('position', quad.attributes.position);
geo.instanceCount = 0;
const mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: R, transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false });
const mesh = new Mesh(geo, mat);
mesh.frustumCulled = false;
const scene = new Scene();
scene.add(mesh);
// The main camera's near plane stands at 20 m; the drops need a near one.
const near = new PerspectiveCamera();

// The air's state: weather()'s rain in the air and its wind in m/s.
const AIR = { air: 0, wind: 0, kind: RAIN, t: NaN };
const fwd = new Vector3();

// Sets the rain from weather()'s air and wind.
export function setRain(air: number, wind: number) {
  AIR.air = air;
  AIR.wind = wind;
  AIR.kind = kindAt(air);
  geo.instanceCount = air > 0 ? Math.min(N_MAX, Math.round(N * AIR.kind.count * air)) : 0;
}

// Draws the rain over the frame at time t; no rain draws nothing.
// The drops move only as t moves, so a sleeping page rests.
export function drawRain(renderer: WebGLRenderer, camera: PerspectiveCamera, t: number) {
  if (geo.instanceCount === 0) return;
  const dt = Number.isNaN(AIR.t) ? 0 : Math.min(0.1, Math.max(0, t - AIR.t));
  AIR.t = t;
  const k = AIR.kind;
  // The wind blows across the view, from right to left.
  R.uVel.value.set(-RIGHT[0] * AIR.wind, 0, -RIGHT[1] * AIR.wind);
  R.uDrift.value.x += R.uVel.value.x * dt;
  R.uDrift.value.y += R.uVel.value.z * dt;
  R.uFall.value += k.fall * dt;
  R.uKind.value.set(k.fall, k.radius, k.radiusVar, k.expo);
  R.uLobe.value = k.lobe;
  R.uGain.value = 2600 * k.gain;
  renderer.getDrawingBufferSize(R.uRes.value);
  near.copy(camera);
  near.near = 0.3;
  near.far = 200;
  near.updateProjectionMatrix();
  near.getWorldPosition(R.uCam.value);
  near.getWorldDirection(fwd);
  R.uLo.value.copy(R.uCam.value).addScaledVector(fwd, AHEAD).addScaledVector(SIZE, -0.5);
  const clear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.render(scene, near);
  renderer.autoClear = clear;
}

export const freeRain = () => { geo.dispose(); quad.dispose(); mat.dispose(); };
