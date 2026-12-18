// The jet's look on WebGPU: a bright fan sheet from the nozzle that tears into drops at the wall.
// Ricochet and fray drops fly as sprites, simulated in compute on the GPU.
// The mist is the volume fluid, in mist.js.
import * as THREE from 'three/webgpu';
import {
  Fn, uv, vec2, vec3, vec4, float, uniform, mix, smoothstep, fract, sin, floor, dot, pow, max, normalize,
  positionWorld, cameraPosition, length, color as tcolor,
  instancedArray, instanceIndex, hash, If
} from 'three/tsl';

import { fanCorners } from './fan.js';
import { createPlumes } from './plumes.js';

const { Mesh, BufferGeometry, BufferAttribute, MeshBasicNodeMaterial, SpriteNodeMaterial, Sprite, DoubleSide,
  NormalBlending, Vector2, Vector3 } = THREE;
const h1 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
const n2 = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(h1(i), h1(i.add(vec2(1, 0))), u.x), mix(h1(i.add(vec2(0, 1))), h1(i.add(vec2(1, 1))), u.x), u.y);
});
// Henyey-Greenstein phase: water scatters the sun forward.
const hg = (c, g) => float(1 - g * g).div(pow(max(c.mul(-2 * g).add(1 + g * g), 1e-4), 1.5)).mul(0.0796);

const G = 9.8;
// Drops born per second, before the touch cut.
const RATE = { bounce: 5000, fray: 1200 };
// A drop lives at most this long, in seconds.
const MAX_LIFE = 1.1;

/**
 * @param {import('three').Scene} scene
 * @param {{ renderer: import('three/webgpu').WebGPURenderer, sunDir: import('three').Vector3, sunCol: import('three').Color, sky: import('three').Color, touch?: boolean }} o
 */
export function createJet(scene, { renderer, sunDir, sunCol, sky, touch = false }) {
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

  // Drops: a ring of N on the GPU.
  // P holds position and radius; V holds velocity and life; A holds age.
  const N = touch ? 6144 : 16384;
  // A frame never spawns more than this.
  const SPAWN = 512;
  const P = instancedArray(N, 'vec4'), V = instancedArray(N, 'vec4'), A = instancedArray(N, 'float');
  const S = {
    start: uniform(0, 'uint'), nb: uniform(0, 'uint'), nf: uniform(0, 'uint'), seed: uniform(0, 'uint'),
    hit: uniform(new Vector3()), cs: uniform(new Vector2(1, 0)), half: uniform(0),
    dt: uniform(0), drag: uniform(1)
  };
  // The first nb new drops ricochet off the wall; the next nf fray off the fan's edges.
  const spawnC = Fn(() => {
    const k = instanceIndex;
    If(k.lessThan(S.nb.add(S.nf)), () => {
      const i = S.start.add(k).mod(N);
      const r = (o, a, b) => hash(k.add(S.seed).add(o * 100003)).mul(b - a).add(a);
      const bounce = k.lessThan(S.nb);
      const c = S.cs.x, sn = S.cs.y;
      // Ricochet: thrown back off the wall at a point across the fan.
      const u = r(1, -1, 1).mul(S.half);
      const pB = vec3(S.hit.x.add(c.mul(u)), S.hit.y.add(sn.mul(u)), 0.02);
      const vB = vec3(r(2, -1.5, 1.5), r(3, -0.5, 1.5), r(4, 1.5, 4));
      // Fray: flung out along the fan from one edge.
      const e = hash(k.add(S.seed).add(500009)).lessThan(0.5).select(float(-1), float(1));
      const sp = r(5, 2, 4);
      const pF = vec3(S.hit.x.add(c.mul(e).mul(S.half)), S.hit.y.add(sn.mul(e).mul(S.half)), 0.04);
      const vF = vec3(c.mul(e).mul(sp), sn.mul(e).mul(sp).add(r(6, 0, 0.6)), r(7, 0.5, 1.5));
      const life = bounce.select(r(8, 0.5, MAX_LIFE), r(8, 0.3, 0.7));
      const rad = bounce.select(r(9, 0.002, 0.0045), r(9, 0.0015, 0.0035));
      P.element(i).assign(vec4(bounce.select(pB, pF), rad));
      V.element(i).assign(vec4(bounce.select(vB, vF), life));
      A.element(i).assign(0);
    });
  })().compute(SPAWN);
  // Gravity and air drag; a drop dies at its age, on the ground, or back on the wall.
  const stepC = Fn(() => {
    const p = P.element(instanceIndex), v = V.element(instanceIndex), a = A.element(instanceIndex);
    If(v.w.greaterThan(0), () => {
      a.addAssign(S.dt);
      const nv = vec3(v.x.mul(S.drag), v.y.mul(S.drag).sub(S.dt.mul(G)), v.z.mul(S.drag)).toVar();
      const np = p.xyz.add(nv.mul(S.dt)).toVar();
      const dead = a.greaterThan(v.w).or(np.y.lessThan(0)).or(np.z.lessThan(0));
      p.assign(vec4(np, p.w));
      v.assign(vec4(nv, dead.select(float(0), v.w)));
    });
  })().compute(N);
  const killC = Fn(() => { V.element(instanceIndex).w.assign(0); })().compute(N);

  const dm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: NormalBlending });
  const pa = P.toAttribute(), life = V.toAttribute().w, age = A.toAttribute();
  // A drop shrinks to half its size over its life; a dead drop has no radius.
  const ia = vec4(pa.xyz, life.greaterThan(0).select(pa.w.mul(float(1).sub(age.div(max(life, 1e-3)).mul(0.5))), float(0)));
  dm.positionNode = ia.xyz;
  // A drop is a few millimetres; it never shrinks below about a pixel, and fades to match.
  const dist = length(ia.xyz.sub(cameraPosition));
  const px = dist.mul(0.0016);
  dm.scaleNode = max(ia.w.mul(2), px);
  const disc = smoothstep(1, 0.2, length(uv().sub(0.5)).mul(2));
  const cover = ia.w.mul(2).div(max(ia.w.mul(2), px)).pow(2);
  const drd = normalize(ia.xyz.sub(cameraPosition));
  dm.colorNode = U.sky.mul(0.95).add(U.sunCol.mul(hg(drd.dot(U.sun), 0.8)).mul(9));
  dm.opacityNode = disc.mul(cover.mul(0.85).add(0.15)).mul(0.75).mul(smoothstep(0, 1e-4, ia.w));
  const drops = new Sprite(dm);
  drops.count = N;
  drops.frustumCulled = false;
  drops.renderOrder = 7;
  drops.visible = false;
  scene.add(drops);
  let head = 0, frame = 0, lastSpawn = -1e9;

  const k = touch ? 0.4 : 1;
  // Fractional drops carry over to the next frame.
  const carry = { mist: 0, bounce: 0, fray: 0 };
  const count = (key, rate, dt) => { carry[key] += rate * k * dt; const n = Math.floor(carry[key]); carry[key] -= n; return n; };
  let live = false;
  // Storm Passage's spray plumes: torn white mist off the wall.
  const plumes = createPlumes(scene, { count: touch ? 600 : 1200, sunDir, sunCol, sky });
  const rnd = (a, b) => a + Math.random() * (b - a);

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
        // Mist: soft plumes that sink slowly and drift on the breeze.
        const c = Math.cos(shot.angle), sn = Math.sin(shot.angle), [hx, hy] = shot.hit;
        for (let i = count('mist', 35, dt); i > 0; i--) {
          const u = rnd(-1, 1) * shot.half;
          plumes.emit(hx + c * u, hy + sn * u, rnd(0.05, 0.2), t, rnd(-0.6, 0.6), rnd(0.2, 0.8), rnd(0.4, 1.2),
            rnd(1.6, 2.8), rnd(0.35, 0.9), rnd(0.08, 0.16), rnd(0, 6.283), 2.6);
        }
        const nb = Math.min(count('bounce', RATE.bounce, dt), SPAWN);
        const nf = Math.min(count('fray', RATE.fray, dt), SPAWN - nb);
        if (nb + nf > 0) {
          S.start.value = head; S.nb.value = nb; S.nf.value = nf;
          head = (head + nb + nf) % N;
          frame = (frame + 1) % 100000;
          S.seed.value = frame * 7919;
          S.hit.value.set(shot.hit[0], shot.hit[1], 0);
          S.cs.value.set(Math.cos(shot.angle), Math.sin(shot.angle));
          S.half.value = shot.half;
          renderer.compute(spawnC);
          lastSpawn = t;
        }
      }
      // The CPU knows no drop outlives MAX_LIFE past the last spawn.
      live = t - lastSpawn < MAX_LIFE + 0.1;
      if (live && dt > 0) {
        S.dt.value = dt; S.drag.value = Math.exp(-0.6 * dt);
        renderer.compute(stepC);
      }
      drops.visible = live;
      const misty = plumes.update(t);
      return live || misty;
    },
    resize() {},
    clear() { renderer.compute(killC); lastSpawn = -1e9; drops.visible = false; plumes.clear(); }
  };
}
