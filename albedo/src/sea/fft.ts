// A copy of flarestack/src/sea/fft.ts. Keep the two copies the same.
// The live wave transform: one inverse FFT per cascade, on the GPU.
// Each output texel holds the sea's shift and height: R = dx, G = dz, B = height.
import { ClampToEdgeWrapping, DataTexture, FloatType, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, Vector3, WebGLRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';
import { BITS, CASCADES, M } from './spectrum.ts';
import type { Cascade } from './spectrum.ts';

// The foam map covers one long tile.
const FOAM_N = 512;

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
uniform bool uDerivs;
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
  // The derivative set: RG packs the two slopes; BA packs the shifts' stretch along x and z.
  if (uDerivs) o = vec4(-k.x * hi - k.y * hr, k.x * hr - k.y * hi, u.x * k.x * hr - u.y * k.y * hi, u.x * k.x * hi + u.y * k.y * hr);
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
// Foam memory, after Buoy Business's bake: a fold lays foam, and the foam fades slowly.
const FOAM_FS = /* glsl */`
precision highp float;
uniform sampler2D uC0, uC1, uC2, uD0, uD1, uPrev;
uniform vec3 uSizes;
uniform float uChopK, uKeep, uN, uFold, uFoldW;
uniform bool uFromMaps;
out vec4 o;
vec3 disp(vec2 p) {
  vec3 d = texture(uC0, p / uSizes.x).rgb + texture(uC1, p / uSizes.y).rgb + texture(uC2, p / uSizes.z).rgb;
  return vec3(d.r * uChopK, d.b, d.g * uChopK);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uN, p = uv * uSizes.x;
  float e = uSizes.x / uN;
  vec3 c = disp(p);
  vec3 px = vec3(e, 0.0, 0.0) + disp(p + vec2(e, 0.0)) - c, pz = vec3(0.0, 0.0, e) + disp(p + vec2(0.0, e)) - c;
  // J under 1 means the surface is squeezed; a breaking crest folds it.
  float J = (px.x * pz.z - px.z * pz.x) / (e * e);
  // With slope maps, the two long cascades give the fold directly.
  if (uFromMaps) {
    vec4 g = textureLod(uD0, p / uSizes.x, 0.0) + textureLod(uD1, p / uSizes.y, 0.0);
    J = (1.0 + uChopK * g.z) * (1.0 + uChopK * g.w);
  }
  float fresh = clamp((uFold - J) / uFoldW, 0.0, 1.0);
  o = vec4(max(texture(uPrev, uv).r * uKeep, fresh), 0.0, 0.0, 1.0);
}`;

// defs lists the cascades. derivs adds a slope map per cascade: R and G slope, B and A stretch.
export function createFFT(renderer: WebGLRenderer, defs: Cascade[] = CASCADES, derivs = false) {
  // Full floats where the device can draw to them and filter them.
  const full = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
  // A slope map keeps mipmaps, so far ripples average out and never shimmer.
  const target = (n = M, mips = false) => new WebGLRenderTarget(n, n, {
    type: full ? FloatType : HalfFloatType, format: RGBAFormat, depthBuffer: false,
    minFilter: mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: mips,
  });
  const waves = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: WAVES_FS, depthTest: false, depthWrite: false,
    uniforms: { uH0: { value: null as Texture | null }, uTime: { value: 0 }, uSize: { value: 1 }, uM: { value: M }, uBits: { value: BITS }, uDerivs: { value: false } } });
  const stage = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: STAGE_FS, depthTest: false, depthWrite: false,
    uniforms: { uSrc: { value: null as Texture | null }, uLen: { value: 2 }, uAlongX: { value: true } } });
  const foam = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FOAM_FS, depthTest: false, depthWrite: false,
    uniforms: { uC0: { value: null as Texture | null }, uC1: { value: null as Texture | null }, uC2: { value: null as Texture | null }, uPrev: { value: null as Texture | null },
      uD0: { value: null as Texture | null }, uD1: { value: null as Texture | null }, uFromMaps: { value: derivs },
      uSizes: { value: new Vector3(defs[0].size, defs[1].size, defs[2].size) }, uChopK: { value: 1 }, uKeep: { value: 1 }, uN: { value: FOAM_N }, uFold: { value: 0.8 }, uFoldW: { value: 1 / 3 } } });
  let foamA = target(FOAM_N), foamB = target(FOAM_N);
  const quad = new Mesh(new PlaneGeometry(2, 2), waves);
  quad.frustumCulled = false;
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(quad);

  const cascades = defs.map(c => {
    const data = new Float32Array(M * M * 4);
    const h0 = new DataTexture(data, M, M, RGBAFormat, FloatType);
    h0.minFilter = h0.magFilter = NearestFilter;
    h0.wrapS = h0.wrapT = ClampToEdgeWrapping;
    return { size: c.size, data, h0, a: target(), b: target(), da: derivs ? target(M, true) : null, db: derivs ? target() : null };
  });
  return {
    cascades,
    // The texture that holds cascade i after run().
    out: (i: number) => cascades[i].a.texture,
    // The slope map of cascade i after run(); only with derivs.
    deriv: (i: number) => cascades[i].da!.texture,
    // The texture that holds the foam memory after run().
    foam: () => foamA.texture,
    // dt and life are in seconds; chop is the sideways shift gain.
    // Foam starts where the fold measure J drops under fold; width is the ramp to full foam.
    run(time: number, dt: number, chop: number, life: number, fold = 0.8, width = 1 / 3) {
      const keep = renderer.getRenderTarget();
      for (const c of cascades) for (const set of derivs ? [false, true] : [false]) {
        const first = set ? c.da! : c.a, second = set ? c.db! : c.b;
        quad.material = waves;
        waves.uniforms.uH0.value = c.h0;
        waves.uniforms.uSize.value = c.size;
        waves.uniforms.uTime.value = time;
        waves.uniforms.uDerivs.value = set;
        renderer.setRenderTarget(first);
        renderer.render(scene, cam);
        quad.material = stage;
        let src = first, dst = second;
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
      quad.material = foam;
      const u = foam.uniforms;
      u.uC0.value = cascades[0].a.texture;
      u.uC1.value = cascades[1].a.texture;
      u.uC2.value = cascades[2].a.texture;
      u.uPrev.value = foamA.texture;
      if (derivs) { u.uD0.value = cascades[0].da!.texture; u.uD1.value = cascades[1].da!.texture; }
      u.uChopK.value = chop;
      u.uKeep.value = Math.exp(-dt / life);
      u.uFold.value = fold;
      u.uFoldW.value = width;
      renderer.setRenderTarget(foamB);
      renderer.render(scene, cam);
      [foamA, foamB] = [foamB, foamA];
      renderer.setRenderTarget(keep);
    },
  };
}
