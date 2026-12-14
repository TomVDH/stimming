// Opal turn shaders: two small programs, so a D3D11 driver links each fast.
// SCENE casts one ray a pixel into the tray: the dome, or the velvet.
// The play of colour is the shared part, shared/opal.js.
// FINAL tones the frame and adds the bloom.

import { OUTPUT } from '../../shared/output.js';
import { OPAL_GLSL } from '../../shared/opal.js';
const HEAD = `#version 300 es
precision highp float;
`;

const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

export const SCENE_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform highp sampler2D uDomA, uDomB;
// World to tray: the tray tilts under a fixed eye and light.
uniform mat3 uRinv;
uniform vec3 uCam, uCamR, uCamU, uCamF;
uniform float uTanH, uAsp, uPix;
// The soft box: its direction, its two axes, its half sizes.
uniform vec3 uL, uLx, uLy;
uniform vec2 uBox;
uniform float uKey, uGlint;
// The cut: one or two domes, each a centre and semi-axes.
uniform vec3 uAx0, uAx1;
uniform vec2 uC0, uC1;
uniform int uLobes;
${NOISE}
// 1 at the stone's centre, 0 at its outline: the best of the domes.
float opalRim(vec2 xy) {
  vec2 a = (xy - uC0) / uAx0.xy;
  float r = 1.0 - dot(a, a);
  if (uLobes > 1) { vec2 b = (xy - uC1) / uAx1.xy; r = max(r, 1.0 - dot(b, b)); }
  return r;
}
${OPAL_GLSL}

// The room as the dome reflects it: dark, and the soft box's bright window.
vec3 env(vec3 r) {
  vec3 w = transpose(uRinv) * r;
  // A dim room: walls lit a little by the box, darker overhead.
  vec3 c = vec3(0.004, 0.0045, 0.006) + vec3(0.03, 0.03, 0.036) * exp(-abs(w.z) * 4.0) * (0.6 + 0.4 * dot(w.xy, uL.xy));
  float f = dot(w, uL);
  if (f > 0.15) {
    vec2 q = vec2(dot(w, uLx), dot(w, uLy)) / f;
    vec2 e = abs(q) - uBox + 0.07;
    float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.07;
    // The diffuser is brighter at its centre; a soft halo leaks round it.
    float panel;
    panel = smoothstep(0.03, -0.03, sd) * (1.0 - 0.45 * dot(q / uBox, q / uBox));
    c += vec3(1.0, 0.97, 0.92) * uKey * (panel * 11.0 + 0.25 * exp(-max(sd, 0.0) * 9.0));
  }
  // Below the tray's horizon the dome sees the velvet.
  return w.z < -0.02 ? vec3(0.0015, 0.0013, 0.0024) : c;
}

// The shade one dome throws: how far the light ray passes from it.
float domeShade(vec3 p, vec3 lt, vec2 c, vec3 ax) {
  vec3 o = (p - vec3(c, 0.0)) / ax, d = lt / ax;
  float tc = -dot(o, d) / dot(d, d);
  float m = length(o + d * max(tc, 0.0));
  float w = 0.08 + 0.35 * max(tc, 0.0);
  return tc > 0.0 ? smoothstep(1.0 - w, 1.0 + w, m) : 1.0;
}

// The velvet: deep indigo pile, a sheen at grazing angles, the stone's shadow.
vec3 velvet(vec3 p, vec3 rd, vec3 lt) {
  float crush = vn(p.xy * 1.7 + 3.0) * 0.6 + vn(p.xy * 4.3 + 9.0) * 0.4;
  float pile = vn(p.xy * 150.0) * 0.55 + vn(p.xy * 380.0 + 5.0) * 0.45;
  float nv = clamp(-rd.z, 0.0, 1.0);
  float ndl = max(lt.z, 0.0);
  // The soft box throws a pool of light round the stone.
  vec2 pc = p.xy - vec2(lt.x, lt.y) * 0.25;
  float pool = exp(-dot(pc, pc) * 0.3);
  vec3 alb = vec3(0.016, 0.013, 0.03) * (0.75 + 0.5 * crush);
  float sheen = (0.07 + 0.9 * pow(1.0 - nv, 4.0)) * (0.5 + 0.9 * crush) * (0.7 + 0.6 * pile);
  vec3 c = (alb * (0.8 + 0.4 * pile) + vec3(0.035, 0.03, 0.07) * sheen) * ndl * pool * uKey * 0.3;
  // The stone's shadow: closest approach of the light ray to each dome.
  float sh = domeShade(p, lt, uC0, uAx0);
  // Contact shade where the dome meets the pile.
  float e = length((p.xy - uC0) / uAx0.xy) - 1.0;
  if (uLobes > 1) {
    sh = min(sh, domeShade(p, lt, uC1, uAx1));
    e = min(e, length((p.xy - uC1) / uAx1.xy) - 1.0);
  }
  float ao = 1.0 - 0.85 * exp(-max(e, 0.0) * 14.0);
  return c * mix(0.08, 1.0, sh) * ao + vec3(0.0012, 0.001, 0.002) * ao;
}

// The ray's near hit on one dome; cr is its miss distance in the dome's unit sphere.
float domeT(vec3 ro, vec3 rd, vec2 c, vec3 ax, out float cr) {
  vec3 so = (ro - vec3(c, 0.0)) / ax, sd = rd / ax;
  float dl = length(sd);
  vec3 dn = sd / dl;
  float b = dot(so, dn);
  float c2 = dot(so, so) - b * b;
  cr = sqrt(c2);
  return (-b - sqrt(max(1.0 - c2, 0.0))) / dl;
}
// Edge cover: the ray's miss distance against one pixel.
float coverOf(float cr, float pw) { return clamp((1.0 - cr) / (pw * 1.2) + 0.5, 0.0, 1.0); }

void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rdW = normalize(uCamF + s.x * uTanH * uAsp * uCamR + s.y * uTanH * uCamU);
  vec3 ro = uRinv * uCam, rd = uRinv * rdW;
  vec3 lt = uRinv * uL, ut = uRinv * vec3(0.0, 0.0, 1.0);

  // The velvet plane.
  float tv = rd.z < 0.0 ? -ro.z / rd.z : 1e4;
  vec3 col = velvet(ro + rd * tv, rd, lt);

  // Each dome casts in its own unit sphere; the nearer one that covers the pixel wins.
  float cr0, cr1 = 2.0;
  float t0 = domeT(ro, rd, uC0, uAx0, cr0), t1 = 1e4;
  if (uLobes > 1) t1 = domeT(ro, rd, uC1, uAx1, cr1);
  float cv0 = coverOf(cr0, uPix * t0), cv1 = uLobes > 1 ? coverOf(cr1, uPix * t1) : 0.0;
  bool second = cv1 > 0.0 && (cv0 <= 0.0 || t1 < t0);
  vec2 cc = second ? uC1 : uC0;
  vec3 ax = second ? uAx1 : uAx0;
  float tS = second ? t1 : t0, cover = second ? cv1 : cv0;
  // A pixel's footprint at the stone, in tray units.
  float pw = uPix * tS;
  if (cover > 0.0) {
    vec3 sp = (ro + rd * tS - vec3(cc, 0.0)) / ax;
    sp /= max(length(sp), 1e-4);
    vec3 P = sp * ax + vec3(cc, 0.0);
    if (P.z > 0.0) {
      vec3 N = normalize(sp / ax);
      float ci = clamp(-dot(rd, N), 0.0, 1.0);
      float F = 0.034 + 0.966 * pow(1.0 - ci, 5.0);
      vec3 st = opalInside(P, N, rd, lt, ut, pw, uKey) * (1.0 - F) + env(reflect(rd, N)) * F * uGlint;
      cover *= smoothstep(0.0, pw * 1.5, P.z);
      col = mix(col, st, cover);
    }
  }
  o = vec4(col, 1.0);
}`;

export const FINAL_FS = `${HEAD}
in vec2 vUv;
uniform sampler2D uHdr, uBloom;
uniform float uBloomK, uExpo, uAsp, uFrame;
out vec4 o;
${NOISE}
${OUTPUT}
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  vec2 q = vUv - 0.5;
  q.x *= uAsp;
  c *= uExpo * (1.0 - 0.3 * dot(q, q));
  c = pow(ouAces(c), vec3(1.0 / 2.2));
  // A dither against bands in the dark velvet.
  c += (hash(gl_FragCoord.xy + uFrame * 17.0) - 0.5) * 0.012;
  o = vec4(c, 1.0);
}`;
