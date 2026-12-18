// Water on the facade at two levels: R depth, G mud, B wetness, A foam.
// Pressure washer's water pass, turned for a wall: gravity pulls down the face.
// The patch map round the drone takes the jet; the full map carries the run-off.
// Window ledges catch the water and pour it off at the mullions.
import * as THREE from 'three/webgpu';
import {
  Fn, uv, vec2, vec4, float, int, uniform, uniformArray, texture, mix, max, min, exp, smoothstep, select, floor,
  sign, length, If, Loop, Break
} from 'three/tsl';
import { WALL } from './layout.js';
import { createPass, fanUniforms, fanHit, setFan, mapUV } from './pass.js';
import { gn, wallPart, ledgeDist, row, dripAt } from './nodes.js';
import { createRivulets } from './rivulets.js';
import { ringY, inRing, renewed, unwrapV } from './ring.js';

const { Vector2, Vector4, RepeatWrapping } = THREE;
const MAX_RIV = 40;
const inside = h => h.x.greaterThanEqual(0).and(h.y.greaterThanEqual(0)).and(h.x.lessThanEqual(1)).and(h.y.lessThanEqual(1));

/**
 * @param {import('three/webgpu').WebGPURenderer} renderer
 * @param {{ size: number, patchSize: number, dirt: import('three').Texture, dirtHi: import('three').Texture, still?: boolean }} o
 */
export function createWater(renderer, { size, patchSize, dirt, dirtHi, still = false }) {
  const P = createPass(renderer);
  const lo = P.rt(size), loDst = P.rt(size), hi = P.rt(patchSize), hiDst = P.rt(patchSize);
  // The full map is a ring in v, as the dirt's.
  for (const t of [lo, loDst]) t.texture.wrapT = RepeatWrapping;
  const S = {
    rect: uniform(new Vector4(0, 0, 1, 1)), old: uniform(new Vector4(0, 0, 1, 1)), haveOld: uniform(0),
    o: uniform(new Vector2()), dt: uniform(0), t: uniform(0), rate: uniform(0), still: uniform(still ? 1 : 0),
    c0: uniform(new Vector2()), c1: uniform(new Vector2()),
    // Rivulet heads: x, y in metres, volume, mud.
    heads: uniformArray(Array.from({ length: MAX_RIV }, () => new Vector4()), 'vec4'), nHeads: uniform(0, 'int'), pourAmt: uniform(0)
  };
  const F = fanUniforms();
  const T = { lo: texture(lo.texture), hi: texture(hi.texture), loDst: texture(loDst.texture), hiDst: texture(hiDst.texture) };
  const hiOrigin = uniform(new Vector2()), hiSpan = uniform(new Vector2(10, 10));

  /** The water step for one map; the full map (no patch origin) is the ring. */
  const waterMat = (W, D, n, origin, span, hasLo) => P.mat(Fn(() => {
    const tn = 1 / n, tx = vec2(tn, tn);
    const vUv = mapUV();
    const ring = !hasLo, y0 = ring ? ringY(vUv.y) : null;
    // Wall metres of a map point near this texel.
    const wp = q => ring ? vec2(q.x.mul(WALL.w), y0.add(q.y.sub(vUv.y).mul(WALL.h))) : origin.add(q.mul(span));
    const at = q => {
      if (ring) return select(q.x.greaterThanEqual(0).and(q.x.lessThanEqual(1)).and(inRing(wp(q).y)), W.sample(q), vec4(0));
      const w = mix(S.rect.xy, S.rect.zw, q);
      const off = select(w.x.greaterThanEqual(0).and(w.x.lessThanEqual(1)).and(inRing(w.y.mul(WALL.h))), T.lo.sample(w), vec4(0));
      return select(inside(q), W.sample(q), off);
    };
    // Water from above a ledge never reaches below it, except where it pours.
    const take = (q, p) => {
      const qq = wp(q);
      const blocked = p.x.lessThan(WALL.blank).and(row(qq.y).greaterThan(row(p.y))).and(dripAt(p.x).not());
      return select(blocked, vec4(0), at(q));
    };
    const p = wp(vUv);
    const w = W.sample(vUv);
    const part = wallPart(p);
    const glass = select(part.lessThan(0.5), float(1), float(0));
    // Glass sheds water fastest; concrete holds it back.
    const shed = select(part.lessThan(0.5), float(1), select(part.lessThan(1.5), float(0.8), float(0.55)));
    const deep = smoothstep(0.02, 0.45, w.x);
    // A dry texel under a wet one pulls the front down.
    const deepUp = max(deep, smoothstep(0.02, 0.45, take(vUv.add(vec2(0, tn * 2)), p).x));
    // The blast drives water away from the fan line, in metres.
    const c = origin.add(F.pts.element(F.n.sub(1).max(0)).xy.mul(span)), hh = F.dir.mul(F.half).mul(span.x);
    const a = c.sub(hh), ab = hh.mul(2);
    const pt = p.sub(a).dot(ab).div(max(ab.dot(ab), 1e-8)).clamp(0, 1);
    const pd = p.sub(a).sub(ab.mul(pt)), pl = length(pd);
    const push = select(F.n.greaterThan(0).and(pl.greaterThan(1e-5)), pd.div(max(pl, 1e-5)).mul(exp(pl.div(-0.05))).mul(1.1), vec2(0));
    // Speed waves run down the wall; slow spots gather the water into surges.
    const surge = gn(vec2(p.x.mul(3.1), p.y.mul(2.4).add(S.t.mul(1.7).mul(float(1).sub(S.still))))).mul(1.1).add(0.45);
    const v = vec2(0, -1.2).mul(deepUp).mul(shed).mul(surge).add(push).toVar();
    const drip = floor(p.x.div(WALL.bay).add(0.5)).mul(WALL.bay);
    // On a ledge the water runs to the nearest mullion; the band is at least 1.5 texels.
    const band = max(0.03, span.y.mul(1.5 * tn));
    If(ledgeDist(p).lessThan(band).and(dripAt(p.x).not()), () => {
      v.assign(vec2(sign(drip.sub(p.x)).mul(0.4).mul(deepUp), deepUp.mul(-0.6)));
    });
    // Running water meanders a little.
    v.x.addAssign(gn(p.mul(9).add(vec2(0, S.t.mul(0.5).mul(float(1).sub(S.still))))).sub(0.5).mul(0.14).mul(deep));
    const back = vUv.sub(v.mul(S.dt).div(span));
    const s = take(back, p).toVar();
    // Piled water evens out with its neighbours; a blur keeps the amount.
    const nb = take(back.add(vec2(tx.x, 0)), p).add(take(back.sub(vec2(tx.x, 0)), p))
      .add(take(back.add(vec2(0, tx.y)), p)).add(take(back.sub(vec2(0, tx.y)), p)).mul(0.25);
    // A light blur, so the surges keep their shape.
    const k = S.dt.mul(2.5).clamp(0, 0.3);
    s.assign(vec4(mix(s.x, nb.x, k), mix(s.y, nb.y, k), s.z, mix(s.w, nb.w, k)));
    const wet = w.z.toVar();
    const dtx = D.sample(vUv);
    // The jet brings water and foam, and lifts grime into the water as mud.
    If(F.n.greaterThan(0), () => {
      const e = fanHit(F)(vUv).div(float(F.n)).mul(S.dt);
      If(e.greaterThan(1e-5), () => {
        const lift = dtx.x.mul(float(1).sub(exp(S.rate.mul(e).negate())));
        s.x.addAssign(e.mul(30));
        s.y.addAssign(lift.mul(2));
        s.w.addAssign(e.mul(6).add(lift.mul(0.35)));
        wet.assign(max(wet, smoothstep(0, 0.006, e)));
      });
      // Overspray wets a band round the jet's path.
      const c0 = origin.add(S.c0.mul(span)), cc = origin.add(S.c1.mul(span)).sub(c0);
      const tt = p.sub(c0).dot(cc).div(max(cc.dot(cc), 1e-8)).clamp(0, 1);
      const hl = F.half.mul(span.x);
      wet.assign(max(wet, float(1).sub(smoothstep(hl, hl.add(0.06), length(p.sub(c0).sub(cc.mul(tt))))).mul(0.75)));
    });
    // Rivulet heads pour water and mud; the full map skips heads inside the patch.
    Loop({ start: int(0), end: int(MAX_RIV) }, ({ i }) => {
      If(i.greaterThanEqual(S.nHeads), () => { Break(); });
      const h = S.heads.element(i);
      const r = h.z.mul(0.01).add(0.01);
      const d = length(p.sub(h.xy)).div(r);
      const inPatch = h.x.greaterThan(hiOrigin.x).and(h.y.greaterThan(hiOrigin.y))
        .and(h.x.lessThan(hiOrigin.x.add(hiSpan.x))).and(h.y.lessThan(hiOrigin.y.add(hiSpan.y)));
      const skip = hasLo ? inPatch.not() : inPatch;
      const amt = max(0, float(1).sub(d.mul(d))).mul(S.pourAmt).mul(h.z.mul(0.5).add(0.5));
      If(skip.not(), () => { s.x.addAssign(amt); s.y.addAssign(amt.mul(h.w)); });
    });
    // Concrete drinks the water; glass hardly does. The rest evaporates.
    const bare = exp(dtx.x.mul(-5));
    const drink = mix(0.22, 0.02, glass);
    s.x.assign(min(max(0, s.x.sub(drink.mul(mix(0.3, 1, bare)).add(0.04).mul(S.dt))).mul(exp(S.dt.mul(-0.3))), 2.5));
    s.y.assign(min(s.y.mul(exp(S.dt.mul(-0.35))), s.x.mul(1.6)));
    s.w.assign(min(s.w.mul(exp(S.dt.mul(-4))), 1.4));
    // Wet surfaces dry: glass first, concrete slower; standing water keeps them wet.
    const rate = mix(0.12, 0.22, glass).mul(gn(p.mul(6)).mul(0.5).add(0.75));
    wet.assign(max(wet.sub(rate.mul(S.dt)), smoothstep(0, 0.08, s.x)));
    return vec4(s.x, s.y, wet.clamp(0, 1), s.w);
  })());

  const dHi = texture(dirtHi), dLo = texture(dirt);
  const hiM = waterMat(T.hi, dHi, patchSize, hiOrigin, hiSpan, true);
  const loM = waterMat(T.lo, dLo, size, vec2(0, 0), vec2(WALL.w, WALL.h), false);
  const copyLo = P.mat(Fn(() => T.loDst.sample(mapUV()))());
  const copyHi = P.mat(Fn(() => T.hiDst.sample(mapUV()))());
  const zeroM = P.mat(vec4(0));
  // A moved patch: the old patch where they overlap, else the full map.
  const shiftM = P.mat(Fn(() => {
    const w = mix(S.rect.xy, S.rect.zw, mapUV());
    const o = w.sub(S.old.xy).div(S.old.zw.sub(S.old.xy));
    const inLo = w.x.greaterThanEqual(0).and(w.x.lessThanEqual(1)).and(inRing(w.y.mul(WALL.h)));
    return select(S.haveOld.greaterThan(0.5).and(inside(o)), T.hi.sample(o), select(inLo, T.lo.sample(w), vec4(0)));
  })());
  // Rows that took a new floor start dry.
  const renewM = P.mat(Fn(() => select(renewed(mapUV().y), vec4(0), T.lo.sample(mapUV())))());
  // The full map under the patch takes the patch's mean.
  const backM = P.mat(Fn(() => {
    const q = mapUV(), mid = S.rect.y.add(S.rect.w).mul(0.5);
    const h = vec2(q.x, unwrapV(q.y, mid)).sub(S.rect.xy).div(S.rect.zw.sub(S.rect.xy));
    const m = T.hi.sample(h.add(S.o)).add(T.hi.sample(h.sub(S.o)))
      .add(T.hi.sample(h.add(vec2(S.o.x, S.o.y.negate())))).add(T.hi.sample(h.sub(vec2(S.o.x, S.o.y.negate())))).mul(0.25);
    return select(inside(h), m, T.lo.sample(mapUV()));
  })());

  const riv = createRivulets({ max: MAX_RIV });
  let havePatch = false;
  const rect = S.rect.value;
  const hiPass = m => { P.draw(m, hiDst); P.draw(copyHi, hi); };
  const loPass = m => { P.draw(m, loDst); P.draw(copyLo, lo); };
  const clear = () => { P.draw(zeroM, lo); P.draw(zeroM, hi); riv.heads.length = 0; S.nHeads.value = 0; };
  clear();

  return {
    texture: lo.texture,
    hi: hi.texture,
    rivulets: riv,
    /**
     * Point the patch at a new square of wall; carry its water over.
     * @param {{ rect: () => number[], x0: number, y0: number, size: number }} patch
     */
    setPatch(patch) {
      S.old.value.copy(rect);
      rect.fromArray(patch.rect());
      hiOrigin.value.set(patch.x0, patch.y0);
      hiSpan.value.set(patch.size, patch.size);
      S.haveOld.value = havePatch ? 1 : 0;
      hiPass(shiftM);
      havePatch = true;
      S.o.value.set(0.25 / size / (rect.z - rect.x), 0.25 / size / (rect.w - rect.y));
    },
    /**
     * @param {number} dt
     * @param {number} t seconds of capped steps
     * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number, rate: number } } | null} stroke in patch UV
     */
    step(dt, t, stroke) {
      if (dt <= 0) return;
      const n = setFan(F, stroke, hiSpan.value.x) ? F.n.value : 0;
      if (n) {
        S.c0.value.fromArray(stroke.pts[0]);
        S.c1.value.fromArray(stroke.pts[n - 1]);
      }
      S.rate.value = stroke ? stroke.fp.rate : 0;
      S.dt.value = dt; S.t.value = t;
      riv.step(dt);
      riv.heads.forEach((h, i) => S.heads.array[i].set(h.x, h.y, Math.min(1, h.vol), h.mud));
      S.nHeads.value = riv.heads.length;
      S.pourAmt.value = dt * 20;
      // The patch reads last frame's full map at its edges.
      hiPass(hiM);
      // The full map never sees the jet: the fan count is the patch's.
      const keep = F.n.value;
      F.n.value = 0;
      loPass(loM);
      F.n.value = keep;
      // The full map under the patch takes the patch's water.
      loPass(backM);
    },
    /** The ring stepped: its freed rows take a dry floor. */
    renew() { loPass(renewM); },
    clear,
    dispose() {
      for (const r of [lo, loDst, hi, hiDst]) r.dispose();
      P.dispose();
      for (const m of [hiM, loM, copyLo, copyHi, zeroM, shiftM, renewM, backM]) m.dispose();
    }
  };
}
