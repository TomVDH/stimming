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
// A ground or sky shader may also paste SHOCK_GLSL and spread ex.shock.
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
  /** What one unit of the knobs' lengths is, in world units. Default: a cell. A finer grid keeps the same unit. */
  unit?: number;
  /** The march's steps through the box. Default 64. */
  steps?: number;
  /** The size of the noise volume. Default 64. */
  noise?: number;
  /** The gas stops rising between lo and hi, at rate per second. */
  ceiling?: { lo: number; hi: number; rate: number };
  /** The smoke leaves between lo and hi, at rate per second. */
  drain?: { lo: number; hi: number; rate: number };
};

/** The mean of volnoise.ts's Worley channels. */
const VOL_MEAN = '0.4900';
/** A noise set's weight at a share of its life: 0 when it starts afresh. Two sets half a life apart have squares that add up to 1. */
export const billowWeight = (life: number): number => Math.abs(Math.sin(Math.PI * life));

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
uniform sampler2D uExDye, uExOffA, uExOffB, uExFull;
uniform sampler3D uExVol;
// Lobe size in cells, depth, fine detail; then the weights of the two noise sets.
uniform vec3 uExBil;
uniform vec2 uExBilW;
// Absorption, multi-scatter, powder, ambient floor; then the phase.
uniform vec4 uExSm;
uniform float uExSmG;
// Extinction per cell, flame, flame threshold, and how much thin smoke fades.
uniform vec4 uExK;
// Cells in one unit, and the march's steps through the box.
uniform float uExUnit, uExSteps;
// Brown gas in the hot smoke, the ground's light from below, and a third size of lobe.
uniform float uExNitro, uExMicro, uExFloor, uExTongue;
// Paint: 1 reads the heat as a third pigment, of this colour.
uniform float uExPaint;
uniform vec3 uExThird;
uniform vec3 uExBounce;
// The smoke's colour, dust's, and steam's.
uniform vec3 uExTint, uExDust, uExSteam, uExRampS, uExRampM, uExRampE;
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
// Two noise sets take turns: one swells while the other sinks. The squares of their weights add up to 1.
// oa and ob are the gas's drift at the point; close neighbours share them.
float exLobes(vec3 c, vec3 oa, vec3 ob, bool fine) {
  vec3 a = (c + oa) / uExBil.x, b = (c + ob) / uExBil.x + 0.37;
  // The sum round the mean keeps its spread at every weight, so the smoke never fills in or thins out with the turn.
  float n = ${VOL_MEAN} + dot(uExBilW, vec2(texture(uExVol, a).b, texture(uExVol, b).b) - ${VOL_MEAN});
  if (fine) n += uExBil.z * dot(uExBilW, vec2(texture(uExVol, a * 3.7).g, texture(uExVol, b * 3.7).g) - ${VOL_MEAN});
  if (fine && uExMicro > 0.0) n += uExMicro * dot(uExBilW, vec2(texture(uExVol, a * 9.1).g, texture(uExVol, b * 9.1).g) - ${VOL_MEAN});
  return n;
}
// Smoke and steam at a cell: how much, then the share that is steam.
vec2 exBody(vec4 s) { float a = s.r + s.b; return vec2(a, s.b / max(a, 1e-4)); }
// Tongues of fire that ride the gas: 0 is a dark gap full of soot, 1 is the bright heart.
float exTongues(vec3 c, vec3 oa, vec3 ob) {
  vec3 a = (c + oa) / uExBil.x, b = (c + ob) / uExBil.x + 0.37;
  float fa = texture(uExVol, a * 1.7).r, fb = texture(uExVol, b * 1.7).r;
  vec2 g = vec2(texture(uExVol, a * 4.6 + fa * 0.2).g, texture(uExVol, b * 4.6 + fb * 0.2).g), h = vec2(texture(uExVol, a * 11.0 + g.x * 0.12).g, texture(uExVol, b * 11.0 + g.y * 0.12).g);
  // Bright sheets stand where the noise folds.
  vec2 f = 0.45 + (vec2(fa, fb) - 0.74) * 2.6 + (0.82 - abs(g * 2.0 - 1.0) - 0.62) * 1.5 + (0.2 - abs(h * 2.0 - 1.0)) * 0.7;
  return clamp(0.45 + dot(f - 0.45, uExBilW), 0.0, 1.0);
}
// The depth inside the billowed smoke: over 0 is smoke. Steam has soft, shallow lobes.
// Thin smoke that fades has shallow creases, so it does not break into balls.
float exBulge(vec2 b, float n) { return b.x / (b.x + 0.22) - uExBil.y * (1.0 - n) * (1.0 - 0.7 * uExK.w * smoothstep(0.28, 0.02, b.x)) * (1.0 - 0.9 * b.y); }
float exThick(vec3 c) { vec4 s = S(uExDye, c); return s.r + s.b; }
// How open a point is toward a light one lobe away.
float exOpen(vec3 c, vec3 oa, vec3 ob) { return 1.0 - smoothstep(-0.25, 0.4, exBulge(exBody(S(uExDye, c)), exLobes(c, oa, ob, false))); }
// The light along the ray, cover in alpha; tHit is the first smoke.
vec4 exMarch(vec3 ro, vec3 rd, float tEnd, out float tHit) {
  tHit = -1.0;
  vec3 inv = 1.0 / rd, a = (BMIN - ro) * inv, b = (BMIN + NF * CELL - ro) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(min(hi.x, min(hi.y, hi.z)), tEnd);
  if (t1 <= t0) return vec4(0.0);
  int N = int(uExSteps * 1.72);
  float ds = (t1 - t0) / uExSteps, st = ds * 0.5, sc = st / (CELL * uExUnit);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float tr = 1.0, t = t0 + j * ds;
  bool inside = false, sun = dot(uExSun, vec3(1.0)) > 0.0, fire = dot(uExGlow, vec3(1.0)) > 0.004;
  vec3 col = vec3(0.0), Li = vec3(0.0);
  ivec3 blocks = (ivec3(NX, NY, NZ) + 7) / 8;
  int lit = -9;
  float last = ds;
  for (int i = 0; i < N; i++) {
    if (tr < 0.01 || t > t1) break;
    vec3 p = ro + rd * t, c = (p - BMIN) / CELL;
    // An empty block of cells is crossed in one step.
    ivec3 bl = clamp(ivec3(floor(c / 8.0)), ivec3(0), blocks - 1);
    if (texelFetch(uExFull, ivec2(bl.y * blocks.x + bl.x, bl.z), 0).r < 1.0) {
      vec3 out3 = ((vec3(bl) + step(vec3(0.0), rd)) * 8.0 - c) * CELL * inv;
      // It lands on the ray's own steps again, so a block that fills or empties does not shift the grain.
      t = t0 + j * ds + (floor((t + max(min(out3.x, min(out3.y, out3.z)), 0.0) - t0 - j * ds) / st) + 1.0) * st;
      last = st;
      inside = false;
      continue;
    }
    vec4 s = S(uExDye, c);
    vec2 bd = exBody(s);
    float body = min(bd.x, 3.0);
    if (body < 0.004 && s.g < 0.02) { t += ds; last = ds; inside = false; continue; }
    vec3 oa = S(uExOffA, c).xyz, ob = S(uExOffB, c).xyz;
    float n = exLobes(c, oa, ob, true), f = exBulge(vec2(body, bd.y), n);
    if (f > 0.0 && !inside) {
      // On entry, bisect back to the surface, so each lobe has a crisp edge.
      float a0 = max(t - last, t0), b0 = t;
      for (int k = 0; k < 4; k++) {
        float m = 0.5 * (a0 + b0);
        vec3 cm = (ro + rd * m - BMIN) / CELL;
        if (exBulge(exBody(S(uExDye, cm)), exLobes(cm, oa, ob, true)) > 0.0) b0 = m; else a0 = m;
      }
      t = b0; p = ro + rd * t; c = (p - BMIN) / CELL;
      s = S(uExDye, c); bd = exBody(s); body = min(bd.x, 3.0);
      n = exLobes(c, oa, ob, true); f = exBulge(vec2(body, bd.y), n);
    }
    inside = f > 0.0;
    float den = smoothstep(0.0, 0.14, f) * (0.6 + body) * 1.6 * exMask(p) * mix(1.0, smoothstep(0.0, 0.4, body), uExK.w);
    // Only the hottest gas glows; the smoke round it takes light.
    float ht = clamp((s.g - uExK.z) * 0.3, 0.0, 1.0);
    last = st;
    if (den < 0.002 && ht <= 0.0) { t += st; continue; }
    // The light changes little from step to step, so every second step takes it again.
    if (i - lit > 1) {
    lit = i;
    // Fire's smoke: three shadow taps toward the fire.
    vec3 Lv = uExAt - p;
    float dl = length(Lv);
    vec3 L = Lv / dl;
    vec3 Lu = L * uExUnit;
    float sh = fire ? exThick(c + Lu * 1.2857) * 0.5 + exThick(c + Lu * 3.1429) * 0.7 + exThick(c + Lu * 6.4286) * 1.2 : 0.0;
    // Each lobe shades itself: a short tap toward the fire, and one toward the sky.
    float toL = fire ? exOpen(c + Lu * 1.8571, oa, ob) : 0.0, toU = exOpen(c + vec3(0.0, 1.8571 * uExUnit, 0.0), oa, ob);
    float crease = mix(smoothstep(0.2, 0.65, n), 0.9, bd.y * 0.85);
    float lt = smLight(sh * uExSm.x, uExSm.y, uExSm.z, uExSm.w) * (0.35 + 1.3 * toL);
    float r2 = uExReach * uExReach, rf = r2 / (dl * dl + r2);
    Li = uExGlow * rf * lt * smPhase(dot(rd, L), uExSmG) * 12.566;
    // Cool sky light on the crowns; the creases stay dark.
    float up = exp(-exThick(c + vec3(0.0, 4.2857 * uExUnit, 0.0)) * 1.4);
    Li += uExSky * (0.08 + 0.35 * up + 1.3 * toU) * (0.15 + 0.85 * crease);
    // The glow of the ground and the air round the fire warms the lobes from below.
    Li += uExUnder * rf * toL * crease;
    if (sun) {
      vec3 Su = uExSunD * uExUnit;
      float ss = exThick(c + Su * 2.0) * 0.6 + exThick(c + Su * 5.0) * 0.9 + exThick(c + Su * 10.0) * 1.2;
      Li += uExSun * smLight(ss * uExSm.x, uExSm.y, uExSm.z, uExSm.w) * (0.1 + 1.2 * exOpen(c + Su * 1.8571, oa, ob)) * (0.35 + 0.65 * crease) * smPhase(dot(rd, uExSunD), uExSmG * 0.5) * 12.566;
    }
    // Sunlit ground lights the undersides, less and less with height.
    if (uExBounce.g > 0.0) Li += uExBounce * exOpen(c - vec3(0.0, 1.8571 * uExUnit, 0.0), oa, ob) * crease * (0.25 + 0.75 / (1.0 + pow((p.y - uExFloor) / (uExReach * 0.5), 2.0)));
    }
    // Fire's flame: emission tinted by heat, strongest in the hot core and in the creases.
    float rag = smoothstep(0.3, 0.7, 1.05 - n);
    vec3 Le = exRamp(ht) * pow(ht, 1.1) * 0.9 * uExK.y * (den + 0.15) * (0.25 + 1.2 * rag);
    if (uExTongue > 0.0 && ht > 0.0) {
      float tongue = exTongues(c, oa, ob), hot = clamp(ht * 1.3 * tongue, 0.0, 1.0);
      // Burning fuel: deep red at the edges, orange in the body, yellow only in the bright heart.
      vec3 fuel = mix(mix(vec3(0.8, 0.07, 0.008), vec3(1.0, 0.26, 0.035), smoothstep(0.1, 0.45, hot)), vec3(1.0, 0.56, 0.15), smoothstep(0.5, 1.0, hot));
      Le = mix(Le, fuel * (0.14 + 1.55 * hot * hot) * smoothstep(0.05, 0.28, hot) * uExK.y * min(den + 0.15, 1.25), uExTongue);
    }
    float al = 1.0 - exp(-den * uExK.x * sc);
    // The hot core glows even where the smoke is thin.
    // Dust is brown, steam is white, and the rest is the smoke's own colour.
    vec3 tint = mix(mix(uExTint, uExDust, clamp(s.a / max(s.r, 1e-3), 0.0, 1.0)), uExSteam, bd.y);
    // Pigments keep a clear edge between them.
    if (uExPaint > 0.5) tint = mix(mix(uExTint, uExDust, smoothstep(0.25, 0.6, s.a / max(s.r, 1e-3))), uExThird, smoothstep(0.25, 0.6, s.g / max(s.r, 1e-3)));
    // A fireball burns the air to brown nitrogen dioxide; it pales as the gas cools and water condenses.
    tint *= mix(vec3(1.0), vec3(0.74, 0.44, 0.22), uExNitro * smoothstep(0.35, 2.6, s.g) * (1.0 - bd.y));
    col += tr * (al * (Li + exLight(p)) * tint + Le * (al + 0.21 * sc * smoothstep(0.3, 0.9, ht) * rag));
    tr *= 1.0 - al;
    if (tHit < 0.0 && al > 0.02) tHit = t;
    t += st;
  }
  if (tHit < 0.0) tHit = t0;
  return vec4(col, 1.0 - tr);
}
`;

/**
 * The shock wave: a clear shell of pressed air, and the ring of dust it lifts from flat ground.
 * It needs the gas head for vn3(), and the uniforms of ex.shock.
 */
export const SHOCK_GLSL = /* glsl */`
// The centre on the ground and the front's radius; then the strength of the shell and of the dust.
uniform vec4 uExFront;
uniform vec2 uExFrontK;
// The ground's height under a front that starts in the air.
uniform float uExFrontY;
// How much the ray grazes the shell, 0 to 1; off gets the way that it bends the ray.
float exShell(vec3 ro, vec3 rd, out vec3 off) {
  off = vec3(0.0);
  float R = uExFront.w;
  vec3 q = ro - uExFront.xyz;
  if (uExFrontK.x <= 0.0 || dot(q, q) < R * R) return 0.0;
  vec3 m = q - rd * dot(q, rd);
  float b = length(m), w = R * 0.014 + 14.0, d = (b - R) / w;
  // Sharp on the outside, soft on the inside.
  float g = (d > 0.0 ? exp(-d * d * 3.0) : exp(d * 0.55)) * smoothstep(0.0, R * 0.05, m.y + uExFront.y - uExFrontY);
  off = m / max(b, 1.0) * g * uExFrontK.x;
  return g * uExFrontK.x;
}
// The dust between a and b along the ray, over what lies behind.
vec4 exDustSpan(vec3 ro, vec3 rd, float a, float b, float R, float W, float H, vec3 light) {
  if (b <= a) return vec4(0.0);
  const int N = 9;
  float ds = (b - a) / float(N), tr = 1.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 col = vec3(0.0);
  for (int i = 0; i < N; i++) {
    vec3 p = ro + rd * (a + (float(i) + j) * ds) - vec3(uExFront.x, uExFrontY, uExFront.z);
    float r = length(p.xz), back = (R - r) / W;
    if (back < 0.0 || back > 1.0) continue;
    // The puffs stand still on the ground while the front runs over them.
    float n = vn3(p * 0.011) * 0.6 + vn3(p * 0.031 + 7.0) * 0.4;
    float top = H * (0.35 + 1.5 * n) * smoothstep(0.0, 0.08, back) * (1.0 - 0.6 * back);
    float den = smoothstep(top, top * 0.35, p.y) * exp(-back * 2.6) * uExFrontK.y;
    float al = 1.0 - exp(-den * ds * 0.012);
    col += tr * al * light * (0.55 + 0.6 * clamp(p.y / H, 0.0, 1.0)) * (0.7 + 0.5 * n);
    tr *= 1.0 - al;
  }
  return vec4(col, 1.0 - tr);
}
// The dust ring in light: front is its near side, back its far side. Cover stands in alpha.
void exDust(vec3 ro, vec3 rd, float tEnd, vec3 light, out vec4 front, out vec4 back) {
  front = back = vec4(0.0);
  float high = uExFront.y - uExFrontY, R = sqrt(max(uExFront.w * uExFront.w - high * high, 0.0)), W = 160.0 + R * 0.16, H = 45.0 + R * 0.022, hi = H * 1.9;
  if (uExFrontK.y <= 0.0 || R <= 0.0 || abs(rd.y) < 1e-5) return;
  float y0 = (uExFrontY + hi - ro.y) / rd.y, y1 = (uExFrontY - ro.y) / rd.y;
  float t0 = max(min(y0, y1), 0.0), t1 = min(max(y0, y1), tEnd);
  vec2 q = ro.xz - uExFront.xz;
  float A = dot(rd.xz, rd.xz), B = dot(q, rd.xz), C = dot(q, q), D = B * B - A * (C - R * R);
  if (t1 <= t0 || D <= 0.0) return;
  float s = sqrt(D), a = (-B - s) / A, b = (-B + s) / A, in0 = R - W, E = B * B - A * (C - in0 * in0);
  // A ray that misses the hollow crosses one span; the rest cross two.
  if (E <= 0.0 || in0 <= 0.0) { front = exDustSpan(ro, rd, max(a, t0), min(b, t1), R, W, H, light); return; }
  float e = sqrt(E);
  front = exDustSpan(ro, rd, max(a, t0), min((-B - e) / A, t1), R, W, H, light);
  back = exDustSpan(ro, rd, max((-B + e) / A, t0), min(b, t1), R, W, H, light);
}
`;

/**
 * Dust thrown up where there is no air: each grain flies its own arc and no cloud forms.
 * It is exact: the speed that brings a grain to a point says how much dust is there.
 * It pastes after EXPLOSION_GLSL and takes its sun, its sky and its fire. It needs the uniforms of ex.fan.
 */
export const FAN_GLSL = /* glsl */`
// Seconds since the shot, half the pull, the top speed, and how thick the dust is.
uniform vec4 uExFan;
// fine 0 is a cheap reading, for shadows.
float exFanAt(vec3 p, bool fine) {
  float t = uExFan.x;
  vec3 v = (p + vec3(0.0, uExFan.y * t * t, 0.0)) / t;
  float sp = length(v), k = sp / uExFan.z;
  if (p.y < 0.0 || k > 1.0) return 0.0;
  vec3 d = v / max(sp, 1e-3);
  float wide = 0.05 + 0.13 * (1.0 - k), lean = (d.y - 0.74) / wide;
  if (abs(lean) > 3.2) return 0.0;
  // Rays: some ways throw far more dust than others.
  vec2 h = d.xz / max(length(d.xz), 1e-3) + 7.31;
  float ray = vn3(vec3(h * 5.0, d.y * 2.0)) * 0.42 + vn3(vec3(h * 17.0, d.y * 5.0 + 4.0)) * 0.34 + (fine ? vn3(vec3(h * 53.0, d.y * 14.0 + 7.0)) : 0.5) * 0.24;
  float clump = fine ? vn3(d * 9.0 + k * 5.0) * 0.5 + vn3(d * 31.0 + k * 14.0) * 0.5 : 0.5;
  lean -= 0.1 * (ray - 0.5) / wide;
  return exp(-lean * lean) * (0.06 + 9.0 * ray * ray * ray * ray) * (0.15 + 2.2 * clump * clump) * smoothstep(1.0, 0.93, k) * (0.35 + 0.65 * k);
}
// The dust along a ray, cover in alpha. at is where the shot went off.
vec4 exFan(vec3 ro, vec3 rd, vec3 at, float tEnd) {
  float t = uExFan.x, R = uExFan.z * t;
  if (uExFan.w <= 0.0 || t <= 0.0) return vec4(0.0);
  vec3 q = ro - at + vec3(0.0, uExFan.y * t * t, 0.0);
  float b = dot(q, rd), D = b * b - dot(q, q) + R * R;
  if (D <= 0.0) return vec4(0.0);
  float a = max(-b - sqrt(D), 0.0), z = min(-b + sqrt(D), tEnd);
  if (z <= a) return vec4(0.0);
  const int N = 44;
  float ds = (z - a) / float(N), tr = 1.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), thick = uExFan.w / (t * (1.0 + 0.012 * t * t));
  vec3 col = vec3(0.0);
  for (int i = 0; i < N; i++) {
    vec3 p = ro + rd * (a + (float(i) + j) * ds) - at;
    float den = exFanAt(p, true) * thick;
    if (den * ds < 2e-3) continue;
    // The sun lights it, then the sky and the fire where there are any.
    float sh = 0.0;
    for (int k = 1; k < 3; k++) sh += exFanAt(p + uExSunD * R * 0.09 * float(k), false) * thick * R * 0.1;
    float al = 1.0 - exp(-den * ds);
    vec3 Lf = uExAt - ro - rd * (a + (float(i) + j) * ds);
    float r2 = uExReach * uExReach;
    col += tr * al * uExDust * (uExSun * (0.12 + exp(-sh * 0.9)) * 0.9 + uExSky * (0.25 + 0.75 * exp(-sh * 0.5)) + uExGlow * exp(-sh) * r2 / (dot(Lf, Lf) + r2) * 0.5);
    tr *= 1.0 - al;
    if (tr < 0.01) break;
  }
  return vec4(col, 1.0 - tr);
}
`;

// The jets: nozzle and radius, axis and length, then speed, heat and smoke a second.
// The blast: a ball of hot smoke that pushes out. The ground: a disc of dust that runs out along the floor.
const EMITTERS = /* glsl */`
uniform vec4 uJetP[2], uJetA[2], uJetK[2];
uniform vec4 uBall, uBallK, uGround;
// A hollow column of water: radius, wall, speed, then smoke a second.
uniform vec4 uTube;
// How high the water has been thrown, in units.
uniform float uTubeTop, uFloor, uUnit;
// How far the column leans out for each unit of height, and air drawn into the ball a second.
uniform float uFlare, uSink;
// The ball's shape: how flat it is, how much it breaks into rays, and its push upward.
uniform vec3 uShape;
// A wall of rock that bursts along x: half its length, its height, how far along it has gone (0 to 1), and dust a second; then its push outward and up.
uniform vec4 uWall;
uniform vec2 uWallPush;
// How much a point lies in jet i's core: 1 on the axis, 0 outside.
float inJet(int i, vec3 P) {
  vec3 d = P - uJetP[i].xyz;
  float t = dot(d, uJetA[i].xyz);
  if (t < -CELL || t > uJetA[i].w) return 0.0;
  float r = length(d - uJetA[i].xyz * t);
  return smoothstep(uJetP[i].w, uJetP[i].w * 0.35, r);
}
// A chemical fireball is lumpy; a nuclear one is round.
float ballR(vec3 P) {
  vec3 d = (P - uBall.xyz) * vec3(1.0, uShape.x, 1.0);
  float r = length(d);
  return uShape.y > 0.0 ? r / mix(1.0, 0.62 + 0.75 * vn3(d / max(r, 1.0) * 2.6 + 4.0) + 0.35 * (vn3(d / max(r, 1.0) * 7.0 + 9.0) - 0.5), min(uShape.y, 1.0)) : r;
}
float inBall(vec3 P) { return uBallK.w * smoothstep(uBall.w, uBall.w * 0.6, ballR(P)); }
// The fire reaches past the smoke, so the ball's skin glows.
float inFire(vec3 P) { return uBallK.w * smoothstep(uBall.w * 1.35, uBall.w * 0.95, ballR(P)); }
float inTube(vec3 P, float top) {
  float h = (P.y - uFloor) / uUnit;
  // The column leans out a little toward its top.
  return smoothstep(uTube.y, uTube.y * 0.3, abs(length(P.xz - uBall.xz) - uTube.x * (1.0 + h * 0.012) - h * uFlare)) * smoothstep(top, top * 0.7, h);
}
// How much a point lies in the bursting wall. It breaks out in lumps, not as one sheet.
float inWall(vec3 P) {
  vec3 d = (P - vec3(0.0, uFloor, uBall.z)) / uUnit;
  float x = d.x + uWall.x, gone = uWall.z * uWall.x * 2.0;
  if (uWall.w <= 0.0 || x < 0.0 || x > gone) return 0.0;
  float lump = smoothstep(0.35, 0.75, vn3(vec3(d.x * 0.55, d.y * 0.35, 3.0)));
  return (0.12 + 1.3 * lump) * smoothstep(0.0, 1.0, x) * smoothstep(gone, gone - 1.5, x) * smoothstep(uWall.y, uWall.y * 0.6, d.y) * smoothstep(2.2, 0.6, abs(d.z - 0.6));
}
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
  if (uBallK.w > 0.0) {
    // Thrown dirt goes out in rays, some fast and some slow.
    float ray = mix(1.0, 0.25 + 2.6 * pow(vn3(normalize(d + 1e-3) * 5.5 + 11.0), 2.0), uShape.y);
    v = mix(v, d / max(uBall.w, 1.0) * uBallK.x * ray + vec3(0.0, uShape.z * ray, 0.0), inBall(P) * 0.5);
  }
  if (uTube.z > 0.0) v = mix(v, vec3(d.x, 0.0, d.z) / max(length(d.xz), CELL) * uTube.z * (0.05 + uFlare + 0.75 * smoothstep(0.72, 1.0, (P.y - uFloor) / uUnit / uTubeTop)) + vec3(0.0, uTube.z, 0.0), inTube(P, uTubeTop) * 0.8);
  if (uWallPush.x > 0.0) { float k = inWall(P); v += vec3((vn3(P / uUnit * 0.5) - 0.5) * 0.6, uWallPush.y, uWallPush.x) * vec3(uWallPush.x, 1.0, 1.0) * k * uStep; }
  if (uGround.w > 0.0) v.xz += d.xz / max(length(d.xz), CELL) * uGround.w * inDust(P) * uStep;
}`;

const SWELL = /* glsl */`${EMITTERS}
uniform float uSwell;
// Hot smoke swells as it mixes with cold air, not in the throat of a jet.
// The water column pushes up through a solid floor, so its foot is a source.
float fl3Swell(vec4 dye, ivec3 c) {
  float gush = uTube.z > 0.0 ? uTube.z / (4.0 * uUnit) * inTube(BMIN + (vec3(c) + 0.5) * CELL, 5.0) : 0.0;
  // An implosion eats the air at its middle.
  if (uSink > 0.0) gush -= uSink * smoothstep(uUnit * 3.2, uUnit * 1.2, length(BMIN + (vec3(c) + 0.5) * CELL - uBall.xyz));
  return gush + uSwell * min(dye.g, 3.0) * smoothstep(0.02, 0.3, dye.r) * smoothstep(4.0, 16.0, float(c.y) / uUnit * CELL);
}`;

// Dye: r smoke, g heat, b steam, a the part of the smoke that is dust.
const DYE = /* glsl */`${EMITTERS}
uniform float uDiss, uCool, uPaint, uBoil;
uniform vec3 uDrain;
uniform vec4 uCeil;
uniform sampler2D uLift;
// Humidity; then the shock's cloud: its outer radius, its depth and how dense it is.
uniform float uMoist;
uniform vec3 uDome;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v = F(tVel, c).xyz;
  vec4 d = S(tDye, pc - v * uDt / CELL);
  float ash = d.r * max(1.0 - uDiss * uDt, 0.0), heat = d.g * max(1.0 - uCool * uDt, 0.0);
  float add = 0.0;
  // Only the nozzle loads the gas; the flow carries it up the jet.
  for (int i = 0; i < 2; i++) {
    float near = smoothstep(3.0 * CELL, CELL, dot(P - uJetP[i].xyz, uJetA[i].xyz));
    float k = inJet(i, P) * near * 2.5;
    heat += k * uJetK[i].y * uDt;
    add += k * uJetK[i].z * uDt;
  }
  // At the ceiling the gas is as warm as the air, so it stays there.
  heat *= 1.0 - min(uDt * uCeil.w * smoothstep(uCeil.x, uCeil.y, P.y), 1.0);
  // Water freezing in the cap gives off heat, in patches: each one pushes up a new tower.
  if (uBoil > 0.0) {
    float high = smoothstep(0.55, 0.85, (P.y - uFloor) / (uCeil.x - uFloor)), spot = vn3(P / uUnit * 0.17 + vec3(0.0, -uTime * 0.05, uTime * 0.035)) * 0.65 + vn3(P / uUnit * 0.41 + 5.0 + uTime * 0.04) * 0.35;
    float warm = uBoil * high * smoothstep(0.5, 0.72, spot) * smoothstep(0.08, 0.5, ash);
    heat += max(warm - heat, 0.0) * (1.0 - exp(-uDt * 0.9));
    // The same water thickens the cloud, so the cap does not thin out as it grows.
    add += warm * 0.11 * uDt * smoothstep(1.6, 0.5, ash);
  }
  float ball = inBall(P);
  // Paint: the ball holds three pigments side by side. The heat channel carries the third.
  vec3 share = vec3(0.0);
  if (uPaint > 0.5 && ball > 0.0) { float k = vn3(normalize(P - uBall.xyz + 1e-3) * 2.7 + 6.0); share = vec3(0.0, smoothstep(0.57, 0.6, k), smoothstep(0.43, 0.4, k)); }
  heat = uPaint > 0.5 ? heat + share.z * max(uBallK.z * ball - ash, 0.0) : max(heat, uBallK.y * inFire(P));
  // The fire warms the dust, so the updraft feeds the stem.
  float dust = uGround.z * inDust(P) * (0.4 + 1.2 * vn3(P / CELL * 0.35 + uTime * 0.3)) * uDt;
  heat += dust * 0.8;
  if (uWall.w > 0.0) dust += uWall.w * inWall(P) * uDt;
  if (uTube.w > 0.0) add += uTube.w * inTube(P, 5.0) * (0.5 + vn3(P / uUnit * 0.6 + uTime)) * uDt;
  float puff = max(uBallK.z * ball - ash, 0.0);
  add += puff + dust;
  float drain = 1.0 - min(uDt * uDrain.z * smoothstep(uDrain.x, uDrain.y, P.y), 1.0), keep = max(1.0 - uDiss * uDt, 0.0) * drain;
  ash = (ash + add) * drain;
  float dirt = d.a * keep + dust + puff * share.y;
  // Damp air that the cloud lifts turns to mist, in the layers where the air was damp.
  // Behind the shock front the air is thin and cold, so a white dome stands there for a moment.
  float mist = 0.0;
  if (uMoist > 0.0) {
    float lift = -F(uLift, c).y * CELL / uUnit, home = (P.y - uFloor) / uUnit - lift;
    vec4 at = (vec4(home) - vec4(13.0, 20.5, 28.0, 37.0)) / vec4(1.1, 0.9, 1.2, 1.6);
    vec4 on = exp(-at * at);
    // Damp air lies in patches, so no ring is whole.
    float patchy = smoothstep(0.22, 0.62, vn3(vec3(P.x, home * 3.0 * uUnit, P.z) / uUnit * 0.13 + 3.0));
    mist = uMoist * 1.1 * max(max(on.x, on.y), max(on.z, on.w)) * smoothstep(1.2, 4.0, lift) * smoothstep(1.2, 0.3, heat) * patchy;
  }
  if (uDome.z > 0.0) {
    float r = length(P - vec3(uBall.x, uFloor, uBall.z)) / uUnit;
    mist = max(mist, uDome.z * smoothstep(uDome.x + 0.8, uDome.x - 2.2, r + 1.6 * (vn3(P / uUnit * 0.7) - 0.5)) * smoothstep(uDome.x - uDome.y, uDome.x - uDome.y * 0.7, r));
  }
  mist = mix(d.b, mist, 1.0 - exp(-uDt * (mist > d.b ? 9.0 : 1.6)));
  // Gas fades out before it meets the walls and the roof.
  vec3 e = min(pc, NF - pc);
  float fade = smoothstep(0.0, 4.0, min(e.x, e.z)) * smoothstep(0.0, 4.0, e.y + (c.y < 4 ? 9.0 : 0.0));
  o = vec4(clamp(ash, 0.0, 6.0) * fade, clamp(heat, 0.0, 8.0) * fade, mist * fade, clamp(dirt, 0.0, 6.0) * fade);
}`;

// Each cell keeps the way back to its rest place, in cells. A fresh set starts at 0.
const CARRY = /* glsl */`
uniform sampler2D tVel, tOff;
uniform float uDt, uKeep;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, d = F(tVel, c).xyz * uDt / CELL;
  o = vec4(S(tOff, pc - d).xyz * uKeep - d, 0.0);
}`;

// One texel for each block of 8 cells a side: over 1 when the block, or a cell next to it, holds smoke or fire.
const FULL = /* glsl */`
uniform sampler2D tDye;
out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  int bx = (NX + 7) / 8;
  ivec3 lo = ivec3(q.x % bx, q.x / bx, q.y) * 8 - 1;
  float m = 0.0;
  for (int z = 0; z < 10; z++) for (int y = 0; y < 10; y++) for (int x = 0; x < 10; x++) { vec4 s = F(tDye, lo + ivec3(x, y, z)); m = max(m, max((s.r + s.b) * 250.0, s.g * 50.0)); }
  o = vec4(m);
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

/** One moment of a blast. Lengths are in units, speeds in world units a second. */
export type BlastFrame = {
  /** The ball of hot smoke: radius, height, how it pushes out, its heat and smoke. on is 0 once it has gone off. */
  radius: number; height: number; on: number; out: number; hot: number; smoke: number;
  /** Where the ball stands from the middle, in x and z; then how flat it is, how much it breaks into rays, and its push upward. */
  shift: readonly [number, number]; shape: readonly [number, number, number];
  /** A bursting wall: half its length, its height, how far along it has gone, dust a second; then its push outward and up. */
  wall: readonly [number, number, number, number]; wallPush: readonly [number, number];
  /** How far the column leans out for each unit of height; air drawn in a second; the height the shock starts at, in units. */
  flare: number; sink: number; burst: number;
  /** When the shock starts. */
  start: number;
  /** How far the smoke's colour goes to another, and that colour. */
  pale: number; other: V3;
  /** Dust or spray on the ground: radius, how much, and its push outward. */
  dustRadius: number; dust: number; push: number;
  /** A hollow column of water: radius, wall, speed, smoke. */
  tube: readonly [number, number, number, number];
  /** How high that column stands, in units. */
  tubeTop: number;
  /** The gas that breaks out through the column, as jet 0; then how far along x it stands from the middle, in units. */
  jet: Vent | null; jetX: number;
  /** The shock's cloud: radius, depth, density. */
  dome: readonly [number, number, number];
  /** How much of the smoke's weight pulls. */
  pull: number;
  /** Light: the flash, the fire's heat, and its height. */
  flash: number; heat: number; rise: number;
};
const ease = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Every kind that goes off at once. */
export type Blast = Exclude<ExplosionKind, 'eruption'>;

/** A blast t seconds on its own clock after it goes off, for power p from 0 to 1. unit is a length unit in world units. */
export function blastAt(kind: Blast, t: number, p: number, unit = 70): BlastFrame {
  const s = Math.cbrt(0.2 + 0.8 * p);
  const none = { tube: [1, 1, 0, 0], jet: null, jetX: 0, dome: [0, 1, 0], pull: 1, tubeTop: 5, shift: [0, 0], shape: [1, 0, 0], start: 0, pale: 0, other: [0.9, 0.88, 0.84], wall: [1, 1, 0, 0], wallPush: [0, 0], flare: 0, sink: 0, burst: 0 } as const;
  const rise = s * (6 + 34 * (1 - Math.exp(-t / 26)));
  if (kind === 'desert') return {
    ...none, radius: 8 * s, height: 6.4 * s, on: t < 0.35 ? 1 : 0, out: 45 * s, hot: 8, smoke: 4.5,
    // Dust runs out at once, then the updraft lifts it into the stem.
    dustRadius: (t < 5 ? 14 : 9.5) * s, dust: t < 5 ? 0.6 : 0.8 * Math.max(0, 1 - (t - 5) / 42), push: 70 * s * Math.max(0, 1 - t / 3),
    flash: Math.exp(-t / 0.9), heat: 2.2 * Math.exp(-t / 9), rise,
  };
  if (kind === 'ocean') return {
    ...none, radius: 10 * s, height: 7 * s, on: t < 0.4 ? 1 : 0, out: 40 * s, hot: 8, smoke: 4,
    dustRadius: (t < 6 ? 15 : 7.5) * s, dust: t < 6 ? 0.35 : 0.55 * Math.max(0, 1 - (t - 6) / 45), push: 60 * s * Math.max(0, 1 - t / 4),
    flash: Math.exp(-t / 1.4), heat: 2.8 * Math.exp(-t / 12), rise,
  };
  if (kind === 'fertilizer') {
    // A shed burns with grey smoke. Then the whole store goes off at once.
    const FROM = 5, lit = t - FROM, quiet = lit < 0, u = Math.max(0, lit);
    const ruin = quiet ? 0 : ease(9, 14, u) * Math.max(0, 1 - u / 60);
    return {
      ...none, start: FROM, pale: 1 - ease(0.5, 2.2, lit), other: quiet ? [0.36, 0.345, 0.33] : [0.11, 0.075, 0.055], radius: 8 * s, height: 4.6 * s, on: !quiet && lit < 0.3 ? 1 : 0, out: 85 * s, hot: 4.9, smoke: 5.5, shape: [1, 0.9, 30 * s],
      dustRadius: (u < 4 ? 14 : 9) * s, dust: quiet ? 0 : u < 4 ? 0.9 : Math.max(0.85 * Math.max(0, 1 - (u - 4) / 30), 0.22 * ruin), push: quiet ? 0 : 110 * s * Math.max(0, 1 - u / 3),
      jet: quiet ? { radius: 1.9 * unit, length: 3 * unit, speed: 85 + 25 * Math.sin(t * 5), heat: 5, smoke: 2.2 } : ruin > 0 ? { radius: 2.2 * unit, length: 2.5 * unit, speed: 50, heat: 1.6 * ruin, smoke: 0 } : null,
      // Damp sea air: a white dome swells and is gone in a moment.
      dome: quiet ? [0, 1, 0] : [s * (6 + 25 * (1 - Math.exp(-u / 0.8))), s * (3 + 4 * ease(0.2, 1.6, u)), 1.1 * ease(0.22, 0.5, u) * (1 - ease(1.3, 2.7, u))],
      flash: quiet ? 0 : 0.42 * Math.exp(-u / 0.24), heat: quiet ? 0.25 : 1.7 * Math.exp(-u / 2.6), rise: quiet ? 2 : s * (6 + 34 * (1 - Math.exp(-u / 26))),
    };
  }
  if (kind === 'bomb') return {
    ...none, radius: 5.5 * s, height: 2.4 * s, on: t < 0.55 ? 1 : 0, out: 330 * s, hot: 7 * (1 - ease(0.1, 0.3, t)), smoke: 6, shape: [1, 1, 330 * s],
    dustRadius: (t < 1.5 ? 10 : 6) * s, dust: 2.4 * Math.max(0, 1 - t / 6), push: 80 * s * Math.max(0, 1 - t / 1.5),
    flash: 0.7 * Math.exp(-t / 0.12), heat: 1.7 * Math.exp(-t / 0.7), rise: s * (3 + 14 * (1 - Math.exp(-t / 12))),
  };
  if (kind === 'oil') {
    // The tank keeps burning after the first ball has gone up.
    const k = Math.max(0, 1 - t / 75);
    return {
      ...none, radius: 7 * s, height: 5 * s, on: t < 0.5 ? 1 : 0, out: 60 * s, hot: 8, smoke: 3, shape: [1, 0.8, 45 * s],
      dustRadius: 5 * s, dust: 0, push: 0,
      jet: k > 0 ? { radius: 5.2 * s * unit, length: 5 * unit, speed: 75 * s * (0.45 + 0.55 * k), heat: 9 * k, smoke: 5 * k } : null,
      flash: 0.35 * Math.exp(-t / 0.4), heat: 2.2 * Math.exp(-t / 9) + 1.1 * k * k, rise: 5 + 12 * Math.exp(-(((t - 9) / 9) ** 2)),
    };
  }
  if (kind === 'gas') return {
    ...none, radius: 9 * s, height: 6 * s, on: t < 0.5 ? 1 : 0, out: 60 * s, hot: 8, smoke: 1.7, shape: [1, 0.7, 25 * s],
    dustRadius: 9 * s, dust: 0.22 * Math.max(0, 1 - t / 14), push: 40 * s * Math.max(0, 1 - t / 2),
    flash: 0.45 * Math.exp(-t / 0.5), heat: 3 * Math.exp(-t / 9), rise,
  };
  if (kind === 'fuelair') {
    // First the fuel drifts out as a low, pale mist. Then all of it burns at once.
    const lit = t - 2.6, mist = lit < 0;
    return {
      ...none, start: 2.6, pale: mist ? 1 : 0, radius: s * (mist ? 3 + 11 * ease(0, 2.4, t) : 14), height: mist ? 1.2 : 2.6, on: lit < 0.4 ? 1 : 0, out: mist ? 24 : 70 * s, hot: mist ? 0 : 8, smoke: mist ? 0.55 : 2.2,
      shape: mist ? [3.2, 0.9, 0] : [2.1, 0.8, 60 * s],
      dustRadius: 14 * s, dust: mist ? 0 : 0.5 * Math.max(0, 1 - lit / 12), push: mist ? 0 : 90 * s * Math.max(0, 1 - lit / 2),
      flash: mist ? 0 : 0.75 * Math.exp(-lit / 0.35), heat: mist ? 0 : 2.8 * Math.exp(-lit / 5), rise: s * (3 + 28 * (1 - Math.exp(-Math.max(0, lit) / 20))),
    };
  }
  if (kind === 'quarry') {
    // Each hole blows its plug up as a thin geyser, one after the next. The face behind it bursts out and the rock slides down.
    const HOLES = 9, GAP = 0.3, end = HOLES * GAP, n = Math.min(HOLES - 1, Math.floor(t / GAP)), since = t - n * GAP;
    const odd = (k: number) => { const x = Math.sin((n + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    const half = 15.5 * s, face = Math.min(1, Math.max(0, t - 0.25) / end), late = t - end;
    return {
      ...none, radius: (1.15 + 0.5 * odd(1)) * (0.8 + 0.3 * p), height: 6.6, on: t < end && since < 0.15 ? 1 : 0, out: 16, hot: 0.1, smoke: 4.5,
      shape: [0.45, 0, (700 + 620 * odd(2)) * (0.75 + 0.35 * p)], shift: [(-1 + (2 * (n + 0.5)) / HOLES) * half + (odd(3) - 0.5) * 0.8, -3.9],
      dustRadius: 1, dust: 0, push: 0,
      wall: [half, 6.2, face, 4 * Math.max(0, 1 - Math.max(0, late) / 3)], wallPush: [250 * (0.7 + 0.5 * p) * Math.max(0, 1 - Math.max(0, late) / 2.4), 46 * Math.max(0, 1 - Math.max(0, late) / 0.8)],
      pull: 0.25 + 0.75 * ease(end, end + 3, t), flash: 0.02 * Math.exp(-t / 0.2), heat: 0.05 * Math.exp(-t / 0.5), rise: 5,
    };
  }
  if (kind === 'fireworks') {
    // The store burns with thick white smoke. A few big puffs follow the first; the coloured shells are the host's.
    const PUFFS = [[0, 0], [3.4, -7], [6.8, 6], [10.5, -2], [15, 8]] as const, k = Math.max(0, 1 - t / 34);
    const [at, x] = PUFFS.findLast(q => t >= q[0]) ?? PUFFS[0], u = t - at, first = at === 0;
    return {
      ...none, radius: (first ? 6 : 3.6) * s, height: 3, on: u < 0.3 ? 1 : 0, out: first ? 110 * s : 80 * s, hot: 5.5, smoke: 5.5, shape: [1, 0.9, 90 * s], shift: [x * s, 0],
      dustRadius: 11 * s, dust: 0.5 * k, push: 30 * s * k,
      jet: k > 0 ? { radius: 6 * s * unit, length: 4 * unit, speed: 95 * s * (0.4 + 0.6 * k), heat: 3.6 * k, smoke: 5.5 * k } : null,
      flash: 0.4 * Math.exp(-t / 0.3), heat: 1.5 * Math.exp(-t / 5) + 1.1 * k, rise: 4,
    };
  }
  if (kind === 'grain') {
    // The flame runs along the roof from silo to silo. The tall house at the end goes last, and hardest.
    const SILOS = 8, GAP = 0.45, last = SILOS * GAP + 0.35, n = Math.min(SILOS - 1, Math.floor(t / GAP)), since = t - n * GAP, end = t - last, big = end >= 0, k = Math.max(0, 1 - Math.max(0, end) / 45);
    return {
      ...none, start: last, radius: big ? 6.4 * s : 2.7 * (0.8 + 0.3 * p), height: big ? 9 : 9.8, on: big ? (end < 0.35 ? 1 : 0) : since < 0.16 ? 1 : 0, out: big ? 95 * s : 45, hot: big ? 7 : 6, smoke: big ? 5 : 3.2,
      shape: [big ? 0.8 : 0.9, 0.9, big ? 110 * s : 230], shift: [big ? -18.1 : (4 - n) * 4.01, 0],
      dustRadius: 10, dust: big ? 0.5 * k * k : 0, push: big ? 60 * s * Math.max(0, 1 - end / 3) : 0,
      jet: big && k > 0 ? { radius: 2.6 * unit, length: 9 * unit, speed: 70 * (0.4 + 0.6 * k), heat: 3 * k * k, smoke: 2.4 * k } : null, jetX: -18.1,
      flash: big ? 0.45 * Math.exp(-end / 0.3) : 0, heat: big ? 2.2 * Math.exp(-end / 4) + 0.35 * k : 0.9 * Math.exp(-since / 0.25), rise: big ? 12 : 11,
    };
  }
  if (kind === 'rocket') {
    // The engines light and steam runs out. Then the tanks give way.
    const FROM = 2.4, u = t - FROM, lit = u >= 0, k = Math.max(0, 1 - Math.max(0, u) / 40);
    return {
      ...none, start: FROM, radius: 8 * s, height: 7.5 * s, on: lit && u < 0.4 ? 1 : 0, out: 85 * s, hot: 8, smoke: 2.6, shape: [0.85, 0.9, 45 * s],
      dustRadius: (lit ? 13 : 5 + 4 * ease(0, FROM, t)) * s, dust: lit ? 1.1 * k * k : 1.5 * ease(0.2, 1.2, t), push: lit ? 130 * s * Math.max(0, 1 - u / 4) : 120 * ease(0, 1, t),
      jet: lit ? (k > 0 ? { radius: 3.4 * s * unit, length: 4 * unit, speed: 60 * k, heat: 5 * k * k, smoke: 2.2 * k } : null) : { radius: 1.2 * unit, length: 2 * unit, speed: 30, heat: 6, smoke: 0.4 },
      flash: lit ? 0.6 * Math.exp(-u / 0.35) : 0, heat: lit ? 2.8 * Math.exp(-u / 6) + 0.5 * k * k : 0.8, rise: lit ? s * (6 + 30 * (1 - Math.exp(-u / 20))) : 1.5,
    };
  }
  if (kind === 'meteor') {
    // A stone crosses the sky, breaks up high over the ground, and a last piece falls on.
    const FROM = 3.6, u = t - FROM, there = Math.min(1, t / FROM), on = Math.min(1, Math.max(0, u) / 1.1);
    // Two strands side by side: step by step the smoke goes to one, then to the other.
    const twin = (Math.floor(t * 30) % 2 ? 1 : -1) * (0.8 + 1.1 * there), x = u < 0 ? 29 - 25 * there : 4 - 11 * on, y = u < 0 ? 58 - 22 * there : 36 - 10 * on, ball = u >= 0 && u < 0.4;
    return {
      ...none, start: FROM, burst: 36, radius: ball ? 3.8 * s : u < 0 ? (0.62 + 0.4 * there * there) * (0.8 + 0.3 * p) : 0.85, height: ball ? 36 : y + twin, shift: [ball ? 4 : x, 0], on: u < 1.1 ? 1 : 0, out: ball ? 70 * s : 6, hot: ball ? 8 : 6, smoke: ball ? 4 : 3, shape: [1, ball ? 0.7 : 0, 0],
      dustRadius: 1, dust: 0, push: 0, flash: u < 0 ? 0 : Math.exp(-u / 0.55), heat: u < 0 ? 0.25 + 1.2 * there * there : 2.6 * Math.exp(-u / 3.5), rise: u < 0 ? y : 36,
    };
  }
  if (kind === 'asteroid') {
    // It comes in steeply. The hole glows; the cone of rock that flies up is the fan's.
    const FROM = 1.2, u = t - FROM, hit = u >= 0, k = Math.max(0, 1 - Math.max(0, u) / 60);
    return {
      ...none, start: FROM, radius: hit ? 6 * s : 1.2 * (0.8 + 0.3 * p), height: hit ? 2.5 : 80 * (1 - t / FROM) + 2, shift: hit ? [0, 0] : [22 * (1 - t / FROM), 0], on: u < 0.4 ? 1 : 0, out: hit ? 120 * s : 0, hot: 8, smoke: hit ? 5 : 0.3, shape: [1, hit ? 0.9 : 0, hit ? 140 * s : 0],
      dustRadius: 15 * s, dust: hit ? 0.8 * Math.max(0, 1 - u / 30) : 0, push: hit ? 120 * s * Math.max(0, 1 - u / 6) : 0,
      jet: hit && k > 0 ? { radius: 4.2 * s * unit, length: 4 * unit, speed: 110 * k * s, heat: 6.5 * k, smoke: 2.6 * k } : null,
      flash: hit ? Math.exp(-u / 0.8) : 0, heat: hit ? 2.8 * Math.exp(-u / 10) + 1.2 * k : 0.7, rise: hit ? 3 : 80 * (1 - t / FROM) + 2,
    };
  }
  // No air: a flash of vapour, and the dust is the fan's.
  if (kind === 'moon') return { ...none, radius: 1 + s, height: 1, on: 0, out: 0, hot: 0, smoke: 0, dustRadius: 1, dust: 0, push: 0, flash: 0.9 * Math.exp(-t / 0.14), heat: 1.6 * Math.exp(-t / 0.5), rise: 1 };
  if (kind === 'implosion') {
    // The air rushes in and drags the ground's dust along. A dark knot stands still. Then it lets go.
    const FROM = 5.2, u = t - FROM, lit = u >= 0, draw = ease(0.2, 2.2, t) * (1 - ease(4, 4.5, t)), knot = t > 3.4 && !lit;
    return {
      ...none, start: FROM, sink: 13 * draw * s, radius: lit ? 6 * s : (2.2 + 0.7 * ease(3.4, 4.6, t)) * (0.8 + 0.3 * p), height: 6, on: knot || (lit && u < 0.35) ? 1 : 0, out: lit ? 210 * s : 0, hot: lit ? 6.5 : 0, smoke: lit ? 6 : 4.5, shape: [1, lit ? 1 : 0.35, lit ? 60 * s : 0],
      pale: lit ? 0 : 0.8, other: [0.03, 0.028, 0.032],
      dustRadius: lit ? 11 : 19 - 9 * ease(1, 4.4, t), dust: lit ? 1 * Math.max(0, 1 - u / 8) : 0.3 * draw, push: lit ? 190 * s * Math.max(0, 1 - u / 2.5) : -150 * draw,
      flash: lit ? 0.8 * Math.exp(-u / 0.3) : 0, heat: lit ? 2 * Math.exp(-u / 1.8) : 0, rise: 6 + (lit ? 16 * (1 - Math.exp(-u / 14)) : 0),
    };
  }
  if (kind === 'paint') return {
    ...none, radius: 6.6 * s, height: 5.2 * s, on: t < 0.5 ? 1 : 0, out: 190 * s, hot: 0, smoke: 6, shape: [1, 1, 170 * s],
    dustRadius: 1, dust: 0, push: 0, pull: 0.35 + 0.65 * ease(3, 12, t), flash: 0.02 * Math.exp(-t / 0.2), heat: 0, rise: 6,
  };
  if (kind === 'frozen') return {
    ...none, radius: 6 * s, height: 3.6 * s, on: t < 0.45 ? 1 : 0, out: 190 * s, hot: 8, smoke: 4, shape: [1, 1, 150 * s],
    dustRadius: 9 * s, dust: 1.4 * Math.max(0, 1 - t / 7), push: 90 * s * Math.max(0, 1 - t / 1.6),
    flash: 0.6 * Math.exp(-t / 0.18), heat: 2.6 * Math.exp(-t / 3.2), rise: s * (4 + 22 * (1 - Math.exp(-t / 14))),
  };
  // Underwater: no ball in the air. A tube of water breaks out, the shock's cloud hides it, then the water falls.
  const go = 1 - ease(8.5, 12.5, t), out = 1 - ease(7, 11, t);
  return {
    ...none,
    radius: 5 * s, height: 1, on: 0, out: 0, hot: 0, smoke: 0,
    dustRadius: 9 * s, dust: 0.9 * go, push: 0,
    tube: [5 * s, 2.4 * s, 260 * Math.sqrt(s) * go, 7 * out], tubeTop: s * (5 + 29 * ease(0, 10, t)),
    jet: go > 0 ? { radius: 4.6 * s * unit, length: s * (6 + 14 * ease(0, 7, t)) * unit, speed: 280 * Math.sqrt(s) * go, heat: 2.2 * out, smoke: 1.2 * out } : null,
    dome: [s * (4 + 26 * (1 - Math.exp(-t / 1.5))), s * (3 + 5 * ease(0.2, 2.5, t)), 1.1 * ease(0.15, 0.6, t) * (1 - ease(2.6, 5.2, t))],
    // The water hangs, then falls back all at once.
    pull: 0.1 + 0.9 * ease(11, 17, t),
    flash: 0.5 * Math.exp(-t / 0.35), heat: 0.25 * Math.exp(-t / 3), rise: 3,
  };
}

/**
 * The shock front t real seconds after a blast of power p, in metres and seconds.
 * It starts faster than sound, then runs at the speed of sound.
 */
export function shockAt(t: number, p: number, sound = 340) {
  const s = Math.cbrt(0.2 + 0.8 * p), radius = 520 * s + sound * t + 480 * s * (1 - Math.exp(-t / 0.7));
  const thin = 1 / (1 + (radius / (3200 * s)) ** 2), start = Math.min(1, t / 0.25);
  return { radius, shell: start * thin, dust: start * Math.min(1, 1.5 * thin) * Math.max(0, 1 - t / 26) };
}

export function createExplosion(THREE: typeof Three, renderer: Three.WebGLRenderer, o: ExplosionOptions) {
  const vec4 = () => new THREE.Vector4(), vec3 = (v: V3 = [0, 0, 0]) => new THREE.Vector3(...v);
  const unit = o.unit ?? o.cell, per = unit / o.cell;
  const floor = o.floor ?? o.boxMin[1], ceil = o.ceiling ?? { lo: FAR, hi: 2 * FAR, rate: 0 }, drain = o.drain ?? { lo: FAR, hi: 2 * FAR, rate: 0 };
  /** What the gas passes read. */
  const G = {
    uJetP: { value: [vec4(), vec4()] }, uJetA: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, uJetK: { value: [vec4(), vec4()] },
    uBall: { value: new THREE.Vector4(0, floor, 0, 1) }, uBallK: { value: vec4() }, uGround: { value: new THREE.Vector4(1, unit * 2.5, 0, 0) }, uFloor: { value: floor }, uUnit: { value: unit }, uTube: { value: new THREE.Vector4(1, 1, 0, 0) }, uTubeTop: { value: 5 }, uFlare: { value: 0 }, uSink: { value: 0 }, uPaint: { value: 0 }, uBoil: { value: 0 }, uShape: { value: vec3([1, 0, 0]) }, uWall: { value: vec4() }, uWallPush: { value: new THREE.Vector2() }, uLift: { value: null as Three.Texture | null }, uMoist: { value: 0 }, uDome: { value: vec3() },
    uStep: { value: 0 }, uWind: { value: new THREE.Vector2() }, uSwell: { value: 0 }, uDiss: { value: 0 }, uCool: { value: 0 },
    uCeil: { value: vec4() }, uDrain: { value: vec3([drain.lo, drain.hi, drain.rate]) },
  };
  const fluid = createFluid3D(THREE, renderer, {
    cells: o.cells, tiles: o.tiles, cell: o.cell, boxMin: o.boxMin, uniforms: G, emit: EMIT, dye: DYE, swell: SWELL, drift: 1 / 14,
    values: { weight: 0.4, turbFreq: 0.133 / unit, damping: 0.03, pressure: 18 },
  });

  /** What the host's march reads. */
  const uniforms = {
    uExDye: { value: fluid.dye }, uExOffA: { value: null as Three.Texture | null }, uExOffB: { value: null as Three.Texture | null }, uExFull: { value: null as Three.Texture | null },
    uExVol: { value: volTex(THREE, renderer, o.noise ?? 64) },
    uExBil: { value: vec3() }, uExBilW: { value: new THREE.Vector2(1, 0) }, uExSm: { value: vec4() }, uExSmG: { value: 0 }, uExK: { value: vec4() },
    // Fire's wood ramp and smoke tint, at the middle Temperature.
    uExRampS: { value: vec3(oklch(0.93, 0.11, 95)) }, uExRampM: { value: vec3(oklch(0.72, 0.19, 52)) }, uExRampE: { value: vec3(oklch(0.6, 0.24, 30)) },
    uExTint: { value: vec3() }, uExDust: { value: vec3() }, uExSteam: { value: vec3([0.95, 0.96, 0.98]) }, uExUnit: { value: per }, uExSteps: { value: o.steps ?? 64 },
    uExNitro: { value: 0 }, uExMicro: { value: 0 }, uExTongue: { value: 0 }, uExPaint: { value: 0 }, uExThird: { value: vec3() }, uExFloor: { value: floor }, uExBounce: { value: vec3() },
    uExAt: { value: vec3() }, uExGlow: { value: vec3() }, uExUnder: { value: vec3() }, uExReach: { value: 28.571 * unit },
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
  // How far each cell's air has come, for the mist.
  let lift: Pair | null = null;
  const carryU = { tVel: { value: null as Three.Texture | null }, tOff: { value: null as Three.Texture | null }, uDt: { value: 0 }, uKeep: { value: 1 } };
  const mCarry = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fluid.head + CARRY, uniforms: carryU, depthTest: false, depthWrite: false });

  const own = vec3(), other = vec3();
  let shot: { kind: ExplosionKind; at: V3; power: number; age: number } | null = null;
  const full = new THREE.WebGLRenderTarget(Math.ceil(NX / 8) * Math.ceil(NY / 8), Math.ceil(NZ / 8), { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  uniforms.uExFull.value = full.texture;
  const mFull = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fluid.head + FULL, uniforms: { tDye: { value: null as Three.Texture | null } }, depthTest: false, depthWrite: false });

  const v: ExplosionValues = { ...EXPLOSION_FX.defaults };
  /** New knob values; the next step and the next frame read them. */
  function set(next: Readonly<Partial<Record<string, number>>> = {}) {
    for (const k of Object.keys(v) as (keyof ExplosionValues)[]) { const x = next[k]; if (typeof x === 'number') v[k] = x; }
    fluid.set({ buoyancy: v.buoyancy, weight: v.weight, turbulence: v.turbulence, vorticity: v.vorticity });
    G.uSwell.value = v.swell; G.uCool.value = v.cooling; G.uDiss.value = v.fallout; G.uMoist.value = v.moist; G.uBoil.value = v.boil;
    // The knob's ceiling is a share of its height deep; the host's own ceiling stands when the knob is 0.
    if (v.ceiling > 0) G.uCeil.value.set(floor + v.ceiling * unit, floor + v.ceiling * 1.35 * unit, 1.2 * v.lid, 0.5 * v.lid);
    else G.uCeil.value.set(ceil.lo, ceil.hi, ceil.rate, 0);
    uniforms.uExBil.value.set(v.lobe * per, v.depth, v.fine);
    uniforms.uExNitro.value = v.nitro; uniforms.uExMicro.value = v.micro; uniforms.uExTongue.value = v.tongue;
    uniforms.uExK.value.set(v.extinction, v.flame, v.flameAt, v.fade);
    dye();
  }
  /** Ash is warm, and a blast's smoke is near grey. The ground's dust is brown; the sea's is white spray. */
  function dye() {
    const look = shot && EXPLOSION_KINDS[shot.kind], sea = look?.ground === 'sea';
    uniforms.uExTint.value.set(...oklch(...(shot ? EXPLOSION_KINDS[shot.kind].smoke : [0.8, 0.03, 50] as const))).multiplyScalar(v.albedo);
    own.copy(uniforms.uExTint.value);
    uniforms.uExDust.value.set(...(sea ? oklch(0.86, 0.012, 230) : oklch(...(look && 'dirt' in look ? look.dirt : [0.62, 0.05, 62] as const)))).multiplyScalar(v.dust);
    const third = look && 'third' in look ? look.third : null;
    uniforms.uExPaint.value = G.uPaint.value = third ? 1 : 0;
    if (third) uniforms.uExThird.value.set(...oklch(...third)).multiplyScalar(v.albedo);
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
    mFull.uniforms.tDye!.value = fluid.dye;
    fluid.pass(mFull, full);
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
      carryU.uKeep.value = b < a ? 0 : 1;
      carryU.tOff.value = pair[0].texture;
      fluid.pass(mCarry, pair[1]);
      pair.reverse();
      return billowWeight(b);
    }) as [number, number];
    if (v.moist > 0) {
      lift ??= [grid(), grid()];
      carryU.uKeep.value = Math.exp(-dt / 60);
      carryU.tOff.value = lift[0].texture;
      fluid.pass(mCarry, lift[1]);
      lift.reverse();
      G.uLift.value = lift[0].texture;
    }
    uniforms.uExBilW.value.set(w[0], w[1]);
  }

  /** Sets jet 0 or 1: the nozzle, its axis, then its flow. */
  function jet(i: 0 | 1, at: V3, axis: V3, j: Vent) {
    G.uJetP.value[i]!.set(at[0], at[1], at[2], j.radius);
    G.uJetA.value[i]!.set(axis[0], axis[1], axis[2], j.length);
    G.uJetK.value[i]!.set(j.speed, j.heat, j.smoke, 0);
  }
  const STILL: Vent = { radius: 1, length: 0, speed: 0, heat: 0, smoke: 0 };

  /** The fire's light on the smoke: its place, its steady heat, its flash and the flash's colour. */
  function glow(at: V3, heat: number, flash: number, hot: V3 = FIRE) {
    uniforms.uExAt.value.set(...at);
    uniforms.uExGlow.value.set(...FIRE).multiplyScalar(heat * 2.2).addScaledVector(tint.set(...hot), flash * 6);
    uniforms.uExUnder.value.set(...FIRE).multiplyScalar(heat * 0.35).addScaledVector(tint, flash * 1.5);
    light.at = at; light.heat = heat; light.flash = flash;
  }
  const tint = vec3();
  /** What SHOCK_GLSL reads. */
  const shock = { uExFront: { value: vec4() }, uExFrontK: { value: new THREE.Vector2() }, uExFrontY: { value: floor } };
  /** What FAN_GLSL reads. */
  const fan = { uExFan: { value: vec4() } };
  /** Seconds that a stopped shot has stood still. */
  let held = 0;
  /** The fire's light now, for the host's own ground and sky. */
  const light = { at: [0, 0, 0] as V3, heat: 0, flash: 0 };

  /** Sets a whole eruption or blast off. at is on the ground; power runs from 0 to 1. */
  function fire(kind: ExplosionKind, { at = [0, floor, 0], power = 0.6 }: { at?: V3; power?: number } = {}) {
    shot = { kind, at, power: Math.min(1, Math.max(0, power)), age: 0 };
    held = 0;
    dye();
  }
  function play(dt: number) {
    if (!shot) return;
    const { kind, at, power: p, age: t } = shot;
    if (kind === 'eruption') {
      uniforms.uExK.value.y = v.flame;
      const all = ventTime(p), k = Math.max(0, 1 - t / all);
      // It comes in heaves: each push sends up a new round of ash.
      const j = ventJet(p, k), heave = 1 + 0.45 * Math.sin(t * 1.9) * Math.sin(t * 0.61 + 1);
      jet(0, at, [0.05 * Math.sin(t * 0.9), 1, 0.05 * Math.cos(t * 0.7)], k > 0 ? { ...j, radius: j.radius * 1.45, speed: j.speed * 1.35 * heave, heat: j.heat, smoke: j.smoke * heave } : STILL);
      const heat = 0.25 * k + 1.3 * Math.max(0, 1 - t / (2 + 8.5 * p));
      glow([at[0], at[1] + 140 + 280 * Math.min(1.4, Math.max(0, heat - 0.2)), at[2]], heat, (0.3 + 0.7 * p) * Math.exp(-t / 0.5) * v.flash);
    } else {
      const b = blastAt(kind, t, p, unit), look = EXPLOSION_KINDS[kind];
      G.uBall.value.set(at[0] + b.shift[0] * unit, at[1] + b.height * unit, at[2] + b.shift[1] * unit, b.radius * unit);
      G.uShape.value.set(...b.shape);
      G.uWall.value.set(...b.wall); G.uWallPush.value.set(...b.wallPush);
      uniforms.uExTint.value.copy(own).lerp(other.set(...b.other), b.pale);
      G.uBallK.value.set(b.out, b.hot, b.smoke, b.on);
      G.uGround.value.set(b.dustRadius * unit, unit * 2.5, b.dust, b.push);
      G.uTube.value.set(b.tube[0] * unit, b.tube[1] * unit, b.tube[2], b.tube[3]);
      G.uTubeTop.value = b.tubeTop; G.uFlare.value = b.flare; G.uSink.value = b.sink;
      G.uDome.value.set(...b.dome);
      fluid.set({ weight: v.weight * b.pull });
      jet(0, [at[0] + b.jetX * unit, at[1], at[2]], [0, 1, 0], b.jet ?? STILL);
      glow([at[0], at[1] + b.rise * unit, at[2]], b.heat, b.flash * v.flash, look.flash);
      // A sooty fireball hides most of its own light, so its flash lights the place and not its smoke.
      if (look.glare < 2) {
        uniforms.uExGlow.value.set(...FIRE).multiplyScalar(b.heat + b.flash * v.flash * 0.6);
        uniforms.uExUnder.value.set(...FIRE).multiplyScalar(b.heat * 0.35);
      }
      // The ball starts white-hot, then its fire shows.
      uniforms.uExK.value.y = v.flame * (1 + look.glare * b.flash);
      // The front runs in real time, whatever the pace of the cloud.
      const f = shockAt(Math.max(0, t - b.start) / look.pace, p, 340 / look.scale);
      shock.uExFront.value.set(at[0], at[1] + b.burst * unit, at[2], f.radius);
      shock.uExFrontY.value = at[1];
      if ('fan' in look) fan.uExFan.value.set(t < b.start ? 0 : t - b.start + 0.02, look.fan[0], look.fan[1] * Math.sqrt(0.6 + 0.57 * p), look.fan[2]);
      shock.uExFrontK.value.set(f.shell, f.dust * look.ring).multiplyScalar(v.shock);
    }
    shot.age += dt;
  }

  /** One step of dt seconds. A shot runs at its kind's pace. */
  function step(real: number) {
    const look = shot && EXPLOSION_KINDS[shot.kind], stop = look && 'stop' in look ? look.stop : null;
    // Time stands still for a while at the shot's peak.
    if (shot && stop && shot.age >= stop[0] && held < stop[1]) { held += real; return; }
    const dt = look ? real * look.pace : real;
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
    G.uBallK.value.set(0, 0, 0, 0); G.uGround.value.set(1, unit * 2.5, 0, 0);
    glow([0, floor, 0], 0, 0);
    shock.uExFrontK.value.set(0, 0);
    G.uWall.value.set(1, 1, 0, 0); G.uWallPush.value.set(0, 0); G.uTube.value.set(1, 1, 0, 0); G.uDome.value.set(0, 1, 0); G.uFlare.value = 0; G.uSink.value = 0; fan.uExFan.value.set(0, 0, 0, 0); held = 0;
    fluid.clear();
    const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of [...off.flat(), ...(lift ?? [])]) { renderer.setRenderTarget(t); renderer.clear(); }
    bind();
    renderer.setRenderTarget(null);
    renderer.setClearColor(c, a);
  }
  clear();

  function dispose() {
    for (const t of [...off.flat(), ...(lift ?? [])]) t.dispose();
    mCarry.dispose(); mFull.dispose(); full.dispose();
    fluid.dispose();
  }

  return {
    fluid, uniforms, shock, fan, light, wind: G.uWind.value,
    /** The gas grid's lookups: paste it before EXPLOSION_GLSL. */
    head: fluid.head,
    set, smoke, jet, glow, fire, step, tick, clear, dispose,
    /** How far a stopped shot is through its stop, 0 to 1. */
    get held() { const k = shot && EXPLOSION_KINDS[shot.kind]; return k && 'stop' in k ? Math.min(1, held / k.stop[1]) : 0; },
    /** Seconds on the shot's own clock since it went off, or -1 with none. */
    get age() { return shot ? shot.age : -1; },
  };
}
export type Explosion = ReturnType<typeof createExplosion>;
