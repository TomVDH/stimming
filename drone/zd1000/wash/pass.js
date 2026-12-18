// Full-screen passes into half-float maps, with an optional scissor box.
import {
  WebGLRenderTarget, HalfFloatType, RGBAFormat, LinearFilter, ShaderMaterial, Mesh, PlaneGeometry,
  OrthographicCamera, Scene, Vector2
} from 'three';

const VS = /* glsl */`varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const MAX_PTS = 40;

// The jet's footprint: a line across the stroke, a soft tip and a gaussian across.
// fanHit sums the footprint over the stroke's points, in UV units.
export const FAN_GLSL = /* glsl */`
uniform vec2 uPts[${MAX_PTS}];
uniform int uN;
uniform vec2 uDir;
uniform float uHalf, uSig;
float fanHit(vec2 uv) {
  float hit = 0.0;
  for (int i = 0; i < ${MAX_PTS}; i++) {
    if (i >= uN) break;
    vec2 d = uv - uPts[i];
    float a = dot(d, uDir), b = dot(d, vec2(-uDir.y, uDir.x));
    float wa = 1.0 - smoothstep(uHalf * 0.8, uHalf, abs(a));
    hit += wa * exp(-b * b / (2.0 * uSig * uSig));
  }
  return hit;
}`;

/** The uniforms FAN_GLSL reads. */
export const fanUniforms = () => ({
  uPts: { value: Array.from({ length: MAX_PTS }, () => new Vector2()) },
  uN: { value: 0 }, uDir: { value: new Vector2(1, 0) }, uHalf: { value: 0 }, uSig: { value: 0 }
});

/**
 * Load a stroke into fan uniforms.
 * @param {Record<string, { value: any }>} U uniforms from fanUniforms()
 * @param {{ pts: [number, number][], angle: number, fp: { half: number, sig: number } } | null} stroke
 * @param {number} wallW metres across the map
 * @returns {number[] | null} the swept box in UV (u0, v0, u1, v1), or null with no stroke
 */
export function setFan(U, stroke, wallW) {
  const n = stroke ? Math.min(MAX_PTS, stroke.pts.length) : 0;
  U.uN.value = n;
  if (!n) return null;
  const half = stroke.fp.half / wallW, sig = stroke.fp.sig / wallW, pad = half + 3 * sig;
  let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
  for (let i = 0; i < n; i++) {
    const [u, v] = stroke.pts[i];
    U.uPts.value[i].set(u, v);
    u0 = Math.min(u0, u - pad); v0 = Math.min(v0, v - pad);
    u1 = Math.max(u1, u + pad); v1 = Math.max(v1, v + pad);
  }
  U.uDir.value.set(Math.cos(stroke.angle), Math.sin(stroke.angle));
  U.uHalf.value = half; U.uSig.value = sig;
  return [u0, v0, u1, v1];
}

/** @param {import('three').WebGLRenderer} renderer */
export function createPass(renderer) {
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const sc = new Scene();
  sc.add(quad);
  return {
    rt: size => new WebGLRenderTarget(size, size, {
      type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false
    }),
    mat: (fs, uniforms) => new ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false }),
    /** The UV box as a pixel box in a map of this size, or null when empty. */
    box(uv, size) {
      const x0 = Math.max(0, Math.floor(uv[0] * size)), y0 = Math.max(0, Math.floor(uv[1] * size));
      const x1 = Math.min(size, Math.ceil(uv[2] * size)), y1 = Math.min(size, Math.ceil(uv[3] * size));
      return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    },
    draw(m, target, box) {
      const prev = renderer.getRenderTarget();
      target.scissorTest = !!box;
      if (box) target.scissor.set(box[0], box[1], box[2], box[3]);
      quad.material = m;
      renderer.setRenderTarget(target);
      renderer.render(sc, cam);
      renderer.setRenderTarget(prev);
    },
    /** Draw any scene into a target with no clear first. */
    add(scene, camera, target) {
      const prev = renderer.getRenderTarget(), ac = renderer.autoClear;
      renderer.autoClear = false;
      target.scissorTest = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prev);
      renderer.autoClear = ac;
    },
    dispose() { quad.geometry.dispose(); }
  };
}
