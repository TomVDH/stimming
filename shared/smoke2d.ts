// Billowing smoke on the shared 2D fluid, in one vertical plane.
// Heat lifts the smoke, the air eases to the wind, each mouth blows up.
// Each source sets its own smoke: fine or lumpy, calm or churning, white or sooty.
// Plan: docs/plans/fluid2d.md. Bean: stimming-yk25. Cooling towers is the first test bed.
//
// Use:
//   const sm = createSmoke2D(gl, { width: 320, height: 160, origin: [-400, 0], domain: [800, 400] });
//   sm.sources = [{ x: 0, top: 60, mouth: 3, speed: 10, rate: 1, heat: 1, fine: 0.8, churn: 1, soot: 0.2, surge: 0.4 }];
//   sm.wind = 6;                      // m/s, + blows to +x
//   sm.step(dt);
// The draw pastes SMOKE and one smConsts() line from smoke.js, then SMOKE2D_GLSL.
// It calls smoke2d(P, S) per plane point; setSmoke2D() binds its uniforms.
import { TRI_VS, program, uniforms, free } from './gl.js';
import type { Pair, Prog } from './gl.js';
import { createFluid2DGL, FD_HEAD } from './fluid2d.js';
import type { Fluid2DGL } from './fluid2d.js';

/** The most sources one smoke runs. */
export const SMOKE2D_MAX = 8;

/** One mouth. Lengths in metres, speeds in m/s. */
export interface Smoke2DSource {
  x: number;
  /** The mouth's height above the ground. */
  top: number;
  /** The mouth's half width. */
  mouth: number;
  /** The exhaust's speed out of the mouth. */
  speed: number;
  /** Smoke per second; 1 is a cooling tower's plume. */
  rate: number;
  /** Lift: 1 is warm steam, 4 is a hot flue. */
  heat: number;
  /** 0: soft large lumps. 1: small sharp curls. */
  fine: number;
  /** Eddy strength, 0 to 2. */
  churn: number;
  /** 0: white steam. 1: black smoke. */
  soot: number;
  /** Puffs per second. Above 1 the feed chops into separate puffs. */
  surge: number;
  /** A solid stack under the mouth. Default true. */
  stack?: boolean;
}

export interface Smoke2DOptions {
  width: number;
  height: number;
  /** The plane point at the grid's bottom left, in metres. */
  origin: [number, number];
  /** The grid's size in metres. */
  domain: [number, number];
  /** Default 20. */
  jacobi?: number;
  /** Default 1.6. */
  vorticity?: number;
  /** The wind that counts as a gale. Default 14 m/s. */
  gale?: number;
  /** The height where the wind reaches full speed. Default 350 m. */
  windHeight?: number;
}

export interface Smoke2D {
  readonly fluid: Fluid2DGL;
  /** r smoke, g heat. */
  readonly dye: Pair;
  /** r fineness, g churn, b soot; each times smoke. */
  readonly mark: Pair;
  sources: Smoke2DSource[];
  /** m/s; + blows to +x. */
  wind: number;
  readonly origin: readonly [number, number];
  readonly domain: readonly [number, number];
  /** Seconds of smoke time, for the billows. */
  readonly time: number;
  step(dt: number): void;
  /** Runs the smoke for a span at once, so a fresh sky starts full. */
  warm(seconds?: number, dt?: number): void;
  clear(): void;
  dispose(): void;
}

/* ---------- shared GLSL for the passes ---------- */
const SRC_GLSL = /* glsl */`
#define SM2_MAX ${SMOKE2D_MAX}
// a: x, top, mouth, speed. b: rate, heat, stack, 0. c: fine, churn, soot, surge.
uniform vec4 uSrcA[SM2_MAX], uSrcB[SM2_MAX], uSrcC[SM2_MAX];
uniform int uSrcN;
uniform vec2 uOrigin;
uniform float uTime;
// A mouth narrower than two cells still feeds two cells.
float sm2Mouth(int i) { return max(uSrcA[i].z, 1.2 * uDomain.x * uPx.x); }
// The stack wall widens toward the ground.
float sm2Shell(int i, float y) {
  if (uSrcB[i].z < 0.5 || y >= uSrcA[i].y - 1.0) return -1.0;
  return uSrcA[i].z * (1.15 + 0.3 * (1.0 - y / max(uSrcA[i].y, 1.0)));
}
float sm2H(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sm2N(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sm2H(i), sm2H(i + vec2(1, 0)), f.x), mix(sm2H(i + vec2(0, 1)), sm2H(i + vec2(1, 1)), f.x), f.y); }
`;

// Forces: heat lifts, eddies stir, the air eases to the wind, each mouth blows up.
const FORCE_FS = '#version 300 es\n' + FD_HEAD + SRC_GLSL + /* glsl */`
uniform sampler2D uDye, uMark;
uniform float uWind, uWindH;
// The curl of a noise field: eddies of one size, no sources or sinks.
vec2 eddy(vec2 p, float t) {
  const float e = 0.05;
  float n = sm2N(p + vec2(0.0, e) + t) - sm2N(p - vec2(0.0, e) + t);
  float m = sm2N(p + vec2(e, 0.0) + t) - sm2N(p - vec2(e, 0.0) + t);
  return vec2(n, -m) / (2.0 * e);
}
void main() {
  vec2 P = uOrigin + vUv * uDomain;
  vec2 v = texture(uVel, vUv).xy;
  vec4 d = texture(uDye, vUv);
  v.y += uDt * 2.2 * d.g;
  // Each smoke stirs eddies of its own size and strength.
  if (d.r > 0.02) {
    vec4 m = texture(uMark, vUv) / d.r;
    float fine = clamp(m.r, 0.0, 1.0), churn = clamp(m.g, 0.0, 2.0);
    float size = mix(110.0, 18.0, fine), spin = mix(0.08, 0.5, fine);
    vec2 f = eddy(P / size, uTime * spin) + 0.5 * eddy(P / (size * 0.45) + 9.0, uTime * spin * 1.7);
    v += uDt * f * churn * mix(3.0, 7.0, fine) * min(d.r, 1.5);
  }
  // The wind is weaker near the ground.
  float wAt = uWind * (0.5 + 0.5 * smoothstep(0.0, uWindH, P.y));
  v.x += (wAt - v.x) * (1.0 - exp(-uDt * 0.3));
  for (int i = 0; i < SM2_MAX; i++) {
    if (i >= uSrcN) break;
    float dx = abs(P.x - uSrcA[i].x), top = uSrcA[i].y;
    if (dx < sm2Mouth(i) * 0.9 && P.y > top - 1.0 && P.y < top + 8.0) v = mix(v, vec2(0.0, uSrcA[i].w), 1.0 - exp(-uDt * 6.0));
    if (dx < sm2Shell(i, P.y)) v = vec2(0.0);
  }
  if (P.y < uOrigin.y + 6.0) v.y = max(v.y, 0.0);
  outC = vec4(v, 0.0, 1.0);
}`;

// Sources: smoke and heat at each mouth. The mark pass stores whose smoke it is.
const SOURCE_FS = '#version 300 es\n' + FD_HEAD + SRC_GLSL + /* glsl */`
uniform sampler2D uDye;
uniform float uGale, uMarkPass;
void main() {
  vec2 P = uOrigin + vUv * uDomain;
  vec4 d = texture(uDye, vUv);
  // A gale mixes dry air in sooner, so the smoke thins faster.
  // The mark rides with the smoke, so it fades with it.
  float evap = exp(-uDt * (0.012 + 0.03 * uGale));
  if (uMarkPass > 0.5) d *= evap;
  else { d.r *= evap; d.g *= exp(-uDt * 0.045); }
  for (int i = 0; i < SM2_MAX; i++) {
    if (i >= uSrcN) break;
    float dx = abs(P.x - uSrcA[i].x), top = uSrcA[i].y, w = sm2Mouth(i);
    if (dx < w * 0.92 && P.y > top && P.y < top + 6.0) {
      float sg = uSrcC[i].w;
      // The feed surges, so the plume comes out in puffs.
      float surge = 0.55 + 0.9 * sm2N(vec2(dx * 0.05 + float(i) * 7.0, uTime * sg * 1.2 - float(i)));
      if (sg > 1.0) surge *= 1.6 * smoothstep(0.35, 0.6, fract(uTime * sg + float(i) * 0.37));
      // The rate is per mouth, so a narrow mouth feeds each cell harder.
      float feed = uSrcB[i].x * 29.1 / w * surge;
      if (uMarkPass > 0.5) d.rgb += uDt * 2.4 * feed * uSrcC[i].xyz;
      else { d.r += uDt * 2.4 * feed; d.g += uDt * 2.0 * feed * uSrcB[i].y; }
    }
    if (dx < sm2Shell(i, P.y)) d = vec4(0.0);
  }
  outC = min(d, vec4(16.0));
}`;

/* ---------- the draw ---------- */
/**
 * The smoke over a plane point. Paste SMOKE and smConsts() first.
 * smoke2d(P, S) gives premultiplied colour and cover; S is the sun direction.
 * S.xy lies in the plane; S.z points out of it.
 */
export const SMOKE2D_GLSL = /* glsl */`
uniform sampler2D tSm2Dye, tSm2Mark;
uniform vec2 uSm2Origin, uSm2Dom;
uniform float uSm2Time;
uniform vec3 uSm2SunC, uSm2SkyC;
float sm2Hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sm2Noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sm2Hash(i), sm2Hash(i + vec3(1, 0, 0)), f.x), mix(sm2Hash(i + vec3(0, 1, 0)), sm2Hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(sm2Hash(i + vec3(0, 0, 1)), sm2Hash(i + vec3(1, 0, 1)), f.x), mix(sm2Hash(i + vec3(0, 1, 1)), sm2Hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float sm2Fbm(vec3 p) { return 0.55 * sm2Noise(p) + 0.3 * sm2Noise(p * 2.07 + 3.1) + 0.15 * sm2Noise(p * 4.3 + 7.7); }
// Smoke at a plane point, in fluid units.
float smoke2dAt(vec2 P) {
  vec2 q = (P - uSm2Origin) / uSm2Dom;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
  // A dense core saturates, so it does not black out its neighbours.
  return 5.0 * (1.0 - exp(-texture(tSm2Dye, q).r / 5.0));
}
vec4 smoke2d(vec2 P, vec3 S) {
  float dens = smoke2dAt(P);
  if (dens < 0.003) return vec4(0.0);
  vec2 q = (P - uSm2Origin) / uSm2Dom;
  float raw = max(texture(tSm2Dye, q).r, 1e-3);
  vec3 mk = clamp(texture(tSm2Mark, q).rgb / raw, 0.0, 2.0);
  // Billows finer than the grid: fine smoke curls small, steam lumps large.
  float bs = mix(34.0, 9.0, mk.r);
  float n = sm2Fbm(vec3(P / bs, uSm2Time * mix(0.04, 0.2, mk.r)));
  float fine = mix(0.7 + 0.6 * n, smoothstep(0.3, 0.75, n) * 1.8, mk.r * 0.8);
  float tauV = dens * 2.2 * fine * (1.0 + mk.b);
  // Taps toward the sun: the smoke between shades this point.
  vec2 sd = normalize(S.xy + vec2(1e-4));
  float toSun = dens * 10.0 * abs(S.z);
  for (int k = 1; k <= 4; k++) toSun += smoke2dAt(P + sd * float(k * k) * 9.0) * float(k * k) * 9.0;
  float L = smLight(toSun * 0.008 * smAbsorb, smMulti, smPowder, smAmbient);
  // Smoke above shades the sky light, so the bellies go dark.
  float over = smoke2dAt(P + vec2(0.0, 30.0)) + smoke2dAt(P + vec2(0.0, 80.0));
  // Deep smoke scatters many times, so its sun light goes white.
  vec3 sunW = mix(uSm2SunC, vec3(dot(uSm2SunC, vec3(0.2126, 0.7152, 0.0722))), smoothstep(0.0, 4.0, toSun * 0.008));
  vec3 col = sunW * L * smPhase(S.z, smG) * 12.56637 + uSm2SkyC * 1.8 * (0.2 + 0.8 * exp(-over * 0.25));
  // Soot drinks the light.
  col *= mix(vec3(1.0), vec3(0.22, 0.2, 0.19), mk.b);
  float a = 1.0 - exp(-tauV);
  return vec4(col * a, a);
}
`;

/**
 * Binds the draw's uniforms and its two textures.
 * The program must be current; p.u comes from gl.js uniforms().
 */
export function setSmoke2D(gl: WebGL2RenderingContext, p: Prog, s: Smoke2D, light: { sun: number[]; sky: number[] }, units: [number, number] = [6, 7]): void {
  gl.activeTexture(gl.TEXTURE0 + units[0]);
  gl.bindTexture(gl.TEXTURE_2D, s.dye.r.tex);
  gl.uniform1i(p.u.tSm2Dye, units[0]);
  gl.activeTexture(gl.TEXTURE0 + units[1]);
  gl.bindTexture(gl.TEXTURE_2D, s.mark.r.tex);
  gl.uniform1i(p.u.tSm2Mark, units[1]);
  gl.uniform2f(p.u.uSm2Origin, s.origin[0], s.origin[1]);
  gl.uniform2f(p.u.uSm2Dom, s.domain[0], s.domain[1]);
  gl.uniform1f(p.u.uSm2Time, s.time);
  gl.uniform3f(p.u.uSm2SunC, light.sun[0], light.sun[1], light.sun[2]);
  gl.uniform3f(p.u.uSm2SkyC, light.sky[0], light.sky[1], light.sky[2]);
  gl.activeTexture(gl.TEXTURE0);
}

function link(gl: WebGL2RenderingContext, fs: string): Prog {
  const p = program(gl, TRI_VS, fs);
  if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(p.f) || gl.getProgramInfoLog(p.p) || 'smoke2d: link failed');
  return uniforms(gl, p);
}

export function createSmoke2D(gl: WebGL2RenderingContext, opts: Smoke2DOptions): Smoke2D {
  const { width, height, origin, domain } = opts;
  const gale = opts.gale ?? 14, windH = opts.windHeight ?? 350;
  const fluid = createFluid2DGL(gl, { width, height, domain, vorticity: opts.vorticity ?? 1.6, jacobi: opts.jacobi ?? 20, damping: 0.02, maxStepDt: 1 / 20 });
  const dye = fluid.pair(), mark = fluid.pair();
  const force = link(gl, FORCE_FS), source = link(gl, SOURCE_FS);
  const A = new Float32Array(SMOKE2D_MAX * 4), B = new Float32Array(SMOKE2D_MAX * 4), C = new Float32Array(SMOKE2D_MAX * 4);
  let time = 0;

  function packSources(list: Smoke2DSource[]): number {
    const n = Math.min(list.length, SMOKE2D_MAX);
    for (let i = 0; i < n; i++) {
      const s = list[i], o = i * 4;
      A[o] = s.x; A[o + 1] = s.top; A[o + 2] = s.mouth; A[o + 3] = s.speed;
      B[o] = s.rate; B[o + 1] = s.heat; B[o + 2] = s.stack === false ? 0 : 1; B[o + 3] = 0;
      C[o] = s.fine; C[o + 1] = s.churn; C[o + 2] = s.soot; C[o + 3] = s.surge;
    }
    return n;
  }
  function setSources(p: Prog, n: number) {
    gl.uniform4fv(p.u.uSrcA, A);
    gl.uniform4fv(p.u.uSrcB, B);
    gl.uniform4fv(p.u.uSrcC, C);
    gl.uniform1i(p.u.uSrcN, n);
    gl.uniform2f(p.u.uOrigin, origin[0], origin[1]);
    gl.uniform1f(p.u.uTime, time);
  }

  const self: Smoke2D = {
    fluid, dye, mark, origin, domain,
    sources: [],
    wind: 0,
    get time() { return time; },
    step(dt) {
      const n = packSources(self.sources);
      time += dt;
      fluid.step(dt, {
        onForce: (h, f) => {
          gl.useProgram(force.p);
          setSources(force, n);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, dye.r.tex);
          gl.uniform1i(force.u.uDye, 1);
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, mark.r.tex);
          gl.uniform1i(force.u.uMark, 2);
          gl.uniform1f(force.u.uWind, self.wind);
          gl.uniform1f(force.u.uWindH, windH);
          f.pass(force, f.vel.w, h);
          f.swapVel();
        },
        onAfterProject: (h, f) => {
          f.advect(dye, h);
          f.advect(mark, h);
          for (const [P, pass] of [[dye, 0], [mark, 1]] as const) {
            gl.useProgram(source.p);
            setSources(source, n);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, P.r.tex);
            gl.uniform1i(source.u.uDye, 1);
            gl.uniform1f(source.u.uGale, Math.abs(self.wind) / gale);
            gl.uniform1f(source.u.uMarkPass, pass);
            f.pass(source, P.w, h);
            const t = P.r; P.r = P.w; P.w = t;
          }
        },
      });
      gl.activeTexture(gl.TEXTURE0);
    },
    warm(seconds = 60, dt = 0.2) {
      fluid.clear();
      for (let t = 0; t < seconds; t += dt) self.step(dt);
    },
    clear() { fluid.clear(); },
    dispose() {
      free(gl, dye);
      free(gl, mark);
      gl.deleteProgram(force.p);
      gl.deleteProgram(source.p);
      fluid.dispose();
    },
  };
  return self;
}
