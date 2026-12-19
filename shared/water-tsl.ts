// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: the water surface, WATER in water.js for WebGPURenderer (stimming-kck6).
// The names drop the wt prefix: wtWavesN is waves. The maths follows the GLSL.
// GLSL inout and out parameters come back as { slope, sig2 }; pass sig2 on where the GLSL chains it.
// Octave and layer counts are JS numbers: the loops unroll.
//   const W = makeWaterTSL(TSL);
//   const foot = W.foot(dist, d.y.negate(), 1500);
//   let { slope, sig2 } = W.waves(p, t, foot, swell, chop, sets, 7);
//   ({ slope, sig2 } = W.rings(p, t, foot, rain, 0.6, 2, slope, sig2));
//   const n = W.normal(slope), F = W.fresnel(d, n);

/** The water's parts as TSL. T is the three/tsl namespace. */
export function makeWaterTSL(T) {
  const { Fn, vec2, vec3, float, fract, floor, dot, length, normalize, max, mix, clamp, exp, pow, sin, cos, sqrt, step, smoothstep } = T;

  const H = Fn(([p]) => {
    const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
    q.addAssign(dot(q, q.yzx.add(33.33)));
    return fract(q.x.add(q.y).mul(q.z));
  });
  // Value noise with its gradient: x is the value, yz the slope.
  const noised = Fn(([x]) => {
    const i = floor(x), f = fract(x);
    const u = f.mul(f).mul(float(3).sub(f.mul(2))), du = f.mul(6).mul(float(1).sub(f));
    const a = H(i), b = H(i.add(vec2(1, 0))), c = H(i.add(vec2(0, 1))), d = H(i.add(vec2(1, 1)));
    const k = a.sub(b).sub(c).add(d);
    const v = a.add(b.sub(a).mul(u.x)).add(c.sub(a).mul(u.y)).add(k.mul(u.x).mul(u.y));
    return vec3(v, du.mul(vec2(b.sub(a), c.sub(a)).add(k.mul(u.yx))));
  });

  // Metres under one pixel: distance over the focal length, stretched at a grazing view.
  // down is the cosine between the view ray and straight down.
  const foot = (dist, down, focalPx) => dist.div(max(down, 0.02)).div(focalPx);

  // Swell: five long waves; deep-water speed follows each wavelength. Returns the slope.
  const WAVES = [[0.9, 0.42, 0.05], [-0.5, 0.86, 0.08], [0.2, 0.98, 0.13], [0.95, -0.3, 0.21], [-0.75, 0.66, 0.34]];
  const swell = (p, t, ft, amp) => {
    let g = vec2(0);
    WAVES.forEach(([x, z, k], i) => {
      const l = Math.hypot(x, z), dd = vec2(x / l, z / l);
      const ph = dot(p, dd).mul(k).sub(t.mul(Math.sqrt(9.81 * k))).add(i * 1.7);
      const a = amp.div(1 + i * 0.3).mul(clamp(float(1).sub(ft.mul(k / 2.1)), 0, 1));
      g = g.add(dd.mul(cos(ph)).mul(a));
    });
    return g;
  };

  // Chop: up to seven octaves of noise from 4 m down, stretched along x.
  // An octave past the budget, or too fine for a pixel, only adds to sig2.
  const chop = (p, t, ft, amp0, octaves, sig20) => {
    let g = vec2(0), amp = amp0, sig2 = sig20, fr = 0.25;
    for (let i = 0; i < 7; i++) {
      let wgt = float(0);
      if (i < octaves) {
        wgt = float(1).sub(smoothstep(0.15, 0.5, ft.mul(fr)));
        const an = 0.45 * Math.sin(i * 2.4), ca = Math.cos(an), sa = Math.sin(an);
        const rp = vec2(p.x.mul(ca).sub(p.y.mul(sa)), p.x.mul(sa).add(p.y.mul(ca)));
        const q = vec2(rp.x.mul(0.3), rp.y).mul(fr).add(vec2(i * 7.1, t.mul(0.2 + 0.5 / (i + 1)).add(i * 3.3)));
        const gq = noised(q).yz.mul(vec2(0.3, 1));
        g = g.add(vec2(gq.x.mul(ca).add(gq.y.mul(sa)), gq.x.mul(-sa).add(gq.y.mul(ca))).mul(amp).mul(wgt));
      }
      sig2 = sig2.add(float(1).sub(wgt).mul(amp).mul(amp).mul(0.35));
      fr *= 1.9;
      amp = amp.mul(0.7);
    }
    return { slope: g, sig2 };
  };

  // Wave groups: slow envelopes scale the waves, so no two crests repeat.
  // scatter brings sets of high waves with near-calm water between them.
  const sets = (p, t, scatter) => {
    const e = float(1).add(sin(p.x.mul(0.0151).add(p.y.mul(0.0087)).sub(t.mul(0.05)).add(0.6)).mul(0.3))
      .add(sin(p.x.mul(-0.0112).add(p.y.mul(0.0198)).sub(t.mul(0.035)).add(2.3)).mul(0.25))
      .add(sin(p.x.mul(0.0047).sub(p.y.mul(0.0143)).sub(t.mul(0.02)).add(4.9)).mul(0.15));
    const s = sin(p.x.mul(0.0123).add(p.y.mul(0.0171)).sub(t.mul(0.06)).add(1.1)).mul(0.5)
      .add(sin(p.x.mul(-0.0189).add(p.y.mul(0.0067)).sub(t.mul(0.045)).add(3.7)).mul(0.3))
      .add(sin(p.x.mul(0.0071).sub(p.y.mul(0.0229)).sub(t.mul(0.03)).add(5.2)).mul(0.2));
    return mix(e, smoothstep(-0.15, 0.6, s).mul(1.54).add(0.06), scatter);
  };

  // The whole surface. Returns the slope; sig2 is the roughness no pixel resolves.
  const waves = (p, t, ft, swellAmp, chopAmp, scatter, octaves = 7) => {
    const e = sets(p, t, scatter);
    const c = chop(p, t, ft, chopAmp.mul(e.mul(0.6).add(0.4)), octaves, float(0.0008));
    return { slope: swell(p, t, ft, swellAmp.mul(e)).add(c.slope), sig2: c.sig2 };
  };

  // One layer of rain rings. A share of the cells holds a drop; each drop falls once a cycle.
  const ringLayer = (p, t, amount, size, rate) => {
    const q = p.div(size.mul(3)), id = floor(q);
    const h1 = H(id), h2 = H(id.add(17.3)), h3 = H(id.add(41.7));
    const f = fract(q).sub(vec2(h1, h2).mul(0.5).add(0.25));
    const age = fract(t.mul(rate).add(h1.mul(7.3)));
    // A lead ring and a fainter one behind it, as a real drop makes.
    const r = length(f).mul(3), x = r.sub(age.mul(1.4)), x2 = r.sub(age.mul(0.8));
    const w = sin(x.mul(16)).mul(exp(x.mul(x).mul(-70))).add(sin(x2.mul(16)).mul(exp(x2.mul(x2).mul(-70))).mul(0.5))
      .mul(pow(float(1).sub(age), 1.5)).mul(step(h3, amount));
    return f.div(max(length(f), 1e-3)).mul(w);
  };
  // Rain rings: each drop lays a ring that spreads and fades. Adds to the slope and to sig2.
  // Rings too small for a pixel fade out and roughen the water through sig2.
  const rings = (p, t, ft, amount, size, layers, slope, sig2) => {
    const seen = float(1).sub(smoothstep(0.15, 0.5, ft.div(size.mul(0.39))));
    let g = ringLayer(p, t, amount, size, 0.55);
    // Two offset layers, so drops never fall on a grid. Low detail keeps one.
    if (layers > 1) g = g.add(ringLayer(p.add(vec2(1.4, 0.9).mul(size)), t, amount, size, 0.45));
    return { slope: slope.add(g.mul(0.5).mul(seen)), sig2: sig2.add(float(1).sub(seen).mul(amount).mul(0.004)) };
  };

  const normal = slope => normalize(vec3(slope.x.negate(), 1, slope.y.negate()));
  // Schlick: water mirrors little from above and almost all at a grazing view.
  const fresnel = (d, n) => pow(float(1).sub(clamp(dot(d.negate(), n), 0, 1)), 5).mul(0.98).add(0.02);
  // A light in the mirror: a lobe that widens with the roughness and keeps its energy.
  // r is the mirrored ray, l the unit direction to the light, size its radius in radians.
  const glint = (r, l, sig2, size) => {
    const q = r.sub(l), s2 = sig2.mul(4).add(size * size);
    return exp(dot(q, q).negate().div(s2.mul(2))).mul(float(size * size).div(s2));
  };

  return { H, noised, foot, swell, chop, sets, waves, ringLayer, rings, normal, fresnel, glint };
}
