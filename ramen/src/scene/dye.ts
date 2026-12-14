// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The soup's colour field: weighted OKLab (a is the weight), and an aux field
// (r glitter, g fat, b skin, a freshness). The same maths as DYE_FS in index.html.
// Two passes a step, one per field; each reads both of last step's fields.
import {
  Fn, If, Loop, float, int, vec2, vec4, ivec2, uniform, uniformArray, texture, textureLoad, screenCoordinate,
  clamp, floor, fract, mix, smoothstep, exp, dot, length, sqrt, max, min, pow,
} from 'three/tsl';
import {
  DataTexture, DataUtils, HalfFloatType, LinearFilter, NodeMaterial, QuadMesh, RenderTarget, RGFormat, RGBAFormat, Vector4,
  type Texture, type WebGPURenderer,
} from 'three/webgpu';
import { FE, FN, type Fluid } from '../sim/fluid.ts';
import { BROTH, type Lump } from '../sim/tint.ts';
import { hash12, noise2, fbm2 } from './tsl-common.ts';

export const DN = [384, 768, 1024];

export function createDye(renderer: WebGPURenderer, level: 0 | 1 | 2 = 1) {
  let N = DN[level];
  const make = (n: number) => {
    const rt = new RenderTarget(n, n, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
    return rt;
  };
  let dye = [make(N), make(N)], aux = [make(N), make(N)], di = 0;
  // The flow, as a half-float RG texture the passes sample.
  const velData = new Uint16Array(FN * FN * 2);
  const vel = new DataTexture(velData, FN, FN, RGFormat, HalfFloatType);
  vel.minFilter = vel.magFilter = LinearFilter;
  vel.needsUpdate = true;

  const tD = texture(dye[0].texture), tA = texture(aux[0].texture), tV = texture(vel);
  const U = {
    n: uniform(N), dt: uniform(1 / 60), time: uniform(0), conv: uniform(0), relax: uniform(0), stir: uniform(0),
    blend: uniform(5), skinRate: uniform(0.45 / 25), mean: uniform(new Vector4(BROTH[0], BROTH[1], BROTH[2], 1)),
    seed: uniform(0), ne: uniform(0, 'int'),
  };
  const E = new Array(32).fill(0).map(() => new Vector4());
  const uE = uniformArray(E, 'vec4');
  // The boil's plumes: soup x, z, strength, width; far away while none come.
  const PL = new Array(4).fill(0).map(() => new Vector4(99, 99, 0, 0.32));
  const uPl = uniformArray(PL, 'vec4');

  // The pass's own texel as soup uv, then as a soup point.
  const here = () => floor(screenCoordinate.xy).add(0.5).div(U.n);
  const toP = (uv) => uv.mul(2).sub(1).mul(FE);
  const toUv = (p) => p.div(FE).mul(0.5).add(0.5);

  // Soup velocity in soup units a second: the stir, the plumes and a slow curl. No eddies yet.
  const flow = Fn(([p]) => {
    const v = tV.sample(toUv(p)).xy.toVar();
    // Each plume wells up and spreads out from its centre.
    for (let i = 0; i < 4; i++) {
      const q = uPl.element(i), d = p.sub(q.xy);
      v.addAssign(d.mul(q.z).mul(exp(dot(d, d).div(q.w.mul(q.w)).negate())));
    }
    const e = 0.05;
    const q = p.mul(2.2).add(vec2(U.time.mul(0.05), U.time.mul(-0.04)));
    const n0 = noise2(q), nx = noise2(q.add(vec2(e, 0))), ny = noise2(q.add(vec2(0, e)));
    v.addAssign(vec2(ny.sub(n0), n0.sub(nx)).div(e).mul(U.conv.mul(0.05)));
    // A fine curl that wakes with the stir: it pulls colours into thin threads.
    const r = p.mul(7).add(vec2(U.time.mul(-0.11), U.time.mul(0.09)));
    const m0 = noise2(r), mx = noise2(r.add(vec2(e, 0))), my = noise2(r.add(vec2(0, e)));
    v.addAssign(vec2(my.sub(m0), m0.sub(mx)).div(e).mul(U.stir.mul(0.05).add(0.012)));
    return v;
  });
  // A sharp read: Catmull-Rom clamped to the four nearest texels, so colours keep their edges.
  const sharp = (t, uv) => {
    const sz = vec2(U.n), pos = uv.mul(sz), c = floor(pos.sub(0.5)).add(0.5), f = pos.sub(c);
    const w0 = f.mul(f.mul(f.mul(-0.5).add(1)).add(-0.5)), w1 = f.mul(f).mul(f.mul(1.5).add(-2.5)).add(1);
    const w2 = f.mul(f.mul(f.mul(-1.5).add(2)).add(0.5)), w3 = f.mul(f).mul(f.mul(0.5).add(-0.5));
    const w12 = w1.add(w2), o12 = w2.div(w12);
    const t0 = c.sub(1).div(sz), t3 = c.add(2).div(sz), t12 = c.add(o12).div(sz);
    const S = (x, y) => t.sample(vec2(x, y));
    const r = S(t12.x, t0.y).mul(w12.x.mul(w0.y)).add(S(t0.x, t12.y).mul(w0.x.mul(w12.y))).add(S(t12.x, t12.y).mul(w12.x.mul(w12.y)))
      .add(S(t3.x, t12.y).mul(w3.x.mul(w12.y))).add(S(t12.x, t3.y).mul(w12.x.mul(w3.y)));
    const wsum = w12.x.mul(w0.y).add(w0.x.mul(w12.y)).add(w12.x.mul(w12.y)).add(w3.x.mul(w12.y)).add(w12.x.mul(w3.y));
    const i = ivec2(c.sub(0.5));
    const a = textureLoad(t, i), b = textureLoad(t, i.add(ivec2(1, 0))), d = textureLoad(t, i.add(ivec2(0, 1))), e = textureLoad(t, i.add(ivec2(1, 1)));
    return clamp(r.div(wsum), min(min(a, b), min(d, e)), max(max(a, b), max(d, e)));
  };
  // Crack lines for the skin: near 1 on the edges between cells.
  const crack = Fn(([q]) => {
    const c = floor(q), f = fract(q), d1 = float(9).toVar(), d2 = float(9).toVar();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const g = vec2(i, j), r = g.add(vec2(hash12(c.add(g)), hash12(c.add(g).add(17.3)))).sub(f), d = dot(r, r);
      If(d.lessThan(d1), () => { d2.assign(d1); d1.assign(d); }).ElseIf(d.lessThan(d2), () => { d2.assign(d); });
    }
    return float(1).sub(smoothstep(0, 0.25, sqrt(d2).sub(sqrt(d1))));
  });

  // One step of both fields; `which` picks the output.
  const stepFn = (which: 'dye' | 'aux') => Fn(() => {
    const p = toP(here()), out = vec4(0).toVar();
    If(dot(p, p).greaterThan(1), () => { out.assign(which === 'dye' ? U.mean : vec4(0)); }).Else(() => {
      const v1 = flow(p);
      const s = p.sub(flow(p.sub(v1.mul(U.dt.mul(0.5)))).mul(U.dt)).toVar();
      const l = length(s);
      If(l.greaterThan(0.995), () => { s.mulAssign(float(0.995).div(l)); });
      const su = toUv(s);
      const d = sharp(tD, su).toVar(), a = tA.sample(su).toVar();
      const T = clamp(d.w.sub(1).mul(0.3), 0, 1);
      // Plumes stir in the soup round them, not the pot's mean.
      // Neighbouring colours fold into each other; thick soup holds its streaks.
      const up = float(0).toVar();
      for (let i = 0; i < 4; i++) {
        const q = uPl.element(i), dd = p.sub(q.xy);
        up.addAssign(exp(dot(dd, dd).div(q.w.mul(q.w).mul(0.4)).negate()));
      }
      const k = clamp(up.mul(U.conv).mul(0.12).mul(U.dt).mul(mix(1, 0.4, T)), 0, 1);
      const on = vec2(0.09 / FE * 0.5, 0), ony = vec2(0, 0.09 / FE * 0.5);
      const near = tD.sample(su.add(on)).add(tD.sample(su.sub(on))).add(tD.sample(su.add(ony))).add(tD.sample(su.sub(ony))).mul(0.25);
      d.assign(mix(d, near, k));
      // The marbling melts into the soup over time; thick soup holds it longer.
      const o2 = vec2(2 / 512, 0), o2y = vec2(0, 2 / 512);
      const nb = tD.sample(su.add(o2)).add(tD.sample(su.sub(o2))).add(tD.sample(su.add(o2y))).add(tD.sample(su.sub(o2y))).mul(0.25);
      const bk = clamp(U.dt.mul(U.blend).mul(mix(1, 0.35, T)).mul(U.conv.add(0.5)), 0, 0.5);
      d.assign(mix(d, nb, bk));
      // Oil runs out across the broth into a thin film; skin and glitter creep.
      const na = tA.sample(su.add(o2)).add(tA.sample(su.sub(o2))).add(tA.sample(su.add(o2y))).add(tA.sample(su.sub(o2y))).mul(0.25);
      a.x.assign(mix(a.x, na.x, bk.mul(0.5)));
      a.z.assign(mix(a.z, na.z, bk.mul(0.5)));
      a.y.assign(mix(a.y, na.y, min(bk.mul(2), 0.6)));
      d.assign(mix(d, U.mean, U.relax));
      // The plumes thin the fat and the glitter as they fold.
      a.y.mulAssign(float(1).sub(k.mul(1.5)));
      a.x.mulAssign(float(1).sub(k.mul(0.3)));
      // Skin sets on calm, thick soup; the stir and the boil tear it.
      const uc = up.mul(U.conv);
      a.z.addAssign(U.dt.mul(U.skinRate).mul(T).mul(float(1).sub(U.stir)).mul(float(1).sub(clamp(uc, 0, 1))));
      // The stir tears it along cracks first, so it breaks into rafts.
      const ck = U.stir.greaterThan(0.01).select(crack(p.mul(14).add(vec2(U.time.mul(0.03), 0))), 0);
      a.z.mulAssign(max(float(1).sub(U.dt.mul(U.stir.mul(0.9).mul(mix(0.15, 8, ck)).add(uc.mul(1.2)))), 0));
      a.z.assign(min(a.z, 1));
      // Freshness: a pour or a stir makes it 1; it fades over seconds.
      a.w.assign(max(a.w.mul(exp(U.dt.div(-4))), U.stir.mul(0.8)));
      Loop(16, ({ i }) => {
        If(int(i).lessThan(U.ne), () => {
          const e0 = uE.element(int(i).mul(2)), e1 = uE.element(int(i).mul(2).add(1));
          // Tint lands as a ribbon, drawn out along the stir.
          const dd = p.sub(e0.xy).toVar(), sv = tV.sample(toUv(e0.xy)).xy, sl = length(sv);
          If(sl.greaterThan(1e-3), () => {
            const ax = sv.div(sl), al = dot(dd, ax);
            dd.assign(dd.sub(ax.mul(al)).add(ax.mul(al).div(min(sl, 1).mul(2.5).add(1))));
          });
          const w = e0.w.mul(exp(dot(dd, dd).div(e0.z.mul(e0.z)).negate()));
          a.w.assign(max(a.w, min(w.mul(3), 1)));
          If(e1.w.lessThan(0.5), () => { d.addAssign(vec4(e1.xyz.mul(w), w)); })
            .ElseIf(e1.w.lessThan(1.5), () => { a.y.addAssign(w); })
            .ElseIf(e1.w.lessThan(2.5), () => { a.x.addAssign(w); })
            .ElseIf(e1.w.lessThan(3.5), () => { a.z.addAssign(w); })
            .Else(() => {
              // A bubble bursts through the skin: a hole, its skin pushed into a ring.
              const dl = length(p.sub(e0.xy)), rb = a.z;
              a.z.mulAssign(float(1).sub(e0.w.mul(0.95).mul(exp(dl.mul(dl).div(e0.z.mul(e0.z)).negate()))));
              a.z.addAssign(rb.mul(1.1).mul(e0.w).mul(exp(pow(dl.sub(e0.z.mul(1.2)).div(e0.z.mul(0.3)), 2).negate())));
            });
        });
      });
      out.assign(which === 'dye' ? d : max(a, vec4(0)));
    });
    return out;
  })();
  const mat = (node) => { const m = new NodeMaterial(); m.fragmentNode = node; return m; };
  const dyeM = mat(stepFn('dye')), auxM = mat(stepFn('aux'));
  // Fresh broth is not flat: faint lighter and darker streaks.
  const initD = mat(Fn(() => {
    const n = fbm2(toP(here()).mul(3).add(U.seed)).sub(0.5);
    return vec4(U.mean.xyz.add(vec4(n.mul(0.06), 0, n.mul(0.015), 0).xyz), 1);
  })());
  const zero = mat(vec4(0));
  // A plain copy, for a size change.
  const copyD = mat(Fn(() => tD.sample(here()))()), copyA = mat(Fn(() => tA.sample(here()))());
  const quad = new QuadMesh();
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); quad.render(renderer); };

  const api = {
    dye: (): Texture => dye[di].texture,
    aux: (): Texture => aux[di].texture,
    vel,
    async compile() {
      for (const [m, rt] of [[dyeM, dye[1]], [auxM, aux[1]], [initD, dye[0]], [zero, aux[0]], [copyD, dye[1]], [copyA, aux[1]]]) {
        quad.material = m; renderer.setRenderTarget(rt); await renderer.compileAsync(quad, quad.camera);
      }
      renderer.setRenderTarget(null);
    },
    // Fresh broth in both buffers.
    fill() {
      U.mean.value.set(BROTH[0], BROTH[1], BROTH[2], 1);
      U.seed.value = Math.random() * 40;
      for (let i = 0; i < 2; i++) { pass(initD, dye[i]); pass(zero, aux[i]); }
      renderer.setRenderTarget(null);
    },
    // stir: 0 to 1; relax: how far to pull toward the mean; conv: the fire's slow curl.
    // plumes: the boil's hot spots in soup units; heat: the fire, 0 to 1 (conv if absent).
    step(dt: number, time: number, o: { conv: number; stir: number; relax: number; mean: number[]; lumps: Lump[]; fluid: Fluid; plumes?: { x: number; z: number }[]; heat?: number }) {
      for (let k = 0; k < FN * FN; k++) { velData[k * 2] = DataUtils.toHalfFloat(o.fluid.fu[k]); velData[k * 2 + 1] = DataUtils.toHalfFloat(o.fluid.fv[k]); }
      vel.needsUpdate = true;
      U.dt.value = dt; U.time.value = time; U.conv.value = o.conv; U.stir.value = o.stir; U.relax.value = o.relax;
      U.mean.value.set(o.mean[0], o.mean[1], o.mean[2], o.mean[3]);
      const pk = 0.22 * (o.heat ?? o.conv);
      for (let i = 0; i < 4; i++) { const q = o.plumes?.[i]; PL[i].set(q ? q.x : 99, q ? q.z : 99, q ? pk : 0, 0.32); }
      uPl.array = PL;
      const n = Math.min(16, o.lumps.length);
      for (let i = 0; i < 16; i++) {
        const L = o.lumps[i];
        if (i < n) { E[i * 2].set(L.x, L.z, L.r, L.amount); E[i * 2 + 1].set(L.lab[0], L.lab[1], L.lab[2], L.type); }
      }
      uE.array = E;
      U.ne.value = n;
      tD.value = dye[di].texture; tA.value = aux[di].texture;
      pass(dyeM, dye[1 - di]); pass(auxM, aux[1 - di]);
      di = 1 - di;
      renderer.setRenderTarget(null);
    },
    // The detail level changed: the old field copies across at the new size.
    resize(lv: 0 | 1 | 2) {
      if (DN[lv] === N) return;
      const old = [dye[di], aux[di]];
      N = DN[lv]; U.n.value = N;
      dye = [make(N), make(N)]; aux = [make(N), make(N)];
      tD.value = old[0].texture; tA.value = old[1].texture;
      for (let i = 0; i < 2; i++) { pass(copyD, dye[i]); pass(copyA, aux[i]); }
      renderer.setRenderTarget(null);
      di = 0;
      old.forEach(t => t.dispose());
    },
    // QA: the centre's colour (rgb / a) and a texel outside the disc.
    async probe() {
      const raw = await renderer.readRenderTargetPixelsAsync(dye[di], 0, 0, N, N);
      const px = raw instanceof Uint16Array ? Float32Array.from(raw, DataUtils.fromHalfFloat) : raw;
      const at = (x, y) => { const k = (y * N + x) * 4; return [px[k], px[k + 1], px[k + 2], px[k + 3]]; };
      const c = at(N >> 1, N >> 1), o = at(1, 1);
      return { lab: [c[0] / c[3], c[1] / c[3], c[2] / c[3]], centre: c, outside: o };
    },
  };
  return api;
}
export type Dye = ReturnType<typeof createDye>;
