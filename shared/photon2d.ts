// Photon2D: light as waves on a flat GPU grid, raw WebGL2.
// Plan: docs/plans/wave-mode.md. Bean: stimming-wl8s. Spike: prism/wavespike.html.
// FDTD on a Yee grid, TMz: Ez in one texture, Hx and Hy in another.
// Each wavelength runs alone; its mean intensity adds to a colour image.
// The solver owns its canvas, so three.js state stays apart.
//
// Use:
// Grid rows run top down, as on screen.
//   const wv = createPhoton2D(canvas, { width: 640, height: 400 });
//   wv.medium(mediumCanvas);                 // see the encoding below
//   wv.glass(lam => [1.33, 1.52]);           // n per glass id for a wavelength in µm
//   wv.sources([{ x, y, dx, dy, width }]);   // cells, a unit direction, a sigma in cells
//   wv.spectrum([{ um: 0.55, weight: 1 }], { white: true });
//   while (wv.step(200)) await nextFrame();  // each step call also draws the canvas
//
// Medium encoding, an RGBA canvas drawn over opaque black at grid size:
//   glass: rgb(255, 50 * id, 0); air is black.
//   conductor (a mirror): rgb(0, 0, 255).
//   absorber (a pad or a lamp body): rgb(0, 255, 0).
import { TRI_VS, program, uniforms, target, free, bind, tri } from './gl.js';
import type { Prog, Target } from './gl.js';

export interface Photon2DOptions {
  width: number;
  height: number;
}
/** Live tuning. Changes apply at the next restart. */
export interface Photon2DParams {
  /** Grid cells per wavelength in air at 0.55 µm. Default 8. */
  cellsPerWave: number;
  /** Steps that average the intensity, per wavelength. Default 240. */
  average: number;
  /** Warm-up length as a share of the grid's width plus height, in cells. Default 1.75. */
  warm: number;
  /** Sponge width at each edge in cells. Default 48. */
  sponge: number;
  /** Exposure of the colour image. Default 1.6. */
  exposure: number;
  /** Strength of the moving wave field while a wavelength runs. Default 0.6. */
  live: number;
}
export const PHOTON2D_DEFAULTS: Photon2DParams = { cellsPerWave: 8, average: 240, warm: 1.75, sponge: 48, exposure: 1.6, live: 0.6 };

export interface WaveSource {
  /** The middle of the source line, in cells. */
  x: number;
  y: number;
  /** The unit direction of the beam. */
  dx: number;
  dy: number;
  /** The beam's Gaussian sigma across, in cells. */
  width: number;
  /** Default 1. */
  amp?: number;
}
export interface WaveLine {
  /** Wavelength in µm. */
  um: number;
  weight: number;
}
export interface Photon2D {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly params: Photon2DParams;
  /** 0 to 1 across all wavelengths. */
  readonly progress: number;
  readonly settled: boolean;
  medium(src: TexImageSource): void;
  glass(nOf: (um: number) => number[]): void;
  sources(list: WaveSource[]): void;
  spectrum(lines: WaveLine[], opts?: { white?: boolean }): void;
  /** Clears the image and runs every wavelength again. */
  restart(): void;
  /** Runs up to n steps and draws the canvas. False once settled. */
  step(n: number): boolean;
  dispose(): void;
}

const MAXG = 8, MAXS = 4, C = 0.5;

const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv;
uniform sampler2D uE, uH, uM;
uniform float uN[${MAXG}], uSponge;
uniform vec2 uSize;
out vec4 o;
float E(ivec2 p) { return texelFetch(uE, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).r; }
vec2 H(ivec2 p) { return texelFetch(uH, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).rg; }
// The sponge damps waves near the edges and in absorbers.
float damp(vec2 p, vec4 m) {
  float d = min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y)), k = clamp((uSponge - d) / uSponge, 0.0, 1.0);
  float ab = m.r < 0.02 ? m.g : 0.0;
  return (1.0 - 0.06 * k * k) * (1.0 - 0.25 * ab);
}
`;
const FS_H = HEAD + `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 m = texelFetch(uM, p, 0);
  float e = E(p);
  vec2 h = H(p);
  h.x -= ${C} * (E(p + ivec2(0, 1)) - e);
  h.y += ${C} * (E(p + ivec2(1, 0)) - e);
  o = vec4(h * damp(gl_FragCoord.xy, m), 0, 1);
}`;
const FS_E = HEAD + `
uniform float uT, uW, uRamp, uAcc;
uniform vec4 uSrc[${MAXS}], uSrcW[${MAXS}];
uniform int uNS;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(uE, p, 0), m = texelFetch(uM, p, 0);
  vec2 h = H(p);
  // Coverage softens the stair steps; the green share over red gives the glass id.
  int id = m.r > 0.02 ? int(clamp(floor(m.g / m.r * 5.1 + 0.5), 0.0, ${MAXG - 1}.0)) : 0;
  float n = uN[id], eps = mix(1.0, n * n, m.r);
  float e = s.r + ${C} / eps * ((h.y - H(p - ivec2(1, 0)).y) - (h.x - H(p - ivec2(0, 1)).x));
  // Each source is two lines across its beam, a quarter wave apart.
  // Their phases cancel the backward wave, so light leaves forward only.
  float q = 1.5707963 / uW;
  for (int i = 0; i < ${MAXS}; i++) {
    if (i >= uNS) break;
    vec2 r = gl_FragCoord.xy - uSrc[i].xy, d = uSrc[i].zw;
    float al = dot(r, d), ac = dot(r, vec2(-d.y, d.x)), a2 = al - q;
    float g = uSrcW[i].y * uRamp * exp(-0.5 * ac * ac / (uSrcW[i].x * uSrcW[i].x));
    e += g * (exp(-al * al * 1.5) * sin(uW * uT) + exp(-a2 * a2 * 1.5) * sin(uW * uT - 1.5707963));
  }
  // A conductor holds the field at zero.
  e *= (1.0 - m.b) * damp(gl_FragCoord.xy, m);
  o = vec4(e, s.g + uAcc * e * e, 0, 1);
}`;
const FS_ADD = HEAD + `
uniform sampler2D uC;
uniform vec3 uRGB;
uniform float uK;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  o = vec4(texelFetch(uC, p, 0).rgb + uRGB * texelFetch(uE, p, 0).g * uK, 1);
}`;
const FS_SHOW = HEAD + `
uniform sampler2D uC;
uniform vec3 uRGB;
uniform float uLive, uExp;
void main() {
  // Linear reads smooth the grid when the canvas is scaled up.
  // Row 0 is the top of the table.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  // The square keeps faint beam edges dark, so beams read narrow.
  vec3 k = texture(uC, uv).rgb * uExp, c = 1.0 - exp(-k * k);
  c += uLive * uRGB * abs(texture(uE, uv).r);
  o = vec4(pow(c, vec3(1.0 / 2.2)), 1);
}`;

// Linear RGB of a wavelength in nm, a smooth fit of the CIE curves.
export function waveRGB(nm: number): [number, number, number] {
  const g = (x: number, m: number, a: number, b: number) => Math.exp(-0.5 * ((x - m) / (x < m ? a : b)) ** 2);
  const X = 1.056 * g(nm, 599.8, 37.9, 31) + 0.362 * g(nm, 442, 16, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2);
  const Y = 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1);
  const Z = 1.217 * g(nm, 437, 11.8, 36) + 0.681 * g(nm, 459, 26, 13.8);
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map(v => Math.max(0, v)) as [number, number, number];
}

export function createPhoton2D(canvas: HTMLCanvasElement, { width, height }: Photon2DOptions): Photon2D | null {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
  if (!ctx || !ctx.getExtension('EXT_color_buffer_float')) return null;
  const gl: WebGL2RenderingContext = ctx;
  gl.getExtension('OES_texture_float_linear');
  const P = (fs: string) => uniforms(gl, program(gl, TRI_VS, fs)) as Prog;
  const PH = P(FS_H), PE = P(FS_E), PA = P(FS_ADD), PS = P(FS_SHOW);
  const lin = !!gl.getExtension('OES_texture_float_linear');
  const T = () => target(gl, width, height, { format: gl.RGBA32F, filter: lin ? gl.LINEAR : gl.NEAREST, clear: true });
  const Eb = [T(), T()], Hb = [T(), T()], Cb = [T(), T()];
  const mtex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, mtex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const vao = gl.createVertexArray();
  const params: Photon2DParams = { ...PHOTON2D_DEFAULTS };
  let e = 0, h = 0, c = 0, li = 0, n = 0;
  let nOf: (um: number) => number[] = () => [1.5];
  let src: WaveSource[] = [], lines: { um: number; rgb: number[] }[] = [];

  const clearT = (t: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  const total = () => Math.round(params.warm * (width + height)) + params.average;
  function common(pr: Prog, um: number) {
    gl.useProgram(pr.p);
    const ns = nOf(um), arr = new Float32Array(MAXG).fill(1);
    ns.slice(0, MAXG).forEach((v, i) => { arr[i] = v; });
    gl.uniform1fv(pr.u.uN, arr);
    gl.uniform1f(pr.u.uSponge, params.sponge);
    gl.uniform2f(pr.u.uSize, width, height);
    bind(gl, pr, 'uM', 2, mtex);
  }
  function show() {
    const live = li < lines.length;
    common(PS, live ? lines[li].um : 0.55);
    const rgb = live ? lines[li].rgb : [0, 0, 0], mx = Math.max(1e-6, ...rgb);
    gl.uniform3f(PS.u.uRGB, rgb[0] / mx, rgb[1] / mx, rgb[2] / mx);
    gl.uniform1f(PS.u.uLive, live ? params.live : 0);
    gl.uniform1f(PS.u.uExp, params.exposure);
    bind(gl, PS, 'uE', 0, Eb[e]);
    bind(gl, PS, 'uC', 3, Cb[c]);
    tri(gl, null, vao);
  }
  const api: Photon2D = {
    canvas, width, height, params,
    get progress() { return lines.length ? Math.min(1, (li + n / total()) / lines.length) : 1; },
    get settled() { return li >= lines.length; },
    medium(s) {
      gl.bindTexture(gl.TEXTURE_2D, mtex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    },
    glass(f) { nOf = f; },
    sources(list) { src = list.slice(0, MAXS); },
    spectrum(ls, { white = false } = {}) {
      const rgbs = ls.map(l => waveRGB(l.um * 1000).map(v => v * l.weight));
      // White light sums to white; a line keeps its own colour.
      const sum = [0, 1, 2].map(j => rgbs.reduce((a, r) => a + r[j], 0) || 1);
      lines = ls.map((l, i) => ({ um: l.um, rgb: white ? rgbs[i].map((v, j) => v / sum[j]) : rgbs[i].map(v => v / Math.max(1e-6, ...rgbs[i]) / ls.length) }));
    },
    restart() {
      [...Eb, ...Hb, ...Cb].forEach(clearT);
      li = 0;
      n = 0;
    },
    step(count) {
      gl.bindVertexArray(vao);
      if (li < lines.length) {
        const L = lines[li], w = (2 * Math.PI) / (params.cellsPerWave * L.um / 0.55), all = total(), warm = all - params.average;
        for (let k = 0; k < count && n < all; k++, n++) {
          common(PH, L.um);
          bind(gl, PH, 'uE', 0, Eb[e]);
          bind(gl, PH, 'uH', 1, Hb[h]);
          tri(gl, Hb[1 - h]);
          h = 1 - h;
          common(PE, L.um);
          // Time counts in steps times the Courant number.
          gl.uniform1f(PE.u.uT, n * C);
          gl.uniform1f(PE.u.uW, w);
          gl.uniform1f(PE.u.uRamp, Math.min(1, n / 80));
          gl.uniform1f(PE.u.uAcc, n >= warm ? 1 : 0);
          gl.uniform1i(PE.u.uNS, src.length);
          gl.uniform4fv(PE.u.uSrc, new Float32Array(MAXS * 4).map((_, i) => { const s = src[i >> 2]; return s ? [s.x, s.y, s.dx, s.dy][i & 3] : 0; }));
          gl.uniform4fv(PE.u.uSrcW, new Float32Array(MAXS * 4).map((_, i) => { const s = src[i >> 2]; return s ? [s.width, 0.2 * (s.amp ?? 1), 0, 0][i & 3] : 0; }));
          bind(gl, PE, 'uE', 0, Eb[e]);
          bind(gl, PE, 'uH', 1, Hb[h]);
          tri(gl, Eb[1 - e]);
          e = 1 - e;
        }
        if (n >= all) {
          common(PA, L.um);
          gl.uniform3f(PA.u.uRGB, L.rgb[0], L.rgb[1], L.rgb[2]);
          gl.uniform1f(PA.u.uK, 1 / params.average);
          bind(gl, PA, 'uE', 0, Eb[e]);
          bind(gl, PA, 'uC', 3, Cb[c]);
          tri(gl, Cb[1 - c]);
          c = 1 - c;
          [...Eb, ...Hb].forEach(clearT);
          li++;
          n = 0;
        }
      }
      show();
      return li < lines.length;
    },
    dispose() {
      [...Eb, ...Hb, ...Cb].forEach(t => free(gl, t));
      gl.deleteTexture(mtex);
      for (const pr of [PH, PE, PA, PS]) gl.deleteProgram(pr.p);
      gl.deleteVertexArray(vao);
    },
  };
  return api;
}
