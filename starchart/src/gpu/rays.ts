// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Light rays: a march from each pixel toward the star's centre.
// K: ../render.ts RAYS, and its hole source copy.

/** The most steps a ray takes; the slowest rung takes fewer. */
export const RAY_N = 40;

export function makeRays(THREE, TSL, renderer) {
  const { Fn, Loop, clamp, dot, float, fract, int, length, max, min, normalize, pow, screenCoordinate, screenUV, texture, uniform, vec2, vec3, vec4 } = TSL;
  const rt = (w = 2, h = 2) => new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const out = rt(), src = rt();
  const uC = uniform(new THREE.Vector2(0.5, 0.5)), uThr = uniform(0.45), uRayN = uniform(RAY_N, 'int');
  const tSrc = texture(src.texture);
  // GL places: the frame's origin is at the bottom.
  const glUv = () => vec2(screenUV.x, screenUV.y.oneMinus());
  const at = (uv) => tSrc.sample(vec2(uv.x, uv.y.oneMinus())).rgb;
  const quadOf = (node) => {
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = node;
    return new THREE.QuadMesh(m);
  };
  const march = quadOf(Fn(() => {
    const vUv = glUv().toVar();
    const dir = uC.sub(vUv).toVar();
    const len = min(length(dir).mul(0.5), 0.45);
    const n = float(uRayN).toVar();
    const d = normalize(dir.add(1e-6)).mul(len).div(n).toVar();
    // A per-pixel offset smears a bright knot's dotted copies.
    const j = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189));
    const uv = vUv.add(d.mul(j)).toVar();
    const s = vec3(0).toVar(), w = float(1).toVar();
    // Fewer steps fade faster each step, so the glow keeps its reach.
    const fall = pow(float(0.955), float(RAY_N).div(n));
    Loop({ start: int(0), end: uRayN, type: 'int', condition: '<' }, () => {
      s.addAssign(max(at(clamp(uv, 0, 1)).sub(uThr), 0).mul(w));
      w.mulAssign(fall);
      uv.addAssign(d);
    });
    // A smooth glow only; 0.7 holds the mean light the spokes gave.
    return vec4(s.div(n).mul(0.7), 1);
  })());
  // A copy of the frame: a hole's rays come from its disc and clouds only.
  const tCopy = texture(new THREE.Texture());
  const copy = quadOf(tCopy.sample(screenUV));
  let held = false;

  return {
    /** The rays the final pass reads. */
    tOut: texture(out.texture),
    resize(w: number, h: number) {
      out.setSize(w, h);
      src.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
    },
    /** Keeps the frame so far as the rays' source; call it before strands draw. */
    hold(hdr) {
      tCopy.value = hdr.texture;
      renderer.setRenderTarget(src);
      copy.render(renderer);
      held = true;
    },
    /** Marches the rays from the held copy, or from hdr. Returns true when drawn. */
    draw(hdr, v): boolean {
      if (!(v.band.rays > 0)) { held = false; return false; }
      if (!held) {
        tCopy.value = hdr.texture;
        renderer.setRenderTarget(src);
        copy.render(renderer);
      }
      held = false;
      uC.value.fromArray(v.centre);
      uRayN.value = Math.max(1, Math.round(RAY_N * (v.march ?? 1)));
      renderer.setRenderTarget(out);
      march.render(renderer);
      return true;
    },
  };
}
