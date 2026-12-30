// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: surface materials for WebGPURenderer (stimming-qmbl). Front: surfaces-fx.ts.
// The street's surfaces stand in surfaces-outdoor.ts, which bakes nothing; this module holds them too.
// The relief bakes once into two tiles with mips, so it stays sharp near and calm far.
// No image loads: every tile comes from noise.
//   const S = makeSurfaces(THREE, TSL, renderer);
//   const c = S.paintedConcrete({ p, n });          // p: metres, n: the object's own normal
//   material.colorNode = c.color; material.roughnessNode = c.roughness;
//   material.aoNode = c.ao; material.normalNode = transformNormalToView(c.normal);
//   S.set({ wear: 0.5 });                           // the knobs of SURFACES_FX, at any time
// Nodes are linear light. A toy passes its own colours.
import { makeOutdoor, surfaceKnobs } from './surfaces-outdoor.js';

/** The surfaces. T is three/tsl, G is three/webgpu. tile is the tile's width in metres. */
export function makeSurfaces(G, T, renderer, { size = 1024, tile = 2.4, values } = {}) {
  const knobs = surfaceKnobs(T, values), { u } = knobs;
  const { Fn, abs, clamp, dot, exp, float, floor, fract, fwidth, length, max, min, mix, mod, normalize, pow, select, sign, smoothstep, step, texture, uv, vec2, vec3, vec4 } = T;

  /* ---------- noise that tiles ---------- */
  const h22 = p => {
    const b = fract(vec3(p.x, p.y, p.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar(), a = b.add(dot(b, b.yzx.add(33.33))).toVar();
    return fract(a.xx.add(a.yz).mul(a.zy));
  };
  // Gradient noise, about -0.7 to 0.7. per is the cells across the tile.
  const grad = (q, per, seed) => {
    const P = typeof per === 'number' ? vec2(per, per) : per, p = q.mul(P), i = floor(p), f = fract(p);
    const u = f.mul(f).mul(f).mul(f.mul(f.mul(6).sub(15)).add(10));
    const at = (x, y) => dot(h22(mod(i.add(vec2(x, y)), P).add(seed)).mul(2).sub(1), f.sub(vec2(x, y)));
    return mix(mix(at(0, 0), at(1, 0), u.x), mix(at(0, 1), at(1, 1), u.x), u.y);
  };
  const fbm = (q, per, octaves, seed) => {
    let s = float(0), a = 1;
    for (let o = 0, k = per; o < octaves; o++, k *= 2, a *= 0.5) s = s.add(grad(q, k, seed + o * 19.7).mul(a));
    return s;
  };
  // The nearest pits: how deep a round pit is here, 0 to 1. share is the part of cells with one.
  const pits = (q, per, share, rMax, seed) => {
    const p = q.mul(per), i = floor(p), f = fract(p);
    let deep = float(0);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const c = mod(i.add(vec2(x, y)), per).add(seed), h = h22(c), k = h22(c.add(71.3));
      const r = k.y.mul(k.y).mul(rMax).add(0.06), d = length(vec2(x, y).add(h.mul(0.7).add(0.15)).sub(f)).div(r);
      deep = max(deep, float(1).sub(smoothstep(0.55, 1, d)).mul(step(k.x, share)));
    }
    return deep;
  };
  // How far the nearest cell border lies: cracks follow it.
  const border = (q, per, seed) => {
    const p = q.mul(per), i = floor(p), f = fract(p);
    let d1 = float(9), d2 = float(9);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const d = length(vec2(x, y).add(h22(mod(i.add(vec2(x, y)), per).add(seed))).sub(f));
      d2 = min(d2, max(d1, d));
      d1 = min(d1, d);
    }
    return d2.sub(d1);
  };

  /* ---------- the concrete tile ---------- */
  const target = () => new G.RenderTarget(size, size, {
    type: G.HalfFloatType, depthBuffer: false, wrapS: G.RepeatWrapping, wrapT: G.RepeatWrapping,
    minFilter: G.LinearMipmapLinearFilter, magFilter: G.LinearFilter, generateMipmaps: true, anisotropy: 8,
  });
  const quad = node => {
    const m = new G.NodeMaterial();
    m.depthTest = m.depthWrite = false;
    m.fragmentNode = node;
    return new G.QuadMesh(m);
  };
  // Relief in millimetres, stain, pits, cracks.
  const relief = target(), shape = target();
  const q1 = quad(Fn(() => {
    const q = uv(), bend = vec2(grad(q, 5, 3.1), grad(q, 5, 8.4)).mul(0.05).toVar();
    const swell = fbm(q, 3, 3, 1.7).mul(1.5);
    // The trowel leaves long, shallow ridges.
    const trowel = grad(q.add(bend), vec2(5, 34), 12.3).mul(0.45).add(grad(q.add(bend.yx), vec2(9, 61), 4.9).mul(0.22));
    const grain = fbm(q, 110, 3, 23.1).mul(0.3);
    const patch = smoothstep(-0.1, 0.35, fbm(q, 3, 2, 63.2));
    const big = pits(q, 46, 0.1, 0.24, 31.7).mul(patch).toVar(), small = pits(q, 120, 0.3, 0.26, 57.9).mul(patch.mul(0.7).add(0.3)).toVar();
    const gate = smoothstep(0.05, 0.3, fbm(q, 2, 2, 41.3));
    const crack = float(1).sub(smoothstep(0.004, 0.02, border(q.add(bend.mul(1.6)).add(vec2(grad(q, 40, 6.6), grad(q, 40, 9.2)).mul(0.008)), 3, 77.1))).mul(gate).toVar();
    const h = swell.add(trowel).add(grain).sub(big.mul(1.5)).sub(small.mul(0.6)).sub(crack.mul(1.3));
    const stain = fbm(q, 4, 5, 91.7).mul(0.75).add(0.5);
    return vec4(h, stain, max(big, small.mul(0.7)), crack);
  })());
  // Slope, cavity and pits from the relief.
  const q2 = quad(Fn(() => {
    const q = uv(), e = 1 / size, at = (x, y) => texture(relief.texture, q.add(vec2(x * e, y * e))).x;
    const mm = tile * 1000 * 2 * e, h = at(0, 0);
    const dx = at(1, 0).sub(at(-1, 0)).div(mm), dy = at(0, 1).sub(at(0, -1)).div(mm);
    let round = float(0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 4 : 9; round = round.add(at(Math.cos(a) * r, Math.sin(a) * r)); }
    const open = clamp(float(1).sub(max(round.div(8).sub(h), 0).mul(0.55)), 0.35, 1);
    return vec4(dx.negate(), dy.negate(), open, h);
  })());
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(relief);
  q1.render(renderer);
  renderer.setRenderTarget(shape);
  q2.render(renderer);
  renderer.setRenderTarget(was);
  q1.material.dispose();
  q2.material.dispose();

  /* ---------- laying the tile on a solid ---------- */
  // Each face takes the two axes that lie in it. Rounded edges blend three ways.
  const lay = (p, n, scale, f) => {
    const w = pow(abs(n), vec3(6)).toVar(), s = w.x.add(w.y).add(w.z);
    const X = f(p.zy.div(tile).mul(scale).add(0.37)), Y = f(p.xz.div(tile).mul(scale)), Z = f(p.xy.div(tile).mul(scale).add(0.71));
    return X.mul(w.x).add(Y.mul(w.y)).add(Z.mul(w.z)).div(s);
  };
  const tone = (p, n, scale = 1) => lay(p, n, scale, c => texture(relief.texture, c));
  const cavity = (p, n, scale = 1) => lay(p, n, scale, c => texture(shape.texture, c)).z;
  // The surface's own normal, bent by the relief. k is the relief's strength.
  const slope = (p, n, scale = 1) => {
    const w = pow(abs(n), vec3(6)).toVar(), s = w.x.add(w.y).add(w.z);
    const at = c => texture(shape.texture, c).xy;
    const X = at(p.zy.div(tile).mul(scale).add(0.37)), Y = at(p.xz.div(tile).mul(scale)), Z = at(p.xy.div(tile).mul(scale).add(0.71));
    return vec3(0, X.y, X.x).mul(w.x).add(vec3(Y.x, 0, Y.y).mul(w.y)).add(vec3(Z.x, Z.y, 0).mul(w.z)).div(s);
  };

  /** White paint on cast concrete: stains, rain streaks, and grey where it has worn. wear 0 to 1. */
  const paintedConcrete = ({ p, n, color = vec3(0.79, 0.78, 0.75), raw = vec3(0.36, 0.35, 0.33), relief: k = 1, wear = 0.35 }) => {
    const near = tone(p, n).toVar(), fine = tone(p.yzx, n.yzx, 5.3).toVar(), wide = tone(p.add(5.1), n, 0.23).toVar();
    const upright = float(1).sub(smoothstep(0.3, 0.75, abs(n.y)));
    // One stretched read of the stain gives rain its long marks.
    const run = texture(relief.texture, vec2(p.x.add(p.z).mul(0.9), p.y.mul(0.045)).div(tile).mul(3)).y;
    const streak = smoothstep(0.5, 0.95, run).mul(upright);
    const dirt = clamp(wide.y.sub(0.35).mul(0.5).add(near.y.sub(0.5).mul(0.35)), 0, 1);
    const worn = smoothstep(0.68, 0.78, near.y.mul(0.45).add(wide.y.mul(0.35)).add(fine.y.mul(0.28)).add(float(wear).mul(u.wear).sub(0.35).mul(0.6))).toVar();
    const coat = color.mul(float(1).sub(dirt.mul(0.3).mul(u.wear))).mul(mix(vec3(1), vec3(0.74, 0.69, 0.6), clamp(streak.mul(0.55).mul(u.wear), 0, 1)));
    const cut = max(near.z.mul(0.4), near.w);
    const c = mix(coat, raw.mul(fine.y.mul(0.5).add(0.75)), worn.mul(0.6)).mul(float(1).sub(cut.mul(0.5)));
    return {
      color: c,
      roughness: clamp(float(0.56).add(dirt.mul(0.25)).add(worn.mul(0.22)).add(fine.y.sub(0.5).mul(0.14)), 0.3, 1),
      normal: normalize(n.add(slope(p, n).mul(u.relief.mul(k * 1.5))).add(slope(p.yzx, n.yzx, 5.3).zxy.mul(u.relief.mul(k * 0.5)))),
      ao: cavity(p, n),
    };
  };

  /** Cast pavers on a flat floor: each slab has its own tone, tilt and gloss. side is metres. */
  const pavers = ({ p, n, color = vec3(0.6, 0.585, 0.555), side = 1.2, gap = 0.007, relief: k = 1 }) => {
    const g = p.xz.div(side).toVar(), id = floor(g), f = fract(g).sub(0.5).toVar();
    const own = h22(id.add(300)).toVar(), two = h22(id.add(913)).toVar();
    // Each slab takes another part of the tile, a half turn apart.
    const q = vec3(p.x.mul(sign(own.x.sub(0.5))).add(own.y.mul(7)), p.y, p.z.mul(sign(own.y.sub(0.5))).add(own.x.mul(5))).toVar();
    const turn = vec3(sign(own.x.sub(0.5)), 1, sign(own.y.sub(0.5)));
    const near = tone(q, n).toVar(), fine = tone(q.mul(vec3(1, 1, -1)).add(1.7), n, 4.7).toVar(), wide = tone(p.add(3.3), n, 0.19).toVar();
    // From the slab's edge inward, in metres.
    const edge = float(0.5).sub(max(abs(f.x), abs(f.y))).mul(side).toVar(), px = max(fwidth(g.x), fwidth(g.y)).mul(side);
    const joint = float(1).sub(smoothstep(float(gap).sub(px), float(gap).add(px), edge)).mul(clamp(float(gap * 2).div(px), 0.15, 1)).toVar();
    const rim = exp(edge.div(-0.05));
    // A worn arris: the slab rounds off over its last centimetre.
    const round = exp(edge.sub(gap).max(0).div(-0.008)).mul(clamp(float(0.02).div(px), 0, 1));
    const out = select(abs(f.x).greaterThan(abs(f.y)), vec3(sign(f.x), 0, 0), vec3(0, 0, sign(f.y)));
    const dirt = clamp(wide.y.sub(0.35).mul(0.75).add(near.y.sub(0.5).mul(0.45)).add(rim.mul(0.22)), 0, 1).mul(u.wear).toVar();
    const slab = color.mul(own.x.mul(0.2).add(0.88)).mul(mix(vec3(1), vec3(1.03, 1, 0.95), two.x)).mul(float(1).sub(dirt.mul(0.42)))
      .mul(fine.y.sub(0.5).mul(0.22).add(1)).mul(float(1).sub(max(near.z.mul(0.32), near.w.mul(0.8))));
    const tilt = vec3(two.x.sub(0.5), 0, two.y.sub(0.5)).mul(0.02);
    return {
      color: mix(slab, vec3(0.1, 0.092, 0.08), joint.mul(0.85)),
      // Foot traffic polishes the middle; dirt and pits stay dull.
      roughness: clamp(float(0.46).add(own.y.mul(0.1)).add(dirt.mul(0.3)).add(near.z.mul(0.2)).add(fine.y.sub(0.5).mul(0.18)).add(joint.mul(0.3)), 0.25, 1),
      normal: normalize(n.add(tilt).add(out.mul(round.mul(0.45))).add(slope(q, n).mul(turn).mul(u.relief.mul(k * 1.7))).add(slope(q.mul(vec3(1, 1, -1)).add(1.7), n, 4.7).mul(turn).mul(vec3(1, 1, -1)).mul(u.relief.mul(k * 0.6)))),
      ao: cavity(q, n).mul(float(1).sub(joint.mul(0.6))),
    };
  };

  /** Gloss paint on steel: orange peel, dust on top, chips down to primer. */
  const paintedMetal = ({ p, n, color = vec3(0.56, 0.018, 0.012), chips = 0.3 }) => {
    const near = tone(p, n, 2.1).toVar(), fine = tone(p.zxy, n.zxy, 7.7).toVar();
    const chip = smoothstep(0.02, 0.06, near.y.mul(0.55).add(fine.y.mul(0.45)).sub(float(1.02).sub(float(chips).mul(u.wear).mul(0.6)))).toVar();
    const dust = smoothstep(0.35, 1, n.y).mul(near.y).mul(0.4).add(smoothstep(0.6, 1, near.y).mul(0.1)).mul(u.wear).toVar();
    const c = mix(color.mul(near.y.mul(0.22).add(0.88)), vec3(0.3, 0.27, 0.24), dust);
    return {
      color: mix(c, vec3(0.16, 0.09, 0.065).mul(fine.y.add(0.5)), chip),
      roughness: clamp(float(0.3).add(near.y.mul(0.14)).add(dust.mul(0.5)).add(chip.mul(0.45)), 0.2, 1),
      normal: normalize(n.add(slope(p.zxy, n.zxy, 7.7).yzx.mul(u.relief.mul(0.28))).add(slope(p, n, 2.1).mul(u.relief.mul(0.3)))),
      coat: float(1).sub(max(dust, chip)).mul(0.8),
    };
  };

  /** Satin steel: hand marks and water spots in the gloss. */
  const satinSteel = ({ p, n }) => {
    const near = tone(p, n, 3.1), fine = tone(p.mul(vec3(1, 0.2, 1)), n, 9);
    return {
      color: vec3(0.6, 0.6, 0.59).mul(near.y.mul(0.16).mul(u.wear).add(0.88)),
      roughness: clamp(float(0.2).add(near.y.mul(0.2).add(fine.y.sub(0.5).mul(0.2)).add(near.z.mul(0.12)).mul(u.wear)), 0.12, 0.7),
      normal: n,
    };
  };

  return { ...makeOutdoor(T, { knobs, G }), tile, relief: relief.texture, shape: shape.texture, tone, cavity, slope, paintedConcrete, pavers, paintedMetal, satinSteel, dispose() { relief.dispose(); shape.dispose(); } };
}
