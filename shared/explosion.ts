// Explosion: billowing eruptions and blasts as a 3D gas, for three.js on WebGL2 (stimming-fdso).
// explosion-tsl.ts is the main version, for WebGPU; this is its WebGL2 twin. The kinds play in explosion-drive.ts, for both.
// The gas is fluid3d.ts, the lobes are billows.ts, and the smoke light is smoke.js.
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
import { BILLOWS_GLSL, createBillows } from './billows.js';
import { createFluid3D } from './fluid3d.js';
import { createDrive } from './explosion-drive.js';
import { SMOKE } from './smoke.js';

export { blastAt, giantVent, GIANT_TIME, shockAt, ventJet, ventTime } from './explosion-drive.js';
export type { Blast, BlastFrame, Vent } from './explosion-drive.js';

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

/** The host hooks for a host that needs none. */
export const EX_NO_HOST = /* glsl */`
vec3 exLight(vec3 p) { return vec3(0.0); }
float exMask(vec3 p) { return 1.0; }
`;

/** The march. It needs the gas head, exLight() (more light at a point) and exMask() (0 hides the smoke). */
export const EXPLOSION_GLSL = /* glsl */`${SMOKE}${BILLOWS_GLSL}
uniform sampler2D uExDye, uExFull;
// Absorption, multi-scatter, powder, ambient floor; then the phase.
uniform vec4 uExSm;
uniform float uExSmG;
// Extinction per cell, flame, and flame threshold.
uniform vec3 uExK;
// Cells in one unit, and the march's steps through the box.
uniform float uExUnit, uExSteps;
// Brown gas in the hot smoke, the ground's height, and the fire's bright sheets.
uniform float uExNitro, uExFloor, uExTongue;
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
// Smoke and steam at a cell: how much, then the share that is steam.
vec2 exBody(vec4 s) { float a = s.r + s.b; return vec2(a, s.b / max(a, 1e-4)); }
// Tongues of fire that ride the gas: 0 is a dark gap full of soot, 1 is the bright heart.
float exTongues(vec3 c, vec3 oa, vec3 ob) {
  vec3 a = (c + oa) / uBi.x, b = (c + ob) / uBi.x + 0.37;
  float fa = texture(uBiVol, a * 1.7).r, fb = texture(uBiVol, b * 1.7).r;
  vec2 g = vec2(texture(uBiVol, a * 4.6 + fa * 0.2).g, texture(uBiVol, b * 4.6 + fb * 0.2).g), h = vec2(texture(uBiVol, a * 11.0 + g.x * 0.12).g, texture(uBiVol, b * 11.0 + g.y * 0.12).g);
  // Bright sheets stand where the noise folds.
  vec2 f = 0.45 + (vec2(fa, fb) - 0.74) * 2.6 + (0.82 - abs(g * 2.0 - 1.0) - 0.62) * 1.5 + (0.2 - abs(h * 2.0 - 1.0)) * 0.7;
  return clamp(0.45 + dot(f - 0.45, uBiW), 0.0, 1.0);
}
// Steam has soft, shallow lobes.
float exBulge(vec2 b, float n) { return biBulge(b.x, b.y, n); }
float exThick(vec3 c) { vec4 s = S(uExDye, c); return s.r + s.b; }
// How open a point is toward a light one lobe away.
float exOpen(vec3 c, vec3 oa, vec3 ob) { return 1.0 - smoothstep(-0.25, 0.4, exBulge(exBody(S(uExDye, c)), biLobes(c, oa, ob, false))); }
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
    vec3 oa, ob;
    biDrift(c, oa, ob);
    float n = biLobes(c, oa, ob, true), f = exBulge(vec2(body, bd.y), n);
    if (f > 0.0 && !inside) {
      // On entry, bisect back to the surface, so each lobe has a crisp edge.
      float a0 = max(t - last, t0), b0 = t;
      for (int k = 0; k < 4; k++) {
        float m = 0.5 * (a0 + b0);
        vec3 cm = (ro + rd * m - BMIN) / CELL;
        if (exBulge(exBody(S(uExDye, cm)), biLobes(cm, oa, ob, true)) > 0.0) b0 = m; else a0 = m;
      }
      t = b0; p = ro + rd * t; c = (p - BMIN) / CELL;
      s = S(uExDye, c); bd = exBody(s); body = min(bd.x, 3.0);
      n = biLobes(c, oa, ob, true); f = exBulge(vec2(body, bd.y), n);
    }
    inside = f > 0.0;
    float den = biDensity(f, body) * exMask(p);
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

/** The shock's clear shell of pressed air. It needs the uniforms of ex.shock and no gas, so a grade pass can paste it alone. */
export const SHELL_GLSL = /* glsl */`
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
`;

/**
 * The shock wave: the shell, and the ring of dust it lifts from flat ground.
 * It needs the gas head for vn3(), and the uniforms of ex.shock.
 */
export const SHOCK_GLSL = /* glsl */`${SHELL_GLSL}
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
 * The same ring of dust on ground of any shape. It pastes after SHOCK_GLSL.
 * The host defines float exGround(vec2 xz), the ground's world height.
 */
export const SLOPE_GLSL = /* glsl */`
// The dust in light, cover in alpha; tHit is where it starts. tEnd is where the ray meets the ground.
vec4 exDustOver(vec3 ro, vec3 rd, float tEnd, vec3 light, out float tHit) {
  tHit = tEnd;
  float R = uExFront.w, W = 160.0 + R * 0.16, H = 45.0 + R * 0.022, hi = H * 1.9;
  vec3 q = ro - uExFront.xyz;
  float B = dot(q, rd), C = dot(q, q), D = B * B - C + R * R;
  if (uExFrontK.y <= 0.0 || R <= 0.0 || D <= 0.0) return vec4(0.0);
  float s = sqrt(D), a = max(-B - s, 0.0), b = min(-B + s, tEnd), in0 = max(R - W, 0.0), E = B * B - C + in0 * in0;
  if (b <= a) return vec4(0.0);
  // The ray skips the hollow inside the ring.
  float e = E > 0.0 ? sqrt(E) : 0.0, h0 = -B - e, h1 = -B + e, least = hi * 0.22;
  float t = a + least * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), tr = 1.0;
  bool hit = false;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 44; i++) {
    if (e > 0.0 && t > h0 && t < h1) t = h1 + least * 0.5;
    if (t > b || tr < 0.02) break;
    vec3 p = ro + rd * t;
    float up = p.y - exGround(p.xz);
    // High over the ground the ray takes long steps.
    if (up > hi) { t += max((up - hi) * 0.6, least); continue; }
    float back = (R - length(p - uExFront.xyz)) / W, tall = H * smoothstep(0.0, 0.08, back) * (1.0 - 0.6 * back);
    if (back > 0.0 && back < 1.0 && up < tall * 1.85) {
      // The puffs stand still on the ground while the front runs over them.
      float n = vn3(p * 0.011) * 0.6 + vn3(p * 0.031 + 7.0) * 0.4, top = tall * (0.35 + 1.5 * n);
      float den = smoothstep(top, top * 0.35, max(up, 0.0)) * exp(-back * 2.6) * uExFrontK.y;
      float al = 1.0 - exp(-den * least * 0.012);
      if (!hit && al > 0.01) { hit = true; tHit = t; }
      col += tr * al * light * (0.55 + 0.6 * clamp(up / H, 0.0, 1.0)) * (0.7 + 0.5 * n);
      tr *= 1.0 - al;
    }
    t += least;
  }
  return vec4(col, 1.0 - tr);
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
// How high the water has been thrown, in units; then how much its crown curls out, 0 to 1.
uniform float uTubeTop, uCrown, uFloor, uUnit;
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
  // The column leans out a little. Its crown curls out to three radii.
  return smoothstep(uTube.y, uTube.y * 0.3, abs(length(P.xz - uBall.xz) - uTube.x * (1.0 + h * 0.012 + 2.0 * uCrown * smoothstep(0.55, 1.0, h / uTubeTop)) - h * uFlare)) * smoothstep(top, top * 0.7, h);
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
  if (uTube.z > 0.0) v = mix(v, vec3(d.x, 0.0, d.z) / max(length(d.xz), CELL) * uTube.z * (0.05 + uFlare + (0.75 + 0.75 * uCrown) * smoothstep(0.72, 1.0, (P.y - uFloor) / uUnit / uTubeTop)) + vec3(0.0, uTube.z, 0.0), inTube(P, uTubeTop) * 0.8);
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

export function createExplosion(THREE: typeof Three, renderer: Three.WebGLRenderer, o: ExplosionOptions) {
  const unit = o.unit ?? o.cell, per = unit / o.cell, floor = o.floor ?? o.boxMin[1], [NX, NY, NZ] = o.cells;
  const drive = createDrive(THREE, { unit, floor, cell: o.cell, ceiling: o.ceiling, drain: o.drain }, {
    gas(values) { fluid.set(values); },
    lobes(values) { billows.set(values); },
    move(dt, moist) {
      fluid.step(dt);
      billows.step(dt);
      if (moist) {
        lift ??= billows.pair();
        billows.carry(lift, dt, Math.exp(-dt / 60));
        drive.G.uLift.value = lift[0].texture;
      }
      bind();
      renderer.setRenderTarget(null);
    },
    wipe() { fluid.clear(); billows.clear(); bind(); renderer.setRenderTarget(null); },
  });
  const fluid = createFluid3D(THREE, renderer, {
    cells: o.cells, tiles: o.tiles, cell: o.cell, boxMin: o.boxMin, uniforms: drive.G, emit: EMIT, dye: DYE, swell: SWELL, drift: 1 / 14,
    values: { weight: 0.4, turbFreq: 0.133 / unit, damping: 0.03, pressure: 18 },
  });
  const billows = createBillows(THREE, renderer, fluid, { cells: o.cells, tiles: o.tiles, per, noise: o.noise });
  // How far each cell's air has come, for the mist.
  let lift: ReturnType<typeof billows.pair> | null = null;

  const full = new THREE.WebGLRenderTarget(Math.ceil(NX / 8) * Math.ceil(NY / 8), Math.ceil(NZ / 8), { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const mFull = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fluid.head + FULL, uniforms: { tDye: { value: null as Three.Texture | null } }, depthTest: false, depthWrite: false });
  /** What the host's march reads. */
  const uniforms = { ...billows.uniforms, ...drive.uniforms, uExDye: { value: fluid.dye }, uExFull: { value: full.texture as Three.Texture }, uExSteps: { value: o.steps ?? 64 } };

  /** Points the march at the newest grids. */
  function bind() {
    uniforms.uExDye.value = fluid.dye;
    mFull.uniforms.tDye!.value = fluid.dye;
    fluid.pass(mFull, full);
  }
  drive.start();

  function dispose() { billows.dispose(); mFull.dispose(); full.dispose(); fluid.dispose(); }

  return Object.assign(drive, {
    fluid, uniforms, dispose,
    /** The gas grid's lookups: paste it before EXPLOSION_GLSL. */
    head: fluid.head,
  });
}
export type Explosion = ReturnType<typeof createExplosion>;
