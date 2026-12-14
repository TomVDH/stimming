// Leaf shadows shaders: small programs, so a D3D11 driver links each fast.
// The leaf and blur passes live in shared/gobo.js.
// BAKE writes the plaster's height and tone once per size.
// The wall pass lights the plaster through the gobo and the caster; FINAL tones the frame.
import { GOBO } from '../../shared/gobo.js';
import { CASTER_COMMON } from './casters.ts';
import { OUTPUT } from '../../shared/output.js';

const HEAD = `#version 300 es
precision highp float;
`;

const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

// The lime plaster: height in red (about a millimetre), tone in green.
export const BAKE_FS = `${HEAD}
in vec2 vUv;
uniform vec4 uWall;
uniform float uPxM;
out vec4 o;
${NOISE}
// Gradient noise, -1 to 1: no grid shows in broad strokes.
vec2 g2(vec2 i) { float a = hash(i) * 6.2831853; return vec2(cos(a), sin(a)); }
float gn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(g2(i), f), b = dot(g2(i + vec2(1, 0)), f - vec2(1, 0));
  float c = dot(g2(i + vec2(0, 1)), f - vec2(0, 1)), d = dot(g2(i + vec2(1, 1)), f - vec2(1, 1));
  return 1.4 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// An octave fades out before it is finer than a pixel.
float oct(vec2 p, float f, float k) { return vn(p * f + k) * (1.0 - smoothstep(0.25, 0.55, f * uPxM)); }
void main() {
  // The offset keeps every octave's lattice off the view's centre line.
  vec2 p = uWall.xy + vUv * uWall.zw + vec2(13.37, 7.21);
  float grain = 0.45 * oct(p, 420.0, 1.0) + 0.3 * oct(p, 800.0, 7.0) + 0.25 * oct(p, 190.0, 3.0);
  // Trowel strokes: broad swirls, each with a soft raised edge.
  vec2 q = p * 2.2 + 0.9 * vec2(gn(p * 0.9), gn(p * 0.9 + 9.0));
  float sw = gn(q * vec2(1.0, 1.8));
  float edge = 1.0 - smoothstep(0.0, 0.22, abs(sw));
  float h = 0.35 * grain + 0.35 * edge + 0.25 * smoothstep(-0.6, 0.8, sw) + 0.15 * gn(p * 22.0 + 5.0);
  // A few small pits in the lime.
  float pit = smoothstep(0.9, 0.985, vn(p * 180.0 + 31.0)) * (1.0 - smoothstep(0.25, 0.55, 180.0 * uPxM));
  h -= 0.35 * pit;
  float tone = 0.5 + 0.3 * gn(p * 1.5 + 5.0) + 0.12 * gn(p * 8.0 + 1.0) - 0.2 * pit;
  o = vec4(h, tone, 0.0, 1.0);
}`;

// The wall pass, built with one caster from casters.js.
/** @param {{ glsl: string }} c */
export const wallFS: (c: { glsl: string }) => string = c => `${HEAD}
in vec2 vUv;
uniform sampler2D uBake, uT, uNear;
${GOBO}
// The view and the masks, each as lower-left corner and size in metres.
uniform vec4 uWall, uMask;
uniform vec3 uSun, uSunC, uSkyC, uBounce;
// The scene's paint over the plaster.
uniform vec3 uTint;
// A lamp's pool: centre x, y and radius in metres, then its weight.
uniform vec4 uPool;
uniform float uPxM, uBump;
// The caster: x, y, presence, angle; its splay and its edge width.
uniform vec4 uHand;
uniform float uSplay, uHandSoft;
out vec4 o;
${CASTER_COMMON}
${c.glsl}
void main() {
  vec2 p = uWall.xy + vUv * uWall.zw;
  ivec2 ip = ivec2(gl_FragCoord.xy), mx = textureSize(uBake, 0) - 1;
  vec2 hb = texelFetch(uBake, ip, 0).rg;
  float hl = texelFetch(uBake, clamp(ip - ivec2(1, 0), ivec2(0), mx), 0).r;
  float hr = texelFetch(uBake, clamp(ip + ivec2(1, 0), ivec2(0), mx), 0).r;
  float hd = texelFetch(uBake, clamp(ip - ivec2(0, 1), ivec2(0), mx), 0).r;
  float hu = texelFetch(uBake, clamp(ip + ivec2(0, 1), ivec2(0), mx), 0).r;
  // Height is in millimetres; a pixel is uPxM metres.
  float k = uBump * 0.0005 / uPxM;
  vec3 n = normalize(vec3((hl - hr) * k, (hd - hu) * k, 1.0));

  vec3 T = goboT(uT, uNear, uMask, p);
  // The caster draws 1.4 times life size, so it reads among the leaves.
  S = uHandSoft / 1.4;
  vec4 cs = caster(rot(p - uHand.xy, -uHand.w) / 1.4);
  float hc = (1.0 - smoothstep(-uHandSoft, uHandSoft, 1.4 * cs.x)) * uHand.z;
  // Inside, the caster lets its own light through; a skin edge glows red.
  T *= mix(vec3(1.0), cs.yzw + vec3(0.03, 0.008, 0.004) * (1.0 - hc), hc);

  float ndl = max(dot(n, uSun), 0.0) / uSun.z;
  float ao = clamp(0.85 + 0.5 * (hb.r - 0.35), 0.55, 1.1);
  vec3 alb = vec3(0.72, 0.62, 0.49) * uTint * (0.88 + 0.24 * hb.g);
  float pd = length(p - uPool.xy) / uPool.z;
  float fall = mix(1.0, 1.6 / (1.0 + pd * pd * 1.8), uPool.w);
  vec3 light = uSunC * fall * T * ndl + (uSkyC * (0.6 + 0.4 * n.z) + uBounce * (1.0 - vUv.y)) * ao;
  o = vec4(alb * light, 1.0);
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
  c *= uExpo * (1.0 - 0.28 * dot(q, q));
  c = pow(ouAces(c), vec3(1.0 / 2.2));
  // Fine grain, and a dither against bands in the soft gradients.
  c += (hash(gl_FragCoord.xy + uFrame * 17.0) - 0.5) * 0.014;
  o = vec4(c, 1.0);
}`;
