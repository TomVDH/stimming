// Cooling towers steam, method 1: a 2D fluid in the tower plane (shared/fluid2d.ts).
// Heat lifts the steam, the air eases to the wind, each mouth blows up.
import { TRI_VS, program, uniforms } from '../../shared/gl.js';
import type { Pair, Prog } from '../../shared/gl.js';
import { createFluid2DGL, FD_HEAD } from '../../shared/fluid2d.js';
import type { Fluid2DGL } from '../../shared/fluid2d.js';
import { TOWER_GLSL, SOURCES_GLSL } from './scene.ts';
import type { SteamMethod } from './scene.ts';

// The fluid covers the plumes' reach: 1.6 km across, 800 m up.
const ORIGIN = [-800, 0], DOMAIN: [number, number] = [1600, 800];

/* ---------- the steam's own passes ---------- */
// Forces: heat lifts the steam, the air eases to the wind, each mouth blows up.
const FORCE_FS = '#version 300 es\n' + FD_HEAD + TOWER_GLSL + SOURCES_GLSL + /* glsl */`
// A mouth narrower than two cells still feeds two cells.
float mouthW(int i) { return max(SRC[i].z, 1.2 * uDomain.x * uPx.x); }
uniform sampler2D uDye, uMark;
uniform float uWind, uTime;
uniform vec2 uOrigin;
float sH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sH(i), sH(i + vec2(1, 0)), f.x), mix(sH(i + vec2(0, 1)), sH(i + vec2(1, 1)), f.x), f.y); }
// The curl of a noise field: eddies of one size, no sources or sinks.
vec2 eddy(vec2 p, float t) {
  const float e = 0.05;
  float n = sN(p + vec2(0.0, e) + t) - sN(p - vec2(0.0, e) + t);
  float m = sN(p + vec2(e, 0.0) + t) - sN(p - vec2(e, 0.0) + t);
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
  float wAt = uWind * (0.5 + 0.5 * smoothstep(0.0, 350.0, P.y));
  v.x += (wAt - v.x) * (1.0 - exp(-uDt * 0.3));
  for (int i = 0; i < NSRC; i++) {
    float dx = abs(P.x - SRC[i].x), top = SRC[i].y;
    // The exhaust leaves the mouth at its own speed.
    if (dx < mouthW(i) * 0.9 && P.y > top - 1.0 && P.y < top + 8.0) v = mix(v, vec2(0.0, SRC[i].w), 1.0 - exp(-uDt * 6.0));
    // The shell is solid.
    if (P.y < top - 1.0 && dx < srcShell(i, P.y)) v = vec2(0.0);
  }
  if (P.y < 6.0) v.y = max(v.y, 0.0);
  outC = vec4(v, 0.0, 1.0);
}`;
// Sources: steam and heat at each mouth; steam evaporates, heat mixes away.
// Dye: r steam, g heat.
const SOURCE_FS = '#version 300 es\n' + FD_HEAD + TOWER_GLSL + SOURCES_GLSL + /* glsl */`
// A mouth narrower than two cells still feeds two cells.
float mouthW(int i) { return max(SRC[i].z, 1.2 * uDomain.x * uPx.x); }
uniform sampler2D uDye;
uniform float uTime, uGale, uMarkPass;
uniform vec2 uOrigin;
float sH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sH(i), sH(i + vec2(1, 0)), f.x), mix(sH(i + vec2(0, 1)), sH(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 P = uOrigin + vUv * uDomain;
  vec4 d = texture(uDye, vUv);
  // A gale mixes dry air in sooner, so the steam goes faster.
  // The mark rides with the steam, so it fades with it.
  float evap = exp(-uDt * (0.012 + 0.03 * uGale));
  if (uMarkPass > 0.5) d *= evap;
  else { d.r *= evap; d.g *= exp(-uDt * 0.045); }
  for (int i = 0; i < NSRC; i++) {
    float dx = abs(P.x - SRC[i].x), top = SRC[i].y, w = mouthW(i);
    if (dx < w * 0.92 && P.y > top && P.y < top + 6.0) {
      // The feed surges, so the plume comes out in puffs.
      float surge = 0.55 + 0.9 * sN(vec2(dx * 0.05 + float(i) * 7.0, uTime * SRC3[i].w * 1.2 - float(i)));
      // A fast puffer chops its feed into separate puffs.
      if (SRC3[i].w > 1.0) surge *= 1.6 * smoothstep(0.35, 0.6, fract(uTime * SRC3[i].w + float(i) * 0.37));
      // The rate counts steam per mouth, so a narrow mouth feeds each cell harder.
      float feed = SRC2[i].x * 29.1 / w * surge;
      // The mark pass stores whose smoke this is: r fineness, g churn, b soot.
      if (uMarkPass > 0.5) d.rgb += uDt * 2.4 * feed * SRC3[i].xyz;
      else { d.r += uDt * 2.4 * feed; d.g += uDt * 2.0 * feed * SRC2[i].y; }
    }
    if (P.y < top && dx < srcShell(i, P.y)) d = vec4(0.0);
  }
  outC = min(d, vec4(16.0));
}`;


const STEAM_GLSL = `
uniform sampler2D tDye, tMark;
uniform vec2 uOrigin, uDom;
// Steam at a plane point, in fluid units.
float steamAt(vec2 P) {
  vec2 q = (P - uOrigin) / uDom;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
  // A dense jet core saturates, so it does not black out its neighbours.
  return 5.0 * (1.0 - exp(-texture(tDye, q).r / 5.0));
}
// The steam over P: premultiplied colour and cover.
vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd) {
  float dens = steamAt(P);
  if (dens < 0.003) return vec4(0.0);
  // Fine billows the grid is too coarse to carry.
  vec2 q = (P - uOrigin) / uDom;
  float raw = max(texture(tDye, q).r, 1e-3);
  vec3 mk = clamp(texture(tMark, q).rgb / raw, 0.0, 2.0);
  // Fine smoke breaks into small sharp curls; tower steam into soft lumps.
  float bs = mix(34.0, 9.0, mk.r);
  float n = cvFbm(vec3(P / bs, uTime * mix(0.04, 0.2, mk.r)));
  float fine = mix(0.7 + 0.6 * n, smoothstep(0.3, 0.75, n) * 1.8, mk.r * 0.8);
  float tauV = dens * 2.2 * fine * (1.0 + mk.b);
  // Taps toward the sun, across the plane: the steam between shades this point.
  vec2 sd = normalize(S.xy + vec2(1e-4));
  float toSun = dens * 10.0 * abs(S.z);
  for (int k = 1; k <= 4; k++) toSun += steamAt(P + sd * float(k * k) * 9.0) * float(k * k) * 9.0;
  float L = smLight(toSun * 0.008 * smAbsorb, smMulti, smPowder, smAmbient);
  // Steam above shades the sky light, so the bellies go dark.
  float over = steamAt(P + vec2(0.0, 30.0)) + steamAt(P + vec2(0.0, 80.0));
  // Deep steam scatters many times, so its sun light goes white.
  vec3 sunW = mix(uSunC, vec3(dot(uSunC, vec3(0.2126, 0.7152, 0.0722))), smoothstep(0.0, 4.0, toSun * 0.008));
  // Thick steam still glows grey from the sky all round.
  vec3 col = sunW * L * smPhase(S.z, smG) * 12.56637 + uSkyC * 1.8 * (0.2 + 0.8 * exp(-over * 0.25));
  // Soot drinks the light: dark grey-brown, not white.
  col *= mix(vec3(1.0), vec3(0.22, 0.2, 0.19), mk.b);
  float a = 1.0 - exp(-tauV);
  return vec4(col * a, a);
}

`;

export interface Fluid2DSteamOptions { width: number; height: number; jacobi: number; vorticity: number }

/** The 2D fluid steam. The toy runs 320 x 160 cells; the spike runs more. */
export function fluid2dSteam({ width, height, jacobi, vorticity }: Fluid2DSteamOptions): SteamMethod {
  let fluid: Fluid2DGL | null = null, dye: Pair | null = null, mark: Pair | null = null, force: Prog | null = null, source: Prog | null = null;
  let gl: WebGL2RenderingContext | null = null, simT = 0, wind = 0;
  // One fluid step: forces, projection, then the steam rides the flow.
  function step(dt: number, windMs: number) {
    if (!gl || !fluid || !dye || !mark || !force || !source) return;
    const g = gl, D = dye, M = mark, F = force, Src = source;
    simT += dt;
    wind = windMs;
    fluid.step(dt, {
      onForce: (h, f) => {
        g.useProgram(F.p);
        g.activeTexture(g.TEXTURE1);
        g.bindTexture(g.TEXTURE_2D, D.r.tex);
        g.uniform1i(F.u.uDye, 1);
        g.activeTexture(g.TEXTURE2);
        g.bindTexture(g.TEXTURE_2D, M.r.tex);
        g.uniform1i(F.u.uMark, 2);
        g.uniform1f(F.u.uWind, wind);
        g.uniform1f(F.u.uTime, simT);
        g.uniform2f(F.u.uOrigin, ORIGIN[0], ORIGIN[1]);
        f.pass(F, f.vel.w, h);
        f.swapVel();
      },
      onAfterProject: (h, f) => {
        f.advect(D, h);
        f.advect(M, h);
        for (const [P, pass] of [[D, 0], [M, 1]] as const) {
          g.useProgram(Src.p);
          g.activeTexture(g.TEXTURE1);
          g.bindTexture(g.TEXTURE_2D, P.r.tex);
          g.uniform1i(Src.u.uDye, 1);
          g.uniform1f(Src.u.uTime, simT);
          g.uniform1f(Src.u.uGale, Math.abs(wind) / 14);
          g.uniform1f(Src.u.uMarkPass, pass);
          g.uniform2f(Src.u.uOrigin, ORIGIN[0], ORIGIN[1]);
          f.pass(Src, P.w, h);
          const t = P.r; P.r = P.w; P.w = t;
        }
      },
    });
  }
  return {
    glsl: STEAM_GLSL,
    textures: { tDye: () => (dye ? dye.r.tex : null), tMark: () => (mark ? mark.r.tex : null) },
    uniforms: { uOrigin: () => ORIGIN, uDom: () => DOMAIN },
    boot(context) {
      gl = context;
      fluid = createFluid2DGL(context, { width, height, domain: DOMAIN, vorticity, jacobi, damping: 0.02, maxStepDt: 1 / 20 });
      dye = fluid.pair();
      mark = fluid.pair();
      const mk = (fs: string) => {
        const p = program(context, TRI_VS, fs);
        if (!context.getProgramParameter(p.p, context.LINK_STATUS)) throw new Error(context.getShaderInfoLog(p.f) || 'link failed');
        return uniforms(context, p);
      };
      force = mk(FORCE_FS);
      source = mk(SOURCE_FS);
    },
    step,
    // A fresh sky: run the steam for a minute at once.
    warm(windMs) {
      fluid?.clear();
      for (let t = 0; t < 60; t += 0.2) step(0.2, windMs);
    },
  };
}
