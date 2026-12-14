// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A black hole: each pixel's ray is bent past the hole, through its disc and clouds.
// It replaces the whole disk pass: hot, cool, the lensed stars and their warmth.
// K: ../../render.ts HOLE and holeTrace.
import type { SkyFeatureMaker } from './feature.ts';
import { BAND, BLR, CB0, CB1, CREACH, HOLE, QB, QC } from '../bakes.ts';
import { BCRIT } from '../../sun.ts';

const RIN = 3, ROUT = 20, REXIT = 40, SKYD = 40, TAU = 6.2831853, KCYC = 12;
// The layers turn: whole turns per 9600 s clock wrap, so the wrap shows no jump.
const BAND_W = TAU * 61 / 9600, BLR_W = TAU * 131 / 9600;

export const hole: SkyFeatureMaker = (THREE, TSL, N, X) => {
  const { Break, Fn, If, Loop, abs, atan, ceil, clamp, cos, cross, dot, exp, exp2, float, floor, fract, fwidth, int, length, log, log2, max, min, mix, mod, normalize, pow, screenCoordinate, select, sign, sin, smoothstep, sqrt, transpose, uniform, vec2, vec3, vec4 } = TSL;
  const { fbm, h13 } = N;
  // 1 plus the disc's roll, its tilt, its light, its heat.
  const uHole = uniform(new THREE.Vector4());
  // A screen pixel at the far plane, and the stars' gain.
  const uHoleSky = uniform(new THREE.Vector2());
  const uJet = uniform(0);
  // The frame blend's step, 0 to 63; 0 holds the dither still.
  const uHoleJ = uniform(0);
  // A tapped star's tear: point x and z, age, strength; and the core flash.
  const uHit = uniform(new THREE.Vector4(0, 0, 99, 0)), uHitCore = uniform(1);
  // The cloud layer: on, density, light, reach. The quasar: on, torus, clouds, winds.
  const uHoleV = uniform(new THREE.Vector4()), uHoleQ = uniform(new THREE.Vector4());
  // 1 for a starved hole's hot flow; its flare's angle, radius and light.
  const uRiaf = uniform(0), uHot = uniform(new THREE.Vector4());
  // The march's steps, from a uniform: D3D keeps one copy of the body.
  const uSteps = uniform(300, 'int'), u24 = uniform(24, 'int'), u8 = uniform(8, 'int');
  const bHole = X.bakes.node(), bBand = X.bakes.node(), bBlr = X.bakes.node();
  // Smooth texture noise, as the GLSL hn.
  const hn = X.bakes.hn;
  let U = null;

  const holeHit = (q) => {
    const d = length(q.sub(uHit.xy)), t = uHit.z;
    // The ring runs out at six radii a second and widens as it fades.
    const w = t.mul(0.6).add(0.5);
    const ring = exp(pow(d.sub(t.mul(6)).div(w), 2).negate()).mul(exp(t.div(-1.1)));
    const core = exp(d.mul(d).mul(-0.5)).mul(exp(t.div(-0.22)));
    return select(uHit.w.greaterThan(0), uHit.w.mul(ring.mul(1.6).add(core.mul(4).mul(uHitCore))), float(0));
  };
  // The view frame to the hole's frame: the star's turn, the disc's roll, its tilt.
  const hFrame = (v) => {
    const q = U.uToSun.mul(v).toVar();
    const rc = cos(uHole.x.sub(1)), rs = sin(uHole.x.sub(1));
    const qx = rc.mul(q.x).add(rs.mul(q.y)), qy = rs.negate().mul(q.x).add(rc.mul(q.y));
    const c = cos(uHole.y), s = sin(uHole.y);
    return vec3(qx, c.mul(qy).add(s.mul(q.z)), s.negate().mul(qy).add(c.mul(q.z)));
  };
  const vFrame = (q) => {
    const c = cos(uHole.y), s = sin(uHole.y);
    const py = c.mul(q.y).sub(s.mul(q.z)), pz = s.mul(q.y).add(c.mul(q.z));
    const rc = cos(uHole.x.sub(1)), rs = sin(uHole.x.sub(1));
    return transpose(U.uToSun).mul(vec3(rc.mul(q.x).sub(rs.mul(py)), rs.mul(q.x).add(rc.mul(py)), pz));
  };
  // Novikov and Thorne's temperature, softened at the ISCO.
  const ntF = (q) => pow(q, 0.75).mul(pow(max(float(1).sub(sqrt(q).mul(0.94)), 0), 0.25)).div(0.52);
  // Gravity and Doppler shift for gas on circles at r; R3 the point's full radius.
  const shift = (p, v, r, R3, bmin) => {
    const beta = sqrt(float(0.5).div(max(r.sub(1), bmin)));
    const ph = vec3(p.z.negate(), 0, p.x).div(max(r, 1e-3));
    return sqrt(max(float(1).sub(float(1).div(R3)), 0)).mul(sqrt(max(float(1).sub(beta.mul(beta)), 0))).div(float(1).add(beta.mul(dot(ph, v))));
  };
  // The Kepler shear cycle: two copies, each reset unseen.
  const shear = (r, phi) => {
    const om = sqrt(float(0.5).div(r.mul(r).mul(r)));
    const ca = U.uTime.div(KCYC).add(log(r).mul(1.7)).toVar();
    const fa = fract(ca), fb = fract(ca.add(0.5));
    const wa = float(1).sub(abs(fa.mul(2).sub(1)));
    const pa = phi.sub(om.mul(KCYC).mul(fa)).add(floor(ca).mul(2.3));
    const pb = phi.sub(om.mul(KCYC).mul(fb)).add(floor(ca.add(0.5)).mul(2.3)).add(1.7);
    return { pa, pb, wa };
  };

  // Gas light where a ray crosses the disc: hot, cool, and the cover.
  const holeDisc = Fn(([p, v]) => {
    const r = length(p.xz).toVar();
    const phi = atan(p.z, p.x);
    const { pa, pb, wa } = shear(r, phi);
    const lr = log(r).mul(9);
    // Fine across the radius, long along the orbit: streaks.
    const ta = fbm(vec3(cos(pa).mul(2.2), sin(pa).mul(2.2), lr));
    const tb = fbm(vec3(cos(pb).mul(2.2), sin(pb).mul(2.2), lr.add(5.3)));
    const dens = mix(0.4, 1.45, smoothstep(0.3, 0.7, mix(tb, ta, wa))).toVar();
    const f = ntF(float(RIN).div(r)).toVar();
    const I = pow(f, 3.2).mul(dens);
    // The cool outer gas is thinner, so it never reads as dark blots.
    const a = smoothstep(ROUT, ROUT - 5, r).mul(smoothstep(RIN - 0.35, RIN + 0.25, r)).mul(clamp(dens.mul(0.55).add(0.5), 0, 0.97)).mul(mix(0.4, 1, smoothstep(ROUT - 1, RIN + 4, r)));
    const g = shift(p, v, r, r, float(0.2)).toVar();
    const L = I.mul(g.mul(g).mul(g).mul(g)).mul(uHole.z).mul(holeHit(p.xz).add(1)).toVar();
    // Hot, approaching gas takes the cool ramp: bluer and whiter.
    const blue = smoothstep(0.7, 1.6, pow(f, 1.5).mul(g).mul(uHole.w));
    return vec3(L.mul(float(1).sub(blue)), L.mul(blue), a);
  }).setLayout({ name: 'holeDisc', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }, { name: 'v', type: 'vec3' }] });

  // Point stars on a far plane, in two scales that cross-fade with the zoom.
  // fw: one pixel's footprint there, so a lensed star spreads and keeps its flux.
  const holeStars = Fn(([s, fw]) => {
    const px = uHoleSky.x;
    const lev = log2(px.mul(40)).mul(0.5);
    const k0 = floor(lev), wt = fract(lev);
    const s0 = px.mul(0.7), sw = max(s0, fw.mul(0.55)).toVar(), k = s0.mul(s0).div(sw.mul(sw));
    const acc = vec2(0).toVar();
    for (let l = 0; l < 2; l++) {
      const kl = k0.add(l).toVar();
      const cell = exp2(kl.mul(2)).toVar();
      const fade = l === 0 ? float(1).sub(wt) : wt;
      const c0 = floor(s.div(cell).sub(0.5)).toVar();
      for (let i = 0; i < 4; i++) {
        const cc = c0.add(vec2(i & 1, i >> 1)).toVar();
        If(h13(vec3(cc, kl)).lessThanEqual(0.3), () => {
          const sp = cc.add(vec2(h13(vec3(cc, kl.add(17))), h13(vec3(cc, kl.add(31))))).mul(cell);
          // Most stars are faint; a few are bright.
          const br = pow(h13(vec3(cc, kl.add(53))), 4).mul(0.25).add(pow(h13(vec3(cc, kl.add(71))), 40).mul(2.5)).add(0.03);
          const d = s.sub(sp);
          const e = br.mul(fade).mul(k).mul(exp(dot(d, d).negate().div(sw.mul(sw).mul(2)))).toVar();
          acc.addAssign(vec2(e, e.mul(h13(vec3(cc, kl.add(89))))));
        });
      }
    }
    return acc;
  }).setLayout({ name: 'holeStars', type: 'vec2', inputs: [{ name: 's', type: 'vec2' }, { name: 'fw', type: 'float' }] });

  // A quasar's jet along the spin axis: the near jet and the counter-jet.
  // Knots sit at even steps of log distance, so each zoom shows some.
  const holeJet = Fn(([b2]) => {
    const a = vFrame(vec3(0, 1, 0)).toVar();
    const l2 = max(length(a.xy), 0.05);
    const ax = a.xy.div(l2).toVar();
    const along = dot(b2, ax), side = b2.x.mul(ax.y).sub(b2.y.mul(ax.x)).toVar(), across = abs(side);
    const d = abs(along).div(l2).toVar();
    const w = d.mul(0.08).add(0.35).toVar();
    const core = exp(pow(across.div(w.mul(0.3)), 2).negate()), sheath = exp(pow(across.div(w), 2).negate());
    const ld = log(max(d, 1e-3)).toVar();
    const knots = pow(sin(ld.mul(7).sub(U.uTime.mul(0.35))).mul(0.5).add(0.5), 10).mul(2.2).add(0.35);
    // Two helical strands wind round the column; the near one shines brighter.
    let hel = float(0);
    for (let k = 0; k < 2; k++) {
      const ph = ld.mul(9).sub(U.uTime.mul(0.6)).add(k * 3.14159);
      const off = w.mul(0.55).mul(sin(ph));
      hel = hel.add(exp(pow(side.sub(off).div(w.mul(0.13)), 2).negate()).mul(max(cos(ph), 0).mul(0.55).add(0.45)));
    }
    const grain = fbm(vec3(ld.mul(6).sub(U.uTime.mul(0.3)), across.div(w).mul(2), 3)).mul(0.6).add(0.7);
    const L = uJet.mul(core.mul(1.1).add(sheath.mul(0.3)).add(hel.mul(0.9))).mul(knots).mul(grain).mul(smoothstep(2, 6, d)).mul(pow(d.div(8).add(1), -0.7)).toVar();
    // Beaming: the jet toward the eye shines; the counter-jet is a faint trace.
    const near = along.mul(a.z).mul(sign(dot(a.xy, ax))).greaterThanEqual(0);
    return select(near, vec2(L, 0), vec2(0, L.mul(0.1)));
  }).setLayout({ name: 'holeJet', type: 'vec2', inputs: [{ name: 'b2', type: 'vec2' }] });

  // The cloud layer's height: thin inside, flaring outward; a hot flow stands half its radius.
  const holeHt = (r) => select(uRiaf.greaterThan(0.5), max(r, 1.5).mul(0.5), r.mul(0.06).add(0.3));
  // A cloud point in the hole's frame: hot and cool light per unit length, and extinction.
  const holeCloud = Fn(([p, v]) => {
    const out = vec3(0).toVar();
    const r = length(p.xz).toVar(), R3 = length(p).toVar();
    If(r.greaterThanEqual(CB0).or(uRiaf.greaterThan(0.5)).and(r.lessThanEqual(CB1)).and(R3.greaterThanEqual(1.05)), () => {
      const H = holeHt(r).toVar();
      const phi = atan(p.z, p.x);
      const { pa, pb, wa } = shear(r, phi);
      const rho = log(r.div(CB0)).div(Math.log(CB1 / CB0)).toVar();
      const zeta = clamp(p.y.div(H.mul(CREACH)).mul(0.5).add(0.5), 0, 1).toVar();
      const n = mix(X.bakes.read(bHole, HOLE, vec3(pb.div(TAU), rho, zeta)), X.bakes.read(bHole, HOLE, vec3(pa.div(TAU), rho, zeta)), wa).toVar();
      If(uRiaf.greaterThan(0.5), () => {
        // A hot flow: clear gas down to the horizon, brightest near the hole.
        const fo = uHoleV.w.div(18);
        const rad = pow(max(R3, 1.2).div(RIN), -3.5).mul(0.2).mul(smoothstep(1.02, 1.6, R3)).mul(smoothstep(fo.mul(14), fo.mul(6), R3));
        const dr = exp(pow(p.y.div(H), 2).negate()).mul(n.x.mul(n.x).mul(1.4).add(0.3)).mul(rad).mul(uHoleV.y).toVar();
        // A flare: a hot spot rides the flow at the Kepler rate (GRAVITY 2018).
        const hs = float(0).toVar();
        If(uHot.z.greaterThan(0), () => {
          const ang = uHot.x.add(sqrt(float(0.5).div(uHot.y.mul(uHot.y).mul(uHot.y))).mul(U.uTime)).toVar();
          const tg = vec3(sin(ang).negate(), 0, cos(ang));
          const d = p.sub(vec3(cos(ang), 0, sin(ang)).mul(uHot.y)).toVar();
          const al = dot(d, tg).toVar();
          const dp = d.sub(tg.mul(al));
          hs.assign(uHot.z.mul(exp(dot(dp, dp).div(-0.245).sub(al.mul(al).div(1.62)))));
        });
        If(dr.add(hs).greaterThanEqual(1e-4), () => {
          const fr = ntF(float(RIN).div(max(r, RIN)));
          const gr = shift(p, v, r, R3, float(0.5)).toVar();
          const bl = smoothstep(0.7, 1.6, pow(fr, 1.5).mul(gr).mul(uHole.w)).toVar();
          const lr = gr.mul(gr).mul(gr).mul(1.4).mul(uHole.z).mul(uHoleV.z).mul(holeHit(p.xz).add(1)).toVar();
          // The hot spot burns whiter than the flow round it.
          const hb = max(bl, 0.6);
          out.assign(vec3(vec2(lr.mul(float(1).sub(bl)), lr.mul(bl)).mul(dr).add(vec2(lr.mul(float(1).sub(hb)), lr.mul(hb)).mul(hs)), dr.mul(0.12)));
        });
      }).Else(() => {
        // A puffy top that rises and falls with the noise, with a soft skin.
        const top = n.x.mul(1.3).add(0.45).mul(H).toVar();
        const puff = smoothstep(top, top.mul(0.35), abs(p.y));
        const env = smoothstep(RIN - 0.5, RIN + 1, r).mul(smoothstep(ROUT + 3, ROUT - 3, r));
        // Strata: thin sheets stacked over the height.
        const strata = pow(cos(p.y.div(H).mul(4).add(0.8).sub(n.x.mul(3))).mul(0.5).add(0.5), 2).mul(1.4).add(0.3).toVar();
        const d = env.mul(puff).mul(strata).mul(n.x.mul(n.x).mul(1.8).add(0.2)).mul(uHoleV.y).toVar();
        If(d.greaterThanEqual(1e-4), () => {
          const f = ntF(float(RIN).div(max(r, RIN))).toVar();
          const g = shift(p, v, r, R3, float(0.5)).toVar();
          const blue = smoothstep(0.7, 1.6, pow(f, 1.5).mul(g).mul(uHole.w)).toVar();
          // Faces toward the hole catch more of the inner disc's light.
          const lit = clamp(n.y.mul(4.5).add(0.45), 0.12, 2.2).toVar();
          // Cloud between this point and the hole shades it.
          const rho2 = log(r.mul(0.9).div(CB0)).div(Math.log(CB1 / CB0)), rho3 = log(r.mul(0.8).div(CB0)).div(Math.log(CB1 / CB0));
          const n2 = X.bakes.read(bHole, HOLE, vec3(pa.div(TAU), rho2, zeta)).x, n3 = X.bakes.read(bHole, HOLE, vec3(pa.div(TAU), rho3, zeta)).x;
          const shade = exp(uHoleV.y.mul(-1.6).mul(smoothstep(0.35, 0.8, n2).add(smoothstep(0.35, 0.8, n3).mul(0.7))));
          // Tops catch the light; the gaps between strata sit darker.
          const tops = smoothstep(0, top, abs(p.y)).mul(0.5).add(0.5);
          lit.mulAssign(shade.mul(0.75).add(0.25).mul(tops).mul(strata.mul(0.3).add(0.6)));
          const lum = pow(f, 2.2).mul(1.4).mul(lit).mul(g.mul(g).mul(g)).mul(uHole.z).mul(uHoleV.z).mul(holeHit(p.xz).add(1)).toVar();
          out.assign(vec3(vec2(lum.mul(float(1).sub(blue)), lum.mul(blue)).mul(d), d.mul(0.75)));
        });
      });
    });
    return out;
  }).setLayout({ name: 'holeCloud', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }, { name: 'v', type: 'vec3' }] });

  // The clouds along one step of the ray, from ta to tb; acc is hot, cool and the transmission.
  // Samples sit on one grid along the whole ray, so no seam shows where steps meet.
  const holeCloudSeg = Fn(([x0, x1, v0, v1, ta, tb, segL, s0, acc0]) => {
    const acc = acc0.toVar();
    const ra = length(mix(x0, x1, ta).xz), rb = length(mix(x0, x1, tb).xz);
    // A hot flow's light is gone past 14 radii: no samples out there.
    const lo = select(uRiaf.greaterThan(0.5), float(0), float(CB0 - 1)), hi = select(uRiaf.greaterThan(0.5), float(15), float(CB1 + 1));
    const hm = holeHt(max(ra, rb)).mul(CREACH).toVar();
    const y0 = mix(x0.y, x1.y, ta).toVar(), y1 = mix(x0.y, x1.y, tb).toVar(), dy = y1.sub(y0).toVar();
    If(max(ra, rb).greaterThanEqual(lo).and(min(ra, rb).lessThanEqual(hi)).and(min(y0, y1).lessThanEqual(hm)).and(max(y0, y1).greaterThanEqual(hm.negate())), () => {
      const a = ta.toVar(), b = tb.toVar(), ok = float(1).toVar();
      If(abs(dy).greaterThan(1e-5), () => {
        const ua = hm.negate().sub(y0).div(dy), ub = hm.sub(y0).div(dy);
        const l = max(0, min(ua, ub)), h = min(1, max(ua, ub));
        ok.assign(select(h.greaterThan(l), float(1), float(0)));
        a.assign(mix(ta, tb, l));
        b.assign(mix(ta, tb, h));
      });
      If(ok.greaterThan(0), () => {
        // A hot flow is smooth and thick: half as many samples serve it.
        const HS = select(uRiaf.greaterThan(0.5), float(0.3), float(0.15)).toVar();
        const sb = s0.add(b.mul(segL)).toVar();
        const m = ceil(s0.add(a.mul(segL)).div(HS).sub(0.5)).toVar();
        Loop({ start: int(0), end: u24, type: 'int', condition: '<' }, ({ i }) => {
          const sm = m.add(float(i)).add(0.5).mul(HS).toVar();
          If(sm.greaterThanEqual(sb), () => { Break(); });
          const t = sm.sub(s0).div(segL);
          const e = holeCloud(mix(x0, x1, t), normalize(mix(v0, v1, t))).toVar();
          acc.assign(vec3(acc.x.add(acc.z.mul(e.x).mul(HS)), acc.y.add(acc.z.mul(e.y).mul(HS)), acc.z.mul(exp(e.z.negate().mul(HS)))));
          If(acc.z.lessThan(0.01), () => { Break(); });
        });
      });
    });
    return acc;
  }).setLayout({ name: 'holeCloudSeg', type: 'vec3', inputs: [
    { name: 'x0', type: 'vec3' }, { name: 'x1', type: 'vec3' }, { name: 'v0', type: 'vec3' }, { name: 'v1', type: 'vec3' },
    { name: 'ta', type: 'float' }, { name: 'tb', type: 'float' }, { name: 'segL', type: 'float' }, { name: 's0', type: 'float' }, { name: 'acc', type: 'vec3' }] });

  // A quasar's gas at a point: hot and cool light per unit length, and extinction.
  const holeVol = Fn(([p, v]) => {
    const r = length(p.xz).toVar(), y = p.y, R3 = length(p).toVar();
    const out = vec3(0).toVar();
    If(R3.greaterThanEqual(1.05).and(uHoleQ.x.greaterThan(0)), () => {
      const phi = atan(p.z, p.x).toVar();
      // The dusty torus: thick, clumpy, dark; its inner rim glows where the disc lights it.
      const RT = 30, ar = 6;
      If(uHoleQ.y.greaterThan(0).and(r.greaterThan(QB.r0)).and(r.lessThan(QB.r1)).and(abs(y).lessThan(QB.y)), () => {
        const t = X.bakes.read(bBand, BAND, vec3(phi.sub(U.uTime.mul(BAND_W)).div(TAU), r.sub(QB.r0).div(QB.r1 - QB.r0), y.div(2 * QB.y).add(0.5))).toVar();
        const dd = t.x.mul(uHoleQ.y).toVar();
        If(dd.greaterThan(1e-3), () => {
          const taper = smoothstep(RT, 39, r);
          // A billow shades its own far side.
          const lit = taper.mul(0.3).add(0.25).mul(pow(float(RT - ar).div(r), 2)).add(exp(max(r.sub(RT - ar), 0).mul(-0.6)).mul(0.75)).mul(exp(t.y.mul(-1.2)));
          out.addAssign(vec3(dd.mul(lit.add(0.03)).mul(0.6), 0, dd.mul(0.7)));
        });
      });
      // Broad-line clouds: a layer above the disc and one below.
      If(uHoleQ.z.greaterThan(0).and(r.greaterThan(QC.r0)).and(r.lessThan(QC.r1)).and(abs(y).greaterThan(0.5)).and(abs(y).lessThan(QC.y)), () => {
        const t = X.bakes.read(bBlr, BLR, vec3(phi.sub(U.uTime.mul(BLR_W)).div(TAU), r.sub(QC.r0).div(QC.r1 - QC.r0), y.div(2 * QC.y).add(0.5))).toVar();
        const cl = t.x.mul(uHoleQ.z).toVar();
        If(cl.greaterThan(1e-3), () => {
          out.addAssign(vec3(0, cl.mul(exp(t.y.mul(-1.8)).add(0.12)).mul(0.22 * 14).div(R3), cl.mul(0.45)));
        });
      });
      // Some clumps ride among the layers; each shell turns whole at its Kepler rate.
      If(uHoleQ.z.greaterThan(0).and(r.greaterThan(10.5)).and(r.lessThan(25.5)).and(abs(y).lessThan(10)), () => {
        const k = floor(r.sub(10.5).div(5)).toVar(), rk = k.mul(5).add(13).toVar();
        const om = floor(sqrt(float(0.5).div(rk.mul(rk).mul(rk))).mul(0.5 * 9600 / TAU).add(0.5)).mul(TAU / 9600);
        const nc = floor(rk.mul(TAU / 7)).toVar();
        const u = phi.sub(U.uTime.mul(om)).div(TAU).mul(nc).toVar();
        const jy = floor(y.add(10).div(5)), yc = jy.mul(5).sub(7.5).toVar();
        const id = vec3(k, mod(floor(u), nc), jy).toVar();
        const h = h13(id.add(3.1));
        // More clumps near the disc, fewer high above it.
        If(h.lessThan(exp(yc.mul(yc).div(-80)).mul(0.28)), () => {
          const hr = h13(id.add(11.7)), hs = h13(id.add(23.9));
          const o = vec3(r.sub(rk).sub(hr.sub(0.5).mul(0.4)), y.sub(yc).sub(hs.sub(0.5).mul(0.4)), fract(u).sub(0.5).mul(TAU).mul(rk).div(nc)).toVar();
          const rad = pow(h13(id.add(37.3)), 1.5).mul(1.2).add(0.8).toVar();
          const oq = o.mul(vec3(1, 1, 1 / 1.4)).toVar();
          const dq = length(oq).div(rad).add(hn(o.mul(0.9).add(id.mul(7.3))).sub(0.5).mul(0.25));
          const s = pow(max(float(1).sub(dq.mul(dq)), 0), 2);
          const lit = smoothstep(0.7, -0.7, dot(oq.div(rad), normalize(vec3(rk, yc, 0)))).mul(0.65).add(0.35);
          const cl = s.mul(h13(id.add(51.1)).add(0.4)).mul(smoothstep(10.5, 12.5, r)).mul(uHoleQ.z).toVar();
          out.addAssign(vec3(0, cl.mul(lit).mul(0.5 * 14).div(R3), cl.mul(0.25)));
        });
      });
      // Winds: streaks off the disc's faces, rising at 30 to 60 degrees.
      const el = atan(abs(y), r).toVar();
      If(uHoleQ.w.greaterThan(0).and(r.greaterThan(4)).and(R3.lessThan(40)).and(el.greaterThan(0.35)).and(el.lessThan(1.2)), () => {
        const dn = p.div(R3);
        const n = hn(vec3(dn.x.mul(5), dn.z.mul(5).add(sign(y).mul(7)), log(R3).mul(1.6).sub(U.uTime.mul(0.25))));
        const w = smoothstep(0.5, 0.85, n).mul(smoothstep(0.35, 0.6, el)).mul(smoothstep(1.2, 0.9, el)).mul(smoothstep(4, 8, r)).mul(smoothstep(36, 14, R3)).mul(6).div(R3).mul(uHoleQ.w).toVar();
        out.addAssign(vec3(0, w.mul(0.04), w.mul(0.01)));
      });
    });
    return out;
  }).setLayout({ name: 'holeVol', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }, { name: 'v', type: 'vec3' }] });

  // 1 / r^5 without pow: the trace calls it four times a step.
  const ip5 = (x) => { const r2 = dot(x, x); return float(1).div(r2.mul(r2).mul(sqrt(r2))); };

  return {
    id: 'uHole',
    /** A smaller sky pass: its pixels are wider, so the lensed stars keep their size. j: the blend's step. */
    small(v, s: number, j: number) {
      uHoleSky.value.set(v.holeSky[0] / s, v.holeSky[1]);
      uHoleJ.value = j;
    },
    frame(v) {
      uHole.value.fromArray(v.hole);
      uHoleSky.value.fromArray(v.holeSky);
      uHoleJ.value = 0;
      uJet.value = v.jet;
      uHit.value.fromArray(v.hit);
      uHitCore.value = v.hitCore ?? 1;
      uHoleV.value.fromArray(v.holeV);
      uHoleQ.value.fromArray(v.holeQ);
      uRiaf.value = v.riaf ?? 0;
      if (v.hot) uHot.value.fromArray(v.hot); else uHot.value.set(0, 0, 0, 0);
      if (v.holeV[0] > 0) bHole.value = X.bakes.hole();
      if (v.holeQ[0] > 0) { bBand.value = X.bakes.band(); bBlr.value = X.bakes.blr(); }
    },
    // hot, cool, the lensed starlight and its warmth.
    whole(c) {
      U = c.U;
      const { R, P } = c;
      const b2 = P.mul(BCRIT / R).toVar();
      const b = length(b2).toVar();
      const v = hFrame(vec3(0, 0, -1)).toVar();
      // Inside the exit sphere the ray starts on it; outside it passes straight by.
      const x = hFrame(vec3(b2, select(b.lessThan(REXIT), sqrt(max(float(REXIT * REXIT).sub(b.mul(b)), 0)), float(0)))).toVar();
      // The bend from far away up to the start: the weak-field term.
      const pp = x.sub(v.mul(dot(x, v)));
      const a0 = float(1).add(dot(normalize(x), v)).div(max(b, 1e-3)).toVar();
      v.assign(normalize(v.mul(cos(a0)).sub(normalize(pp.add(1e-6)).mul(sin(a0)))));
      const acc = vec3(0, 0, 1).toVar();
      const gone = float(0).toVar();
      // The path from the plane in front of the exit sphere: the cloud samples' grid.
      const sPath = select(b.lessThan(REXIT), float(REXIT).sub(sqrt(max(float(REXIT * REXIT).sub(b.mul(b)), 0))), float(0)).toVar();
      // A still offset per pixel: the slices break into fine noise, not ladders.
      // The frame blend steps the offset each frame, so the grain averages out.
      sPath.addAssign(fract(h13(vec3(screenCoordinate.xy, 7)).add(uHoleJ.mul(0.618034))).mul(0.15));
      // Interleaved gradient noise: a still offset for the quasar's samples.
      const jq = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar();
      If(b.lessThan(REXIT), () => {
        const hv = cross(x, v);
        const h2 = dot(hv, hv).toVar();
        Loop({ start: int(0), end: uSteps, type: 'int', condition: '<' }, () => {
          const r = length(x).toVar();
          If(r.lessThan(1), () => { gone.assign(1); Break(); });
          If(r.greaterThan(REXIT).and(dot(x, v).greaterThan(0)), () => { Break(); });
          // Small steps near the photon sphere; long ones far out.
          const dt = clamp(r.mul(r).mul(0.045), 0.025, min(r.mul(0.3), 2.4)).toVar();
          const x0 = x.toVar(), v0 = v.toVar();
          const acc4 = (q) => q.mul(h2.mul(-1.5)).mul(ip5(q));
          const k1 = v0, a1 = acc4(x0).toVar();
          const xb = x0.add(k1.mul(dt.mul(0.5))).toVar();
          const k2 = v0.add(a1.mul(dt.mul(0.5))).toVar(), a2 = acc4(xb).toVar();
          const xc = x0.add(k2.mul(dt.mul(0.5))).toVar();
          const k3 = v0.add(a2.mul(dt.mul(0.5))).toVar(), a3 = acc4(xc).toVar();
          const xd = x0.add(k3.mul(dt)).toVar();
          const k4 = v0.add(a3.mul(dt)).toVar(), a4 = acc4(xd).toVar();
          x.addAssign(k1.add(k2.mul(2)).add(k3.mul(2)).add(k4).mul(dt.div(6)));
          v.addAssign(a1.add(a2.mul(2)).add(a3.mul(2)).add(a4).mul(dt.div(6)));
          // The cloud layer: the part of this step in front of the disc's plane comes first.
          const tc = select(x0.y.mul(x.y).lessThan(0), x0.y.div(x0.y.sub(x.y)), float(1)).toVar();
          const segL = dt.mul(length(mix(v0, v, 0.5))).toVar();
          If(uHoleV.x.greaterThan(0), () => {
            acc.assign(holeCloudSeg(x0, x, v0, v, float(0), tc, segL, sPath, acc));
            // A quasar's torus, clouds and winds: four or eight samples a step.
            const xm = mix(x0, x, 0.5).toVar();
            const rm = length(xm).toVar(), ym = abs(xm.y).toVar();
            If(uHoleQ.x.greaterThan(0).and(rm.lessThan(uHoleV.w)).and(rm.greaterThan(4)).and(ym.lessThan(12).or(ym.greaterThan(length(xm.xz).mul(0.3)))), () => {
              const ns = select(abs(length(xm.xz).sub(30)).lessThan(9).and(ym.lessThan(6)), float(8), float(4)).toVar();
              const seg = segL.div(ns).toVar();
              Loop({ start: int(0), end: u8, type: 'int', condition: '<' }, ({ i }) => {
                If(float(i).greaterThanEqual(ns), () => { Break(); });
                const tt = float(i).add(jq).div(ns);
                const e = holeVol(mix(x0, x, tt), normalize(mix(v0, v, tt))).toVar();
                acc.assign(vec3(acc.x.add(acc.z.mul(e.x).mul(seg)), acc.y.add(acc.z.mul(e.y).mul(seg)), acc.z.mul(exp(e.z.negate().mul(seg)))));
              });
            });
            If(acc.z.lessThan(0.01), () => { Break(); });
          });
          // Each crossing of the disc adds light; many crossings make the photon ring.
          If(uRiaf.lessThan(0.5).and(x0.y.mul(x.y).lessThan(0)), () => {
            const t = x0.y.div(x0.y.sub(x.y)).toVar();
            const p = mix(x0, x, t).toVar();
            const rp = length(p.xz);
            If(rp.greaterThan(RIN - 0.4).and(rp.lessThan(ROUT)), () => {
              const cd = holeDisc(p, normalize(mix(v0, v, t))).toVar();
              // Within the cloud layer the plane is thinner, so the two never fight.
              const a = cd.z.mul(select(uHoleV.x.greaterThan(0), float(0.55), float(1))).toVar();
              acc.assign(vec3(acc.x.add(acc.z.mul(cd.x).mul(a)), acc.y.add(acc.z.mul(cd.y).mul(a)), acc.z.mul(float(1).sub(a))));
            });
          });
          If(acc.z.lessThan(0.01), () => { Break(); });
          // The cloud layer behind the disc's plane.
          If(uHoleV.x.greaterThan(0).and(tc.lessThan(1)), () => {
            acc.assign(holeCloudSeg(x0, x, v0, v, tc, float(1), segL, sPath, acc));
          });
          If(acc.z.lessThan(0.01), () => { Break(); });
          sPath.addAssign(segL);
        });
      });
      // Past the exit sphere: the weak-field rest of the bend.
      const vn = normalize(v).toVar();
      const bb = length(cross(x, vn));
      const al = float(1).sub(dot(normalize(x), vn)).div(max(bb, 1e-3)).toVar();
      const perp = x.sub(vn.mul(dot(x, vn)));
      const dir = vFrame(normalize(vn.mul(cos(al)).sub(normalize(perp.add(1e-6)).mul(sin(al))))).toVar();
      // The far plane: the lens equation, then a stereographic map for rays bent far round.
      const s = b2.add(dir.xy.mul(SKYD * 2).div(max(float(1).sub(dir.z), 1e-3))).toVar();
      const st = holeStars(s, length(fwidth(s))).mul(uHoleSky.y).mul(acc.z).mul(float(1).sub(gone)).toVar();
      const hot = acc.x.toVar(), cool = acc.y.toVar();
      If(uJet.greaterThan(0), () => {
        const j = holeJet(b2).toVar();
        // The near jet stands in front; the counter-jet hides behind the hole.
        const back = j.y.mul(acc.z).mul(float(1).sub(gone));
        hot.addAssign(j.x.mul(0.35).add(back.mul(0.35)));
        cool.addAssign(j.x.add(back));
      });
      return vec4(hot, cool, st.x, st.y.div(max(st.x, 1e-6)));
    },
  };
};
