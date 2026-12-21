// Photon2D: light as waves on a flat GPU grid, raw WebGL2.
// Plan: docs/plans/wave-mode.md. Bean: stimming-wl8s. Spike: prism/wavespike.html.
// FDTD on a Yee grid: one scalar field S and one vector field V.
// The four channels of each texture carry four wavelengths at once.
// The solver runs on: a change of glass or beam flows through the waves.
// A smooth running mean of S squared gives the light's brightness.
// White light runs in batches of up to four colours after the table is still.
// The solver owns its canvas, so three.js state stays apart.
//
// Use (grid rows run top down, as on screen):
//   const wv = createPhoton2D(canvas, { width: 640, height: 400 });
//   wv.medium(mediumCanvas);                 // see the encoding below
//   wv.glass(um => [1.33, 1.52]);            // n per glass id for a wavelength in µm
//   wv.sources([{ x, y, dx, dy, width }]);   // cells, a unit direction, a sigma in cells
//   wv.spectrum([{ um: 0.55, weight: 1 }], { white: true });
//   while (wv.step(200)) await nextFrame();  // each step call also draws the canvas
//   wv.change();                             // after a new medium or beam: no restart
//
// Medium encoding, an RGBA canvas drawn over opaque black at grid size:
//   glass: rgb(255, 50 * id, 0); air is black.
//   conductor (a mirror): rgb(0, 0, 255).
//   absorber (a pad or a lamp body): rgb(0, 255, 0).
//
// Polarisation: 0 holds the electric field upright, out of the table (TM).
// 1 lays it flat in the table (TE); its reflection fades at Brewster's angle.
// TE is TM with the glass moved from the S update to the V update.
import { TRI_VS, program, uniforms, target, free, bind, tri } from './gl.js';
import type { Prog, Target } from './gl.js';

export interface Photon2DOptions {
  width: number;
  height: number;
}
/** Live tuning. Physics rows apply at the next change or restart. */
export interface Photon2DParams {
  /** Grid cells per wavelength in air at 0.55 µm. Default 8. */
  cellsPerWave: number;
  /** Steps in the running mean of the brightness. Default 80. */
  average: number;
  /** Warm-up length as a share of the grid's width plus height, in cells. Default 1.75. */
  warm: number;
  /** Sponge width at each edge in cells. Default 48. */
  sponge: number;
  /** Exposure of the colour image. Default 1.6. */
  exposure: number;
  /** Display only: colour, brightness, heat or faint light. */
  view: number;
  /** Strength of the moving wave over the glow while it runs. Default 0.3. */
  live: number;
  /** 0 shows the glow, the mean brightness; 1 shows the wave crests. */
  show: number;
  /** 0 is a steady beam; 1 sends pulses. */
  pulse: number;
  /** Pulse length in wave periods. Default 3. */
  pulseLen: number;
  /** 0 is upright polarisation (TM); 1 is flat (TE). */
  pol: number;
}
export const PHOTON2D_DEFAULTS: Photon2DParams = {
  cellsPerWave: 8, average: 80, warm: 1.75, sponge: 48, exposure: 1.6, view: 0, live: 0.3, show: 0, pulse: 0, pulseLen: 3, pol: 0,
};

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
  /** Distance to the focus in cells. 0 or none gives a flat front. */
  focus?: number;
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
  /** 0 to 1 across all batches. */
  readonly progress: number;
  /** Number of complete wavelength batches in the displayed image. */
  readonly completed: number;
  /** True when no work is left; crests and pulses never settle. */
  readonly settled: boolean;
  medium(src: TexImageSource): void;
  glass(nOf: (um: number) => number[]): void;
  sources(list: WaveSource[]): void;
  /** Stepped exposes only complete averages after warm-up, in wavelength order. */
  spectrum(lines: WaveLine[], opts?: { white?: boolean; group?: number; stepped?: boolean }): void;
  /** Clears every field and the image, then runs again. */
  restart(): void;
  /** Keeps the waves; call after a new medium, glass or beam. */
  change(): void;
  /** Runs up to n steps and draws the canvas. False once settled. */
  step(n: number): boolean;
  dispose(): void;
}

const MAXG = 8, MAXS = 4, C = 0.5;

const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv;
uniform sampler2D uS, uVX, uVY, uM;
uniform vec4 uN[${MAXG}];
uniform float uSponge, uTE;
uniform vec2 uSize;
ivec2 cl(ivec2 p) { return clamp(p, ivec2(0), ivec2(uSize) - 1); }
vec4 S(ivec2 p) { return texelFetch(uS, cl(p), 0); }
vec4 VX(ivec2 p) { return texelFetch(uVX, cl(p), 0); }
vec4 VY(ivec2 p) { return texelFetch(uVY, cl(p), 0); }
// Permittivity per channel; coverage softens the stair steps.
vec4 eps(ivec2 p) {
  vec4 m = texelFetch(uM, cl(p), 0);
  int id = m.r > 0.02 ? int(clamp(floor(m.g / m.r * 5.1 + 0.5), 0.0, ${MAXG - 1}.0)) : 0;
  return mix(vec4(1), uN[id] * uN[id], m.r);
}
// The sponge damps waves near the edges and in absorbers.
float damp(vec2 p, vec4 m) {
  float d = min(min(p.x, p.y), min(uSize.x - p.x, uSize.y - p.y)), k = clamp((uSponge - d) / uSponge, 0.0, 1.0);
  float ab = m.r < 0.02 ? m.g : 0.0;
  return (1.0 - 0.06 * k * k) * (1.0 - 0.25 * ab);
}
`;
const FS_V = HEAD + `
layout(location = 0) out vec4 oX;
layout(location = 1) out vec4 oY;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 m = texelFetch(uM, p, 0), s = S(p);
  vec4 kx = vec4(1), ky = vec4(1);
  // Flat light carries the glass here, at the half-cell points.
  if (uTE > 0.5) {
    vec4 e = eps(p);
    kx = 2.0 / (e + eps(p + ivec2(0, 1)));
    ky = 2.0 / (e + eps(p + ivec2(1, 0)));
  }
  float d = damp(gl_FragCoord.xy, m) * (uTE > 0.5 ? 1.0 - m.b : 1.0);
  oX = (VX(p) - ${C} * kx * (S(p + ivec2(0, 1)) - s)) * d;
  oY = (VY(p) + ${C} * ky * (S(p + ivec2(1, 0)) - s)) * d;
}`;
const FS_S = HEAD + `
uniform sampler2D uI;
uniform float uT, uGain, uA;
uniform vec4 uW, uAmp, uSrc[${MAXS}], uSrcW[${MAXS}];
uniform int uNS;
layout(location = 0) out vec4 oS;
layout(location = 1) out vec4 oI;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 m = texelFetch(uM, p, 0), s = S(p);
  vec4 curl = (VY(p) - VY(p - ivec2(1, 0))) - (VX(p) - VX(p - ivec2(0, 1)));
  // Upright light carries the glass here.
  s += ${C} * (uTE > 0.5 ? curl : curl / eps(p));
  // Each source is two lines across its beam, a quarter wave apart.
  // Their phases cancel the backward wave, so light leaves forward only.
  vec4 q = 1.5707963 / uW;
  for (int i = 0; i < ${MAXS}; i++) {
    if (i >= uNS) break;
    vec2 r = gl_FragCoord.xy - uSrc[i].xy, d = uSrc[i].zw;
    float al = dot(r, d), ac = dot(r, vec2(-d.y, d.x));
    float g = uSrcW[i].y * uGain * exp(-0.5 * ac * ac / (uSrcW[i].x * uSrcW[i].x));
    // A focus leads the edges in phase, so the front curves inward.
    vec4 ph = uW * (uT + 0.5 * ac * ac * uSrcW[i].z), a2 = al - q;
    s += g * uAmp * (exp(-al * al * 1.5) * sin(ph) + exp(-a2 * a2 * 1.5) * sin(ph - 1.5707963));
  }
  s *= damp(gl_FragCoord.xy, m) * (uTE > 0.5 ? 1.0 : 1.0 - m.b);
  vec4 i0 = texelFetch(uI, p, 0);
  oS = s;
  oI = i0 + uA * (s * s - i0);
}`;
const FS_ADD = HEAD + `
uniform sampler2D uC, uI;
uniform vec3 uRGB[4];
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 i = texelFetch(uI, p, 0);
  o = vec4(texelFetch(uC, p, 0).rgb + uRGB[0] * i.x + uRGB[1] * i.y + uRGB[2] * i.z + uRGB[3] * i.w, 1);
}`;
const FS_SHOW = HEAD + `
uniform sampler2D uC, uI;
uniform vec3 uRGB[4], uNorm;
uniform float uLive, uExp, uCur, uCrest, uView;
out vec4 o;
vec3 mixc(vec4 v) { return uRGB[0] * v.x + uRGB[1] * v.y + uRGB[2] * v.z + uRGB[3] * v.w; }
void main() {
  // Row 0 is the top of the table.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  // Linear reads smooth the grid when the canvas is scaled up.
  vec4 s = texture(uS, uv);
  vec3 c;
  if (uCrest > 0.5) {
    // Only the crests light; twice their square averages to the glow.
    vec4 v = max(s, 0.0);
    c = mixc(2.0 * v * v);
  } else c = texture(uC, uv).rgb + uCur * mixc(texture(uI, uv));
  // The square keeps faint beam edges dark, so beams read narrow.
  vec3 k = c * uNorm * uExp;
  c = 1.0 - exp(-k * k);
  c += uLive * uCur * (1.0 - uCrest) * mixc(abs(s)) * uNorm;
  // Each view reads the same accumulated field. Never re-run the solver for a palette.
  if (uView > 0.5) {
    float power = dot(k, vec3(0.2126, 0.7152, 0.0722));
    if (uView < 1.5) {
      c = vec3(1.0 - exp(-power));
    } else if (uView < 2.5) {
      float t = 1.0 - exp(-power);
      c = mix(vec3(0.0), vec3(0.035, 0.11, 0.74), smoothstep(0.0, 0.22, t));
      c = mix(c, vec3(0.94, 0.07, 0.025), smoothstep(0.2, 0.58, t));
      c = mix(c, vec3(1.0, 0.92, 0.36), smoothstep(0.55, 0.87, t));
      c = mix(c, vec3(1.0), smoothstep(0.86, 1.0, t));
    } else {
      // Compress the brightest beams without clipping the weaker reflections.
      float peak = max(k.r, max(k.g, k.b));
      c = k * (log(1.0 + 32.0 * peak) / (max(peak, 1e-6) * log(33.0)));
    }
  }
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

interface Line { um: number; rgb: number[] }
interface FB { fb: WebGLFramebuffer; w: number; h: number }

export function createPhoton2D(canvas: HTMLCanvasElement, { width, height }: Photon2DOptions): Photon2D | null {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
  if (!ctx || !ctx.getExtension('EXT_color_buffer_float')) return null;
  const gl: WebGL2RenderingContext = ctx;
  const lin = !!gl.getExtension('OES_texture_float_linear');
  const P = (fs: string) => uniforms(gl, program(gl, TRI_VS, fs)) as Prog;
  const PV = P(FS_V), PS = P(FS_S), PA = P(FS_ADD), PD = P(FS_SHOW);
  const T = () => target(gl, width, height, { format: gl.RGBA32F, filter: lin ? gl.LINEAR : gl.NEAREST, clear: true });
  const Sb = [T(), T()], Xb = [T(), T()], Yb = [T(), T()], Ib = [T(), T()], Cb = [T(), T()];
  // Two targets in one framebuffer: one pass writes both.
  const mrt = (a: Target, b: Target): FB => {
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.tex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.tex, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    return { fb, w: width, h: height };
  };
  const FV = [mrt(Xb[0], Yb[0]), mrt(Xb[1], Yb[1])], FS = [mrt(Sb[0], Ib[0]), mrt(Sb[1], Ib[1])];
  const mtex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, mtex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const vao = gl.createVertexArray();
  const params: Photon2DParams = { ...PHOTON2D_DEFAULTS };
  // v and s index the newest field; c the newest colour image.
  let v = 0, s = 0, c = 0;
  // b is the batch, n its steps, q steps since a change, t all steps.
  let b = 0, n = 0, q = 0, t = 0, inC = 0, hold = false, done = false;
  let nOf: (um: number) => number[] = _um => [1.5];
  let src: WaveSource[] = [], lines: Line[] = [], white = false, stepped = false, batches: Line[][] = [];
  let nTab = new Float32Array(MAXG * 4);

  const clearT = (x: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  const clearFields = () => [...Sb, ...Xb, ...Yb, ...Ib].forEach(clearT);
  const warmSteps = () => Math.round(params.warm * (width + height));
  const settleSteps = () => warmSteps() + (stepped ? 1 : 5) * params.average;
  // Crests and pulses move all the time, so they use one batch.
  const moving = () => !stepped && (params.show > 0.5 || params.pulse > 0.5);
  const nB = () => (moving() ? 1 : batches.length);
  const batch = () => batches[Math.min(b, batches.length - 1)] ?? [];
  // Index per channel and glass, for the batch in hand.
  function loadN() {
    nTab = new Float32Array(MAXG * 4).fill(1);
    batch().forEach((L, ch) => nOf(L.um).slice(0, MAXG).forEach((x, g) => { nTab[g * 4 + ch] = x; }));
  }
  function common(pr: Prog) {
    gl.useProgram(pr.p);
    gl.uniform4fv(pr.u.uN, nTab);
    gl.uniform1f(pr.u.uSponge, params.sponge);
    gl.uniform1f(pr.u.uTE, params.pol > 0.5 ? 1 : 0);
    gl.uniform2f(pr.u.uSize, width, height);
    bind(gl, pr, 'uM', 3, mtex);
  }
  function rgbs(pr: Prog) {
    const a = new Float32Array(12);
    batch().forEach((L, ch) => a.set(L.rgb, ch * 3));
    gl.uniform3fv(pr.u.uRGB, a);
  }
  // White sums to white over the lines on show; a line keeps its colour.
  function norm(count: number) {
    const shown = batches.slice(0, count).flat();
    if (!white) return [1, 1, 1].map(() => 1 / Math.max(1, shown.length));
    return [0, 1, 2].map(j => 1 / Math.max(1e-6, shown.reduce((x, L) => x + L.rgb[j], 0)));
  }
  function oneStep() {
    const L = batch(), cpw = params.cellsPerWave;
    common(PV);
    bind(gl, PV, 'uS', 0, Sb[s]);
    bind(gl, PV, 'uVX', 1, Xb[v]);
    bind(gl, PV, 'uVY', 2, Yb[v]);
    tri(gl, FV[1 - v]);
    v = 1 - v;
    common(PS);
    bind(gl, PS, 'uS', 0, Sb[s]);
    bind(gl, PS, 'uVX', 1, Xb[v]);
    bind(gl, PS, 'uVY', 2, Yb[v]);
    bind(gl, PS, 'uI', 4, Ib[s]);
    // Time counts in steps times the Courant number.
    gl.uniform1f(PS.u.uT, t * C);
    let gain = Math.min(1, n / 80);
    if (!stepped && params.pulse > 0.5) {
      // A pulse every crossing of the grid; the envelope is Gaussian.
      const per = cpw / C, tau = Math.max(1, params.pulseLen) * per, gap = Math.max(8 * tau, 1.5 * (width + height) / C);
      const tm = (t % gap) - 3 * tau;
      gain = Math.exp(-((tm / tau) ** 2));
    }
    gl.uniform1f(PS.u.uGain, gain);
    // The first sample after warm-up replaces all transient energy.
    // Then 1/k gives the arithmetic mean of the k samples in this exposure.
    const samples = (b ? n : q) - warmSteps() + 1;
    gl.uniform1f(PS.u.uA, 1 / Math.max(1, stepped ? samples : params.average));
    gl.uniform4fv(PS.u.uW, [0, 1, 2, 3].map(ch => (L[ch] ? (2 * Math.PI) / (cpw * L[ch].um / 0.55) : 1)));
    gl.uniform4fv(PS.u.uAmp, [0, 1, 2, 3].map(ch => (L[ch] ? 1 : 0)));
    gl.uniform1i(PS.u.uNS, src.length);
    gl.uniform4fv(PS.u.uSrc, new Float32Array(MAXS * 4).map((_, i) => { const x = src[i >> 2]; return x ? [x.x, x.y, x.dx, x.dy][i & 3] : 0; }));
    gl.uniform4fv(PS.u.uSrcW, new Float32Array(MAXS * 4).map((_, i) => { const x = src[i >> 2]; return x ? [x.width, 0.2 * (x.amp ?? 1), x.focus ? 1 / x.focus : 0, 0][i & 3] : 0; }));
    tri(gl, FS[1 - s]);
    s = 1 - s;
    n++;
    q++;
    t++;
  }
  // The batch's mean brightness joins the colour image.
  function addBatch() {
    common(PA);
    rgbs(PA);
    bind(gl, PA, 'uI', 4, Ib[s]);
    bind(gl, PA, 'uC', 5, Cb[c]);
    tri(gl, Cb[1 - c]);
    c = 1 - c;
    inC++;
  }
  function show() {
    common(PD);
    rgbs(PD);
    const live = !stepped && !done && !hold;
    // One white balance for the entire exposure preserves the early colours.
    const nm = norm(stepped ? batches.length : live ? inC + 1 : inC);
    gl.uniform3f(PD.u.uNorm, nm[0], nm[1], nm[2]);
    gl.uniform1f(PD.u.uLive, params.live);
    gl.uniform1f(PD.u.uExp, params.exposure);
    gl.uniform1f(PD.u.uView, params.view);
    gl.uniform1f(PD.u.uCur, live ? 1 : 0);
    gl.uniform1f(PD.u.uCrest, !stepped && params.show > 0.5 ? 1 : 0);
    bind(gl, PD, 'uS', 0, Sb[s]);
    bind(gl, PD, 'uI', 4, Ib[s]);
    bind(gl, PD, 'uC', 5, Cb[c]);
    tri(gl, null, vao);
  }
  const api: Photon2D = {
    canvas, width, height, params,
    get progress() { return done ? 1 : Math.min(1, (b + Math.min(1, (b ? n : q) / settleSteps())) / Math.max(1, nB())); },
    get settled() { return done; },
    get completed() { return inC; },
    medium(m) {
      gl.bindTexture(gl.TEXTURE_2D, mtex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m);
    },
    glass(f) { nOf = f; loadN(); },
    sources(list) { src = list.slice(0, MAXS); },
    spectrum(ls, opts = {}) {
      white = !!opts.white;
      stepped = !!opts.stepped;
      const raw = ls.map(l => waveRGB(l.um * 1000).map(x => x * l.weight));
      lines = ls.map((l, i) => ({ um: l.um, rgb: white ? raw[i] : raw[i].map(x => x / Math.max(1e-6, ...raw[i])) }));
      // Each batch spans the spectrum, so the first alone reads as white.
      const k = stepped ? lines.length : Math.ceil(lines.length / Math.max(1, Math.min(4, opts.group ?? 4)));
      batches = Array.from({ length: k }, (_, j) => lines.filter((_, i) => i % k === j));
      b = 0;
      loadN();
    },
    restart() {
      clearFields();
      Cb.forEach(clearT);
      b = n = q = t = inC = 0;
      hold = done = false;
      loadN();
    },
    change() {
      q = 0;
      if (b === 0 && inC === 0) { done = false; return; }
      if (b === 0 && nB() === 1) {
        // One batch: its fields still hold the light, so only the image clears.
        Cb.forEach(clearT);
        inC = 0;
        done = false;
        return;
      }
      // Later batches hold other colours; the old image shows while batch 0 warms.
      clearFields();
      b = n = 0;
      hold = inC > 0;
      done = false;
      loadN();
    },
    step(count) {
      gl.bindVertexArray(vao);
      const previous = inC;
      for (let k = 0; k < count && !done; k++) {
        oneStep();
        if (hold && n >= warmSteps()) { hold = false; Cb.forEach(clearT); inC = 0; }
        if (moving() || hold) continue;
        if ((b === 0 ? q : n) < settleSteps()) continue;
        addBatch();
        if (b + 1 < nB()) { clearFields(); b++; n = 0; loadN(); } else done = true;
      }
      if (!stepped || count === 0 || previous !== inC) show();
      return !done;
    },
    dispose() {
      [...Sb, ...Xb, ...Yb, ...Ib, ...Cb].forEach(x => free(gl, x));
      [...FV, ...FS].forEach(f => gl.deleteFramebuffer(f.fb));
      gl.deleteTexture(mtex);
      for (const pr of [PV, PS, PA, PD]) gl.deleteProgram(pr.p);
      gl.deleteVertexArray(vao);
    },
  };
  return api;
}
