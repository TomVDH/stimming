// Shader chunks, the room, the table, the bottle, the blur and the grade.
import { OUTPUT } from '../shared/output.js';
import { GRADE } from '../shared/grade.js';
import { FLARE } from '../shared/flare.js';
import { GMAX } from './vessel.js';

/* ---------- shader chunks ---------- */
export const NOISE = `
// A NaN pixel would spread through the bloom as a black block.
vec3 safe(vec3 c) { return (any(isnan(c)) || any(isinf(c))) ? vec3(0.0) : c; }
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { return 0.55 * vn(p) + 0.3 * vn(p * 2.1 + 3.1) + 0.15 * vn(p * 4.3 + 7.7); }
float hgPhase(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5) * 0.0795775; }
float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s / 0.9375; }
vec4 voro(vec2 x) {
  vec2 n = floor(x), f = fract(x);
  float F1 = 8.0, F2 = 8.0; vec2 v1 = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), r = g + hash2(n + g) * 0.86 + 0.07 - f;
    float d = dot(r, r);
    if (d < F1) { F2 = F1; F1 = d; v1 = r; } else if (d < F2) F2 = d;
  }
  return vec4(sqrt(F1), sqrt(F2), v1);
}
`;
// The room: a warm dark bar far behind, the lamp, and out-of-focus lights in three sizes.
// The one lamp: a point on the back wall (x, height; the wall is z -70).
// Behind the glass and left, at two thirds of the bowl: it peeks past the left shoulder.
// The room, the beer, the bottle, the table, the rim light and the reflections all read it.
export const LAMP_POS = [-26, 12];
export const ROOM = `
uniform vec3 uLamp;
// The glass frame to the room: the glass stays upright; the room turns.
uniform mat4 uG2W;
vec3 toW(vec3 p) { return (uG2W * vec4(p, 1.0)).xyz; }
vec3 dirW(vec3 d) { return mat3(uG2W) * d; }
uniform float uTime;
const float BACK_Z = -70.0;
const vec2 LAMP = vec2(${LAMP_POS[0].toFixed(2)}, ${LAMP_POS[1].toFixed(2)});
vec3 bokehTier(vec2 x, float n, float seed, vec2 rr, float gain) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    if (fi >= n) break;
    float h1 = hash11(fi * 3.17 + seed), h2 = hash11(fi * 7.31 + seed * 1.7), h3 = hash11(fi * 5.13 + seed * 2.3);
    vec2 p = vec2(mix(-60.0, 60.0, h1), mix(-8.0, 46.0, h2));
    p.x += sign(p.x - LAMP.x) * 9.0 * exp(-(p.y - LAMP.y) * (p.y - LAMP.y) / 324.0) * step(abs(p.x - LAMP.x), 12.0);
    p += vec2(sin(uTime * 0.05 + fi), cos(uTime * 0.04 + fi * 1.3)) * 0.6;
    float r = mix(rr.x, rr.y, h3), d = length(x - p);
    float disc = smoothstep(r, r * 0.86, d), rim = smoothstep(r * 0.5, r * 0.97, d) * disc;
    vec3 tint = mix(vec3(1.0, 0.5, 0.15), vec3(1.0, 0.78, 0.45), hash11(fi + seed * 9.0));
    tint = mix(tint, vec3(0.6, 0.14, 0.08), step(0.82, hash11(fi * 2.1 + seed)));
    c += mix(tint, uLamp, 0.3) * disc * (0.75 + 0.45 * rim) * gain * mix(0.35, 1.0, hash11(fi * 11.7 + seed));
  }
  return c;
}
vec3 lampAt(vec2 x) {
  // A frosted globe: a hot core with no hard edge; only the core blooms.
  float d = length(x - LAMP);
  float core = 1.4 * exp(-d * d / 7.0);
  // The broad glow round it: the beer's lens needs it to glow across.
  vec2 ld = (x - LAMP) / vec2(11.0, 7.0);
  float dl = dot(ld, ld);
  return uLamp * (core + 0.95 * exp(-pow(dl, 1.1) * 1.6) + 0.1 * exp(-sqrt(dl) * 1.8) + 0.025 * exp(-sqrt(dl) * 0.5));
}
// The back bar: rows of glasses on two shelves, right of the lamp, as soft glints.
vec3 shelfGlints(vec2 x) {
  vec3 c = vec3(0.0);
  for (int row = 0; row < 2; row++) {
    float y0 = row == 0 ? 15.0 : 25.0;
    // A dim shelf edge under each row.
    c += vec3(0.02, 0.011, 0.006) * exp(-pow((x.y - y0 + 2.4) / 0.7, 2.0)) * smoothstep(-2.0, 6.0, x.x) * smoothstep(62.0, 50.0, x.x);
    float s = 3.4, i = floor((x.x - 4.0) / s);
    for (int k = -1; k <= 1; k++) {
      float j = i + float(k);
      if (j < 0.0 || j > 14.0) continue;
      float h = hash11(j * 3.7 + float(row) * 11.0);
      vec2 p = vec2(4.0 + (j + 0.5) * s + (h - 0.5) * 1.2, y0 + (hash11(j * 5.1 + float(row)) - 0.5) * 0.8);
      float r = 1.5 + 0.8 * h, d = length(x - p);
      float disc = smoothstep(r, r * 0.84, d), rim = smoothstep(r * 0.5, r * 0.97, d) * disc;
      vec3 tint = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.82, 0.55), hash11(j * 9.3 + float(row) * 2.0));
      // Brighter toward the lamp; a few glasses catch nothing.
      float g = (0.05 + 0.1 * h) * step(0.18, hash11(j * 1.9 + float(row) * 7.0)) * smoothstep(60.0, 8.0, x.x - LAMP.x);
      c += tint * disc * (0.7 + 0.5 * rim) * g;
    }
  }
  return c;
}
vec3 backdrop(vec2 x) {
  // The far wall: near black, a touch cooler away from the lamp.
  vec3 c = mix(vec3(0.0035, 0.0032, 0.0034), vec3(0.016, 0.009, 0.006), smoothstep(-10.0, 45.0, x.y) * smoothstep(70.0, 10.0, abs(x.x - LAMP.x)));
  c += lampAt(x);
  c += shelfGlints(x);
  // A few large, faint lights far off.
  c += bokehTier(x, 6.0, 1.0, vec2(6.0, 10.0), 0.014);
  return c;
}
vec3 backdropRay(vec3 o, vec3 d) {
  float t = (BACK_Z - o.z) / min(d.z, -1e-3);
  return backdrop((o + d * t).xy);
}
// The studio behind the camera: a key softbox up left and a warm strip on the right.
const vec3 KEY_DIR = vec3(-0.5, 0.5, 0.72);
vec3 studio(vec3 o, vec3 d) {
  o = toW(o); d = normalize(dirW(d));
  vec3 c = vec3(0.004, 0.0034, 0.003);
  vec3 kd = normalize(KEY_DIR), ku = normalize(cross(kd, vec3(0.0, 1.0, 0.0))), kv = cross(ku, kd);
  float kz = dot(d, kd);
  if (kz > 0.05) {
    vec2 a = vec2(dot(d, ku), dot(d, kv)) / kz;
    // A soft box: hot in the middle, soft at the sides, fading at the ends.
    float bx = min(abs(a.x) / 0.075, 4.0), by = min(abs(a.y) / 0.44, 4.0);
    c += vec3(1.0, 0.95, 0.88) * smoothstep(1.0, 0.45, bx) * smoothstep(1.0, 0.55, by) * (0.7 + 0.3 * (1.0 - bx * bx)) * 4.2;
    float sx = min(abs(a.x - 0.16) / 0.02, 4.0), sy = min(abs(a.y) / 0.38, 4.0);
    c += vec3(1.0, 0.95, 0.88) * smoothstep(1.0, 0.3, sx) * smoothstep(1.0, 0.4, sy) * 2.2;
  }
  vec3 sd = normalize(vec3(0.92, 0.12, 0.25)), su = normalize(cross(sd, vec3(0.0, 1.0, 0.0))), sv = cross(su, sd);
  float sz = dot(d, sd);
  if (sz > 0.05) {
    vec2 a = vec2(dot(d, su), dot(d, sv)) / sz;
    c += uLamp * 1.8 * smoothstep(0.05, 0.0, max(abs(a.x) - 0.04, abs(a.y) - 0.7));
  }
  if (d.z < -0.15) c += backdropRay(o, d) * 0.9;
  return c;
}
`;
// The glass profile: outer radius, inner radius and slopes by height.
export const PROF = `
uniform sampler2D uGP;
uniform float uGH, uGYb;
uniform vec2 uSlope;   // the beer surface's tilt: rise per cm in x and z
#define LEV(xz) (uLevel + dot(uSlope, (xz)))
const float GMAX = ${GMAX.toFixed(1)};
vec4 gp(float y) { return texture2D(uGP, vec2(clamp(y / GMAX, 0.0, 1.0), 0.5)); }
// Where a tilted level meets the inner wall in one direction: radius, height.
vec2 wallHit(vec2 dir, float lev) {
  float y = clamp(lev, uGYb + 0.02, uGH), r = texture2D(uGP, vec2(y / GMAX, 0.5)).y;
  for (int i = 0; i < 6; i++) {
    y = clamp(lev + dot(uSlope, dir * r), uGYb + 0.02, uGH);
    r = mix(r, texture2D(uGP, vec2(y / GMAX, 0.5)).y, 0.7);
  }
  return vec2(r, y);
}
`;
export const FULL_VS = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/* ---------- the room ---------- */
export const BACK_FS = NOISE + ROOM + `
uniform vec3 uCamPos, uCamR, uCamU, uCamF;
uniform vec2 uTan;
varying vec2 vUv;
void main() {
  vec2 n = vUv * 2.0 - 1.0;
  vec3 d = normalize(uCamF + uCamR * n.x * uTan.x + uCamU * n.y * uTan.y);
  gl_FragColor = vec4(backdropRay(uCamPos, d), 1.0);
}`;

/* The table: dark slate with a satin streak of the lamp and the glass's shadow. */
// The table is a PBR material (index.html); this part adds what three cannot know:
// the glass's shadow, the beer's caustic, the lamp's falloff and the soft horizon.
export const TABLE_HEAD = NOISE + ROOM + PROF + `
uniform vec3 uSigma;
uniform float uLevel, uTop, uFill;
varying vec3 vTW;
`;
export const TABLE_TAIL = `
{
  vec3 p = vTW, pw = toW(p);
  vec3 Lw = vec3(LAMP.x * 0.5, 30.0, -40.0) - pw;
  float dist = length(Lw);
  // The lamp stands behind the glass: the table is brightest under it.
  float irr = max(Lw.y / dist, 0.0) * 1300.0 / (dist * dist);
  // A dark bar: the table takes a third of the studio's light.
  outgoingLight *= 0.34 * clamp(irr / 0.31, 0.22, 1.9);
  // Ambient shade only (Tom, 2026-11-29): no cast shadows.
  // A dark line where the foot's rim meets the wood, a soft fall-off outside it,
  // light still through the clear foot, and a wide faint pool round the glass.
  float fd = length(p.xz) - gp(0.1).x;
  float ao = max(0.6 * exp(-pow(fd / 0.12, 2.0)), fd < 0.0 ? 0.22 : 0.4 * exp(-pow(fd / 0.9, 2.0)));
  ao = max(ao, (0.32 + 0.12 * uFill) * exp(-pow(max(fd, 0.0) / 3.5, 2.0)));
  outgoingLight *= 1.0 - ao;
  // The bar top ends in a lit edge, then drops away to the dark below the shelves.
  float edge = exp(-pow((p.z + 58.0) / 0.7, 2.0));
  outgoingLight += (lampAt(vec2(p.x, 2.0)) * 1.4 + vec3(0.01, 0.006, 0.003)) * edge;
  outgoingLight = mix(outgoingLight, vec3(0.0025, 0.0022, 0.0022), smoothstep(-58.5, -60.0, p.z));
}
`;

export const BOTTLE_VS = `
varying vec3 vW, vN;
varying vec2 vUv;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const BOTTLE_FS = NOISE + ROOM + `
uniform sampler2D uLabel;
uniform vec4 uLab;     // body label v0, v1; neck label v0, v1 (bottle cm)
uniform float uBH, uBLevel, uPainted, uAlpha;
uniform vec3 uTintB, uPaint, uBeerCol, uCap;
uniform float uCapOn;
varying vec3 vW, vN;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  float y = vUv.y * uBH, u = fract(vUv.x + 0.5);
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 bw = toW(vW);
  vec3 back = lampAt(vec2(bw.x * 1.8 - 6.0, bw.y * 1.6));
  // Light through brown glass, warmer and brighter where beer fills it.
  vec3 body = back * uTintB * (bw.y < uBLevel ? uBeerCol * 1.4 : vec3(0.45)) * (1.0 - 0.7 * pow(1.0 - max(dot(n, v), 0.0), 2.0));
  // Subsurface: the beer in the bottle glows where the lamp soaks through it.
  float inBeer = step(bw.y, uBLevel);
  body += uLamp * uTintB * uBeerCol * 0.1 * inBeer * (0.5 + 0.5 * max(dot(n, v), 0.0));
  if (uPainted > 0.5) body = uPaint * (0.05 + 0.5 * max(dot(n, normalize(KEY_DIR)), 0.0));
  vec3 c = body + studio(vW, reflect(-v, n)) * F;
  vec4 lab = vec4(0.0);
  if (y > uLab.x && y < uLab.y) lab = texture2D(uLabel, vec2(u, 0.7 * (y - uLab.x) / (uLab.y - uLab.x)));
  if (y > uLab.z && y < uLab.w) lab = texture2D(uLabel, vec2(u, 0.74 + 0.26 * (y - uLab.z) / (uLab.w - uLab.z)));
  if (lab.a > 0.5) {
    float diff = max(dot(n, normalize(KEY_DIR)), 0.0);
    c = pow(lab.rgb, vec3(2.2)) * (0.03 + 0.55 * diff) + uLamp * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.3 + studio(vW, reflect(-v, n)) * 0.04;
  }
  // The crown cap: lacquered metal.
  // The painted cap shows only on a capped bottle at rest.
  if (uCapOn > 0.5 && y > uBH - 0.62) {
    float diff = max(dot(n, normalize(KEY_DIR)), 0.0);
    c = uCap * (0.06 + 0.5 * diff) + studio(vW, reflect(-v, n)) * (0.15 + 0.6 * F) * mix(vec3(1.0), uCap, 0.6);
  }
  gl_FragColor = vec4(c, uAlpha);
}`;

/* ---------- final grade ---------- */
// Shared parts: ouAces (shared/output.js), the grain (shared/grade.js), flBuoy (shared/flare.js).
export const FINAL_FS = NOISE + OUTPUT + GRADE + FLARE + `
uniform sampler2D tDiffuse;
uniform float uTime, uVig, uAsp;
uniform vec3 uLampF;    // the lamp on the frame (0 to 1), and its flare gain
uniform vec3 uLampC;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  // The lamp behind the glass flares a little in the lens: a soft orb and a thin streak.
  if (uLampF.z > 0.001) c += flBuoy(vUv, uLampF.xy, uAsp, uLampC, 2.2, vec3(0.05, 0.05, 0.02), FL_BB, 0.4) * uLampF.z;
  vec2 q = vUv - 0.5;
  c *= 1.0 - uVig * smoothstep(0.2, 0.75, length(q * vec2(1.2, 1.0)));
  c = ouAces(c * 0.78);
  c = pow(c, vec3(1.0 / 2.2));
  // A gentle S-curve and a warm lift in the shadows.
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);
  c += vec3(0.012, 0.006, 0.0) * (1.0 - c);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  // Film grain from the shared integer hash: two taps give a soft triangle spread.
  vec2 gs = vec2(floor(fract(uTime * 7.3) * 4093.0), floor(fract(uTime * 3.1) * 2111.0));
  float gr = gdHash(gl_FragCoord.xy + gs) + gdHash(gl_FragCoord.xy * 1.0 + gs.yx + 977.0) - 1.0;
  c += gr * (0.013 + 0.024 * l * (1.0 - l));
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- the custom render: behind, then beer and fizz, then the glass ---------- */
// A two-pass blur: everything behind the glass is out of focus in a macro shot.
// Depth of field for the room: sharp where the table meets the glass.
// Each pixel finds its point on the table plane by a ray hit.
// The blur grows with that point's distance from the focus distance.
export const DOF_FS = `
uniform sampler2D tS, tB;
uniform mat4 uInvProj, uCamW;
uniform vec3 uP0, uN;
uniform vec3 uFoc;     // focus distance (cm), sharp half-width (cm), full-blur half-width (cm)
varying vec2 vUv;
void main() {
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize(mat3(uCamW) * (v.xyz / v.w)), o = uCamW[3].xyz;
  float dn = dot(dir, uN), coc = 1.0;
  // Above the horizon the ray misses the table: the room stays soft.
  if (dn < -1e-4) {
    float t = dot(uP0 - o, uN) / dn;
    coc = smoothstep(uFoc.y, uFoc.z, abs(t - uFoc.x));
  }
  gl_FragColor = vec4(mix(texture2D(tS, vUv).rgb, texture2D(tB, vUv).rgb, coc), 1.0);
}`;
export const BLUR_FS = `
uniform sampler2D t;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = vec3(0.0);
  float w = 0.0;
  // Each pixel jitters its taps: the blur breaks into fine grain, as on film.
  float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 18.0); c += texture2D(t, vUv + uStep * (float(i) + j)).rgb * k; w += k; }
  gl_FragColor = vec4(c / w, 1.0);
}`;
