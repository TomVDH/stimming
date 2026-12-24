// Film's lens and body on raw WebGL2: the stage that takes the place of film-gl.ts's show pass.
// film-gl.ts loads it only when filmRig() says a knob needs it. A toy never calls it.
// lens.ts and stock.ts hold the numbers; filmcam-tsl.ts draws the same on WebGPURenderer.
//
// Order, as light travels:
//   hot     the bright light alone, with more range than the screen shows
//   mips    the bright light again and again at half size, each one a smooth blur
//   ghost   the highlights' ghosts, at half the size of the rest
//   veil    all ghosts, diffusion and haze; then each ray that the highlights draw
//   glow    the wide blurs for the dirt and the halation
//   final   lens, exposure, the named lights' own rays, halation, then the film's curve and grain or the sensor's noise
import { FILM_COLUMN, FINISH, filmGate, type FilmLook, type FilmMedium, type FinishMul } from './film.js';
import { FLARE, FLARE_LENS } from './flare.js';
import { LENS_LIGHTS, LENS_OFF, type LensLight, type LensLook } from './lens-fx.js';
import {
  GLOW_LEVELS, GRIME_H, GRIME_W, KEY_GHOST, KEY_GHOSTS, LENS_BLUR, LENS_GHOSTS, LENS_HOT, LENS_RAYS, LENS_STARS, LENS_TAPS, LINE_FALL, LINE_NORM, LINE_ORDERS, LINE_STEPS, LINE_TAPS, RAY_BLUE, RAY_ORDER, RAY_SPREAD,
  flarePack, lensGlow, lensGrime, lensLines, lensPlace, lensShot, packFlares, type FlareShot,
} from './lens.js';
import { STAR_H, STAR_LAYERS, STAR_MIN, STAR_W, starBank } from './starburst.js';
import { CURVE_N, CURVE_TOP, DUST_N, TILE_N, TILE_SPAN, bodyShot, filmDust, noiseTile, toneCurve } from './stock.js';
import { TRI_VS, free, linked, program, renderable, target, tri } from './gl.js';

const f1 = (x: number) => x.toFixed(7);

const HEAD = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`;

const WARP = `
uniform vec4 uDist;
uniform vec2 uQ, uWide;
uniform float uDistK, uBend, uFit;
uniform bool uLens;
// Where the lens puts each point: lens.ts lensWarp().
vec2 warp(vec2 uv) {
  if (!uLens) return uv;
  vec2 q = (uv - 0.5) * uQ;
  float r = min(dot(q, q), 1.2), x = q.x * q.x;
  float g = pow(max(uDist.x + r * (uDist.y + r * (uDist.z + r * uDist.w)), 0.05), uDistK) * (1.0 + uBend * r) / (1.0 + uBend) * uFit;
  return q * g * vec2(1.0 + x * (uWide.x + x * uWide.y), 1.0) / uQ + 0.5;
}`;

// The bright light stands where the lens puts it, so the glare meets its light.
const HOT_FS = `${HEAD}${WARP}
uniform sampler2D uSrc;
uniform float uLod;
void main() {
  vec3 c = max(textureLod(uSrc, warp(vUv), uLod).rgb, 0.0);
  float m = max(c.r, max(c.g, c.b));
  // The screen clips a lamp at white: near-white counts as more light than it shows.
  // White paper stands at 0.95, under most of that gain.
  o = vec4(pow(c, vec3(2.2)) * smoothstep(0.6, 1.0, m) * (1.0 + ${f1(LENS_HOT - 1)} * smoothstep(0.93, 1.0, m)), 1.0);
}`;

// Half size through a 1 3 3 1 filter, which is four taps: a light keeps its place and its round shape.
const DOWN_FS = `${HEAD}
uniform sampler2D uHot;
uniform int uFrom;
void main() {
  vec2 s = 0.75 / vec2(textureSize(uHot, uFrom));
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) c += textureLod(uHot, vUv + s * vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0), float(uFrom)).rgb;
  o = vec4(c * 0.25, 1.0);
}`;

// One level through a cubic B-spline, so no square texel shows.
const SOFT = `vec3 soft(vec2 p, int i) {
  float l = float(i);
  vec2 n = vec2(textureSize(uHot, i)), x = p * n - 0.5, g = floor(x), f = x - g, h = 1.0 - f;
  vec2 b = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), c = 2.0 / 3.0 - 0.5 * h * h * (2.0 - h), d = f * f * f / 6.0;
  vec2 s = h * h * h / 6.0 + b, t = c + d, lo = (g - 0.5 + b / s) / n, hi = (g + 1.5 + d / t) / n;
  return (textureLod(uHot, lo, l).rgb * s.x + textureLod(uHot, vec2(hi.x, lo.y), l).rgb * t.x) * s.y
    + (textureLod(uHot, vec2(lo.x, hi.y), l).rgb * s.x + textureLod(uHot, hi, l).rgb * t.x) * t.y;
}
`;

const GLOW_FS = `${HEAD}
uniform sampler2D uHot;
uniform float uLit[${GLOW_LEVELS + 1}], uSkin[${GLOW_LEVELS + 1}];
${SOFT}void main() {
  vec4 c = vec4(0.0);
  for (int i = 1; i <= ${GLOW_LEVELS}; i++) if (uLit[i] + uSkin[i] > 0.0) {
    vec3 t = soft(vUv, i);
    c += vec4(t * uLit[i], dot(t, vec3(0.5, 0.4, 0.1)) * uSkin[i]);
  }
  o = c;
}`;

// The lights that flare by name: place, radius, strength. Every uniform array follows FlarePack in lens.ts.
const KEYS = `
uniform vec4 uKey[${LENS_LIGHTS}];
uniform int uKeys;
uniform vec2 uQ;
`;
// Where a light has a look of its own, the highlights leave it alone.
const BARE = `uniform int uBare;
float bare(vec2 p) {
  float k = 1.0;
  for (int i = 0; i < uBare; i++) { float r = uKey[i].z * 1.5 + 0.012; k *= smoothstep(r * 0.8, r * 1.4, length((p - uKey[i].xy) * uQ) / uQ.y); }
  return k;
}
`;

const GHOST_FS = `${HEAD}${KEYS}${BARE}
uniform sampler2D uHot;
uniform vec2 uTaps[${LENS_TAPS}];
uniform float uGhostCa, uH, uOval;
uniform vec4 uGhost[${LENS_GHOSTS}];
uniform vec2 uGhostB[${LENS_GHOSTS}];
void main() {
  vec2 q = (vUv - 0.5) * uQ, wide = vec2(1.0 / uOval, 1.0);
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${LENS_GHOSTS}; i++) {
    if (uGhost[i].g <= 0.0) continue;
    float m = uGhostB[i].x, b = uGhostB[i].y;
    // Glass spreads red and blue along the line through the centre.
    vec3 part = m - (m - 1.0) * vec3(0.09, 0.0, -0.09) * uGhostCa;
    // The taps stand this many texels apart, so the mip has no gaps.
    float lod = clamp(log2(b / max(abs(m), 0.04) * uH * 0.36), 0.0, 7.5);
    vec3 g = vec3(0.0);
    for (int k = 0; k < ${LENS_TAPS}; k++) {
      vec2 from = q - uTaps[k] * b * wide, p = from / m / uQ + 0.5;
      vec2 in2 = smoothstep(vec2(0.0), vec2(0.03), p) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - p);
      vec3 t = textureLod(uHot, p, lod).rgb;
      if (uGhostCa > 0.0) {
        t.r = textureLod(uHot, from / part.r / uQ + 0.5, lod).r;
        t.b = textureLod(uHot, from / part.b / uQ + 0.5, lod).b;
      }
      g += t * in2.x * in2.y * bare(p);
    }
    c += g / ${LENS_TAPS}.0 * uGhost[i].rgb;
  }
  o = vec4(c, 1.0);
}`;

const VEIL_FS = `${HEAD}${KEYS}
uniform sampler2D uHot, uGhosts;
uniform bool uAll;
uniform vec2 uIris;
uniform float uGhostPixel;
uniform vec3 uKeyCol[${LENS_LIGHTS}];
uniform int uGhostN;
// One block: a small phone has too few plain uniforms for these.
layout(std140) uniform Ghosts {
  vec4 uGhostA[${KEY_GHOSTS}], uGhostB[${KEY_GHOSTS}], uGhostBand[${KEY_GHOSTS}], uGhostRim[${KEY_GHOSTS}], uGhostStop[${KEY_GHOSTS}];
};
uniform float uGlow[${GLOW_LEVELS + 1}];
${SOFT}// Each reflected beam meets different rims on its return trip.
float cut(vec2 t, vec2 field, vec4 pair) {
  return max(length(t * pair.x + field * pair.y), length(t * pair.z + field * pair.w));
}
vec3 iris(vec2 t, vec2 field, float pen, int i) {
  vec4 band = uGhostBand[i], glass = uGhostRim[i], stop = uGhostStop[i];
  float clip = max(cut(t, field, glass), cut(t, field, stop));
  float soft = pen * max(1.0, max(max(glass.x, glass.z), max(stop.x, stop.z)));
  float visible = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, clip);
  float flat2 = cos(uIris.x * 0.5) / cos(mod(atan(t.y, t.x + 1e-7), uIris.x) - uIris.x * 0.5);
  vec3 r = vec3(length(t - field * band.x) / (1.0 + band.z), length(t), length(t - field * band.y) / (1.0 + band.w)) / mix(flat2, 1.0, uIris.y);
  vec3 edge = (r - 0.91) / (0.045 + pen);
  vec3 rim = exp(-edge * edge) * (0.065 / (0.045 + pen));
  vec3 pupil = 1.0 - smoothstep(vec3(1.0 - pen), vec3(1.0 + pen), r);
  return (pupil * (0.15 + 0.26 * r * r) + rim) * visible;
}
void main() {
  vec2 q = (vUv - 0.5) * uQ;
  vec3 c = uAll ? texture(uGhosts, vUv).rgb : vec3(0.0);
  for (int i = 0; i < uGhostN; i++) {
    int j = int(uGhostA[i].w);
    vec4 B = uGhostB[i];
    vec2 at = (uKey[j].xy - 0.5) * uQ;
    vec2 t = (q - at * B.x) * vec2(B.z, 1.0) / B.y;
    if (dot(t, t) > 6.76) continue;
    float pen = max(B.w, min(0.5, uGhostPixel / B.y));
    c += iris(t, at, pen, i) * uKeyCol[j] * uGhostA[i].rgb * (uKey[j].w * ${f1(KEY_GHOST)});
  }
  for (int i = 1; i <= ${GLOW_LEVELS}; i++) if (uGlow[i] > 0.0) c += soft(vUv, i) * uGlow[i];
  o = vec4(c, 1.0);
}`;

// One blur of a ray. Each is wider than the one before, and reads it.
const LINE_FS = `${HEAD}${KEYS}${BARE}
uniform sampler2D uIn;
uniform vec2 uStep;
uniform float uCut, uArea;
vec3 tap(vec2 p) {
  vec2 in2 = step(vec2(0.0), p) * step(p, vec2(1.0));
  vec3 c = textureLod(uIn, p, 0.0).rgb;
  if (uCut > 0.0) {
    c -= uCut;
    // The mean round a wide light is as bright as the light.
    if (uArea > 0.0) c -= textureLod(uIn, p, 4.5).rgb * uArea;
    c *= bare(p);
  }
  return max(c, 0.0) * in2.x * in2.y;
}
void main() {
  vec3 c = vec3(0.0);
  for (int i = -${LINE_TAPS}; i <= ${LINE_TAPS}; i++) c += tap(vUv + uStep * float(i)) * exp(-${f1(LINE_FALL)} * float(i * i));
  o = vec4(c * ${f1(LINE_NORM)}, 1.0);
}`;

// The blurs of one ray in one sum. Woven mesh adds its orders of diffraction.
const steps6 = Array.from({ length: LINE_STEPS }, (_, i) => i);
const SUM_FS = `${HEAD}
uniform sampler2D ${steps6.map(i => `uS${i}`).join(', ')};
uniform vec3 uRgb[${LINE_STEPS}];
uniform int uCount;
uniform vec4 uOrders;
uniform vec2 uGap;
uniform float uFan;
vec3 far(int m, vec2 p) {
  vec2 in2 = step(vec2(0.0), p) * step(p, vec2(1.0));
  return (m < 3 ? texture(uS1, p).rgb : texture(uS2, p).rgb) * in2.x * in2.y;
}
void main() {
  vec3 c = texture(uS0, vUv).rgb * uRgb[0];
${steps6.slice(1).map(i => `  if (uCount > ${i}) c += texture(uS${i}, vUv).rgb * uRgb[${i}];`).join('\n')}
  if (uGap.x != 0.0 || uGap.y != 0.0) for (int m = 1; m <= ${LINE_ORDERS}; m++) {
    vec3 sum = vec3(0.0);
    // Five wavelengths, blue to red, fill each order.
    for (int j = -2; j <= 2; j++) {
      float s = 1.0 + float(j) * 0.5 * (uFan + 0.1);
      vec2 d = uGap * float(m) * s;
      vec3 w = j == -2 ? vec3(0.06, 0.0, 0.4) : j == -1 ? vec3(0.0, 0.25, 0.4) : j == 0 ? vec3(0.14, 0.5, 0.16) : j == 1 ? vec3(0.4, 0.25, 0.04) : vec3(0.4, 0.0, 0.0);
      sum += (far(m, vUv + d) + far(m, vUv - d)) * w;
    }
    c += sum * uOrders[m - 1];
  }
  o = vec4(c, 1.0);
}`;

// The streaks of the named lights: lens.ts rayLight(), with a width.
const RAYS = `
uniform int uRays;
uniform vec4 uRayA[${LENS_RAYS}], uRayB[${LENS_RAYS}], uRayC[${LENS_RAYS}];
uniform float uPx;
vec3 rays(vec2 uv) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < uRays; i++) {
    int j = int(uRayA[i].x);
    vec4 K = uKey[j], S = uKeyAt[j], B = uRayB[i], C = uRayC[i];
    vec2 d = (uv - K.xy) * vec2(uAsp, 1.0), e = uRayA[i].yz;
    // A strip spreads a ray that crosses it, and draws out one that runs along it.
    vec2 u = vec2(cos(S.z), sin(S.z));
    float t = max(abs(dot(d, e)) - S.y * abs(dot(u, e)), 0.0), q = max(abs(dot(d, vec2(-e.y, e.x))) - S.y * abs(dot(u, vec2(-e.y, e.x))), 0.0);
    // A wide light draws a wide ray, and each ray narrows to its end.
    float base = length(vec2(B.w, K.z * 0.065)) * mix(1.0, 0.45, min(t / B.x, 1.0)), w = max(base, uPx);
    float skirt = length(vec2(5.0 * B.w, K.z * 0.6));
    if (q > skirt * 6.0 || t > B.x * 2.0) continue;
    float line = exp(-q * q / (w * w)) * base / w + C.w * exp(-q / skirt) * (1.0 + 0.32 * cos(8.0 * q / skirt));
    vec3 s = 1.0 + vec3(${RAY_SPREAD.map(f1).join(', ')}) * B.z, x = t / (B.x * s), c = exp(-C.x * x) / (1.0 + C.y * x) / s;
    if (B.y > 0.0) {
      vec3 n = t / (B.y * s), sharp = 1.0 / (39.478 * (n * n * ${f1(RAY_ORDER[0] ** 2)} + ${f1(RAY_ORDER[1] ** 2)}));
      c *= exp(sharp * (cos(6.2831853 * n) - 1.0));
    }
    c *= mix(vec3(1.0), mix(vec3(${RAY_BLUE[0].map(f1).join(', ')}), vec3(${RAY_BLUE[1].map(f1).join(', ')}), min(x.g, 1.0)), C.z);
    // A blue streak takes its brightness from the source.
    vec3 source = uKeyCol[j].rgb;
    source = mix(source, vec3(dot(source, vec3(0.2126, 0.7152, 0.0722))), C.z);
    line *= flcBreak(sign(dot(d, e)) * t, B.x * 0.6, 0.0);
    sum += source * c * (line * uRayA[i].w * K.w * (1.0 - smoothstep(1.2, 2.0, t / B.x)));
  }
  return sum;
}
`;

// The simulated starbursts: starburst.ts holds their pictures, light times radius squared.
const STARS = `
uniform int uStars;
uniform vec4 uStarA[${LENS_STARS}], uStarB[${LENS_STARS}];
uniform highp sampler2DArray uBurst;
uniform float uOval;
vec3 star(vec2 d, vec4 A, vec4 B, float spread) {
  // An anamorphic lens widens its flare.
  d.x *= uOval;
  float r = length(d), soft = max(max(B.y, uPx), spread), x = sqrt(r * r + soft * soft * 0.35) / B.x;
  if (r > B.x) return vec3(0.0);
  // A light with a size blurs its own pattern: the wider the turn it covers, the higher the mip.
  float scale = ${f1(1.5 * STAR_W / Math.PI)} / max(r, 1e-5);
  vec3 coord = vec3((atan(d.y, d.x + 1e-7) - A.y) * ${f1(1 / Math.PI)} + 0.5, 1.0 - log(max(x, ${f1(STAR_MIN)})) * ${f1(1 / Math.log(STAR_MIN))}, A.z);
  vec3 core = textureLod(uBurst, coord, max(0.0, log2(soft * scale))).rgb;
  vec3 skirt = textureLod(uBurst, coord, max(0.0, log2(max(B.z, soft) * scale))).rgb;
  float wing = 1.0 + B.w * 1.6 * x;
  return mix(core, skirt, 0.28) * (A.w * wing / (x * x) * (1.0 - smoothstep(0.2, 1.0, r / B.x)));
}
vec3 stars(vec2 uv) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < uStars; i++) {
    int j = int(uStarA[i].x);
    vec4 K = uKey[j], S = uKeyAt[j];
    vec2 d = (uv - K.xy) * vec2(uAsp, 1.0), along = vec2(cos(S.z), sin(S.z)) * S.y;
    vec3 one = vec3(0.0);
    // A strip is a row of lights.
    if (S.y > 0.0) { for (int k = 0; k < 7; k++) one += star(d + along * (float(k) / 3.0 - 1.0), uStarA[i], uStarB[i], S.y * 0.16) / 7.0; }
    else one = star(d, uStarA[i], uStarB[i], 0.0);
    sum += uKeyCol[j].rgb * one * K.w;
  }
  return sum;
}
`;

const FINAL_FS = `${HEAD}${KEYS}${WARP.replace('uniform vec2 uQ, uWide;', 'uniform vec2 uWide;')}${FLARE}${FLARE_LENS}
uniform bool uFormula, uGlow;
uniform vec4 uKeyAt[${LENS_LIGHTS}], uKeyCol[${LENS_LIGHTS}], uAmt[${LENS_LIGHTS}], uOptics[${LENS_LIGHTS}], uLook[${LENS_LIGHTS}], uStyle[${LENS_LIGHTS}], uCinema[${LENS_LIGHTS}], uGrit;
uniform sampler2D uSrc, uHot, uVeil, uCurve, uTile, uDirt, uGrime, uGlare;
uniform vec4 uRims, uTileAt[2], uDust[${DUST_N}];
uniform vec3 uTemp, uTint, uShot, uRead, uSunCol;
uniform mat3 uMix;
uniform vec2 uCa, uVig, uBlur, uWeave, uSunAt, uFew[${LENS_BLUR}], uDustAs[${DUST_N}];
uniform float uGain, uSplit, uHal, uSmudge, uMist, uSoftPx, uSmear;
uniform float uGrain, uSize, uMono, uChroma, uBand, uHotPx, uProcess, uCodec, uStar;
uniform float uDirtK, uKnee, uHalo, uSunK, uSunR, uFall, uHalOut, uRoll, uDpr, uAsp, uHalfPx;
uniform bool uLight, uFilm, uDigital, uDusty;
${RAYS}${STARS}const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
vec3 lin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 unlin(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
// Red and blue stand at their own sizes.
vec3 split3(vec2 p, vec2 red, vec2 blue, float lod) {
  return vec3(textureLod(uSrc, p + red, lod).r, textureLod(uSrc, p, lod).g, textureLod(uSrc, p + blue, lod).b);
}
// The noise tile, as draws of unit spread.
vec4 tile(vec2 px, int i) { return (texture(uTile, px / ${TILE_N}.0 + uTileAt[i].xy) * 2.0 - 1.0) * ${TILE_SPAN}.0; }
vec4 curve(vec3 c, float row) {
  vec3 x = clamp(c / ${f1(CURVE_TOP)}, 0.0, 1.0) * ${f1((CURVE_N - 1) / CURVE_N)} + ${f1(0.5 / CURVE_N)};
  return vec4(textureLod(uCurve, vec2(x.r, row), 0.0).r, textureLod(uCurve, vec2(x.g, row), 0.0).g, textureLod(uCurve, vec2(x.b, row), 0.0).b, 1.0);
}
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = vUv + uWeave, q = (uv - 0.5) * uQ;
  float r2 = min(dot(q, q), 1.2);
  vec2 p = warp(uv), off = p - 0.5;
  vec2 red = off * (${f1(FINISH.split)} * uSplit - uCa.x), blue = -off * (${f1(FINISH.split * 1.4)} * uSplit + uCa.y);
  vec3 c;
  // The corner's blur, in pixels, through the aperture that the rims leave open.
  vec2 amp = uBlur * r2;
  float wide = max(abs(amp.x), abs(amp.y)) * uHalfPx;
  if (wide > 0.35) {
    float r = sqrt(r2), lod = max(0.0, log2(wide * 0.5));
    vec2 out2 = q / max(r, 1e-4), round2 = vec2(-out2.y, out2.x);
    c = vec3(0.0);
    float n = 0.0;
    for (int i = 0; i < ${LENS_BLUR}; i++) {
      vec2 t = uFew[i];
      float open = step(length(t + vec2(0.0, uRims.x * r)), uRims.y) * step(length(t - vec2(0.0, uRims.z * r)), uRims.w) + 0.02;
      vec2 d = (round2 * t.x * amp.x + out2 * t.y * amp.y) * vec2(uOval, 1.0) / uQ;
      c += lin(split3(p + d, red, blue, lod)) * open;
      n += open;
    }
    c /= n;
  } else if (uSoftPx > 0.3) {
    vec2 s = uSoftPx * uDpr / vec2(textureSize(uSrc, 0));
    c = 0.25 * (lin(split3(p + s * vec2(0.9, 0.4), red, blue, 0.0)) + lin(split3(p + s * vec2(-0.4, 0.9), red, blue, 0.0))
      + lin(split3(p + s * vec2(-0.9, -0.4), red, blue, 0.0)) + lin(split3(p + s * vec2(0.4, -0.9), red, blue, 0.0)));
  } else c = lin(split3(p, red, blue, 0.0));
  if (uProcess > 0.0) {
    // Smooth what is nearly flat, then push the edges that stay.
    vec2 s = uDpr / vec2(textureSize(uSrc, 0));
    vec3 here = unlin(c), sum = here, near = vec3(0.0);
    float n = 1.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 2.399963 + 0.4;
      vec2 d = vec2(cos(a), sin(a)) * s;
      vec3 t = textureLod(uSrc, p + d * (1.2 + 0.45 * float(i)), 0.0).rgb;
      float w = exp(-dot(t - here, t - here) * 90.0);
      sum += t * w; n += w;
      near += textureLod(uSrc, p + d * 1.6, 0.0).rgb * 0.125;
    }
    vec3 flat3 = sum / n;
    c = lin(mix(here, flat3 + (here - near) * 1.6, uProcess));
  }
  if (uCodec > 0.0) {
    // A block keeps its mean; detail under the threshold goes. Colour has half the rows and columns.
    vec2 size = vec2(textureSize(uSrc, 0)), cell = 8.0 * uDpr / size, at = (floor(vUv / cell) + 0.5) * cell;
    float lod = log2(8.0 * uDpr), cut = 0.015 + 0.11 * uCodec;
    vec3 here = unlin(c), mean = textureLod(uSrc, warp(at), lod).rgb, next = textureLod(uSrc, p, max(lod - 1.5, 0.0)).rgb;
    float busy = length(next - mean) + 0.6 * length(here - next);
    float y = mix(dot(mean, LUMA), dot(here, LUMA), smoothstep(cut * 0.4, cut * 1.6, busy));
    // Coarse steps of brightness in what is left.
    float q8 = mix(128.0, 28.0, uCodec);
    y = mix(y, floor(y * q8 + 0.5) / q8, uCodec);
    vec2 cell2 = cell * 2.0;
    vec3 wide3 = textureLod(uSrc, warp((floor(vUv / cell2) + 0.5) * cell2), lod).rgb;
    vec3 tone = mix(here - dot(here, LUMA), wide3 - dot(wide3, LUMA), min(1.0, uCodec * 1.4));
    c = lin(y + tone);
  }
  c *= uTemp * (uGain * max(0.0, 1.0 + r2 * (uVig.x + r2 * uVig.y)));
  // Diffusion takes from the sharp picture what it spreads.
  c *= 1.0 - 0.22 * uMist;
  if (uGlow || uRays + uStars > 0) {
    vec3 glare = uGlow ? texture(uVeil, vUv).rgb : vec3(0.0);
    if (uRays > 0) glare += rays(vUv);
    if (uStars > 0) glare += stars(vUv);
    // Keep headroom for the stock's shoulder and the sensor's saturation.
    float knee = uFilm || uDigital ? 0.25 : 0.9;
    c += glare * uTemp * uGain / (1.0 + knee * max(glare.r, max(glare.g, glare.b)));
  }
  if (uLight) {
    // rgb lights the dirt; a is the light that the film base sends back.
    vec4 wide = texture(uGlare, uv);
    if (uSmudge > 0.0) {
      vec2 at = (vUv - 0.5) * vec2(min(uAsp, 2.0) * 0.5, 1.0) / uGrit.x + 0.5;
      float marks = pow(textureLod(uGrime, at, uGrit.z * 4.0).r / 0.3, uGrit.w) * 0.3;
      c += wide.rgb / (1.0 + 0.6 * max(wide.r, max(wide.g, wide.b))) * marks * uSmudge * 0.9 * uGain;
    }
    if (uHal > 0.0 && uFilm) {
      // It comes back into the red layer.
      c += uTint * uTint * (1.0 - exp(-wide.a * uGain * 0.55)) * uHal * 0.42
        * mix(1.0, uHalOut, smoothstep(uSunR * 0.97, uSunR * 1.03, length((vUv - uSunAt) * vec2(uAsp, 1.0))));
    }
    if (uSmear > 0.0) {
      // A CCD shifts its charge down the column, so the brightest light streaks all of it.
      float col = 0.0;
      for (int i = 0; i < ${FILM_COLUMN}; i++) col += dot(textureLod(uHot, vec2(uv.x, (float(i) + 0.5) / ${FILM_COLUMN}.0), 0.0).rgb, LUMA);
      c += vec3(0.95, 0.92, 1.0) * (1.0 - exp(-col / ${FILM_COLUMN}.0 * 0.6 * uGain)) * 0.3 * uSmear;
    }
  }
  if (uFormula) {
    // Traced glare adds in linear light.
    // Spherical and the wash screen on in display light. Anamorphic adds in linear light.
    vec3 over = vec3(0.0), add = vec3(0.0);
    for (int i = 0; i < uKeys; i++) {
      if (uKeyCol[i].w < 0.0) continue;
      // The wash is the wide part of flVeil() alone, and it never clips.
      if (uCinema[i].z > 0.0) over += uKeyCol[i].rgb * flVeil(flOffset(vUv, uKey[i].xy, uAsp, uKeyAt[i].w), vec3(FL_VEIL.xy, 0.0)) * uCinema[i].z * uKey[i].w;
      if (uStyle[i].w > 0.5) {
        // Scatter light in the glass before the medium records it.
        vec4 S = uKeyAt[i];
        vec2 d = (vUv - uKey[i].xy) * vec2(uAsp, 1.0);
        float r = length(flcNear(d, S.y, S.z)) / S.w;
        float inner = r / (0.012 + uKey[i].z * 0.65);
        float veil = 1.2 / (1.0 + inner * inner) + 0.18 * exp(-17.0 * r) + 0.024 * exp(-4.0 * r);
        add += uKeyCol[i].rgb * uKey[i].w * (veil * uAmt[i].x + flcRing(d / S.w) * uAmt[i].w);
        continue;
      }
      vec3 one = flLens(vUv, uKey[i].xy, uAsp, uKeyCol[i].rgb, uKeyAt[i].w, uAmt[i].xyz, vec4(uKeyAt[i].xyz, uOptics[i].w), vec4(uOptics[i].xyz, 0.0), 0.0, uLook[i], vec4(uKeyCol[i].w, uStyle[i].x, 0.5, uStyle[i].y), vec4(uStyle[i].z, 0.0, 48.0, 0.0), vec3(uCinema[i].xy, uPx));
      one = (one + uKeyCol[i].rgb * flcRing(flOffset(vUv, uKey[i].xy, uAsp, uKeyAt[i].w)) * uAmt[i].w) * uKey[i].w;
      if (uKeyCol[i].w < 0.5) over += one; else add += one;
    }
    c += add * uTemp * uGain;
    if (max(over.r, max(over.g, over.b)) > 0.0) c = max(c, lin(flScreen(unlin(c), over * unlin(uTemp * uGain))));
  }
  vec2 px = gl_FragCoord.xy / max(1.0, uDpr);
  c = max(uMix * c, 0.0);
  if (uDigital) {
    vec2 cell = floor(px) + 0.5;
    vec3 fine = vec3(tile(cell, 0).a, tile(cell + vec2(37.0, 11.0), 0).a, tile(cell + vec2(5.0, 71.0), 0).a), blot = tile(px / 2.6, 1).rgb;
    float grey = fine.g;
    // A camera fills in two of three colours at each pixel, so colour noise is coarse.
    // Noise reduction takes the fine noise and leaves the blotches.
    vec3 n = mix(vec3(grey) * (1.0 - 0.8 * uProcess), fine * (0.6 - 0.5 * uProcess) + blot * 0.9, uChroma);
    vec3 spread = sqrt(c * uShot + uRead);
    c += n * spread;
    // Rows read together share an error.
    c += tile(vec2(floor(px.y) * 7.0 + 0.5, 0.5), 0).a * spread.g * uBand * 0.35;
    if (uHotPx > 0.0) {
      float h = h21(cell);
      if (h > 1.0 - 0.0016 * uHotPx) c = mix(c, vec3(h21(cell + 3.1), h21(cell + 7.7), h21(cell + 1.3)) * 1.5, 0.9);
    }
    c = min(c, 1.0);
  }
  vec3 k = unlin(c);
  if (!uFilm && uHal > 0.0) {
    // With no medium, the halation is the finish's own: Star Chart's.
    float lod = log2(max(float(textureSize(uSrc, 0).y) * ${f1(FINISH.halReach)} * (1.0 + 4.0 * uHalo), 1.0));
    vec3 bl = 0.5 * (textureLod(uSrc, p, lod).rgb + textureLod(uSrc, p, lod + 1.5).rgb) * pow(uGain, ${f1(1 / 2.2)});
    float bright = max(dot(bl, LUMA) - uKnee * (1.0 - 0.8 * uHalo), 0.0) * ${f1(FINISH.halGain)};
    k += uTint * (1.0 - exp(-bright * 0.8)) * (${f1(FINISH.hal)} * uHal)
      * mix(1.0, uHalOut, smoothstep(uSunR * 0.97, uSunR * 1.03, length((vUv - uSunAt) * vec2(uAsp, 1.0))));
  }
  vec3 d = curve(k, 0.25).rgb;
  if (uFilm && uGrain > 0.0) {
    // Two sizes of clump, at a spread of 1 together.
    vec3 g = uSize > 1.02 ? tile(px / uSize, 0).rgb * 0.8 + tile(px / uSize * 1.9, 1).rgb * 0.6 : tile(floor(px) + 0.5, 0).rgb;
    // The layers lie on top of one another, so part of the grain is common.
    g = mix(mix(g, vec3(g.g), 0.25), vec3(g.g), uMono);
    d += g * curve(k, 0.75).rgb * uGrain;
  } else if (uStar > 0.0) d += tile(floor(px) + 0.5, 0).a * uStar;
  if (uDusty) {
    for (int i = 0; i < ${DUST_N}; i++) {
      if (uDustAs[i].y == 0.0) continue;
      vec2 e = (vUv - uDust[i].xy) * vec2(uAsp, 1.0);
      float s = uDust[i].z, a = uDust[i].w, hit;
      if (uDustAs[i].x > 1.5) hit = (1.0 - smoothstep(0.0004, 0.0013, abs(e.x + 0.0008 * sin(vUv.y * 9.0 + a)))) * step(0.35, h21(vec2(floor(vUv.y * 60.0), a)));
      else {
        e = vec2(e.x * cos(a) + e.y * sin(a), e.y * cos(a) - e.x * sin(a));
        if (uDustAs[i].x > 0.5) hit = (1.0 - smoothstep(0.0006, 0.0016, abs(e.y - sin(a * 3.0) * e.x * e.x * 14.0 - sin(e.x * 90.0 + a) * 0.002))) * step(abs(e.x), s);
        else { float t = atan(e.y, e.x); hit = 1.0 - smoothstep(s * 0.7, s, length(e) * (1.0 + 0.35 * sin(t * 3.0 + a) + 0.2 * sin(t * 5.0 + a * 2.0))); }
      }
      d = mix(d, vec3(uDustAs[i].y > 0.0 ? 0.96 : 0.04), hit * abs(uDustAs[i].y));
    }
  }
  // Star Chart's dirt, near the one light the toy names.
  if (uSunK > 0.0) {
    float smudge = texture(uDirt, vec2(vUv.x * min(uAsp, 2.0) * 0.5, vUv.y)).r + texture(uDirt, vUv).g;
    float e = length((vUv - uSunAt) * vec2(uAsp, 1.0));
    if (uSunR > 0.0) smudge *= 0.25 + 0.75 * smoothstep(uSunR, uSunR * 1.15, e);
    float sl = (exp(-max(e - uSunR, 0.0) / uFall) * 0.8 + 0.05) * uSunK;
    d += uSunCol * smudge * (1.0 - exp(-sl * 0.8)) * (${f1(FINISH.dirt)} * uDirtK);
  }
  d = mix(d, vec3(1.0, 0.98, 0.94), min(1.0, smoothstep(0.75, 1.02, dot(d, vec3(0.3, 0.55, 0.15))) * ${f1(FINISH.roll)} * uRoll));
  o = vec4(clamp(d, 0.0, 1.0), textureLod(uSrc, p, 0.0).a);
}`;

/** One frame for the stage. src holds mips and display colour. */
export type CamFrame = {
  src: WebGLTexture; w: number; h: number; ratio: number;
  look: FilmLook; finish: FinishMul; lights: readonly LensLight[];
  /** The halation's colour, and the luminance it starts at with no medium. */
  tint: ArrayLike<number>; knee: number;
  dirt: WebGLTexture; vao: WebGLVertexArrayObject | null; now: number; still: boolean;
};

/** The tallest the bright passes get, in pixels: glare needs no more. */
const GLARE_H = 540;
/** The uniform block's slot: the last that every device has, clear of a host's own. */
const GHOST_SLOT = 23;

export function makeFilmcam(gl: WebGL2RenderingContext) {
  const P = {
    hot: program(gl, TRI_VS, HOT_FS), down: program(gl, TRI_VS, DOWN_FS), ghost: program(gl, TRI_VS, GHOST_FS), veil: program(gl, TRI_VS, VEIL_FS), glow: program(gl, TRI_VS, GLOW_FS), line: program(gl, TRI_VS, LINE_FS),
    sum: program(gl, TRI_VS, SUM_FS), final: program(gl, TRI_VS, FINAL_FS),
  };
  let format: number = gl.RGBA16F;
  type Target = ReturnType<typeof target>;
  /** Each target opens when its first pass needs it. */
  let buf: Record<string, Target> = {}, size = '';
  // One framebuffer for each smaller level of the bright light.
  let steps: { fb: WebGLFramebuffer; w: number; h: number }[] = [];
  let live = false, dead = false, curveKey = '', lensKey = '', shot = lensShot(LENS_OFF, 1), lines: ReturnType<typeof lensLines> = [], linesKey = '';
  const pack = flarePack(), kept = new Map<object, FlareShot>();
  const block = new Float32Array(KEY_GHOSTS * 4 * 5);
  let blockBuf: WebGLBuffer | null = null;
  let tile: WebGLTexture | null = null, curve: WebGLTexture | null = null, grime: WebGLTexture | null = null;
  const hold = (tex: WebGLTexture | null, wrap: number) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  };
  // An upload takes the host's unpack state, so it is set here and put back.
  const upload = (fn: () => void) => {
    const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pre = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    fn();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
  };
  // The first draw makes these: a host's own bindings stay untouched until then.
  const open = () => {
    if (tile) return;
    format = renderable(gl, gl.RGBA16F) ? gl.RGBA16F : gl.RGBA8;
    tile = gl.createTexture();
    curve = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    hold(tile, gl.REPEAT);
    upload(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TILE_N, TILE_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile()));
    hold(curve, gl.CLAMP_TO_EDGE);
    grime = gl.createTexture();
    hold(grime, gl.MIRRORED_REPEAT);
    upload(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(4)));
  };
  // The dirt map bakes when the first knob wants it.
  let dirty = false;
  const soil = () => {
    if (dirty) return;
    dirty = true;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grime);
    upload(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GRIME_W, GRIME_H, 0, gl.RED, gl.UNSIGNED_BYTE, lensGrime()));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const drop = () => { for (const t of Object.values(buf)) free(gl, t); for (const t of steps) gl.deleteFramebuffer(t.fb); buf = {}; steps = []; };
  const gone = () => { for (const q of Object.values(P)) { gl.deleteProgram(q.p); gl.deleteShader(q.v); gl.deleteShader(q.f); } };
  const ready = linked(gl, P).then(
    () => { if (dead) gone(); else live = true; },
    (err: unknown) => { if (dead) gone(); else throw err; },
  );
  const keyRgb = new Float32Array(LENS_LIGHTS * 3);
  /** The starbursts, from the first light that needs one. */
  let starTex: WebGLTexture | null = null;
  const bank = starBank((layer, texels) => {
    gl.activeTexture(gl.TEXTURE8);
    const fresh = !starTex;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, starTex ??= gl.createTexture());
    if (fresh) {
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(STAR_W) + 1, gl.RGBA16F, STAR_W, STAR_H, STAR_LAYERS);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, x);
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, STAR_W, STAR_H, 1, gl.RGBA, gl.HALF_FLOAT, texels);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
  });
  const put = (unit: number, tex: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  return {
    ready,
    get live() { return live && !dead; },
    /** Draws the finished frame to the screen. */
    draw(f: CamFrame, med: FilmMedium, lens: LensLook) {
      open();
      const { w, h, ratio, finish } = f, asp = w / h, css = w / Math.max(ratio, 0.1);
      const lk = JSON.stringify(lens) + asp;
      if (lk !== lensKey) { lensKey = lk; linesKey = ''; kept.clear(); shot = lensShot(lens, asp); }
      const ck = [med.body, med.stock, med.push, med.print, med.fade, med.soft].join();
      if (ck !== curveKey) {
        curveKey = ck;
        put(0, curve);
        upload(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, CURVE_N, 2, 0, gl.RGBA, gl.FLOAT, toneCurve(med)));
      }
      if (shot.smudge > 0) soil();
      const s = shot, b = bodyShot(med, finish, css, f.tint), gate = filmGate(f.now, med, f.look, f.still);
      const diag = Math.hypot(asp, 1), qx = 2 * asp / diag, qy = 2 / diag, near = f.lights[0];
      bank.next();
      const p = packFlares(pack, s, lens, f.lights, asp, kept, bank.layer);
      // Old looks would pile up while a knob moves.
      if (kept.size > 32) kept.clear();
      // What the highlights draw, and what needs the bright light at all.
      const all = !s.named, ghosts = all && s.ghostOn, skin = b.film && b.hal > 0, glows = s.mist > 0 || s.haze > 0;
      const light = ghosts || all && s.rays.length > 0 || glows || s.smudge > 0 || skin || b.smear > 0, veiled = ghosts || all && s.rays.length > 0 || glows || p.ghosts > 0;
      const name = (n: typeof P.hot.u) => { gl.uniform1i(n.uKeys, p.lights); gl.uniform4fv(n.uKey, p.key); gl.uniform2f(n.uQ, qx, qy); };
      const k = Math.min(0.5, GLARE_H / h), gw = Math.max(1, Math.round(w * k)), gh = Math.max(1, Math.round(h * k));
      const bend = (n: typeof P.hot.u) => {
        gl.uniform1i(n.uLens, s.on ? 1 : 0);
        gl.uniform4f(n.uDist, s.dist[0], s.dist[1], s.dist[2], s.dist[3]);
        gl.uniform2f(n.uQ, qx, qy);
        gl.uniform2f(n.uWide, s.wide[0], s.wide[1]);
        gl.uniform1f(n.uDistK, s.distK);
        gl.uniform1f(n.uBend, s.bend);
        gl.uniform1f(n.uFit, s.fit);
      };
      gl.bindVertexArray(f.vao);
      if (size !== `${gw} ${gh}`) { drop(); size = `${gw} ${gh}`; }
      const room = (key: string, part = 1, mips = false) => (buf[key] ??= (gl.activeTexture(gl.TEXTURE0), target(gl, Math.max(1, Math.round(gw * part)), Math.max(1, Math.round(gh * part)), { format, mips })));
      if (light) {
        const hot = room('hot', 1, true);
        if (!steps.length) steps = Array.from({ length: Math.min(GLOW_LEVELS, Math.floor(Math.log2(Math.max(gw, gh)))) }, (_, i) => {
          const fb = gl.createFramebuffer()!;
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hot.tex, i + 1);
          return { fb, w: Math.max(1, gw >> i + 1), h: Math.max(1, gh >> i + 1) };
        });
        gl.useProgram(P.hot.p);
        bend(P.hot.u);
        put(0, f.src);
        gl.uniform1i(P.hot.u.uSrc, 0);
        gl.uniform1f(P.hot.u.uLod, Math.max(0, Math.log2(h / gh) - 1));
        tri(gl, hot);
        put(0, hot.tex);
        gl.useProgram(P.down.p);
        gl.uniform1i(P.down.u.uHot, 0);
        steps.forEach((t, i) => {
          // The level it draws to stays out of the shader's reach.
          // The shader names its level: some drivers ignore TEXTURE_BASE_LEVEL.
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, i);
          gl.uniform1i(P.down.u.uFrom, i);
          tri(gl, t);
        });
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, steps.length);
      }
      if (light || veiled) {
        const g = lensGlow(s, skin ? b.hal : 0, b.reach, gw, gh), hot = light ? buf.hot.tex : f.src;
        if (ghosts) {
          // A new target takes unit 0, so it opens before the pass binds.
          const n = P.ghost.u, to = room('ghost', 0.5);
          put(0, hot);
          gl.useProgram(P.ghost.p);
          name(n);
          gl.uniform1i(n.uBare, p.lights);
          gl.uniform1i(n.uHot, 0);
          gl.uniform2fv(n.uTaps, s.taps);
          gl.uniform4fv(n.uGhost, s.ghosts.flatMap(x => [...x.rgb, 1]));
          gl.uniform2fv(n.uGhostB, s.ghosts.flatMap(x => [x.m, x.b]));
          gl.uniform1f(n.uGhostCa, s.ghostCa);
          gl.uniform1f(n.uOval, s.oval);
          gl.uniform1f(n.uH, gh * diag / 2);
          tri(gl, to);
        }
        if (veiled) {
          const v = P.veil.u, to = room('veil');
          gl.useProgram(P.veil.p);
          name(v);
          put(1, ghosts ? buf.ghost.tex : f.src);
          put(0, hot);
          gl.uniform1i(v.uHot, 0);
          gl.uniform1i(v.uGhosts, 1);
          gl.uniform1i(v.uAll, ghosts ? 1 : 0);
          gl.uniform1i(v.uGhostN, p.ghosts);
          [p.ghostA, p.ghostB, p.ghostBand, p.ghostRim, p.ghostStop].forEach((x, i) => block.set(x, i * x.length));
          gl.uniformBlockBinding(P.veil.p, gl.getUniformBlockIndex(P.veil.p, 'Ghosts'), GHOST_SLOT);
          gl.bindBufferBase(gl.UNIFORM_BUFFER, GHOST_SLOT, blockBuf ??= gl.createBuffer());
          gl.bufferData(gl.UNIFORM_BUFFER, block, gl.DYNAMIC_DRAW);
          for (let i = 0; i < LENS_LIGHTS; i++) keyRgb.set(p.col.subarray(i * 4, i * 4 + 3), i * 3);
          gl.uniform3fv(v.uKeyCol, keyRgb);
          gl.uniform1fv(v.uGlow, g.veil);
          gl.uniform2f(v.uIris, s.iris[0], s.iris[1]);
          gl.uniform1f(v.uGhostPixel, 1 / (gh * diag));
          tri(gl, to);
          gl.bindBufferBase(gl.UNIFORM_BUFFER, GHOST_SLOT, null);
        }
        if (s.smudge > 0 || skin) {
          const to = room('wide');
          gl.useProgram(P.glow.p);
          put(0, hot);
          gl.uniform1i(P.glow.u.uHot, 0);
          gl.uniform1fv(P.glow.u.uLit, g.lit);
          gl.uniform1fv(P.glow.u.uSkin, g.skin);
          tri(gl, to);
        }
        // Each ray widens blur by blur, then one pass adds all its blurs to the veil.
        if (all && s.rays.length) {
          const key = `${gh}`;
          if (key !== linesKey) { linesKey = key; lines = lensLines(s.rays, gh); }
          // A raw host sets its blend function once, so it goes back as it was.
          const was = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA, gl.BLEND_EQUATION_RGB, gl.BLEND_EQUATION_ALPHA].map(e => gl.getParameter(e) as number);
          const L = P.line.u, S = P.sum.u;
          for (const l of lines) {
            const x = Math.cos(l.a) / gw, y = Math.sin(l.a) / gh;
            gl.useProgram(P.line.p);
            name(L);
            gl.uniform1i(L.uBare, p.lights);
            gl.uniform1i(L.uIn, 0);
            gl.uniform1f(L.uArea, l.area);
            l.px.forEach((px, i) => {
              const to = room(`s${i}`);
              put(0, i ? buf[`s${i - 1}`].tex : hot);
              gl.uniform2f(L.uStep, x * px, y * px);
              gl.uniform1f(L.uCut, i ? 0 : 2.4);
              tri(gl, to);
            });
            gl.useProgram(P.sum.p);
            for (let i = LINE_STEPS - 1; i >= 0; i--) { put(i, buf[`s${Math.min(i, l.px.length - 1)}`].tex); gl.uniform1i(S[`uS${i}`], i); }
            gl.uniform3fv(S.uRgb, l.rgb.flat());
            gl.uniform1i(S.uCount, l.px.length);
            gl.uniform4f(S.uOrders, l.orders[0], l.orders[1], l.orders[2], l.orders[3]);
            gl.uniform2f(S.uGap, x * l.gap, y * l.gap);
            gl.uniform1f(S.uFan, l.fan);
            gl.enable(gl.BLEND);
            gl.blendEquation(gl.FUNC_ADD);
            gl.blendFunc(gl.ONE, gl.ONE);
            tri(gl, buf.veil);
            gl.disable(gl.BLEND);
          }
          gl.blendFuncSeparate(was[0], was[1], was[2], was[3]);
          gl.blendEquationSeparate(was[4], was[5]);
        }
      }
      const u = P.final.u, set = (n: string, x: number) => gl.uniform1f(u[n], x), v3 = (n: string, x: ArrayLike<number>) => gl.uniform3f(u[n], x[0], x[1], x[2]);
      gl.useProgram(P.final.p);
      [f.src, light ? buf.hot.tex : f.src, veiled ? buf.veil.tex : f.src, curve, tile, f.dirt, grime, buf.wide?.tex ?? f.src].forEach((t, i) => put(i, t));
      ['uSrc', 'uHot', 'uVeil', 'uCurve', 'uTile', 'uDirt', 'uGrime', 'uGlare'].forEach((n, i) => gl.uniform1i(u[n], i));
      bend(u);
      gl.uniform1i(u.uLight, light ? 1 : 0);
      gl.uniform1i(u.uGlow, veiled ? 1 : 0);
      gl.uniform1i(u.uFilm, b.film ? 1 : 0);
      gl.uniform1i(u.uDigital, b.digital ? 1 : 0);
      gl.uniform4f(u.uRims, s.rims[0], s.rims[1], s.rims[2], s.rims[3]);
      gl.uniform2f(u.uCa, s.ca[0], s.ca[1]);
      gl.uniform2f(u.uVig, s.vig[0], s.vig[1]);
      gl.uniform2f(u.uBlur, s.blur[0], s.blur[1]);
      gl.uniform2fv(u.uFew, s.few);
      // The gate's y runs down; GL's runs up.
      gl.uniform2f(u.uWeave, gate.x * ratio / w, -gate.y * ratio / h);
      // The grain moves on 24 times a second, and holds still for reduced motion.
      const n = f.still ? 0 : Math.floor(f.now / 1000 * FINISH.grainFps), hop = (i: number) => { const x = Math.sin(n * 12.9898 + i * 78.233) * 43758.5453; return Math.floor((x - Math.floor(x)) * TILE_N) / TILE_N; };
      gl.uniform4fv(u.uTileAt, [hop(1), hop(2), 0, 0, hop(3), hop(4), 0, 0]);
      const dust = filmDust(f.now, med, f.look, f.still);
      gl.uniform1i(u.uDusty, med.body === 1 && med.dust > 0 ? 1 : 0);
      gl.uniform4fv(u.uDust, dust.at);
      gl.uniform2fv(u.uDustAs, dust.as);
      // GL reads a matrix column by column.
      gl.uniformMatrix3fv(u.uMix, true, b.mix);
      v3('uTemp', b.temp); v3('uTint', b.tint); v3('uShot', b.shot); v3('uRead', b.read); v3('uSunCol', near?.col ?? [1, 1, 1]);
      const sun = near ? lensPlace(s, near.at, asp) : [-9, -9];
      gl.uniform1i(u.uRays, p.rays);
      gl.uniform1i(u.uStars, p.stars);
      // Two samplers of two kinds may not share a unit.
      gl.uniform1i(u.uBurst, 8);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, starTex);
      gl.uniform1i(u.uFormula, p.formula ? 1 : 0);
      if (p.lights) {
        name(u);
        gl.uniform4fv(u.uKeyAt, p.at);
        gl.uniform4fv(u.uKeyCol, p.col);
        gl.uniform1f(u.uPx, 0.8 / h);
        if (p.rays) { gl.uniform4fv(u.uRayA, p.rayA); gl.uniform4fv(u.uRayB, p.rayB); gl.uniform4fv(u.uRayC, p.rayC); }
        if (p.stars) { gl.uniform4fv(u.uStarA, p.starA); gl.uniform4fv(u.uStarB, p.starB); }
        if (p.formula) { gl.uniform4fv(u.uAmt, p.amt); gl.uniform4fv(u.uOptics, p.opt); gl.uniform4fv(u.uLook, p.look); gl.uniform4fv(u.uStyle, p.style); gl.uniform4fv(u.uCinema, p.cinema); }
      }
      gl.uniform4f(u.uGrit, ...s.dirt);
      gl.uniform2f(u.uSunAt, sun[0], sun[1]);
      for (const [name, x] of Object.entries({
        uOval: s.oval, uGain: gate.gain, uSplit: finish.split, uHal: b.hal, uKnee: f.knee, uHalo: med.halo, uSmudge: s.smudge, uMist: s.mist,
        uSoftPx: b.blur, uSmear: b.smear, uGrain: b.grain, uSize: b.size, uMono: b.mono ? 1 : 0, uChroma: b.chroma, uBand: b.band, uHotPx: b.hot, uProcess: b.process, uCodec: b.codec,
        uStar: b.film || b.digital ? 0 : finish.grain * FINISH.grain, uDirtK: finish.dirt, uSunK: near && near.k > 0 ? near.k : 0, uSunR: near?.r ?? 0,
        uFall: near?.fall || FINISH.dirtFall, uHalOut: near?.r ? near.halOut ?? 1 : 1, uRoll: finish.roll, uDpr: ratio, uAsp: asp, uHalfPx: diag / 2 * h,
      })) set(name, x);
      tri(gl, null);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      for (let unit = 7; unit >= 0; unit--) put(unit, null);
    },
    dispose() {
      if (dead) return;
      dead = true;
      drop();
      gl.deleteTexture(starTex); gl.deleteTexture(tile); gl.deleteTexture(curve); gl.deleteTexture(grime); gl.deleteBuffer(blockBuf);
      if (live) gone();
    },
  };
}
export type Filmcam = ReturnType<typeof makeFilmcam>;
