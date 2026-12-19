// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: the sky bundle, SKY in sky.js for WebGPURenderer (stimming-kck6).
// The names drop the sk prefix: skDusk is dusk. The maths follows the GLSL line for line.
// Each part is a function over nodes; call it inside Fn() or a node material.
// dir is the unit view ray, y up. Palette colours come from skyAt() in sky.js.
//   const S = makeSkyTSL(TSL);
//   let c = S.sky(dir, sun, zen, mid, band, anti, stars, t);
//   c = mix(c, fogC, S.haze(cameraPosition, P, density, height));

/** The sky's parts as TSL. T is the three/tsl namespace. */
export function makeSkyTSL(T) {
  const { Fn, vec2, vec3, vec4, float, fract, floor, dot, length, normalize, max, min, mix, clamp, exp, pow, abs, sin, cos, asin, atan, step, smoothstep, select } = T;
  // GLSL smoothstep with reversed edges gives 1 - smoothstep; WGSL leaves it undefined.
  const fall = (a, b, x) => float(1).sub(smoothstep(b, a, x));

  const H = Fn(([p0]) => {
    const p = fract(p0.mul(vec2(123.34, 456.21))).toVar();
    p.addAssign(dot(p, p.add(45.32)));
    return fract(p.x.mul(p.y));
  });

  // The sky with no stars: zenith above, a band low toward the sun.
  const dusk = (dir, sun, zen, mid, band, anti) => {
    const up = max(dir.y, 0);
    const az = dot(normalize(dir.xz.add(1e-5)), normalize(sun.xz));
    const sw = pow(max(az.mul(0.5).add(0.5), 0), 3);
    const hor = mix(anti, band, sw);
    const m = mix(anti, mid, sw);
    let col = mix(zen, m, exp(up.mul(-3.2)));
    col = mix(col, hor, exp(up.mul(-11)));
    // The afterglow hugs the horizon above the sun.
    return col.add(band.mul(0.8).mul(pow(sw, 8)).mul(exp(up.mul(-28))));
  };

  // A livelier field: each star has its own place, size, tint and twinkle.
  // Cells are 0.6 degrees; one in forty holds a star. t is the clock in seconds.
  const starField = (d, t) => {
    const el = asin(clamp(d.y, -1, 1));
    const g = vec2(atan(d.z, d.x), el).mul(57.2958 / 0.6);
    const cell = floor(g), f = fract(g);
    const on = step(0.975, H(cell));
    // Across a cell, azimuth narrows toward the zenith.
    const at = vec2(f.x.sub(0.15).sub(H(cell.add(13.7)).mul(0.7)).mul(cos(el)), f.y.sub(0.15).sub(H(cell.add(27.4)).mul(0.7)));
    const core = fall(0, 0.1, length(at));
    const h = H(cell.add(54.8));
    const mag = float(0.15).add(pow(H(cell.add(41.1)), 3).mul(0.85));
    const twinkle = float(0.75).add(sin(t.mul(h.mul(5).add(2)).add(h.mul(40))).mul(0.25));
    const tint = mix(vec3(0.75, 0.82, 1), vec3(1, 0.9, 0.75), H(cell.add(68.5)));
    // Stars fade out at the horizon.
    return tint.mul(on).mul(core).mul(mag).mul(twinkle).mul(1.6).mul(smoothstep(0.02, 0.15, d.y));
  };

  // Buoy Business's night sky: a navy gradient, the moon's soft disc and its halo.
  const night = (dir, moon) => {
    const c = mix(vec3(0.010, 0.016, 0.034), vec3(0.020, 0.035, 0.075), pow(clamp(dir.y, 0, 1), 0.5));
    const m = max(dot(dir, moon), 0);
    return c.add(vec3(0.55, 0.6, 0.7).mul(pow(m, 600).mul(3).add(pow(m, 12).mul(0.04))));
  };

  // The whole sky in one call. stars 0 to 1 brings the star field in.
  const sky = (dir, sun, zen, mid, band, anti, stars, t) => dusk(dir, sun, zen, mid, band, anti).add(starField(dir, t).mul(stars).mul(0.12));

  const N = Fn(([p]) => {
    const i = floor(p), f = fract(p);
    const u = f.mul(f).mul(float(3).sub(f.mul(2)));
    return mix(mix(H(i), H(i.add(vec2(1, 0))), u.x), mix(H(i.add(vec2(0, 1))), H(i.add(vec2(1, 1))), u.x), u.y);
  });
  // octaves is a JS number: the loop unrolls.
  const fbm = (p0, octaves) => {
    let p = p0, s = float(0), a = 0.5;
    for (let i = 0; i < octaves; i++) {
      s = s.add(N(p).mul(a));
      p = p.mul(2.03).add(vec2(17.1, 9.2));
      a *= 0.5;
    }
    return s;
  };

  // A cloud deck by direction: one flat sheet overhead that drifts.
  // Returns the cloud colour in rgb and its cover in a. Where a is 0, rgb is not meant.
  const clouds = (dir, sun, t, cover, lit, shade, octaves = 5) => {
    const ok = dir.y.greaterThanEqual(0.01).and(cover.greaterThan(0));
    // The sheet flattens toward the horizon, so it never stretches to a smear.
    const p = dir.xz.div(dir.y.add(0.08)).mul(1.2).add(vec2(t.mul(0.012), t.mul(0.004)));
    const n = fbm(p, octaves);
    const th = mix(0.75, 0.2, cover);
    const d = smoothstep(th, th.add(0.22), n);
    // Thinner cloud a short step toward the sun means this side is lit.
    const n2 = fbm(p.add(normalize(sun.xz.add(1e-5)).mul(0.25)), Math.max(octaves - 2, 1));
    const dark = clamp(n2.sub(n).mul(2.5).add(0.5), 0, 1);
    const col = mix(lit, shade, dark.mul(d.mul(0.6).add(0.4)));
    // The deck fades out at the horizon.
    return vec4(col, select(ok, d.mul(smoothstep(0.01, 0.12, dir.y)), 0));
  };

  // The mean of exp(-y / height) along the ray from cam to P.
  const hazeMean = (cam, P, height) => {
    const k = float(1).div(height);
    const h0 = max(cam.y, 0), h1 = max(P.y, 0), dh = h1.sub(h0);
    const flat = abs(dh).lessThan(0.01);
    const e0 = exp(h0.mul(k).negate());
    const e1 = exp(h1.mul(k).negate());
    const avg = select(flat, e0, e0.sub(e1).div(select(flat, 1, dh.mul(k))));
    return max(avg, 0);
  };
  // Height haze from cam to P: exponential fog, integrated along the ray.
  // Returns how much of the haze colour covers the point, 0 to 1.
  const haze = (cam, P, density, height) => float(1).sub(exp(length(P.sub(cam)).mul(density).mul(hazeMean(cam, P, height)).negate()));
  // Two layers on one ray: the haze, and a thin mist on the ground.
  const hazeMist = (cam, P, density, height, mist, mistHeight) => float(1).sub(exp(length(P.sub(cam)).negate().mul(hazeMean(cam, P, height).mul(density).add(hazeMean(cam, P, mistHeight).mul(mist)))));

  return { H, dusk, starField, night, sky, N, fbm, clouds, hazeMean, haze, hazeMist, fall };
}
