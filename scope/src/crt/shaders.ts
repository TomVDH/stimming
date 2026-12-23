/* ---------- shaders ---------- */
import { FLASHGUARD } from '../../../shared/flashguard.js';
import { fail } from '../util.ts';
import { type Prog } from '../types.ts';
import { gl } from '../main.ts';
export const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
// Afterglow: each channel fades at its own rate.
export const DECAY = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDecay; uniform float uEps;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg * uDecay - uEps, 0.0), 0.0)).xy, 0.0, 1.0); }`;
// Ghosting, after Sonar: the face keeps the brighter of now and a fading past.
// It leaves a soft trail and evens out flicker between frames.
export const GHOST = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uOld; uniform float uK;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg, texture(uOld, vUv).rg * uK), 0.0)).xy, 0.0, 1.0); }`;
// One quad per sample step; it covers the segment plus the beam's spread.
export const BEAM_VS = `#version 300 es
in vec2 aCorner; in vec4 aSeg; in float aE;
uniform vec2 uRes; uniform float uSigma;
out vec2 vP; flat out vec4 vSeg; flat out float vE;
void main() {
  vec2 a = aSeg.xy, b = aSeg.zw, d = b - a;
  float l = length(d);
  vec2 u = l > 1e-4 ? d / l : vec2(1.0, 0.0), n = vec2(-u.y, u.x);
  float r = uSigma * 4.0;
  vec2 p = (aCorner.x < 0.0 ? a - u * r : b + u * r) + n * aCorner.y * r;
  vP = p; vSeg = aSeg; vE = aE;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);
}`;
// A gaussian spot swept along the segment: the exposure integrates exactly.
// A short segment holds the same energy, so slow beams burn brighter.
// The spot falls to zero at the quad's side, so a hot spot shows no edge.
export const BEAM_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vSeg; flat in float vE;
uniform float uSigma; uniform vec2 uW;
out vec4 o;
float erf1(float x) {
  float s = sign(x); x = abs(x);
  float t = 1.0 + x * (0.278393 + x * (0.230389 + x * (0.000972 + x * 0.078108)));
  t *= t; t *= t;
  return s - s / t;
}
void main() {
  vec2 a = vSeg.xy, d = vSeg.zw - a;
  float l = length(d);
  vec2 u = l > 1e-4 ? d / l : vec2(1.0, 0.0);
  float len = max(l, 0.05 * uSigma);
  vec2 w = vP - a;
  float s = dot(w, u), perp2 = max(dot(w, w) - s * s, 0.0);
  float k = 0.70710678 / uSigma;
  float along = erf1((len - s) * k) + erf1(s * k);
  float side = max(exp(-perp2 / (2.0 * uSigma * uSigma)) - 3.3546e-4, 0.0);
  float e = vE / len * side * along / (5.0132565 * uSigma);
  o = vec4(e * uW, 0.0, 0.0);
}`;
// Four bilinear taps average a four by four block.
// A soft knee caps hot light at about six, the level of a bright line.
export const DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel, uGain;
${FLASHGUARD}
vec2 knee(vec2 x) { vec2 q = x * uGain / 6.0; q *= q; return x * inversesqrt(sqrt(1.0 + q * q)); }
// The guard keeps broken light out of the bloom.
vec2 tap(vec2 d) { return knee(fgSafe(vec3(texture(uSrc, vUv + uTexel * d).rg, 0.0)).xy); }
void main() {
  vec2 s = tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))
         + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  o = vec4(s * 0.25, 0.0, 1.0);
}`;
// A true gaussian, one axis per pass, so a halo is round at any brightness.
// uTaps holds the offset and weight of the centre tap, then of each tap pair.
export const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir; uniform vec2 uTaps[9];
void main() {
  vec2 s = texture(uSrc, vUv).rg * uTaps[0].y;
  for (int i = 1; i < 9; i++) s += (texture(uSrc, vUv + uDir * uTaps[i].x).rg + texture(uSrc, vUv - uDir * uTaps[i].x).rg) * uTaps[i].y;
  o = vec4(s, 0.0, 1.0);
}`;
// The screen: one bulged tube face behind dusty glass.
// The beam and the HUD both emit through fringe, grille and scanlines.
export const SCREEN = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uAccum, uBloom, uHud, uGlass;
uniform vec2 uRes;
uniform float uDpr, uTime, uWarp, uFringe, uPower;
uniform vec3 uFlash, uGlow, uGain, uTint;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
// Barrel curvature: the face bulges, so the content squeezes to the edges.
vec2 warp(vec2 uv) {
  vec2 as = vec2(uRes.x / uRes.y, 1.0), c = (uv - 0.5) * as;
  return c * (1.0 + uWarp * dot(c, c)) / as + 0.5;
}
vec3 phosphor(vec2 uv) {
  vec2 e = texture(uAccum, uv).rg;
  float a = 1.0 - exp(-e.r * uGain.x), b = 1.0 - exp(-e.g * uGain.y);
  float hot = 1.0 - exp(-e.r * uGain.x * 0.08);
  return uFlash * a + uGlow * b + vec3(0.9, 0.95, 1.0) * hot * hot * 0.9;
}
void main() {
  vec2 uv0 = gl_FragCoord.xy / uRes, uv = warp(uv0);
  // Power-on: a dot opens to a line, then the raster opens to full height.
  vec2 open = vec2(max(0.002, smoothstep(0.0, 0.3, uPower)), max(0.002, smoothstep(0.22, 0.78, uPower)));
  uv = (uv - 0.5) / open + 0.5;
  // Past the edge of the warped face the tube is black.
  vec2 edge = min(uv, 1.0 - uv) * uRes;
  float inside = clamp(min(edge.x, edge.y) / (2.0 * uDpr), 0.0, 1.0);

  // Each colour lands a little apart, more so away from centre.
  vec2 ca = (uv - 0.5) * uFringe + vec2(0.7 * uDpr / uRes.x, 0.0);
  vec3 beam = vec3(phosphor(uv + ca).r, phosphor(uv).g, phosphor(uv - ca).b);
  vec3 hud = vec3(texture(uHud, uv + ca * 1.4).r, texture(uHud, uv).r, texture(uHud, uv - ca * 1.4).r) * uTint;
  // Where the HUD's blue exceeds its green, the art dims the beam.
  vec4 hv = texture(uHud, uv);
  float cover = clamp(hv.b - hv.g, 0.0, 1.0);
  vec3 light = beam * (1.0 - cover) + hud;

  // Aperture grille and scanlines follow the bulged raster.
  vec2 pw = uv * uRes;
  float m = floor(mod(pw.x / max(1.0, floor(uDpr + 0.5)), 3.0));
  vec3 grille = vec3(m == 0.0, m == 1.0, m == 2.0) * 0.75 + 0.42;
  float lum = clamp(dot(light, vec3(0.3, 0.6, 0.1)), 0.0, 1.0);
  float sy = fract(pw.y / (3.0 * uDpr)) - 0.5, sw = mix(0.2, 0.52, lum);
  light *= grille * exp(-sy * sy / (sw * sw)) * 1.55;

  // Halation: the beam's bloom and a wide halo round the HUD.
  vec2 bl = texture(uBloom, uv).rg;
  vec3 halo = (uFlash * (1.0 - exp(-bl.r * uGain.x)) + uGlow * (1.0 - exp(-bl.g * uGain.y))) * uGain.z * (1.0 - 0.85 * cover);
  halo += uTint * (textureLod(uHud, uv, 3.5).r * 0.3 + textureLod(uHud, uv, 5.5).r * 0.18);

  // Unlit phosphor is a dim grey-green with the grille just visible.
  vec3 col = vec3(0.010, 0.013, 0.012) * mix(vec3(1.0), grille, 0.5);
  // A faint band rolls down the raster.
  float roll = exp(-pow((fract(uv0.y + uTime * 0.07) - 0.5) * 9.0, 2.0)) * 0.03;
  col += light * (1.0 + roll) + halo * (1.0 + roll);

  // Smudges on the glass spread the halo; dust blocks light and catches it.
  vec2 gl2 = texelFetch(uGlass, ivec2(gl_FragCoord.xy), 0).rg;
  float du = gl2.r, sm = gl2.g;
  float glowLum = dot(halo, vec3(0.3, 0.6, 0.1));
  col += halo * sm * 1.1 + vec3(0.006, 0.007, 0.007) * sm;
  col = col * (1.0 - 0.5 * du) + du * (0.008 + 0.7 * glowLum) * vec3(0.9, 0.9, 0.85);

  // The corners fall off; a broad dull sheen sits high on the left.
  vec2 c = (uv0 - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - 0.38 * smoothstep(0.25, 1.1, dot(c, c));
  col += (1.0 - smoothstep(0.0, 0.85, length((uv0 - vec2(0.22, 0.86)) * vec2(0.8, 1.5)))) * 0.008;
  col *= 1.0 + 0.012 * sin(uTime * 113.0);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.006;
  col *= inside * (1.0 + 3.0 * (1.0 - smoothstep(0.55, 1.0, uPower)));
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  o = vec4(col, 1.0);
}`;
// The glass: dust in red, smudges in green; it renders once per layout.
export const GLASS = `#version 300 es
precision highp float;
out vec4 o;
uniform float uDpr;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
// Specks of dust and a few soft motes sit on the glass, in CSS pixels.
float dust(vec2 p) {
  vec2 c = floor(p / 7.0);
  float d = 0.0;
  if (hash(c) > 0.94) {
    vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) * 7.0;
    float r = 0.45 + 1.1 * hash(c + 1.3);
    d += (1.0 - smoothstep(r * 0.4, r, length(p - c * 7.0 - o))) * (0.35 + 0.65 * hash(c + 9.2));
  }
  vec2 c2 = floor(p / 53.0);
  if (hash(c2 + 17.0) > 0.82) {
    vec2 o = vec2(hash(c2 + 5.3), hash(c2 + 2.9)) * 53.0;
    float r = 2.0 + 4.0 * hash(c2 + 8.1);
    d += (1.0 - smoothstep(0.0, r, length(p - c2 * 53.0 - o))) * 0.3;
  }
  return d;
}
float smudge(vec2 p) {
  float n = vnoise(p / 190.0) * 0.6 + vnoise(p / 64.0) * 0.28 + vnoise(p / 21.0) * 0.12;
  return smoothstep(0.56, 0.86, n);
}
void main() {
  vec2 css = gl_FragCoord.xy / uDpr;
  o = vec4(clamp(dust(css), 0.0, 1.0), smudge(css), 0.0, 1.0);
}`;
export const SCREEN_VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
// Segment data: a then b in pixels, then energy.
export const MAXSEG = 18000;
export const inst = new Float32Array(MAXSEG * 5);

export function program(vs: string, fs: string, attrs: string[]): Prog {
  const p = gl.createProgram()!;
  ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]).forEach(([type, src]) => {
    const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); fail(); }
    gl.attachShader(p, sh);
  });
  attrs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); fail(); }
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(p, i)!.name; u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
