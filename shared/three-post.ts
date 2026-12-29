// Shared three.js post: bloom with lens dirt, film grade, depth of field.
// The maths is Railgun's post, as Observatory trimmed it.
// Observatory is the reference toy.
// Plan: docs/plans/ts-shared-fx.md, Track A item 1.
// The three.js classes pass in, so this module imports no library.
//
// Use:
//   import * as THREE from 'three';
//   import '../shared/flashguard-three.js';
//   import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
//   composer.addPass(bloomPass(THREE, UnrealBloomPass, { strength, radius, threshold, renderer }));
// Import flashguard-three.js before the first bloomPass().
import type { CanvasTexture, IUniform, PerspectiveCamera, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import type { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { quality } from './stim.js';
import { THREEPOST_FX } from './threepost-fx.js';

type Three = typeof import('three');

/* ---------- defaults ---------- */

// three-post-tsl.ts imports these, so both renderers share one value.
export const BLOOM_DEFAULTS = { dirt: THREEPOST_FX.defaults.dirt, knee: 5, halation: true };
export const GRADE_DEFAULTS = { cell: 1, con: 0.24, sat: 1.06, bri: 0.78 };
export const BOKEH_DEFAULTS = { max: 0.045, samples: 110, blades: 0, punch: 4 };

/* ---------- lens dirt ---------- */

/** The three.js classes that lensDirt() needs. Pass the three.js namespace. */
export type DirtThree = Pick<Three, 'CanvasTexture' | 'NoColorSpace'>;

// A seeded generator keeps the lens dirt the same on every load.
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lens dirt on a 512 x 320 canvas: smudges, specks, a few hairs. */
export function lensDirt(three: DirtThree, seed = 7): CanvasTexture {
  const rnd = rng(seed);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 512; c.height = 320;
  // Without a 2D context the dirt stays blank.
  if (x) {
    x.fillStyle = '#000'; x.fillRect(0, 0, 512, 320);
    for (let i = 0; i < 46; i++) {
      const px = rnd() * 512, py = rnd() * 320, r = 12 + rnd() * 60, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(255,255,255,${0.04 + rnd() * 0.12})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.35})`; x.beginPath(); x.arc(rnd() * 512, rnd() * 320, 0.4 + rnd() * 1.4, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) { x.beginPath(); const sx = rnd() * 512, sy = rnd() * 320; x.moveTo(sx, sy); x.bezierCurveTo(sx + 40 * rnd(), sy + 30 * rnd(), sx + 60 * rnd(), sy - 20 * rnd(), sx + 90 * rnd(), sy + 10 * rnd()); x.stroke(); }
  }
  const t = new three.CanvasTexture(c);
  t.colorSpace = three.NoColorSpace;
  return t;
}

/* ---------- bloom ---------- */

/** The three.js classes that bloomPass() needs. Pass the three.js namespace. */
export type BloomThree = Pick<Three, 'Vector2'> & DirtThree;

/** three types the high pass uniforms as a bare object. */
export type Bloom = UnrealBloomPass & { highPassUniforms: { smoothWidth: IUniform<number> } };

export interface BloomOptions {
  strength: number;
  radius: number;
  threshold: number;
  /** Its pixel ratio sets the phone rule: half size below 640 CSS px. */
  renderer: Pick<WebGLRenderer, 'getPixelRatio'>;
  /** Per-toy override: lens dirt strength. Default 1.6; 0 turns it off. */
  dirt?: number;
  /** Per-toy override: warm red on the widest layers. Default true. */
  halation?: boolean;
  /** Per-toy override: the knee's width above the threshold. Default 5. */
  knee?: number;
}

// The blur radii of three 0.170, in texels.
const LAYER_RADII = [3, 5, 7, 9, 11];

/** Gives each blur layer a round falloff: a sigma of radius / 2.5. */
function roundLayers(bloom: UnrealBloomPass): void {
  bloom.separableBlurMaterials.forEach((m, layer) => {
    const r = LAYER_RADII[layer], sg = r / 2.5;
    const w = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
    // three 0.170 reads one texel per tap and divides by the sum itself.
    if (m.uniforms.gaussianCoefficients) { m.uniforms.gaussianCoefficients.value = w; return; }
    // r187 reads two texels per tap and wants weights that sum to 1.
    const sum = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0);
    m.uniforms.centerWeight.value = w[0] / sum;
    const pairs = Number(m.defines.KERNEL_PAIRS);
    const at = (i: number) => w[i] ?? 0;
    // Pairs past the radius weigh nothing.
    const both = Array.from({ length: pairs }, (_, k) => at(2 * k + 1) + at(2 * k + 2));
    m.uniforms.gaussianWeights.value = both.map(b => b / sum);
    m.uniforms.gaussianOffsets.value = both.map((b, k) => 2 * k + 1 + (b ? at(2 * k + 2) / b : 0));
  });
}

/**
 * UnrealBloomPass on a float target, with Railgun's look.
 * Soft knee, round Gaussian layers, B-spline upsample, lens dirt, warm halation.
 * Size: full on High, 0.7 on Standard, half on phones.
 * The pass's dispose also frees the lens dirt.
 */
export function bloomPass(three: BloomThree, Unreal: typeof UnrealBloomPass, o: BloomOptions): Bloom {
  const bloom = new Unreal(new three.Vector2(256, 256), o.strength, o.radius, o.threshold) as Bloom;
  const full = bloom.setSize.bind(bloom);
  // A wide, soft knee: lit stone blooms only a trace.
  // Lamps run far past it and bloom in full.
  bloom.highPassUniforms.smoothWidth.value = o.knee ?? BLOOM_DEFAULTS.knee;
  // The composer passes device pixels.
  bloom.setSize = (w, h) => {
    const m = w / o.renderer.getPixelRatio() < 640 ? 0.5 : quality() === 'high' ? 1 : 0.7;
    full(Math.max(1, w * m), Math.max(1, h * m));
  };
  roundLayers(bloom);
  // A cubic B-spline read of each mip keeps the glow round.
  const cm = bloom.compositeMaterial;
  cm.fragmentShader = cm.fragmentShader
    .replace('void main() {', /* glsl */`vec4 bsw(float v) {
      vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n;
      float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x;
      return vec4(x, y, z, 6.0 - x - y - z) / 6.0;
    }
    vec4 bic(sampler2D t, vec2 uv) {
      vec2 ts = vec2(textureSize(t, 0)), p = uv * ts - 0.5, fp = fract(p);
      p -= fp;
      vec4 xc = bsw(fp.x), yc = bsw(fp.y);
      vec4 c = p.xxyy + vec2(-0.5, 1.5).xyxy, w = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
      vec4 o = (c + vec4(xc.yw, yc.yw) / w) / ts.xxyy;
      float sx = w.x / (w.x + w.y), sy = w.z / (w.z + w.w);
      return mix(mix(texture2D(t, o.yw), texture2D(t, o.xw), sx), mix(texture2D(t, o.yz), texture2D(t, o.xz), sx), sy);
    }
    void main() {`)
    .replace(/texture2D\(\s*blurTexture([1-5]), vUv\s*\)/g, 'bic(blurTexture$1, vUv)')
    // three 0.170 squares the strength in its blend; r187 does not.
    // The square keeps each toy's strength value true on both.
    .replace('3.0 * bloomStrength', '3.0 * bloomStrength * bloomStrength')
    // Lens dirt: smudges and specks light up where the bloom is bright.
    .replace('vec4 bsw(float v) {', 'uniform sampler2D tDirt;\n    uniform float uDirtK;\n    vec4 bsw(float v) {')
    .replace(/\}\s*$/, '  gl_FragColor.rgb *= 1.0 + uDirtK * texture2D(tDirt, vUv).rgb;\n}');
  const dirt = lensDirt(three);
  cm.uniforms.tDirt = { value: dirt };
  cm.uniforms.uDirtK = { value: o.dirt ?? BLOOM_DEFAULTS.dirt };
  cm.needsUpdate = true;
  // Halation: the widest blur levels bleed warm red, as on film.
  if (o.halation ?? BLOOM_DEFAULTS.halation) {
    bloom.bloomTintColors[3].set(1.0, 0.72, 0.55);
    bloom.bloomTintColors[4].set(1.0, 0.55, 0.38);
  }
  const free = bloom.dispose.bind(bloom);
  bloom.dispose = () => { free(); dirt.dispose(); };
  return bloom;
}

/* ---------- film grade ---------- */

/** The three.js classes that filmGrade() needs. Pass the three.js namespace. */
export type GradeThree = Pick<Three, 'Vector2' | 'Vector3'>;

/** The grade's base look: shadow tint, vignette and grain. */
export interface GradeLook { tint: [number, number, number]; vig: number; vigIn: number; grain: number }

/**
 * A linear grade before tone mapping: split tone, contrast, vignette, grain.
 * Set uRes to the frame in device pixels.
 * Step uSeed each frame to move the grain.
 */
export function filmGrade(three: GradeThree, Shader: typeof ShaderPass, { tint, vig, vigIn, grain }: GradeLook): ShaderPass {
  return new Shader({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new three.Vector2(1, 1) },
      uTint: { value: new three.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
      uSeed: { value: 0 },
      // The grain's cell in device pixels: 1 is one hash per pixel.
      uCell: { value: GRADE_DEFAULTS.cell },
      // Contrast power, saturation and brightness: Railgun's defaults.
      uCon: { value: GRADE_DEFAULTS.con }, uSat: { value: GRADE_DEFAULTS.sat }, uBri: { value: GRADE_DEFAULTS.bri },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain, uSeed, uCell, uCon, uSat, uBri;
    varying vec2 vUv;
    float h(vec2 p) {
      uvec2 q = uvec2(p);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb + uTint;
      float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(0.9, 0.97, 1.12), vec3(1.1, 1.0, 0.88), smoothstep(0.0, 0.5, sqrt(max(l0, 0.0))));
      // Contrast: shadows sink and highs lift round a mid grey.
      float lc = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-5);
      c *= pow(lc / 0.18, uCon);
      lc = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // A restrained palette: colour pulled back, shadows cool, highs warm.
      c = max(mix(vec3(lc), c, uSat), 0.0) * uBri;
      c *= mix(vec3(0.94, 0.98, 1.06), vec3(1.04, 1.0, 0.95), smoothstep(0.02, 0.6, lc));
      // A soft matte floor: the deepest blacks lift a touch.
      c += vec3(0.004, 0.0045, 0.006) * (1.0 - smoothstep(0.0, 0.05, lc));
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      // Grain: one hash per cell, strongest in the shadows.
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec2 gp = floor(gl_FragCoord.xy / uCell) + vec2(uSeed * 37.0, uSeed * 91.0);
      c *= 1.0 + (h(gp) - 0.5) * uGrain * (1.2 - 0.6 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}

/* ---------- depth of field: a gather blur from the scene's depth ---------- */
// Each pixel gathers a spiral of samples.
// A sample counts when its own blur circle reaches this pixel.
// So bright out-of-focus points spread into round discs.

/** The three.js classes that dofPass() needs. Pass the three.js namespace. */
export type DofThree = Pick<Three, 'DepthTexture' | 'HalfFloatType' | 'ShaderMaterial' | 'Vector2' | 'WebGLRenderTarget'>;

/** The post-processing classes that dofPass() needs, from three/addons/postprocessing/Pass.js. */
export interface DofAddons { Pass: typeof Pass; FullScreenQuad: typeof FullScreenQuad }

export type Dof = Pass & {
  /**
   * focus: metres from the eye.
   * aperture: the blur at infinity, a share of the frame's height.
   */
  set(focus: number, aperture: number): void;
  /** Compiles the pass's shader once, off screen, before the first use. */
  warm(r: WebGLRenderer): void;
};

// Samples in the spiral.
const DOF_N = 48;
// The largest blur circle, in pixels at a 752 px tall frame.
const DOF_MAX_R = 14;

const dofVert = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const dofFrag = /* glsl */`
  uniform sampler2D tColor, tDepth;
  uniform vec2 uRes;
  uniform float uNear, uFar, uFocus, uAperture, uMaxR;
  varying vec2 vUv;
  // The depth buffer's value to metres from the eye.
  float metres(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  // The blur circle's radius in pixels at a distance.
  // It grows with the distance from the focus plane, on both sides.
  float coc(float z) { return min(uMaxR, uAperture * uRes.y * abs(1.0 - uFocus / z)); }
  // A random turn per pixel.
  // It breaks the spiral's rings into fine noise.
  float spin(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832; }
  void main() {
    vec4 c0 = texture2D(tColor, vUv);
    float rot = spin(gl_FragCoord.xy);
    float z0 = metres(texture2D(tDepth, vUv).x);
    float r0 = coc(z0);
    vec3 acc = c0.rgb;
    float wsum = 1.0;
    for (int i = 0; i < ${DOF_N}; i++) {
      float f = (float(i) + 0.5) / float(${DOF_N});
      float r = sqrt(f) * uMaxR;
      float a = float(i) * 2.39996 + rot;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes;
      vec3 c = texture2D(tColor, uv).rgb;
      float z = metres(texture2D(tDepth, uv).x);
      // A sample behind this pixel spreads no wider than this pixel's blur.
      // So a sharp subject keeps its edge over a soft background.
      float rs = z > z0 ? min(coc(z), r0) : coc(z);
      float w = smoothstep(r - 1.0, r + 1.0, rs);
      // Bright samples weigh more, so highlights open into discs.
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      w *= 1.0 + 4.0 * max(0.0, lum - 0.8);
      acc += c * w;
      wsum += w;
    }
    gl_FragColor = vec4(acc / wsum, c0.a);
  }`;

/**
 * The depth of field pass.
 * It reads the composer's read target and its depth texture.
 * The composer's target needs a DepthTexture.
 * warm() expects that target: half float, 4 samples, a depth texture.
 */
export function dofPass(three: DofThree, addons: DofAddons, camera: PerspectiveCamera): Dof {
  const mat = new three.ShaderMaterial({
    uniforms: {
      tColor: { value: null }, tDepth: { value: null },
      uRes: { value: new three.Vector2(1, 1) },
      uNear: { value: camera.near }, uFar: { value: camera.far },
      uFocus: { value: 10 }, uAperture: { value: 0.01 }, uMaxR: { value: DOF_MAX_R },
    },
    vertexShader: dofVert,
    fragmentShader: dofFrag,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new addons.FullScreenQuad(mat);
  const U = mat.uniforms;

  class DofPass extends addons.Pass {
    set(focus: number, aperture: number): void {
      U.uFocus.value = focus;
      U.uAperture.value = aperture;
    }
    setSize(w: number, h: number): void {
      U.uRes.value.set(w, h);
      // The largest circle keeps its share of the frame's height.
      U.uMaxR.value = DOF_MAX_R * h / 752;
    }
    render(r: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget): void {
      U.tColor.value = read.texture;
      U.tDepth.value = read.depthTexture;
      U.uNear.value = camera.near;
      U.uFar.value = camera.far;
      r.setRenderTarget(this.renderToScreen ? null : write);
      quad.render(r);
    }
    warm(r: WebGLRenderer): void {
      // The GPU builds its draw state per target format.
      const rt = new three.WebGLRenderTarget(1, 1, { type: three.HalfFloatType, samples: 4, depthTexture: new three.DepthTexture(1, 1) });
      r.setRenderTarget(rt);
      quad.render(r);
      r.setRenderTarget(null);
      rt.depthTexture?.dispose();
      rt.dispose();
    }
    dispose(): void {
      mat.dispose();
      quad.dispose();
    }
  }
  return new DofPass();
}

/* ---------- bokeh: round, clean discs without noise ---------- */
// The frame halves, each texel with its signed blur circle.
// A coarse map keeps the largest circle near each tile.
// Each texel gathers a sunflower of samples; mips fill the gaps.
// No random turn, so the blur carries no grain.

/** The three.js classes that bokehPass() needs. Pass the three.js namespace. */
export type BokehThree = DofThree & Pick<Three, 'LinearMipmapLinearFilter' | 'NearestFilter'>;

export type Bokeh = Pass & {
  /** focus: metres from the eye. aperture: the blur at infinity, a share of the frame's height. */
  set(focus: number, aperture: number): void;
  /** blades: 0 is a round opening, 5 to 9 a polygon. punch: how far highlights open. */
  look(blades: number, punch: number): void;
};

export interface BokehOptions {
  /** The largest circle's radius, a share of the frame's height. Default 0.045. */
  max?: number;
  /** Samples per texel of the half frame. Default 110. */
  samples?: number;
}

/**
 * Depth of field with real discs: it reads the composer's read target and its depth texture.
 * Costs about the same as dofPass: more samples, on a quarter of the pixels.
 */
export function bokehPass(three: BokehThree, addons: DofAddons, camera: PerspectiveCamera, { max = BOKEH_DEFAULTS.max, samples = BOKEH_DEFAULTS.samples }: BokehOptions = {}): Bokeh {
  const N = Math.round(samples);
  const uni = {
    tColor: { value: null } as IUniform, tDepth: { value: null } as IUniform, tHalf: { value: null } as IUniform, tTile: { value: null } as IUniform, tBlur: { value: null } as IUniform,
    uRes: { value: new three.Vector2(1, 1) }, uHalf: { value: new three.Vector2(1, 1) }, uTile: { value: new three.Vector2(1, 1) },
    uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 10 }, uAperture: { value: 0.01 }, uMaxR: { value: 14 },
    uBlades: { value: BOKEH_DEFAULTS.blades }, uPunch: { value: BOKEH_DEFAULTS.punch },
  };
  const head = /* glsl */`
  uniform sampler2D tColor, tDepth, tHalf, tTile, tBlur;
  uniform vec2 uRes, uHalf, uTile;
  uniform float uNear, uFar, uFocus, uAperture, uMaxR, uBlades, uPunch;
  varying vec2 vUv;
  // The signed circle in full pixels: negative in front of the focus.
  float coc(float d) {
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    return clamp(uAperture * uRes.y * (1.0 - uFocus / z), -uMaxR, uMaxR);
  }`;
  const mk = (body: string) => new three.ShaderMaterial({ uniforms: uni, vertexShader: dofVert, fragmentShader: head + body, depthTest: false, depthWrite: false });
  const halve = mk(/* glsl */`
  void main() {
    vec4 acc = vec4(0.0);
    float best = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 uv = vUv + (vec2(i & 1, i >> 1) - 0.5) / uRes;
      float c = coc(texture2D(tDepth, uv).x), w = 0.02 + abs(c);
      // A broken pixel must not spread: hold each one in range.
      acc += vec4(clamp(texture2D(tColor, uv).rgb, vec3(0.0), vec3(24.0)), 1.0) * w;
      if (abs(c) > abs(best)) best = c;
    }
    gl_FragColor = vec4(acc.rgb / acc.a, best);
  }`);
  const tile = mk(/* glsl */`
  void main() {
    float m = 0.0;
    for (int i = 0; i < 64; i++) m = max(m, abs(textureLod(tHalf, vUv + (vec2(i & 7, i >> 3) - 3.5) * 2.0 / uHalf, 0.0).a));
    gl_FragColor = vec4(m);
  }`);
  const gather = mk(/* glsl */`
  void main() {
    vec4 c0 = textureLod(tHalf, vUv, 0.0);
    float R = 0.0;
    for (int i = 0; i < 9; i++) R = max(R, texture2D(tTile, vUv + vec2(i % 3 - 1, i / 3 - 1) / uTile).r);
    if (R < 0.6) { gl_FragColor = vec4(c0.rgb, 0.0); return; }
    // The gap between two samples picks the mip that covers it.
    float gap = R * sqrt(3.14159 / float(${N})), lod = clamp(log2(max(gap * 0.6, 1.0)), 0.0, 2.5), soft = max(0.7, gap * 0.6), own = abs(c0.a);
    vec3 acc = c0.rgb;
    float sum = 1.0, front = 0.0;
    for (int i = 0; i < ${N}; i++) {
      float f = sqrt((float(i) + 0.5) / float(${N})), a = float(i) * 2.399963;
      vec2 dir = vec2(cos(a), sin(a));
      // Blades flatten the round opening into a polygon.
      if (uBlades > 2.5) { float s = 6.283185 / uBlades; f *= cos(s * 0.5) / cos(mod(a, s) - s * 0.5); }
      float r = f * R;
      vec2 uv = vUv + dir * r / uRes;
      float sc = textureLod(tHalf, uv, 0.0).a;
      vec3 c = textureLod(tHalf, uv, lod).rgb;
      // A sample behind this texel spreads no wider than its own blur.
      float as = sc > c0.a ? min(abs(sc), own) : abs(sc);
      float w = smoothstep(r - soft, r + soft, as);
      if (sc < -1.0) front += w;
      w *= 1.0 + uPunch * max(0.0, dot(c, vec3(0.2126, 0.7152, 0.0722)) - 0.6);
      acc += c * w;
      sum += w;
    }
    gl_FragColor = vec4(acc / sum, clamp(front / float(${N}) * 2.0, 0.0, 1.0));
  }`);
  const mend = mk(/* glsl */`
  void main() {
    vec4 c = texture2D(tColor, vUv), b = vec4(0.0);
    // A small tent smooths the half frame on the way up.
    for (int i = 0; i < 9; i++) { vec2 o = vec2(i % 3 - 1, i / 3 - 1); b += texture2D(tBlur, vUv + o * 0.75 / uHalf) * (2.0 - abs(o.x)) * (2.0 - abs(o.y)); }
    b /= 16.0;
    float k = max(smoothstep(0.7, 2.6, abs(coc(texture2D(tDepth, vUv).x))), b.a);
    gl_FragColor = vec4(mix(c.rgb, b.rgb, k), c.a);
  }`);
  const half = new three.WebGLRenderTarget(1, 1, { type: three.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: three.LinearMipmapLinearFilter });
  const small = new three.WebGLRenderTarget(1, 1, { type: three.HalfFloatType, depthBuffer: false, minFilter: three.NearestFilter, magFilter: three.NearestFilter });
  const blur = new three.WebGLRenderTarget(1, 1, { type: three.HalfFloatType, depthBuffer: false });
  const quad = new addons.FullScreenQuad(halve);

  class BokehPass extends addons.Pass {
    set(focus: number, aperture: number): void { uni.uFocus.value = focus; uni.uAperture.value = aperture; }
    look(blades: number, punch: number): void { uni.uBlades.value = blades; uni.uPunch.value = punch; }
    setSize(w: number, h: number): void {
      const hw = Math.max(1, Math.ceil(w / 2)), hh = Math.max(1, Math.ceil(h / 2)), tw = Math.ceil(hw / 16), th = Math.ceil(hh / 16);
      uni.uRes.value.set(w, h); uni.uHalf.value.set(hw, hh); uni.uTile.value.set(tw, th);
      uni.uMaxR.value = max * h;
      half.setSize(hw, hh); blur.setSize(hw, hh); small.setSize(tw, th);
    }
    render(r: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget): void {
      uni.tColor.value = read.texture; uni.tDepth.value = read.depthTexture;
      uni.uNear.value = camera.near; uni.uFar.value = camera.far;
      const step = (m: typeof halve, to: WebGLRenderTarget | null) => { quad.material = m; r.setRenderTarget(to); quad.render(r); };
      // A pass never reads the target it writes.
      uni.tHalf.value = uni.tTile.value = uni.tBlur.value = null;
      step(halve, half); uni.tHalf.value = half.texture;
      step(tile, small); uni.tTile.value = small.texture;
      step(gather, blur); uni.tBlur.value = blur.texture;
      step(mend, this.renderToScreen ? null : write);
    }
    dispose(): void { for (const x of [halve, tile, gather, mend, half, small, blur, quad]) x.dispose(); }
  }
  return new BokehPass();
}
