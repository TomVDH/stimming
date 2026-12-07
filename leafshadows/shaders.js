// Leaf shadows shaders: small programs, so a D3D11 driver links each fast.
// The leaf and blur passes live in shared/gobo.js.
// BAKE writes the plaster's height and tone once per size.
// WALL lights the plaster through the gobo; FINAL tones the frame.
import { GOBO } from '../shared/gobo.js';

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

export const WALL_FS = `${HEAD}
in vec2 vUv;
uniform sampler2D uBake, uT, uNear;
${GOBO}
// The view and the masks, each as lower-left corner and size in metres.
uniform vec4 uWall, uMask;
uniform vec3 uSun, uSunC, uSkyC, uBounce;
uniform float uPxM, uBump;
// The hand: x, y, presence, angle; its splay and its edge width.
uniform vec4 uHand;
uniform float uSplay, uHandSoft;
out vec4 o;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// A trapezoid: half widths r1 at the foot, r2 at the top; half height he.
float trap(vec2 p, float r1, float r2, float he) {
  vec2 k1 = vec2(r2, he), k2 = vec2(r2 - r1, 2.0 * he);
  p.x = abs(p.x);
  vec2 ca = vec2(p.x - min(p.x, p.y < 0.0 ? r1 : r2), abs(p.y) - he);
  vec2 cb = p - k1 + k2 * clamp(dot(k1 - p, k2) / dot(k2, k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
// An open right hand, palm to the wall, fingers up; the thumb is at -x.
// Sizes are life size, in metres.
float hand(vec2 p) {
  float sp = uSplay;
  // The palm: wider at the knuckles, with the thumb pad and the heel pad.
  float d = trap(p, 0.025, 0.031, 0.034) - 0.011;
  d = smin(d, length(p - vec2(-0.021, -0.02)) - 0.022, 0.012);
  d = smin(d, length(p - vec2(0.019, -0.025)) - 0.019, 0.012);
  // The fingers: index, middle, ring, little; each two tapered parts.
  vec4 fx = vec4(-0.0305, -0.0102, 0.0103, 0.0298);
  vec4 fy = vec4(0.039, 0.045, 0.043, 0.033);
  vec4 fl = vec4(0.074, 0.083, 0.078, 0.061);
  vec4 fr = vec4(0.0094, 0.0097, 0.0091, 0.0081);
  vec4 fa = vec4(-0.05, -0.012, 0.022, 0.075) + vec4(-0.2, -0.06, 0.07, 0.21) * sp;
  // The top joint bends a little toward the middle finger.
  vec4 fc = vec4(0.06, 0.015, -0.03, -0.07);
  for (int i = 0; i < 4; i++) {
    vec2 a = vec2(fx[i], fy[i]);
    vec2 m = a + vec2(sin(fa[i]), cos(fa[i])) * fl[i] * 0.56;
    vec2 t = m + vec2(sin(fa[i] + fc[i]), cos(fa[i] + fc[i])) * fl[i] * 0.44;
    float f = min(cap(p, a, m, fr[i], fr[i] * 0.9), cap(p, m, t, fr[i] * 0.9, fr[i] * 0.76));
    d = smin(d, f, 0.006);
  }
  // The thumb: two parts from the thumb pad, out and up.
  float ta = 0.35 * sp - 0.12;
  vec2 t0 = vec2(-0.027, -0.028), t1 = t0 + rot(vec2(-0.025, 0.03), ta), t2 = t1 + rot(vec2(-0.012, 0.027), ta);
  d = smin(d, min(cap(p, t0, t1, 0.0135, 0.0116), cap(p, t1, t2, 0.0116, 0.0094)), 0.012);
  // The wrist narrows; the forearm widens to the elbow, then runs off the wall.
  float arm = min(cap(p, vec2(0.0, -0.04), vec2(0.0, -0.11), 0.03, 0.0285), cap(p, vec2(0.0, -0.11), vec2(0.0, -0.42), 0.0285, 0.041));
  arm = min(arm, cap(p, vec2(0.0, -0.42), vec2(0.0, -2.5), 0.041, 0.05));
  return smin(d, arm, 0.02);
}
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
  // The hand's shadow; light through the skin at its edge glows red.
  // The hand draws 1.4 times life size, so it reads among the leaves.
  float hc = (1.0 - smoothstep(-uHandSoft, uHandSoft, 1.4 * hand(rot(p - uHand.xy, -uHand.w) / 1.4))) * uHand.z;
  T *= mix(vec3(1.0), vec3(0.03, 0.008, 0.004) * (1.0 - hc), hc);

  float ndl = max(dot(n, uSun), 0.0) / uSun.z;
  float ao = clamp(0.85 + 0.5 * (hb.r - 0.35), 0.55, 1.1);
  vec3 alb = vec3(0.72, 0.62, 0.49) * (0.88 + 0.24 * hb.g);
  vec3 light = uSunC * T * ndl + (uSkyC * (0.6 + 0.4 * n.z) + uBounce * (1.0 - vUv.y)) * ao;
  o = vec4(alb * light, 1.0);
}`;

export const FINAL_FS = `${HEAD}
in vec2 vUv;
uniform sampler2D uHdr, uBloom;
uniform float uBloomK, uExpo, uAsp, uFrame;
out vec4 o;
${NOISE}
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  vec2 q = vUv - 0.5;
  q.x *= uAsp;
  c *= uExpo * (1.0 - 0.28 * dot(q, q));
  c = pow(aces(c), vec3(1.0 / 2.2));
  // Fine grain, and a dither against bands in the soft gradients.
  c += (hash(gl_FragCoord.xy + uFrame * 17.0) - 0.5) * 0.014;
  o = vec4(c, 1.0);
}`;
