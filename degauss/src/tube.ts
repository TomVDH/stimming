// The two passes: the programme into a texture, then the tube face.
import { CARD } from './card.ts';

// The test card draws at the tube's own line count, with mips for the halo.
export const PROG_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform float uTime;
${CARD}
void main() { o = vec4(chCard(vUv, uTime), 1.0); }`;

// The face: glass bulge, shadow mask, beam landing and the degauss swirl.
// Landing error is in phosphor steps: one step lights the next colour.
export const TUBE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uProg, uMag;
uniform vec2 uRes, uHalf;
uniform float uPitch, uTime, uDrift, uSeed, uKeep;
uniform int uMask;
uniform vec4 uDeg, uPow, uHand;
float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
// A gun's beam lands s steps off; its light spills onto the neighbour phosphors.
// The three guns sit side by side, so each lands off by its own amount.
vec3 remix(vec3 c, float s) {
  vec3 r = vec3(0.0);
  for (int j = 0; j < 3; j++) for (int k = 0; k < 3; k++) {
    float x = float(k) - float(j) - s * (0.35 + 0.65 * float(j));
    x -= 3.0 * floor(x / 3.0 + 0.5);
    r[k] += c[j] * max(0.0, 1.0 - abs(x));
  }
  return r;
}
vec3 one(float k) { return vec3(step(k, 0.5), step(0.5, k) * step(k, 1.5), step(1.5, k)); }
// The mask at one device pixel: which phosphor shows here, and how much.
vec3 maskAt(vec2 px) {
  float sp = uPitch;
  if (uMask == 0) {
    // Dots: a delta lattice, each row offset by half a dot.
    float a = sp * 1.5, hgt = a * 0.866;
    float row = floor(px.y / hgt);
    float off = mod(row, 2.0) * 0.5 * a;
    float i = floor((px.x + off) / a);
    vec2 c = vec2((i + 0.5) * a - off, (row + 0.5) * hgt);
    float d = length(px - c) / a;
    return one(mod(i + row * 2.0, 3.0)) * smoothstep(0.52, 0.3, d);
  }
  float u = px.x / sp, f = fract(u);
  vec3 m = one(mod(floor(u), 3.0)) * (0.35 + 0.65 * sin(3.14159 * f));
  if (uMask == 1) {
    // Slots: stripes broken by bridges, staggered column by column.
    float col = floor(u / 3.0);
    float v = fract(px.y / (sp * 5.0) + 0.5 * mod(col, 2.0));
    m *= mix(0.08, 1.0, smoothstep(0.08, 0.18, v));
  }
  return m;
}
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 px = vUv * uRes;
  vec2 f = (px - 0.5 * uRes) / uHalf;
  float asp = uHalf.x / uHalf.y;
  // The glass: a rounded face; past it the dark bezel.
  vec2 fs = f * vec2(asp, 1.0);
  float edge = sdBox(fs, vec2(asp, 1.0) * 1.02, 0.12);
  float inside = 1.0 - smoothstep(-1.5 / uHalf.y, 1.5 / uHalf.y, edge);
  // A held magnet bends the raster toward it.
  vec2 v = f - uHand.xy;
  float d2 = dot(v * vec2(asp, 1.0), v * vec2(asp, 1.0));
  vec2 g = f - v * uHand.z * 0.035 / (d2 + 0.06);
  // The coil shakes the whole picture as it rings down.
  g += uDeg.x * 0.014 * vec2(sin(uDeg.z), cos(uDeg.z * 1.37));
  // The bulge, then the raster's size as the set powers.
  vec2 pu = g * (1.0 + 0.05 * dot(g, g)) * 0.95;
  pu /= vec2(uPow.x, uPow.y);
  vec2 uv = pu * 0.5 + 0.5;
  float onPic = step(abs(pu.x), 1.0) * step(abs(pu.y), 1.0);
  // Landing error: slow drift worst at the corners, plus the magnet marks.
  vec2 nq = f * vec2(asp, 1.0) * 1.2 + uSeed;
  vec2 D = uDrift * (vec2(vn(nq), vn(nq + 17.3)) - 0.5) * 5.0 * (0.3 + dot(f, f));
  D += texture(uMag, f * 0.5 + 0.5).rg;
  D *= uKeep;
  D += uHand.z * v * 0.22 / (d2 + 0.05) * exp(-d2 * 1.2);
  // The coil's field rings in from the rim and wheels round.
  float rr = length(fs) / asp;
  D += uDeg.x * (0.35 + 1.4 * rr * rr) * vec2(sin(rr * 9.0 - uDeg.y + atan(f.y, f.x) * 2.0), cos(rr * 6.5 - uDeg.y * 1.21));
  float s = D.x + 0.6 * D.y;
  vec3 c = pow(texture(uProg, uv).rgb, vec3(2.2));
  vec3 hal = pow(textureLod(uProg, uv, 4.5).rgb, vec3(2.2));
  vec3 m = maskAt(gl_FragCoord.xy);
  // A squeezed raster concentrates the same beam: the line burns bright.
  float gain = min(6.0, 1.0 / sqrt(max(uPow.x * uPow.y, 0.02)));
  vec3 col = (m * remix(c, s) * 2.7 + remix(hal, s) * 0.16) * onPic * gain * uPow.w;
  // Switched off, one bright dot lingers in the middle.
  col += vec3(0.85, 0.92, 1.0) * uPow.z * exp(-dot(fs, fs) * 900.0) * 6.0;
  col += vec3(0.85, 0.92, 1.0) * uPow.z * exp(-dot(fs, fs) * 60.0) * 0.12;
  // Unlit phosphor is a dark grey with the mask just showing.
  col += vec3(0.010, 0.011, 0.012) + m * 0.006;
  // A soft window sheen sits on the glass.
  col += vec3(0.02, 0.022, 0.026) * smoothstep(0.9, 0.0, length(fs - vec2(-0.55 * asp, 0.62))) ;
  col *= 1.0 - 0.28 * dot(f, f) * 0.5;
  col = mix(vec3(0.006, 0.006, 0.007), col, inside);
  col = col / (1.0 + col * 0.12);
  // A hair of grain keeps the dark glass from banding.
  col += (h21(px + fract(uTime) * 97.0) - 0.5) / 255.0;
  o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;
