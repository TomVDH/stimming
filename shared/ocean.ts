// Shared ocean: a live JONSWAP sea state and its GPU inverse FFT.
// The maths follows Buoy Business's bake (havoc lab/ocean/oceanbake.mjs), run live.
// A host keeps its own sea look: wave recipe, hero rollers, rogue wave and foam.
//
// Use:
//   import * as THREE from 'three';
//   const sea = seaAt(0.6);                      // the host's own sea state
//   const ocean = createOcean(THREE, renderer, { cascades, derivs: false });
//   ocean.fill(0, sea.systems);                  // bake start amplitudes per cascade
//   ocean.run(time, dt, sea.chop, sea.foamLife); // one frame of the transform
//   ocean.out(0);                                // displacement texture, R dx, G dz, B height
// A cascade tiles one square of sea and owns one wavelength band.
// Cascades must be listed longest first. The foam map tiles with the first size.

/** One wave system: significant height, peak period, heading, peak sharpness, spread exponent. */
export interface WaveSystem {
  hs: number;
  tp: number;
  dir: number;
  gamma: number;
  spread: number;
  alpha: number;
  dnorm: number;
}

/** One cascade: its tile size in metres and its wavenumber band. */
export interface OceanCascade {
  size: number;
  kMin: number;
  kMax: number;
}

// Each cascade tiles a square; the transform is M x M with BITS stages.
export const OCEAN_M = 128;
export const OCEAN_BITS = 7;

const G = 9.81;
const TAU = Math.PI * 2;

// JONSWAP shape in angular frequency, before scaling.
function jonswap(w: number, s: WaveSystem): number {
  const wp = TAU / s.tp, sigma = w <= wp ? 0.07 : 0.09;
  const r = Math.exp(-((w - wp) ** 2) / (2 * sigma * sigma * wp * wp));
  return (G * G / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * s.gamma ** r;
}

/** Builds one wave system, with the normalisers its spectrum needs. */
export function oceanSystem(hs: number, tp: number, dir: number, gamma: number, spread: number): WaveSystem {
  const s: WaveSystem = { hs, tp, dir, gamma, spread, alpha: 0, dnorm: 0 };
  // The spectrum holds (Hs / 4)^2 of variance.
  let v = 0;
  for (let w = 0.02; w < 12; w += 0.004) v += jonswap(w, s) * 0.004;
  s.alpha = (hs / 4) ** 2 / v;
  // Normalises cos^(2s)(theta / 2) over a full turn.
  let d = 0;
  for (let t = -Math.PI; t < Math.PI; t += 0.004) d += Math.cos(t / 2) ** (2 * spread) * 0.004;
  s.dnorm = 1 / d;
  return s;
}

/** Variance density per unit kx kz area, over every system in the sea state. */
export function oceanDensity(kx: number, kz: number, systems: WaveSystem[], cut: number): number {
  const k = Math.hypot(kx, kz);
  if (k < 1e-6) return 0;
  const w = Math.sqrt(G * k), dwdk = G / (2 * w), th = Math.atan2(kz, kx);
  let sum = 0;
  for (const s of systems) {
    let d = th - s.dir;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    sum += s.alpha * jonswap(w, s) * s.dnorm * Math.cos(d / 2) ** (2 * s.spread) * dwdk / k;
  }
  // Waves shorter than about 6 cut fade out; the host's shader adds that detail.
  return sum * Math.exp(-((k * cut) ** 2));
}

/** Fixed random draws for a cascade set, so the sea keeps its phases. */
export function oceanDraws(count: number, seed = 20261129): Float32Array[] {
  let s = seed >>> 0;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(TAU * rand());
  return Array.from({ length: count }, () => Float32Array.from({ length: 2 * OCEAN_M * OCEAN_M }, gauss));
}

/**
 * Fills one cascade's start amplitudes h0(k): RG per texel, texel = mode index.
 * draws is that cascade's random pair; cut is the short-wave limit in metres per radian.
 * Returns the cascade's slope variance, both axes together.
 */
export function oceanFill(out: Float32Array, draws: Float32Array, systems: WaveSystem[], c: OceanCascade, cut = 0.08): number {
  let slope = 0;
  const { size, kMin, kMax } = c, dk = TAU / size;
  for (let y = 0; y < OCEAN_M; y++) for (let x = 0; x < OCEAN_M; x++) {
    const nx = x < OCEAN_M / 2 ? x : x - OCEAN_M, nz = y < OCEAN_M / 2 ? y : y - OCEAN_M, i = y * OCEAN_M + x;
    const kx = nx * dk, kz = nz * dk, k = Math.hypot(kx, kz);
    const ok = k >= kMin && k < kMax && nx !== -OCEAN_M / 2 && nz !== -OCEAN_M / 2;
    // Two conjugate terms each carry half of the cell's variance.
    const amp = ok ? Math.sqrt(oceanDensity(kx, kz, systems, cut) * dk * dk / 4) : 0;
    out[i * 4] = draws[i * 2] * amp;
    out[i * 4 + 1] = draws[i * 2 + 1] * amp;
    // The four draws of a conjugate pair carry 4 amp^2 of height variance.
    slope += k * k * 4 * amp * amp;
  }
  return slope;
}

/** The three.js namespace, passed in so this module imports no library. */
type ThreeNS = typeof import('three');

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
  // R: the foam memory. G: this frame's new foam, where a crest breaks now.
  o = vec4(max(texture(uPrev, uv).r * uKeep, fresh), fresh, 0.0, 1.0);
}`;

/** The running ocean: its cascade data, output textures and frame step. */
export interface Ocean {
  /** Cascade records, with their h0 data and targets. */
  cascades: Array<{ size: number; data: Float32Array; h0: any; downwind?: boolean }>;
  /** One optional slope tile, with phase k.x - omega t. */
  ripple(time: number, size: number, seed: import('three').DataTexture): import('three').Texture;
  /** Bakes cascade ci's start amplitudes for these systems. */
  fill(ci: number, systems: WaveSystem[], cut?: number): void;
  /** The displacement texture after run(); R dx, G dz, B height. */
  out(i: number): any;
  /** The slope map after run(); only with derivs. R, G slope; B, A stretch. */
  deriv(i: number): any;
  /** The foam memory texture after run(): R the memory, G this frame's new foam. */
  foam(): any;
  /** Discard the previous model's whitecaps on the next transform. */
  resetFoam(): void;
  /** One frame: time in seconds, dt in seconds, chop the sideways shift gain. */
  run(time: number, dt: number, chop: number, life: number, fold?: number, width?: number): void;
  /** Frees every target and material. */
  dispose(): void;
}

// The foam map covers one long tile.
const FOAM_N = 512;

/**
 * Builds the FFT ocean for one renderer.
 * cascades must be longest first; derivs adds a slope map per cascade.
 */
export function createOcean(three: ThreeNS, renderer: any, { cascades, derivs = false }: { cascades: OceanCascade[]; derivs?: boolean }): Ocean {
  if (cascades.length < 3) throw new Error('createOcean needs three cascades');
  // Full floats where the device can draw to them and filter them.
  const full = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
  // A slope map keeps mipmaps, so far ripples average out and never shimmer.
  const target = (n = OCEAN_M, mips = false) => new three.WebGLRenderTarget(n, n, {
    type: full ? three.FloatType : three.HalfFloatType, format: three.RGBAFormat, depthBuffer: false,
    minFilter: mips ? three.LinearMipmapLinearFilter : three.LinearFilter, magFilter: three.LinearFilter,
    wrapS: three.RepeatWrapping, wrapT: three.RepeatWrapping, generateMipmaps: mips,
  });
  const waves = new three.RawShaderMaterial({ glslVersion: three.GLSL3, vertexShader: VS, fragmentShader: WAVES_FS, depthTest: false, depthWrite: false,
    uniforms: { uH0: { value: null }, uTime: { value: 0 }, uSize: { value: 1 }, uM: { value: OCEAN_M }, uBits: { value: OCEAN_BITS }, uDerivs: { value: false } } });
  const stage = new three.RawShaderMaterial({ glslVersion: three.GLSL3, vertexShader: VS, fragmentShader: STAGE_FS, depthTest: false, depthWrite: false,
    uniforms: { uSrc: { value: null }, uLen: { value: 2 }, uAlongX: { value: true } } });
  const foam = new three.RawShaderMaterial({ glslVersion: three.GLSL3, vertexShader: VS, fragmentShader: FOAM_FS, depthTest: false, depthWrite: false,
    uniforms: { uC0: { value: null }, uC1: { value: null }, uC2: { value: null }, uPrev: { value: null },
      uD0: { value: null }, uD1: { value: null }, uFromMaps: { value: derivs },
      uSizes: { value: new three.Vector3(cascades[0].size, cascades[1].size, cascades[2].size) },
      uChopK: { value: 1 }, uKeep: { value: 1 }, uN: { value: FOAM_N }, uFold: { value: 0.8 }, uFoldW: { value: 1 / 3 } } });
  let foamA = target(FOAM_N), foamB = target(FOAM_N);
  let resetFoam = false;
  const quad = new three.Mesh(new three.PlaneGeometry(2, 2), waves);
  quad.frustumCulled = false;
  const scene = new three.Scene(), cam = new three.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(quad);

  const data = cascades.map(c => {
    const values = new Float32Array(OCEAN_M * OCEAN_M * 4);
    const h0 = new three.DataTexture(values, OCEAN_M, OCEAN_M, three.RGBAFormat, three.FloatType);
    h0.minFilter = h0.magFilter = three.NearestFilter;
    h0.wrapS = h0.wrapT = three.ClampToEdgeWrapping;
    return { size: c.size, data: values, h0, downwind: false, a: target(), b: target(), da: derivs ? target(OCEAN_M, true) : null, db: derivs ? target() : null };
  });
  const draws = oceanDraws(cascades.length);
  let rippleMap: ReturnType<typeof target> | undefined;
  function transform(time: number, size: number, h0: import('three').DataTexture, slopes: boolean, first: ReturnType<typeof target>, second: ReturnType<typeof target>, output = first) {
    quad.material = waves;
    waves.uniforms.uH0.value = h0;
    waves.uniforms.uSize.value = size;
    waves.uniforms.uTime.value = time;
    waves.uniforms.uDerivs.value = slopes;
    renderer.setRenderTarget(first);
    renderer.render(scene, cam);
    quad.material = stage;
    let src = first, dst = second;
    // Only the last stage needs mipmaps for the ripple tile.
    for (const alongX of [true, false]) for (let len = 2; len <= OCEAN_M; len *= 2) {
      stage.uniforms.uSrc.value = src.texture;
      stage.uniforms.uLen.value = len;
      stage.uniforms.uAlongX.value = alongX;
      renderer.setRenderTarget(!alongX && len === OCEAN_M ? output : dst);
      renderer.render(scene, cam);
      [src, dst] = [dst, src];
    }
  }
  const dispose = () => {
    rippleMap?.dispose();
    for (const c of data) {
      c.h0.dispose(); c.a.dispose(); c.b.dispose();
      c.da?.dispose(); c.db?.dispose();
    }
    waves.dispose(); stage.dispose(); foam.dispose();
    quad.geometry.dispose();
    foamA.dispose(); foamB.dispose();
  };
  return {
    cascades: data,
    fill(ci, systems, cut = 0.08) {
      const c = cascades[ci], d = data[ci];
      oceanFill(d.data, draws[ci], systems, c, cut);
      d.h0.needsUpdate = true;
    },
    out: (i) => data[i].a.texture,
    deriv(i) {
      const d = data[i].da;
      if (!d) throw new Error('ocean: this ocean has no derivative maps');
      return d.texture;
    },
    foam: () => foamA.texture,
    resetFoam() { resetFoam = true; },
    ripple(time, size, seed) {
      const keep = renderer.getRenderTarget();
      rippleMap ??= target(OCEAN_M, true);
      transform(-time, size, seed, true, data[0].b, data[1].b, rippleMap);
      renderer.setRenderTarget(keep);
      return rippleMap.texture;
    },
    run(time, dt, chop, life, fold = 0.8, width = 1 / 3) {
      const keep = renderer.getRenderTarget();
      for (const c of data) {
        const phase = c.downwind ? -time : time;
        transform(phase, c.size, c.h0, false, c.a, c.b);
        if (c.da && c.db) transform(phase, c.size, c.h0, true, c.da, c.db);
      }
      quad.material = foam;
      const u = foam.uniforms;
      u.uC0.value = data[0].a.texture;
      u.uC1.value = data[1].a.texture;
      u.uC2.value = data[2].a.texture;
      u.uPrev.value = foamA.texture;
      if (derivs) { u.uD0.value = data[0].da!.texture; u.uD1.value = data[1].da!.texture; }
      u.uChopK.value = chop;
      u.uKeep.value = resetFoam ? 0 : Math.exp(-dt / life);
      resetFoam = false;
      u.uFold.value = fold;
      u.uFoldW.value = width;
      renderer.setRenderTarget(foamB);
      renderer.render(scene, cam);
      [foamA, foamB] = [foamB, foamA];
      renderer.setRenderTarget(keep);
    },
    dispose,
  };
}
