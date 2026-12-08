// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Depth of field on a moon: the moon stays sharp, its world behind goes soft.
// One pass keeps each pixel's blur; one pass gathers a disc of taps.
// Source: Gustafsson, "Bokeh depth of field in a single pass" (2018).
import { HalfFloatType, NodeMaterial, NodeUpdateType, QuadMesh, RenderTarget, RendererUtils, TempNode, Vector2 } from 'three/webgpu';
import { Fn, context, dot, float, max, min, mix, passTexture, perspectiveDepthToViewZ, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';

const quad = new QuadMesh();
const size = new Vector2();
let saved;

// 48 taps on a golden-angle spiral, even over the unit disc.
const TAPS = 48, GOLD = Math.PI * (3 - Math.sqrt(5));
const DISC = Array.from({ length: TAPS }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / TAPS), a = i * GOLD;
  return [r * Math.cos(a), r * Math.sin(a), r];
});
// The sky clears the depth to 1.
const SKY = 0.999999;
// Light over 0.7 weighs up to 5 times: bright points open into round bokeh.
const BRIGHT = 0.7, LIFT = 2, LIFT_MAX = 4;
const LUMA = vec3(0.2126, 0.7152, 0.0722);

const target = () => new RenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType });

class Dof extends TempNode {
  static get type() { return 'DofNode'; }

  constructor(color, depth, live: () => boolean) {
    super('vec4');
    this.color = color;
    this.depth = depth;
    this.live = live;
    this.prep = target();
    this.rt = target();
    this.out = passTexture(this, this.rt.texture);
    this.texel = uniform(new Vector2());
    // The scene camera's planes: the quad's own camera differs.
    this.near = uniform(0.02);
    this.far = uniform(2000);
    // The far edge of the sharp band, in scene units from the eye.
    this.focus = uniform(1);
    // The widest blur radius, in device pixels.
    this.blur = uniform(0);
    this.prepM = null;
    this.gatherM = null;
    this.updateBeforeType = NodeUpdateType.FRAME;
  }

  updateBefore(frame) {
    if (!this.live()) return;
    const r = frame.renderer;
    saved = RendererUtils.resetRendererState(r, saved);
    r.getDrawingBufferSize(size);
    this.prep.setSize(size.x, size.y);
    this.rt.setSize(size.x, size.y);
    this.texel.value.set(1 / size.x, 1 / size.y);
    const draw = (to, m) => { r.setRenderTarget(to); quad.material = m; quad.render(r); };
    draw(this.prep, this.prepM);
    draw(this.rt, this.gatherM);
    RendererUtils.restoreRendererState(r, saved);
  }

  setup(builder) {
    const ctx = context(builder.getSharedContext()), u = uv();
    const make = node => { const m = new NodeMaterial(); m.contextNode = ctx; m.fragmentNode = node; return m; };
    if (!this.prepM) {
      // Alpha keeps the pixel's blur radius; the sky keeps -1 and stays sharp.
      const d = this.depth.sample(u).x;
      const z = perspectiveDepthToViewZ(d, this.near, this.far).negate();
      const coc = max(float(1).sub(this.focus.div(z)), 0).mul(this.blur);
      this.prepM = make(vec4(this.color.sample(u).rgb, mix(coc, -1, step(SKY, d))));
      this.gatherM = make(Fn(() => {
        const p = texture(this.prep.texture), c0 = p.sample(u), cc = c0.a;
        // A tap behind the centre blurs no wider than twice the centre.
        // Nothing stands behind the sky, so its taps are free.
        const cap = mix(cc.mul(2), 1e4, step(cc, -0.5));
        const acc = vec3(c0.rgb).toVar(), tot = float(1).toVar();
        for (const [x, y, r] of DISC) {
          const s = p.sample(u.add(vec2(x, y).mul(this.blur).mul(this.texel)));
          // A tap counts only where its own blur reaches the centre.
          const at = this.blur.mul(r);
          const m = smoothstep(at.sub(0.5), at.add(0.5), min(max(s.a, 0), cap));
          const w = float(1).add(m.mul(min(max(dot(s.rgb, LUMA).sub(BRIGHT), 0).mul(LIFT), LIFT_MAX)));
          acc.addAssign(mix(c0.rgb, s.rgb, m).mul(w));
          tot.addAssign(w);
        }
        return vec4(acc.div(tot), 1);
      })());
    }
    return this.out;
  }
}

// The scene's colour with depth of field; it runs only while live() is true.
export const makeDof = (color, depth, live: () => boolean) => new Dof(color, depth, live);
