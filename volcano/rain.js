// Volcano's rain, and the ash that falls under dread: shared/precipfield.js drops in a box of air ahead of the camera.
// The dim sky lights them from all sides. The vent, the flash and the bolts light them from behind.
import * as THREE from 'three';
import { PRECIPFIELD, PF_KINDS, pfMotion } from '../shared/precipfield.js';

// The most drops: 7,000 at rain, times the downpour's count.
const N = 7000, N_MAX = Math.ceil(N * PF_KINDS.downpour.count);
// The box of air, in metres; its middle stands 21 m ahead of the camera.
const SIZE = new THREE.Vector3(56, 34, 40), AHEAD = 21;

const VS = ash => /* glsl */`
${PRECIPFIELD}
uniform vec3 uCam, uLight, uBoltPos, uRainSky, uCSky, uKeyC, uHorizon, uVel, uLo, uSize;
uniform vec2 uFrame, uDrift;
uniform float uFall, uGain, uHeat, uFlash, uBolt, uLobe, uTime;
// A flake's loop: its size, its speed and the spread of that.
uniform vec3 uLoop;
// Fall speed, drop radius, its spread, exposure.
uniform vec4 uKind;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen, vW, vA;
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5), r2 = pfHash3(id * 2.91 + 7.0);
  float spd = 0.8 + 0.4 * r2.x;
  vec3 p = pfPlace(r, uLo, uSize, uDrift * spd, uFall * spd, ${ash ? 'pfFlutter(uTime, uLoop.y + uLoop.z * r2.y, r2.z * 6.283, uLoop.x)' : 'vec3(0.0)'});
  vec3 vel = vec3(uVel.x, -uKind.x, uVel.z) * spd;
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.w, 1.0);
  if (c1.w < 5.2 || c0.w < 5.2) { gl_Position = pfOff; return; }
  vec3 v = normalize(uCam - p);
  // The sky lights them from all sides.
  vec3 rad = uRainSky;
  // The fire stands far behind the drops, so they shine on their forward lobe.
  rad += vec3(1.0, 0.33, 0.07) * (uHeat * 0.09 + uFlash * 0.6) * (0.05 + pfPhase(dot(normalize(p - uLight), v), uLobe));
  rad += vec3(0.62, 0.68, 1.0) * uBolt * 0.5 * (0.08 + pfPhase(dot(normalize(p - uBoltPos), v), uLobe));
  float pxPerM = uFrame.y * projectionMatrix[1][1] / (2.0 * c1.w), rad0 = (uKind.y + uKind.z * r.x) * pxPerM;
  PfStreak s = pfStreak(pfPx(c0, uFrame), pfPx(c1, uFrame), pfWidth(rad0, 0.0, 26.0), pfPlaneCorner(position.xy), uFrame, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  // The drops thin out at the far side of the box, so its edge does not show.
  vA = (1.0 - smoothstep(0.7, 1.0, c1.w / ${(AHEAD + 20).toFixed(1)})) * pfSpread(rad0, s.len, s.w);
  vCol = ${ash
    // Ash is grey and covers what is behind it.
    ? 'uHorizon * 0.42 + uCSky * 0.2 + uKeyC * 0.05 + vec3(1.0, 0.33, 0.07) * (uHeat * 0.02 + uFlash * 0.1) + vec3(0.62, 0.68, 1.0) * uBolt * 0.1'
    : 'rad * vA * uGain'};
  gl_Position = s.pos;
}`;
const FS = ash => /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen, vW, vA;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = ${ash ? 'vec4(vCol, a * min(vA * 4.0, 0.8))' : 'vec4(vCol * a, 1.0)'};
}`;

/** U holds the scene's shared uniforms: the camera, the vent's light, the bolts and the frame. */
export function makeRain(U, { ash = false } = {}) {
  const own = {
    uVel: { value: new THREE.Vector3() }, uLo: { value: new THREE.Vector3() }, uSize: { value: SIZE }, uDrift: { value: new THREE.Vector2() },
    uFall: { value: 0 }, uGain: { value: 1 }, uLobe: { value: 0.8 }, uKind: { value: new THREE.Vector4() }, uTime: { value: 0 }, uLoop: { value: new THREE.Vector3() },
  };
  const quad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VS(ash), fragmentShader: FS(ash), uniforms: { ...U, ...own }, transparent: true, blending: ash ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false }));
  mesh.frustumCulled = false;
  // The clouds' composite writes its depth first.
  mesh.renderOrder = 6;
  const move = pfMotion(), fwd = new THREE.Vector3();
  return {
    mesh,
    /** One frame: k is pfRain()'s values, wind in m/s. */
    step(dt, wind, k, camera) {
      geo.instanceCount = Math.min(N_MAX, Math.round(N * k.count));
      mesh.visible = geo.instanceCount > 0;
      if (!mesh.visible) return;
      const drop = move(dt, wind, k);
      own.uVel.value.set(drop.vx, 0, drop.vz);
      own.uDrift.value.set(drop.x, drop.z);
      own.uFall.value = drop.fall;
      own.uKind.value.set(k.fall, k.radius, k.radiusVar, k.expo);
      own.uTime.value += dt;
      own.uLoop.value.set(k.flutter ?? 0, k.rate ?? 0, k.rateVar ?? 0);
      own.uLobe.value = k.lobe;
      own.uGain.value = 2600 * k.gain;
      camera.getWorldDirection(fwd);
      own.uLo.value.copy(camera.position).addScaledVector(fwd, AHEAD).addScaledVector(SIZE, -0.5);
    },
  };
}
