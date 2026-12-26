// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.
// Shared TSL: the surfaces of a street, for WebGPURenderer (stimming-tcaj). A part of surfaces.ts that bakes nothing.
//   const S = makeOutdoor(TSL);                      // or makeSurfaces(), which holds these too
//   const c = S.siding({ p: positionWorld, uv: uv(), color: vec3(0.2, 0.04, 0.03) });
//   material.colorNode = c.color; material.roughnessNode = c.roughness; material.normalNode = c.bump;
//   S.set({ wear: 0.5 });                            // the knobs of SURFACES_FX, at any time
// p is metres, y up. uv is metres on the face: u level, v up. Colours are linear light; nodes or plain vectors.
// bump is the normal in view space. specular goes to a physical material's specularIntensityNode.
// Lines and grain fade before they are smaller than a pixel, so far walls stay calm.
import { SURFACES_FX, type SurfacesValues } from './surfaces-fx.js';

/** The knobs as uniforms, for surfaces.ts and its street part. T is three/tsl. */
export function surfaceKnobs(T, values: Partial<SurfacesValues> = {}) {
  const v = { ...SURFACES_FX.defaults, ...values }, u = Object.fromEntries(Object.keys(SURFACES_FX.defaults).map(k => [k, T.uniform(v[k])]));
  return { u, set(next: Partial<SurfacesValues>) { for (const k in next) if (u[k]) u[k].value = next[k]; } };
}

/** The street's surfaces. knobs is a surfaceKnobs() to share; else values start a new one. */
export function makeOutdoor(T, { values, knobs = surfaceKnobs(T, values) }: { values?: Partial<SurfacesValues>; knobs?: ReturnType<typeof surfaceKnobs> } = {}) {
  const { abs, clamp, cross, dFdx, dFdy, dot, float, floor, fract, fwidth, length, max, min, mix, mx_cell_noise_float, mx_noise_float, mx_worley_noise_vec2, normalLocal, normalView, normalize, positionView, sign, smoothstep, step, vec2, vec3 } = T;
  const { u } = knobs;

  /* ---------- tools ---------- */
  // Fractal noise, 0 to 1, about 0.5 in the middle.
  const noise = (p, octaves = 3, rough = 0.55) => {
    let s = float(0), a = 1, all = 0;
    for (let o = 0, k = 1; o < octaves; o++, k *= 2, a *= rough) { s = s.add(mx_noise_float(p.mul(k)).mul(a)); all += a; }
    return s.div(all * 2).add(0.5);
  };
  // 0 at lo and 1 at hi, whichever is greater.
  const ramp = (f, lo, hi) => (lo < hi ? smoothstep(lo, hi, f) : float(1).sub(smoothstep(hi, lo, f)));
  const cell = (a, b = 0, c = 0) => mx_cell_noise_float(vec3(a, b, c).add(0.5));
  // 1 while a detail of this size, in metres, is wider than a pixel.
  const calm = (p, size) => float(1).sub(smoothstep(0.35, 1.1, length(fwidth(p)).div(size)));
  /** The view normal, tipped by a height in metres. */
  const tip = h => {
    const x = dFdx(positionView), y = dFdy(positionView), N = normalView, k = h.mul(u.relief);
    const a = cross(y, N), b = cross(N, x), det = dot(x, a);
    return normalize(abs(det).mul(N).sub(sign(det).mul(dFdx(k).mul(a).add(dFdy(k).mul(b)))));
  };
  // One coordinate cut into rows. on fades to 0 as a row nears a pixel.
  const lines = (coord, size) => {
    const q = coord.div(size);
    return { f: fract(q), row: floor(q), on: float(1).sub(smoothstep(0.12, 0.45, fwidth(q))) };
  };
  // The noise runs along a trunk or a plank, so height is its slow axis.
  const upright = p => vec3(p.x, p.z.negate(), p.y);

  /* ---------- paint and wood ---------- */
  /** Old paint, render, metal or plastic: one colour that darkens in patches. scale is patches per metre. */
  const wornPaint = ({ p, color, vary = 0.12, scale = 3, bump = 0 }) => {
    const q = upright(p).mul(scale);
    return {
      color: color.mul(mix(float(vary).mul(u.wear).mul(-2.2).add(1), 1, ramp(noise(q), 0.3, 0.7))),
      bump: tip(noise(q.mul(9), 2).mul(bump).mul(0.02).mul(calm(p, 0.03))),
    };
  };
  /** Boards or roof shingles in rows. pitch is a row in metres; stand 1 turns the rows upright. */
  const siding = ({ p, uv, color, pitch = 0.13, stand = 0, wear = 0.25, rough = 0.75 }) => {
    const { f, row, on } = lines(mix(uv.y, uv.x, stand), pitch);
    const dirt = ramp(noise(upright(p).mul(1.3), 4), 0.35, 0.75);
    let c = mix(color, color.mul(0.6), mix(float(0.5), cell(row), on).mul(0.35));
    c = mix(c, vec3(0.16, 0.13, 0.1), clamp(dirt.mul(wear).mul(u.wear), 0, 1));
    c = mix(c, vec3(0.03), mix(float(0.06), ramp(f, 0.12, 0), on).mul(0.75));
    return { color: c, roughness: float(rough), bump: tip(f.mul(0.004).mul(on)) };
  };
  // Rows of pieces, each second row half a piece on.
  const courses = (uv, w, h, joint, low, high, mortar) => {
    const v = lines(uv.y, h), x = uv.x.div(w).add(v.row.mod(2).mul(0.5)), on = v.on.mul(float(1).sub(smoothstep(0.12, 0.45, fwidth(x))));
    const gap = max(step(fract(x), joint / w), step(v.f, joint / h));
    const tone = mix(low, high, mix(float(0.5), cell(floor(x), v.row), on));
    return { v, color: mix(tone, mortar, mix(float(joint / w + joint / h), gap, on)) };
  };
  /** Cedar shingles on a wall, each with its own tone. */
  const shakes = ({ uv, color }) => {
    const c = courses(uv, 0.14, 0.17, 0.006, color.mul(0.62), min(color.mul(1.25), 1), color.mul(0.12));
    return { color: c.color, roughness: float(0.9), bump: tip(c.v.f.mul(0.01).mul(c.v.on)) };
  };
  /** Brick with pale mortar. */
  const brick = ({ uv, color = vec3(0.24, 0.07, 0.04), dark = vec3(0.14, 0.045, 0.03), mortar = vec3(0.28, 0.25, 0.22) }) => (
    { color: courses(uv, 0.21, 0.075, 0.008, color, dark, mortar).color, roughness: float(0.9) });
  /** Upright planks: long grain, and a tone for each plank. */
  const planks = ({ p, color }) => {
    const q = upright(p), grain = noise(q.mul(vec3(30.8, 30.8, 1.54)), 3), tone = ramp(noise(q.mul(vec3(5.1, 5.1, 0)), 1), 0.3, 0.7);
    return {
      color: mix(mix(color.mul(0.62), color.mul(1.15), tone), color.mul(0.35), clamp(ramp(grain, 0.45, 0.7).mul(0.55).mul(u.wear), 0, 1)),
      roughness: float(0.88), bump: tip(grain.mul(0.0035).mul(calm(p, 0.02))),
    };
  };
  /** A treated pole: brown, silvered in long streaks, split by dry checks. */
  const poleWood = ({ p, color = vec3(0.085, 0.052, 0.032), silver = vec3(0.19, 0.165, 0.14) }) => {
    const along = (a, b) => upright(p).mul(vec3(a, a, b));
    const fibre = noise(along(54, 2.1), 3), streak = noise(along(9, 0.22), 3);
    const check = ramp(abs(noise(along(13, 0.3), 2).sub(0.5)), 0.022, 0.004).mul(ramp(noise(along(5, 0.9), 1), 0.45, 0.6));
    const c = mix(color, silver, clamp(ramp(streak, 0.4, 0.68).mul(u.wear), 0, 1));
    return {
      color: mix(mix(c, vec3(0.05, 0.033, 0.022), ramp(fibre, 0.4, 0.7).mul(0.5)), vec3(0.008, 0.006, 0.005), check),
      roughness: float(0.9), bump: tip(fibre.mul(0.3).sub(check).mul(0.007).mul(calm(p, 0.03))),
    };
  };

  /* ---------- the ground ---------- */
  /** Asphalt, from fresh to sun-bleached by the fade knob. off is metres from the lane's middle: tyres polish at 1, grit lies past 3.5, rain stands at 0. */
  const asphalt = ({ p, off }) => {
    const P = upright(p), flat = P.xy, big = noise(P.mul(0.35), 4), near = calm(p, 0.02).toVar();
    const chip = mx_worley_noise_vec2(flat.mul(75)), shade = cell(floor(P.x.mul(75)), floor(P.y.mul(75)));
    // Sun and tyres wear the black tar off, and the pale stone shows.
    const aged = (a, b) => mix(a, b, u.fade);
    let c = mix(aged(vec3(0.020, 0.0215, 0.0245), vec3(0.128, 0.126, 0.122)), aged(vec3(0.036, 0.0375, 0.0415), vec3(0.168, 0.165, 0.158)), ramp(big, 0.35, 0.65));
    c = mix(c, aged(vec3(0.105), vec3(0.235, 0.230, 0.220)), mix(float(0.16), ramp(shade, 0.62, 0.95), near).mul(0.6));
    c = mix(c, aged(vec3(0.008), vec3(0.085, 0.083, 0.080)), mix(float(0.25), ramp(chip.x, 0.35, 0.62), near).mul(0.6));
    // Long cracks, and a fine net where the surface is worn. Age spreads the net and straightens it.
    const wander = flat.add(vec2(noise(P.mul(1.1), 3), noise(P.mul(1.1).add(9), 3)));
    const long = mx_worley_noise_vec2(wander.mul(0.42)), fine = mx_worley_noise_vec2(flat.add(vec2(noise(P.mul(5), 2), noise(P.mul(5).add(5), 2)).mul(float(0.5).sub(u.fade.mul(0.42)))).mul(4.6));
    const worn = smoothstep(0.56, 0.64, noise(P.mul(0.28), 2).add(u.fade.mul(0.16))).mul(max(ramp(off, 0.9, 2), u.fade.mul(0.7)));
    const crack = max(ramp(long.y.sub(long.x), 0.020, 0.004).mul(ramp(noise(P.mul(0.5), 2), 0.5, 0.62)), ramp(fine.y.sub(fine.x), 0.12, 0.03).mul(worn)).mul(u.cracks).toVar();
    c = mix(c, aged(vec3(0.006), vec3(0.048, 0.045, 0.042)), crack.mul(0.85));
    c = mix(c, aged(vec3(0.013, 0.0135, 0.015), vec3(0.112, 0.111, 0.109)), clamp(ramp(abs(off.sub(0.95)), 0.42, 0.05).mul(0.45).mul(u.wear), 0, 1));
    c = mix(c, aged(vec3(0.005), vec3(0.055, 0.052, 0.049)), clamp(ramp(noise(P.mul(1.9), 2), 0.70, 0.76).mul(ramp(off, 0.8, 1.8)).mul(0.8).mul(u.wear), 0, 1));
    const edge = ramp(off.add(noise(P.mul(1.6), 3).mul(1.5)), 3.4, 4.0);
    c = mix(c, mix(aged(vec3(0.030, 0.028, 0.026), vec3(0.070, 0.066, 0.060)), aged(vec3(0.10, 0.096, 0.09), vec3(0.20, 0.192, 0.178)), cell(floor(P.x.mul(30)), floor(P.y.mul(30)))), edge);
    // Old rain stands in the low middle, and the asphalt round it is damp.
    const pool = noise(P.mul(0.55), 3).add(u.pools.sub(0.5).mul(0.3)), mid = ramp(off, 1.6, 0.2).mul(smoothstep(0, 0.1, u.pools));
    const wet = ramp(pool, 0.535, 0.560).mul(mid).toVar(), damp = ramp(pool, 0.44, 0.545).mul(mid).toVar();
    c = mix(mix(c, aged(vec3(0.0065, 0.007, 0.008), vec3(0.038, 0.037, 0.036)), damp.mul(0.72)), aged(vec3(0.010), vec3(0.022)), wet.mul(0.8));
    return {
      color: c, roughness: clamp(float(0.95).sub(damp.mul(0.38)).sub(wet.mul(0.54)), 0.03, 1), specular: clamp(damp.mul(0.24).add(wet.mul(0.8)).add(0.04), 0, 1),
      bump: tip(chip.x.mul(-0.55).mul(near).sub(crack).mul(0.0066).mul(float(1).sub(wet))), wet,
    };
  };
  /** Loose crushed stone, with earth between. */
  const gravel = ({ p }) => {
    const P = upright(p), s = mx_worley_noise_vec2(P.xy.mul(34)), near = calm(p, 0.04);
    let c = mix(vec3(0.045, 0.042, 0.039), vec3(0.15, 0.145, 0.138), cell(floor(P.x.mul(34)), floor(P.y.mul(34))));
    c = mix(c, vec3(0.012, 0.010, 0.008), ramp(s.x, 0.3, 0.62).mul(near));
    c = mix(c, vec3(0.050, 0.036, 0.023), clamp(ramp(noise(P.mul(1.4), 3), 0.45, 0.65).mul(0.65).mul(u.wear), 0, 1));
    return { color: c, roughness: float(1), specular: float(0.08), bump: tip(s.x.mul(-0.018).mul(near)) };
  };
  /** The earth and moss under short grass. The blades are the host's. */
  const turf = ({ p }) => {
    const P = upright(p);
    let c = mix(vec3(0.030, 0.050, 0.012), vec3(0.070, 0.082, 0.022), ramp(noise(P.mul(0.9), 3), 0.35, 0.65));
    c = mix(c, vec3(0.040, 0.029, 0.019), clamp(ramp(noise(P.mul(0.25), 3), 0.55, 0.7).mul(u.wear), 0, 1));
    return { color: mix(c, vec3(0.012, 0.017, 0.006), ramp(noise(P.mul(38), 2), 0.42, 0.62).mul(0.6).mul(calm(p, 0.05))), roughness: float(1), specular: float(0.12) };
  };

  /* ---------- leaves ---------- */
  /** Thin leaves, petals and grass: each face has its own tone, and glows with the sun behind it. sun is a view direction. */
  const leaves = ({ color, shade = color.mul(0.6), sun }) => {
    const N = normalView;
    return { color: mix(color, shade, mx_cell_noise_float(normalLocal.mul(61)).mul(0.5)).mul(0.62), roughness: float(1), specular: float(0), bump: normalize(N.mul(sign(dot(N, sun).add(1e-4)))) };
  };

  /* ---------- tower walls ---------- */
  /**
   * A wall of windows, on a uv in metres. grid is a bay's width and a floor's height.
   * hole is left, right, low and high inside one bay, 0 to 1. lit is the share of lit rooms.
   * offices 1 lights whole floors. slab is the share of a floor that shows its white edge. key tells one tower from the next.
   */
  const towerWall = ({ uv, wall, glass, grid = vec2(3.1, 3.2), hole, key = 0, lit = 0.05, warm = vec3(0.5, 0.31, 0.15), offices = 0, slab = 0, gloss = 0.1 }) => {
    const q = uv.div(grid).toVar(), f = fract(q), n = floor(q).toVar(), w = fwidth(q).toVar();
    // The share of a pixel that is window: far off, the grid becomes one even tone.
    const band = (x, lo, hi, s) => mix(smoothstep(lo.sub(s), lo.add(s), x).mul(float(1).sub(smoothstep(hi.sub(s), hi.add(s), x))), hi.sub(lo), smoothstep(0.5, 1.4, s.mul(2)));
    const pane = band(f.x, hole.x, hole.y, w.x.mul(0.5)).mul(band(f.y, hole.z, hole.w, w.y.mul(0.5))).toVar();
    const pick = cell(n.x, n.y, key), share = float(lit).mul(u.lit), room = step(share.oneMinus(), pick);
    const office = step(float(1).sub(u.lit.mul(0.07)), cell(3, n.y, key)).mul(step(0.45, pick));
    const on = mix(room, office, offices).mul(step(0.001, share.add(float(offices).mul(u.lit))));
    // Every third bay is a balcony, so it sits in shade.
    const deep = step(fract(n.x.div(3)), 0.2).mul(step(0.01, slab));
    return {
      color: mix(mix(wall, vec3(0.60, 0.59, 0.56), step(f.y, slab)), mix(glass, glass.mul(0.45), max(deep, cell(n.x, n.y, 9).mul(0.5))), pane),
      roughness: mix(0.78, gloss, pane), emissive: warm.mul(on).mul(pane), pane,
    };
  };
  /** A metal shed: ribs, and dirt at the foot. */
  const ribbedMetal = ({ uv, color }) => {
    const rib = lines(uv.x, 0.6);
    return { color: mix(mix(color, vec3(0.03), mix(float(0.16), step(rib.f, 0.16), rib.on).mul(0.35)), vec3(0.06, 0.05, 0.045), clamp(ramp(uv.y, 2.2, 0).mul(0.4).mul(u.wear), 0, 1)), roughness: float(0.7) };
  };

  return { set: knobs.set, noise, tip, calm, wornPaint, siding, shakes, brick, planks, poleWood, asphalt, gravel, turf, leaves, towerWall, ribbedMetal };
}
