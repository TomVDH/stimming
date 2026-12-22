// Rain: shared/precipfield.js drops in a box of air ahead of the camera, as Flare Stack draws them.
// The sky and the haze light the drops; the sun or the moon lights them on its forward lobe.
// It is its own pass after the scene, so the water's mirror never shows the drops.
import { AdditiveBlending, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { WebGLRenderer } from 'three';
import { PRECIPFIELD, PF_KINDS, pfMotion, pfRain } from '../../shared/precipfield.js';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { U } from './setup.ts';
import { deck } from './sky.ts';
import { onQuay } from './view.ts';

// The most drops: 9,000 at rain, times the downpour's count.
const N = 9000, N_MAX = Math.ceil(N * PF_KINDS.downpour.count);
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

const move = pfMotion();
const fwd = new Vector3();

export function drawRain(renderer: WebGLRenderer, camera: PerspectiveCamera, dt: number,
  wind: { x: number; z: number }, k: ReturnType<typeof pfRain>) {
  geo.instanceCount = Math.min(N_MAX, Math.round(N * k.count));
  if (geo.instanceCount === 0) return;
  mat.depthTest = onQuay();
  const drop = move(dt, wind, k);
  R.uVel.value.set(drop.vx, 0, drop.vz);
  R.uDrift.value.set(drop.x, drop.z);
  R.uFall.value = drop.fall;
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
