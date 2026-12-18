// @ts-check
// Sonder: rain and snow that fall in the world, between the eye and past the hero.
// The drops are shared/precipfield.js; this file places the crowd and lights it.
// Boxes of drops stand along the line of sight, so a swing moves near drops fast.
import * as THREE from 'three';
import { PRECIPFIELD, PF_KINDS } from '../shared/precipfield.js';

/** Live values: each kind starts as its shared preset. light: gain. amount: share of the crowd. */
export const RAIN = { ...PF_KINDS.rain, light: 1, amount: 1 };
export const SNOW = { ...PF_KINDS.snow, radius: 0.004, light: 1, amount: 1 };

// How far each box stands from the eye, as a share of the hero's distance.
const AT = [0.07, 0.13, 0.22, 0.36, 0.55, 0.78, 1.0, 1.35];
const EACH = 2600;
// The lens the crowd sizes were tuned at: the opening view's field, in degrees.
const REF_FOV = 6;

const VS = /* glsl */`
${PRECIPFIELD}
attribute vec3 aSeed;
attribute vec2 aSeed2;
uniform vec3 uBox, uPhase, uVel, uEye, uSky, uLampC, uLampP;
uniform vec2 uRes;
uniform float uSize, uT, uGain, uFogD, uFocus;
// uKind: radius, its spread, exposure, lobe. uFlut: size, rate, rate spread.
uniform vec4 uKind;
uniform vec3 uFlut;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float ph = aSeed2.x * 6.283, rate = uFlut.y + uFlut.z * aSeed2.y;
  vec3 lo = uBox - 0.5 * uSize;
  vec3 p = pfPlace(aSeed, lo, vec3(uSize), uPhase.xz * uSize, -uPhase.y * uSize, pfFlutter(uT, rate, ph, uFlut.x));
  vec3 vel = uVel * (0.9 + 0.2 * aSeed2.y) + pfFlutterVel(uT, rate, ph, uFlut.x);
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.z, 1.0);
  if (c1.w < 2.0 || c0.w < 2.0) { gl_Position = pfOff; return; }
  // A drop fades at the faces of its box, so none pops.
  vec3 e = abs(p - uBox) / (0.5 * uSize);
  float edge = 1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z)));
  vec3 v = normalize(uEye - p), dl = p - vec3(uLampP.x, p.y, uLampP.z);
  float d2 = dot(dl, dl);
  // The tower's windows light the drops from behind; the sky fills them.
  vec3 rad = uSky + uLampC * pfPoint(1.0, d2, 900.0, 0.004) * pfPhase(dot(dl * inversesqrt(max(d2, 1.0)), v), uKind.w);
  float pxPerM = uRes.y * projectionMatrix[1][1] / (2.0 * c1.w);
  float rad0 = (uKind.x + uKind.y * aSeed.x) * pxPerM;
  float w = pfWidth(rad0, pfCoc(c1.w, uFocus, 0.0011, uRes.y), 7.0);
  // The lens cuts near buildings away, but never a drop.
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfPlaneCorner(position.xy), uRes, max(c1.z / c1.w, -0.999));
  vQ = s.q; vLen = s.len; vW = s.w;
  vCol = rad * edge * exp(-uFogD * c1.w) * pfSpread(rad0, s.len, s.w) * uGain;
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
  gl_FragColor = vec4(min(vCol * a, vec3(4.0)), 1.0);
}`;

/**
 * @param {<T>(o: T) => T} keep Takes what the page frees at its end.
 * @param {{ uFogC: { value: THREE.Vector3 }, uHazeD: { value: number } }} U The page's sky colour and haze.
 */
export function makePrecip(keep, U) {
  const group = new THREE.Group();
  const geo = keep(new THREE.InstancedBufferGeometry()), plane = new THREE.PlaneGeometry(1, 1);
  geo.index = plane.index;
  geo.setAttribute('position', plane.getAttribute('position'));
  const a = new Float32Array(EACH * 3), b = new Float32Array(EACH * 2);
  for (let i = 0; i < a.length; i++) a[i] = Math.random();
  for (let i = 0; i < b.length; i++) b[i] = Math.random();
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 3));
  geo.setAttribute('aSeed2', new THREE.InstancedBufferAttribute(b, 2));
  const all = { uEye: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uLampC: { value: new THREE.Vector3(1, 0.72, 0.42) }, uLampP: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uFocus: { value: 190 }, uFogD: U.uHazeD };
  const make = kind => {
    const own = { uVel: { value: new THREE.Vector3() }, uKind: { value: new THREE.Vector4() }, uFlut: { value: new THREE.Vector3() } };
    const boxes = AT.map(at => {
      const u = { ...all, ...own, uGain: { value: 0 }, uBox: { value: new THREE.Vector3() }, uPhase: { value: new THREE.Vector3(Math.random(), Math.random(), Math.random()) }, uSize: { value: 1 } };
      const g = keep(geo.clone());
      const mesh = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
      mesh.frustumCulled = false;
      mesh.renderOrder = 20;
      mesh.name = 'precip';
      group.add(mesh);
      return { at, u, g, mesh, was: new THREE.Vector3(), set: false };
    });
    return { kind, own, boxes };
  };
  const falls = [make(RAIN), make(SNOW)], ahead = new THREE.Vector3(), now = new THREE.Vector3();
  return {
    group,
    /**
     * Moves the drops. The scene needs no draw when both amounts are 0.
     * @param {number} dt Seconds since the last step.
     * @param {number} t The clock, in seconds.
     * @param {{ camera: THREE.PerspectiveCamera, dist: number, hero: { x: number, z: number }, rain: number, snow: number, wind: number, w: number, h: number }} v
     *   dist: metres from the eye to the hero. rain, snow: 0 to 1. wind: metres a second.
     */
    step(dt, t, { camera, dist, hero, rain, snow, wind, w, h }) {
      all.uT.value = t % 1000;
      all.uRes.value.set(w, h);
      all.uFocus.value = dist;
      all.uEye.value.copy(camera.position);
      all.uLampP.value.set(hero.x, 0, hero.z);
      all.uSky.value.copy(U.uFogC.value).multiplyScalar(0.5).addScalar(0.004);
      camera.getWorldDirection(ahead);
      const tan = Math.tan(camera.fov * Math.PI / 360), tanRef = Math.tan(REF_FOV * Math.PI / 360), wide = Math.hypot(1, camera.aspect);
      [rain, snow].forEach((amount, i) => {
        const { kind: K, own, boxes } = falls[i], on = amount > 0 && K.amount > 0;
        // Drops fall at their true speed, so every lens shows the same rain.
        own.uVel.value.set(wind * (i ? 0.6 : 1), -K.fall, wind * 0.25);
        // A long lens takes a faster shutter, so near streaks stay short.
        own.uKind.value.set(K.radius, K.radiusVar, K.expo * Math.min(1, Math.max(0.2, tan / tanRef)), K.lobe);
        own.uFlut.value.set(K.flutter, K.rate, K.rateVar);
        const gain = K.light * K.gain * (i ? 260 : 1500);
        for (const x of boxes) {
          x.mesh.visible = on;
          if (!on) { x.set = false; continue; }
          const d = dist * x.at, size = Math.max(6, 2 * tan * d * wide * 1.5), ref = Math.max(6, 2 * tanRef * d * wide * 1.5);
          // The box holds one density of drops in the world, so its count follows its volume.
          const want = EACH * (0.12 + 0.88 * amount) * K.amount * (i ? 0.5 : 0.6) * (size / ref) ** 3;
          x.g.instanceCount = Math.min(EACH, Math.max(1, Math.round(want)));
          // Past the budget the rest is haze: the storm's haze already holds it.
          x.u.uGain.value = gain;
          now.copy(camera.position).addScaledVector(ahead, d);
          // The box follows the eye; the drops hold their place in the world.
          const p = x.u.uPhase.value;
          if (x.set) {
            p.addScaledVector(own.uVel.value, dt / size).addScaledVector(now, -1 / size).addScaledVector(x.was, 1 / size);
            p.set(p.x - Math.floor(p.x), p.y - Math.floor(p.y), p.z - Math.floor(p.z));
          }
          x.set = true;
          x.was.copy(now);
          x.u.uBox.value.copy(now);
          x.u.uSize.value = size;
        }
      });
    },
  };
}
