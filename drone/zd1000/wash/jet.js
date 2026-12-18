// The jet's look on WebGPU: a bright fan sheet from the nozzle that tears into drops at the wall.
// Ricochet and fray drops fly as sprites, simulated on the CPU; the mist is the volume fluid.
import * as THREE from 'three/webgpu';
import {
  Fn, uv, vec2, vec3, vec4, float, uniform, mix, smoothstep, fract, sin, floor, dot, pow, max, normalize,
  positionWorld, cameraPosition, instancedBufferAttribute, length, color as tcolor
} from 'three/tsl';

import { fanCorners } from './fan.js';

const { Mesh, BufferGeometry, BufferAttribute, MeshBasicNodeMaterial, SpriteNodeMaterial, Sprite, DoubleSide,
  InstancedBufferAttribute, DynamicDrawUsage, NormalBlending } = THREE;
const h1 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
const n2 = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(h1(i), h1(i.add(vec2(1, 0))), u.x), mix(h1(i.add(vec2(0, 1))), h1(i.add(vec2(1, 1))), u.x), u.y);
});
// Henyey-Greenstein phase: water scatters the sun forward.
const hg = (c, g) => float(1 - g * g).div(pow(max(c.mul(-2 * g).add(1 + g * g), 1e-4), 1.5)).mul(0.0796);

const rnd = (a, b) => a + Math.random() * (b - a);
const G = 9.8;

/**
 * @param {import('three').Scene} scene
 * @param {{ sunDir: import('three').Vector3, sunCol: import('three').Color, sky: import('three').Color, touch?: boolean }} o
 */
export function createJet(scene, { sunDir, sunCol, sky, touch = false }) {
  const pos = new BufferAttribute(new Float32Array(12), 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const U = { time: uniform(0), on: uniform(0), sun: uniform(sunDir), sunCol: uniform(sunCol), sky: uniform(sky) };
  const rd = normalize(positionWorld.sub(cameraPosition));
  const glint = U.sunCol.mul(hg(rd.dot(U.sun), 0.7)).mul(6);
  // x runs across the fan, y from the nozzle (0) to the wall (1).
  const sm = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthWrite: false, fog: false });
  const a = uv().y, x = uv().x;
  // Streaks run out from the nozzle at the jet's speed.
  const st = n2(vec2(x.mul(46), a.mul(5).sub(U.time.mul(28)))).mul(0.6).add(n2(vec2(x.mul(110), a.mul(11).sub(U.time.mul(40)))).mul(0.4));
  // The sheet thins as it fans out, and its edges fray.
  const edge = smoothstep(0, 0.12, x).mul(smoothstep(1, 0.88, x));
  const body = mix(0.85, 0.35, a).mul(st.mul(0.6).add(0.55)).mul(mix(1, edge, smoothstep(0.1, 0.6, a)));
  // Over the last third the sheet tears into drops.
  const tear = smoothstep(0.55, 0.95, a);
  const cell = vec2(x.mul(60), a.mul(26).sub(U.time.mul(30)));
  const drop = smoothstep(0.62, 0.8, n2(cell).mul(0.7).add(n2(cell.mul(2.3)).mul(0.3)));
  sm.colorNode = U.sky.mul(st.mul(0.4).add(0.9)).add(glint);
  sm.opacityNode = mix(body, drop.mul(0.9), tear).mul(U.on).mul(smoothstep(0, 0.04, a)).mul(0.55);
  const sheet = new Mesh(geo, sm);
  sheet.frustumCulled = false;
  sheet.visible = false;
  sheet.renderOrder = 6;
  scene.add(sheet);

  // Drops: a ring of N, each x, y, z, radius and age share.
  const N = touch ? 1536 : 3072;
  const P = new Float32Array(N * 3), V = new Float32Array(N * 3), A = new Float32Array(N), L = new Float32Array(N).fill(-1), R = new Float32Array(N);
  const inst = new InstancedBufferAttribute(new Float32Array(N * 4), 4);
  inst.setUsage(DynamicDrawUsage);
  const ia = instancedBufferAttribute(inst);
  const dm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: NormalBlending });
  dm.positionNode = ia.xyz;
  // A drop is a few millimetres; it never shrinks below about a pixel, and fades to match.
  const dist = length(ia.xyz.sub(cameraPosition));
  const px = dist.mul(0.0016);
  dm.scaleNode = max(ia.w.mul(2), px);
  const disc = smoothstep(1, 0.2, length(uv().sub(0.5)).mul(2));
  const cover = ia.w.mul(2).div(max(ia.w.mul(2), px)).pow(2);
  const drd = normalize(ia.xyz.sub(cameraPosition));
  dm.colorNode = U.sky.mul(0.95).add(U.sunCol.mul(hg(drd.dot(U.sun), 0.8)).mul(9));
  // A dead drop has no radius and draws nothing.
  dm.opacityNode = disc.mul(cover.mul(0.85).add(0.15)).mul(0.75).mul(smoothstep(0, 1e-4, ia.w));
  const drops = new Sprite(dm);
  drops.count = N;
  drops.frustumCulled = false;
  drops.renderOrder = 7;
  scene.add(drops);
  let head = 0;
  const emit = (x, y, z, vx, vy, vz, life, r) => {
    const i = head; head = (head + 1) % N;
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz;
    A[i] = 0; L[i] = life; R[i] = r;
  };

  const k = touch ? 0.5 : 1;
  // Fractional drops carry over to the next frame.
  const carry = { bounce: 0, fray: 0 };
  const count = (key, rate, dt) => { carry[key] += rate * k * dt; const n = Math.floor(carry[key]); carry[key] -= n; return n; };
  let live = false;

  return {
    /**
     * @param {number} dt
     * @param {number} t seconds
     * @param {{ nozzle: number[], hit: number[], angle: number, half: number } | null} shot
     */
    update(dt, t, shot) {
      U.time.value = t;
      sheet.visible = !!shot;
      U.on.value = shot ? 1 : 0;
      if (shot) {
        pos.array.set(fanCorners(shot.nozzle, shot.hit, shot.angle, shot.half));
        pos.needsUpdate = true;
        const c = Math.cos(shot.angle), s = Math.sin(shot.angle), [hx, hy] = shot.hit;
        // Ricochet: drops thrown back off the wall.
        for (let i = count('bounce', 900, dt); i > 0; i--) {
          const u = rnd(-1, 1) * shot.half;
          emit(hx + c * u, hy + s * u, 0.02, rnd(-1.5, 1.5), rnd(-0.5, 1.5), rnd(1.5, 4), rnd(0.5, 1.1), rnd(0.002, 0.0045));
        }
        // The fan's edges fray: drops flung out along the fan.
        for (let i = count('fray', 220, dt); i > 0; i--) {
          const e = Math.random() < 0.5 ? -1 : 1, sp = rnd(2, 4);
          emit(hx + c * e * shot.half, hy + s * e * shot.half, 0.04, c * e * sp, s * e * sp + rnd(0, 0.6), rnd(0.5, 1.5), rnd(0.3, 0.7), rnd(0.0015, 0.0035));
        }
      }
      // Gravity and air drag; a drop dies at its age, on the ground, or back on the wall.
      const drag = Math.exp(-0.6 * dt), a4 = inst.array;
      live = false;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        if (L[i] > 0) {
          A[i] += dt;
          V[j] *= drag; V[j + 1] = V[j + 1] * drag - G * dt; V[j + 2] *= drag;
          P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
          if (A[i] > L[i] || P[j + 1] < 0 || P[j + 2] < 0) L[i] = -1;
        }
        const on = L[i] > 0;
        live ||= on;
        a4[i * 4] = P[j]; a4[i * 4 + 1] = P[j + 1]; a4[i * 4 + 2] = P[j + 2];
        a4[i * 4 + 3] = on ? R[i] * (1 - 0.5 * A[i] / L[i]) : 0;
      }
      inst.needsUpdate = true;
      drops.visible = live;
      return live;
    },
    resize() {},
    clear() { L.fill(-1); drops.visible = false; }
  };
}
