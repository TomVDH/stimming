// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Leaf litter on WebGPU: one fallen leaf or twig, from its local point. litter.ts is its WebGL2 half.
// Local space: half the leaf's length is 1.
// x runs from the stalk to the tip, y is up.
// The host places the pieces, finds the nearest one, and owns the lights.
//
//   const L = makeLitter(TSL);
//   L.set(values);                                   // the keys of LITTER_FX
//   const hit = L.trace(ro, rd, kind, seed, px);     // x: the ray's length or -1, yz: the leaf's point, w: cover
//   const m = L.shade(hit.yz, rd, kind, seed, px);   // colour, normal, coat, roughness, thin, wet
//   col = L.light(m, view, key).mul(keyColour).add(L.fill(m, above, below)).add(sky.mul(L.gloss(m, view)));
//   L.dist(q, kind, seed)                            // the outline alone, for a shadow or a caustics mask
// px is the size of a pixel in local units.
import { LITTER_BEE as BEE, LITTER_COLOURS as C, LITTER_FX, LITTER_LIMB, LITTER_REACH } from './litter-fx.js';

/** The litter's parts as TSL. T is the three/tsl namespace. */
export function makeLitter(T, values = {}) {
  const { Fn, If, Loop, Break, abs, clamp, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, reflect, select, sin, smoothstep, sqrt, step, uniform, vec2, vec3, vec4 } = T;
  const u = Object.fromEntries(Object.entries({ ...LITTER_FX.defaults, ...values }).map(([k, v]) => [k, uniform(v)]));
  const fn = (name, type, inputs, body) => Fn(body).setLayout({ name, type, inputs: inputs.map(([n, t]) => ({ name: n, type: t })) });

  const hash = fn('ltHash', 'float', [['p', 'vec2']], ([p]) => {
    const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
    q.addAssign(dot(q, q.yzx.add(33.33)));
    return fract(q.x.add(q.y).mul(q.z));
  });
  const noise = fn('ltNoise', 'float', [['p', 'vec2']], ([p]) => {
    const i = floor(p).toVar(), f = fract(p).toVar(), k = f.mul(f).mul(f.mul(-2).add(3));
    return mix(mix(hash(i), hash(i.add(vec2(1, 0))), k.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), k.x), k.y);
  });
  // 1 below a, 0 above b.
  // WGSL does not define smoothstep with falling edges.
  const fall = (a, b, x) => smoothstep(a, b, x).oneMinus();
  const fbm = p => noise(p).mul(0.55).add(noise(p.mul(2.1).add(7.3)).mul(0.29)).add(noise(p.mul(4.3).add(3.1)).mul(0.16));
  // A capsule from a to a + b.
  const rod = (q, a, b, r) => { const p = q.sub(a); return length(p.sub(b.mul(clamp(dot(p, b).div(dot(b, b)), 0, 1)))).sub(r); };
  const bow = seed => fract(seed.mul(7.13)).sub(0.5).mul(0.22);

  // The twig: x is the distance to its nearest axis, y the radius there.
  const twig = fn('ltTwig', 'vec2', [['q', 'vec2'], ['seed', 'float']], ([q, seed]) => {
    const at = x => sin(x.mul(2.3).add(seed.mul(6))).mul(0.07).add(sin(x.mul(6.1).add(seed.mul(21))).mul(0.018));
    const side = step(0.5, fract(seed.mul(5.7))).mul(2).sub(1), x = clamp(q.x, -1, 1);
    const best = vec2(length(vec2(q.x.sub(x), q.y.sub(at(x)))), float(0.05).sub(x.mul(0.017)).add(exp(abs(x.sub(0.12)).mul(-22)).mul(0.012)).add(exp(abs(x.add(0.42)).mul(-22)).mul(0.01))).toVar();
    const arm = (from, dx, dz, r) => {
      const a = vec2(from, at(float(from))), b = vec2(dx, side.mul(dz)), p = q.sub(a), k = clamp(dot(p, b).div(dot(b, b)), 0, 1).toVar();
      // The arm bows, and swells into a bud at its tip.
      const d = length(p.sub(b.mul(k)).sub(vec2(0, side.mul(dz).mul(0.25)).mul(k.mul(k.oneMinus())))), w = float(r).mul(k.mul(-0.45).add(1)).add(smoothstep(0.86, 0.95, k).mul(0.008));
      If(d.sub(w).lessThan(best.x.sub(best.y)), () => { best.assign(vec2(d, w)); });
    };
    arm(0.12, 0.46, 0.36, 0.028);
    arm(-0.42, 0.24, -0.26, 0.022);
    return best;
  });

  // One lobe of the maple: x is the distance to its edge, y the place along it, z across it.
  const lobe = (p, z, angle, len) => {
    const c = Math.cos(angle), s = Math.sin(angle), a = p.x.mul(c).add(z.mul(s)).toVar(), b = z.mul(c).sub(p.x.mul(s)).toVar();
    const k = clamp(a.div(len), 0, 1).toVar(), saw = fract(k.mul(2.6).add(0.15));
    const w = pow(k.oneMinus(), 0.8).mul(len * 0.3).mul(mix(0.66, 1.25, saw.mul(fall(0.86, 1, saw)).mul(1.1)).add(k.mul(0.1))).mul(smoothstep(0, 0.32, k).mul(0.6).add(0.4));
    return vec3(length(vec2(min(a, 0).add(max(a.sub(len), 0)), b)).sub(w).mul(0.72), a, b);
  };
  const LOBES = [[0, 1.5], [0.8, 1.22], [1.72, 0.66]];
  // The veins follow the nearest axis, so they never jump inside the blade.
  const maple = fn('ltMaple', 'vec3', [['q', 'vec2']], ([q]) => {
    const p = q.add(vec2(0.55, 0)), z = abs(q.y), best = vec3(9, 0, 9).toVar();
    for (const [a, l] of LOBES) {
      const d = lobe(p, z, a, l).toVar();
      best.x.assign(min(best.x, d.x));
      If(d.y.greaterThan(-0.02).and(abs(d.z).lessThan(abs(best.z))), () => { best.yz.assign(d.yz); });
    }
    return best;
  });

  // The petal widens to a notched tip.
  const petal = q => {
    const w = smoothstep(-1, 0.45, q.x).mul(0.44).add(0.56).mul(0.78), r = length(vec2(q.x, q.y.div(w)));
    return max(r.sub(1).mul(0.72), q.x.sub(1).add(fall(0, 0.2, abs(q.y)).mul(0.17)).mul(0.6));
  };

  // A maple key: two seeds on one stalk, each with a wing. x runs along the wing, y across it, to its thick edge.
  const wing = q => { const x = q.x.add(0.35), z = abs(q.y); return vec2(x.mul(0.52337).add(z.mul(0.85211)), z.mul(0.52337).sub(x.mul(0.85211))); };
  const seedAt = w => length(vec2(w.x.sub(0.2).div(0.21), w.y.add(0.01).div(0.125)));
  const key = q => {
    const w = wing(q).toVar(), k = clamp(w.x.sub(0.16).div(1.09), 0, 1).toVar();
    const deep = pow(k, 0.8).mul(pow(k.oneMinus(), 0.42)).mul(0.6).add(0.02), blade = max(max(w.y.sub(0.065).add(pow(k, 7).mul(0.2)), w.y.negate().sub(deep)), max(w.x.sub(1.25), float(0.16).sub(w.x))).mul(0.8);
    return min(min(blade, seedAt(w).sub(1).mul(0.125)), rod(q, vec2(-0.3, 0), vec2(-0.62, 0), 0.018));
  };

  // A bark chip: a broken plate with six rough sides, longer along the grain.
  const chip = fn('ltChip', 'float', [['q', 'vec2'], ['seed', 'float']], ([q, seed]) => {
    const p = vec2(q.x, q.y.mul(1.5)).add(vec2(noise(q.mul(5).add(seed.mul(61))), noise(q.mul(5).add(seed.mul(83)))).sub(0.5).mul(0.2)).toVar(), d = float(-9).toVar();
    for (let i = 0; i < 6; i++) {
      const a = hash(vec2(i + 1, seed.mul(97))).sub(0.5).mul(0.7).add(i * Math.PI / 3), r = hash(vec2(i + 9, seed.mul(53))).mul(0.34).add(0.58);
      d.assign(max(d, p.x.mul(T.cos(a)).add(p.y.mul(sin(a))).sub(r)));
    }
    return d.mul(0.7);
  });
  // The ridges of the bark run along the grain: 0 in a crack, 1 on a ridge.
  const ridges = (q, seed) => noise(vec2(q.x.mul(2.4).add(seed.mul(31)), q.y.mul(8))).mul(0.62).add(noise(vec2(q.x.mul(8).add(seed.mul(17)), q.y.mul(23))).mul(0.38));

  // A bee: the distances to its body, its legs, its wings and the wings' veins.
  const beeAt = (q, seed) => q.add(vec2(noise(q.mul(1.7).add(seed.mul(41))), noise(q.mul(1.7).add(seed.mul(67)))).sub(0.5).mul(0.16));
  const bee = fn('ltBee', 'vec4', [['q', 'vec2'], ['seed', 'float']], ([q, seed]) => {
    const p = beeAt(q, seed).toVar(), s = vec2(p.x, abs(p.y)).toVar(), body = float(9).toVar(), legs = float(9).toVar(), wings = float(9).toVar(), vein = float(9).toVar();
    for (const [x, rx, ry] of BEE.body) body.assign(min(body, length(vec2(s.x.sub(x).div(rx), s.y.div(ry))).sub(1).mul(Math.min(rx, ry))));
    for (const [a, b, c] of BEE.legs) {
      legs.assign(min(legs, rod(s, vec2(...a), vec2(b[0] - a[0], b[1] - a[1]), 0.018)));
      legs.assign(min(legs, rod(s, vec2(...b), vec2(c[0] - b[0], c[1] - b[1]), 0.012)));
    }
    for (const [x, y, turn, rx, ry] of BEE.wings) {
      const d = s.sub(vec2(x, y)), k = vec2(d.x.mul(Math.cos(turn)).add(d.y.mul(Math.sin(turn))).div(rx), d.y.mul(Math.cos(turn)).sub(d.x.mul(Math.sin(turn))).div(ry)).toVar();
      const w = length(k).sub(1).mul(ry).toVar();
      const v = min(min(abs(w), abs(k.y.sub(0.25).add(k.x.mul(k.x).mul(0.5))).mul(ry)), min(abs(k.x.sub(0.1).sub(k.y.mul(0.35))), abs(k.x.add(0.45).add(k.y.mul(0.3)))).mul(rx));
      If(w.lessThan(wings), () => { wings.assign(w); vein.assign(v); });
    }
    return vec4(body, legs, wings, vein);
  });
  const beeTop = (q, seed) => {
    const p = beeAt(q, seed).toVar(), top = float(0.012).toVar();
    for (const [x, rx, ry, h] of BEE.body) { const k = vec2(p.x.sub(x).div(rx), p.y.div(ry)); top.assign(max(top, sqrt(max(dot(k, k).oneMinus(), 0)).mul(h).add(0.012))); }
    return top;
  };
  // The legs fold over the belly, as rods in space.
  const limbs = fn('ltLimbs', 'float', [['p', 'vec3'], ['seed', 'float']], ([p, seed]) => {
    const g = beeAt(p.xz, seed), s = vec3(g.x, p.y, abs(g.y)).toVar(), d = float(9).toVar(), at = ([x, z, y]) => vec3(x, y, z), to = (a, b) => vec3(b[0] - a[0], b[2] - a[2], b[1] - a[1]);
    for (const [a, b, c] of BEE.legs) { d.assign(min(d, rod(s, at(a), to(a, b), 0.018))); d.assign(min(d, rod(s, at(b), to(b, c), 0.012))); }
    return d;
  });

  const dist = fn('ltDist', 'float', [['p', 'vec2'], ['kind', 'float'], ['seed', 'float']], ([p, kind, seed]) => {
    const d = float(9).toVar();
    If(kind.greaterThan(6.5), () => { const b = bee(p, seed).toVar(); d.assign(min(min(b.x, b.y), b.z)); }).ElseIf(kind.greaterThan(5.5), () => { d.assign(chip(p, seed)); }).ElseIf(kind.greaterThan(4.5), () => { d.assign(key(p)); }).ElseIf(kind.greaterThan(3.5), () => { d.assign(petal(p)); }).ElseIf(kind.greaterThan(2.5), () => { const t = twig(p, seed); d.assign(t.x.sub(t.y)); }).Else(() => {
      const q = vec2(p.x, p.y.sub(bow(seed).mul(p.x.mul(p.x).oneMinus()))).toVar(), z = abs(q.y).toVar(), k = clamp(q.x.mul(0.5).add(0.5), 0, 1).toVar();
      const past = abs(q.x).sub(1);
      If(kind.lessThan(0.5), () => {
        const saw = fract(q.x.sub(z.mul(0.75)).mul(9)), w = pow(k, 0.62).mul(pow(k.oneMinus(), 0.8)).mul(fract(seed.mul(3.7)).mul(0.22).add(1.08)).add(saw.mul(0.02).mul(smoothstep(0, 0.1, k.mul(k.oneMinus()))));
        d.assign(max(z.sub(w).mul(0.85), past));
      }).ElseIf(kind.lessThan(1.5), () => {
        const w = pow(k, 0.7).mul(pow(k.oneMinus(), 0.95)).mul(fract(seed.mul(3.7)).mul(0.12).add(0.44));
        d.assign(max(z.sub(w).mul(0.95), past));
      }).Else(() => { d.assign(maple(q).x); });
      const from = select(kind.greaterThan(1.5), float(-0.5), float(-0.96));
      d.assign(min(d, rod(q, vec2(from, 0), vec2(float(-1.36).sub(from), bow(seed).mul(0.5)), 0.021)));
    });
    return d;
  });

  // The veins: x is the distance to the nearest one.
  // y is the swell of the blade between them, z is 1 on the midrib.
  const veins = fn('ltVeins', 'vec3', [['p', 'vec2'], ['kind', 'float'], ['seed', 'float']], ([p, kind, seed]) => {
    const out = vec3(0).toVar(), q = vec2(p.x, p.y.sub(bow(seed).mul(p.x.mul(p.x).oneMinus()))).toVar(), a = q.x.toVar(), b = q.y.toVar(), n = float(4.2).toVar(), lean = float(0.8).toVar();
    If(kind.greaterThan(1.5), () => { const m = maple(q); a.assign(m.y); b.assign(m.z); n.assign(5.2); lean.assign(0.95); })
      .ElseIf(kind.greaterThan(0.5), () => { n.assign(7); lean.assign(1.5); });
    const z = abs(b), s = a.sub(z.mul(lean)).add(z.mul(z).mul(0.35)).mul(n).add(step(0, b).mul(step(kind, 1.5)).mul(0.42)).add(noise(q.mul(2.6).add(seed.mul(37))).mul(0.5)).toVar(), f = abs(fract(s).sub(0.5)).toVar();
    // The midrib tapers to the tip.
    const mid = z.sub(max(float(0.011).sub(a.mul(0.007)), 0.003)), off = float(0.5).sub(f).div(n.mul(sqrt(lean.mul(lean).add(1))));
    const from = select(kind.greaterThan(1.5), smoothstep(0.05, 0.2, a), float(1));
    // The veins of a petal fan out from its base.
    const px = p.x.add(1.35), turn = p.y.div(px).mul(13).add(noise(p.mul(2.2).add(seed.mul(37))).mul(0.7)), ft = abs(fract(turn).sub(0.5));
    // The veins of a wing leave its thick edge and bend to the thin one.
    const wg = wing(p), fromEdge = max(float(0.07).sub(wg.y), 0), wt = abs(fract(wg.x.sub(sqrt(fromEdge).mul(1.7)).mul(13).add(noise(p.mul(4).add(seed.mul(37))).mul(0.6))).sub(0.5)), blade = smoothstep(0.3, 0.62, wg.x).mul(smoothstep(0.01, 0.05, fromEdge));
    // Fur on the bee's body.
    If(kind.greaterThan(6.5), () => { out.assign(vec3(1, noise(p.mul(vec2(26, 60))).mul(step(bee(p, seed).x, 0)), 0)); })
      .ElseIf(kind.greaterThan(5.5), () => { out.assign(vec3(1, smoothstep(0.25, 0.7, ridges(p, seed)).mul(2.4), 0)); })
      .ElseIf(kind.greaterThan(4.5), () => { out.assign(vec3(mix(float(1), float(0.5).sub(wt).div(30), blade), wt.mul(wt).mul(-4).add(1).mul(0.5).mul(blade), 0)); })
      .ElseIf(kind.greaterThan(3.5), () => { out.assign(vec3(float(0.5).sub(ft).mul(px).div(13), ft.mul(ft).mul(-4).add(1).mul(0.35), 0)); }).Else(() => { out.assign(vec3(min(mid, mix(float(1), off, from)), f.mul(f).mul(-4).add(1).mul(smoothstep(0, 0.06, z)), fall(0, 0.012, mid))); });
    return out;
  });

  // The blade's height without its veins. a: curl, bend, ripple.
  const sheet = fn('ltSheet', 'float', [['q', 'vec2'], ['kind', 'float'], ['seed', 'float'], ['a', 'vec3']], ([q, kind, seed, a]) => {
    // Both branches below read s, so it is set before them.
    const s = fract(seed.mul(11.7)).toVar(), wide = select(kind.lessThan(0.5), float(1.9), select(kind.lessThan(1.5), float(7), select(kind.lessThan(3.5), float(0.85), float(1.15))));
    const z2 = q.y.mul(q.y), end = q.x.sub(0.1), out = float(0).toVar();
    const h = z2.mul(wide).mul(a.x).mul(s.mul(0.5).add(0.6)).add(end.mul(end).mul(a.y).mul(0.34).mul(fract(seed.mul(17.3)).mul(0.7).add(0.5)));
    // Each leaf twists a little its own way.
    const leaf = h.add(q.x.mul(q.y).mul(s.sub(0.5)).mul(a.x).mul(0.8))
      .add(sin(q.x.mul(8.5).add(seed.mul(43)).add(step(0, q.y).mul(2))).mul(min(z2.mul(wide), 1)).mul(a.z).mul(0.11)).add(0.02);
    // The seed is a bump, the thick edge a ridge, and each wing lifts by its own amount.
    If(kind.greaterThan(6.5), () => { out.assign(beeTop(q, seed)); }).ElseIf(kind.greaterThan(5.5), () => {
      // A thick plate, uneven on top, with steep broken sides.
      const rise = smoothstep(0, 0.075, chip(q, seed).negate());
      out.assign(rise.mul(noise(q.mul(2.2).add(seed.mul(29))).mul(0.1).add(0.1)).add(q.x.mul(s.sub(0.5)).mul(0.12)).add(0.01));
    }).ElseIf(kind.greaterThan(4.5), () => {
      const w = wing(q).toVar(), r = seedAt(w).toVar(), side = mix(s, s.oneMinus(), step(0, q.y)), far = max(w.x.sub(0.25), 0).toVar(), rim = w.y.sub(0.03).div(0.04).toVar();
      out.assign(sqrt(max(r.mul(r).oneMinus(), 0)).mul(0.11).add(exp(rim.mul(rim).negate()).mul(0.022).mul(smoothstep(0.2, 0.4, w.x)))
        .add(far.mul(far).mul(a.y.mul(side.mul(0.4).add(0.08)))).add(w.y.mul(w.y).mul(a.x).mul(0.5))
        .add(sin(w.x.mul(9).add(seed.mul(43)).add(side.mul(5))).mul(smoothstep(0, 0.3, w.y.negate())).mul(a.z).mul(0.09)).add(0.02));
    }).Else(() => { out.assign(leaf); });
    return out;
  });
  const shape = () => vec3(u.curl, u.bend, u.ripple);

  /** The ray against one piece. x is its length, or -1; yz the leaf's point; w the cover of the edge. */
  const isTwigAt = kind => kind.greaterThan(2.5).and(kind.lessThan(3.5));
  const trace = fn('ltTrace', 'vec4', [['ro', 'vec3'], ['rd', 'vec3'], ['kind', 'float'], ['seed', 'float'], ['px', 'float'], ['a', 'vec3']], ([ro, rd, kind, seed, px, a]) => {
    const out = vec4(-1, 0, 0, 0).toVar(), R = LITTER_REACH;
    // The piece stands in a flat round box.
    const top = select(isTwigAt(kind), float(0.13), select(kind.greaterThan(4.5), select(kind.greaterThan(6.5), float(0.6), float(0.3)), float(0)).add(a.x.mul(0.75).add(a.y.mul(0.85)).add(a.z.mul(0.11)).add(0.04)));
    const low = select(isTwigAt(kind), float(-0.02), a.x.mul(-0.12).sub(a.z.mul(0.11)));
    const iy = float(1).div(select(abs(rd.y).lessThan(1e-4), float(1e-4), rd.y)).toVar(), y0 = low.sub(ro.y).mul(iy).toVar(), y1 = top.sub(ro.y).mul(iy).toVar();
    const A = max(dot(rd.xz, rd.xz), 1e-6).toVar(), B = dot(ro.xz, rd.xz).toVar(), q = B.mul(B).sub(A.mul(dot(ro.xz, ro.xz).sub(R * R))).toVar();
    If(q.greaterThan(0), () => {
      const r = sqrt(q), t0 = max(max(min(y0, y1), B.negate().sub(r).div(A)), 0).toVar(), t1 = min(max(y0, y1), B.negate().add(r).div(A)).toVar();
      If(t1.greaterThan(t0), () => {
        If(isTwigAt(kind), () => {
          const t = t0.toVar();
          Loop(26, () => {
            const p = ro.add(rd.mul(t)).toVar(), w = twig(p.xz, seed).toVar(), d = length(vec2(w.x, p.y.sub(0.045))).sub(w.y).toVar();
            If(d.lessThan(max(px.mul(0.35), 0.001)), () => { out.assign(vec4(t, p.x, p.z, 1)); Break(); });
            t.addAssign(d.mul(0.85));
            If(t.greaterThan(t1), () => { Break(); });
          });
        }).Else(() => {
          const N = 16, st = t1.sub(t0).div(N).toVar(), tp = t0.toVar(), p0 = ro.add(rd.mul(t0)).toVar(), fp = p0.y.sub(sheet(p0.xz, kind, seed, a)).toVar();
          Loop(N, () => {
            const t = tp.add(st).toVar(), p = ro.add(rd.mul(t)).toVar(), f = p.y.sub(sheet(p.xz, kind, seed, a)).toVar();
            If(f.mul(fp).lessThanEqual(0), () => {
              const x = tp.add(st.mul(fp.div(fp.sub(f)))).toVar(), h = ro.add(rd.mul(x)).toVar();
              // One more step on the secant lands the point on the sheet.
              const g = h.y.sub(sheet(h.xz, kind, seed, a)).toVar();
              If(g.mul(fp).greaterThan(0), () => { x.assign(mix(x, t, g.div(g.sub(f)))); }).Else(() => { x.assign(mix(tp, x, fp.div(fp.sub(g).add(1e-9)))); });
              // A steep side needs halving: the secant steps over it.
              If(kind.greaterThan(4.5), () => {
                const lo = tp.toVar(), hi = t.toVar();
                for (let i = 0; i < 7; i++) {
                  const m = lo.add(hi).mul(0.5).toVar(), y = ro.add(rd.mul(m)).toVar();
                  If(y.y.sub(sheet(y.xz, kind, seed, a)).mul(fp).greaterThan(0), () => { lo.assign(m); }).Else(() => { hi.assign(m); });
                }
                x.assign(hi);
              });
              h.assign(ro.add(rd.mul(x)));
              const cover = clamp(float(0.5).sub(dist(h.xz, kind, seed).div(max(px, 1e-4))), 0, 1).toVar();
              // A bee's wing is clear between its veins.
              If(kind.greaterThan(6.5), () => {
                const b = bee(h.xz, seed).toVar(), clear = clamp(b.x.div(max(px, 1e-4)).add(0.5), 0, 1);
                cover.assign(clamp(float(0.5).sub(min(b.x, b.z).div(max(px, 1e-4))), 0, 1));
                cover.mulAssign(mix(float(1), mix(float(0.9), float(0.34), smoothstep(0.006, max(px, 0.008).add(0.006), b.w)), clear));
              });
              If(cover.greaterThan(0.01), () => { out.assign(vec4(x, h.x, h.z, cover)); Break(); });
            });
            tp.assign(t);
            fp.assign(f);
          });
          If(kind.greaterThan(6.5), () => {
            const t = t0.toVar(), end = select(out.x.greaterThan(0), out.x, t1).toVar();
            Loop(28, () => {
              const p = ro.add(rd.mul(t)).toVar(), d = limbs(p, seed).toVar();
              // A thin leg stays a line from afar.
              If(d.lessThan(max(px.mul(0.7), 0.001)), () => { out.assign(vec4(t, p.x.add(LITTER_LIMB), p.z, 1)); Break(); });
              t.addAssign(d.mul(0.8));
              If(t.greaterThan(end), () => { Break(); });
            });
          });
        });
      });
    });
    return out;
  });

  // The fine net between the veins: 1 on a thread.
  const net = q => fall(0, 0.09, abs(noise(q.mul(34)).sub(0.5))).max(fall(0, 0.07, abs(noise(q.mul(71).add(11)).sub(0.5))).mul(0.6));

  /** The surface at a point of a piece. rd is the ray that met it. */
  function shade(hit, rd, kind, seed, px) {
    const limb = step(LITTER_LIMB / 2, hit.x).toVar(), q = vec2(hit.x.sub(limb.mul(LITTER_LIMB)), hit.y).toVar();
    const a = shape(), isTwig = step(2.5, kind).mul(step(kind, 3.5)).toVar(), isPetal = step(3.5, kind).mul(step(kind, 4.5)).toVar(), isKey = step(4.5, kind).mul(step(kind, 5.5)).toVar(), isChip = step(5.5, kind).mul(step(kind, 6.5)).toVar(), isBee = step(6.5, kind).toVar(), e = max(px, 0.004).toVar(), rnd = k => fract(seed.mul(k));
    const v = veins(q, kind, seed).toVar(), d = dist(q, kind, seed).toVar();
    // The veins blur into the blade before they are thinner than a pixel.
    const near = fall(0.012, 0.05, px).toVar(), line = fall(0, e.add(0.006), v.x).mul(near).toVar();
    // The net shows close up only.
    const close = fall(0.004, 0.012, px).toVar();
    const relief = p => { const w = veins(p, kind, seed); return w.y.mul(0.02).sub(fall(0, 0.016, w.x).mul(0.012)).add(fbm(p.mul(vec2(26, 30))).mul(0.006)).sub(net(p).mul(close).mul(0.0022)); };
    const H = p => sheet(p, kind, seed, a), X = vec2(e, 0), Z = vec2(0, e);
    const h0 = H(q).toVar(), smoothN = normalize(vec3(h0.sub(H(q.add(X))), e, h0.sub(H(q.add(Z))))).toVar();
    const r0 = relief(q).toVar(), k = u.veins.mul(near).mul(isPetal.mul(-0.75).add(1)).mul(isKey.mul(-0.72).add(1)).mul(1.6).toVar();
    const bladeN = normalize(vec3(h0.sub(H(q.add(X))).add(r0.sub(relief(q.add(X))).mul(k)), e, h0.sub(H(q.add(Z))).add(r0.sub(relief(q.add(Z))).mul(k))));
    // The twig is round; its bark has long cracks and rings.
    const w0 = twig(q, seed).toVar(), wx = twig(q.add(X), seed), wz = twig(q.add(Z), seed), slope = vec2(wx.x.sub(w0.x), wz.x.sub(w0.x)).div(e).toVar();
    const rise = clamp(w0.x.div(w0.y), 0, 1).toVar(), crack = noise(vec2(q.x.mul(14), q.y.mul(95).add(seed.mul(30)))).mul(0.6).add(noise(vec2(q.x.mul(45), q.y.mul(260).add(seed.mul(70)))).mul(0.4)).toVar(), ring = fall(0.05, 0.35, abs(fract(q.x.mul(5).add(noise(q.mul(9)).mul(0.5))).sub(0.5))).toVar();
    const barkN = normalize(vec3(slope.x.mul(rise), sqrt(max(rise.mul(rise).oneMinus(), 0.02)), slope.y.mul(rise)).add(vec3(ring.mul(0.12), 0, crack.sub(0.5).mul(0.7)).mul(u.veins)));

    const under = step(0, dot(rd, smoothN)).mul(isTwig.oneMinus()).toVar(), flip = under.mul(-2).add(1);
    // A leg is round.
    const g0 = bee(q, seed).y.toVar(), gs = vec2(bee(q.add(X), seed).y.sub(g0), bee(q.add(Z), seed).y.sub(g0)).div(e), gr = clamp(g0.div(0.015).add(1), 0, 1).toVar(), legN = vec3(gs.x.mul(gr), sqrt(max(gr.mul(gr).oneMinus(), 0.02)), gs.y.mul(gr));
    const n = normalize(mix(mix(bladeN.mul(flip), barkN, isTwig), legN, limb)).toVar(), calm = normalize(mix(mix(smoothN.mul(flip), barkN, isTwig), legN, limb)).toVar();

    // Colour: green stays longest along the veins, and leaves the edges first.
    const pickKind = list => mix(mix(vec3(...list[0]), vec3(...list[1]), step(0.5, kind)), vec3(...list[2]), step(1.5, kind));
    const patch = fbm(q.mul(3.1).add(seed.mul(91))).toVar(), fine = fbm(q.mul(24).add(seed.mul(17))).toVar(), edge = fall(0, 0.16, d.negate()).toVar();
    const old = clamp(u.age.add(rnd(23.9).sub(0.5).mul(u.vary).mul(0.95)), 0, 1).toVar(), mixing = old.mul(old.oneMinus()).mul(4).toVar();
    const t = clamp(old.add(patch.sub(0.5).mul(0.75).mul(mixing)).add(edge.mul(0.16).mul(mixing)).sub(fall(0, 0.07, v.x).mul(0.17).mul(mixing)), 0, 1).toVar();
    const c = mix(mix(mix(pickKind(C.green), pickKind(C.turning), smoothstep(0.08, 0.4, t)), pickKind(C.autumn), smoothstep(0.4, 0.68, t)), pickKind(C.brown), smoothstep(0.7, 0.97, t)).toVar();
    c.mulAssign(fine.mul(0.5).add(0.75).mul(rnd(31.1).mul(0.3).add(0.85)));
    c.assign(mix(c, mix(vec3(...C.vein), c.mul(1.7), smoothstep(0.55, 1, t)), line.mul(0.5)));
    c.mulAssign(net(q).mul(close).mul(0.16).add(0.94));
    // A petal: deep pink at its base, paler toward the tip, with darker veins.
    const bloom = mix(vec3(...C.petalBase), mix(vec3(...C.blush), vec3(...C.pale), rnd(31.1)), smoothstep(-1.05, 0.1, q.x.add(patch.sub(0.5).mul(0.3))));
    c.assign(mix(c, bloom.mul(fine.mul(0.16).add(0.92)).mul(line.mul(-0.16).add(1)), isPetal));
    // A maple key: a papery wing, a blush near the seed, and a darker seed.
    const wg = wing(q).toVar(), kernel = fall(0.85, 1.05, seedAt(wg)).mul(isKey).toVar(), ripe = mix(mix(vec3(...C.keyGreen), vec3(...C.keyTan), smoothstep(0.1, 0.5, t)), vec3(...C.keyBrown), smoothstep(0.65, 1, t));
    const paper = mix(ripe, vec3(...C.keyBlush), fall(0.25, 0.95, wg.x).mul(0.55).mul(rnd(31.1))).mul(fine.mul(0.35).add(0.82)).mul(line.mul(-0.24).add(1));
    c.assign(mix(c, mix(paper, ripe.mul(fine.mul(0.5).add(0.4)), kernel.mul(0.75)).mul(fall(0, 0.05, abs(wg.y.sub(0.035))).mul(-0.32).mul(kernel.oneMinus()).add(1)), isKey));
    // Bark: grey plates with dark cracks and moss; red cork shows on the broken sides.
    const ridge = ridges(q, seed).toVar(), plate = mix(mix(vec3(...C.spot).mul(0.7), vec3(...C.bark), smoothstep(0.28, 0.5, ridge)), vec3(...C.moss), smoothstep(0.55, 0.8, ridge).mul(smoothstep(0.42, 0.62, patch)).mul(0.8));
    const broken = fall(0.03, 0.075, d.negate()).toVar(), layer = noise(vec2(d.mul(110), q.x.add(q.y).mul(4)));
    c.assign(mix(c, mix(plate.mul(noise(q.mul(vec2(19, 60))).mul(0.7).add(0.62)), vec3(...C.cork).mul(layer.mul(1.1).add(0.4)), broken.mul(0.9)).mul(fine.mul(0.7).add(0.68)).mul(rnd(31.1).mul(0.5).add(0.8)), isChip));
    // The bee: banded abdomen, golden fur on the thorax, black head and legs, smoky wings.
    const at = beeAt(q, seed), parts = bee(q, seed).toVar(), wing2 = step(0, parts.x).mul(limb.oneMinus()).toVar();
    const bands = smoothstep(0.32, 0.55, abs(fract(at.x.mul(5.2).add(0.2)).sub(0.5)).mul(2)), fur = mix(mix(bands, float(0.85), smoothstep(-0.02, 0.06, at.x)), float(0.05), smoothstep(0.42, 0.5, at.x));
    const coatC = mix(mix(vec3(...C.jet), vec3(...C.gold), fur).mul(noise(q.mul(vec2(24, 70))).mul(0.6).add(0.65)), vec3(...C.jet), limb);
    c.assign(mix(c, mix(coatC, mix(vec3(...C.jet), vec3(...C.smoke), smoothstep(0.004, 0.014, parts.w)), wing2), isBee));
    // Spots sit in cells; dry edges eat inward.
    const g = q.mul(5.5).add(seed.mul(57)).toVar(), id = floor(g).toVar(), o = fract(g).sub(0.5).sub(vec2(hash(id.add(3.1)), hash(id.add(8.7))).sub(0.5).mul(0.5)), sr = hash(id.add(17.3)).mul(0.2).add(0.04);
    const spot = fall(sr.mul(0.45), sr, length(o).add(fine.sub(0.5).mul(0.12))).mul(step(hash(id.add(41.9)), u.spots.mul(0.55))).toVar();
    const dry = fall(0, 0.1, d.negate().add(patch.sub(0.42).mul(0.3))).mul(u.spots).mul(smoothstep(0.1, 0.4, t));
    const hurt = clamp(max(spot, dry.mul(0.85)), 0, 1).mul(isPetal.mul(-0.7).add(1)).mul(isKey.mul(-0.6).add(1)).mul(isChip.max(isBee).oneMinus()).toVar();
    c.assign(mix(c, vec3(...C.spot).mul(fine.add(0.8)), hurt.mul(0.85)));
    // The underside is paler and matt.
    c.assign(mix(c, mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.55).mul(1.25).add(0.02), under));
    const bark = mix(mix(vec3(...C.bark), vec3(...C.moss), smoothstep(0.5, 0.75, patch).mul(0.6)), vec3(...C.spot), crack.oneMinus().mul(crack.oneMinus()).mul(0.55).add(ring.mul(0.3)));
    // The broken ends show pale wood.
    c.assign(mix(c, mix(bark.mul(fine.mul(0.7).add(0.7)), vec3(...C.wood), smoothstep(0.965, 0.99, abs(q.x))), isTwig));

    // Water: a film, and round beads that stand on it.
    const wet = u.wet, bg = q.mul(5.5).add(seed.mul(13)).toVar(), bi = floor(bg).toVar(), bo = fract(bg).sub(0.5).sub(vec2(hash(bi.add(5.3)), hash(bi.add(2.9))).sub(0.5).mul(0.45)).toVar();
    const br = hash(bi.add(12.1)).mul(hash(bi.add(12.1))).mul(0.24).add(0.09).mul(smoothstep(0, 0.35, wet)).toVar(), bd = length(bo).div(max(br, 1e-3)).toVar();
    const bead = fall(0.86, 1, bd).mul(step(hash(bi.add(33.7)), u.beads.mul(0.85))).mul(step(0.01, wet)).mul(under.oneMinus()).mul(isTwig.max(isChip).max(isBee).oneMinus()).mul(fall(0.02, 0.06, px)).mul(step(d, br.mul(-0.2))).toVar();
    const dome = normalize(calm.add(vec3(bo.x, 0, bo.y).div(max(br, 1e-3)).mul(bead).mul(0.95)));
    c.mulAssign(mix(vec3(1), mix(vec3(0.62), pow(max(c, 1e-4), vec3(0.22)), 0.45), wet.mul(0.85)));
    // The rim of a bead is darker than its middle.
    c.mulAssign(mix(float(1), fall(0.3, 1.05, bd).mul(0.35).add(0.8), bead));
    const coat = clamp(max(wet.mul(0.85).mul(fine.mul(0.5).add(0.75)), bead), 0, 1).toVar();
    return {
      color: c, normal: n, coat, coatNormal: normalize(mix(mix(n, calm, wet.mul(0.75)), dome, bead)).toVar(),
      rough: clamp(u.rough.mul(fine.mul(0.35).add(0.82)).add(hurt.mul(0.25)).add(under.mul(0.25)).add(isTwig.max(isChip).mul(0.3)).add(isBee.mul(mix(float(0.15), float(-0.2), wing2.max(limb)))).sub(line.mul(0.1)), 0.12, 1).toVar(),
      coatRough: mix(float(0.2), float(0.13), bead),
      // A bead, and where the point lies in it, from its middle to its rim.
      bead, lens: vec2(bo).div(max(br, 1e-3)).toVar(),
      thin: u.thin.mul(isTwig.oneMinus()).mul(isChip.oneMinus()).mul(isBee.mul(wing2.oneMinus()).oneMinus()).mul(isPetal.mul(0.4).add(1)).mul(isKey.mul(0.5).add(1)).mul(kernel.mul(-0.9).add(1)).mul(line.mul(-0.55).add(1)).mul(hurt.mul(-0.75).add(1)).mul(old.mul(-0.35).add(1)).toVar(),
      // The hollows between the veins and the sides of a twig see less sky.
      shade: mix(float(1).sub(line.mul(0.25).mul(u.veins)), crack.mul(0.35).add(0.65), isTwig).toVar(),
    };
  }

  // GGX, times pi: a white surface under a light of 1 gives 1.
  const ggx = (n, h, nl, nv, r) => {
    const a = r.mul(r), a2 = a.mul(a), nh = max(dot(n, h), 0), d = nh.mul(nh).mul(a2.sub(1)).add(1), k = a.mul(0.5).add(1e-3);
    return a2.div(d.mul(d)).mul(0.25).div(nl.mul(k.oneMinus()).add(k)).div(nv.mul(k.oneMinus()).add(k));
  };
  const fres = (n, v) => pow(clamp(dot(n, v), 0, 1).oneMinus(), 5).mul(0.96).add(0.04);

  return {
    u, dist, REACH: LITTER_REACH,
    set(v) { for (const k of Object.keys(u)) if (typeof v[k] === 'number') u[k].value = v[k]; },
    trace: (ro, rd, kind, seed, px) => trace(ro, rd, kind, seed, px, shape()),
    shade,
    /** One light, from l toward the piece. view points to the eye. Multiply it by the light's colour. */
    light(m, view, l) {
      const nl = dot(m.normal, l).toVar(), h = normalize(view.add(l)).toVar(), on = max(nl, 0), nv = max(dot(m.normal, view), 0.05), f = pow(max(dot(view, h), 0).oneMinus(), 5).mul(0.96).add(0.04);
      // Light from behind goes through the blade and takes its colour twice.
      const through = m.color.mul(sqrt(max(m.color, 1e-4))).mul(2.6).mul(max(nl.negate(), 0).mul(0.8).add(max(nl.add(0.35), 0).mul(step(nl, 0)).mul(0.3))).mul(m.thin);
      const cl = max(dot(m.coatNormal, l), 0).toVar();
      // A bead throws its light on the side away from the lamp.
      const cast = dot(m.lens, l.xz).mul(-1.5).add(0.95).clamp(0.35, 2.4);
      return m.color.mul(on).mul(mix(float(1), cast, m.bead)).mul(m.thin.mul(-0.25).add(1)).add(through)
        .add(ggx(m.normal, h, max(on, 0.02), nv, m.rough).mul(f).mul(on).mul(m.coat.oneMinus()).mul(0.55))
        .add(ggx(m.coatNormal, h, max(cl, 0.02), max(dot(m.coatNormal, view), 0.05), m.coatRough).mul(f).mul(cl).mul(m.coat).mul(step(0, nl.add(0.1))));
    },
    /** The light from all round: above is the sky's fill, below the ground's. */
    fill: (m, above, below) => m.color.mul(mix(below, above, m.normal.y.mul(0.5).add(0.5)).add(mix(above, below, m.normal.y.mul(0.5).add(0.5)).mul(m.thin).mul(0.45))).mul(m.shade),
    /** The share of the mirrored sky, along bounce(). */
    gloss: (m, view) => mix(fres(m.normal, view).mul(m.rough.oneMinus()).mul(0.6), fres(m.coatNormal, view), m.coat).mul(m.shade),
    bounce: (m, rd) => reflect(rd, m.coatNormal),
  };
}
