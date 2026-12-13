// The two passes: the channel into a texture, then the set.
import { CHANNELS } from './channels.ts';

// One small program per channel: each compiles fast, and in parallel.
// Each call: the function and its arguments; the last is Static.
const CALLS: [string, string][] = [
  ['chBars', 'uv, t'], ['chBounce', 'uv, t, 0.37'], ['chOcean', 'uv, t'], ['chHeart', 'uv, t'], ['chCube', 'uv, t'],
  ['chCard', 'uv, t'], ['chFish', 'uv, t, 0.37'], ['chEye', 'uv, t, vec2(sin(t * 0.4), cos(t * 0.3)) * 0.6, 0.37'],
  ['chRadar', 'uv, t'], ['chLava', 'uv, t'], ['chTree', 'uv, t, 0.37'], ['chWeather', 'uv, t'], ['chClock', 'uv, t'],
  ['chCount', 'uv, t'], ['chStars', 'uv, t'], ['chPaddle', 'uv, t'], ['chEq', 'uv, t'], ['chScope', 'uv, t'],
  ['chKaleido', 'uv, t'], ['chPlasma', 'uv, t'], ['chRain', 'uv, t'], ['chFire', 'uv, t'], ['chJelly', 'uv, t'],
  ['chMoon', 'uv, t'], ['chPlanet', 'uv, t'], ['chSnow', 'uv, t'],
];
export const STATIC = CALLS.length - 1;
// The end of a function: the brace that closes its body.
function fnEnd(name: string) {
  const at = CHANNELS.indexOf(`vec3 ${name}(`);
  if (at < 0) throw new Error(`no ${name}`);
  let i = CHANNELS.indexOf('{', at), depth = 0;
  for (; i < CHANNELS.length; i++) {
    if (CHANNELS[i] === '{') depth++;
    else if (CHANNELS[i] === '}' && --depth === 0) return i + 1;
  }
  throw new Error(`open ${name}`);
}
// Every program holds the helpers up to Colour bars; later channels use them.
const COMMON = CHANNELS.slice(0, fnEnd('chBars'));
// A channel's own text: its helpers since the last channel, and its body.
function own(k: number) {
  if (k === 0 || k === STATIC) return '';
  // Fish borrows Heart's dither helpers; no other channel borrows.
  const borrow = CALLS[k][0] === 'chFish' ? CHANNELS.slice(fnEnd('chOcean'), CHANNELS.indexOf('vec3 chHeart(')) : '';
  return borrow + CHANNELS.slice(fnEnd(CALLS[k - 1][0]), fnEnd(CALLS[k][0]));
}
// A zap is a burst of static, a rolling frame and a tearing line.
export const progFS = (k: number) => `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform float uTime, uZap, uRoll;
${COMMON}
${own(k)}
void main() {
  float t = uTime;
  vec2 uv = vUv;
  // The frame rolls up as the set loses and finds the sync.
  uv.y = fract(uv.y + uRoll);
  float ln = floor(vUv.y * 480.0);
  uv.x += (h21(vec2(ln, floor(t * 30.0))) - 0.5) * 0.08 * uZap * uZap;
  vec3 col = ${CALLS[k][0]}(${CALLS[k][1]});
  // The black bar between two frames shows while it rolls.
  float y = fract(vUv.y + uRoll);
  col *= mix(1.0, smoothstep(0.0, 0.04, y) * smoothstep(1.0, 0.96, y), step(0.002, abs(uRoll)));
  col = mix(col, chSnow(vUv, t), uZap);
  o = vec4(col, 1.0);
}`;

// The set: a small cabinet, the glass, the shadow mask and the beam.
// Landing error is in phosphor steps: one step lights the next colour.
export const TUBE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uProg, uMag;
uniform vec2 uRes, uHalf, uCen;
uniform float uPitch, uTime, uDrift, uSeed, uKeep, uDial;
uniform vec4 uDeg, uPow, uHand;
uniform vec4 uPuff[6];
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
// The shadow mask: a delta lattice of dot triads, rows offset by half a dot.
vec3 maskAt(vec2 px) {
  float a = uPitch * 1.5, hgt = a * 0.866;
  float row = floor(px.y / hgt);
  float off = mod(row, 2.0) * 0.5 * a;
  float i = floor((px.x + off) / a);
  vec2 c = vec2((i + 0.5) * a - off, (row + 0.5) * hgt);
  float d = length(px - c) / a;
  return one(mod(i + row * 2.0, 3.0)) * smoothstep(0.52, 0.3, d);
}
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

/* ---------- the cabinet ---------- */
// All in glass units: the glass is 2 tall; asp is its width over height.
float ASP;
const vec2 CAB_C = vec2(0.0, -0.2);
vec2 cabHalf() { return vec2(ASP + 0.2, 1.42); }
// The two knobs sit on the strip under the glass, at the right.
vec2 knob(int i) { return vec2(ASP - 0.12 - float(i) * 0.34, -1.33); }
// A round bevel: 0 outside, 1 inside, w wide.
float bevel(float d, float w) { float x = clamp(d / w, 0.0, 1.0); return sqrt(1.0 - (1.0 - x) * (1.0 - x)); }
float height(vec2 q) {
  float h = bevel(-sdBox(q - CAB_C, cabHalf(), 0.16), 0.09);
  // A recess steps down round the glass.
  h -= 0.55 * bevel(-sdBox(q, vec2(ASP, 1.0) * 1.02 + 0.05, 0.16), 0.045);
  // Speaker slots on the strip, left of the knobs.
  vec2 g = q - vec2(-0.25, -1.33);
  if (abs(g.y) < 0.13 && abs(g.x) < ASP - 0.25) h -= 0.12 * smoothstep(0.32, 0.18, abs(fract(g.y * 14.0) - 0.5));
  for (int i = 0; i < 2; i++) h += 0.9 * bevel(0.105 - length(q - knob(i)), 0.03);
  return h * 0.05;
}
// GGX specular and a soft room, one key light from the upper left.
vec3 shade(vec3 n, vec3 alb, float metal, float rough, vec3 screen) {
  vec3 L = normalize(vec3(-0.5, 0.75, 0.75)), V = vec3(0.0, 0.0, 1.0), H = normalize(L + V);
  float nl = max(dot(n, L), 0.0), nh = max(dot(n, H), 0.0), nv = max(dot(n, V), 1e-3);
  float a = rough * rough, a2 = a * a;
  float D = a2 / (3.14159 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = nl / (nl * (1.0 - k) + k) * nv / (nv * (1.0 - k) + k);
  vec3 F0 = mix(vec3(0.04), alb, metal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  vec3 spec = D * G * F / (4.0 * nl * nv + 1e-3);
  vec3 dif = (1.0 - F) * (1.0 - metal) * alb / 3.14159;
  vec3 R = reflect(-V, n);
  // The room: dim walls, a brighter window high on the left.
  vec3 env = vec3(0.012) + vec3(0.09, 0.085, 0.08) * smoothstep(0.1, 0.9, R.y * 0.6 - R.x * 0.5);
  vec3 Fe = F0 + (1.0 - F0) * pow(1.0 - nv, 5.0) * (1.0 - rough);
  return (dif + spec) * nl * 2.4 + env * Fe * (1.0 - rough * 0.6) + alb * (1.0 - metal) * 0.015 + screen;
}

void main() {
  vec2 px = vUv * uRes;
  vec2 f = (px - uCen) / uHalf;
  ASP = uHalf.x / uHalf.y;
  float asp = ASP, aa = 1.5 / uHalf.y;
  vec2 fs = f * vec2(asp, 1.0);
  float edge = sdBox(fs, vec2(asp, 1.0) * 1.02, 0.12);
  float inside = 1.0 - smoothstep(-aa, aa, edge);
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
  vec2 nq = fs * 1.2 + uSeed;
  vec2 D = uDrift * (vec2(vn(nq), vn(nq + 17.3)) - 0.5) * 5.0 * (0.3 + dot(f, f));
  vec4 mg = texture(uMag, f * 0.5 + 0.5);
  D += mg.rg;
  D *= uKeep;
  // A burnt mark: the beam lands mostly on the mask, so the glass goes dim.
  float burnt = mg.b * uKeep;
  D *= 1.0 + burnt;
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
  vec3 col = (m * remix(c, s) * 2.7 + remix(hal, s) * 0.16) * onPic * gain * uPow.w * (1.0 - 0.7 * burnt);
  // Switched off, one bright dot lingers in the middle.
  col += vec3(0.85, 0.92, 1.0) * uPow.z * (exp(-dot(fs, fs) * 900.0) * 6.0 + exp(-dot(fs, fs) * 60.0) * 0.12);
  // Unlit phosphor is a dark grey with the mask just showing.
  col += vec3(0.010, 0.011, 0.012) + m * 0.006;
  // The window's sheen on the glass.
  col += vec3(0.02, 0.022, 0.026) * smoothstep(0.9, 0.0, length(fs - vec2(-0.55 * asp, 0.62)));
  col *= 1.0 - 0.14 * dot(f, f);

  // The cabinet: charcoal plastic, a satin metal lip and two metal knobs.
  float cab = sdBox(fs - CAB_C, cabHalf(), 0.16);
  vec2 e = vec2(1.0 / uHalf.y, 0.0);
  vec3 n = normalize(vec3(-(height(fs + e.xy) - height(fs - e.xy)) / (2.0 * e.x), -(height(fs + e.yx) - height(fs - e.yx)) / (2.0 * e.x), 1.0));
  float lip = 1.0 - smoothstep(0.0, aa, sdBox(fs, vec2(asp, 1.0) * 1.02 + 0.05, 0.16));
  float kn = 0.0;
  vec2 kq = vec2(0.0);
  for (int i = 0; i < 2; i++) { vec2 d = fs - knob(i); float w = 1.0 - smoothstep(0.105 - aa, 0.105 + aa, length(d)); if (w > kn) { kn = w; kq = d; } }
  vec3 alb = mix(vec3(0.028, 0.027, 0.03), vec3(0.62, 0.6, 0.57), max(lip, kn));
  float metal = max(lip, kn), rough = mix(0.42, 0.3, metal);
  // The channel knob carries a pointer line; it turns with each zap.
  if (kn > 0.0 && fs.x > knob(0).x - 0.12) {
    vec2 dir = vec2(sin(uDial), cos(uDial));
    float along = dot(kq, dir), off = abs(dot(kq, vec2(dir.y, -dir.x)));
    alb *= 1.0 - 0.85 * smoothstep(0.012, 0.004, off) * step(0.02, along) * step(along, 0.085);
  }
  // Brushed rings on the knob faces.
  alb *= 1.0 + kn * 0.08 * sin(length(kq) * 400.0);
  // The lit tube throws its own light onto the lip.
  vec3 avg = pow(textureLod(uProg, vec2(0.5), 9.0).rgb, vec3(2.2)) * uPow.w;
  vec3 screen = avg * lip * 0.35 * smoothstep(0.08, 0.0, edge);
  vec3 cabCol = shade(n, alb, metal, rough, screen);
  // A soft shadow sits on the desk under the set.
  vec3 bg = vec3(0.006, 0.006, 0.007) * (1.0 - 0.8 * exp(-max(cab, 0.0) * 9.0));
  vec3 outC = mix(bg, cabCol, 1.0 - smoothstep(-aa, aa, cab));
  col = mix(outC, col, inside);
  // Smoke from the top vents: density, then light through it toward the key.
  vec3 Ls = normalize(vec3(-0.5, 0.75, 0.75));
  float den = 0.0, denL = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 P = uPuff[i];
    if (P.z <= 0.0) continue;
    // A puff rises, slows, swells and thins.
    vec2 c0 = vec2(P.x * ASP + sin(P.z * 0.9 + P.w) * 0.08 * P.z, P.y + 0.42 * P.z - 0.03 * P.z * P.z);
    float r = 0.07 + 0.11 * P.z;
    vec2 w = vec2(vn(fs * 5.0 + P.w - vec2(0.0, P.z)), vn(fs * 5.0 + P.w + 9.0)) - 0.5;
    vec2 q = fs + w * r * 1.3 - c0;
    float a = smoothstep(0.0, 0.25, P.z) * exp(-P.z * 0.75) * (0.55 + 0.45 * vn(fs * 11.0 + P.w + vec2(0.0, -P.z * 2.0)));
    den += a * exp(-dot(q, q) / (r * r));
    vec2 ql = q - Ls.xy * r * 0.6;
    denL += a * exp(-dot(ql, ql) / (r * r));
  }
  // Beer-Lambert: thick smoke hides what is behind; light reaches the near side.
  float T = exp(-den * 2.2);
  vec3 smoke = vec3(0.32, 0.31, 0.3) * exp(-denL * 1.6) + vec3(0.025);
  col = col * T + smoke * (1.0 - T);
  col = col / (1.0 + col * 0.12);
  // A hair of grain keeps the dark glass from banding.
  col += (h21(px + fract(uTime) * 97.0) - 0.5) / 255.0;
  o = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;
