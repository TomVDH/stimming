/**
 * Storm Passage's sea as a second sea engine: wave bands, rogue wave, polar clipmap, surface and sky.
 * Source: github.com/heldeneye/storm-passage (d19e7d5): src/ocean/spectrum.ts, rogue.ts, grid.ts,
 * surface.vert.glsl, surface.frag.glsl, src/atmosphere/sky.ts, sky.glsl, src/render/common.glsl and world.ts.
 *
 * MIT License. Copyright (c) 2026 Heldeneye. Credited in CREDITS.md.
 *
 * The port keeps the source's numbers. Each change from the source is marked "stimming:".
 * The vessel parts are out: hull, bow wave, wake, ship shadow, deck lamps, searchlight and encounters.
 * No lightning: uFlash stays 0.
 * The film grade of src/render/film.glsl runs at the end of each shader; the bloom and lens drops do not.
 * The spray is shared/stormspray.ts, fed this engine's own Sea.
 */
import {
  BackSide,
  BufferGeometry,
  Camera,
  ClampToEdgeWrapping,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import type { PerspectiveCamera, Texture, WebGLRenderer } from 'three';
import { Spray as StormSpray, worldUniforms as sprayWorld, randomStream, smooth, TAU } from './stormspray.js';
import { sprayMask } from './spraymask.js';

/** The version of this engine on the FX lab card; a row in docs/sea-versions.md. */
export const STORMSEA_VERSION = 1;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

// ---- src/ocean/spectrum.ts ----

// Three non-commensurate, directional, deep water wave bands. The CPU and renderer
// share the same Lagrangian displacement grids, including horizontal chop.
export const N = 128;
const MASK = N - 1;
const CELLS = N * N;
const rev = new Int32Array(N);
const twiddle = new Float32Array(N * 2);
for (let i = 0; i < N; i++) {
  for (let k = 1; k < N; k <<= 1) rev[i] = rev[i] * 2 + Number(Boolean(i & k));
  twiddle[i * 2] = Math.cos((TAU * i) / N);
  twiddle[i * 2 + 1] = Math.sin((TAU * i) / N);
}

// Two complex transforms in parallel. The input is already bit reversed on
// both axes. Omit inverse normalization because the spectrum is in metres.
function inverseFFT(a: Float32Array, stride: number, step: number) {
  for (let half = 1; half < N; half *= 2) {
    const width = half * stride;
    for (let j = 0; j < half; j++) {
      const cos = twiddle[(j * N) / half];
      const sin = twiddle[(j * N) / half + 1];
      for (let block = j * stride; block < N * stride; block += width * 2) {
        for (let i = block; i < block + step * N; i += step) {
          const k = i + width;
          const r = a[k] * cos - a[k + 1] * sin;
          const q = a[k] * sin + a[k + 1] * cos;
          const u = a[k + 2] * cos - a[k + 3] * sin;
          const v = a[k + 2] * sin + a[k + 3] * cos;
          a[k] = a[i] - r;
          a[k + 1] = a[i + 1] - q;
          a[k + 2] = a[i + 2] - u;
          a[k + 3] = a[i + 3] - v;
          a[i] += r;
          a[i + 1] += q;
          a[i + 2] += u;
          a[i + 3] += v;
        }
      }
    }
  }
}

type Band = {
  span: number;
  minLength: number;
  maxLength: number;
  rms: number;
  chop: number;
  breaking: number;
  life: number;
  peak: number;
  seed: number;
};

// The variance is integrated explicitly, then normalized to the desired
// significant wave height. The 1/k Jacobian converts polar density to a grid.
function modesFor(band: Band) {
  const rand = randomStream(band.seed);
  const waves: number[] = [];
  const { span, minLength, maxLength, rms, chop, peak } = band;
  const dk = TAU / span;
  const wp = Math.sqrt((9.81 * TAU) / peak);
  const directional = (x: number, z: number) => {
    const along = Math.max(0, z * 0.935 - x * 0.355);
    const cross = Math.max(0, z * 0.46 + x * 0.888);
    return along ** (span > 100 ? 6 : 3.7) + 0.23 * cross ** 5 + 0.012;
  };
  let variance = 0;
  for (let j = 0; j < N / 2; j++) {
    for (let i = j ? -N / 2 + 1 : 1; i < N / 2; i++) {
      const k = Math.hypot(i, j) * dk;
      const wavelength = TAU / k;
      if (wavelength < minLength || wavelength > maxLength) continue;
      const omega = Math.sqrt(9.81 * k);
      const sigma = omega <= wp ? 0.07 : 0.09;
      const r = Math.exp(-0.5 * ((omega - wp) / (sigma * wp)) ** 2);
      const spectrum = omega ** -5 * Math.exp(-1.25 * (wp / omega) ** 4) * 3.2 ** r;
      const weight =
        ((spectrum * 0.5 * omega) / (k * k)) *
        smooth(minLength, minLength * 1.38, wavelength) *
        (1 - smooth(maxLength * 0.76, maxLength, wavelength));
      const x = (i * dk) / k;
      const z = (j * dk) / k;
      const ap = Math.sqrt(-Math.log(1 - rand()) * weight * directional(x, z));
      const an = Math.sqrt(-Math.log(1 - rand()) * weight * directional(-x, -z));
      const p = rand() * TAU;
      const n = rand() * TAU;
      variance += 2 * (ap * ap + an * an);
      waves.push(
        (rev[i & MASK] + rev[j] * N) * 4,
        (rev[-i & MASK] + rev[-j & MASK] * N) * 4,
        omega,
        x * chop,
        z * chop,
        k * chop,
        ap * Math.cos(p),
        ap * Math.sin(p),
        an * Math.cos(n),
        an * Math.sin(n),
      );
    }
  }
  const scale = rms / Math.sqrt(variance);
  for (let w = 0; w < waves.length; w += 10) {
    for (let c = 6; c < 10; c++) waves[w + c] *= scale;
  }
  return Float32Array.from(waves);
}

export class WaveBand {
  readonly band: Band;
  readonly data = new Float32Array(CELLS * 4);
  readonly white = new Float32Array(CELLS);
  private readonly modes: Float32Array;
  private readonly weights = new Float64Array(8);
  constructor(band: Band) {
    this.band = band;
    this.modes = modesFor(band);
  }

  update(time: number, dt: number, scale: number) {
    const m = this.modes;
    const a = this.data;
    a.fill(0);
    for (let q = 0; q < m.length; q += 10) {
      const p = m[q];
      const n = m[q + 1];
      const angle = time * m[q + 2];
      const c = Math.cos(angle) * scale;
      const s = Math.sin(angle) * scale;
      // H(k,t) = h0(k)e^-iwt + conj(h0(-k))e^iwt.
      const hr = (m[q + 6] + m[q + 8]) * c + (m[q + 7] + m[q + 9]) * s;
      const hi = (m[q + 7] - m[q + 9]) * c + (m[q + 8] - m[q + 6]) * s;
      const x = m[q + 3];
      const z = m[q + 4];
      const compress = m[q + 5];
      // Pack H + i Dx and Dz + i C, where C = -div(D). Each is Hermitian
      // before packing, so the four spatial fields are all real-valued.
      a[p] = hr * (1 - x);
      a[p + 1] = hi * (1 - x);
      a[n] = hr * (1 + x);
      a[n + 1] = -hi * (1 + x);
      a[p + 2] = -hi * (z + compress);
      a[p + 3] = hr * (z + compress);
      a[n + 2] = -hi * (z - compress);
      a[n + 3] = -hr * (z - compress);
    }
    inverseFFT(a, 4, N * 4);
    inverseFFT(a, N * 4, 4);
    const decay = Math.exp(-dt / this.band.life);
    const threshold = this.band.breaking;
    for (let i = 0; i < CELLS; i++) {
      const k = i * 4 + 3;
      const live = clamp((a[k] - threshold) * 3.6, 0, 1);
      this.white[i] = Math.max(this.white[i] * decay, live);
      a[k] = this.white[i];
    }
  }

  // Invert the horizontal displacement to sample a fixed world point, even
  // on a steep wave face. Each step re-evaluates bilinear interpolation.
  height(x: number, z: number, iterations = 2) {
    const scale = N / this.band.span;
    const a = this.data;
    const x0 = x * scale,
      z0 = z * scale;
    let u = x0,
      v = z0;
    for (let i = 0; ; i++) {
      const ix = Math.floor(u),
        iz = Math.floor(v);
      const fx = u - ix,
        fz = v - iz;
      const x1 = (ix & MASK) * 4,
        x2 = ((ix + 1) & MASK) * 4;
      const z1 = (iz & MASK) * N * 4,
        z2 = ((iz + 1) & MASK) * N * 4;
      const p = z1 + x1,
        q = z1 + x2,
        r = z2 + x1,
        s = z2 + x2;
      const w = (1 - fx) * (1 - fz),
        b = fx * (1 - fz);
      const c = (1 - fx) * fz,
        d = fx * fz;
      if (i === iterations) return a[p] * w + a[q] * b + a[r] * c + a[s] * d;
      u = x0 - scale * (a[p + 1] * w + a[q + 1] * b + a[r + 1] * c + a[s + 1] * d);
      v = z0 - scale * (a[p + 2] * w + a[q + 2] * b + a[r + 2] * c + a[s + 2] * d);
    }
  }

  // Same cubic basis as swell() in the surface vertex shader. Evaluate the
  // horizontal channels first to recover the point's material coordinates.
  smoothHeight(x: number, z: number, iterations = 3) {
    const scale = N / this.band.span;
    const x0 = x * scale,
      z0 = z * scale;
    const a = this.data,
      weights = this.weights;
    let u = x0,
      v = z0;
    for (let i = 0; ; i++) {
      const ix = Math.floor(u),
        iz = Math.floor(v);
      cubicBasis(u - ix, weights, 0);
      cubicBasis(v - iz, weights, 4);
      let dx = 0,
        dz = 0,
        h = 0;
      for (let j = 0; j < 4; j++) {
        const row = ((iz + j - 1) & MASK) * N;
        const wz = weights[4 + j];
        for (let k = 0; k < 4; k++) {
          const p = (row + ((ix + k - 1) & MASK)) * 4;
          const w = wz * weights[k];
          if (i === iterations) h += w * a[p];
          else {
            dx += w * a[p + 1];
            dz += w * a[p + 2];
          }
        }
      }
      if (i === iterations) return h;
      u = x0 - scale * dx;
      v = z0 - scale * dz;
    }
  }
}

function cubicBasis(t: number, out: Float64Array, offset: number) {
  const s = 1 - t;
  out[offset] = (s * s * s) / 6;
  out[offset + 1] = (4 - 6 * t * t + 3 * t * t * t) / 6;
  out[offset + 2] = (4 - 6 * s * s + 3 * s * s * s) / 6;
  out[offset + 3] = (t * t * t) / 6;
}

// ---- src/ocean/rogue.ts ----

// The nearest front in a long, travelling train of exceptional swells.
export class RogueWave {
  x = 0;
  z = 0;
  nx = 0;
  nz = -1;
  distance = 0;
  amplitude = 0;
  phase = 0;
  private spacing = 6350;
  private seed = 0;
  private leading = 0;
  private current = NaN;
  private peak = 0;
  private offset = 0;

  setWeather(seed: number) {
    const rand = randomStream(seed);
    const angle = rand() * TAU;
    this.nx = Math.sin(angle);
    this.nz = -Math.cos(angle);
    this.x = rand() * 800 - 400;
    this.z = rand() * 800 - 400;
    this.spacing = 4800 + rand() * 3450;
    this.leading = this.spacing * (0.24 + 0.52 * rand());
    this.seed = seed;
    this.current = NaN;
  }

  update(t: number, x: number, z: number) {
    const along = (x - this.x) * this.nx + (z - this.z) * this.nz;
    const leading = this.leading - 29 * t;
    const id = Math.round((along - leading) / this.spacing);
    if (id !== this.current) {
      const rand = randomStream(this.seed ^ Math.imul(id, 0x51d7348d));
      this.peak = 121 + 23 * rand();
      // Irregular spacing between packets, bounded so the nearest one only
      // changes when both are beyond the visible range.
      this.offset = this.spacing * (rand() - 0.5) * 0.28;
      this.current = id;
    }
    this.distance = leading + id * this.spacing + this.offset;
    this.phase = t * 0.41;
    const d = along - this.distance;
    // Distant packets are lost in the storm haze. At sailing distance the
    // profile is identical for every observer and independent of the camera.
    this.amplitude = this.peak * (1 - smooth(710, 1220, Math.abs(d)));
    return 0.13 * (1 - smooth(175, 550, Math.abs(d))) + 0.87 * Math.exp(-((d + 31) ** 2) / 15600);
  }

  bend(s: number) {
    return 12 * Math.sin(0.018 * s + this.phase * 0.4) + 3.6 * Math.sin(0.063 * s - this.phase);
  }

  // Vertical speed of the travelling face, inherited by the thrown spray.
  velocity(x: number, z: number) {
    if (!this.amplitude) return 0;
    return (this.height(x + this.nx, z + this.nz) - this.height(x - this.nx, z - this.nz)) * 14.5;
  }

  // This profile and its slope are evaluated per vertex in the surface vertex shader.
  height(x: number, z: number) {
    if (!this.amplitude) return 0;
    const dx = x - this.x,
      dz = z - this.z;
    const s = dz * this.nx - dx * this.nz;
    const d = dx * this.nx + dz * this.nz - this.distance + this.bend(s);
    if (d < -360 || d > 570) return 0;
    const ridge =
      0.96 + 0.092 * Math.sin(s * 0.025 - this.phase * 0.55) + 0.029 * Math.sin(s * 0.088 + this.phase);
    const a = d / (d < 0 ? 78 : 136);
    const b = (d + 129) / 59;
    const c = (d - 212) / 87;
    return (
      this.amplitude * (ridge * Math.exp(-a * a) - 0.122 * Math.exp(-b * b) - 0.054 * Math.exp(-c * c))
    );
  }
}

export class Sea {
  readonly rogue = new RogueWave();
  readonly swell = new WaveBand({
    span: 318,
    minLength: 7.7,
    maxLength: 198,
    // Taller long swells need less horizontal pull per metre of height.
    // Keep the material grid invertible for both the hull and the camera.
    rms: 1.98,
    chop: 0.84,
    breaking: 0.324,
    life: 1.75,
    peak: 79,
    seed: 4185,
  });
  readonly chop = new WaveBand({
    span: 43.7,
    minLength: 1.07,
    maxLength: 10.8,
    rms: 0.132,
    chop: 1.23,
    breaking: 0.35,
    life: 0.81,
    peak: 53,
    seed: 5667,
  });
  readonly ripple = new WaveBand({
    span: 5.97,
    minLength: 0.148,
    maxLength: 1.6,
    rms: 0.015,
    chop: 1.08,
    breaking: 0.36,
    life: 0.26,
    peak: 19,
    seed: 77,
  });
  readonly bands = [this.swell, this.chop, this.ripple];
  surge = 0;

  update(t: number, dt: number) {
    // Long groups interfere on a slower period than individual breakers.
    this.surge = smooth(
      -0.83,
      0.95,
      Math.cos(t * 0.177 + 0.7) * 0.84 + Math.cos(t * 0.318 - 0.24) * 0.34,
    );
    this.swell.update(t, dt, 0.68 + this.surge * 0.73);
    this.chop.update(t, dt, 0.95 + this.surge * 0.18);
    this.ripple.update(t, dt, 0.94 + this.surge * 0.12);
  }

  height(x: number, z: number) {
    return this.swell.smoothHeight(x, z) + this.chop.height(x, z, 1) + this.rogue.height(x, z);
  }
}

// ---- src/render/common.glsl ----
// stimming: the searchlight, beam mist and hull space go with the vessel.
const COMMON = /* glsl */ `
uniform float uTime, uFlash, uStorm;
uniform vec3 uLight, uBolt;
uniform vec2 uSize;
uniform sampler2D uSky;
const vec3 whiteFlash = vec3(.69, .82, 1.);
float sat(float x) { return clamp(x, 0., 1.); }
float sq(float x) { return x*x; }
float fifth(float x) { return x*x*x*x*x; }
float glint(vec3 ray, vec3 source, float width) {
  vec3 d = ray-source;
  return exp(-dot(d,d)*width);
}
float lightPath(vec3 ray, vec3 source) {
  return max(0.,dot(normalize(ray.xz + vec2(.0001)),normalize(source.xz)));
}
vec3 mist(vec3 ray) {
  float cloud = pow(lightPath(ray,uLight), 12.);
  return vec3(.036,.06,.096) + cloud * vec3(.089,.117,.158) +
         uFlash * whiteFlash * (.054 + pow(lightPath(ray,uBolt),50.)*.189);
}
vec3 air(vec3 color, vec3 ray, float d) {
  return mix(color, mist(ray), 1.-exp(-max(0., d - 13.) * (.0026 + .001*uStorm)));
}
// stimming: the grade of src/render/film.glsl, so each shader writes display values.
// uExposure scales the light before it; 1 is the source.
uniform float uExposure;
vec3 grade(vec3 c) {
  c = max(vec3(.0),c * uExposure);
  vec3 fitted = (c*(2.51*c+.055))/(c*(2.43*c+.59)+.165);
  return pow(clamp(fitted,.0,1.),vec3(.4545));
}
`;

// ---- src/ocean/surface.vert.glsl ----
// stimming: no hull, bow wave or wake; the height adds only the rogue wave.
const SURFACE_VS = /* glsl */ `
uniform sampler2D uSw, uCh, uRi;
varying vec3 vWorld;
varying vec4 vWater;
varying vec2 vSmall;
varying float vChop, vLight;
uniform vec4 uWave, uRidge;
varying vec4 vRogue;

// Same asymmetric crest and drawdown as RogueWave.height. Differentiate
// along both axes, including the lateral curvature of the breaking lip.
float rogue(vec2 point) {
  vRogue = vec4(0.);
  if (uRidge.y <= 0.) return 0.;
  vec2 n = uWave.zw, across = vec2(-n.y,n.x);
  vec2 p = point - uWave.xy;
  float s = dot(p,across);
  float t = uRidge.z;
  vec4 a = vec4(.018*s+.4*t, .063*s-t, .025*s-.55*t, .088*s+t);
  vec4 f = sin(a), g = cos(a);
  float d = dot(p,n) - uRidge.x + 12.*f.x + 3.6*f.y;
  float bend = .216*g.x + .2268*g.y;
  float ridge = .96 + .092*f.z + .029*f.w;
  float width = d<0. ? 78. : 136.;
  vec3 pos = vec3(d,d+129.,d-212.);
  vec3 inv = 1./vec3(width,59.,87.);
  vec3 w = exp(-pos*pos*inv*inv) * uRidge.y;
  vec3 terms = w * vec3(ridge,-.122,-.054);
  float slope = -2.*dot(terms,pos*inv*inv);
  float crossSlope = slope*bend + w.x*(.0023*g.z+.002552*g.w);
  vRogue = vec4(-n*slope-across*crossSlope, terms.x, d);
  return dot(terms,vec3(1.));
}

vec3 displace(sampler2D field, vec2 uv, int channel) {
  vec3 d = texture2D(field, uv + .5/128.).grb;
  #ifdef ENCODED
  d = (d - .5) * SCALES[channel];
  #endif
  return d;
}

// The swell grid is coarse enough that plain bilinear interpolation creates
// visible creases at cell boundaries. Reconstruct a cubic B-spline with four
// hardware-filtered taps, keeping the slope continuous across the crown.
vec3 swell(vec2 uv) {
  vec2 grid = uv*128.;
  vec2 t = fract(grid), s=1.-t;
  vec2 a = s*s*s/6., d = t*t*t/6.;
  vec2 b = (4.-6.*t*t+3.*t*t*t)/6.;
  vec2 w = a+b;
  vec2 first = (floor(grid)-a/w+.5)/128.;
  vec2 last = (floor(grid)+d/(1.-w)+1.5)/128.;
  vec3 lo = mix(texture2D(uSw,vec2(last.x,first.y)).grb,texture2D(uSw,first).grb,w.x);
  vec3 hi = mix(texture2D(uSw,last).grb,texture2D(uSw,vec2(first.x,last.y)).grb,w.x);
  vec3 v = mix(hi,lo,w.y);
  #ifdef ENCODED
  v = (v-.5)*SCALES.x;
  #endif
  return v;
}
void main() {
  vec2 right = normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));
  vec2 p = cameraPosition.xz + mat2(right, vec2(-right.y,right.x)) * position.xz;
  float dist = length(position.xz);
  vec3 large = swell(p / SPAN0);
  vec2 q = p + large.xz;
  vec3 chop = displace(uCh, q / SPAN1, 1) * (1.-smoothstep(68.,270.,dist));
  vec2 fine = q + chop.xz;
  vec3 rip = displace(uRi, fine / SPAN2, 2) * (1.-smoothstep(5.,33.,dist));
  vec3 world = vec3(p.x,0.,p.y) + large + chop + rip;
  world.y += rogue(world.xz);
  // Test the path towards the break in the clouds. A low grazing light
  // leaves neighbouring troughs in the shadow of the taller swells.
  vec2 ray = normalize(uLight.xz);
  vec2 bias = vec2(.5/128.);
  float h1=texture2D(uSw,(p+ray*4.2)/SPAN0+bias).r;
  float h2=texture2D(uSw,(p+ray*10.5)/SPAN0+bias).r;
  float h3=texture2D(uSw,(p+ray*21.)/SPAN0+bias).r;
  #ifdef ENCODED
  h1=(h1-.5)*SCALES.x;
  h2=(h2-.5)*SCALES.x;
  h3=(h3-.5)*SCALES.x;
  #endif
  float occluder=max(max(h1-.835,h2-2.11),h3-4.28);
  vLight=smoothstep(-1.73,.84,world.y-occluder);
  vWorld = world;
  vWater = vec4(p,q);
  vSmall = fine;
  vChop = chop.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}`;

// ---- src/ocean/surface.frag.glsl ----
// stimming: no wake, churn, ship shadow, encounters or ship lamps; the grade at the end.
const SURFACE_FS = /* glsl */ `
uniform sampler2D uN0, uN1, uN2, uFoam;
varying vec3 vWorld;
varying vec4 vWater;
varying vec2 vSmall;
varying float vChop, vLight;
uniform vec4 uWave, uRidge;
varying vec4 vRogue;

vec3 reflectedSky(vec3 r) {
  float t = max(.0, r.y);
  float h = smoothstep(-.16,.13,r.y);
  float s = lightPath(r,uLight);
  vec2 reflectedUV = vec2(.64+.19*r.x+.13*r.z,.13+t*.84);
  float pattern = textureLod(uSky,reflectedUV,3.5).g;
  float front = pow(s,18.);
  float bolt = pow(lightPath(r,uBolt), 60.);
  vec3 base = vec3(.026,.052,.094) + vec3(.139,.179,.228)*exp(-t*6.);
  base += vec3(.24,.32,.44)*front*exp(-abs(t-.18)*3.4);
  base += vec3(.44,.58,.74)*glint(r,uLight,58.);
  base += whiteFlash * uFlash * (.094 + bolt * .74 + glint(r,uBolt,126.)*2.1);
  // The lower hemisphere reflects the surrounding water and distant foam.
  // Keep its blue bounce in grazing reflections between overlapping swells.
  vec3 bounce = vec3(.0085,.025,.039) + vec3(.024,.031,.041)*front;
  return mix(bounce * (1.+uFlash*.8),base,h) * (.59 + pattern*.91);
}
void main() {
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 eye = toEye / dist;
  // At a silhouette, one pixel may straddle two surfaces metres apart.
  // A geometric derivative there can erase an entire wave band in one row
  // of pixels. Limit the sample footprint in metres before selecting mips.
  float px = dist / uSize.y;
  float area = max(length(dFdx(vWater.xy)),length(dFdy(vWater.xy)));
  float mip = log2(128. * clamp(area,.85*px,5.1*px));
  vec4 w0 = textureLod(uN0,vWater.xy/SPAN0 + .5/128.,mip-log2(SPAN0));
  vec4 w1 = textureLod(uN1,vWater.zw/SPAN1 + .5/128.,mip-log2(SPAN1));
  vec4 w2 = textureLod(uN2,vSmall/SPAN2 + .5/128.,mip-log2(SPAN2));
  vec2 n0 = (w0.rg-.5)/.31;
  vec2 n1 = (w1.rg-.5)/.31;
  vec2 n2 = (w2.rg-.5)/.31;
  // Wind and rain run across the steep face as well as over the horizontal
  // water. Give the fine ripples a vertical coordinate to break up streaks.
  vec2 windUV = vSmall + vec2(.413,-.682)*vWorld.y + .24*n1;
  vec2 tiny = textureLod(uN2, windUV.yx*.675 + uTime * vec2(.077,-.032),mip-1.05).gr - .5;
  vec2 rain = textureLod(uN2, (vSmall-.54*n1)*.928 + uTime*vec2(.072,.313),mip-.66).rg - .5;
  vec2 slope = n0 + n1*(.78 + .67*w0.b) + n2*(.82+.51*w1.b) + tiny*1.48 + rain*1.04;
  // At a grazing angle the horizontal ripple map is squeezed into thin
  // stripes. Resolve the wind roughness along the height of the wave front.
  vec2 longSlope = n0 + .72*n1 + vRogue.xy;
  float facing = dot(eye,normalize(vec3(longSlope.x,1.,longSlope.y)));
  float grazing = (1.-smoothstep(.037,.314,facing)) * (1.-smoothstep(26.,65.,dist));
  vec2 wind = vec2(.116,-.064)*uTime;
  float level = log2(px*103.);
  vec2 frontFace = textureLod(uN2,vWorld.xy*.68+wind,level).rg-.5;
  vec2 sideFace = textureLod(uN2,vWorld.zy*.73-wind,level).gr-.5;
  vec2 face = mix(sideFace,frontFace,smoothstep(.23,.83,abs(eye.z)));
  slope = mix(slope,n0+n1+face*3.49,.802*grazing);
  slope += vRogue.xy;
  vec3 normal = normalize(vec3(slope.x,1.,slope.y));
  normal = normalize(normal+eye*(.27*grazing*max(0.,.174-dot(normal,eye))));
  float noV = sat(dot(normal,eye));
  vec3 refl = reflect(-eye, normal);
  float top = smoothstep(-2.8,4.3,vWorld.y);
  float curl = smoothstep(.34,.89,w0.b*.77 + w1.b*.53 + vChop*.3);
  float shadow = sat(.32 + .68*top - dot(n0,uLight.xz)*.49);
  float back = pow(sat(dot(-eye,normalize(uLight+vec3(0.,-.15,0.)))),5.);
  float sun = glint(refl,uLight,305.)*3.8 + glint(refl,uLight,1180.)*7.;
  float strike = glint(refl,uBolt,420.)*14.*uFlash;
  vec3 scatter = vec3(.0021,.009,.017) + vec3(.002,.018,.024)*top;
  scatter += vec3(.001,.071,.068) * (curl*(.39+.61*top)+.22*top) * (.47+1.5*back);
  scatter *= (.42+.69*shadow) * (1.+uFlash*(.72+2.15*curl));
  float fresnel = .023 + .92*fifth(1.-noV);
  vec3 mirror = reflectedSky(refl);
  vec3 water = mix(scatter,mirror,fresnel) + whiteFlash*(sun+strike)*(.09+fresnel);
  water *= (.49 + .58*shadow)*(.55+.45*vLight);

  // The breakup mask advects with the choppy displacement. Fine foam decays
  // faster than the long windrows left behind the large breaking fronts.
  vec2 foamUV = mix(vWater.xy,vWater.zw,.35) + n1*.174 + n2*.043 + vec2(.34,-.79)*uTime;
  vec2 streak = vec2(.87*foamUV.x+.49*foamUV.y, -.49*foamUV.x+.87*foamUV.y);
  float lace = texture2D(uFoam,streak*vec2(.046,.082)).r;
  float detail = texture2D(uFoam,vSmall.yx*.182 + n2*.063 + vec2(-.2,.08)*uTime).r;
  float spume = texture2D(uFoam,foamUV.yx*.043 - n0*.084).r;
  float network = sat(lace*1.02 + detail*.28 + spume*.19);
  float crowded = w0.b*.98+w1.b*.84+w2.b*.37+.077*detail;
  float cap = smoothstep(.914,1.12,crowded);
  float crest = smoothstep(.38,.74,w0.b) * smoothstep(.42,.86,top);
  float froth = crest * smoothstep(.05,.64,lace+.22*detail) * (.35+.65*fresnel);
  float remnant = w0.a*.78 + w1.a*.78 + w2.a*.43;
  float foam = sat((remnant + cap*.43 - .068)*(.021+1.47*network) +
                     cap*(.36+.42*detail+.3*spume) + .072*sat(spume*2.-.35)*network + froth*.76);
  float wall = smoothstep(5.,58.,vRogue.z) * (1.-smoothstep(8.,93.,vRogue.w));
  if (wall > .0001) {
    vec2 sideAxis = vec2(-uWave.w,uWave.z);
    float s = dot(vWorld.xz-uWave.xy,sideAxis);
    // Falling ropes of foam shear across the wall. Stretch in metres of
    // height so the streaks retain their length on a nearly vertical face.
    vec2 faceUV = vec2(s, vWorld.y + uTime*8.3);
    vec2 warped = faceUV + n0*1.9 + n1*.56 + vec2(1.,4.)*sin(faceUV.y*.12+s*.17);
    float streamers = texture2D(uFoam, warped * vec2(.023,.0074)).r;
    float spray = texture2D(uFoam, warped*vec2(.085,.021)+uTime*vec2(.021,.047)).r;
    float falls = texture2D(uFoam, faceUV*vec2(.007,.0025)+.27).r;
    float lip = 1.-smoothstep(1.,32.,abs(vRogue.w)+7.*n0.x-14.*falls);
    float band = smoothstep(.04,.85,falls+.42*streamers);
    float froth = smoothstep(.21,.9,streamers*.79+spray*.46+falls*.41+lip*.68);
    float crown = smoothstep(61.,123.,vRogue.z);
    vec3 depths = vec3(.001,.008,.017) + vec3(.003,.052,.066)*band;
    depths += vec3(.005,.133,.143)*crown * (.22+band+.26*spray+.37*lip);
    water = mix(water,water*.20 + depths*(1.+uFlash*.83)*(.59+.58*shadow),wall);
    foam = mix(foam,foam*.31+froth*(.19+lip*.57+.34*crown),wall);
  }
  float diffuse = sat(dot(normal,uLight)*.58+.5);
  float aeration = (.55+.47*detail+.31*lace+.34*w2.b+.15*cap);
  vec3 bubbles = vec3(.386,.521,.69) * (.12+.374*shadow+.34*diffuse) * aeration;
  bubbles *= (.61+.39*vLight);
  bubbles += whiteFlash * uFlash * (.176+diffuse*.48);
  water = mix(water,bubbles,foam*.93);
  float haze = 1.-.57*wall;
  gl_FragColor = vec4(grade(air(water,-eye,dist*haze)),1.);
}`;

// ---- src/ocean/grid.ts ----

// A horizon-reaching polar clipmap, with more azimuthal samples towards the lens.
// Its low density rear portion also covers near-vertical orbit camera angles.
function polarGrid(slices: number, rings: number) {
  const geometry = new BufferGeometry();
  const coords: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const r = 29 * t + 47 * t * t + 1420 * t ** 9;
    for (let i = 0; i <= slices; i++) {
      const u = (2 * i) / slices - 1;
      const theta = u * (1.59 + (Math.PI - 1.59) * u ** 6);
      coords.push(r * Math.sin(theta), 0, -r * Math.cos(theta));
      if (i < slices && j < rings) {
        const a = (slices + 1) * j + i,
          b = a + slices + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3));
  geometry.setIndex(indices);
  return geometry;
}

const DERIVATIVE = /* glsl */ `
uniform sampler2D field;
uniform float spacing;
void main() {
  vec2 d = vec2(1.0/128.0,0.);
  vec4 p = texture2D(field, vUv);
  vec3 dx = texture2D(field,vUv+d.xy).grb - texture2D(field,vUv-d.xy).grb;
  vec3 dz = texture2D(field,vUv+d.yx).grb - texture2D(field,vUv-d.yx).grb;
  dx *= .5/spacing;
  dz *= .5/spacing;
  dx.x += 1.;
  dz.z += 1.;
  vec3 norm = cross(dz,dx);
  float jac = norm.y;
  vec2 slope = norm.xz / max(.24, jac);
  gl_FragColor = vec4(clamp(slope * .31 + .5, 0., 1.), clamp(.94-jac*.63,0.,1.),p.a);
}`;

// From src/render/world.ts: one triangle that covers the screen.
const clipCamera = new Camera();
const screen = new BufferGeometry();
screen.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
function fullScreen(fragment: string, uniforms: ShaderMaterial['uniforms']) {
  const mesh = new Mesh(
    screen,
    new ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = position.xy * .5 + .5;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: 'varying vec2 vUv;\n' + fragment,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

function makeBand(b: WaveBand, linear: boolean, hdr: boolean) {
  const pixels = linear ? b.data : new Uint8Array(N * N * 4);
  const displacement = new DataTexture(pixels, N, N, RGBAFormat, linear ? FloatType : UnsignedByteType);
  displacement.minFilter = displacement.magFilter = LinearFilter;
  displacement.wrapS = displacement.wrapT = RepeatWrapping;
  const normals = new WebGLRenderTarget(N, N, {
    type: hdr ? HalfFloatType : UnsignedByteType,
    depthBuffer: false,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
  });
  const span = b.band.span;
  const scale = b.band.rms * 12;
  const pass = fullScreen(DERIVATIVE, {
    field: { value: displacement },
    spacing: { value: span / N / (linear ? 1 : scale) },
  });
  function upload(renderer: WebGLRenderer) {
    if (!linear) {
      const px = pixels as Uint8Array;
      for (let i = 0; i < px.length; i++) {
        const f = i % 4 === 3 ? b.data[i] : b.data[i] / scale + 0.5;
        px[i] = Math.min(255, Math.max(0, 255 * f));
      }
    }
    displacement.needsUpdate = true;
    renderer.setRenderTarget(normals);
    renderer.render(pass, clipCamera);
  }
  function dispose() {
    displacement.dispose();
    normals.dispose();
    pass.material.dispose();
  }
  return { upload, dispose, displacement, scale, normals: normals.texture, span };
}

// ---- src/atmosphere/sky.glsl ----
// stimming: no beam mist; the grade at the end.
const SKY_FS = /* glsl */ `
varying vec3 vRay;
void main() {
  vec3 d = normalize(vRay);
  float h = max(0.,d.y);
  float a = atan(d.x, -d.z);
  // Blend the overscan at the back of the sky dome. Its azimuth remains
  // fixed to the world when the boat turns.
  float b = a+.18;
  float u = fract(.737 + b * .15915494 + .146*sin(b) + .044*sin(2.*b));
  float lift = min(.95,2.38*h/(1.+1.28*h));
  vec2 p = vec2(u * .93 + .07, .022 + lift);
  vec2 gust = vec2(sin(a*6. + lift*4. + uTime*.071), sin(12.*lift + a*3. + uTime*.089));
  p += gust * vec2(.0027,.0061) + vec2(.017*sin(uTime*.1), .006*cos(uTime*.05));
  vec3 clouds = texture2D(uSky, p).rgb;
  if (u > .928) {
    clouds = mix(clouds, texture2D(uSky, p-vec2(.93,0.)).rgb, smoothstep(.928,1.,u));
  }
  // A lower, wind-driven scud layer fills the lee side of the storm.
  // Project from world directions so it takes on parallax as the lens pans.
  vec2 scudUV = vec2(.48,.53)+.237*vec2(d.x,d.z)+.058*vec2(sin(uTime*.11),cos(uTime*.118));
  scudUV.y += .195*sin(7.2*h+.32*d.z);
  vec3 scud = texture2D(uSky,scudUV).rgb;
  float lee = smoothstep(-.68,.54,d.z);
  clouds = mix(clouds,scud*.82,(.12+.39*lee)*smoothstep(.035,.159,h));
  float y = dot(clouds, vec3(.26,.55,.19));
  vec3 base = mix(clouds, vec3(y), .68) * vec3(.67,.824,1.00);
  vec3 color = base*base*(.32 + y*y*.93) + vec3(.0014,.0031,.0063);
  float opening = glint(d,uLight,28.);
  color += (.001+.045*opening)*vec3(.63,.77,1.);
  // The opposite horizon has no direct skylight. Expose the lower cloud
  // banks separately and let wind shear their rain curtains into the mist.
  float away = 1.-smoothstep(.16,.88,dot(d,uLight));
  vec2 bankUV = vec2(.547+.19*d.x-.227*d.z,.104+lift);
  bankUV += .047*vec2(sin(.074*uTime+a*2.+lift*5.),sin(a*6.+uTime*.052));
  float cloud = texture2D(uSky,bankUV).g;
  float billow = smoothstep(.088,.463,cloud*.79+scud.b*.21);
  float curtain = texture2D(uSky,vec2(.51+.37*sin(a+.59+.009*uTime)+.12*h,.042+.212*lift)).g;
  float downpour = smoothstep(.078,.252,curtain)*exp(-34.*sq(h-.06));
  color += vec3(.028,.042,.067)*away*billow*(.69+.31*scud.b);
  color += vec3(.01,.017,.022)*downpour*(.36+.64*away);
  float source = glint(d,uBolt,34.);
  float core = glint(d,uBolt,992.);
  color += whiteFlash * uFlash * ((.024+source*.43) * (.108+1.06*y) + .71*core);
  color = mix(mist(d), color, smoothstep(-.042,.111+.036*away,d.y+.019*(downpour-.5)));
  gl_FragColor = vec4(grade(color),1.);
}`;

// ---- the engine ----

/** Settings the host may change; each is optional. */
export interface StormSeaSettings {
  /** The rogue wave train: fronts about 130 m tall, every 5 to 8 km. On in the source. */
  rogue?: boolean;
  /** Spray off the breaking crests and the rogue's crest. */
  spray?: boolean;
  /** Scales the light before the grade; 1 is the source. */
  exposure?: number;
}

export interface StormSea {
  /** The sea, the sky dome and the spray; add it to the scene. */
  group: Group;
  /** The wave bands and the rogue wave, as the spray and a host read them. */
  sea: Sea;
  /** Sea time in seconds. */
  readonly time: number;
  /** The water's height at a world point, in metres. */
  heightAt(x: number, z: number): number;
  /** Runs the sea for dt seconds and uploads its maps. Call it before the render; dt 0 draws a still frame. */
  step(dt: number, camera: PerspectiveCamera): void;
  set(s: StormSeaSettings): void;
  dispose(): void;
}

// Sea time at the start, as the source enters the scene already under way.
const START = 2.3;

/** Builds Storm Passage's sea for a three.js WebGLRenderer. */
export function createStormSea(renderer: WebGLRenderer): StormSea {
  const sea = new Sea();
  sea.rogue.setWeather(randomStream(0x243f6a88)() * 0x100000000);
  const linear = renderer.extensions.has('OES_texture_float_linear');
  const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const bands = sea.bands.map((b) => makeBand(b, linear, hdr));
  const [a, b, c] = bands;

  // The maps load on their own; the sea draws without them until they come.
  const loader = new TextureLoader();
  const sky = loader.load(new URL('./tex/sky.jpg', import.meta.url).href);
  sky.wrapS = sky.wrapT = ClampToEdgeWrapping;
  const foam = loader.load(new URL('./tex/foam.jpg', import.meta.url).href);
  foam.wrapS = foam.wrapT = RepeatWrapping;
  foam.anisotropy = 4;

  const world = {
    uTime: { value: START },
    uFlash: { value: 0 },
    uStorm: { value: 0 },
    uLight: { value: new Vector3(-0.18, 0.21, -1).normalize() },
    uBolt: { value: new Vector3() },
    uSize: { value: new Vector2(1, 1) },
    uSky: { value: sky as Texture },
    uExposure: { value: 1 },
  };
  const surface = new ShaderMaterial({
    uniforms: {
      ...world,
      uSw: { value: a.displacement },
      uCh: { value: b.displacement },
      uRi: { value: c.displacement },
      uN0: { value: a.normals },
      uN1: { value: b.normals },
      uN2: { value: c.normals },
      uFoam: { value: foam },
      uWave: { value: new Vector4() },
      uRidge: { value: new Vector4() },
    },
    defines: {
      SPAN0: a.span.toFixed(5),
      SPAN1: b.span.toFixed(5),
      SPAN2: c.span.toFixed(5),
      ...(linear ? {} : { ENCODED: 1, SCALES: `vec3(${a.scale},${b.scale},${c.scale})` }),
    },
    vertexShader: COMMON + SURFACE_VS,
    fragmentShader: COMMON + SURFACE_FS,
  });
  const mesh = new Mesh(polarGrid(512, 320), surface);
  mesh.frustumCulled = false;

  // src/atmosphere/sky.ts: a dome that turns with the view but never moves.
  const dome = new Mesh(
    new SphereGeometry(50, 32, 16),
    new ShaderMaterial({
      uniforms: world,
      side: BackSide,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      varying vec3 vRay;
      void main() {
        vRay = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }`,
      fragmentShader: COMMON + SKY_FS,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;

  // The spray reads this Sea in the source's own frame: no turn.
  const sprayU = sprayWorld(sprayMask().spray.tex);
  sprayU.uLight.value.copy(world.uLight.value);
  const spray = new StormSpray(sprayU, false);

  const group = new Group();
  group.add(dome, mesh, spray.group);

  let t = START, sprayOn = true, rogueOn = true, warm = false;
  const eye = new Vector3();

  function upload() {
    const r = sea.rogue;
    surface.uniforms.uWave.value.set(r.x, r.z, r.nx, r.nz);
    surface.uniforms.uRidge.value.set(r.distance, r.amplitude, r.phase, 0);
    const keep = renderer.getRenderTarget();
    for (const band of bands) band.upload(renderer);
    renderer.setRenderTarget(keep);
  }
  function rogueAt(x: number, z: number) {
    if (rogueOn) sea.rogue.update(t - START, x, z);
    else sea.rogue.amplitude = 0;
  }

  return {
    group,
    sea,
    get time() { return t; },
    heightAt: (x, z) => sea.height(x, z),
    step(dt, camera) {
      eye.copy(camera.position);
      renderer.getDrawingBufferSize(world.uSize.value);
      // The source runs the sea through the preceding trough, so whitecaps and spray are under way.
      if (!warm) {
        warm = true;
        for (let i = 6; i > 0; i--) sea.update(START - 0.6 - i * 0.18, 0.18);
        for (let i = 11; i >= 0; i--) {
          const s = START - i * 0.05;
          sea.update(s, 0.05);
          if (sprayOn) { sprayU.uTime.value = s; spray.update(sea, eye, s, 0.05); }
        }
      }
      t += dt;
      world.uTime.value = t;
      sprayU.uTime.value = t;
      sprayU.uSize.value.copy(world.uSize.value);
      rogueAt(eye.x, eye.z);
      if (dt > 0) sea.update(t, dt);
      world.uStorm.value = sea.surge;
      upload();
      spray.group.visible = sprayOn;
      if (sprayOn && dt > 0) spray.update(sea, eye, t, dt);
    },
    set(s) {
      if (s.spray != null && s.spray !== sprayOn) { sprayOn = s.spray; if (!sprayOn) spray.resetSurface(); }
      if (s.rogue != null && s.rogue !== rogueOn) { rogueOn = s.rogue; spray.resetSurface(); }
      if (s.exposure != null) world.uExposure.value = s.exposure;
    },
    dispose() {
      for (const band of bands) band.dispose();
      mesh.geometry.dispose();
      surface.dispose();
      dome.geometry.dispose();
      (dome.material as ShaderMaterial).dispose();
      sky.dispose();
      foam.dispose();
      spray.dispose();
    },
  };
}
