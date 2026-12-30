// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.
// Shared TSL: the surfaces of a street, for WebGPURenderer (stimming-tcaj). A part of surfaces.ts that bakes nothing.
//   const S = makeOutdoor(TSL);                      // or makeSurfaces(), which holds these too
//   const c = S.siding({ p: positionWorld, uv: uv(), color: vec3(0.2, 0.04, 0.03) });
//   material.colorNode = c.color; material.roughnessNode = c.roughness; material.normalNode = c.bump;
//   S.set({ wear: 0.5 });                            // the knobs of SURFACES_FX, at any time
// p is metres, y up. uv is metres on the face: u level, v up. Colours are linear light; nodes or plain vectors.
// bump is the normal in view space. specular goes to a physical material's specularIntensityNode.
// Lines and grain fade before they are smaller than a pixel, so far walls stay calm.
import { noiseTable } from './noisetable-tsl.js';
import { SURFACES_FX, type SurfacesValues } from './surfaces-fx.js';

/** The knobs as uniforms, for surfaces.ts and its street part. T is three/tsl. */
export function surfaceKnobs(T, values: Partial<SurfacesValues> = {}) {
  const v = { ...SURFACES_FX.defaults, ...values }, u = Object.fromEntries(Object.keys(SURFACES_FX.defaults).map(k => [k, T.uniform(v[k])]));
  return { u, set(next: Partial<SurfacesValues>) { for (const k in next) if (u[k]) u[k].value = next[k]; } };
}

/** The noises of turf(). */
export const TURF = [[0.9, 0, 3], [0.25, 0, 3], [38, 0, 2]];

/** The shingle tile in metres: eight tabs across and sixteen rows up. */
export const SHINGLE_TILE = [2.44, 2.28] as const;
/**
 * Loads the baked shingle tile for shingles(). G is three.js and T is three/tsl.
 * The tile holds many mips and the card's widest filter, so a roof at a flat angle stays sharp and still.
 * eastvan/blender/roof.py makes the two pictures.
 */
export async function shingleMaps(G, T, renderer) {
  const load = async name => {
    const t = await new G.TextureLoader().loadAsync(new URL(`./tex/shingle-${name}.jpg`, import.meta.url).href);
    t.wrapS = t.wrapT = G.RepeatWrapping;
    t.minFilter = G.LinearMipmapLinearFilter;
    t.anisotropy = renderer.getMaxAnisotropy?.() ?? renderer.capabilities.getMaxAnisotropy();
    return T.texture(t);
  };
  const [tone, form] = await Promise.all([load('tone'), load('form')]);
  return { tone, form, dispose() { tone.value.dispose(); form.value.dispose(); } };
}

/** The pictures for leafCard(): one twig on the whole sheet, or four sprigs, two by two. */
export const LEAF_SHEETS = { twig: 'leaf-card.png', sprigs: 'leaf-sprigs.png' } as const;
/** One sheet: tone, rim, wood and coverage. Keep all channels linear. */
export async function leafMap(G, T, sheet: keyof typeof LEAF_SHEETS = 'twig') {
  const t = await new G.TextureLoader().loadAsync(new URL(`./tex/${LEAF_SHEETS[sheet]}`, import.meta.url).href);
  t.minFilter = G.LinearMipmapLinearFilter;
  return T.texture(t);
}

/** The street's surfaces. Give G, three.js itself: the noise then comes from a table, and Windows compiles the surfaces about ten times faster. knobs is a surfaceKnobs() to share; else values start a new one. */
export function makeOutdoor(T, { values, knobs = surfaceKnobs(T, values), G = null }: { values?: Partial<SurfacesValues>; knobs?: ReturnType<typeof surfaceKnobs>; G?: any } = {}) {
  const { Fn, Loop, abs, clamp, cross, dFdx, dFdy, dot, float, floor, fract, fwidth, length, max, min, mix, mx_cell_noise_float, mx_noise_float, mx_worley_noise_vec2, normalLocal, normalMap, normalView, normalize, positionView, sign, smoothstep, sqrt, step, uniform, uniformArray, vec2, vec3, vec4, mat3, mat4 } = T;
  const { u } = knobs, grain3 = G ? noiseTable(G, T) : mx_noise_float;

  /* ---------- tools ---------- */
  // Fractal noise, 0 to 1, about 0.5 in the middle.
  const noise = (p, octaves = 3, rough = 0.55) => {
    let s = float(0), a = 1, all = 0;
    for (let o = 0, k = 1; o < octaves; o++, k *= 2, a *= rough) { s = s.add(grain3(p.mul(k)).mul(a)); all += a; }
    return s.div(all * 2).add(0.5);
  };
  /**
   * One heavy call for many places, in one loop. at: the numbers of each place, up to four. parts: which results it adds to, as [slot, share], up to 16 slots.
   * make(a) gives the value for the numbers a. The result gives slot i as i(k).
   * K: Windows' compiler needs time for each call that it finds in the code. Here it finds one.
   */
  const loop = (rows, make, from = 0) => {
    // K: each array takes one of the twelve blocks that Windows gives a shader, so one array holds it all: a place, then its shares.
    const wide = Math.ceil((Math.max(...rows.map(row => row.slot)) + 1) / 4), step = wide + 1;
    const table = uniformArray(rows.flatMap(row => [row.at, ...Array.from({ length: wide }, (_, k) => [0, 1, 2, 3].map(i => (k * 4 + i === row.slot ? row.share : 0)))])
      .map(([x = 0, y = 0, z = 0, w = 0]) => ({ x, y, z, w })), 'vec4');
    // K: a count in the code lets the compiler write the loop out again. The fixed end holds the loop if the uniform is wrong.
    const count = uniform(rows.length, 'int');
    const sums = Fn(() => {
      const sum = Array.from({ length: wide }, () => vec4(from).toVar());
      Loop({ start: 0, end: min(count, rows.length), type: 'int' }, ({ i }) => {
        const row = i.mul(step).toVar(), g = make(table.element(row)).toVar();
        sum.forEach((one, k) => one.addAssign(table.element(row.add(k + 1)).mul(g)));
      });
      return mat4(...[0, 1, 2, 3].map(k => sum[k] ?? vec4(0)));
    })().toVar();
    return i => sums.element(i >> 2)['xyzw'[i & 3]];
  };
  /**
   * Many noises of one place: each row is [scale, offset, octaves], and scale is a number or one for each axis.
   * The numbers are those of noise(p.mul(scale).add(offset), octaves).
   */
  const noises = (p, rows) => {
    const q = vec3(p).toVar(), all = rows.flatMap(([scale, offset, octaves], slot) => {
      const wide = [scale].flat(), shares = Array.from({ length: octaves }, (_, o) => 0.55 ** o), sum = shares.reduce((a, b) => a + b) * 2;
      return shares.map((share, o) => ({ slot, share: share / sum, at: [0, 1, 2].map(k => (wide[k] ?? wide[0]) * 2 ** o).concat(offset * 2 ** o) }));
    });
    return loop(all, a => grain3(q.mul(a.xyz).add(a.w)), 0.5);
  };
  // 0 at lo and 1 at hi, whichever is greater.
  const ramp = (f, lo, hi) => (lo < hi ? smoothstep(lo, hi, f) : float(1).sub(smoothstep(hi, lo, f)));
  const cell = (a, b = 0, c = 0) => mx_cell_noise_float(vec3(a, b, c).add(0.5)).toVar();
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
    const n = noises(upright(p).mul(scale), [[1, 0, 3], [9, 0, 2]]);
    return {
      color: color.mul(mix(float(vary).mul(u.wear).mul(-2.2).add(1), 1, ramp(n(0), 0.3, 0.7))),
      bump: tip(n(1).mul(bump).mul(0.02).mul(calm(p, 0.03))),
    };
  };
  /** Boards or roof shingles in rows. pitch is a row in metres; stand 1 turns the rows upright. */
  const siding = ({ p, uv, color, pitch = 0.13, stand = 0, wear = 0.25, rough = 0.75 }) => {
    const { f, row, on } = lines(mix(uv.y, uv.x, stand), pitch);
    const dirt = ramp(noises(upright(p), [[1.3, 0, 4]])(0), 0.35, 0.75);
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
    const n = noises(upright(p), [[[30.8, 30.8, 1.54], 0, 3], [[5.1, 5.1, 0], 0, 1]]), grain = n(0), tone = ramp(n(1), 0.3, 0.7);
    return {
      color: mix(mix(color.mul(0.62), color.mul(1.15), tone), color.mul(0.35), clamp(ramp(grain, 0.45, 0.7).mul(0.55).mul(u.wear), 0, 1)),
      roughness: float(0.88), bump: tip(grain.mul(0.0035).mul(calm(p, 0.02))),
    };
  };
  /** A treated pole: brown, silvered in long streaks, split by dry checks. */
  const poleWood = ({ p, color = vec3(0.085, 0.052, 0.032), silver = vec3(0.19, 0.165, 0.14) }) => {
    const along = (a, b) => [a, a, b], n = noises(upright(p), [[along(54, 2.1), 0, 3], [along(9, 0.22), 0, 3], [along(13, 0.3), 0, 2], [along(5, 0.9), 0, 1]]);
    const fibre = n(0), streak = n(1), check = ramp(abs(n(2).sub(0.5)), 0.022, 0.004).mul(ramp(n(3), 0.45, 0.6));
    const c = mix(color, silver, clamp(ramp(streak, 0.4, 0.68).mul(u.wear), 0, 1));
    return {
      color: mix(mix(c, vec3(0.05, 0.033, 0.022), ramp(fibre, 0.4, 0.7).mul(0.5)), vec3(0.008, 0.006, 0.005), check),
      roughness: float(0.9), bump: tip(fibre.mul(0.3).sub(check).mul(0.007).mul(calm(p, 0.03))),
    };
  };

  /* ---------- the ground ---------- */
  /** Asphalt, from fresh to sun-bleached by the fade knob. off is metres from the lane's middle: tyres polish at 1, grit lies past 3.5, rain stands at 0. */
  const asphalt = ({ p, off }) => {
    const P = upright(p), flat = P.xy, near = calm(p, 0.02).toVar();
    const n = noises(P, [[0.35, 0, 4], [1.1, 0, 3], [1.1, 9, 3], [5, 0, 2], [5, 5, 2], [0.28, 0, 2], [0.5, 0, 2], [1.9, 0, 2], [1.6, 0, 3], [0.55, 0, 3]]), big = n(0);
    // Each of these holds its result: three.js writes the whole call again at each .x and .y.
    const chip = mx_worley_noise_vec2(flat.mul(75)).toVar(), shade = cell(floor(P.x.mul(75)), floor(P.y.mul(75)));
    // Sun and tyres wear the black tar off, and the pale stone shows.
    const aged = (a, b) => mix(a, b, u.fade);
    let c = mix(aged(vec3(0.020, 0.0215, 0.0245), vec3(0.128, 0.126, 0.122)), aged(vec3(0.036, 0.0375, 0.0415), vec3(0.168, 0.165, 0.158)), ramp(big, 0.35, 0.65));
    c = mix(c, aged(vec3(0.105), vec3(0.235, 0.230, 0.220)), mix(float(0.16), ramp(shade, 0.62, 0.95), near).mul(0.6));
    c = mix(c, aged(vec3(0.008), vec3(0.085, 0.083, 0.080)), mix(float(0.25), ramp(chip.x, 0.35, 0.62), near).mul(0.6));
    // Long cracks, and a fine net where the surface is worn. Age spreads the net and straightens it.
    const wander = flat.add(vec2(n(1), n(2)));
    const long = mx_worley_noise_vec2(wander.mul(0.42)).toVar(), fine = mx_worley_noise_vec2(flat.add(vec2(n(3), n(4)).mul(float(0.5).sub(u.fade.mul(0.42)))).mul(4.6)).toVar();
    const worn = smoothstep(0.56, 0.64, n(5).add(u.fade.mul(0.16))).mul(max(ramp(off, 0.9, 2), u.fade.mul(0.7)));
    const crack = max(ramp(long.y.sub(long.x), 0.020, 0.004).mul(ramp(n(6), 0.5, 0.62)), ramp(fine.y.sub(fine.x), 0.12, 0.03).mul(worn)).mul(u.cracks).toVar();
    c = mix(c, aged(vec3(0.006), vec3(0.048, 0.045, 0.042)), crack.mul(0.85));
    c = mix(c, aged(vec3(0.013, 0.0135, 0.015), vec3(0.112, 0.111, 0.109)), clamp(ramp(abs(off.sub(0.95)), 0.42, 0.05).mul(0.45).mul(u.wear), 0, 1));
    c = mix(c, aged(vec3(0.005), vec3(0.055, 0.052, 0.049)), clamp(ramp(n(7), 0.70, 0.76).mul(ramp(off, 0.8, 1.8)).mul(0.8).mul(u.wear), 0, 1));
    const edge = ramp(off.add(n(8).mul(1.5)), 3.4, 4.0);
    c = mix(c, mix(aged(vec3(0.030, 0.028, 0.026), vec3(0.070, 0.066, 0.060)), aged(vec3(0.10, 0.096, 0.09), vec3(0.20, 0.192, 0.178)), cell(floor(P.x.mul(30)), floor(P.y.mul(30)))), edge);
    // Old rain stands in the low middle, and the asphalt round it is damp.
    const pool = n(9).add(u.pools.sub(0.5).mul(0.3)), mid = ramp(off, 1.6, 0.2).mul(smoothstep(0, 0.1, u.pools));
    const wet = ramp(pool, 0.535, 0.560).mul(mid).toVar(), damp = ramp(pool, 0.44, 0.545).mul(mid).toVar();
    c = mix(mix(c, aged(vec3(0.0065, 0.007, 0.008), vec3(0.038, 0.037, 0.036)), damp.mul(0.72)), aged(vec3(0.010), vec3(0.022)), wet.mul(0.8));
    return {
      color: c, roughness: clamp(float(0.95).sub(damp.mul(0.38)).sub(wet.mul(0.54)), 0.03, 1), specular: clamp(damp.mul(0.24).add(wet.mul(0.8)).add(0.04), 0, 1),
      bump: tip(chip.x.mul(-0.55).mul(near).sub(crack).mul(0.0066).mul(float(1).sub(wet))), wet,
    };
  };
  /** Loose crushed stone, with earth between. */
  const gravel = ({ p }) => {
    const P = upright(p), s = mx_worley_noise_vec2(P.xy.mul(34)).toVar(), near = calm(p, 0.04);
    let c = mix(vec3(0.045, 0.042, 0.039), vec3(0.15, 0.145, 0.138), cell(floor(P.x.mul(34)), floor(P.y.mul(34))));
    c = mix(c, vec3(0.012, 0.010, 0.008), ramp(s.x, 0.3, 0.62).mul(near));
    c = mix(c, vec3(0.050, 0.036, 0.023), clamp(ramp(noises(P, [[1.4, 0, 3]])(0), 0.45, 0.65).mul(0.65).mul(u.wear), 0, 1));
    return { color: c, roughness: float(1), specular: float(0.08), bump: tip(s.x.mul(-0.018).mul(near)) };
  };
  /** The earth and moss under short grass. The blades are the host's. n: a host with more noises puts the rows of TURF first in its own noises(). */
  const turf = ({ p, n = noises(upright(p), TURF) }) => {
    let c = mix(vec3(0.030, 0.050, 0.012), vec3(0.070, 0.082, 0.022), ramp(n(0), 0.35, 0.65));
    c = mix(c, vec3(0.040, 0.029, 0.019), clamp(ramp(n(1), 0.55, 0.7).mul(u.wear), 0, 1));
    return { color: mix(c, vec3(0.012, 0.017, 0.006), ramp(n(2), 0.42, 0.62).mul(0.6).mul(calm(p, 0.05))), roughness: float(1), specular: float(0.12) };
  };

  /* ---------- leaves ---------- */
  /** Thin leaves, petals and grass: each face has its own tone, and glows with the sun behind it. sun is a view direction. */
  const leaves = ({ color, shade = color.mul(0.6), sun }) => {
    const N = normalView;
    return { color: mix(color, shade, mx_cell_noise_float(normalLocal.mul(61)).mul(0.5)).mul(0.62), roughness: float(1), specular: float(0), bump: normalize(N.mul(sign(dot(N, sun).add(1e-4)))) };
  };

  /* ---------- tower walls ---------- */
  // A lamp's colour by chance h: most rooms are warm, some are cool, and a few show a screen.
  const lampTint = h => {
    const pick = (lim, c, rest) => mix(c, rest, step(lim, h));
    return pick(0.30, vec3(1, 0.53, 0.22), pick(0.56, vec3(1, 0.63, 0.34), pick(0.76, vec3(1, 0.77, 0.54), pick(0.88, vec3(0.94, 0.95, 0.92), pick(0.95, vec3(0.42, 0.60, 1), vec3(1, 0.40, 0.30))))));
  };
  /**
   * A wall of windows, on a uv in metres. grid is a bay's width and a floor's height.
   * hole is left, right, low and high inside one bay, 0 to 1. lit is the share of lit rooms.
   * offices 1 lights whole floors. slab is the share of a floor that shows its white edge. key tells one tower from the next.
   * Near, a room runs over one to three windows, with a lamp, a blind and a level of its own.
   * Far, windows smaller than a pixel become points of light with the same brightness.
   * balcony 1 makes each bay a balcony and 0 makes none; left out, each third bay of a wall with slabs is one.
   * twinkle(seed) gives each far point a brightness round 1, such as makeTwinkle() of farlights-tsl.ts.
   * The knobs glint and haze set the size and the soft edge of each light, near and far.
   * After Sonder's far towers (sonder/gpu/far.js) and its horizon city (farcity.js).
   */
  const towerWall = ({ uv, wall, glass, grid = vec2(3.1, 3.2), hole, key = 0, lit = 0.05, warm = vec3(0.5, 0.31, 0.15), offices = 0, slab = 0, balcony = null, gloss = 0.1, twinkle = null }) => {
    const q = uv.div(grid).toVar(), f = fract(q), n = floor(q).toVar(), w = fwidth(q).toVar(), wide = max(w.x, w.y).toVar();
    const id = float(key), of = float(offices), W = float(warm.x).max(warm.y).max(warm.z).toVar(), hue = vec3(warm).div(max(W, 1e-4));
    // The share of a pixel that is window: far off, the grid becomes one even tone.
    const band = (x, lo, hi, s) => mix(smoothstep(lo.sub(s), lo.add(s), x).mul(float(1).sub(smoothstep(hi.sub(s), hi.add(s), x))), hi.sub(lo), smoothstep(0.5, 1.4, s.mul(2)));
    const pane = band(f.x, hole.x, hole.y, w.x.mul(0.5)).mul(band(f.y, hole.z, hole.w, w.y.mul(0.5))).toVar();
    // Chance values for this bay and this tower: [1 for the bay, floor, 1 with the tower's key, layer].
    const luck = [[0, 1, 0, 71], [1, 0, 1, 61], [0, 2, 0, 73], [1, 0, 0, 9], [1, 0, 0, 19], [1, 0, 1, 107], [1, 0, 1, 109], [0, 5, 0, 7]];
    const by = loop(luck.map((at, slot) => ({ slot, share: 1, at })), a => cell(mix(id, n.x, a.x), n.y.mul(a.x).add(a.y), id.mul(a.z).add(a.w)));
    // Some towers are full, and some are half empty.
    const full = by(0).mul(1.1).add(0.45).toVar(), share = clamp(float(lit).mul(u.lit).mul(full), 0, 0.85).toVar();
    /** The room behind bay x on floor y: its light, its first bay and its width in bays. */
    const room = (x, y) => {
      const block = floor(x.div(3)), m = x.sub(block.mul(3)), h = cell(block, y, id.add(17));
      // Three bays hold one room, two rooms or three.
      const one = step(h, 0.30), two = step(h, 0.72).mul(one.oneMinus()), three = one.add(two).oneMinus();
      const from = two.mul(step(1.5, m)).mul(2).add(three.mul(m)), long = one.mul(3).add(two.mul(mix(2, 1, step(1.5, m)))).add(three);
      const start = block.mul(3).add(from), fifth = floor(x.div(5));
      // Each room's own chance: [1 at its first bay, a fixed bay, 1 at its zone, layer].
      const its = loop([[1, 0, 0, 0], [1, 0, 0, 29], [0, 3, 0, 0], [0, 0, 1, 41], [1, 0, 0, 53]].map((at, slot) => ({ slot, share: 1, at })), a => cell(start.mul(a.x).add(a.y).add(fifth.mul(a.z)), y, id.add(a.w)));
      const pick = its(0), lamp = its(1);
      const home = step(share.oneMinus(), pick);
      // An office floor burns end to end, with a dark zone here and there.
      const floorOn = step(float(1).sub(u.lit.mul(0.07).mul(full)), its(2)), zone = step(0.28, its(3));
      const work = max(floorOn.mul(zone), step(float(1).sub(u.lit.mul(0.012)), pick)).mul(step(0.001, u.lit));
      const level = its(4).pow(1.7).mul(1.5).add(0.28);
      const tint = mix(lampTint(lamp), mix(vec3(1, 0.76, 0.48), vec3(0.92, 0.95, 0.94), step(0.7, by(7))), of);
      return { light: mix(tint, tint.mul(hue).mul(1.25), 0.35).mul(mix(home.mul(level), work.mul(level.mul(0.35).add(0.32)), of)), start, long };
    };
    // K: this room and the one below run in one loop, for the same reason as the far points.
    const rooms = Fn(() => {
      const light = vec3(0).toVar(), below = vec3(0).toVar(), at = vec3(0).toVar();
      Loop({ start: 0, end: min(uniform(2, 'int'), 2), type: 'int' }, ({ i }) => {
        const down = float(i).toVar(), r = room(n.x, n.y.sub(down).toVar());
        light.addAssign(r.light.mul(down.oneMinus()));
        below.addAssign(r.light.mul(down));
        at.addAssign(vec3(r.start, r.long, 0).mul(down.oneMinus()));
      });
      return mat3(light, below, at);
    })().toVar(), here = { start: rooms.element(2).x, long: rooms.element(2).y }, light = rooms.element(0).toVar();
    // Blinds hang to their own height. They dim a lamp and pale the glass by day.
    const drop = by(1), low = mix(hole.w, hole.z, clamp(drop.sub(0.45).mul(2.2), 0, 1));
    const blind = smoothstep(low.sub(w.y.mul(0.5)), low.add(w.y.mul(0.5)).add(0.001), f.y).mul(step(0.45, drop)).mul(of.mul(0.8).oneMinus()).toVar();
    // The lamp stands off the middle of its room, and the ceiling is brighter than the floor.
    const lampX = here.start.add(here.long.mul(cell(here.start, n.y, id.add(67)).mul(0.5).add(0.25))), d = vec2(q.x.sub(lampX).mul(1.3), f.y.sub(0.66).mul(2.1));
    const spot = dot(d, d).mul(-2.4).exp().mul(1.05).add(0.42).mul(smoothstep(hole.z, hole.w, f.y).mul(0.5).add(0.6));
    // Each pane holds a light of its own, smaller than the glass. The rest of the glass keeps a faint glow.
    const from = abs(f.sub(hole.xz.add(hole.yw).mul(0.5))).div(hole.yw.sub(hole.xz).mul(0.5));
    const rim = w.div(hole.yw.sub(hole.xz)).add(u.haze.mul(u.glint).mul(0.6));
    const inner = vec2(1).sub(smoothstep(u.glint.sub(rim), u.glint.add(rim), from)), core = mix(0.10, 1, inner.x.mul(inner.y));
    const near = light.mul(mix(spot, 1, of.mul(0.75))).mul(blind.mul(0.55).oneMinus()).mul(core).mul(pane);
    // The room below lights the slab edge over it.
    const edge = band(f.y, float(0).sub(w.y.mul(0.5)), float(slab), w.y.mul(0.5)).mul(step(0.01, slab)).toVar(), glow = rooms.element(1).mul(edge).mul(0.10);
    // Far off, cells double with distance. Each holds one point, bright enough to keep the wall's mean.
    const hold = float(hole.y).sub(hole.x).mul(float(hole.w).sub(hole.z));
    const mean = mix(share, u.lit.mul(0.05).mul(full), of).mul(hold).mul(0.62);
    // A point's radius against one pixel.
    const dot1 = u.glint.mul(u.haze.mul(0.6).add(0.7)).toVar();
    const points = l => {
      const sc = l.exp2(), g = q.div(sc), c = floor(g), z = fract(g), h = cell(c.x, c.y, id.add(l.mul(7)).add(83)), j = cell(c.y, c.x, id.add(l.mul(5)).add(97));
      // Light gathers in patches of rooms and in rows of floors.
      const crowd = mix(cell(floor(c.x.div(3)), floor(c.y.div(4)), id.add(101)).mul(1.3).add(0.35), step(0.62, cell(1, c.y, id.add(103))).mul(2.4).add(0.12), of);
      const chance = clamp(mean.mul(3.2).mul(crowd), 0, 0.8), o = z.sub(vec2(j.mul(0.4).add(0.3), fract(h.mul(57.3)).mul(0.4).add(0.3))).div(max(w.div(sc), vec2(0.02)));
      const size = clamp(w.x.mul(w.y).div(sc.mul(sc)).mul(2.86).mul(dot1).mul(dot1), 0.05, 1), power = clamp(mean.mul(crowd).div(max(chance.mul(size), 0.01)), 0, 1.7);
      return mix(lampTint(fract(j.mul(31.7)).mul(0.93)), vec3(1, 0.80, 0.55), of.mul(0.6)).mul(step(chance.oneMinus(), h)).mul(dot(o, o).mul(-1.1).div(dot1.mul(dot1)).exp()).mul(power).mul(j.mul(1.1).add(0.45)).mul(twinkle ? twinkle(fract(h.mul(91.7).add(j))) : 1);
    };
    const lod = max(wide.mul(3.2).log2(), 0).toVar(), l0 = floor(lod), k = fract(lod), far = smoothstep(0.22, 0.55, wide).toVar();
    // K: both sizes run in one loop, so Windows compiles the points once. A count in the code would let it write them out twice.
    const stars = Fn(() => {
      const sum = vec3(0).toVar(), from = l0.toVar(), part = k.toVar();
      Loop({ start: 0, end: min(uniform(2, 'int'), 2), type: 'int' }, ({ i }) => { sum.addAssign(points(from.add(float(i)).toVar()).mul(mix(part.oneMinus(), part, float(i)))); });
      return sum;
    })();
    // A balcony sits in shade behind a pale rail.
    const homes = step(0.01, slab), deep = (balcony === null ? step(fract(n.x.div(3)), 0.2) : float(balcony)).mul(homes), rail = deep.mul(band(f.y, float(slab), float(0.42), w.y.mul(0.5)));
    // Each tower has its own glass: green, blue-green, blue or grey. Each pane leans its own way.
    const g = by(2), own = mix(vec3(0.75, 1.2, 1.0), mix(vec3(0.9, 1.05, 1.1), mix(vec3(0.75, 1.0, 1.35), vec3(1, 1, 1), step(0.86, g)), step(0.62, g)), step(0.34, g));
    const shade = glass.mul(own).mul(by(3).sub(0.5).mul(mix(0.6, 0.22, of)).add(1)), cloth = vec3(0.34, 0.33, 0.30).mul(by(4).mul(0.4).add(0.6));
    const view = mix(mix(shade, cloth, blind.mul(0.55)), shade.mul(0.45), deep.mul(0.8));
    const lean = vec3(by(5).sub(0.5), by(6).sub(0.5), 0).mul(0.045).mul(pane).mul(far.oneMinus()).mul(u.relief);
    return {
      color: mix(mix(mix(wall, vec3(0.60, 0.59, 0.56), edge), view, pane), vec3(0.30, 0.34, 0.34), rail.mul(0.5)),
      roughness: mix(0.78, gloss, pane.mul(blind.mul(0.3).oneMinus())), bump: normalize(normalView.add(lean)),
      emissive: mix(near.mul(rail.mul(0.5).oneMinus()).add(glow), stars.mul(1.4), far).mul(W).mul(1.5), pane,
    };
  };
  /** A metal shed: ribs, and dirt at the foot. */
  const ribbedMetal = ({ uv, color }) => {
    const rib = lines(uv.x, 0.6);
    return { color: mix(mix(color, vec3(0.03), mix(float(0.16), step(rib.f, 0.16), rib.on).mul(0.35)), vec3(0.06, 0.05, 0.045), clamp(ramp(uv.y, 2.2, 0).mul(0.4).mul(u.wear), 0, 1)), roughness: float(0.7) };
  };

  /* ---------- a utility pole, after East Van Alley (wires/) ---------- */
  // Value noise on a plane, 0 to 1. s tells one layer from the next.
  const grid = (q, s) => {
    const i = floor(q).toVar(), f = fract(q), k = f.mul(f).mul(f.mul(-2).add(3)), at = (x, y) => cell(i.x.add(x), i.y.add(y), s);
    return mix(mix(at(0, 0), at(1, 0), k.x), mix(at(0, 1), at(1, 1), k.x), k.y);
  };
  /** Many of these in one loop: each row is [across, along, layer]. The numbers are those of grid(q.mul(vec2(across, along)), layer). */
  const grids = (q, rows) => {
    const at = vec2(q).toVar();
    return loop(rows.map((row, slot) => ({ slot, share: 1, at: row })), a => grid(at.mul(a.xy), a.z));
  };
  /**
   * The wood of one pole or crossarm, close up: knots that bend the grain, long wandering checks, old oil, silver toward the top.
   * q is metres on the wood: x across the grain and y along it, from the foot. sawn 1 is a newer, tan crossarm.
   */
  const poleTimber = ({ q: at, sawn = 0 }) => {
    const q = vec2(at).toVar(), s = float(sawn), fine = calm(q, 0.006).toVar(), mid = calm(q, 0.03).toVar();
    // One knot in some cells: the grain bends round its dark heart.
    const g = q.div(vec2(0.21, 0.55)), id = floor(g).toVar(), o = vec2(cell(id.x, id.y, 3), cell(id.x, id.y, 7)).sub(0.5).mul(0.6), d = fract(g).sub(0.5).sub(o).toVar();
    const on = step(0.45, cell(id.x, id.y, 1)), far = length(d.mul(vec2(0.21 / 0.016, 0.55 / 0.026))), knot = on.mul(float(1).sub(smoothstep(0.6, 1, far))).toVar();
    const x = q.x.add(on.mul(far.mul(-0.6).exp()).mul(0.012).mul(sign(d.x))).toVar(), y = q.y;
    const n = grids(vec2(x, y), [[260, 7, 11], [90, 2.5, 13], [10, 0.28, 17], [5, 0.8, 19], [38, 1.1, 23], [7, 0.22, 29], [3.5, 0.5, 31], [18, 0.3, 37], [14, 0.12, 47]]);
    const fibre = mix(0.5, n(0).mul(0.6).add(n(1).mul(0.4)), fine);
    // Checks wander, and come and go along the wood.
    const long = float(1).sub(smoothstep(0, 0.05, abs(n(2).sub(0.5)))).mul(smoothstep(0.3, 0.55, n(3)));
    const thin = float(1).sub(smoothstep(0, 0.02, abs(n(4).sub(0.5)))).mul(0.35);
    const h = clamp(fibre.mul(0.2).add(float(1).sub(max(long.mul(mid), thin.mul(fine)).mul(u.wear.min(1))).mul(0.8)).sub(knot.mul(0.3)), 0, 1).toVar();
    // Rain and sun turn the top silver. Stains run down the grain, and old oil lies in patches.
    const up = mix(smoothstep(1.5, 8, y).mul(0.7), 0.12, s).mul(u.wear), brown = vec3(0.086, 0.058, 0.032), oil = smoothstep(0.55, 0.8, n(5)).toVar();
    const base = mix(mix(brown, mix(vec3(0.112, 0.096, 0.060), vec3(0.165, 0.122, 0.070), s), n(6)), vec3(0.098, 0.092, 0.080), up.mul(n(7).mul(0.65).add(0.35)));
    const worn = mix(mix(base, brown.mul(0.7), oil.mul(0.45)), vec3(0.032, 0.02, 0.0135), knot);
    return {
      color: worn.mul(smoothstep(0.2, 0.95, h).mul(0.85).add(0.15)).mul(fibre.mul(0.7).add(0.62)).mul(n(8).mul(0.5).add(0.72)),
      roughness: clamp(mix(mix(0.95, 0.68, smoothstep(0.3, 0.95, h)), 0.42, max(knot.mul(0.8), oil.mul(0.6).mul(up.oneMinus()))), 0.3, 1),
      // A check is a deep slot: little sky reaches its floor.
      ao: smoothstep(0.1, 0.85, h).mul(0.75).add(0.25), bump: tip(h.mul(0.008).mul(mid)),
    };
  };
  /** Zinc on steel: dull, with a faint spangle. */
  const zinc = ({ p }) => {
    const n = noises(p, [[150, 0, 1], [7, 0, 2]]), spangle = mix(0.5, n(0), calm(p, 0.006)), stain = n(1);
    return { color: vec3(0.50, 0.52, 0.54).mul(spangle.mul(0.25).add(0.85)).mul(mix(float(1), ramp(stain, 0.35, 0.7).mul(0.3).add(0.7), u.wear.min(1))), roughness: spangle.mul(0.2).add(0.42), metalness: float(0.85) };
  };
  /** Grey transformer paint: rain streaks, and a little rust under the seams. q is metres: x round the can, y up. */
  const enamel = ({ q: at, color = vec3(0.27, 0.29, 0.30) }) => {
    const q = vec2(at).toVar(), n = grids(q, [[26, 1.4, 41], [9, 5, 43]]), streak = mix(0.5, n(0), calm(q, 0.05));
    const rust = smoothstep(0.62, 0.8, n(1)).mul(float(1).sub(smoothstep(0, 0.5, fract(q.y.mul(1.15))))).mul(u.wear).min(1).toVar();
    return { color: mix(vec3(color).mul(streak.mul(0.55).mul(u.wear).add(0.66)), vec3(0.20, 0.085, 0.04), rust.mul(0.5)), roughness: rust.mul(0.3).add(0.38), bump: tip(noise(vec3(q.x, q.y, 0).mul(210), 1).mul(0.0003).mul(calm(q, 0.004))) };
  };
  /* ---------- asphalt shingles, from a baked tile ---------- */
  /**
   * Old three-tab shingles. maps is shingleMaps(): a photo-like tile that filters well at a flat angle.
   * uv is metres: x level, y up the slope from the eave. color is the roof's own tone.
   * moss is how much grows: it fills the joints first, then climbs over the tabs, thickest near the eave.
   */
  const shingles = ({ uv: at, maps, color = vec3(0.07), moss = 1 }) => {
    const q = vec2(at).toVar(), st = q.div(vec2(...SHINGLE_TILE)), tone = maps.tone.sample(st).toVar(), form = maps.form.sample(st).toVar();
    const n = grids(q, [[0.42, 0.42, 53], [1.3, 1.3, 53], [2.6, 0.22, 59], [7, 0.4, 61], [0.9, 0.7, 67], [3.1, 3.1, 71], [46, 46, 73]]);
    // The tile repeats each 2.4 m, so broad stains and streaks down the slope break it up.
    const broad = n(0).mul(0.6).add(n(1).mul(0.4)).toVar(), streak = n(2).mul(0.65).add(n(3).mul(0.35));
    const worn = mix(1, mix(0.70, 1.22, broad).mul(mix(1.14, 0.74, ramp(streak, 0.42, 0.80))), u.wear.min(1.5));
    // Each tab has a hue of its own, a little to brown or to blue.
    const lean = tone.g.sub(0.5).mul(u.wear.min(1)), hue = vec3(lean.mul(0.16).add(1), 1, lean.mul(-0.16).add(1));
    const stone = vec3(color).mul(hue).mul(tone.r.mul(2.43)).mul(worn);
    // Moss blends by height: a low place turns green before a high one.
    const near = ramp(q.y, 4.5, 0).mul(0.35).add(0.65), patch = ramp(n(4).mul(0.55).add(n(5).mul(0.45)), 0.44, 0.78);
    const level = patch.mul(near).mul(float(moss)).mul(u.wear).mul(0.72).toVar(), fuzz = n(6), green = smoothstep(0, 0.16, level.sub(tone.b.sub(0.12)).add(fuzz.sub(0.5).mul(0.14))).toVar();
    const turf = mix(vec3(0.036, 0.042, 0.018), vec3(0.080, 0.086, 0.036), fuzz.mul(0.6).add(broad.mul(0.4)));
    const bend = form.rg.mul(2).sub(1).mul(u.relief).mul(green.mul(0.75).oneMinus());
    return {
      color: mix(stone, turf, green), roughness: mix(0.90, 1, green), specular: mix(0.16, 0.05, green), ao: mix(form.b, 1, green.mul(0.6)),
      bump: normalMap(vec3(bend.mul(0.5).add(0.5), sqrt(float(1).sub(dot(bend, bend)).max(0.05)).mul(0.5).add(0.5))),
    };
  };
  /**
   * A cutout on a branch. key points to the light in world space.
   * crown: the mesh's normals point out from the middle of the crown, so its cards take one round shade.
   */
  const leafCard = ({ map, uv, key, color, crown = false }) => {
    const texel = map.sample(uv), sun = T.cameraViewMatrix.mul(T.vec4(key, 0)).xyz;
    const face = leaves({ color, sun });
    // Keep the rim in the lit colour so shadows suppress it.
    const back = smoothstep(0.25, 0.97, dot(normalize(positionView), sun));
    const rim = texel.g.mul(back).mul(u.leafRim);
    const tone = face.color.mul(texel.r.mul(1.5).add(0.36)).mul(vec3(2.7, 1.65, 0.5).mul(rim).add(1));
    // A card seen along its edge smears its picture, so a crown lets it go.
    const thin = crown ? float(1).sub(smoothstep(0.1, 0.3, abs(dot(normalize(cross(dFdx(positionView), dFdy(positionView))), normalize(positionView))))) : 0;
    const mask = texel.a.greaterThan(mix(0.55, 0.2, u.leafDensity).add(thin));
    // The round normal keeps its side when a card turns its back. It leans to the sun, for light goes through leaves.
    const round = normalize(normalize(T.normalViewGeometry).add(sun.mul(0.3)));
    return { ...face, ...(crown && { bump: normalize(mix(face.bump, round, u.leafCrown)) }), color: mix(tone, vec3(0.085, 0.053, 0.025), texel.b), mask };
  };
  return { set: knobs.set, noise, noises, tip, calm, shingles, poleTimber, zinc, enamel, wornPaint, siding, shakes, brick, planks, poleWood, asphalt, gravel, turf, leaves, leafCard, towerWall, ribbedMetal };
}
