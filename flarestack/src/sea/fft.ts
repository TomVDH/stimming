// The live wave transform: one inverse FFT per cascade, on the GPU.
// Each output texel holds the sea's shift and height: R = dx, G = dz, B = height.
import { ClampToEdgeWrapping, DataTexture, FloatType, GLSL3, HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, WebGLRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';
import { BITS, CASCADES, M } from './spectrum.ts';

const VS = /* glsl */`
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// The waves at one time, written in bit-reversed order for the transform.
const WAVES_FS = /* glsl */`
precision highp float;
precision highp int;
uniform sampler2D uH0;
uniform float uTime, uSize;
uniform int uM, uBits;
out vec4 o;
int rev(int x) { int r = 0; for (int i = 0; i < uBits; i++) { r = (r << 1) | (x & 1); x >>= 1; } return r; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 m = ivec2(rev(p.x), rev(p.y));
  ivec2 n = ivec2(m.x < uM / 2 ? m.x : m.x - uM, m.y < uM / 2 ? m.y : m.y - uM);
  vec2 k = vec2(n) * (6.2831853 / uSize);
  float kl = length(k), w = sqrt(9.81 * kl);
  vec2 a = texelFetch(uH0, m, 0).rg;
  vec2 b = texelFetch(uH0, ivec2((uM - m.x) % uM, (uM - m.y) % uM), 0).rg;
  float cw = cos(w * uTime), sw = sin(w * uTime);
  // h(k, t) = h0(k) e^{iwt} + conj(h0(-k)) e^{-iwt}
  float hr = a.x * cw - a.y * sw + b.x * cw - b.y * sw;
  float hi = a.x * sw + a.y * cw - (b.x * sw + b.y * cw);
  vec2 u = kl > 1e-6 ? k / kl : vec2(0.0);
  // RG packs the two shifts as dx + i dz; BA holds the height.
  o = vec4(u.x * hi + u.y * hr, u.y * hi - u.x * hr, hr, hi);
}`;
// One butterfly stage along x or y.
const STAGE_FS = /* glsl */`
precision highp float;
precision highp int;
uniform sampler2D uSrc;
uniform int uLen;
uniform bool uAlongX;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int idx = uAlongX ? p.x : p.y, hl = uLen / 2, k = idx % uLen;
  bool low = k < hl;
  int ia = low ? idx : idx - hl, ib = ia + hl;
  vec4 a = texelFetch(uSrc, uAlongX ? ivec2(ia, p.y) : ivec2(p.x, ia), 0);
  vec4 b = texelFetch(uSrc, uAlongX ? ivec2(ib, p.y) : ivec2(p.x, ib), 0);
  float ang = 6.2831853 * float(low ? k : k - hl) / float(uLen);
  vec2 t = vec2(cos(ang), sin(ang));
  vec4 tb = vec4(b.x * t.x - b.y * t.y, b.x * t.y + b.y * t.x, b.z * t.x - b.w * t.y, b.z * t.y + b.w * t.x);
  o = low ? a + tb : a - tb;
}`;

export function createFFT(renderer: WebGLRenderer) {
  // Full floats where the device can draw to them and filter them.
  const full = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
  const target = () => new WebGLRenderTarget(M, M, {
    type: full ? FloatType : HalfFloatType, format: RGBAFormat, depthBuffer: false,
    minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: false,
  });
  const waves = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: WAVES_FS, depthTest: false, depthWrite: false,
    uniforms: { uH0: { value: null as Texture | null }, uTime: { value: 0 }, uSize: { value: 1 }, uM: { value: M }, uBits: { value: BITS } } });
  const stage = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: STAGE_FS, depthTest: false, depthWrite: false,
    uniforms: { uSrc: { value: null as Texture | null }, uLen: { value: 2 }, uAlongX: { value: true } } });
  const quad = new Mesh(new PlaneGeometry(2, 2), waves);
  quad.frustumCulled = false;
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(quad);

  const cascades = CASCADES.map(c => {
    const data = new Float32Array(M * M * 4);
    const h0 = new DataTexture(data, M, M, RGBAFormat, FloatType);
    h0.minFilter = h0.magFilter = NearestFilter;
    h0.wrapS = h0.wrapT = ClampToEdgeWrapping;
    return { size: c.size, data, h0, a: target(), b: target() };
  });
  return {
    cascades,
    // The texture that holds cascade i after run().
    out: (i: number) => cascades[i].a.texture,
    run(time: number) {
      const keep = renderer.getRenderTarget();
      for (const c of cascades) {
        quad.material = waves;
        waves.uniforms.uH0.value = c.h0;
        waves.uniforms.uSize.value = c.size;
        waves.uniforms.uTime.value = time;
        renderer.setRenderTarget(c.a);
        renderer.render(scene, cam);
        quad.material = stage;
        let src = c.a, dst = c.b;
        // Fourteen stages: an even count, so the result lands back in a.
        for (const alongX of [true, false]) for (let len = 2; len <= M; len *= 2) {
          stage.uniforms.uSrc.value = src.texture;
          stage.uniforms.uLen.value = len;
          stage.uniforms.uAlongX.value = alongX;
          renderer.setRenderTarget(dst);
          renderer.render(scene, cam);
          [src, dst] = [dst, src];
        }
      }
      renderer.setRenderTarget(keep);
    },
  };
}
