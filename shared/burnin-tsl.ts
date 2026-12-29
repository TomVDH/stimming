// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Burnt-in titles on WebGPURenderer, in TSL: letters that look photographed with the picture.
// They take its colour, blur, grain and lines. A bright picture goes dark behind them.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const titles = makeBurnIn(TSL, GPU, renderer, { layers: 2 });
//   titles.set(fxValues(BURNIN_FX, toy));
//   titles.size(w, h); draw the finished picture, in display colour, into titles.input;
//   titles.layer(0, strip, titlePlace(strip, 0.04, -0.6, -0.4, w / h), light, typed, soft);
//   titles.render(out, now, reduced);
// Film goes after it. typed runs from 0 to 1 over the type-on; soft is a letter's fade, in the same unit.
import type { RenderTarget } from 'three/webgpu';
import type { TitlePlace, TitleStrip } from './burnin.js';
import { BURNIN_FX } from './burnin-fx.js';

export type BurnIn = {
  input: RenderTarget;
  size(w: number, h: number): void;
  set(values: Record<string, number>): void;
  /** Without a strip, or at light 0, the layer is empty. shade is the title's share of the background density. */
  layer(i: number, strip: TitleStrip | null, place?: TitlePlace, light?: number, typed?: number, soft?: number, shade?: number): void;
  render(out: RenderTarget | null, now: number, reduced?: boolean): void;
  dispose(): void;
};

// The blur's taps: the centre and a ring of eight.
const TAPS = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])];

export function makeBurnIn(T, G, renderer, { layers = 1 } = {}): BurnIn {
  const { Fn, If, uniform, texture, uv, vec2, vec3, vec4, float, uint, floor, mix, max, min, pow, exp, dot, smoothstep } = T;
  const input = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: G.LinearMipmapLinearFilter });
  const K = Object.fromEntries(Object.entries(BURNIN_FX.defaults).map(([k, v]) => [k, uniform(v)]));
  const asp = uniform(1), seed = uniform(0);
  const none = new G.Texture();
  const slots = Array.from({ length: layers }, () => ({ map: texture(none), place: uniform(new G.Vector4(0, 0, 1, 1)), ink: uniform(new G.Vector3(0, 0, 1)), box: uniform(new G.Vector4()), shade: uniform(1) }));
  const linear = c => pow(max(c, 0), vec3(2.2)), luma = c => dot(c, vec3(0.2126, 0.7152, 0.0722));
  const hash = (x, y, s) => {
    const h = uint(x).mul(uint(1597334677)).bitXor(uint(y).mul(uint(3812015801))).bitXor(uint(s).mul(uint(2246822519))).toVar();
    h.assign(h.mul(uint(1597334677)));
    h.assign(h.bitXor(h.shiftRight(uint(16))));
    h.assign(h.mul(uint(2246822519)));
    return float(h.bitXor(h.shiftRight(uint(13)))).div(4294967295.0);
  };
  const stage = Fn(() => {
    // The picture's row zero is its head. A strip's place counts from the foot.
    const p = vec2(uv().x, uv().y.oneMinus()).toVar(), film = texture(input.texture, uv());
    const base = linear(film.level(0).rgb).toVar();
    // The ink per colour, its flare, its glow and the shade's shape.
    const ink = vec3(0).toVar(), flare = float(0).toVar(), glow = float(0).toVar(), pool = float(0).toVar();
    const step = K.soft.div(1000).toVar(), slip = vec2(K.register.div(1000).div(asp), 0).toVar();
    for (const { map, place, ink: said, box, shade: dark } of slots) {
      // The shade is one soft box round the whole title. It comes with the first letters.
      const away = p.sub(box.xy).mul(vec2(asp, 1)).abs().sub(box.zw).max(0).div(K.spread.div(1000)).toVar();
      pool.assign(max(pool, exp(dot(away, away).negate()).mul(smoothstep(0, 0.25, said.y)).mul(said.x).mul(dark)));
      const at = p.sub(place.xy).div(place.zw).toVar();
      If(said.x.greaterThan(0).and(at.x.greaterThan(0)).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1)), () => {
        const tap = (off, level) => map.sample(at.add(off.div(place.zw)).clamp(0.001, 0.999)).level(level);
        const page = tap(vec2(0), 0).toVar();
        // A letter's age, in fades. It comes up bright, then settles.
        const age = said.y.sub(page.b).div(said.z).toVar(), held = smoothstep(0, 1, age).mul(said.x).toVar();
        const cover = vec3(0).toVar();
        for (const [x, y] of TAPS) {
          const off = vec2(step.mul(x).div(asp), step.mul(y)).toVar();
          cover.addAssign(vec3(tap(off.add(slip), 0).r, tap(off, 0).r, tap(off.sub(slip), 0).r).div(TAPS.length));
        }
        ink.assign(max(ink, cover.mul(held)));
        flare.assign(max(flare, exp(age.max(0).mul(-0.8)).mul(held)));
        glow.addAssign(page.g.mul(held));
      });
    }
    const near = linear(film.level(6).rgb).toVar(), whole = linear(film.level(12).rgb);
    // Only ground above the limit goes dark.
    const lit = luma(near).max(1e-4), shade = mix(1, min(1, K.ground.div(lit)), pool.mul(K.pool));
    const cast = mix(near, whole, K.reach).add(0.003).toVar(), hue = cast.div(max(cast.r, max(cast.g, cast.b))).toVar(), tint = mix(vec3(1), hue, K.tint).toVar();
    // The halation can take the picture's colour, deepened, while the letters stay pale.
    const halo = mix(tint, hue.mul(hue), K.halo);
    // The grain sits on cells of its own size, and is new at each exposure.
    const cell = floor(p.mul(vec2(asp, 1)).mul(1000).div(K.grainSize)).toVar();
    const grain = hash(cell.x, cell.y, seed).add(hash(cell.y, cell.x, seed.add(7))).sub(1).mul(K.grain).add(1);
    const own = luma(base).add(0.02).div(luma(linear(film.level(2).rgb)).add(0.02)).clamp(0.55, 1.5);
    const light = tint.mul(K.light).mul(flare.mul(K.fresh).add(1)).mul(grain).mul(mix(1, own, K.through));
    const lens = halo.mul(glow).mul(K.glow).mul(K.light).mul(flare.mul(K.fresh).add(1)).mul(0.12);
    const c = mix(base.mul(shade), light, ink.min(1)).add(lens);
    return vec4(pow(c.clamp(0, 1), vec3(1 / 2.2)), 1);
  });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = stage();
  const quad = new G.QuadMesh(material);
  return {
    input,
    size(w, h) {
      if (input.width !== w || input.height !== h) input.setSize(w, h);
      asp.value = w / h;
    },
    set(values) { for (const k in K) if (values[k] !== undefined) K[k].value = values[k]; },
    layer(i, strip, place, light = 1, typed = 9, soft = 1, shade = 1) {
      const slot = slots[i];
      if (strip) slot.map.value = strip.map;
      slot.ink.value.set(strip?.px ? light : 0, typed, soft);
      slot.shade.value = shade;
      if (!strip?.px || !place) return;
      slot.place.value.set(...place);
      const { px, wide, tall, w, h, pad } = strip, [x, y, sx, sy] = place, hx = wide * px / w * sx / 2, hy = tall * px / h * sy / 2;
      slot.box.value.set(x + pad / w * sx + hx, y + (1 - pad / h) * sy - hy, 0.72 * hx * asp.value, 0.35 * hy);
    },
    render(out, now, reduced = false) {
      seed.value = reduced ? 1 : Math.floor(now * K.fps.value) % 9973;
      // The colours are display colours already.
      const { toneMapping, outputColorSpace } = renderer;
      renderer.toneMapping = G.NoToneMapping;
      renderer.outputColorSpace = G.LinearSRGBColorSpace;
      renderer.setRenderTarget(out);
      quad.render(renderer);
      renderer.toneMapping = toneMapping;
      renderer.outputColorSpace = outputColorSpace;
    },
    dispose() { input.dispose(); material.dispose(); },
  };
}
