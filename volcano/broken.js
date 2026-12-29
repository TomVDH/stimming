// Krakatoa: the broken mountain (stimming-5i8x). It loads when the dread is high, and takes the old one's place in the flash.
// Shape: broken.bin, made by dev/break.mjs. The ground, the bombs, the vent, the ash, the lava and the dust all move to it.
import * as THREE from 'three';
import { SUMMIT, sinkVent, VENT } from './erupt.js';
import { GIANT, giantBolt, giantDrive, OVER, strengthAt, tornAt } from './giant.js';
import { SCAR } from './land.js';
import { makeAshCloud } from './ashcloud.js';
import { brokenCourses, makeLava } from './lava.js';
import { makePlume, VENT_BOX } from './plume.js';
import { groundTexture } from './rings.js';
import { cutTexture, relief } from './scene.js';
import { GREAT, slideAt, STILL } from './slide.js';
import { CONE, height, loadBroken, setGround } from './terrain.js';

const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** toy holds the scene's parts; use() hands a new plume and new lava to the toy, and great() fires the great blast. */
export function makeBreak({ renderer, S, W, clouds, rings, old, camera, use, great }) {
  const mat = S.terrain.mesh.material.uniforms, first = { relief: mat.uRelief.value, cut: mat.uCut.value, ground: rings.U.uGround.value };
  let made = null, making = null, t = -1, fired = false, acc = 0, big = false, nextBolt = 0, calm = false;
  /** The ash, the vent and the lava move to the new ground, under the flash of the great blast. */
  function move() {
    fired = true; big = true; nextBolt = t + 9;
    sinkVent(made.vent);
    S.lava.show(0, made.lava); made.flow.clear(); made.plume.clear(); made.giant.clear();
    // The heart is full, so the lava runs out of the hollow at once.
    made.flow.pool = made.flow.K.crater + 2.6;
    clouds.use(made.giant); use(made.giant, made.flow);
    W.sparks.length = 0; W.puffs.length = 0; W.emitters.length = 0;
  }
  /** The slide is over: the new ground's own folds take the light. */
  function rest() { S.U.uSlide.value.set(0, 0); mat.uRelief.value = made.folds; }
  const down = [Math.cos(SCAR), Math.sin(SCAR)];
  /** Fire along the crack. n sparks a second. */
  function fountain(dt, n, open) {
    for (acc = Math.min(acc + n * dt, 40); acc > 1 && W.sparks.length < W.maxSparks - 60; acc--) {
      const R = Math.random, s = 60 + 2300 * R() ** 1.3, q = (R() - 0.5) * 220 * open, x = down[0] * s - down[1] * q, z = down[1] * s + down[0] * q;
      setGround(open > 0.5 ? made.heights : CONE);
      const y = height(x, z) + 6, v = 40 + 95 * R(), a = R() * 6.283, th = 0.25 * R();
      setGround(made.heights);
      W.sparks.push({ x, y, z, vx: Math.cos(a) * th * v, vy: v, vz: Math.sin(a) * th * v, px: x, py: y, pz: z, kind: 0, T: 0.75 + 0.25 * R(), tau: 2 + 3 * R(), tauRest: 2, size: 2 + 4 * R(), drag: 0.0012, state: 0, age: 0, landed: false, trail: null, trailT: 0 });
    }
  }
  /** Loads the new ground and makes what it needs, once. The toy runs on while it waits. */
  async function prepare() {
    const { heights, hot } = await loadBroken(), pause = () => new Promise(done => setTimeout(done, 30));
    const g = S.terrain.mesh.geometry, at = g.getAttribute('position').array, fall = new Float32Array(at.length / 3);
    // Work in slices, so no frame waits long.
    setGround(heights);
    const vent = height(0, 0) + 25, paths = brokenCourses();
    setGround(CONE);
    await pause();
    const cloud = makeAshCloud(THREE, clouds.U.uVol.value);
    setGround(heights);
    cloud.over(height);
    setGround(CONE);
    await pause();
    for (let i = 0; i < fall.length; i += 40000) {
      setGround(heights);
      for (let k = i; k < Math.min(fall.length, i + 40000); k++) fall[k] = height(at[k * 3], at[k * 3 + 2]) - at[k * 3 + 1];
      setGround(CONE);
      await pause();
    }
    const folds = relief(heights);
    await pause();
    const cut = cutTexture(heights, hot), ground = groundTexture(heights);
    await pause();
    const plume = makePlume(renderer, { gas: { boxMin: [VENT_BOX[0], vent - 60, VENT_BOX[2]] } });
    const flow = makeLava(paths, old.flow.K), lava = S.lava.maps(flow);
    g.setAttribute('aFall', new THREE.BufferAttribute(fall, 1));
    await clouds.ready(plume, camera, cloud);
    await pause();
    const giant = makePlume(renderer, GIANT);
    await clouds.ready(giant, camera, cloud);
    // The textures go up to the GPU now, one at a time, and not in the flash.
    for (const t of [folds, cut, ground, lava.map, lava.now]) { renderer.initTexture(t); await pause(); }
    made = { heights, vent, folds, cut, ground, plume, giant, flow, lava, cloud };
  }
  const E = { uBroken: S.U.uBroken, uEmber: S.U.uEmber };
  return {
    /** Seconds since the break, or -1. */
    get t() { return t; },
    get ready() { return !!made; },
    /** The ash cloud on the ground, once it is made. */
    get cloud() { return made?.cloud; },
    /** Starts the load when it is needed. */
    want() { making ??= prepare().catch(err => { console.warn('The broken mountain did not load; it tries again.', err); setTimeout(() => { making = null; }, 4000); }); },
    /** The vent stays blocked until the great blast. */
    get shut() { return t >= 0 && !fired; },
    /** Drives the giant column while it stands. The blasts of the hand push it on. */
    drive() {
      if (!big) return false;
      const since = t - GREAT, fresh = W.emitters.filter(e => e.kind === 'ash' && e.age < since - 1).reduce((m, e) => Math.max(m, e.s * (1 - e.age / Math.min(e.dur, 40))), 0);
      giantDrive(made.giant, since, VENT, Math.max(0, fresh));
      return true;
    },
    /** A knob of the ash cloud moved. */
    tune(key) { if (!made) return; const now = t >= 0; setGround(made.heights); made.cloud.tune(key); if (!now) setGround(CONE); },
    /** The line down the scar while the mountain parts: up to 1 it runs, over 1 it widens. */
    get line() { return t < 0 || t > 14 ? 0 : (1 + 5 * ease(0.5, 6, t)) * (1 - ease(9, 14, t)); },
    /** The mountain breaks now. still: reduced motion, so the great blast shows it broken at once. */
    go(still) {
      if (!made || t >= 0) return false;
      t = 0; fired = false; W.broken = true; calm = still;
      setGround(made.heights);
      E.uBroken.value = 1; mat.uCut.value = made.cut; rings.U.uGround.value = made.ground;
      S.U.uWay.value.set(0, 0, 0, 0); S.U.uSlide.value.set(1, 1500);
      if (still) { t = STILL; move(); rest(); great(); }
      return true;
    },
    /** The old mountain again. */
    heal() {
      if (t < 0) return;
      t = -1; fired = big = false; clouds.U.uBare.value = 0; S.U.uVeil.value = 0; W.broken = false; S.U.uSlide.value.set(0, 0); clouds.U.uBank.value.set(0, 0, 0, 0);
      setGround(CONE); sinkVent(SUMMIT[1]);
      E.uBroken.value = 0; E.uEmber.value = 0; mat.uRelief.value = first.relief; mat.uCut.value = first.cut; rings.U.uGround.value = first.ground;
      made.cloud.hide();
      clouds.U.uCollar.value = 1; clouds.use(old.plume); use(old.plume, old.flow); old.plume.clear();
    },
    step(dt) {
      if (t < 0 || !(dt > 0)) return;
      t += dt;
      if (t < STILL + 120) {
        const now = slideAt(t), d = now.dust;
        if (S.U.uSlide.value.x > 0) { S.U.uWay.value.set(...now.way); S.U.uSlide.value.y = now.front; if (t > STILL) rest(); }
        clouds.U.uBank.value.set(d.front, d.back, d.high, d.thick);
        // The ground rumbles as long as rock runs.
        W.tremor = Math.max(W.tremor, 0.9 * now.rumble);
      }
      if (!fired) {
        // The vent sinks with the summit; the ash waits for the great blast.
        sinkVent(SUMMIT[1] + (made.vent - SUMMIT[1]) * ease(2, GREAT, t) * 0.4);
        W.emitters = W.emitters.filter(e => e.kind !== 'ash');
        if (t >= GREAT) { move(); great(); }
      }
      if (big) {
        const since = t - GREAT, k = strengthAt(since);
        clouds.U.uBare.value = tornAt(since); S.U.uVeil.value = ease(3, 9, since) * k;
        W.heat = Math.max(W.heat, 1.25 * k);
        // Only the giant column's own bolts strike: one in two seconds at most.
        W.emitters = W.emitters.filter(e => e.kind !== 'bolt');
        if (k > 0.25 && t > nextBolt) { nextBolt = t + 2 + 4 * Math.random(); giantBolt(W, VENT[1] + 700, since); }
        // The sky is clear of it: the ash of the usual size works from the new vent.
        if (since > OVER) { big = false; made.giant.choke(0); clouds.use(made.plume); use(made.plume, made.flow); }
      }
      // Reduced motion has no ash cloud: it runs.
      if (fired && !calm) made.cloud.show(t - GREAT, S.U);
      if (t < 26) fountain(dt, 420 * ease(0.8, 4, t) * (1 - ease(14, 26, t)), ease(4, 14, t));
      // The heart burns bright for some minutes, then glows on.
      E.uEmber.value = ease(0.5, 5, t) * (0.34 + 0.66 * Math.exp(-Math.max(0, t - 25) / 110));
      // The open heart lights the clouds and the ash.
      W.wound = Math.max(W.wound, 0.7 * E.uEmber.value); W.heat = Math.max(W.heat, 0.75 * E.uEmber.value);
      // The shock blew the summit cloud away; it gathers again.
      clouds.U.uCollar.value = 1 - ease(1.5, 5, t) * (1 - ease(170, 280, t));
    },
  };
}
