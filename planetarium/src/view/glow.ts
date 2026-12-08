// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// K: Star Chart's bloom chain, ported from shared/glow.js to TSL.
// It halves the bright light down five levels, then tents it back up.
// Sources: Lichtenberg and Dijkstra (the chain), Karis (the soft knee).
import { HalfFloatType, NodeMaterial, NodeUpdateType, QuadMesh, RenderTarget, RendererUtils, TempNode, Vector2 } from 'three/webgpu';
import { clamp, context, max, min, passTexture, texture, uniform, uv, vec2, vec4 } from 'three/tsl';

const quad = new QuadMesh();
const size = new Vector2();
let saved;

// Star Chart's settings: five levels, falloff 0.4, knee 0.5, cap 6.
const N = 5, FALL = 0.4, KNEE = 0.5, CAP = 6;
// Its threshold: 0.9, lifted by 0.12 of the knee.
const THR = 0.9 * (1 + 0.12 * KNEE);
// Level i weighs (1 - falloff)^i; the weights sum to N.
const WT = (() => {
  const w = Array.from({ length: N }, (_, i) => (1 - FALL) ** i), s = w.reduce((a, b) => a + b);
  return w.map(x => x * N / s);
})();

const target = () => new RenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType });

// The 13-tap downsample: it halves a frame with no flicker and no squares.
const down13 = tap => tap(0, 0).mul(0.125)
  .add(tap(-2, 2).add(tap(2, 2)).add(tap(-2, -2)).add(tap(2, -2)).mul(0.03125))
  .add(tap(0, 2).add(tap(-2, 0)).add(tap(2, 0)).add(tap(0, -2)).mul(0.0625))
  .add(tap(-1, 1).add(tap(1, 1)).add(tap(-1, -1)).add(tap(1, -1)).mul(0.125));

// The soft knee: light eases in over the threshold, plus or minus half of it.
const bright = s0 => {
  const s = min(s0, CAP), br = max(s.r, max(s.g, s.b)), k = THR * KNEE;
  const q = clamp(br.sub(THR - k), 0, 2 * k);
  return s.mul(max(q.mul(q).div(4 * k + 1e-5), br.sub(THR))).div(max(br, 1e-4));
};

class Glow extends TempNode {
  static get type() { return 'GlowNode'; }

  constructor(input, live: () => boolean) {
    super('vec4');
    this.input = input;
    this.live = live;
    this.mips = Array.from({ length: N }, target);
    this.ups = Array.from({ length: N - 1 }, target);
    this.out = passTexture(this, this.ups[0].texture);
    // One texel per level: [0] the source, then each mip.
    this.texel = Array.from({ length: N + 1 }, () => uniform(new Vector2()));
    // One material per step: no texture swaps inside a frame.
    this.downs = [];
    this.upsM = [];
    this.updateBeforeType = NodeUpdateType.FRAME;
  }

  updateBefore(frame) {
    if (!this.live()) return;
    const r = frame.renderer;
    saved = RendererUtils.resetRendererState(r, saved);
    r.getDrawingBufferSize(size);
    let w = size.x, h = size.y;
    for (let i = 0; i < N; i++) {
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
      this.mips[i].setSize(w, h);
      if (i < N - 1) this.ups[i].setSize(w, h);
    }
    const draw = (to, m) => { r.setRenderTarget(to); quad.material = m; quad.render(r); };
    this.texel[0].value.set(1 / size.x, 1 / size.y);
    for (let i = 0; i < N; i++) this.texel[i + 1].value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
    for (let i = 0; i < N; i++) draw(this.mips[i], this.downs[i]);
    for (let i = N - 2; i >= 0; i--) draw(this.ups[i], this.upsM[i]);
    RendererUtils.restoreRendererState(r, saved);
  }

  setup(builder) {
    const ctx = context(builder.getSharedContext()), u = uv();
    const make = node => { const m = new NodeMaterial(); m.contextNode = ctx; m.fragmentNode = vec4(node, 1); return m; };
    const taps = (t, k) => (x, y) => t.sample(u.add(vec2(x, y).mul(this.texel[k]))).rgb;
    if (!this.downs.length) {
      // Only the first step takes the threshold.
      // The flash guard: WGSL may drop NaN tests, so it clamps only.
      const src = taps(this.input, 0);
      this.downs.push(make(bright(down13((x, y) => clamp(src(x, y), 0, 6e4)))));
      for (let i = 1; i < N; i++) this.downs.push(make(down13(taps(texture(this.mips[i - 1].texture), i))));
      for (let i = 0; i < N - 1; i++) {
        // The first step brings up the widest level, so it takes that level's weight.
        const from = i === N - 2 ? this.mips[i + 1] : this.ups[i + 1], t = taps(texture(from.texture), i + 2);
        // The 9-tap tent upsample: it doubles a level and stays round.
        const tent = t(0, 0).mul(4)
          .add(t(-1, 0).add(t(1, 0)).add(t(0, -1)).add(t(0, 1)).mul(2))
          .add(t(-1, -1).add(t(1, -1)).add(t(-1, 1)).add(t(1, 1))).div(16);
        this.upsM.push(make(tent.mul(i === N - 2 ? WT[N - 1] : 1).add(texture(this.mips[i].texture).sample(u).rgb.mul(WT[i]))));
      }
    }
    return this.out;
  }
}

// The bloom of input, at half size; it runs only while live() is true.
export const makeGlow = (input, live: () => boolean) => new Glow(input, live);
