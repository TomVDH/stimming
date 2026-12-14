// Shared 2D fluid: Stam stable fluids on a flat GPU grid, raw WebGL2.
// Plan: docs/plans/fluid2d.md. Bean: stimming-48hk.
// The passes follow Oil slick's K5 solver, with Flare stack's curl and vorticity.
// The grid may be any shape: the domain sets the cell width and height.
// Speeds are in domain units per second.
//
// Use:
//   const fl = createFluid2DGL(gl, { width: 256, height: 128, domain: [40, 20], vorticity: 2 });
//   const dye = fl.pair();                         // an RGBA16F pair for the toy's dye
//   fl.step(dt, { onForce: (dt, f) => { ... f.swapVel(); } });
//   fl.advect(dye, dt, 0.05);                      // carries dye on the flow, with a loss per second
//   fl.pass(myProg, dye.w);                        // draws the full-screen triangle into a target
// A force or source pass reads FD_HEAD: uVel, uDt, uDomain, uPx, and vUv from TRI_VS.
// The runner leaves blending off and no vertex array bound.
// three.js and WebGPU toys are out of scope; see the plan, section 5.
import { TRI_VS, program, uniforms, renderable, target, free, bind, to } from './gl.js';
import type { Pair, Prog, Target } from './gl.js';

/** closed: zero speed on the border cells. open: reads clamp at the edge, so flow leaves freely. */
export type FluidBoundary = 'closed' | 'open';
/** Precision of the pressure and divergence targets. */
export type FluidPrecision = 'half' | 'float';

export interface Fluid2DOptions {
  width: number;
  height: number;
  /** The grid's size in world units. Default [width / height, 1]. */
  domain?: [number, number];
  /** Default 'open'. */
  boundary?: FluidBoundary;
  /** Jacobi sweeps; the runner rounds the count up to even. Default 20. */
  jacobi?: number;
  /** The first sweep's share of the last pressure. Default 1. */
  pressureKeep?: number;
  /** Speed loss per second. Default 0. */
  damping?: number;
  /** Vorticity confinement strength. Zero skips the curl passes. Default 0. */
  vorticity?: number;
  /** The longest substep in seconds. Default: no substeps. */
  maxStepDt?: number;
  /** Default 'half'. */
  precision?: FluidPrecision;
}

export interface Fluid2DHooks {
  /** Runs after the speed advects. Read vel.r, write vel.w, then call swapVel(). */
  onForce?: (dt: number, fluid: Fluid2DGL) => void;
  /** Runs after the projection. Advect and feed dye here. */
  onAfterProject?: (dt: number, fluid: Fluid2DGL) => void;
}

export interface Fluid2DGL {
  readonly width: number;
  readonly height: number;
  readonly domain: readonly [number, number];
  readonly vel: Pair;
  readonly pres: Pair;
  readonly div: Target;
  readonly curl: Target | null;
  /** Live tuning. Changes apply at the next step. */
  readonly params: { damping: number; vorticity: number; pressureKeep: number };
  step(dt: number, hooks?: Fluid2DHooks): void;
  /** A new RGBA16F pair on the grid, cleared. The caller frees it with free(). */
  pair(): Pair;
  /** Carries a pair along the flow and swaps it. loss is per second. */
  advect(p: Pair, dt: number, loss?: number): void;
  /** Uses prog, sets the shared FD_HEAD uniforms, and draws into dst. */
  pass(prog: Prog, dst: Target, dt?: number): void;
  swapVel(): void;
  clear(): void;
  dispose(): void;
}

/** The uniforms every pass sees. A toy's own pass pastes this after its version line. */
export const FD_HEAD = /* glsl */`precision highp float;
in vec2 vUv;
out vec4 outC;
uniform sampler2D uVel;
uniform float uDt;
// The grid's size in world units, and one cell in texture units.
uniform vec2 uDomain, uPx;
`;

const H = (body: string) => '#version 300 es\n' + FD_HEAD + body;
// Clamped integer reads: the border cell repeats past the edge.
const FETCH = /* glsl */`
ivec2 fdCell() { return ivec2(gl_FragCoord.xy); }
vec4 fdAt(sampler2D t, ivec2 c) { return texelFetch(t, clamp(c, ivec2(0), textureSize(t, 0) - 1), 0); }
`;
const wall = (closed: boolean) => closed
  ? /* glsl */`bool fdWall(ivec2 c, sampler2D t) { ivec2 n = textureSize(t, 0) - 1; return any(lessThanEqual(c, ivec2(0))) || any(greaterThanEqual(c, n)); }`
  : /* glsl */`bool fdWall(ivec2 c, sampler2D t) { return false; }`;

const advectFS = (closed: boolean) => H(FETCH + wall(closed) + /* glsl */`
uniform sampler2D uSrc;
uniform float uKeep;
void main() {
  // Back along the flow: the step crosses uDt * v of the domain.
  vec2 back = vUv - uDt * texture(uVel, vUv).xy / uDomain;
  outC = fdWall(fdCell(), uSrc) ? vec4(0.0) : texture(uSrc, back) * uKeep;
}`);
// The plain advect, for dye: no walls, so dye leaves with the flow.
const carryFS = H(/* glsl */`
uniform sampler2D uSrc;
uniform float uKeep;
void main() { outC = texture(uSrc, vUv - uDt * texture(uVel, vUv).xy / uDomain) * uKeep; }`);
const curlFS = H(FETCH + /* glsl */`
void main() {
  ivec2 c = fdCell();
  vec2 h = uDomain * uPx;
  float w = (fdAt(uVel, c + ivec2(1, 0)).y - fdAt(uVel, c - ivec2(1, 0)).y) / (2.0 * h.x)
          - (fdAt(uVel, c + ivec2(0, 1)).x - fdAt(uVel, c - ivec2(0, 1)).x) / (2.0 * h.y);
  outC = vec4(w, 0.0, 0.0, 1.0);
}`);
const vortFS = H(FETCH + /* glsl */`
uniform sampler2D uCurl;
uniform float uEps;
void main() {
  ivec2 c = fdCell();
  vec2 h = uDomain * uPx;
  vec2 g = vec2(abs(fdAt(uCurl, c + ivec2(1, 0)).r) - abs(fdAt(uCurl, c - ivec2(1, 0)).r),
                abs(fdAt(uCurl, c + ivec2(0, 1)).r) - abs(fdAt(uCurl, c - ivec2(0, 1)).r)) / (2.0 * h);
  vec2 n = g / (length(g) + 1e-5);
  float w = fdAt(uCurl, c).r;
  // The spin pushes along the eddy's rim, scaled by one cell.
  vec2 f = uEps * min(h.x, h.y) * vec2(n.y, -n.x) * w;
  outC = vec4(fdAt(uVel, c).xy + f * uDt, 0.0, 1.0);
}`);
const divFS = H(FETCH + /* glsl */`
void main() {
  ivec2 c = fdCell();
  vec2 h = uDomain * uPx;
  float d = (fdAt(uVel, c + ivec2(1, 0)).x - fdAt(uVel, c - ivec2(1, 0)).x) / (2.0 * h.x)
          + (fdAt(uVel, c + ivec2(0, 1)).y - fdAt(uVel, c - ivec2(0, 1)).y) / (2.0 * h.y);
  outC = vec4(d, 0.0, 0.0, 1.0);
}`);
const jacobiFS = H(FETCH + /* glsl */`
uniform sampler2D uPrs, uDiv;
uniform float uKeep;
void main() {
  ivec2 c = fdCell();
  vec2 h = uDomain * uPx, k = 1.0 / (h * h);
  float l = fdAt(uPrs, c - ivec2(1, 0)).r, r = fdAt(uPrs, c + ivec2(1, 0)).r;
  float b = fdAt(uPrs, c - ivec2(0, 1)).r, t = fdAt(uPrs, c + ivec2(0, 1)).r;
  outC = vec4((((l + r) * k.x + (b + t) * k.y) * uKeep - fdAt(uDiv, c).r) / (2.0 * (k.x + k.y)), 0.0, 0.0, 1.0);
}`);
const gradFS = (closed: boolean) => H(FETCH + wall(closed) + /* glsl */`
uniform sampler2D uPrs;
void main() {
  ivec2 c = fdCell();
  vec2 h = uDomain * uPx;
  vec2 g = vec2(fdAt(uPrs, c + ivec2(1, 0)).r - fdAt(uPrs, c - ivec2(1, 0)).r,
                fdAt(uPrs, c + ivec2(0, 1)).r - fdAt(uPrs, c - ivec2(0, 1)).r) / (2.0 * h);
  outC = fdWall(c, uPrs) ? vec4(0.0) : vec4(fdAt(uVel, c).xy - g, 0.0, 1.0);
}`);

/** Compiles one pass and maps its uniforms; a failed link throws its log. */
function build(gl: WebGL2RenderingContext, fs: string): Prog {
  const prog = program(gl, TRI_VS, fs);
  if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) {
    throw new Error('fluid2d: ' + (gl.getShaderInfoLog(prog.f) || gl.getProgramInfoLog(prog.p) || 'link failed'));
  }
  return uniforms(gl, prog);
}

/**
 * A 2D fluid on the toy's own WebGL2 context.
 * It needs EXT_color_buffer_float for its float targets.
 */
export function createFluid2DGL(gl: WebGL2RenderingContext, opts: Fluid2DOptions): Fluid2DGL {
  const { width: W, height: Hh, boundary = 'open', maxStepDt, precision = 'half' } = opts;
  const domain: [number, number] = opts.domain ?? [W / Hh, 1];
  const sweeps = Math.max(2, 2 * Math.ceil((opts.jacobi ?? 20) / 2));
  const params = { damping: opts.damping ?? 0, vorticity: opts.vorticity ?? 0, pressureKeep: opts.pressureKeep ?? 1 };
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('fluid2d: no float targets');
  // Narrow formats save memory; some drivers draw only into RGBA16F.
  const fmtVel = renderable(gl, gl.RG16F) ? gl.RG16F : gl.RGBA16F;
  const scalar32 = precision === 'float' && renderable(gl, gl.R32F);
  const fmtScalar = scalar32 ? gl.R32F : renderable(gl, gl.R16F) ? gl.R16F : gl.RGBA16F;
  // An R32F texture filters only with OES_texture_float_linear; the solver reads it by texelFetch.
  const mk = (format: number, filter: number = gl.LINEAR) => target(gl, W, Hh, { format, filter, clear: true });
  const vel: Pair = { r: mk(fmtVel), w: mk(fmtVel) };
  const pres: Pair = { r: mk(fmtScalar, gl.NEAREST), w: mk(fmtScalar, gl.NEAREST) };
  const div = mk(fmtScalar, gl.NEAREST);
  let curl: Target | null = null;
  const ensureCurl = () => curl ?? (curl = mk(fmtScalar, gl.NEAREST));
  if (params.vorticity > 0) ensureCurl();
  const closed = boundary === 'closed';
  const P = {
    advect: build(gl, advectFS(closed)), carry: build(gl, carryFS), curl: build(gl, curlFS), vort: build(gl, vortFS),
    div: build(gl, divFS), jacobi: build(gl, jacobiFS), grad: build(gl, gradFS(closed)),
  };
  const pairs: Pair[] = [];
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const swap = (p: Pair) => { const t = p.r; p.r = p.w; p.w = t; };
  // Every pass shares the head uniforms; unit 0 always holds the speed.
  function pass(prog: Prog, dst: Target, dt = 0) {
    gl.useProgram(prog.p);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    if (prog.u.uVel) bind(gl, prog, 'uVel', 0, vel.r);
    if (prog.u.uDt) gl.uniform1f(prog.u.uDt, dt);
    if (prog.u.uDomain) gl.uniform2f(prog.u.uDomain, domain[0], domain[1]);
    if (prog.u.uPx) gl.uniform2f(prog.u.uPx, 1 / W, 1 / Hh);
    to(gl, dst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function sub(dt: number, hooks: Fluid2DHooks) {
    // 1. The speed carries itself.
    gl.useProgram(P.advect.p);
    bind(gl, P.advect, 'uSrc', 1, vel.r);
    gl.uniform1f(P.advect.u.uKeep, Math.exp(-params.damping * dt));
    pass(P.advect, vel.w, dt);
    swap(vel);
    // 2. The toy's forces.
    hooks.onForce?.(dt, api);
    // 3. Vorticity confinement keeps small eddies alive.
    if (params.vorticity > 0) {
      const c = ensureCurl();
      pass(P.curl, c, dt);
      gl.useProgram(P.vort.p);
      bind(gl, P.vort, 'uCurl', 1, c);
      gl.uniform1f(P.vort.u.uEps, params.vorticity);
      pass(P.vort, vel.w, dt);
      swap(vel);
    }
    // 4. The projection takes out the divergence.
    pass(P.div, div, dt);
    for (let i = 0; i < sweeps; i++) {
      gl.useProgram(P.jacobi.p);
      bind(gl, P.jacobi, 'uPrs', 1, pres.r);
      bind(gl, P.jacobi, 'uDiv', 2, div);
      gl.uniform1f(P.jacobi.u.uKeep, i === 0 ? params.pressureKeep : 1);
      pass(P.jacobi, pres.w, dt);
      swap(pres);
    }
    gl.useProgram(P.grad.p);
    bind(gl, P.grad, 'uPrs', 1, pres.r);
    pass(P.grad, vel.w, dt);
    swap(vel);
    hooks.onAfterProject?.(dt, api);
  }

  const api: Fluid2DGL = {
    width: W, height: Hh, domain, vel, pres, div,
    get curl() { return curl; },
    params,
    step(dt, hooks = {}) {
      if (!(dt > 0)) return;
      const n = maxStepDt ? Math.max(1, Math.ceil(dt / maxStepDt)) : 1;
      for (let i = 0; i < n; i++) sub(dt / n, hooks);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    pair() {
      const p = { r: mk(gl.RGBA16F), w: mk(gl.RGBA16F) };
      pairs.push(p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return p;
    },
    advect(p, dt, loss = 0) {
      gl.useProgram(P.carry.p);
      bind(gl, P.carry, 'uSrc', 1, p.r);
      gl.uniform1f(P.carry.u.uKeep, Math.exp(-loss * dt));
      pass(P.carry, p.w, dt);
      swap(p);
    },
    pass,
    swapVel() { swap(vel); },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      for (const t of [vel.r, vel.w, pres.r, pres.w, div, curl, ...pairs.flatMap(p => [p.r, p.w])]) {
        if (!t) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    dispose() {
      for (const t of [vel, pres, div, curl, ...pairs]) free(gl, t);
      for (const q of Object.values(P)) { gl.deleteProgram(q.p); gl.deleteShader(q.v); gl.deleteShader(q.f); }
      pairs.length = 0;
    },
  };
  return api;
}
