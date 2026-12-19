// @ts-check
// Sonder on WebGPU: rain and snow that fall in the world, the TSL twin of ../precip.js.
// The drops are shared/precipfield-tsl.js; this file places the crowd and lights it.
// Boxes of drops stand along the line of sight. One material draws all sixteen boxes.
// The live values RAIN and SNOW are the WebGL file's, so the Dev rows drive both.
import { makePrecipFieldTSL } from '../../shared/precipfield-tsl.js';
import { RAIN, SNOW } from '../precip.js';

// How far each box stands from the eye, as a share of the hero's distance.
const AT = [0.07, 0.13, 0.22, 0.36, 0.55, 0.78, 1.0, 1.35];
const EACH = 2600;
// The lens the crowd sizes were tuned at: the opening view's field, in degrees.
const REF_FOV = 6;

/**
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {{ uFogC: any, uHazeD: any }} U The page's sky colour and haze, as uniform nodes.
 */
export function makePrecip(THREE, TSL, U) {
  const { uniform, vec2, vec3, vec4, float, attribute, varying, positionGeometry, cameraProjectionMatrix, cameraViewMatrix, viewportSize, normalize, length, max, min, exp, abs, smoothstep, inverseSqrt, dot, select, objectGroup } = TSL;
  const P = makePrecipFieldTSL(TSL);
  const group = new THREE.Group();

  // One crowd of seeds, shared by every box.
  const plane = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = plane.index;
  geo.setAttribute('position', plane.getAttribute('position'));
  const a = new Float32Array(EACH * 3), b = new Float32Array(EACH * 2);
  for (let i = 0; i < a.length; i++) a[i] = Math.random();
  for (let i = 0; i < b.length; i++) b[i] = Math.random();
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 3));
  geo.setAttribute('aSeed2', new THREE.InstancedBufferAttribute(b, 2));

  // The picture size in pixels comes from the renderer, so a page cannot pass the wrong one.
  const res = viewportSize;
  // Values every box shares.
  const all = { uEye: uniform(new THREE.Vector3()), uSky: uniform(new THREE.Vector3()), uLampC: uniform(new THREE.Vector3(1, 0.72, 0.42)), uLampP: uniform(new THREE.Vector3()), uT: uniform(0), uFocus: uniform(190) };
  // Values each box owns: the mesh keeps them in userData, and the node reads them as it draws.
  const own = (type, key) => uniform(type).setGroup(objectGroup).onObjectUpdate(({ object }, self) => { self.value = object.userData[key]; });
  const o = { uVel: own(new THREE.Vector3(), 'vel'), uKind: own(new THREE.Vector4(), 'kind'), uFlut: own(new THREE.Vector3(), 'flut'), uBox: own(new THREE.Vector3(), 'box'), uPhase: own(new THREE.Vector3(), 'phase'),
    uSize: own(0, 'size'), uGain: own(0, 'gain') };

  // The vertex stage: one streak per drop.
  const seed = attribute('aSeed', 'vec3'), seed2 = attribute('aSeed2', 'vec2');
  const ph = seed2.x.mul(6.283), rate = o.uFlut.y.add(o.uFlut.z.mul(seed2.y));
  const lo = o.uBox.sub(o.uSize.mul(0.5));
  const fl = P.flutter(all.uT, rate, ph, o.uFlut.x);
  const p = P.place(seed, lo, vec3(o.uSize), o.uPhase.xz.mul(o.uSize), o.uPhase.y.negate().mul(o.uSize), fl);
  const vel = o.uVel.mul(seed2.y.mul(0.2).add(0.9)).add(P.flutterVel(all.uT, rate, ph, o.uFlut.x));
  const pv = cameraProjectionMatrix.mul(cameraViewMatrix);
  const c1 = pv.mul(vec4(p, 1)), c0 = pv.mul(vec4(p.sub(vel.mul(o.uKind.z)), 1));
  const gone = c1.w.lessThan(2).or(c0.w.lessThan(2));
  // A drop fades at the faces of its box, so none pops.
  const e = abs(p.sub(o.uBox)).div(o.uSize.mul(0.5));
  const edge = float(1).sub(smoothstep(0.75, 1, max(e.x, max(e.y, e.z))));
  const v = normalize(all.uEye.sub(p)), dl = p.sub(vec3(all.uLampP.x, p.y, all.uLampP.z)), d2 = dot(dl, dl);
  // The tower's windows light the drops from behind; the sky fills them.
  const rad = all.uSky.add(all.uLampC.mul(P.point(1, d2, 900, 0.004)).mul(P.phase(dot(dl.mul(inverseSqrt(max(d2, 1))), v), o.uKind.w)));
  const pxPerM = res.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(c1.w.mul(2));
  const rad0 = o.uKind.x.add(o.uKind.y.mul(seed.x)).mul(pxPerM);
  const w = P.width(rad0, P.coc(c1.w, all.uFocus, 0.0011, res.y), 7);
  // The lens cuts near buildings away, but never a drop. WebGPU depth runs 0 to 1.
  const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, max(c1.z.div(c1.w), 0.0001));
  const vQ = varying(s.q, 'vQ'), vLen = varying(s.len, 'vLen'), vW = varying(s.w, 'vW');
  const vCol = varying(rad.mul(edge).mul(exp(U.uHazeD.negate().mul(c1.w))).mul(P.spread(rad0, s.len, s.w)).mul(o.uGain), 'vCol');

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  material.vertexNode = select(gone, P.off, s.pos);
  material.fragmentNode = vec4(min(vCol.mul(P.cover(vQ, vLen, vW)), 4), 1);

  const make = kind => {
    const boxes = AT.map(at => {
      const g = geo.clone();
      const mesh = new THREE.Mesh(g, material);
      mesh.userData = { vel: new THREE.Vector3(), kind: new THREE.Vector4(), flut: new THREE.Vector3(), box: new THREE.Vector3(), phase: new THREE.Vector3(Math.random(), Math.random(), Math.random()), size: 1, gain: 0 };
      mesh.frustumCulled = false;
      mesh.renderOrder = 20;
      mesh.name = 'precip';
      group.add(mesh);
      return { at, g, mesh, u: mesh.userData, was: new THREE.Vector3(), set: false };
    });
    return { kind, boxes };
  };
  const falls = [make(RAIN), make(SNOW)], ahead = new THREE.Vector3(), now = new THREE.Vector3();
  return {
    group, object: group, uniforms: { ...all, ...o },
    /**
     * Moves the drops. The scene needs no draw when both amounts are 0.
     * @param {number} dt Seconds since the last step.
     * @param {number} t The clock, in seconds.
     * @param {{ camera: any, dist: number, hero: { x: number, z: number }, rain: number, snow: number, wind: number }} view
     *   dist: metres from the eye to the hero. rain, snow: 0 to 1. wind: metres a second.
     */
    step(dt, t, { camera, dist, hero, rain, snow, wind }) {
      all.uT.value = t % 1000;
      all.uFocus.value = dist;
      all.uEye.value.copy(camera.position);
      all.uLampP.value.set(hero.x, 0, hero.z);
      all.uSky.value.copy(U.uFogC.value).multiplyScalar(0.5).addScalar(0.004);
      camera.getWorldDirection(ahead);
      const tan = Math.tan(camera.fov * Math.PI / 360), tanRef = Math.tan(REF_FOV * Math.PI / 360), wide = Math.hypot(1, camera.aspect);
      [rain, snow].forEach((amount, i) => {
        const { kind: K, boxes } = falls[i], on = amount > 0 && K.amount > 0;
        const gain = K.light * K.gain * (i ? 260 : 1500);
        for (const x of boxes) {
          const d = dist * x.at, size = Math.max(6, 2 * tan * d * wide * 1.5), ref = Math.max(6, 2 * tanRef * d * wide * 1.5);
          x.mesh.visible = on;
          if (!on) { x.set = false; continue; }
          // Drops fall at their true speed, so every lens shows the same rain.
          x.u.vel.set(wind * (i ? 0.6 : 1), -K.fall, wind * 0.25);
          // A long lens takes a faster shutter, so near streaks stay short.
          x.u.kind.set(K.radius, K.radiusVar, K.expo * Math.min(1, Math.max(0.2, tan / tanRef)), K.lobe);
          x.u.flut.set(K.flutter, K.rate, K.rateVar);
          // The box holds one density of drops in the world, so its count follows its volume.
          const want = EACH * (0.12 + 0.88 * amount) * K.amount * (i ? 0.5 : 0.6) * (size / ref) ** 3;
          x.g.instanceCount = Math.min(EACH, Math.max(1, Math.round(want)));
          // Past the budget the rest is haze: the storm's haze already holds it.
          x.u.gain = gain;
          now.copy(camera.position).addScaledVector(ahead, d);
          // The box follows the eye; the drops hold their place in the world.
          const ph = x.u.phase;
          if (x.set) {
            ph.addScaledVector(x.u.vel, dt / size).addScaledVector(now, -1 / size).addScaledVector(x.was, 1 / size);
            ph.set(ph.x - Math.floor(ph.x), ph.y - Math.floor(ph.y), ph.z - Math.floor(ph.z));
          }
          x.set = true;
          x.was.copy(now);
          x.u.box.copy(now);
          x.u.size = size;
        }
      });
    },
    dispose() {
      geo.dispose();
      for (const { boxes } of falls) for (const x of boxes) x.g.dispose();
      material.dispose();
    },
  };
}
