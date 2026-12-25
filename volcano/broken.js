// Krakatoa: the broken mountain (stimming-5i8x). It loads when the dread is high, and takes the old one's place in the flash.
// Shape: broken.bin, made by dev/break.mjs. The ground, the bombs, the vent, the ash, the lava and the dust all move to it.
import * as THREE from 'three';
import { SUMMIT, sinkVent } from './erupt.js';
import { SCAR } from './land.js';
import { brokenCourses, makeLava } from './lava.js';
import { makePlume, VENT_BOX } from './plume.js';
import { groundTexture } from './rings.js';
import { cutTexture, relief } from './scene.js';
import { CONE, height, loadBroken, setGround } from './terrain.js';

const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** toy holds the scene's parts; use() hands a new plume and new lava to the toy. */
export function makeBreak({ renderer, S, W, clouds, rings, old, camera, use }) {
  const mat = S.terrain.mesh.material.uniforms, first = { relief: mat.uRelief.value, cut: mat.uCut.value, ground: rings.U.uGround.value };
  let made = null, making = null, t = -1;
  /** Loads the new ground and makes what it needs, once. The toy runs on while it waits. */
  async function prepare() {
    const { heights, hot } = await loadBroken(), pause = () => new Promise(done => setTimeout(done, 30));
    const g = S.terrain.mesh.geometry, at = g.getAttribute('position').array, fall = new Float32Array(at.length / 3);
    // Work in slices, so no frame waits long.
    setGround(heights);
    const vent = height(0, 0) + 25, paths = brokenCourses();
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
    await clouds.ready(plume, camera);
    // The textures go up to the GPU now, one at a time, and not in the flash.
    for (const t of [folds, cut, ground, lava.map, lava.now]) { renderer.initTexture(t); await pause(); }
    made = { heights, vent, folds, cut, ground, plume, flow, lava };
  }
  const E = { uBroken: S.U.uBroken, uEmber: S.U.uEmber };
  return {
    /** Seconds since the break, or -1. */
    get t() { return t; },
    get ready() { return !!made; },
    /** Starts the load when it is needed. */
    want() { making ??= prepare().catch(err => { console.warn('The broken mountain did not load.', err); }); },
    /** The mountain breaks now. */
    go() {
      if (!made || t >= 0) return false;
      t = 0; W.broken = true;
      setGround(made.heights); sinkVent(made.vent);
      E.uBroken.value = 1; mat.uRelief.value = made.folds; mat.uCut.value = made.cut; rings.U.uGround.value = made.ground;
      S.lava.show(0, made.lava); made.flow.clear(); made.plume.clear();
      // The heart is full, so the lava runs out of the hollow at once.
      made.flow.pool = made.flow.K.crater + 2.6;
      clouds.use(made.plume); use(made.plume, made.flow);
      // What flew or lay on the old ground is gone; the old column too.
      W.sparks.length = 0; W.puffs.length = 0; W.emitters.length = 0; W.wound = 0;
      return true;
    },
    /** The old mountain again. */
    heal() {
      if (t < 0) return;
      t = -1; W.broken = false;
      setGround(CONE); sinkVent(SUMMIT[1]);
      E.uBroken.value = 0; E.uEmber.value = 0; mat.uRelief.value = first.relief; mat.uCut.value = first.cut; rings.U.uGround.value = first.ground;
      clouds.U.uCollar.value = 1; clouds.use(old.plume); use(old.plume, old.flow); old.plume.clear();
    },
    step(dt) {
      if (t < 0 || !(dt > 0)) return;
      t += dt;
      // The heart burns bright for some minutes, then glows on.
      E.uEmber.value = ease(0, 0.6, t) * (0.34 + 0.66 * Math.exp(-Math.max(0, t - 25) / 110));
      // The open heart lights the clouds and the ash.
      W.wound = Math.max(W.wound, 0.7 * E.uEmber.value); W.heat = Math.max(W.heat, 0.75 * E.uEmber.value);
      // The shock blew the summit cloud away; it gathers again.
      clouds.U.uCollar.value = 1 - ease(0.5, 4, t) * (1 - ease(170, 280, t));
    },
  };
}
/** The way down the hollow. */
export const DOWN = [Math.cos(SCAR), Math.sin(SCAR)];
