// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: rain and snow as particles in the world, PRECIPFIELD in precipfield.js for WebGPURenderer (stimming-kck6).
// The names drop the pf prefix: pfStreak is streak. The maths follows the GLSL line for line.
// Presets and kinds (PF_KINDS) stay in precipfield.js: they are plain numbers.
// Each part is a function over nodes. The vertex stage builds one streak per instance:
//   const P = makePrecipFieldTSL(TSL);
//   const p = P.place(seed, lo, size, drift, fall, P.flutter(t, rate, phase, amp));
//   const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, z);
//   // s.pos is the clip position; s.q, s.len and s.w go to the fragment as varyings.
//   fragmentNode = vec4(vCol.mul(P.cover(vQ, vLen, vW)), 1);   // additive blend
// The plane corner takes a 1 x 1 PlaneGeometry; the minus keeps the winding counter-clockwise.

/** The rain field's parts as TSL. T is the three/tsl namespace. */
export function makePrecipFieldTSL(T) {
  const { vec2, vec3, vec4, float, fract, sin, cos, mod, length, max, min, mix, abs, pow, sqrt, exp, smoothstep, clamp, select } = T;

  const H1 = n => fract(sin(n.mul(12.9898)).mul(43758.5453));
  // Three random numbers, 0 to 1, from one seed.
  const hash3 = n => vec3(H1(n), H1(n.add(17.31)), H1(n.add(41.77)));
  // A drop wanders on its own small loop: amp in m, w in rad/s.
  const flutter = (t, w, ph, amp) => vec3(sin(t.mul(w).add(ph)), sin(t.mul(w).mul(1.3).add(ph.mul(2))).mul(0.7), cos(t.mul(w).mul(0.8).add(ph))).mul(amp);
  // The speed of that loop, in m/s, for the streak.
  const flutterVel = (t, w, ph, amp) => vec3(cos(t.mul(w).add(ph)), cos(t.mul(w).mul(1.3).add(ph.mul(2))).mul(0.91), sin(t.mul(w).mul(0.8).add(ph)).negate().mul(0.8)).mul(amp).mul(w);
  // A drop's place in a box that wraps. drift and fall are the travel so far, in m.
  const place = (r, lo, size, drift, fall, fl) => {
    const q = lo.add(r.mul(size));
    const p = vec3(q.x.add(drift.x), q.y.sub(fall), q.z.add(drift.y)).add(fl);
    return lo.add(mod(p.sub(lo), size));
  };
  // Clip space to pixels.
  const px = (clip, res) => clip.xy.div(clip.w).mul(0.5).add(0.5).mul(res);
  // The blur disc off the focus plane, in pixels. aper is the lens blur per unit of resY.
  const coc = (dist, focus, aper, resY) => abs(float(1).sub(focus.div(max(dist, 1e-3)))).mul(aper).mul(resY);
  // The streak's half width in pixels: the drop plus its blur. It never falls under 0.7 pixels.
  const width = (radPx, c, cocMax) => max(0.7, radPx.add(min(c, cocMax)));
  // The corners from a 1 x 1 plane's position, as in three.js.
  const planeCorner = xy => vec2(xy.y.add(0.5), xy.x.mul(-2));
  // A vertex that the rasteriser drops.
  const off = vec4(2, 2, 2, 1);
  // A capsule from tail s0 to head s1, in pixels. pos is the clip position.
  // q is the place in the capsule, in pixels; len and w are its length and half width.
  const streak = (s0, s1, w, corner, res, z) => {
    const ax = s1.sub(s0), L = length(ax);
    const dir = select(L.greaterThan(1e-3), ax.div(max(L, 1e-3)), vec2(1, 0));
    const nrm = vec2(dir.y.negate(), dir.x);
    const u = corner.x, s = corner.y;
    const at = mix(s0.sub(dir.mul(w)), s1.add(dir.mul(w)), u).add(nrm.mul(s).mul(w));
    return { pos: vec4(at.div(res).mul(2).sub(1), z, 1), q: vec2(mix(w.negate(), L.add(w), u), s.mul(w)), len: L, w };
  };
  // The light spreads over the streak and the blur disc. Long streaks stay dim.
  const spread = (radPx, len, w) => {
    const area = len.add(w.mul(2)).mul(w).mul(2);
    return min(max(radPx.mul(radPx), 0.04).mul(3.1416).div(area), 1);
  };
  // Henyey-Greenstein: the forward lobe, per steradian. c is dot(light to drop, drop to eye).
  const phase = (c, g) => {
    const g2 = g.mul(g);
    return float(1).sub(g2).div(pow(max(g2.add(1).sub(g.mul(c).mul(2)), 1e-4), 1.5)).mul(0.079577);
  };
  // A point lamp at the drop. k is the toy's beam or mask; d2 is distance squared; sig is the haze per metre.
  const point = (k, d2, soft, sig) => float(k).div(d2.add(soft)).mul(exp(sqrt(d2).mul(sig).negate()));
  // The fragment: a capsule with a soft edge. Wide blur discs fade over most of their radius.
  const cover = (q, len, w) => {
    const x = clamp(q.x, 0, len);
    const d = length(vec2(q.x.sub(x), q.y));
    return float(1).sub(smoothstep(w.sub(max(0.9, w.mul(0.7))), w, d));
  };

  return { H1, hash3, flutter, flutterVel, place, px, coc, width, planeCorner, off, streak, spread, phase, point, cover };
}
