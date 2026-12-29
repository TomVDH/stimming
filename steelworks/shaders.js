// Steelworks shaders. Each program stays small, so D3D11 links each fast.
// World: metres; the cast floor is y = 0.
import { FURNACE, SHAFT, WIN, TAP, TAP_Y, HALL } from './layout.js';

const f = n => n.toFixed(4);

export const NOISE = /* glsl */`
float h21(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
// Cells: distance to the nearest edge between two cell centres.
float crack(vec2 p) {
  vec2 i = floor(p), fr = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = vec2(h21(i + g), h21(i + g + 17.1));
    float d = length(g + o - fr);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}`;

// Iron and slag glow: heat 1 is tap heat, 1,500 °C; 0 is cold.
export const INCAND = /* glsl */`
vec3 incand(float T) {
  float t = clamp((T - 0.22) / 0.78, 0.0, 1.0);
  vec3 c = mix(vec3(0.5, 0.02, 0.002), vec3(1.0, 0.13, 0.008), smoothstep(0.0, 0.4, t));
  c = mix(c, vec3(1.0, 0.25, 0.018), smoothstep(0.4, 0.8, t));
  c = mix(c, vec3(1.0, 0.42, 0.07), smoothstep(0.8, 1.0, t));
  return c * (0.03 * t + 0.9 * t * t + 2.4 * t * t * t * t);
}`;

// The yard lights through the right wall's windows; the furnace shades them.
export const SHAFTS = /* glsl */`
const vec3 SHAFT = vec3(${f(SHAFT.x)}, ${f(SHAFT.y)}, ${f(SHAFT.z)});
float shaftAt(vec3 p) {
  float t = (${f(WIN.x)} - p.x) / -SHAFT.x;
  if (t < 0.0) return 0.0;
  vec3 q = p - SHAFT * t;
  float soft = 0.05 + 0.012 * t;
  float on = smoothstep(${f(WIN.y0)} - soft, ${f(WIN.y0)} + soft, q.y) * smoothstep(${f(WIN.y1)} + soft, ${f(WIN.y1)} - soft, q.y);
  on *= smoothstep(${f(WIN.z0)}, ${f(WIN.z0)} + 1.0, q.z) * smoothstep(${f(WIN.z1)}, ${f(WIN.z1)} - 1.0, q.z);
  float bz = mod(q.z - ${f(WIN.z0)}, ${f(WIN.bay)});
  on *= smoothstep(-soft, soft, bz - 0.3) * smoothstep(${f(WIN.w + 0.3)} + soft, ${f(WIN.w + 0.3)} - soft, bz);
  // Mullions and a transom cut each window into panes.
  float mz = abs(fract((bz - 0.3) / 1.15) - 0.5) * 1.15;
  float my = abs(q.y - ${f((WIN.y0 + WIN.y1) / 2)});
  on *= mix(1.0, 0.0, (1.0 - smoothstep(0.05, 0.05 + soft, mz)) * 0.8);
  on *= mix(1.0, 0.0, (1.0 - smoothstep(0.09, 0.09 + soft, my)) * 0.8);
  // The furnace shell blocks the shafts behind it.
  vec2 o = p.xz - vec2(${f(FURNACE.x)}, ${f(FURNACE.z)});
  vec2 dr = normalize(-SHAFT.xz);
  float b = dot(o, dr), c = dot(o, o) - ${f((FURNACE.r + 1.2) ** 2)};
  float disc = b * b - c;
  if (disc > 0.0) {
    float s = -b - sqrt(disc);
    float y = p.y - SHAFT.y / length(SHAFT.xz) * max(s, 0.0);
    if (s > 0.0 && y < 30.0) on *= 0.0;
  }
  return on;
}`;

// The iron's lights, each a line from uLA to uLB; a point has both ends alike.
// 0 jet, 1 trough, 2 and 3 iron runner, 4 and 5 slag runner, 6 ladle, 7 slag pot.
export const NL = 8;
// Four baked shadow maps, and the map each light reads; -1 reads none.
export const SHADOWED = 4;
const MAP = [0, 0, 1, 1, -1, -1, 2, 3];
export const LINE = /* glsl */`
uniform vec4 uLA[${NL}];
uniform vec3 uLB[${NL}];
uniform vec3 uLC[${NL}];
uniform vec3 uSP[${SHADOWED}];
${Array.from({ length: SHADOWED }, (_, i) => `uniform samplerCube uSM${i};`).join('\n')}
// Light that reaches p from a line, as if it came from q, its nearest point.
float lineFlux(int i, vec3 p, out vec3 q) {
  vec3 a = uLA[i].xyz, ab = uLB[i] - a;
  float L = length(ab);
  if (L < 0.05) { q = a; vec3 d = a - p; return 1.0 / (dot(d, d) + uLA[i].w); }
  vec3 u = ab / L;
  float s = dot(p - a, u);
  q = a + u * clamp(s, 0.0, L);
  vec3 o = p - a - u * s;
  float h = sqrt(dot(o, o) + uLA[i].w);
  return (atan((L - s) / h) + atan(s / h)) / (h * L);
}
float lit1(samplerCube m, vec3 c, vec3 p, float bias) {
  vec3 v = p - c;
  return step(length(v) - bias, textureCube(m, v).r * 100.0);
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

/* ---------- the hall: shell, columns, trusses, floor, gear ---------- */
// aM: glow, roughness, kind.
export const HALL_VS = /* glsl */`
attribute vec3 color, aM;
varying vec3 vP, vN, vC;
varying vec3 vM;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vC = color;
  vM = aM;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FC = `vec3(${f(FURNACE.x)}, 5.55, ${f(FURNACE.z)})`;
export const HALL_FS = /* glsl */`
${NOISE}
${SHAFTS}
${LINE}
uniform vec3 uShaftC, uAmb, uGlowC;
uniform float uGlowK, uHot, uSoft;
varying vec3 vP, vN, vC;
varying vec3 vM;
// Soft shadow: taps on a small disc round the ray to the light.
float shade(samplerCube m, vec3 c, vec3 p, float turn) {
  vec3 v = p - c;
  float d = length(v), s = 0.0;
  vec3 w = v / d, t = normalize(cross(w, vec3(0.13, 0.97, 0.21))), b = cross(w, t);
  int n = uSoft > 0.5 ? 6 : 1;
  for (int i = 0; i < 6; i++) {
    if (i >= n) break;
    float a = turn + float(i) * 2.39996, r = uSoft * 0.022 * sqrt((float(i) + 0.5) / 6.0);
    s += step(d - 0.12 - 0.012 * d, textureCube(m, w + (t * cos(a) + b * sin(a)) * r).r * 100.0);
  }
  return s / float(n);
}
// Relief in metres for each kind of surface; the seam comes back in s.
float relief(vec3 p, vec3 n, float kind, out float s) {
  s = 0.0;
  vec3 an = abs(n);
  vec2 q = an.y > 0.6 ? p.xz : an.x > an.z ? p.zy : p.xy;
  if (kind < 0.5) return vn(q * 9.0) * 0.004;
  if (kind < 1.5) return vn(q * 5.0) * 0.022 + vn(q * 17.0) * 0.008 + vn(q * 43.0) * 0.003;
  if (kind < 2.5) {
    // Firebrick courses.
    vec2 g = q * vec2(3.2, 6.4);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 e = abs(fract(g) - 0.5);
    s = smoothstep(0.42, 0.49, max(e.x, e.y));
    return -0.014 * s + vn(q * 14.0) * 0.008;
  }
  if (kind < 3.5) {
    // Rolled plates round the shell, with seams and a row of rivets on each side.
    vec2 o = p.xz - ${FC}.xz;
    float R = length(o);
    vec2 g = R < 9.0 ? vec2(atan(o.y, o.x) * 24.0 / 6.2831853, p.y / 1.3) : vec2(q.x / 1.1, p.y / 1.3);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 c = (fract(g) - 0.5) * vec2(1.57, 1.3), e = vec2(0.785, 0.65) - abs(c);
    float seam = min(e.x, e.y);
    s = 1.0 - smoothstep(0.0, 0.025, seam);
    vec2 rv = vec2(e.x < e.y ? e.x - 0.09 : e.y - 0.09, (fract((e.x < e.y ? c.y : c.x) / 0.16) - 0.5) * 0.16);
    float head = 1.0 - smoothstep(0.018, 0.032, length(rv));
    return -0.02 * s + 0.016 * head + vn(q * 3.0) * 0.006;
  }
  // Ribbed sheet.
  return 0.05 * abs(fract((an.x > an.z ? p.z : p.x) * 1.6) - 0.5);
}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = cameraPosition - vP;
  float far = length(V);
  V /= far;
  // Relief fades where a pixel covers more than its detail.
  vec3 dx = dFdx(vP), dy = dFdy(vP);
  float px = max(length(dx), length(dy)), sm;
  float h = relief(vP, N, vM.z, sm);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dy, N), r2 = cross(N, dx);
  float det = dot(dx, r1);
  float keep = 1.0 - smoothstep(0.03, 0.12, px);
  vec3 n = normalize(abs(det) * N - sign(det) * (hx * r1 + hy * r2) * keep);
  // Grime: soot low down and in the seams, streaks on the uprights.
  float up = abs(N.y) > 0.6 ? 0.0 : 1.0;
  float g = vn(vP.xz * 0.8 + vP.y * 0.4) * 0.4 + vn(vec2((vP.x + vP.z) * 2.6, vP.y * mix(2.6, 0.35, up))) * 0.4 + 0.4;
  g *= 1.0 - 0.4 * sm;
  vec3 alb = vC * g;
  float rough = clamp(vM.y + 0.25 * (0.7 - g), 0.2, 1.0), a2 = rough * rough * rough * rough;
  float NV = max(dot(n, V), 0.05);
  float turn = ign(gl_FragCoord.xy) * 6.2831853;
  vec3 F0 = mix(vec3(0.04), vC * 2.2, step(vM.z, 0.5) + step(2.5, vM.z)) * g;
  float sh[${SHADOWED}];
${Array.from({ length: SHADOWED }, (_, i) => `  sh[${i}] = shade(uSM${i}, uSP[${i}], vP + N * 0.05, turn);`).join('\n')}
  vec3 dif = uAmb * (0.7 + 0.5 * n.y), spc = vec3(0.0);
  vec3 q, l, hv;
  float fl, NL, D, NH, k;
${MAP.map((m, i) => `  fl = lineFlux(${i}, vP, q)${m < 0 ? '' : ` * sh[${m}]`};
  if (fl > 0.0) { l = normalize(q - vP); NL = dot(n, l); fl *= smoothstep(-0.25, 0.1, dot(N, l)); hv = normalize(l + V); NH = max(dot(n, hv), 0.0); D = NH * NH * (a2 - 1.0) + 1.0; k = a2 / (D * D * 4.0);
    dif += uLC[${i}] * fl * (max(NL, 0.0) * 0.92 + 0.08); spc += uLC[${i}] * fl * min(k, 6.0) * max(NL, 0.0) / max(NV, 0.25); }`).join('\n')}
  // The tuyere belt: a faint warm ring where the peepholes glow.
  vec3 o = vP - ${FC};
  float rr = length(vec2(length(o.xz) - ${f(FURNACE.r + 1.9)}, o.y));
vec3 tr = vec3(o.xz * (${f(FURNACE.r + 1.9)} / max(length(o.xz), 0.1) - 1.0), -o.y).xzy;
  dif += uGlowC * uGlowK * 0.05 * (0.4 + 0.6 * max(dot(n, tr) / max(length(tr), 0.05), 0.0)) / (0.3 + rr * rr);
  // The lit haze on the window side gives a faint cool bounce.
  dif += uShaftC * 0.1 * max(dot(n, vec3(0.82, 0.42, 0.39)), 0.0);
  float shf = shaftAt(vP + N * 0.05);
  dif += uShaftC * shf * max(dot(n, -SHAFT), 0.0);
  hv = normalize(V - SHAFT); NH = max(dot(n, hv), 0.0); D = NH * NH * (a2 - 1.0) + 1.0;
  spc += uShaftC * shf * min(a2 / (D * D * 4.0), 4.0) * max(dot(n, -SHAFT), 0.0);
  float fr = pow(1.0 - NV, 5.0);
  vec3 c = alb * dif + (F0 + (1.0 - F0) * fr * (1.0 - rough) * 0.5) * spc;
  // Glow 1: a peephole. Glow 2: the taphole clay. Glow -1: a window pane.
  float vG = vM.x;
  c += uGlowC * uGlowK * (1.0 - smoothstep(0.0, 0.5, abs(vG - 1.0)));
  if (vG > 1.5) {
    // The clay glows from the bore outward, through its cracks first.
    vec3 tq = vP - vec3(${f(TAP.x)}, ${f(TAP_Y)}, ${f(TAP.y)});
    float r = length(tq), ck = 1.0 - smoothstep(0.0, 0.16, crack(tq.xy * 5.0));
    c += vec3(1.0, 0.2, 0.02) * uHot * (exp(-r * r * 9.0) * 1.6 + ck * exp(-r * r * 2.2) * 0.8);
  }
  c += uShaftC * 0.35 * (1.0 - smoothstep(0.0, 0.5, abs(vG + 1.0)));
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- the iron and slag in the channels ---------- */
// aCell: the sim cell; aU: across, -1 to 1; aS: metres along; aBed: bed height.
export const IRON_VS = /* glsl */`
uniform sampler2D uSim;
attribute float aCell, aU, aS, aBed, aW;
varying vec4 vSim;
varying vec3 vP;
varying vec2 vQ;
varying float vU;
void main() {
  int c = int(aCell);
  vec4 s = texelFetch(uSim, ivec2(c, 0), 0);
  float h = s.r + s.g;
  // An empty cell sinks under the bed and hides.
  vec3 p = position;
  // The surface bulges a little at the centre and wets the walls.
  p.y = aBed + (h > 0.003 ? h * (0.92 + 0.08 * (1.0 - aU * aU)) : -0.06);
  vSim = s;
  vP = p;
  vQ = vec2(aU * aW * 0.5, aS);
  vU = aU;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

export const IRON_FS = /* glsl */`
${NOISE}
${INCAND}
${SHAFTS}
uniform vec3 uShaftC, uAmb;
uniform float uTime;
varying vec4 vSim;
varying vec3 vP;
varying vec2 vQ;
varying float vU;
// The oxide film: long tongues along the flow, warped so none runs straight.
vec3 film(vec2 q) {
  vec2 wq = q + vec2(vn(q * vec2(1.3, 0.7)), vn(q * vec2(1.1, 0.9) + 5.2)) * vec2(0.5, 0.9);
  float a = vn(wq * vec2(3.2, 1.0)) * 0.6 + vn(wq * vec2(8.0, 2.4)) * 0.4;
  return vec3(a, vn(wq * vec2(4.6, 1.3) + 11.0), vn(wq * vec2(13.0, 5.0)));
}
// The window strip in the right wall, as a ray from p meets it.
float panes(vec3 p, vec3 r) {
  if (r.x < 0.02) return 0.0;
  vec3 q = p + r * ((${f(HALL.x1)} - p.x) / r.x);
  return smoothstep(${f(WIN.y0 - 1)}, ${f(WIN.y0 + 1)}, q.y) * smoothstep(${f(WIN.y1 + 1)}, ${f(WIN.y1 - 1)}, q.y) * step(mod(q.z - ${f(WIN.z0 + 0.3)}, ${f(WIN.bay)}), ${f(WIN.w)});
}
void main() {
  float hI = vSim.r, hS = vSim.g, T = vSim.b, spd = vSim.a;
  float h = hI + hS;
  if (h < 0.003) discard;
  float sp = abs(spd);
  // Two phases of the same noise slide with the flow, in turn: no smear.
  float ph = fract(uTime * 0.4), w = abs(ph * 2.0 - 1.0);
  float adv = spd * 2.0;
  vec2 q0 = vec2(vQ.x, vQ.y - adv * ph), q1 = vec2(vQ.x, vQ.y - adv * fract(ph + 0.5)) + 7.3;
  vec3 a0 = film(q0), a1 = film(q1);
  vec3 fm = mix(a0, a1, w);
  // Slag rides on top in drifting rafts; its share sets their size.
  float fs = hS / max(h, 1e-4);
  float sn = mix(vn(q0 * 1.6 + 3.0), vn(q1 * 1.6 + 3.0), w) * 0.7 + mix(vn(q0 * 5.0), vn(q1 * 5.0), w) * 0.3;
  float slag = smoothstep(0.85 - fs - 0.06, 0.85 - fs + 0.06, sn) * smoothstep(0.0, 0.06, fs);
  // Crust: slow and cooling iron skins over, first at the walls.
  float edge = smoothstep(0.55, 1.0, abs(vU) + (fm.x - 0.5) * 0.3);
  float still = 1.0 - smoothstep(0.05, 0.5, sp);
  float crust = clamp(smoothstep(0.86, 0.52, T) * (0.35 + 0.65 * still) + edge * smoothstep(1.0, 0.76, T) + 0.5 * slag * smoothstep(0.9, 0.7, T), 0.0, 1.0);
  float cr = crack(vQ * vec2(2.6, 1.6) + (vn(vQ * 4.0) - 0.5) * 0.35);
  float fw = fwidth(cr);
  float wide = mix(0.03, 0.1, smoothstep(0.35, 0.9, T));
  float open = 1.0 - smoothstep(0.0, wide + fw, cr);
  // The liquid: white-hot where the film tears, orange where it holds.
  float tear = smoothstep(0.42, 0.62, fm.x), vein = pow(1.0 - abs(fm.y * 2.0 - 1.0), 6.0);
  float mid = 1.0 - 0.45 * vU * vU;
  vec3 hot = incand(T * 0.7) * (0.75 + 0.5 * fm.z);
  hot = mix(hot, incand(T) * (0.5 + 0.4 * fm.z), clamp(tear * 0.85 + vein * 0.6, 0.0, 1.0)) * mid;
  vec3 slagC = incand(T * 0.8) * (0.25 + 0.5 * vn(vQ * 11.0 + uTime * 0.3)) + incand(T * 0.95) * 0.35 * (1.0 - smoothstep(0.0, 0.12, abs(sn - 0.85 + fs)));
  vec3 liq = mix(hot, slagC, slag);
  // Crust: dark plates with glowing cracks; cold iron turns grey-silver.
  float cold = smoothstep(0.4, 0.15, T);
  vec3 plate = mix(vec3(0.02, 0.017, 0.015), vec3(0.16, 0.165, 0.18) * (0.6 + 0.7 * vn(vQ * 6.0)), cold * (1.0 - slag));
  // A ripple normal: the liquid mirrors the hall, the plates tilt.
  vec3 n = normalize(vec3((fm.x - 0.5) * 0.5 + (vn(vQ * 3.0) - 0.5) * crust, 1.0, (fm.z - 0.5) * 0.5 + (vn(vQ * 3.0 + 9.1) - 0.5) * crust));
  vec3 V = normalize(cameraPosition - vP);
  vec3 up = vP + vec3(0.0, 0.05, 0.0);
  float shf = shaftAt(up);
  vec3 crustC = plate * (uAmb * 1.5 + uShaftC * shf * max(dot(n, -SHAFT), 0.0)) + incand(T * 0.95) * (open * 1.1 + 0.05 * smoothstep(0.6, 0.9, T));
  vec3 c = mix(liq, crustC, crust);
  // Skull from the last cast: its cracks still glow dull red.
  float ember = smoothstep(0.08, 0.2, T) * (1.0 - smoothstep(0.3, 0.45, T)) * smoothstep(0.4, 0.75, vn(vQ * 0.7 + 3.1));
  c += vec3(0.9, 0.07, 0.004) * open * ember;
  // The mirror: the high windows and the dark roof, more at a low angle.
  vec3 R = reflect(-V, n);
  float fr = 0.45 + 0.55 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  float metal = (1.0 - slag) * mix(1.0, 0.35 * cold, crust);
  // Hot iron outshines its own mirror.
  metal *= 1.0 - 0.92 * smoothstep(0.35, 0.7, T);
  c += uShaftC * panes(vP, R) * fr * metal * 0.6;
  c += uShaftC * pow(max(dot(R, -SHAFT), 0.0), mix(90.0, 24.0, crust)) * shf * fr * metal * 2.0;
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- streams: the jet from the taphole, the fall from the spout ---------- */
// A tube along a parabola: position.y runs 0 to 1 along it, x round it.
export const STREAM_VS = /* glsl */`
uniform vec3 uA, uV;
uniform float uLen, uR, uG, uTime;
varying vec2 vQ;
varying float vF;
void main() {
  float t = position.y * uLen;
  vec3 p = uA + uV * t + vec3(0.0, -0.5 * uG * t * t, 0.0);
  vec3 tg = normalize(uV + vec3(0.0, -uG * t, 0.0));
  vec3 side = normalize(cross(tg, normalize(cameraPosition - p)));
  // The stream necks as it falls and frays at its end.
  float r = uR * (1.0 - 0.25 * position.y);
  p += side * position.x * r;
  vQ = vec2(position.x, t);
  vF = position.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

export const STREAM_FS = /* glsl */`
${NOISE}
${INCAND}
uniform float uTime, uHeat, uOn, uLen, uFray;
varying vec2 vQ;
varying float vF;
void main() {
  float x = vQ.x;
  // Falling metal stretches: the noise slides faster than the eye can hold.
  float n = vn(vec2(x * 2.6, vQ.y * 5.0 - uTime * 7.0)) * 0.6 + vn(vec2(x * 7.0 + 3.0, vQ.y * 13.0 - uTime * 11.0)) * 0.4;
  float fray = uFray * vF;
  float core = 1.0 - smoothstep(0.5 - 0.3 * fray, 0.92, abs(x) + (n - 0.5) * (0.45 + 0.9 * fray));
  if (core < 0.01 || uOn < 0.01) discard;
  // Round: the middle runs white, the rim orange.
  float mid = sqrt(max(1.0 - x * x, 0.0));
  vec3 c = mix(incand(uHeat * 0.84) * 0.7, incand(uHeat) * (0.7 + 0.5 * n), smoothstep(0.35, 0.95, mid * (0.75 + 0.5 * n)));
  gl_FragColor = vec4(c, core * uOn);
}`;

/* ---------- pools: the iron in the ladle, the slag in its pot ---------- */
export const POOL_VS = 'varying vec2 vQ; void main() { vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export const POOL_FS = /* glsl */`
${NOISE}
${INCAND}
uniform float uTime, uHeat, uOn, uR, uSlag;
uniform vec2 uHit;
varying vec2 vQ;
void main() {
  // Rings run out from where the stream lands.
  vec2 d = vQ - uHit;
  float r = length(d), e = length(vQ) / uR;
  vec2 q = vQ + d / max(r, 0.05) * -fract(uTime * 0.25) * 0.8 * uOn;
  float n = vn(q * 3.0 + 1.7) * 0.6 + vn(q * 8.0) * 0.4;
  float T = uHeat * (1.0 - 0.18 * e * e - 0.12 * uSlag) - 0.25 * (1.0 - uOn) * smoothstep(0.35, 0.65, n);
  float ck = 1.0 - smoothstep(0.0, 0.14, crack(vQ * 1.7));
  vec3 c = incand(T) * mix(0.35 + 0.5 * n, 0.12 + 0.9 * ck, max(uSlag, (1.0 - uOn) * 0.8));
  c += incand(uHeat) * exp(-r * r * 7.0) * uOn * 0.9;
  gl_FragColor = vec4(c, 1.0);
}`;

/* ---------- sparks: streaks solved from launch time and speed ---------- */
// iO: origin; iV: launch velocity; iT: t0, life, drag, size.
export const SPARK_VS = /* glsl */`
${INCAND}
attribute vec3 iO, iV;
attribute vec4 iT;
uniform float uTime, uShutter, uPx;
uniform vec2 uView;
varying float vSide, vAlong;
varying vec3 vC;
vec3 at(float t) {
  float k = iT.z, e = exp(-k * t);
  vec3 g = vec3(0.0, -9.81, 0.0);
  return iO + iV * (1.0 - e) / k + g * (t / k - (1.0 - e) / (k * k));
}
void main() {
  float t = uTime - iT.x;
  vAlong = 0.0;
  if (t < 0.0 || t > iT.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vSide = 0.0; return; }
  vec3 pa = at(t), pb = at(max(t - uShutter, 0.0));
  vec4 ca = projectionMatrix * viewMatrix * vec4(pa, 1.0);
  vec4 cb = projectionMatrix * viewMatrix * vec4(pb, 1.0);
  if (ca.w < 0.1 || cb.w < 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vSide = 0.0; return; }
  vec2 sa = ca.xy / ca.w * 0.5 * uView, sb = cb.xy / cb.w * 0.5 * uView;
  vec2 d = sa - sb;
  float l = max(length(d), 1e-3);
  vec2 nn = vec2(-d.y, d.x) / l;
  float w = (0.55 + 0.8 * iT.w) * uPx;
  float side = position.y;
  bool head = position.x > 0.5;
  vec4 cc = head ? ca : cb;
  vec2 sp = (head ? sa : sb) + nn * w * side + d / l * w * (head ? 1.0 : -1.0);
  gl_Position = vec4(sp / (0.5 * uView) * cc.w, cc.z, cc.w);
  vSide = side;
  vAlong = position.x * 2.0 - 1.0;
  // A spark cools as it flies; it flares once just before it bursts.
  float a = t / iT.y;
  float heat = 1.0 - 0.45 * a + 0.12 * smoothstep(0.82, 0.95, a) * step(0.5, iT.w);
  vC = incand(heat) * 1.5 * (1.0 - smoothstep(0.85, 1.0, a)) * min(1.0, 3.0 * w / (l + w));
}`;

export const SPARK_FS = /* glsl */`
varying float vSide, vAlong;
varying vec3 vC;
void main() {
  // Round at both ends, so a short streak is a soft dot, not a square.
  float a = 1.0 - smoothstep(0.55, 1.0, abs(vAlong));
  gl_FragColor = vec4(vC * exp(-vSide * vSide * 2.2) * (0.35 + 0.65 * a), 1.0);
}`;

/* ---------- haze: shafts and shadowed iron light, marched at half size ---------- */
const QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const HAZE = {
  uniforms: {
    tDepth: { value: null }, uProjInv: { value: null }, uCamW: { value: null }, uCamP: { value: null },
    uShaftC: { value: null }, uSigma: { value: 0.02 }, uSteps: { value: 28 }, uTime: { value: 0 }, uFar: { value: 90 },
  },
  vertexShader: QUAD_VS,
  fragmentShader: /* glsl */`
    ${NOISE}
    ${SHAFTS}
    ${LINE}
    uniform sampler2D tDepth;
    uniform mat4 uProjInv, uCamW;
    uniform vec3 uCamP, uShaftC;
    uniform float uSigma, uSteps, uTime, uFar;
    varying vec2 vUv;
    void main() {
      float z = texture2D(tDepth, vUv).r;
      vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
      vec3 rd = (uCamW * vec4(v.xyz / v.w, 1.0)).xyz - uCamP;
      float len = length(rd), L = min(len, uFar);
      rd /= len;
      float n = uSteps, dt = L / n;
      // A 4 x 4 ordered start: the composite's 4 x 4 filter averages it flat.
      ivec2 b = ivec2(gl_FragCoord.xy) & 3;
      int bi = b.x ^ b.y, m = ((bi & 1) << 3) | ((b.y & 1) << 2) | (bi & 2) | ((b.y & 2) >> 1);
      float j = (float(m) + 0.5) / 16.0;
      vec3 sh = vec3(0.0), warm = vec3(0.0), q;
      for (int i = 0; i < 40; i++) {
        if (float(i) >= n) break;
        float t = (float(i) + j) * dt;
        vec3 p = uCamP + rd * t;
        // Slow drifts of dust; more of it hangs under the roof.
        float dust = (0.6 + 0.8 * smoothstep(4.0, 22.0, p.y)) * (0.55 + 0.9 * vn(p.xz * 0.16 + vec2(uTime * 0.05, p.y * 0.2)));
        float tr = exp(-uSigma * t);
        // Shafts fade near the lens, so the eye never stands in glare.
        sh += shaftAt(p) * dust * tr * smoothstep(4.0, 14.0, t);
        // The iron's light through the same dust, cut by the furnace and the columns.
        vec3 w = (uLC[0] * lineFlux(0, p, q) + uLC[1] * lineFlux(1, p, q)) * lit1(uSM0, uSP[0], p, 0.3);
        w += (uLC[2] * lineFlux(2, p, q) + uLC[3] * lineFlux(3, p, q)) * lit1(uSM1, uSP[1], p, 0.3);
        w += uLC[4] * lineFlux(4, p, q) + uLC[5] * lineFlux(5, p, q);
        w += uLC[6] * lineFlux(6, p, q) * lit1(uSM2, uSP[2], p, 0.3) + uLC[7] * lineFlux(7, p, q) * lit1(uSM3, uSP[3], p, 0.3);
        warm += w * dust * tr;
      }
      // Forward scatter makes the shafts brighter toward the windows.
      float ph = 0.5 + 1.6 * pow(max(dot(rd, -SHAFT), 0.0), 6.0);
      vec3 ins = (uShaftC * (sh * ph + 0.024 * n) + warm * 0.09) * dt * uSigma;
      gl_FragColor = vec4(ins, len);
    }`,
};
// Lays the haze over the scene: sixteen taps, weighed by how near their depths are.
export const HAZEMIX = {
  uniforms: { tDiffuse: { value: null }, tHaze: { value: null }, tDepth: { value: null }, uProjInv: { value: null }, uSigma: { value: 0.02 }, uFar: { value: 90 } },
  vertexShader: QUAD_VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tHaze, tDepth;
    uniform mat4 uProjInv;
    uniform float uSigma, uFar;
    varying vec2 vUv;
    void main() {
      vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, texture2D(tDepth, vUv).r * 2.0 - 1.0, 1.0);
      float len = length(v.xyz / v.w);
      ivec2 sz = textureSize(tHaze, 0), b = ivec2(floor(vUv * vec2(sz) - 0.5)) - 1;
      vec4 s = vec4(0.0);
      for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
        vec4 h = texelFetch(tHaze, clamp(b + ivec2(x, y), ivec2(0), sz - 1), 0);
        s += vec4(h.rgb, 1.0) / (0.02 + abs(h.a - len) / len);
      }
      gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * exp(-uSigma * min(len, uFar)) + s.rgb / s.a, 1.0);
    }`,
};

/* ---------- fume over the scene, and the heat's shimmer ---------- */
export const FUMEMIX = {
  uniforms: {
    tDiffuse: { value: null }, tVol: { value: null }, tVolHeat: { value: null },
    uRes: { value: null }, uAmp: { value: 1 }, uBend: { value: 30 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tVol, tVolHeat;
    uniform vec2 uRes;
    uniform float uAmp, uBend;
    varying vec2 vUv;
    void main() {
      // Hot gas bends light along the gradient of its shimmer.
      vec2 px = 2.0 / uRes;
      float hx = texture2D(tVolHeat, vUv + vec2(px.x, 0.0)).g - texture2D(tVolHeat, vUv - vec2(px.x, 0.0)).g;
      float hy = texture2D(tVolHeat, vUv + vec2(0.0, px.y)).g - texture2D(tVolHeat, vUv - vec2(0.0, px.y)).g;
      vec2 off = vec2(hx, hy) * uBend * uAmp;
      off *= min(1.0, 4.0 * uAmp / max(length(off), 1e-4));
      vec2 uv = vUv + off / uRes;
      vec3 c = texture2D(tDiffuse, uv).rgb;
      vec4 g = texture2D(tVol, uv);
      gl_FragColor = vec4(c * (1.0 - g.a) + g.rgb, 1.0);
    }`,
};
