// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The final pass's far scenes: the Sun's heliosphere, Sagittarius A*'s cluster,
// M87, and a runaway's bow shock, wake or Mira's tail.
// K: ../../render.ts FINAL helio, crowd, m87, runaway kinds 0, 1 and 3.
import type { RenderFrame } from '../../render.ts';
import { R, STARS, type StarSpec } from '../../sun.ts';
import { makeLens } from './lens.ts';
import { makeNebula } from './nebula.ts';

/** The final pass's shared nodes: K, ../render.ts. */
export type FarCtx = {
  hash(p: unknown): unknown; N: { fbm }; uView: unknown; uTime: unknown; uDpr: unknown; uSway: unknown; uSc: unknown;
  uCamW: unknown; starfield(fc: unknown): unknown; neb: { read(p: unknown): unknown; step(k: number): boolean };
};

// Lengths in Mm: one AU is 149,600 Mm.
const AU = 149600;

export function makeFar(THREE, TSL, X: FarCtx) {
  const { Fn, If, abs, acos, clamp, cos, dot, exp, exp2, float, floor, fract, length, log, log2, max, min, mix, normalize, pow, sin, smoothstep, sqrt, step, tan, screenSize, select, uniform, vec2, vec3, vec4 } = TSL;
  const { hash, N, uView, uTime, uDpr } = X;
  const uHelio = uniform(0), uCrowd = uniform(new THREE.Vector4()), uGal = uniform(new THREE.Vector4());
  const uBow = uniform(new THREE.Vector4()), uBowC = uniform(new THREE.Vector3());
  // A lens scene's deep field: its cells' scale in R, held near the screen's own.
  const uDeepK = uniform(1);
  const lens = makeLens(THREE, TSL, { N, uBow, uBowC, uSway: X.uSway, uDeepK, uTime });
  const nebula = makeNebula(THREE, TSL, { N, read: X.neb.read, starfield: X.starfield, uBow, uView, uTime, uCamW: X.uCamW });
  // 1 once the shown nebula's dust is baked.
  const uNebOn = uniform(0);
  // The bake's kind for each bow kind: K, ../../render.ts NEB_KIND.
  const NEB_KIND: Record<number, number> = { 6: 0, 7: 1, 4: 2, 5: 3, 8: 4 };
  // A lens scene comes in as the star shrinks to a pip: by the disk's radius in pixels.
  const lensIn = () => smoothstep(X.uSc.mul(24), X.uSc.mul(5), float(R).div(uView.w).mul(0.5).mul(screenSize.y));

  // A uniform shell between radii a and b, seen through at distance d: its depth.
  const shellDepth = (d, a, b) => sqrt(max(b.mul(b).sub(d.mul(d)), 0)).sub(sqrt(max(a.mul(a).sub(d.mul(d)), 0))).mul(2);

  // The Sun's heliosphere, seen deep out (Tom, 2026-12-06): an egg past x32.
  const helio = Fn(([P]) => {
    // The nose faces the interstellar wind, to the upper left; the tail trails down right.
    const n = vec2(-0.82, 0.57).normalize();
    const d = length(P).toVar();
    const th = acos(clamp(dot(P, n).div(max(d, 1)), -1, 1)).toVar();
    // The heliopause: 121 AU at the nose, as Voyager 1 found; a blunt nose, an open tail.
    const t = min(th, 2.5);
    const hp = t.greaterThan(1e-3).select(t.div(sin(t)), float(1)).mul(121 * AU).toVar();
    // The termination shock: 90 AU at the nose, stretched to 160 AU behind.
    const ts = mix(90, 160, cos(th).mul(-0.5).add(0.5)).mul(AU);
    // The hydrogen wall: a thin pile of neutral gas just past the nose.
    const hw = hp.mul(1.22);
    // The frame's half height in AU stands in for how far out the eye is.
    const e = uView.w.div(AU).toVar();
    // The sheath's glow seen whole: it gathers as the eye nears the shock.
    const near = smoothstep(45, 85, e);
    const sheath = shellDepth(d, ts, hp).div(hp);
    const wall = shellDepth(d, hp, hw).div(hp).mul(smoothstep(0.2, 0.9, cos(th)));
    // Slow turbulence breaks up the sheath; it churns over minutes.
    const turb = N.fbm(vec3(P.div(55 * AU), uTime.mul(0.004))).mul(1.1).add(0.45);
    // The tail thins and fades far behind.
    const tail = exp(max(d.sub(150 * AU), 0).div(-260 * AU));
    const col = vec3(0.95, 0.7, 0.48).mul(sheath).mul(turb).mul(0.12).mul(near).add(vec3(0.55, 0.7, 1).mul(wall).mul(0.35)).mul(tail).toVar();
    const q = P.sub(uView.xy).div(uView.w).toVar();
    // Inside the sheath, wisps stream past the eye toward the Sun as it pulls out.
    const inside = smoothstep(55, 90, e).mul(smoothstep(160, 118, e)).toVar();
    If(inside.greaterThan(0), () => {
      const rq = length(q);
      const rd = q.div(max(rq, 1e-3));
      const u = log2(e);
      let w = float(0);
      for (let i = 0; i < 2; i++) {
        // The near layer moves faster and is coarser than the far one.
        const sp = i ? 1.4 : 2.5, ang = i ? 11 : 5;
        const k = N.fbm(vec3(rd.mul(ang).add(i * 9.1), log2(rq).add(u.mul(sp)).mul(1.3).add(uTime.mul(0.02))));
        w = w.add(smoothstep(0.45, 0.8, k).mul(i ? 0.6 : 1));
      }
      // The wisps stay off the middle, where the Sun's light sits.
      col.addAssign(vec3(0.95, 0.72, 0.5).mul(w).mul(0.22).mul(inside).mul(smoothstep(0.12, 0.7, rq)));
    });
    // Crossing the heliopause, the hydrogen wall sweeps across the frame from the nose side.
    const sweep = smoothstep(105, 125, e).mul(smoothstep(175, 145, e)).toVar();
    If(sweep.greaterThan(0), () => {
      const front = mix(1.6, -1.6, smoothstep(110, 165, e));
      const sheet = exp(pow(dot(q, n).sub(front).div(0.35), 2).negate());
      const veil = N.fbm(vec3(q.mul(3), uTime.mul(0.02))).mul(0.8).add(0.6);
      col.addAssign(vec3(0.55, 0.7, 1).mul(sheet).mul(veil).mul(0.4).mul(sweep));
    });
    return col;
  }).setLayout({ name: 'helio', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // One star at most in a cell sized to the pixels: its light and two colour draws.
  // k 0 is the finer cell size, k 1 the coarser; they cross-fade through the zoom.
  const cellStar = (pos, pp, dens, k) => {
    const lv = log2(max(uDpr, 1).mul(5).mul(pp)), l = floor(lv).add(k);
    const cs = exp2(l), w = k === 0 ? fract(lv).oneMinus() : fract(lv);
    const q = pos.div(cs), id = floor(q).add(l.mul(31.7)).toVar(), f = fract(q).sub(0.5);
    const on = step(hash(id), min(1, dens.mul(cs).mul(cs)));
    const at = vec2(hash(id.add(3.7)), hash(id.add(9.1))).sub(0.5).mul(0.8);
    const dd = length(f.sub(at).mul(cs)).div(pp).div(max(uDpr, 1));
    const m = pow(hash(id.add(21.3)), 0.35).mul(5);
    const b = pow(float(10), m.mul(-0.4)).mul(4).add(0.3);
    return vec4(w.mul(b).mul(exp(dd.mul(dd).div(-1.1))).mul(on), hash(id.add(5.5)), hash(id.add(7.7)), 0);
  };

  // Sagittarius A*'s nuclear star cluster at true scale.
  const crowd = Fn(([P]) => {
    const pc = P.div(uCrowd.y).toVar();
    const pp = uView.w.mul(2).div(screenSize.y).div(uCrowd.y).toVar();
    // The cluster flattens along the galactic plane, axis ratio 0.71, at PA 31 degrees.
    const a = vec2(-0.52, 0.85);
    const e = vec2(dot(pc, a), dot(pc, vec2(a.y, -a.x)).div(0.71));
    const r2 = dot(e, e);
    const sig = pow(r2.div(0.09).add(1), -0.4).div(r2.div(25).add(1)).toVar();
    const acc = vec3(0).toVar();
    for (let k = 0; k < 2; k++) {
      // About 400 bright giants a square parsec at the centre.
      const st = cellStar(pc, pp, sig.mul(400), k);
      // Most are old red giants; young blue stars gather inside half a parsec.
      const blue = step(st.y, length(pc).lessThan(0.5).select(float(0.3), float(0.04)));
      const col = mix(mix(vec3(1, 0.66, 0.42), vec3(1, 0.84, 0.66), st.z), vec3(0.72, 0.84, 1), blue);
      acc.addAssign(col.mul(st.x));
    }
    // The unresolved light of the faint majority: a warm haze that follows the crowd.
    return acc.add(vec3(1, 0.62, 0.38).mul(0.12).mul(sig).mul(smoothstep(0.004, 0.02, pp)));
  }).setLayout({ name: 'crowd', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // M87, Pōwehi's galaxy, at true scale: a giant elliptical, its jet, its clusters.
  const m87 = Fn(([P]) => {
    const c = vec3(0).toVar();
    const kp = P.div(uGal.y).toVar();
    const pp = uView.w.mul(2).div(screenSize.y).div(uGal.y).toVar();
    // The galaxy shows whole only far out; up close its even light would wash the frame.
    const far = smoothstep(1e-4, 4e-3, pp).toVar();
    If(far.greaterThan(0), () => {
      const ja = uGal.zw;
      // The major axis stands 45 degrees from the jet; the axis ratio is 0.9.
      const mj = vec2(ja.x.sub(ja.y), ja.x.add(ja.y)).mul(0.70711);
      const e = vec2(dot(kp, mj), dot(kp, vec2(mj.y.negate(), mj.x)).div(0.9));
      // A Sersic n = 4 profile, half-light radius 8 kpc, with a flat core to 0.6 kpc.
      const I = exp(pow(sqrt(dot(e, e).add(0.36)).div(8), 0.25).sub(1).mul(-7.67));
      c.assign(vec3(1, 0.86, 0.68).mul(0.09).mul(log(I.mul(2).add(1))));
      // The jet runs 1.6 kpc on the near side, with the knots HST-1, D, A, B and C.
      const s = dot(kp, ja).toVar(), t = dot(kp, vec2(ja.y.negate(), ja.x));
      const w = max(pp.mul(0.8), max(s, 0).mul(0.03).add(0.02)), kw = max(0.05, pp);
      const g = (at, k) => exp(pow(s.sub(at).div(kw), 2).negate()).mul(k);
      const kn = float(0.25).add(g(0.07, 1.2)).add(g(0.25, 0.5)).add(g(0.85, 0.5)).add(g(1, 1)).add(g(1.15, 0.8)).add(g(1.45, 0.5));
      c.addAssign(vec3(0.7, 0.82, 1).mul(0.6).mul(kn).mul(smoothstep(0, 0.05, s)).mul(smoothstep(1.7, 1.5, s)).mul(exp(t.mul(t).div(w.mul(w)).negate())));
      // About 12,000 globular clusters, spread wider than the light.
      const gs = float(40).div(dot(kp, kp).div(9).add(1));
      for (let k = 0; k < 2; k++) {
        const gc = cellStar(kp, pp, gs, k);
        c.addAssign(mix(vec3(1, 0.85, 0.65), vec3(0.85, 0.9, 1), gc.y).mul(gc.x).mul(0.35));
      }
    });
    return c.mul(far);
  }).setLayout({ name: 'm87', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // The runaway's frame: x along its heading, in R.
  const runFrame = (P) => {
    const ax = vec2(cos(uBow.y), sin(uBow.y));
    return vec2(dot(P, ax), ax.x.mul(P.y).sub(ax.y.mul(P.x))).div(R);
  };
  // Wilkin's bow shape: r(t) = S sqrt(3 (1 - t cot t)) / sin t, t from the apex.
  const wilkin = (S, t) => S.mul(sqrt(max(t.div(tan(t)).oneMinus().mul(3), 0))).div(sin(t));

  // Kind 0: a bow shock; one arc across the whole zoom (Tom, 2026-12-06).
  const bowShock = Fn(([P]) => {
    const q = runFrame(P).toVar();
    const d = length(q).toVar();
    const t = acos(clamp(q.x.div(max(d, 1e-4)), -1, 1)).toVar();
    const S = uBow.z;
    const rt = wilkin(S, max(t, 0.02)).toVar();
    const wt = S.mul(t.mul(0.1).add(0.06));
    const shT = exp(pow(d.sub(rt).div(wt), 2).negate());
    // Filaments ripple along it, and a faint glow fills the space inside the arc.
    const filT = N.fbm(vec3(q.mul(5).div(S), 4)).mul(1.3).mul(N.fbm(vec3(q.mul(17).div(S), 9)).mul(0.6).add(0.6)).add(0.35);
    const fillT = smoothstep(rt, rt.mul(0.6), d).mul(smoothstep(0, rt.mul(0.5), d)).mul(0.12);
    return uBowC.mul(shT.mul(filT).add(fillT)).mul(exp(t.mul(-0.6))).mul(smoothstep(2.6, 1.4, t));
  }).setLayout({ name: 'bowShock', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // Kind 1: a wake of knotted gas behind the star.
  const wake = Fn(([P]) => {
    const q = runFrame(P).toVar();
    const back = q.x.negate().toVar();
    const w = back.mul(0.035).add(0.35);
    const tail = exp(pow(q.y.div(w), 2).negate()).mul(smoothstep(0.8, 2.5, back)).mul(exp(back.negate().div(uBow.z)));
    const kn = N.fbm(vec3(back.mul(0.15).sub(uTime.mul(0.5)), q.y.mul(0.5), 4)).mul(0.9).add(0.5);
    return uBowC.mul(tail).mul(kn);
  }).setLayout({ name: 'wake', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // Kind 3: Mira's tail; uBow.z grows to 8,100 radii, 13 light years (Tom, 2026-12-06).
  const miraTail = Fn(([P]) => {
    const q = runFrame(P).toVar();
    const s = uBow.z;
    const d = length(q);
    // The bow: Wilkin's shape again, its apex s ahead of the star.
    const t = max(acos(clamp(q.x.div(max(d, 1e-4)), -1, 1)), 0.02).toVar();
    const rb = wilkin(s, t);
    const bw = s.mul(t.mul(0.08).add(0.05));
    const fil = N.fbm(vec3(q.mul(5).div(s), 2)).mul(1.2).add(0.4);
    const bow = exp(pow(d.sub(rb).div(bw), 2).negate()).mul(exp(t.mul(-0.9))).mul(fil).mul(smoothstep(2, 1.2, t));
    // The tail: gas the bow sweeps back, a stream that widens and breaks into eddies.
    const bk = max(q.x.negate(), 0).div(s).toVar();
    // The stream sways slowly as its eddies shed.
    const yc = q.y.sub(s.mul(0.18).mul(sqrt(bk)).mul(sin(bk.mul(0.5).sub(uTime.mul(0.03))))).toVar();
    const w = s.mul(bk.mul(0.05).add(0.45));
    const core = exp(pow(yc.div(w), 2).negate()).mul(smoothstep(-0.3, 1.2, bk)).mul(exp(bk.div(-22)));
    // Knots drift back with the gas, very slowly; they grow as the stream ages.
    const k0 = N.fbm(vec3(bk.mul(0.9).div(bk.mul(0.04).add(1)).add(uTime.mul(0.02)), yc.mul(2).div(s), 7));
    const kn = k0.mul(k0).mul(2.2).mul(N.fbm(vec3(bk.mul(2.5), yc.mul(4).div(s), 3)).mul(0.8).add(0.6)).add(0.25);
    return uBowC.mul(bow.mul(1.8).add(core.mul(kn).mul(0.9)));
  }).setLayout({ name: 'miraTail', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  const kindOf = (B: StarSpec) => (B.bow ? B.bow.kind : -1);
  return {
    /** The far scenes this star can show. */
    keyOf(B: StarSpec): string {
      return [B === STARS.sun, B === STARS.sgra, B === STARS.powehi].map(x => (x ? 1 : 0)).join('') + kindOf(B) + '.' + (B.bow?.style ?? 0);
    },
    /** True when this star's runaway kind is ported here. */
    has(B: StarSpec) { return kindOf(B) >= 0; },
    /** The far stars' weight: a lens scene's deep field takes their place. */
    starsK(B: StarSpec) { return kindOf(B) === 2 ? uBow.x.greaterThan(0).select(lensIn().oneMinus(), float(1)) : float(1); },
    /** The heliopause crossing: a shock ripple runs out through the frame. fc: GL pixels. */
    ripple(fc, B: StarSpec) {
      if (B !== STARS.sun) return fc;
      const out = fc.toVar();
      // xh is 0 as the eye passes the nose, in steps of 14 AU.
      const xh = select(uHelio.greaterThan(0), uView.w.div(AU).sub(121).div(14), float(9)).toVar();
      const hit = uHelio.mul(exp(xh.mul(xh).negate())).toVar();
      If(hit.greaterThan(0.01), () => {
        const qr = fc.div(screenSize).sub(0.5).toVar();
        out.addAssign(qr.mul(sin(length(qr).mul(38).sub(xh.mul(7)))).mul(0.006).mul(hit).mul(screenSize));
      });
      return out;
    },
    /** The stars' veil inside the heliosheath: 0 clear, 1 veiled. */
    hIn(B: StarSpec) {
      if (B !== STARS.sun) return float(0);
      const xh = uView.w.div(AU).sub(121).div(14);
      return uHelio.mul(smoothstep(55, 90, uView.w.div(AU))).mul(smoothstep(1, -0.4, xh));
    },
    /** The far scenes over c; uCamW is the far view's weight. */
    apply(c0, P, r, B: StarSpec, uCamW, fc) {
      const c = c0.toVar();
      if (B === STARS.sgra) If(uCrowd.x.greaterThan(0), () => { c.addAssign(crowd(P).mul(uCrowd.x)); });
      if (B === STARS.powehi) If(uGal.x.greaterThan(0), () => { c.addAssign(m87(P).mul(uGal.x)); });
      if (B === STARS.sun) {
        If(uHelio.greaterThan(0), () => {
          // The heliopause crossing, felt first hand (Tom, 2026-12-06).
          const xh = uView.w.div(AU).sub(121).div(14);
          const hit = uHelio.mul(exp(xh.mul(xh).negate()));
          c.addAssign(helio(P).mul(uHelio).add(vec3(0.55, 0.7, 1).mul(0.06).mul(hit)));
        });
      }
      const k = kindOf(B);
      if (k === 2) {
        If(uBow.x.greaterThan(0), () => {
          const q = runFrame(P);
          c.addAssign(lens.scene(q, P.div(R), B.bow!.style ?? 0).mul(lensIn()).mul(0.9));
        });
      }
      if (k >= 4) {
        If(uBow.x.greaterThan(0).and(uNebOn.greaterThan(0)), () => {
          c.addAssign(nebula.scene(P, k, fc).mul(smoothstep(R, R * 1.5, r)));
        });
      }
      if (k === 0 || k === 1 || k === 3) {
        If(uBow.x.greaterThan(0), () => {
          const run = k === 0 ? bowShock(P) : k === 1 ? wake(P) : miraTail(P);
          // A bow shock grows in as the view pulls back; a wake shows from the full star.
          const gk = k === 0 ? smoothstep(0, 0.35, uCamW).mul(0.8) : k === 1 ? uCamW.mul(0.35).add(0.25) : mix(0.45, 0.8, smoothstep(0, 0.35, uCamW));
          c.addAssign(run.mul(gk).mul(smoothstep(R, R * 1.1, r)));
        });
      }
      return c;
    },
    frame(v: RenderFrame) {
      uHelio.value = v.helio ?? 0;
      uCrowd.value.fromArray(v.crowd ?? [0, 0, 0, 0]);
      uGal.value.fromArray(v.gal ?? [0, 0, 0, 0]);
      uBow.value.fromArray(v.bow);
      uBowC.value.fromArray(v.bowC);
      uDeepK.value = v.deepK ?? v.bow[2] ?? 1;
      nebula.frame(v);
      // A nebula's dust bakes a row of layers a frame, the first time it shows.
      const nk = NEB_KIND[v.bow[0] > 0 ? Math.round(v.bow[3]) : -1];
      uNebOn.value = nk !== undefined && X.neb.step(nk) ? 1 : 0;
    },
  };
}
