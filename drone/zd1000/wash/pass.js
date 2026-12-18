// Full-screen passes into half-float maps on WebGPU.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, int, uniform, uniformArray, smoothstep, exp, abs, max, Loop, If, Break, uv } from 'three/tsl';

const { RenderTarget, HalfFloatType, RGBAFormat, LinearFilter, NodeMaterial, QuadMesh, Vector2, Vector4 } = THREE;

export const MAX_PTS = 40;

// A pass texel's map coordinate, v bottom up as the maps are sampled.
// The quad's own uv runs top down on WebGPU; sampling a target flips to bottom up.
export const mapUV = () => vec2(uv().x, uv().y.oneMinus());

/** The uniforms fanHit reads, as TSL uniform nodes. */
export const fanUniforms = () => ({
  // vec4 per point: WebGPU pads uniform arrays to 16 bytes; xy hold the point.
  pts: uniformArray(Array.from({ length: MAX_PTS }, () => new Vector4()), 'vec4'),
  n: uniform(0, 'int'), dir: uniform(new Vector2(1, 0)), half: uniform(0), sig: uniform(0)
});

/**
 * The jet's footprint summed over the stroke's points, in UV units.
 * A line across the stroke with a soft tip, and a gaussian across.
 * @param {ReturnType<typeof fanUniforms>} F
 */
export const fanHit = F => Fn(([p]) => {
  const hit = float(0).toVar();
  Loop({ start: int(0), end: int(MAX_PTS) }, ({ i }) => {
    If(i.greaterThanEqual(F.n), () => { Break(); });
    const d = p.sub(F.pts.element(i).xy);
    const a = d.dot(F.dir), b = d.dot(vec2(F.dir.y.negate(), F.dir.x));
    const wa = float(1).sub(smoothstep(F.half.mul(0.8), F.half, abs(a)));
    hit.addAssign(wa.mul(exp(b.mul(b).negate().div(F.sig.mul(F.sig).mul(2)))));
  });
  return hit;
});

/**
 * The fan's wide skirt: 1 on the fan line, falling to 0 four widths out.
 * The largest over the stroke's points, so it never adds up.
 * @param {ReturnType<typeof fanUniforms>} F
 */
export const fanSkirt = F => Fn(([p]) => {
  const k = float(0).toVar();
  Loop({ start: int(0), end: int(MAX_PTS) }, ({ i }) => {
    If(i.greaterThanEqual(F.n), () => { Break(); });
    const d = p.sub(F.pts.element(i).xy);
    const a = d.dot(F.dir), b = d.dot(vec2(F.dir.y.negate(), F.dir.x));
    const wb = float(1).sub(smoothstep(F.half.mul(0.4), F.half.mul(1.7), abs(a)));
    const sw = F.sig.mul(4);
    k.assign(max(k, wb.mul(exp(b.mul(b).negate().div(sw.mul(sw).mul(2))))));
  });
  return k;
});

/**
 * Load a stroke into fan uniforms.
 * @param {ReturnType<typeof fanUniforms>} F
 * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number } } | null} stroke
 * @param {number} wallW metres across the map
 * @returns {number[] | null} the swept box in UV (u0, v0, u1, v1), or null with no stroke
 */
export function setFan(F, stroke, wallW) {
  const n = stroke ? Math.min(MAX_PTS, stroke.pts.length) : 0;
  F.n.value = n;
  if (!n) return null;
  const half = stroke.fp.half / wallW, sig = stroke.fp.sig / wallW, pad = half + 3 * sig;
  let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
  for (let i = 0; i < n; i++) {
    const [u, v] = stroke.pts[i];
    F.pts.array[i].set(u, v, 0, 0);
    u0 = Math.min(u0, u - pad); v0 = Math.min(v0, v - pad);
    u1 = Math.max(u1, u + pad); v1 = Math.max(v1, v + pad);
  }
  F.dir.value.set(Math.cos(stroke.angle), Math.sin(stroke.angle));
  F.half.value = half; F.sig.value = sig;
  return [u0, v0, u1, v1];
}

/** @param {import('three/webgpu').WebGPURenderer} renderer */
export function createPass(renderer) {
  const quad = new QuadMesh();
  return {
    rt: size => new RenderTarget(size, size, {
      type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false
    }),
    /** A pass material from a TSL colour node. */
    mat(node) {
      const m = new NodeMaterial();
      m.fragmentNode = node;
      m.depthTest = m.depthWrite = false;
      return m;
    },
    /** The UV box as a pixel box in a map of this size, or null when empty. */
    box(uv, size) {
      const x0 = Math.max(0, Math.floor(uv[0] * size)), y0 = Math.max(0, Math.floor(uv[1] * size));
      const x1 = Math.min(size, Math.ceil(uv[2] * size)), y1 = Math.min(size, Math.ceil(uv[3] * size));
      return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    },
    // Every pass covers the whole map; each shader leaves texels outside its box as they were.
    // A scissor box cut the passes on the wrong rows, so the box is not used.
    draw(m, target) {
      const prev = renderer.getRenderTarget(), st = renderer.getScissorTest(), ac = renderer.autoClear;
      renderer.setScissorTest(false);
      renderer.autoClear = false;
      quad.material = m;
      renderer.setRenderTarget(target);
      quad.render(renderer);
      renderer.setRenderTarget(prev);
      renderer.setScissorTest(st);
      renderer.autoClear = ac;
    },
    /** Draw any scene into a target with no clear first. */
    add(scene, camera, target) {
      const prev = renderer.getRenderTarget(), ac = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prev);
      renderer.autoClear = ac;
    },
    dispose() { quad.geometry?.dispose(); }
  };
}
