// Explosion: billowing eruptions and blasts as a 3D gas, for three.js on WebGL2 (stimming-fdso).
// The gas is fluid3d.ts. The lobes are volnoise.ts, carried by the gas. The smoke light is smoke.js.
// Volcano is the reference toy: the look started as its ash column.
// It takes three's namespace, so it imports no renderer.
//
// Use:
//   const ex = createExplosion(THREE, renderer, { cells: [48, 72, 48], tiles: 9, cell: 70, boxMin });
//   ex.set(kindValues('nuclear')); ex.fire('nuclear', { at: [0, 0, 0] });
//   ex.tick(dt);                       // each frame
// The host's shader pastes `${ex.head}${EX_NO_HOST}${EXPLOSION_GLSL}` and spreads ex.uniforms, then calls:
//   vec4 c = exMarch(eye, dir, tEnd, tHit);   // light, with cover in alpha
// A host with lights or masks of its own defines exLight() and exMask() in place of EX_NO_HOST.
import type * as Three from 'three';
import { createFluid3D } from './fluid3d.js';
import { EXPLOSION_FX, EXPLOSION_KINDS, EXPLOSION_SMOKE, type ExplosionKind, type ExplosionValues } from './explosion-fx.js';
import { SMOKE } from './smoke.js';
import { volTex } from './volnoise.js';

type V3 = readonly [number, number, number];

export type ExplosionOptions = {
  /** Cells in x, y and z, slices per atlas row, a cell's side and the box's low corner in world units. */
  cells: V3; tiles: number; cell: number; boxMin: V3;
  /** The world height of the ground, where dust lifts. Default: the box's floor. */
  floor?: number;
  /** The size of the noise volume. Default 64. */
  noise?: number;
  /** The gas stops rising between lo and hi, at rate per second. */
  ceiling?: { lo: number; hi: number; rate: number };
  /** The smoke leaves between lo and hi, at rate per second. */
  drain?: { lo: number; hi: number; rate: number };
};

/** The fire's own light, before its strength. */
const FIRE: V3 = [1, 0.33, 0.07];
const FAR = 1e9;

/** The host hooks for a host that needs none. */
export const EX_NO_HOST = /* glsl */`
vec3 exLight(vec3 p) { return vec3(0.0); }
float exMask(vec3 p) { return 1.0; }
`;

/** The march. It needs the gas head, exLight() (more light at a point) and exMask() (0 hides the smoke). */
export const EXPLOSION_GLSL = /* glsl */`${SMOKE}
precision highp sampler3D;
uniform sampler2D uExDye, uExOffA, uExOffB;
uniform sampler3D uExVol;
// Lobe size in cells, depth, fine detail; then the weights of the two noise sets.
uniform vec3 uExBil;
uniform vec2 uExBilW;
// Absorption, multi-scatter, powder, ambient floor; then the phase.
uniform vec4 uExSm;
uniform float uExSmG;
// Extinction per cell, flame, flame threshold, and how much thin smoke fades.
uniform vec4 uExK;
uniform vec3 uExTint, uExRampS, uExRampM, uExRampE;
// The fire's place, its light on the smoke, its light on the undersides, and its reach in world units.
uniform vec3 uExAt, uExGlow, uExUnder;
uniform float uExReach;
uniform vec3 uExSky, uExSun, uExSunD;
// Fire's blackbody ramp: end, mid, then start colour.
vec3 exRamp(float t) {
  vec3 c = mix(vec3(0.0), uExRampE, smoothstep(0.05, 0.35, t));
  c = mix(c, uExRampM, smoothstep(0.35, 0.65, t));
  return mix(c, uExRampS, smoothstep(0.65, 1.0, t));
}
// Round lobes that ride the gas, 0 in a crease and 1 on a crown.
// Two noise sets take turns: one swells while the other sinks.
float exLobes(vec3 c, bool fine) {
  vec3 a = (c + S(uExOffA, c).xyz) / uExBil.x, b = (c + S(uExOffB, c).xyz) / uExBil.x + 0.37;
  float n = max(texture(uExVol, a).b - (1.0 - uExBilW.x) * 0.7, texture(uExVol, b).b - (1.0 - uExBilW.y) * 0.7);
  if (fine) n += uExBil.z * ((uExBilW.x > uExBilW.y ? texture(uExVol, a * 3.7).g : texture(uExVol, b * 3.7).g) - 0.5);
  return n;
}
// The depth inside the billowed smoke: over 0 is smoke.
// Thin smoke that fades has shallow creases, so it does not break into balls.
float exBulge(float ash, float n) { return ash / (ash + 0.22) - uExBil.y * (1.0 - n) * (1.0 - 0.7 * uExK.w * smoothstep(0.28, 0.02, ash)); }
// How open a point is toward a light one lobe away.
float exOpen(vec3 c) { return 1.0 - smoothstep(-0.25, 0.4, exBulge(S(uExDye, c).r, exLobes(c, false))); }
// The light along the ray, cover in alpha; tHit is the first smoke.
vec4 exMarch(vec3 ro, vec3 rd, float tEnd, out float tHit) {
  tHit = -1.0;
  vec3 inv = 1.0 / rd, a = (BMIN - ro) * inv, b = (BMIN + NF * CELL - ro) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(min(hi.x, min(hi.y, hi.z)), tEnd);
  if (t1 <= t0) return vec4(0.0);
  const int N = 110;
  float ds = (t1 - t0) / 64.0, st = ds * 0.5, sc = st / CELL;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float tr = 1.0, t = t0 + j * ds;
  bool inside = false, sun = dot(uExSun, vec3(1.0)) > 0.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < N; i++) {
    if (tr < 0.01 || t > t1) break;
    vec3 p = ro + rd * t, c = (p - BMIN) / CELL;
    vec4 s = S(uExDye, c);
    float body = min(s.r, 3.0);
    if (body < 0.004 && s.g < 0.02) { t += ds; inside = false; continue; }
    float n = exLobes(c, true), f = exBulge(body, n);
    if (f > 0.0 && !inside) {
      // On entry, bisect back to the surface, so each lobe has a crisp edge.
      float a0 = max(t - st, t0), b0 = t;
      for (int k = 0; k < 3; k++) {
        float m = 0.5 * (a0 + b0);
        vec3 cm = (ro + rd * m - BMIN) / CELL;
        if (exBulge(S(uExDye, cm).r, exLobes(cm, true)) > 0.0) b0 = m; else a0 = m;
      }
      t = b0; p = ro + rd * t; c = (p - BMIN) / CELL;
      s = S(uExDye, c); body = min(s.r, 3.0);
      n = exLobes(c, true); f = exBulge(body, n);
    }
    inside = f > 0.0;
    float den = smoothstep(0.0, 0.14, f) * (0.6 + body) * 1.6 * exMask(p) * mix(1.0, smoothstep(0.0, 0.4, body), uExK.w);
    // Only the hottest gas glows; the smoke round it takes light.
    float ht = clamp((s.g - uExK.z) * 0.3, 0.0, 1.0);
    if (den < 0.002 && ht <= 0.0) { t += st; continue; }
    // Fire's smoke: three shadow taps toward the fire.
    vec3 Lv = uExAt - p;
    float dl = length(Lv);
    vec3 L = Lv / dl;
    float sh = S(uExDye, c + L * 1.2857).r * 0.5 + S(uExDye, c + L * 3.1429).r * 0.7 + S(uExDye, c + L * 6.4286).r * 1.2;
    // Each lobe shades itself: a short tap toward the fire, and one toward the sky.
    float toL = exOpen(c + L * 1.8571), toU = exOpen(c + vec3(0.0, 1.8571, 0.0));
    float crease = smoothstep(0.2, 0.65, n);
    float lt = smLight(sh * uExSm.x, uExSm.y, uExSm.z, uExSm.w) * (0.35 + 1.3 * toL);
    float r2 = uExReach * uExReach, rf = r2 / (dl * dl + r2);
    vec3 Li = uExGlow * rf * lt * smPhase(dot(rd, L), uExSmG) * 12.566;
    // Cool sky light on the crowns; the creases stay dark.
    float up = exp(-S(uExDye, c + vec3(0.0, 4.2857, 0.0)).r * 1.4);
    Li += uExSky * (0.08 + 0.35 * up + 1.3 * toU) * (0.15 + 0.85 * crease);
    // The glow of the ground and the air round the fire warms the lobes from below.
    Li += uExUnder * rf * toL * crease;
    if (sun) {
      float ss = S(uExDye, c + uExSunD * 2.0).r * 0.6 + S(uExDye, c + uExSunD * 5.0).r * 0.9 + S(uExDye, c + uExSunD * 10.0).r * 1.2;
      Li += uExSun * smLight(ss * uExSm.x, uExSm.y, uExSm.z, uExSm.w) * (0.1 + 1.2 * exOpen(c + uExSunD * 1.8571)) * (0.35 + 0.65 * crease) * smPhase(dot(rd, uExSunD), uExSmG * 0.5) * 12.566;
    }
    Li += exLight(p);
    // Fire's flame: emission tinted by heat, strongest in the hot core and in the creases.
    float rag = smoothstep(0.3, 0.7, 1.05 - n);
    vec3 Le = exRamp(ht) * pow(ht, 1.1) * 0.9 * uExK.y * (den + 0.15) * (0.25 + 1.2 * rag);
    float al = 1.0 - exp(-den * uExK.x * sc);
    // The hot core glows even where the smoke is thin.
    col += tr * (al * Li * uExTint + Le * (al + 0.21 * sc * smoothstep(0.3, 0.9, ht) * rag));
    tr *= 1.0 - al;
    if (tHit < 0.0 && al > 0.02) tHit = t;
    t += st;
  }
  if (tHit < 0.0) tHit = t0;
  return vec4(col, 1.0 - tr);
}
`;

// The jets: nozzle and radius, axis and length, then speed, heat and smoke a second.
// The blast: a ball of hot smoke that pushes out. The ground: a disc of dust that runs out along the floor.
const EMITTERS = /* glsl */`
uniform vec4 uJetP[2], uJetA[2], uJetK[2];
uniform vec4 uBall, uBallK, uGround;
uniform float uFloor;
// How much a point lies in jet i's core: 1 on the axis, 0 outside.
float inJet(int i, vec3 P) {
  vec3 d = P - uJetP[i].xyz;
  float t = dot(d, uJetA[i].xyz);
  if (t < -CELL || t > uJetA[i].w) return 0.0;
  float r = length(d - uJetA[i].xyz * t);
  return smoothstep(uJetP[i].w, uJetP[i].w * 0.35, r);
}
float inBall(vec3 P) { return uBallK.w * smoothstep(uBall.w, uBall.w * 0.6, length(P - uBall.xyz)); }
// The fire reaches past the smoke, so the ball's skin glows.
float inFire(vec3 P) { return uBallK.w * smoothstep(uBall.w * 1.35, uBall.w * 0.95, length(P - uBall.xyz)); }
// uGround: radius, layer depth, smoke a second, push.
float inDust(vec3 P) { return smoothstep(uGround.x, uGround.x * 0.5, length(P.xz - uBall.xz)) * smoothstep(uGround.y, 0.0, P.y - uFloor); }`;

const EMIT = /* glsl */`${EMITTERS}
uniform float uStep;
uniform vec2 uWind;
uniform vec4 uCeil;
float fl3Stuff(vec4 dye) { return clamp(dye.g * 0.5 + dye.r, 0.0, 1.0); }
void fl3Emit(inout vec3 v, vec3 P) {
  // The wind drags the gas; it grows with height.
  vec2 wv = uWind * (0.25 + 0.75 * smoothstep(0.0, 42.857 * CELL, P.y - BMIN.y));
  v.xz = mix(v.xz, wv, 1.0 - exp(-uStep * 0.12));
  // At the ceiling the gas stops rising and spreads sideways.
  v.y *= 1.0 - min(uStep * uCeil.z * smoothstep(uCeil.x, uCeil.y, P.y), 1.0);
  for (int i = 0; i < 2; i++) v = mix(v, uJetA[i].xyz * uJetK[i].x, inJet(i, P) * 0.9);
  vec3 d = P - uBall.xyz;
  v = mix(v, d / max(uBall.w, 1.0) * uBallK.x, inBall(P) * 0.5);
  if (uGround.w > 0.0) v.xz += d.xz / max(length(d.xz), CELL) * uGround.w * inDust(P) * uStep;
}`;

const SWELL = /* glsl */`
uniform float uSwell;
// Hot smoke swells as it mixes with cold air, not in the throat of a jet.
float fl3Swell(vec4 dye, ivec3 c) { return uSwell * min(dye.g, 3.0) * smoothstep(0.02, 0.3, dye.r) * smoothstep(4.0, 16.0, float(c.y)); }`;

// Dye: r smoke, g heat, b age.
const DYE = /* glsl */`${EMITTERS}
uniform float uDiss, uCool;
uniform vec3 uDrain;
uniform vec4 uCeil;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v = F(tVel, c).xyz;
  vec4 d = S(tDye, pc - v * uDt / CELL);
  float ash = d.r * max(1.0 - uDiss * uDt, 0.0), heat = d.g * max(1.0 - uCool * uDt, 0.0);
  float age = d.b + uDt, add = 0.0;
  // Only the nozzle loads the gas; the flow carries it up the jet.
  for (int i = 0; i < 2; i++) {
    float near = smoothstep(3.0 * CELL, CELL, dot(P - uJetP[i].xyz, uJetA[i].xyz));
    float k = inJet(i, P) * near * 2.5;
    heat += k * uJetK[i].y * uDt;
    add += k * uJetK[i].z * uDt;
  }
  // At the ceiling the gas is as warm as the air, so it stays there.
  heat *= 1.0 - min(uDt * uCeil.w * smoothstep(uCeil.x, uCeil.y, P.y), 1.0);
  float ball = inBall(P);
  heat = max(heat, uBallK.y * inFire(P));
  // The fire warms the dust, so the updraft feeds the stem.
  float dust = uGround.z * inDust(P) * (0.4 + 1.2 * vn3(P / CELL * 0.35 + uTime * 0.3)) * uDt;
  heat += dust * 0.8;
  add += max(uBallK.z * ball - ash, 0.0) + dust;
  ash += add;
  age = mix(age, 0.0, clamp(add / max(ash, 1e-3), 0.0, 1.0));
  ash *= 1.0 - min(uDt * uDrain.z * smoothstep(uDrain.x, uDrain.y, P.y), 1.0);
  // Gas fades out before it meets the walls and the roof.
  vec3 e = min(pc, NF - pc);
  float fade = smoothstep(0.0, 4.0, min(e.x, e.z)) * smoothstep(0.0, 4.0, e.y + (c.y < 4 ? 9.0 : 0.0));
  o = vec4(clamp(ash, 0.0, 6.0) * fade, clamp(heat, 0.0, 8.0) * fade, ash < 0.003 ? 0.0 : age, 0.0);
}`;

// Each cell keeps the way back to its rest place, in cells. A fresh set starts at 0.
const CARRY = /* glsl */`
uniform sampler2D tVel, tOff;
uniform float uDt, uFresh;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, d = F(tVel, c).xyz * uDt / CELL;
  o = vec4((uFresh > 0.5 ? vec3(0.0) : S(tOff, pc - d).xyz) - d, 0.0);
}`;

// OKLCH to linear sRGB, for Fire's ramp stops.
function oklch(L: number, C: number, h: number): V3 {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

export type Vent = { radius: number; length: number; speed: number; heat: number; smoke: number };

/** The vent's jet for a burst of size s from 0 to 1, with a share k of it still to come. World units are metres. */
export function ventJet(s: number, k: number): Vent {
  const R = Math.sqrt(3.5);
  return { radius: 80 + 70 * s, length: 450 + 500 * s * k, speed: (35 + 75 * s) * R * (0.5 + 0.5 * k), heat: 2 + 8 * k, smoke: (1.5 + 3 * s) * (0.3 + 0.7 * k) };
}

/** Seconds that a burst of size s feeds the column. */
export const ventTime = (s: number): number => 6 + 234 * s * s;

/** A blast t seconds after it goes off, for power p from 0 to 1. Lengths are in cells. */
export function blastAt(t: number, p: number) {
  const s = Math.cbrt(0.2 + 0.8 * p);
  return {
    /** The ball of hot smoke, held for the first third of a second. */
    radius: 8 * s, ball: t < 0.35 ? 1 : 0, out: 45 * s,
    /** Dust from the ground: it runs out at once, then the updraft lifts it into the stem. */
    dustRadius: (t < 5 ? 14 : 9) * s, dust: t < 5 ? 0.5 : 0.7 * Math.max(0, 1 - (t - 5) / 40), push: 70 * s * Math.max(0, 1 - t / 3),
    flash: Math.exp(-t / 0.6), heat: 2.2 * Math.exp(-t / 9),
    /** The fire's height over the ground: the ball climbs, then slows. */
    rise: s * (6 + 34 * (1 - Math.exp(-t / 26))),
  };
}

export function createExplosion(THREE: typeof Three, renderer: Three.WebGLRenderer, o: ExplosionOptions) {
  const vec4 = () => new THREE.Vector4(), vec3 = (v: V3 = [0, 0, 0]) => new THREE.Vector3(...v);
  const floor = o.floor ?? o.boxMin[1], ceil = o.ceiling ?? { lo: FAR, hi: 2 * FAR, rate: 0 }, drain = o.drain ?? { lo: FAR, hi: 2 * FAR, rate: 0 };
  /** What the gas passes read. */
  const G = {
    uJetP: { value: [vec4(), vec4()] }, uJetA: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, uJetK: { value: [vec4(), vec4()] },
    uBall: { value: new THREE.Vector4(0, floor, 0, 1) }, uBallK: { value: vec4() }, uGround: { value: new THREE.Vector4(1, o.cell * 2.5, 0, 0) }, uFloor: { value: floor },
    uStep: { value: 0 }, uWind: { value: new THREE.Vector2() }, uSwell: { value: 0 }, uDiss: { value: 0 }, uCool: { value: 0 },
    uCeil: { value: vec4() }, uDrain: { value: vec3([drain.lo, drain.hi, drain.rate]) },
  };
  const fluid = createFluid3D(THREE, renderer, {
    cells: o.cells, tiles: o.tiles, cell: o.cell, boxMin: o.boxMin, uniforms: G, emit: EMIT, dye: DYE, swell: SWELL, drift: 1 / 14,
    values: { weight: 0.4, turbFreq: 0.133 / o.cell, damping: 0.03, pressure: 18 },
  });

  /** What the host's march reads. */
  const uniforms = {
    uExDye: { value: fluid.dye }, uExOffA: { value: null as Three.Texture | null }, uExOffB: { value: null as Three.Texture | null },
    uExVol: { value: volTex(THREE, renderer, o.noise ?? 64) },
    uExBil: { value: vec3() }, uExBilW: { value: new THREE.Vector2(1, 0) }, uExSm: { value: vec4() }, uExSmG: { value: 0 }, uExK: { value: vec4() },
    // Fire's wood ramp and smoke tint, at the middle Temperature.
    uExRampS: { value: vec3(oklch(0.93, 0.11, 95)) }, uExRampM: { value: vec3(oklch(0.72, 0.19, 52)) }, uExRampE: { value: vec3(oklch(0.6, 0.24, 30)) },
    uExTint: { value: vec3() },
    uExAt: { value: vec3() }, uExGlow: { value: vec3() }, uExUnder: { value: vec3() }, uExReach: { value: 28.571 * o.cell },
    uExSky: { value: vec3([0.085, 0.1, 0.155]) }, uExSun: { value: vec3() }, uExSunD: { value: vec3([0, 1, 0]) },
  };

  const [NX, NY, NZ] = o.cells, W = NX * o.tiles, H = NZ * Math.ceil(NY / o.tiles);
  const grid = () => {
    const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    t.texture.generateMipmaps = false;
    return t;
  };
  type Pair = [Three.WebGLRenderTarget, Three.WebGLRenderTarget];
  // Two noise sets, each with a grid to read and one to write.
  const off: [Pair, Pair] = [[grid(), grid()], [grid(), grid()]];
  const carryU = { tVel: { value: null as Three.Texture | null }, tOff: { value: null as Three.Texture | null }, uDt: { value: 0 }, uFresh: { value: 0 } };
  const mCarry = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fluid.head + CARRY, uniforms: carryU, depthTest: false, depthWrite: false });

  const v: ExplosionValues = { ...EXPLOSION_FX.defaults };
  /** New knob values; the next step and the next frame read them. */
  function set(next: Readonly<Partial<Record<string, number>>> = {}) {
    for (const k of Object.keys(v) as (keyof ExplosionValues)[]) { const x = next[k]; if (typeof x === 'number') v[k] = x; }
    fluid.set({ buoyancy: v.buoyancy, turbulence: v.turbulence, vorticity: v.vorticity });
    G.uSwell.value = v.swell; G.uCool.value = v.cooling; G.uDiss.value = v.fallout;
    // The knob's ceiling is a share of its height deep; the host's own ceiling stands when the knob is 0.
    if (v.ceiling > 0) G.uCeil.value.set(floor + v.ceiling * o.cell, floor + v.ceiling * 1.35 * o.cell, 1.2, 0.5);
    else G.uCeil.value.set(ceil.lo, ceil.hi, ceil.rate, 0);
    uniforms.uExBil.value.set(v.lobe, v.depth, v.fine);
    uniforms.uExK.value.set(v.extinction, v.flame, v.flameAt, v.fade);
    uniforms.uExTint.value.set(...oklch(0.8, 0.03, 50)).multiplyScalar(v.albedo);
  }
  /** The smoke light's numbers, in the keys of SMOKE_FX. */
  function smoke(s: Readonly<Record<keyof typeof EXPLOSION_SMOKE, number>>) {
    uniforms.uExSm.value.set(s.absorb, s.multi, s.powder, s.ambient);
    uniforms.uExSmG.value = s.g;
  }
  set(); smoke(EXPLOSION_SMOKE);

  /** Points the march at the newest grids. */
  function bind() {
    uniforms.uExDye.value = fluid.dye;
    uniforms.uExOffA.value = off[0][0].texture;
    uniforms.uExOffB.value = off[1][0].texture;
  }
  bind();

  let turn = 0;
  // Moves the noise with the gas. A set starts afresh while it is hidden.
  function carry(dt: number) {
    const was = turn;
    turn = (turn + dt / v.life) % 1;
    carryU.tVel.value = fluid.vel;
    carryU.uDt.value = dt;
    const w = off.map((pair, i) => {
      const a = (was + i * 0.5) % 1, b = (turn + i * 0.5) % 1;
      carryU.uFresh.value = b < a ? 1 : 0;
      carryU.tOff.value = pair[0].texture;
      fluid.pass(mCarry, pair[1]);
      pair.reverse();
      return 1 - Math.abs(2 * b - 1);
    }) as [number, number];
    const m = Math.max(w[0], w[1]);
    uniforms.uExBilW.value.set(w[0] / m, w[1] / m);
  }

  /** Sets jet 0 or 1: the nozzle, its axis, then its flow. */
  function jet(i: 0 | 1, at: V3, axis: V3, j: Vent) {
    G.uJetP.value[i]!.set(at[0], at[1], at[2], j.radius);
    G.uJetA.value[i]!.set(axis[0], axis[1], axis[2], j.length);
    G.uJetK.value[i]!.set(j.speed, j.heat, j.smoke, 0);
  }
  const STILL: Vent = { radius: 1, length: 0, speed: 0, heat: 0, smoke: 0 };

  /** The fire's light on the smoke: its place, its steady heat and its flash. */
  function glow(at: V3, heat: number, flash: number) {
    uniforms.uExAt.value.set(...at);
    uniforms.uExGlow.value.set(...FIRE).multiplyScalar(heat * 2.2 + flash * 6);
    uniforms.uExUnder.value.set(...FIRE).multiplyScalar(heat * 0.35 + flash * 1.5);
    light.at = at; light.heat = heat; light.flash = flash;
  }
  /** The fire's light now, for the host's own ground and sky. */
  const light = { at: [0, 0, 0] as V3, heat: 0, flash: 0 };

  let shot: { kind: ExplosionKind; at: V3; power: number; age: number } | null = null;
  /** Sets a whole eruption or blast off. at is on the ground; power runs from 0 to 1. */
  function fire(kind: ExplosionKind, { at = [0, floor, 0], power = 0.6 }: { at?: V3; power?: number } = {}) {
    shot = { kind, at, power: Math.min(1, Math.max(0, power)), age: 0 };
  }
  function play(dt: number) {
    if (!shot) return;
    const { kind, at, power: p, age: t } = shot;
    if (kind === 'eruption') {
      const all = ventTime(p), k = Math.max(0, 1 - t / all);
      jet(0, at, [0, 1, 0], k > 0 ? ventJet(p, k) : STILL);
      const heat = 0.25 * k + 1.3 * Math.max(0, 1 - t / (2 + 8.5 * p));
      glow([at[0], at[1] + 140 + 280 * Math.min(1.4, Math.max(0, heat - 0.2)), at[2]], heat, (0.3 + 0.7 * p) * Math.exp(-t / 0.5));
    } else {
      const b = blastAt(t, p), C = o.cell;
      G.uBall.value.set(at[0], at[1] + b.radius * C * 0.8, at[2], b.radius * C);
      G.uBallK.value.set(b.out, 8, 4.5, b.ball);
      G.uGround.value.set(b.dustRadius * C, C * 2.5, b.dust, b.push);
      glow([at[0], at[1] + b.rise * C, at[2]], b.heat, b.flash);
    }
    shot.age += dt;
  }

  /** One step of dt seconds. A shot runs at its kind's pace. */
  function step(real: number) {
    const dt = shot ? real * EXPLOSION_KINDS[shot.kind].pace : real;
    play(dt);
    G.uStep.value = dt;
    fluid.step(dt);
    carry(dt);
    bind();
    renderer.setRenderTarget(null);
  }
  let acc = 0;
  /** Banks dt seconds and takes fixed steps, `most` at once at most. */
  function tick(dt: number, fixed = 1 / 30, most = 2) {
    acc = Math.min(acc + dt, fixed * most);
    while (acc >= fixed) { step(fixed); acc -= fixed; }
  }

  /** Empties the grid and ends the shot. */
  function clear() {
    shot = null; turn = 0; acc = 0;
    jet(0, [0, 0, 0], [0, 1, 0], STILL); jet(1, [0, 0, 0], [0, 1, 0], STILL);
    G.uBallK.value.set(0, 0, 0, 0); G.uGround.value.set(1, o.cell * 2.5, 0, 0);
    glow([0, floor, 0], 0, 0);
    fluid.clear();
    const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of off.flat()) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setRenderTarget(null);
    renderer.setClearColor(c, a);
  }
  clear();

  function dispose() {
    for (const t of off.flat()) t.dispose();
    mCarry.dispose();
    fluid.dispose();
  }

  return {
    fluid, uniforms, light, wind: G.uWind.value,
    /** The gas grid's lookups: paste it before EXPLOSION_GLSL. */
    head: fluid.head,
    set, smoke, jet, glow, fire, step, tick, clear, dispose,
    /** Seconds on the shot's own clock since it went off, or -1 with none. */
    get age() { return shot ? shot.age : -1; },
  };
}
export type Explosion = ReturnType<typeof createExplosion>;
