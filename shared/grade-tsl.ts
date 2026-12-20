// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Grade on WebGPURenderer, in TSL. grade-fx.ts holds the knobs, gradelut.ts the table.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const grade = makeGrade(TSL, GPU, { look: { curve: 7 } });
//   const pipe = new GPU.RenderPipeline(renderer, grade.node(scenePass.getTextureNode()));
//   pipe.outputColorTransform = false;      // the grade holds the tone curve and sRGB
//   grade.set({ ev: 0.5 });                 // any time; a knob never recompiles
//
// The renderer keeps NoToneMapping, or the picture has two curves.
import { gradeOn, type GradeLook } from './grade-fx.js';
import { LUT_B, LUT_FLOOR, LUT_K, LUT_N, LUT_QUICK, makeGradeLut } from './gradelut.js';

export type Grade = {
  /** The look now set. */
  readonly look: GradeLook;
  /** True when a knob changes the picture. */
  readonly on: boolean;
  /** Resolves when the full table stands. */
  readonly ready: Promise<void>;
  set(next: Partial<GradeLook>): void;
  /** Scene light in, sRGB out: a vec4 node. */
  node(light: unknown): unknown;
  dispose(): void;
};

/** @param opts.changed Runs when a better table stands, for a host that draws on change. */
export function makeGrade(T, G, opts: { look?: Partial<GradeLook>; changed?: () => void } = {}): Grade {
  const { Fn, If, uniform, texture3D, vec2, vec3, vec4, float, ivec3, floor, fract, dot, mix, step, min, max, clamp, log2, pow, screenCoordinate, screenSize } = T;
  const table = n => {
    const t = new G.Data3DTexture(new Uint16Array(n * n * n * 4), n, n, n);
    Object.assign(t, { format: G.RGBAFormat, type: G.HalfFloatType, minFilter: G.NearestFilter, magFilter: G.NearestFilter, unpackAlignment: 4, generateMipmaps: false });
    t.needsUpdate = true;
    return t;
  };
  // Each side has its own texture: a texture keeps its size.
  const tables = { [LUT_QUICK]: table(LUT_QUICK), [LUT_N]: table(LUT_N) }, lutT = texture3D(tables[LUT_N]).setSampler(false);
  const gain = uniform(1), side = uniform(0), noise = uniform(0);
  const send = () => {
    const t = lut.table;
    gain.value = 2 ** lut.look.ev;
    noise.value = lut.look.dither;
    side.value = t?.n ?? 0;
    if (!t || t.data === tables[t.n].image.data) return;
    tables[t.n].image.data = t.data;
    tables[t.n].needsUpdate = true;
    lutT.value = tables[t.n];
  };
  const lut = makeGradeLut(opts.look ?? {}, () => { send(); opts.changed?.(); });
  send();

  const tap = p => lutT.load(p).rgb;
  const read = Fn(([c]) => {
    const p = clamp(log2(max(c, 0).add(LUT_FLOOR)).mul(LUT_K).add(LUT_B), 0, 1).mul(side.sub(1)).toVar();
    const i = min(floor(p), side.sub(2)).toVar(), f = p.sub(i).toVar();
    // The order of the fractions names the two corners between black and white.
    const g = step(f.yzx, f.xyz).toVar(), l = float(1).sub(g).toVar(), one = min(g, l.zxy), two = max(g, l.zxy);
    const hi = max(f.x, max(f.y, f.z)).toVar(), lo = min(f.x, min(f.y, f.z)).toVar(), mid = f.x.add(f.y).add(f.z).sub(hi).sub(lo).toVar();
    const at = ivec3(i).toVar();
    return tap(at).mul(hi.oneMinus()).add(tap(at.add(ivec3(one))).mul(hi.sub(mid))).add(tap(at.add(ivec3(two))).mul(mid.sub(lo))).add(tap(at.add(ivec3(1, 1, 1))).mul(lo));
  });
  const hash = p => { const q = fract(p.xyx.mul(0.1031)).toVar(); q.addAssign(dot(q, q.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); };
  const draw = Fn(([light]) => {
    const c = light.mul(gain).toVar();
    If(side.greaterThan(1.5), () => { c.assign(read(c)); }).Else(() => {
      c.assign(clamp(c, 0, 1));
      c.assign(mix(c.mul(12.92), pow(c, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(0.0031308, c)));
    });
    // Rows count from the bottom, as on WebGL2, so both backends give one noise.
    const px = vec2(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y));
    return vec4(clamp(clamp(c, 0, 1).add(hash(px).sub(0.5).mul(noise).div(255)), 0, 1), 1);
  });
  return {
    get look() { return lut.look; },
    get on() { return gradeOn(lut.look); },
    get ready() { return lut.ready; },
    set(next) { lut.set(next); send(); },
    node: light => draw(vec3(light.rgb ?? light)),
    dispose() { lut.dispose(); for (const t of Object.values(tables)) t.dispose(); },
  };
}
