// The dirt on the facade, at two levels of detail, as WebGPU passes.
// The full map covers the wall; the patch map covers the square round the drone.
// R holds film, G mineral scale and B moss.
// The jet stamps the patch; the patch writes back into the full map each frame.
import * as THREE from 'three/webgpu';
import { Fn, uv, vec2, vec4, float, uniform, texture, mix, max, min, select, smoothstep } from 'three/tsl';
import { WALL } from './layout.js';
import { createPass, fanUniforms, fanHit, fanSkirt, setFan, mapUV } from './pass.js';
import { dirtAt, deposits } from './nodes.js';
import { ringP, renewed, unwrapV, inRing } from './ring.js';

const { Vector2, Vector4, DataTexture, RepeatWrapping } = THREE;
const REGROW_S = 2.4;
const WM = vec2(WALL.w, WALL.h);
const inside = h => h.x.greaterThanEqual(0).and(h.y.greaterThanEqual(0)).and(h.x.lessThanEqual(1)).and(h.y.lessThanEqual(1));

/**
 * @param {import('three/webgpu').WebGPURenderer} renderer
 * @param {{ size?: number, patchSize?: number, clean?: boolean }} [o]
 */
export function createGrime(renderer, { size = 2048, patchSize = 2048, clean = false } = {}) {
  const P = createPass(renderer);
  // src always holds the current dirt; dst is scratch.
  const src = P.rt(size), dst = P.rt(size), hiSrc = P.rt(patchSize), hiDst = P.rt(patchSize);
  // The full map is a ring in v: reads wrap round it.
  for (const t of [src, dst]) t.texture.wrapT = RepeatWrapping;
  const none = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  none.needsUpdate = true;
  const U = {
    clean: uniform(clean ? 1 : 0), rect: uniform(new Vector4(0, 0, 1, 1)), old: uniform(new Vector4(0, 0, 1, 1)),
    haveOld: uniform(0), o: uniform(new Vector2()), amt: uniform(0), s: uniform(0), dt: uniform(0)
  };
  const F = fanUniforms();
  const T = { lo: texture(src.texture), hi: texture(hiSrc.texture), dst: texture(dst.texture), hiDst: texture(hiDst.texture) };
  const wLo = texture(none), wHi = texture(none);
  const wallUV = p => mix(U.rect.xy, U.rect.zw, p);
  const dirt = (p, fine) => dirtAt(p, fine).mul(float(1).sub(U.clean));

  const initial = (p, fine) => vec4(dirt(p, fine), deposits(p).mul(U.clean.oneMinus()), 1);
  // Initialization writes directly. Later passes flip twice through scratch.
  const init = P.mat(Fn(() => initial(ringP(uv()), 0))());
  // Rows that took a new floor start dirty; the rest keep their dirt.
  const renewM = P.mat(Fn(() => select(renewed(mapUV().y), initial(ringP(mapUV()), 0), T.lo.sample(mapUV())))());
  // A new patch: the old patch where they overlap, else the full map with fresh grain.
  const fillM = P.mat(Fn(() => {
    const w = wallUV(mapUV());
    const o = w.sub(U.old.xy).div(U.old.zw.sub(U.old.xy));
    const p = w.mul(WM);
    const f = T.lo.sample(vec2(w.x.clamp(0, 1), w.y));
    const fresh = select(inRing(p.y), vec4(f.r.add(dirt(p, 1)).sub(dirt(p, 0)).clamp(0, 1), f.g, f.b, 1), initial(p, 1));
    return select(U.haveOld.greaterThan(0.5).and(inside(o)), T.hi.sample(o), fresh);
  })());
  // The full map under the patch takes the patch's mean.
  const backM = P.mat(Fn(() => {
    const q = mapUV(), mid = U.rect.y.add(U.rect.w).mul(0.5);
    const h = vec2(q.x, unwrapV(q.y, mid)).sub(U.rect.xy).div(U.rect.zw.sub(U.rect.xy));
    const m = T.hi.sample(h.add(U.o)).add(T.hi.sample(h.sub(U.o)))
      .add(T.hi.sample(h.add(vec2(U.o.x, U.o.y.negate())))).add(T.hi.sample(h.sub(vec2(U.o.x, U.o.y.negate())))).mul(0.25);
    return select(inside(h), m, T.lo.sample(mapUV()));
  })());
  const stampM = P.mat(Fn(() => {
    const s = T.hi.sample(mapUV());
    const force = U.amt.mul(fanHit(F)(mapUV()));
    const core = s.r.sub(force);
    // The skirt thins the dirt only part way, less with distance: a feathered edge.
    // The grain frays the skirt.
    const fray = dirtAt(wallUV(mapUV()).mul(WM), 1).mul(0.6).add(0.55).clamp(0, 1);
    const k = fanSkirt(F)(mapUV()).mul(fray);
    const floorK = dirt(wallUV(mapUV()).mul(WM), 1).mul(float(1).sub(k.mul(0.9)));
    const skirt = max(floorK, s.r.sub(U.amt.mul(k).mul(0.6)));
    // Only the jet core cuts the deposits.
    const left = max(s.gb.sub(force.mul(vec2(0.014, 0.029))), vec2(0));
    return vec4(max(0, min(core, min(s.r, skirt))), left, s.a);
  })());
  const copyLo = P.mat(Fn(() => T.dst.sample(mapUV()))());
  const copyHi = P.mat(Fn(() => T.hiDst.sample(mapUV()))());
  // Regrow: the dirt comes back toward its start, never above it.
  const regrowLo = P.mat(Fn(() => {
    const s = T.lo.sample(mapUV());
    return max(s, initial(ringP(mapUV()), 0).mul(U.s));
  })());
  const regrowHi = P.mat(Fn(() => {
    const s = T.hi.sample(mapUV());
    return max(s, initial(wallUV(mapUV()).mul(WM), 1).mul(U.s));
  })());
  // Running water thins the dirt it runs over; muddy water thins it less.
  // Thin muddy water leaves its silt as it dries: a streak under the clean patch.
  const deposit = (S, W) => P.mat(Fn(() => {
    const s = S.sample(mapUV()), w = W.sample(mapUV());
    const thin = float(1).sub(smoothstep(0.02, 0.05, w.r));
    const conc = w.g.div(max(w.r, 0.03)).clamp(0, 1);
    const run = smoothstep(0.04, 0.3, w.r).mul(float(1).sub(conc.mul(0.75)));
    const r = s.r.sub(run.mul(0.18).mul(U.dt)).add(w.g.mul(0.15).mul(thin).mul(U.dt));
    return vec4(r.clamp(0, 1), s.g, s.b, s.a);
  })());
  const depLo = deposit(T.lo, wLo), depHi = deposit(T.hi, wHi);
  P.draw(init, src);

  let regrowT = -1, havePatch = false, patchM = 10;
  const hiPass = m => { P.draw(m, hiDst); P.draw(copyHi, hiSrc); };
  const loPass = m => { P.draw(m, dst); P.draw(copyLo, src); };
  const r = U.rect.value;

  return {
    texture: src.texture,
    hi: hiSrc.texture,
    /**
     * Point the patch at a new square of wall; fill it on a move.
     * @param {{ rect: () => number[], size: number }} patch
     */
    setPatch(patch) {
      U.old.value.copy(r);
      r.fromArray(patch.rect());
      patchM = patch.size;
      U.haveOld.value = havePatch ? 1 : 0;
      hiPass(fillM);
      havePatch = true;
      // Four taps a quarter of a full texel apart, in patch UV.
      U.o.value.set(0.25 / size / (r.z - r.x), 0.25 / size / (r.w - r.y));
    },
    /** The full map under the patch takes the patch's dirt. */
    writeBack() { loPass(backM); },
    /** The ring stepped: its freed rows take a fresh floor of dirt. */
    renew() { loPass(renewM); },
    /**
     * Stamp the fan along a stroke, in patch UV.
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } }} stroke
     * @param {number} dt seconds this frame
     */
    stamp(stroke, dt) {
      if (!setFan(F, stroke, patchM)) return;
      U.amt.value = stroke.fp.rate * dt / stroke.pts.length;
      hiPass(stampM);
    },
    /** Thin muddy water leaves silt as it dries, at both levels. */
    deposit(waterHi, waterLo, dt) {
      wHi.value = waterHi; wLo.value = waterLo; U.dt.value = dt;
      hiPass(depHi);
      loPass(depLo);
    },
    get regrowing() { return regrowT >= 0; },
    regrow() { regrowT = 0; },
    /** @returns {boolean} true while the dirt grows back */
    update(dt) {
      if (regrowT < 0) return false;
      regrowT += dt;
      const s = Math.min(1, regrowT / REGROW_S);
      // Ease out: the grime creeps back fast, then settles.
      U.s.value = 1 - (1 - s) * (1 - s);
      loPass(regrowLo);
      hiPass(regrowHi);
      if (s >= 1) regrowT = -1;
      return true;
    },
    dispose() {
      for (const t of [src, dst, hiSrc, hiDst]) t.dispose();
      none.dispose();
      P.dispose();
      for (const m of [init, renewM, fillM, backM, stampM, copyLo, copyHi, regrowLo, regrowHi, depLo, depHi]) m.dispose();
    }
  };
}
