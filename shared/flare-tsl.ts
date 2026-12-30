// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: lens flare, FLARE and FLARE_LENS in flare.js word for word, for WebGPURenderer.
// K: flare.js FLARE. The names drop the fl prefix: flOrb is orb, flLens is lens, flcRing is ring.
// Each part is a plain function over nodes; call it inside Fn().
// uv and src are 0 to 1 on the frame, with y up as in GLSL.
//   const F = makeFlare(TSL);
//   const d = F.offset(uv, src, asp, 1);
//   c = c.add(col.mul(F.orb(d, 20)));

/** The flare's parts as TSL. T is the three/tsl namespace. */
export function makeFlare(T) {
  const { Fn, Loop, uniform, uniformArray, vec2, vec3, vec4, float, length, exp, abs, dot, max, min, mix, clamp, select, floor, fract, mod, atan, cos, sin, pow, sqrt, step, smoothstep } = T;
  const VEIL = vec3(0.025, 0.08, 0.4), ORANGE = vec3(1, 0.42, 0.1), CREAM = vec3(1, 0.93, 0.8), COOL = vec3(0.85, 0.8, 1);
  // Buoy Business: streak thinness, streak length, orb fall, ghost spread.
  const BB = [209, 0.22, 20, 1];
  const BB_STREAK = 5.6, BB_GHOST = 3.3;
  const offset = (uv, src, asp, size) => {
    const d = uv.sub(src).div(size);
    return vec2(d.x.mul(asp), d.y);
  };
  const veil = (d, amp = VEIL) => {
    const r = length(vec2(d.x.mul(0.6), d.y));
    return amp.x.mul(exp(r.mul(-1.5))).add(amp.y.mul(exp(r.mul(-5)))).add(amp.z.mul(exp(r.mul(-22))));
  };
  const streak = (d, amp, fall, len) => {
    const ay = abs(d.y);
    const line = amp.x.mul(exp(ay.mul(fall.x).negate())).add(amp.y.mul(exp(ay.mul(fall.y).negate()))).add(amp.z.mul(exp(ay.mul(fall.z).negate())));
    return line.mul(exp(abs(d.x).negate().div(len)));
  };
  const ghost = (uv, at, asp, r) => {
    const g = uv.sub(at).mul(vec2(asp, 1));
    return exp(dot(g, g).negate().div(float(r).mul(r)));
  };
  const ghosts = (uv, src, asp, size, spread, back) => {
    const toC = vec2(0.5).sub(src).mul(spread);
    return ghost(uv, src.add(toC.mul(0.7)), asp, float(size).mul(0.05)).mul(0.9)
      .add(ghost(uv, src.add(toC.mul(1.4)), asp, float(size).mul(0.09)).mul(0.6))
      .add(ghost(uv, src.add(toC.mul(2.2)), asp, float(size).mul(0.15)).mul(0.4))
      .add(ghost(uv, src.sub(toC.mul(0.45)), asp, float(size).mul(0.03)).mul(float(back).mul(0.5)));
  };
  // Warmth above 0 pulls to deep orange; below 0, to cream.
  const warm = (col, warmth) => {
    const w = float(warmth);
    const t = max(mix(col, select(w.greaterThan(0), ORANGE, CREAM), clamp(abs(w), 0, 1)), 0);
    const g = min(t.y, t.x);
    return vec3(t.x, g, min(t.z, g));
  };
  const screen = (base, add) => float(1).sub(float(1).sub(base).mul(float(1).sub(min(add, 1))));
  const flare = (uv, src, asp, col, size, k) => {
    const d = offset(uv, src, asp, size);
    return col.mul(veil(d)).mul(k.x)
      .add(mix(col, COOL, 0.25).mul(streak(d, vec3(0.9, 0.3, 0.07), vec3(34, 9, 2.6), 1.4)).mul(k.y))
      .add(mix(col, col.mul(ORANGE), 0.4).mul(ghosts(uv, src, asp, size, 1, 1)).mul(0.12).mul(k.z));
  };
  const orb = (d, fall) => exp(length(vec2(d.x.mul(0.6), d.y)).mul(fall).negate());
  const line = (d, thin, len) => {
    const ay = abs(d.y);
    return exp(ay.mul(thin).negate()).add(exp(ay.mul(float(thin).mul(0.08)).negate()).mul(0.3)).mul(exp(abs(d.x).negate().div(len)));
  };
  const buoy = (uv, src, asp, col, size, k, look = vec4(...BB), warmth = 0) => {
    const d = offset(uv, src, asp, 1);
    const w = warm(col, warmth);
    return col.mul(orb(d, look.z.div(max(size, 1e-3)))).mul(k.x)
      .add(w.mul(line(d, look.x, look.y)).mul(BB_STREAK).mul(k.y))
      .add(w.mul(ghosts(uv, src, asp, 1, look.w, 0)).mul(BB_GHOST).mul(k.z));
  };
  // FLARE_LENS: light kinds, aperture shapes, dispersion, coating and spikes.
  const near = (d, h, a) => {
    const u = vec2(cos(a), sin(a));
    return d.sub(u.mul(clamp(dot(d, u), float(h).negate(), h)));
  };
  const body = (d, kind, wid, ang) => select(kind.greaterThan(1.5), smoothstep(0.002, 0.006, length(near(d, wid, ang))).oneMinus(),
    select(kind.greaterThan(0.5), smoothstep(wid.mul(0.7), wid, length(d)).oneMinus(), 0));
  const spikeCount = blades => {
    const n = floor(blades.add(0.5));
    return select(blades.lessThan(2.5), 0, select(mod(n, 2).lessThan(0.5), n, n.mul(2)));
  };
  const spikes = (d, m, rot, len, sharp) => {
    const r = length(d).toVar(), lobe = pow(abs(cos(m.mul(0.5).mul(atan(d.y, d.x).sub(rot)))), sharp);
    return select(m.lessThan(1), 0, lobe.mul(exp(r.negate().div(len))).mul(0.02).div(r.add(0.02)));
  };
  // One ghost shaped like the aperture: n blades, or round when n is under 3.
  const iris = (uv, at, asp, r, n) => {
    const p = uv.sub(at).mul(vec2(asp, 1)).div(r).toVar(), q = length(p).toVar(), s = float(6.2831853).div(max(n, 1));
    const k = q.mul(cos(mod(atan(p.y, p.x), s).sub(s.mul(0.5)))).div(cos(s.mul(0.5))).toVar();
    return select(n.lessThan(2.5), exp(q.mul(q).negate()), smoothstep(0.8, 1.15, k).oneMinus().mul(smoothstep(0.55, 1, k).mul(0.55).add(0.45)));
  };
  // Smooth noise along a line, 0 to 1.
  const hash = n => { const p = fract(n.mul(0.1031)).toVar(), q = p.mul(p.add(33.33)).toVar(); return fract(q.mul(q.add(q))); };
  const grain = x => { const i = floor(x).toVar(), f = x.sub(i).toVar(); return mix(hash(i), hash(i.add(1)), f.mul(f).mul(f.mul(-2).add(3))); };
  // The light left in a streak at x frame heights from its source.
  const breaks = (x, len, seed) => {
    const a = abs(x).div(len).toVar(), s = abs(x).add(seed).add(select(x.lessThan(0), 57, 13)).toVar();
    const cut = smoothstep(0.28, 0.75, grain(s.mul(7))).mul(1.2).add(0.04).mul(grain(s.mul(29)).mul(0.7).add(0.65));
    return mix(1, cut, smoothstep(0.05, 0.6, a)).mul(exp(a.mul(-0.6))).mul(smoothstep(1.3, 2.8, a).oneMinus());
  };
  // The cinema streak: a core that narrows and breaks, a hair on each side, and a soft sheath.
  const cinemaStreak = (d, thin, len, px, seed) => {
    const a = abs(d.x).div(len).toVar(), ay = abs(d.y).toVar(), w = mix(1, 0.28, min(a.div(1.4), 1)).div(thin).toVar(), wide = max(w, px).toVar();
    const h = float(0.4).div(thin).toVar(), hair = max(h, px).toVar();
    const core = exp(ay.div(wide).negate()).mul(w).div(wide).mul(breaks(d.x, len, float(seed)));
    // The two hairs break at other places than the core.
    const hairs = exp(abs(ay.sub(float(3.2).div(thin))).div(hair).negate()).mul(0.3).mul(h).div(hair).mul(smoothstep(0.05, 0.5, a))
      .mul(breaks(d.x.mul(0.7), float(len).mul(0.7), float(seed).add(select(d.y.lessThan(0), 7.7, 3.1))));
    // The sheath has a round top at the source: a sharp one draws an upright ray.
    const b = sqrt(a.mul(a).add(0.09)).sub(0.3).toVar();
    return core.add(hairs).mul(exp(a.negate())).add(exp(length(vec2(b.mul(1.7), ay.mul(thin).mul(0.08).mul(b.mul(2).add(1)))).negate()).mul(0.3));
  };
  // Where each ghost stands on the line, its radius, its light and its coated colour.
  const GHOSTS = [[0.7, 0.05, 0.9, [1, 0.45, 0.9]], [1.4, 0.09, 0.6, [0.4, 0.9, 1]], [2.2, 0.15, 0.4, [1, 0.75, 0.35]], [-0.45, 0.03, 0.5, [0.7, 0.5, 1]]];
  // One row for each ghost and each of red, green and blue: place, radius, light and spread, then the colour and its coated share.
  const rows = GHOSTS.flatMap(([f, r, w, tint]) => [-0.06, 0, 0.06].map((apart, c) => [[f, r, w, apart], [+(c === 0), +(c === 1), +(c === 2), tint[c]]]));
  const list = k => uniformArray(rows.map(row => { const [x, y, z, w] = row[k]; return { x, y, z, w }; }), 'vec4');
  let shapes = null, colours = null, count = null;
  const lensGhosts = (uv, src, asp, size, n, disp, coat, spread, back) => {
    shapes ??= list(0); colours ??= list(1); count ??= uniform(rows.length, 'int');
    const toC = vec2(0.5).sub(src).mul(spread).toVar(), tintK = max(coat, 0).toVar(), warmK = max(coat.negate(), 0).toVar();
    // K: twelve ghosts in the code, for two looks, cost Windows' compiler 3 s. One loop holds one ghost, and a count in the code would let it write all twelve out again.
    const g = Fn(() => {
      const sum = vec3(0).toVar();
      Loop({ start: 0, end: min(count, rows.length), type: 'int' }, ({ i }) => {
        const a = shapes.element(i).toVar(), c = colours.element(i).toVar();
        const one = iris(uv, src.add(toC.mul(float(disp).mul(a.w).add(1).mul(a.x))), asp, float(size).mul(a.y), n);
        sum.addAssign(c.xyz.mul(one.mul(a.z).mul(mix(back, 1, step(0, a.x))).mul(mix(1, c.w, tintK))));
      });
      return sum;
    })().toVar();
    return g.mul(mix(vec3(1), ORANGE, warmK.mul(0.5))).mul(tintK.mul(-0.35).add(warmK.mul(0.4)).add(1));
  };
  const lens = (uv, src, asp, col, size, k, shape, optics, spike, look, style, tune, cinema = vec3(0, 1, 0)) => {
    const d = offset(uv, src, asp, 1).toVar(), strip = shape.x.greaterThan(1.5), n = select(strip, near(d, shape.y, shape.z), d).toVar();
    const coat = optics.z, veilK = max(coat, 0).mul(-0.45).add(max(coat.negate(), 0).mul(0.5)).add(1).toVar(), w = warm(col, style.y).toVar();
    const BLUE = vec3(0.3, 0.75, 1), tint = vec3(0.18, 0.55, 1).mul(dot(w, vec3(0.2126, 0.7152, 0.0722)));
    const echo = cinemaStreak(vec2(n.x, abs(n.y).sub(0.018)).toVar(), look.x.mul(1.4), look.y.mul(0.62), cinema.z, select(n.y.lessThan(0), 31, 19));
    // One look shows, so its ghosts are the only ones in the code.
    const isBuoy = style.x.greaterThan(0.5).toVar(), shapesOf = lensGhosts(uv, src, select(isBuoy, float(asp).mul(cinema.y), asp).toVar(), select(isBuoy, tune.x.mul(cinema.y), float(size).mul(tune.x)).toVar(), optics.x, optics.y, coat, look.w, style.w);
    const bb = col.mul(orb(n, look.z.div(max(size, 1e-3)))).mul(k.x).mul(veilK)
      .add(mix(w, tint, shape.w).mul(cinemaStreak(n, look.x, look.y, cinema.z, 0).add(echo.mul(cinema.x).mul(0.42))).mul(BB_STREAK).mul(k.y))
      .add(w.mul(shapesOf).mul(BB_GHOST).mul(k.z));
    const rule = col.mul(veil(n.div(size))).mul(k.x).mul(veilK)
      .add(mix(mix(col, COOL, 0.25), col.mul(BLUE), shape.w).mul(streak(n.div(size), vec3(0.9, 0.3, 0.07), vec3(34, 9, 2.6).mul(look.x), look.y)).mul(k.y))
      .add(mix(col, col.mul(ORANGE), 0.4).mul(shapesOf).mul(0.12).mul(k.z));
    const m = select(optics.w.greaterThan(0.5), optics.w, spikeCount(optics.x));
    return select(isBuoy, bb, rule)
      .add(col.mul(body(d, shape.x, shape.y, shape.z)).mul(tune.y))
      .add(mix(col, COOL, 0.25).mul(spikes(n, m, tune.w.add(select(strip, shape.z, 0)), style.z.mul(size), tune.z)).mul(spike));
  };
  const ring = d => { const x = length(d).div(vec3(0.4, 0.375, 0.35)).sub(1).div(0.05).toVar(); return exp(x.mul(x).negate()).mul(0.16); };
  return { breaks, VEIL, ORANGE, CREAM, COOL, BB, BB_STREAK, BB_GHOST, offset, veil, streak, ghost, ghosts, warm, screen, flare, orb, line, buoy, lens, ring };
}
