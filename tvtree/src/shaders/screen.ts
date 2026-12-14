import { LIB } from '../lib.ts';
import { TW, TH } from './atlas.ts';
import SCREEN_VS from './screen.vert.glsl';

/* ---------- the tube face: picture, scanlines, power-off and glass ---------- */
export { SCREEN_VS };
export const SCREEN_FS = `
uniform sampler2D tAtlas;
uniform vec4 uTile;
uniform float uOff, uFlash, uTime, uSeed, uBright, uJolt, uLines;
varying vec2 vUv;
varying vec3 vN, vW;
${LIB}
const vec2 HT = vec2(0.5 / ${TW}.0, 0.5 / ${TH}.0);
vec3 src(vec2 q) { return texture2D(tAtlas, uTile.xy + clamp(q, HT, 1.0 - HT) * uTile.zw).rgb; }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  // The picture bows outward like a tube face.
  vec2 c = p * (1.0 + 0.075 * dot(p, p)) * 0.965;
  c.x += uJolt * sin(p.y * 9.0 + uTime * 40.0) * 0.04;
  float edge = sdBox(p, vec2(1.0), 0.2), aa = fwidth(edge) * 1.2;
  float inside = 1.0 - smoothstep(-aa, aa, edge);
  // Power off squeezes the picture to a line, then a dot.
  float k = uOff;
  float sy = mix(1.0, 0.014, smoothstep(0.0, 0.42, k)), sx = mix(1.0, 0.016, smoothstep(0.4, 0.76, k));
  vec2 cc = c / vec2(sx, sy);
  float pic = smoothstep(1.0, 0.97, abs(cc.x)) * smoothstep(1.0, 0.9, abs(cc.y));
  vec2 q = cc * 0.5 + 0.5;
  float cb = 1.5 / ${TW}.0, sm = 2.6 / ${TW}.0;
  vec3 col = vec3(src(q + vec2(cb, 0.0)).r, src(q).g, src(q - vec2(cb, 0.0)).b) * 0.7;
  col += (src(q + vec2(sm, 0.0)) + src(q - vec2(sm, 0.0))) * 0.15;
  vec2 o = vec2(6.0 / ${TW}.0, 4.0 / ${TH}.0);
  vec3 glow = src(q + o) + src(q - o) + src(q + vec2(o.x, -o.y)) + src(q - vec2(o.x, -o.y));
  col = pow(col, vec3(2.2)) + pow(glow * 0.25, vec3(2.2)) * 0.22;
  // Bright scanlines swell.
  // Tiny screens fade the scanlines out.
  float y = q.y * uLines, f = fract(y) - 0.5, lum = dot(col, vec3(0.3, 0.6, 0.1));
  float wd = mix(0.2, 0.4, clamp(lum, 0.0, 1.0)), scan = exp(-f * f / (2.0 * wd * wd)) * 1.45;
  col *= mix(scan, 0.95, smoothstep(0.35, 0.8, fwidth(y)));
  float gx = mod(gl_FragCoord.x, 3.0);
  col *= mix(vec3(1.0), vec3(gx < 1.0 ? 1.12 : 0.9, gx >= 1.0 && gx < 2.0 ? 1.12 : 0.9, gx >= 2.0 ? 1.12 : 0.9), 0.35);
  col *= 1.0 - 0.45 * pow(clamp(dot(p, p) * 0.5, 0.0, 1.0), 1.6);
  col *= 0.97 + 0.03 * sin(uTime * 51.0 + uSeed * 9.0);
  float roll = fract(q.y * 0.7 - uTime * 0.13 + uSeed);
  col *= 0.95 + 0.07 * smoothstep(0.0, 0.12, roll) * smoothstep(0.3, 0.12, roll);
  float boost = 1.0 + (1.0 / sy - 1.0) * 0.05 + (1.0 / sx - 1.0) * 0.04;
  col *= pic * boost * (1.0 - smoothstep(0.76, 0.9, k)) * uBright;
  // The squeezed line and the last dot glow white-blue.
  float lg = smoothstep(0.28, 0.42, k) * (1.0 - smoothstep(0.84, 1.0, k));
  float dl = length(vec2(max(abs(c.x) - sx, 0.0), c.y));
  col += vec3(0.75, 0.88, 1.0) * lg * (exp(-dl * dl * 90.0) * 1.6 + exp(-dot(c, c) * 30.0) * smoothstep(0.6, 0.8, k) * 2.0);
  col += vec3(0.8, 0.9, 1.0) * uFlash * exp(-dot(c, c) * 1.2) * 1.5;
  // The dark glass carries a soft window highlight.
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), R = reflect(-V, N);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  float hl = pow(max(dot(R, normalize(vec3(-0.45, 0.7, 0.55))), 0.0), 30.0);
  // Dust and smudges: soft patches lift the grey and scatter the highlight.
  float smudge = smoothstep(0.5, 0.85, vn(p * 2.4 + uSeed * 31.0)), dust = vn(p * 9.0 + uSeed * 17.0);
  float film = clamp(smudge * 0.8 + smoothstep(0.55, 0.9, dust) * 0.2, 0.0, 1.0);
  float hlSoft = pow(max(dot(R, normalize(vec3(-0.45, 0.7, 0.55))), 0.0), 7.0);
  hl = hl * (1.0 - 0.6 * smudge) + hlSoft * smudge * 0.22;
  vec3 glass = vec3(0.01, 0.013, 0.018) + vec3(0.012) * film + vec3(0.55, 0.62, 0.75) * (fres * 0.3 + hl * 0.45);
  // The picture's own light bounces back faintly at the corners.
  glass += col * 0.04 * fres;
  glass += vec3(0.03) * smoothstep(0.25, 0.0, abs(p.x * 0.6 + p.y - 0.75)) * step(0.0, p.y);
  gl_FragColor = vec4(mix(vec3(0.004, 0.005, 0.008), col + glass, inside), 1.0);
}`;
