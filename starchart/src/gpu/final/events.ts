// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The final pass's events: giant flares, CMEs and their disk waves, superflares,
// dust puffs, wind clumps and accretion bursts.
// K: ../../render.ts FINAL quake, cme, ripple, superflare, dustPuff, clumps, accretion.
import type { RenderFrame } from '../../render.ts';
import { MAX_CME, R, type StarSpec } from '../../sun.ts';

/** grade: on vec3(hot, cool, pearl). hash: the pixel hash. */
export type EventCtx = { grade(s: unknown): unknown; hash(p: unknown): unknown; N: { fbm } };

export function makeEvents(THREE, TSL, X: EventCtx) {
  const { Fn, If, Loop, abs, acos, asin, atan, clamp, cos, cross, dot, exp, float, floor, fract, int, length, max, min, mix, mod, normalize, pow, sin, smoothstep, sqrt, step, tan, uniform, uniformArray, vec2, vec3 } = TSL;
  const v4 = () => uniform(new THREE.Vector4());
  const arr = (n) => uniformArray(Array.from({ length: n }, () => new THREE.Vector4()), 'vec4');
  const uQuake = v4(), uSuper = v4(), uPuff = v4(), uAcc = v4(), uAcc2 = v4();
  const uCme = arr(MAX_CME), uCme2 = arr(MAX_CME), uClump = arr(2), uClump2 = arr(2);
  const uCmeW = uniformArray(new Array(MAX_CME).fill(0), 'float');
  const uPuffW = uniform(0);
  // Loop ends as int uniforms: D3D keeps the loops, not unrolls them.
  const uLoop12 = uniform(12, 'int'), uLoop24 = uniform(24, 'int');
  const { grade, hash, N } = X;
  const g2 = (a, b) => grade(vec3(a, b, 0));
  // The point on the unit sphere under P, on the disk.
  const onDisk = (P, r) => vec3(P, sqrt(max(float(R * R).sub(r.mul(r)), 0))).div(R);
  // A frame round n: an axis square to it.
  const side = n => normalize(cross(n, abs(n.y).lessThan(0.9).select(vec3(0, 1, 0), vec3(1, 0, 0))));

  // 2D value noise that wraps every w along x: no seam round a circle.
  const vnw = Fn(([p, w]) => {
    const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
    const x0 = mod(i.x, w), x1 = mod(i.x.add(1), w);
    return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y.add(1))), hash(vec2(x1, i.y.add(1))), f.x), f.y);
  }).setLayout({ name: 'vnw', type: 'float', inputs: [{ name: 'p', type: 'vec2' }, { name: 'w', type: 'float' }] });

  // A magnetar's giant flare: the flash, a torn fireball shell, the pulsing tail.
  const quake = Fn(([P, r]) => {
    const flash = uQuake.x.mul(exp(r.div(-8 * R)).mul(1.6).add(0.25));
    const rs = uQuake.y.mul(R), w = rs.mul(0.05).add(0.08 * R);
    const a = atan(P.y, P.x);
    // The fireball tears as it goes: knots and gaps, brighter on one side.
    const n = N.fbm(vec3(cos(a).mul(4), sin(a).mul(4), uQuake.y.mul(0.6)));
    const clump = n.mul(n).mul(2.2).mul(cos(a.sub(2.6)).mul(0.45).add(0.55));
    // A thin shell seen in projection: a bright rim and a faint fill inside.
    const fill = r.lessThan(rs).select(rs.mul(0.12).div(sqrt(max(rs.mul(rs).sub(r.mul(r)), 0).add(w.mul(rs)))), float(0));
    const shell = exp(pow(r.sub(rs).div(w), 2).negate()).add(fill).mul(uQuake.z).mul(clump);
    const tail = uQuake.w.mul(exp(max(r.sub(R), 0).div(-3 * R)));
    return vec3(0.78, 0.82, 1).mul(flash.add(shell.mul(0.8))).add(vec3(0.7, 0.62, 1).mul(tail));
  }).setLayout({ name: 'quake', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  // A coronal mass ejection, after the ice-cream cone model.
  // It shows a bright front, a dark cavity and a bright core.
  const cme = Fn(([P, r]) => {
    const acc = vec3(0).toVar();
    // The cloud takes the star's own hue, kept clear of the exposure's white burn.
    const g = g2(0.9, 0.15).toVar();
    const tint = g.div(max(max(g.r, g.g), max(g.b, 1e-3))).toVar();
    Loop(MAX_CME, ({ i }) => {
      const c1 = uCme.element(i), c2 = uCme2.element(i);
      const L = c2.y;
      If(L.greaterThan(0), () => {
        const n = c1.xyz, F = c1.w;
        // The sine of the half angle: the shell's radius over its centre's distance.
        const SW = sin(uCmeW.element(i));
        const d = F.div(SW.add(1)).toVar(), rs = d.mul(SW).toVar();
        const C = n.mul(d).toVar();
        const q = P.sub(C.xy).toVar();
        const p = length(q).toVar();
        // The star hides the far side; over the disk only the near side shows.
        const vis = r.lessThan(R).select(smoothstep(rs.mul(-0.3), rs.mul(0.3), C.z), float(1)).toVar();
        If(p.lessThanEqual(rs.mul(1.35)).and(vis.greaterThan(0)), () => {
          const seed = c2.z, age = c2.x;
          // The column through a shell from 0.8 to 1.0 of rs: a bright rim, a dark cavity.
          const shell = sqrt(max(rs.mul(rs).sub(p.mul(p)), 0)).sub(sqrt(max(rs.mul(rs).mul(0.64).sub(p.mul(p)), 0))).mul(2).div(rs).toVar();
          // The front frays into loops and fine streaks.
          const u = atan(q.y, q.x).div(6.2831853).add(0.5);
          const pr = p.div(rs);
          const fil = vnw(vec2(u.mul(6), pr.mul(2.5).add(age.mul(0.08)).add(seed)), 6).mul(0.65).add(vnw(vec2(u.mul(12), pr.mul(5).add(seed)), 12).mul(0.35));
          const str = vnw(vec2(u.mul(24), pr.mul(7).sub(seed)), 24);
          shell.mulAssign(fil.mul(fil).mul(1.6).add(0.25).mul(str.add(0.5)));
          // Seen side-on the bubble is open below: its rim fades toward the star.
          const sd = length(n.xy);
          const front = sd.greaterThan(1e-3).select(dot(q.div(max(p, 1e-3)), n.xy.div(max(sd, 1e-3))), float(1)).toVar();
          shell.mulAssign(mix(float(1), smoothstep(-0.75, 0.35, front), smoothstep(0.2, 0.7, sd)));
          // The shock runs just ahead of the front: a faint, smooth sheath.
          const shock = exp(pow(p.sub(rs.mul(1.12)).div(rs.mul(0.07)), 2).negate()).mul(0.18).mul(smoothstep(-0.5, 0.5, front));
          // The core is the lifted prominence: a knotted twist low in the cavity.
          const cc = P.sub(n.xy.mul(d.sub(rs.mul(0.25))));
          const cr = rs.mul(0.28);
          const cd = dot(cc, cc).div(cr.mul(cr)).toVar();
          const core = float(0).toVar();
          // Only pixels near the core pay for its knots.
          If(cd.lessThan(6), () => {
            const kq = cc.div(cr).mul(1.8).add(seed).add(age.mul(0.12));
            const knot = vnw(kq, 1e4).mul(0.65).add(vnw(kq.mul(2.03).add(7.1), 1e4).mul(0.35));
            core.assign(exp(cd.negate()).mul(knot.mul(knot).mul(1.8).add(0.4)));
          });
          // The light thins as the cloud spreads.
          const fade = L.mul(pow(float(R).div(F), 1.1)).mul(vis);
          // A prominence's CME carries the prominence as its core: brighter, and warm.
          const pc = c2.w;
          const coreC = mix(vec3(1, 0.92, 0.9), vec3(1, 0.6, 0.48), min(pc, 1).mul(0.35));
          acc.addAssign(tint.mul(shell.mul(0.55).add(shock)).add(coreC.mul(core).mul(0.9).mul(pc.add(1))).mul(fade));
        });
      });
    });
    return acc;
  }).setLayout({ name: 'cme', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  // A CME's shock runs across the disk as a wave, after EIT and Moreton waves.
  const ripple = Fn(([c0, P, r]) => {
    const c = c0.toVar();
    const np = onDisk(P, r).toVar();
    const tint = mix(vec3(1), g2(0.9, 0.15), 0.35).toVar();
    Loop(MAX_CME, ({ i }) => {
      const c2 = uCme2.element(i);
      const L = c2.y, t = c2.x;
      If(L.greaterThan(0).and(t.lessThanEqual(10)), () => {
        const n = normalize(uCme.element(i).xyz).toVar();
        const ang = acos(clamp(dot(np, n), -1, 1)).toVar();
        // The front's angle from the site: fast at first, then it slows and fades.
        const a = exp(t.div(-3)).oneMinus().mul(1.7);
        const w = a.mul(0.05).add(0.05);
        const d = ang.sub(a).div(w).toVar();
        If(d.lessThanEqual(3), () => {
          // Azimuth round the site, for a patchy front.
          const e1 = side(n);
          const tq = np.sub(n.mul(dot(np, n)));
          const u = atan(dot(tq, cross(n, e1)), dot(tq, e1)).div(6.2831853).add(0.5);
          const pch = vnw(vec2(u.mul(8).add(c2.z), ang.mul(4)), 8).mul(0.9).add(0.3);
          const fade = L.mul(smoothstep(0, 0.4, t)).mul(smoothstep(4, 10, t).oneMinus()).toVar();
          c.addAssign(tint.mul(exp(d.mul(d).negate())).mul(pch).mul(0.6).mul(fade));
          c.mulAssign(float(1).sub(fade.mul(0.12).mul(smoothstep(0.5, -2, d)).mul(smoothstep(-12, -4, d))));
        });
      });
    });
    return c;
  }).setLayout({ name: 'ripple', type: 'vec3', inputs: [{ name: 'c', type: 'vec3' }, { name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  // A superflare's white-light flash, about 9,000 K: blue-white on a red star.
  const superflare = Fn(([P, r]) => {
    const ang = acos(clamp(dot(onDisk(P, r), uSuper.xyz), -1, 1));
    const disk = exp(ang.mul(ang).div(-0.2)).mul(1.3).add(0.25).mul(step(r, R));
    // Past the limb the glow shows only while the site faces the eye.
    const glow = exp(max(r.sub(R), 0).div(-0.3 * R)).mul(0.55).mul(smoothstep(-0.3, 0.3, uSuper.z)).mul(step(R, r));
    return vec3(0.82, 0.9, 1).mul(disk.add(glow)).mul(uSuper.w);
  }).setLayout({ name: 'superflare', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  // A red supergiant's dust puff, after Betelgeuse's 2019 surface mass ejection.
  const dustPuff = Fn(([c0, P, r]) => {
    const c = c0.toVar();
    const t = uPuff.w, W = uPuffW, s = uPuff.xyz;
    const np = onDisk(P, r).toVar();
    const ang = acos(clamp(dot(np, s), -1, 1));
    // The patch grows over about 6 s, to 0.5 rad round the site.
    const rad = exp(t.div(-6)).oneMinus().mul(0.38).add(0.12).toVar();
    const tq = vec2(atan(np.y.sub(s.y), np.x.sub(s.x)).div(6.2831853).add(0.5), ang.div(rad));
    const mot = vnw(vec2(tq.x.mul(7), tq.y.mul(2.5).add(t.mul(0.05))), 7).mul(0.55).add(vnw(vec2(tq.x.mul(15), tq.y.mul(5)), 15).mul(0.45)).toVar();
    // The plume glows hot first, then the dust condenses and darkens it.
    const hot = exp(t.div(-1.2)).mul(smoothstep(0, 0.3, t));
    const dust = smoothstep(0.8, 4, t).mul(smoothstep(18, 32, t).oneMinus()).toVar();
    // A ragged edge, set by the same mottling.
    const on = step(r, R).mul(smoothstep(rad, rad.mul(0.45), ang.add(mot.sub(0.5).mul(0.6).mul(rad)))).mul(mot.mul(mot).add(0.35)).toVar();
    c.addAssign(vec3(1, 0.72, 0.45).mul(hot).mul(on).mul(0.9).mul(W));
    // Dust takes more blue than red, so the patch reddens as it darkens.
    c.mulAssign(vec3(1).sub(vec3(0.8, 0.9, 1).mul(min(dust.mul(on).mul(W).mul(0.75), 0.85))));
    // Past the limb the dust cloud rises and spreads in the scattered starlight.
    const grow = exp(t.div(-8)).oneMinus();
    const q = P.sub(s.xy.mul(grow.mul(0.6).add(1).mul(R)));
    const w = grow.mul(0.3).add(0.25).mul(R);
    const cloud = exp(dot(q, q).div(w.mul(w)).negate()).mul(mot.mul(0.9).add(0.4)).mul(step(R, r)).mul(smoothstep(-0.4, 0.2, s.z));
    return mix(c, c.mul(0.45).add(vec3(0.32, 0.16, 0.08)), min(cloud.mul(dust).mul(0.8).mul(W), 0.8));
  }).setLayout({ name: 'dustPuff', type: 'vec3', inputs: [{ name: 'c', type: 'vec3' }, { name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  // A hot star's clumpy wind: a tap throws a burst of dense knots along the wind.
  // Each knot speeds up on the beta law and fades as it spreads.
  const clumps = Fn(([P]) => {
    const acc = vec3(0).toVar();
    const tint = mix(vec3(0.85, 0.92, 1), g2(1.2, 0.15), 0.4).toVar();
    Loop(2, ({ i: b }) => {
      const W = uClump2.element(b).x, seed = uClump2.element(b).y;
      If(W.greaterThan(0), () => {
        const s = uClump.element(b).xyz.toVar(), t = uClump.element(b).w;
        const e1 = side(s).toVar(), e2 = cross(s, e1).toVar();
        Loop({ start: int(0), end: uLoop24, type: 'int', condition: '<' }, ({ i }) => {
          const fi = float(i);
          const h1 = hash(vec2(fi, seed)), h2 = hash(vec2(seed, fi.add(3.1))).toVar(), h3 = hash(vec2(fi.add(7.7), seed.add(1.3)));
          // Knots leave over the first 1.5 s, inside a 0.55 rad cone round the site.
          const tt = t.sub(h3.mul(1.5)).toVar();
          If(tt.greaterThan(0), () => {
            const a = h1.mul(6.2831853), cn = sqrt(h2).mul(0.55);
            const d = normalize(s.add(tan(cn).mul(cos(a).mul(e1).add(sin(a).mul(e2))))).toVar();
            // Distance from the centre, in R: a fast start that settles to v_inf.
            const x = tt.sub(exp(tt.div(-0.8)).oneMinus().mul(0.8)).mul(0.9).add(1).toVar();
            const p3 = d.mul(x).mul(R).toVar();
            // The star hides knots behind it.
            If(p3.z.greaterThanEqual(0).or(length(p3.xy).greaterThanEqual(R)), () => {
              const q = P.sub(p3.xy);
              const rd = length(d.xy).greaterThan(1e-3).select(normalize(d.xy), vec2(1, 0));
              const along = dot(q, rd), across = dot(q, vec2(rd.y.negate(), rd.x));
              // A knot streaks along its path and grows as it spreads.
              const w = x.mul(0.02).add(0.025).mul(R);
              const w2 = w.mul(w);
              const k = exp(across.mul(across).div(w2).add(along.mul(along).div(w2.mul(6))).negate());
              // A knot swells out of the surface over its first second.
              const rise = smoothstep(0, 1.1, tt);
              acc.addAssign(tint.mul(k).mul(h2.mul(0.8).add(0.5)).mul(W).div(x.mul(x)).mul(rise).mul(smoothstep(6, 9, tt).oneMinus()));
            });
          });
        });
      });
    });
    return acc;
  }).setLayout({ name: 'clumps', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }] });

  // Magnetospheric accretion: gas leaves the disk's inner rim on dipole field lines.
  // It strikes the star in hot spots at mid latitudes.
  const PHI = [-0.45, 0.3, -0.2, 0.55], GAIN = [0.65, 1, 1, 0.55];
  // L: the field line's reach, at the disk's inner rim, in R.
  const LR = 1.35, TH0 = Math.asin(Math.sqrt(1 / LR));
  const accretion = Fn(([P, r]) => {
    const acc = vec3(0).toVar();
    // Nothing reaches past 1.6 R.
    If(r.lessThanEqual(1.6 * R), () => {
      const t = uAcc.w;
      const ax = uAcc.xyz.toVar(), e1 = uAcc2.xyz.toVar(), e2 = cross(ax, e1).toVar();
      const hot = vec3(0.8, 0.88, 1), gas = vec3(1, 0.78, 0.55);
      const np = onDisk(P, r).toVar();
      // Two funnels a side, at uneven azimuths, in both hemispheres.
      for (let k = 0; k < 4; k++) {
        const hemi = k < 2 ? 1 : -1;
        const u = e1.mul(Math.cos(PHI[k])).add(e2.mul(Math.sin(PHI[k]))).toVar();
        const a3 = u.mul(Math.sin(TH0)).add(ax.mul(hemi * Math.cos(TH0))).mul(R).toVar();
        Loop({ start: int(1), end: uLoop12, type: 'int', condition: '<=' }, ({ i }) => {
          const th = mix(TH0, 1.5708, float(i).div(12));
          const rr = sin(th).mul(sin(th)).mul(LR);
          const b3 = u.mul(sin(th)).add(ax.mul(cos(th).mul(hemi))).mul(rr.mul(R)).toVar();
          // The star hides a piece behind it.
          const m3 = a3.add(b3).mul(0.5);
          If(m3.z.greaterThanEqual(0).or(length(m3.xy).greaterThanEqual(R)), () => {
            const ab = b3.xy.sub(a3.xy);
            const h = clamp(dot(P.sub(a3.xy), ab).div(max(dot(ab, ab), 1e-6)), 0, 1);
            const dv = P.sub(a3.xy).sub(ab.mul(h));
            // Knots of gas run down the funnel, from the rim to the star.
            const sv = float(i).sub(1).add(h).div(12);
            const flow = pow(sin(sv.mul(2.5).add(t.mul(0.9)).add(k * 0.37).mul(6.2831853)).mul(0.5).add(0.5), 3).mul(0.55).add(0.45);
            // The stream is broad at the disk and narrows as it falls.
            const w = mix(0.075 * R, 0.03 * R, sv);
            const e = dot(dv, dv).div(w.mul(w));
            acc.addAssign(gas.mul(exp(e.negate()).mul(flow).mul(0.45).add(exp(e.mul(-0.2)).mul(0.08))).mul(GAIN[k]));
          });
          a3.assign(b3);
        });
        // The hot spot where the funnel meets the star.
        const f = u.mul(Math.sin(TH0)).add(ax.mul(hemi * Math.cos(TH0)));
        const ang = acos(clamp(dot(np, f), -1, 1));
        acc.addAssign(hot.mul(exp(ang.mul(ang).div(-0.012))).mul(1.3 * GAIN[k]).mul(step(r, R)));
      }
      // The burst lights the whole face a little.
      acc.addAssign(hot.mul(0.12).mul(step(r, R)));
    });
    return acc.mul(uAcc2.w);
  }).setLayout({ name: 'accretion', type: 'vec3', inputs: [{ name: 'P', type: 'vec2' }, { name: 'r', type: 'float' }] });

  return {
    /** The events this star can show: one final shader per set. */
    keyOf(B: StarSpec): string {
      return [B.quake, B.cme, B.superflare, B.puff, B.clumps, B.burst && B.yso].map(x => (x ? 1 : 0)).join('');
    },
    /** The events over c, at view point P a distance r from the centre, as FINAL orders them. */
    apply(c0, P, r, B: StarSpec) {
      const c = c0.toVar();
      if (B.quake) If(uQuake.x.add(uQuake.z).add(uQuake.w).greaterThan(0), () => { c.addAssign(quake(P, r)); });
      if (B.cme) {
        If(uCme2.element(0).y.add(uCme2.element(1).y).add(uCme2.element(2).y).add(uCme2.element(3).y).greaterThan(0), () => {
          c.addAssign(cme(P, r));
          If(r.lessThan(R), () => { c.assign(ripple(c, P, r)); });
        });
      }
      if (B.superflare) If(uSuper.w.greaterThan(0), () => { c.addAssign(superflare(P, r)); });
      if (B.puff) If(uPuffW.greaterThan(0), () => { c.assign(dustPuff(c, P, r)); });
      if (B.clumps) If(uClump2.element(0).x.add(uClump2.element(1).x).greaterThan(0), () => { c.addAssign(clumps(P)); });
      if (B.burst && B.yso) If(uAcc2.w.greaterThan(0), () => { c.addAssign(accretion(P, r)); });
      return c;
    },
    frame(v: RenderFrame) {
      uQuake.value.fromArray(v.quake);
      uSuper.value.fromArray(v.sup);
      uPuff.value.fromArray(v.puff);
      uPuffW.value = v.puffW;
      uAcc.value.fromArray(v.acc);
      uAcc2.value.fromArray(v.acc2);
      for (let k = 0; k < MAX_CME; k++) {
        uCme.array[k].fromArray(v.cme, k * 4);
        uCme2.array[k].fromArray(v.cme2, k * 4);
        uCmeW.array[k] = v.cmeW[k];
      }
      for (let b = 0; b < 2; b++) {
        uClump.array[b].fromArray(v.clump, b * 4);
        uClump2.array[b].fromArray(v.clump2, b * 4);
      }
    },
  };
}
