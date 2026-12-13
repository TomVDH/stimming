import { initPage, fitCanvas, whenVisible, onQuality, reduced, onReducedChange, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { bloomChain } from '../../shared/glow.js';
import { program, linked, target, free, bind, tri, onContextLoss } from '../../shared/gl.js';
import type { Prog, Target } from '../../shared/gl.js';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
let markReady: () => void = () => {};
const firstFrame = new Promise<void>(r => (markReady = r));
// The intro holds until the page, the font and the first frame are ready.
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, Promise.race([firstFrame, wait(6000)])]) });

/* ---------- bar ---------- */
const ui = initPage({ id: 'fibrelamp', bar: {
  actions: [{ verb: 'puff', key: 'Space', onDown: () => puff() }],
  quality: true,
  keys: [['drag', 'brush the fibres'], ['Space', 'puff on the spray']],
  help: [['drag', 'Brush the fibres: the tips you move change colour'], ['Space', 'Puff on the whole spray']],
} });
void ui;

let reduce = reduced();
onReducedChange(v => { reduce = v; wake(); });

/* ---------- the spray ---------- */
// The spray holds this many fibres.
const N = 560;
// Each fibre has this many nodes; node 0 sits in the ferrule.
const M = 13;
// The ferrule's radius, in metres.
const FERRULE_R = 0.016;
// The desk top, in metres under the ferrule.
const DESK_Y = -0.32;
// A brushed tip drifts back into step with this time constant, in seconds.
const RELAX_S = 2.8;
// The base turns once in this many seconds.
const SPIN_S = 150;

type Fibre = { bx: number; bz: number; len: number; seed: number };
const fibres: Fibre[] = [];
// Local positions, rest positions and velocities, 3 floats per node.
const pos = new Float32Array(N * M * 3), rest = new Float32Array(N * M * 3), vel = new Float32Array(N * M * 3);
// The rest bend at each node, for the light that leaks at a new bend.
const restBend = new Float32Array(N * M);
// The rest distance from node k - 1 to node k + 1: it resists a fold.
const restSkip = new Float32Array(N * M);
// Each fibre's phase offset on the wheel, in turns.
const shift = new Float32Array(N);
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Fibres pack the ferrule on a sunflower spiral.
for (let i = 0; i < N; i++) {
  const rb = Math.sqrt((i + 0.5) / N), a = i * 2.39996323;
  fibres.push({ bx: Math.cos(a) * rb * FERRULE_R, bz: Math.sin(a) * rb * FERRULE_R, len: 0, seed: rnd() });
}
// One minus the cosine between the two segments at node k.
function bendAt(p: Float32Array, i: number, k: number) {
  const o = (i * M + k) * 3;
  const ax = p[o] - p[o - 3], ay = p[o + 1] - p[o - 2], az = p[o + 2] - p[o - 1];
  const bx = p[o + 3] - p[o], by = p[o + 4] - p[o + 1], bz = p[o + 5] - p[o + 2];
  const d = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1;
  return 1 - (ax * bx + ay * by + az * bz) / d;
}
// The rest shape: the outer fibres splay more; each arc droops under its own weight.
function buildRest() {
  for (let i = 0; i < N; i++) {
    const f = fibres[i];
    const rb = Math.hypot(f.bx, f.bz) / FERRULE_R;
    const az = Math.atan2(f.bz, f.bx) + (f.seed - 0.5) * 0.5;
    const tilt = 0.08 + 1.18 * Math.pow(rb, 0.85) + (rnd() - 0.5) * 0.16;
    f.len = 0.6 + 0.16 * rnd() - 0.1 * tilt;
    const seg = f.len / (M - 1), ca = Math.cos(az), sa = Math.sin(az);
    let r = 0, y = 0;
    for (let k = 0; k < M; k++) {
      const o = (i * M + k) * 3, s = k / (M - 1);
      rest[o] = f.bx + r * ca; rest[o + 1] = y; rest[o + 2] = f.bz + r * sa;
      const a = tilt * (0.3 + 0.85 * s) + 0.6 * Math.pow(tilt, 1.6) * s * s;
      r += Math.sin(a) * seg; y += Math.cos(a) * seg;
      // The far ends never reach the desk.
      if (y < DESK_Y + 0.08) y = DESK_Y + 0.08;
    }
  }
  pos.set(rest);
  vel.fill(0);
  for (let i = 0; i < N; i++) for (let k = 1; k < M - 1; k++) {
    restBend[i * M + k] = bendAt(rest, i, k);
    const a = (i * M + k - 1) * 3, b = a + 6;
    restSkip[i * M + k] = Math.hypot(rest[b] - rest[a], rest[b + 1] - rest[a + 1], rest[b + 2] - rest[a + 2]);
  }
}
buildRest();

/* ---------- the wheel ---------- */
// The gel wheel under the bundle: five panes in thin dark frames, as linear light.
const PANES: [number, number, number][] = [[1.0, 0.09, 0.2], [1.0, 0.5, 0.06], [0.16, 1.0, 0.32], [0.1, 0.42, 1.0], [0.62, 0.16, 1.0]];
// The wheel's centre sits off the bundle, so a pane edge sweeps across it.
const WHEEL_CX = 0.034;
// The wheel turns once in this many seconds.
const WHEEL_S = 44;
let wheelTurn = 0.05;
function wheelAt(x: number, z: number, extra: number, out: Float32Array, at: number) {
  const ang = Math.atan2(z, x - WHEEL_CX) / (Math.PI * 2) + wheelTurn + extra;
  const u = ((ang % 1) + 1) % 1 * PANES.length;
  const i = Math.floor(u), f = u - i;
  // A pane edge blurs over a small share, with a dim frame in it.
  const e = Math.min(1, Math.max(0, (f - 0.86) / 0.14));
  const k = e * e * (3 - 2 * e);
  const frame = 1 - 0.55 * Math.exp(-Math.pow((f - 0.93) / 0.03, 2));
  const a = PANES[i], b = PANES[(i + 1) % PANES.length];
  out[at] = (a[0] + (b[0] - a[0]) * k) * frame;
  out[at + 1] = (a[1] + (b[1] - a[1]) * k) * frame;
  out[at + 2] = (a[2] + (b[2] - a[2]) * k) * frame;
}

/* ---------- camera ---------- */
const CAM = [0, 0.2, 2.35], LOOK = [0, 0.2, 0];
function norm(v: number[]) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
const F = norm([LOOK[0] - CAM[0], LOOK[1] - CAM[1], LOOK[2] - CAM[2]]);
const R = norm([-F[2], 0, F[0]]);
const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
// The camera's distance to the lamp's axis.
const DIST = Math.hypot(LOOK[0] - CAM[0], LOOK[1] - CAM[1], LOOK[2] - CAM[2]);
// The focus plane passes through the middle of the spray.
const FOCUS_Z = (0 - CAM[0]) * F[0] + (0.32 - CAM[1]) * F[1] + (0 - CAM[2]) * F[2];
// The lens aperture radius, in metres: near and far tips blur into discs.
const APERTURE = 0.03;
let W = 1, H = 1, dpr = 1, fpx = 1, cx = 0, cy = 0;
function fitView() {
  const r = canvas.getBoundingClientRect();
  W = r.width; H = r.height;
  dpr = canvas.width / Math.max(1, W);
  // The frame holds 0.62 m above and below the look point, or 0.52 m each side.
  fpx = Math.min((canvas.height * 0.5) / 0.62, (canvas.width * 0.5) / 0.52) * DIST;
  cx = canvas.width / 2; cy = canvas.height * 0.5;
}
let yaw = 0;
// A local point to device pixels and depth; writes x, y, z.
const proj = new Float32Array(3);
function project(x: number, y: number, z: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const wx = x * c - z * s, wz = x * s + z * c;
  const dx = wx - CAM[0], dy = y - CAM[1], dz = wz - CAM[2];
  const vx = dx * R[0] + dy * R[1] + dz * R[2];
  const vy = dx * U[0] + dy * U[1] + dz * U[2];
  const vz = dx * F[0] + dy * F[1] + dz * F[2];
  proj[0] = cx + (vx * fpx) / vz;
  proj[1] = cy - (vy * fpx) / vz;
  proj[2] = vz;
}

/* ---------- WebGL2 ---------- */
const stage = document.getElementById('stage') as HTMLElement;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null;
const fail = (): never => {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  markReady();
  throw new Error('no webgl2');
};
if (!gl || !gl.getExtension('EXT_color_buffer_float')) fail();
const G = gl as WebGL2RenderingContext;

const VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

// Fibres as thin ribbons that face the camera; a soft edge keeps them smooth.
const RIB_VS = `#version 300 es
in vec2 aPos; in vec4 aCol; in float aAcross;
uniform vec2 uRes;
out vec4 vCol; out float vAcross;
void main() { vCol = aCol; vAcross = aAcross; gl_Position = vec4(aPos / uRes * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); }`;
const RIB_FS = `#version 300 es
precision highp float;
in vec4 vCol; in float vAcross; out vec4 o;
void main() { float k = 1.0 - abs(vAcross); o = vec4(vCol.rgb * vCol.a * k * k, 1.0); }`;

// Tips as lens discs: a hot core in focus, a flat disc with a bright rim out of it.
const TIP_VS = `#version 300 es
in vec2 aPos; in vec4 aCol; in vec2 aSize;
uniform vec2 uRes;
out vec4 vCol; out vec2 vSize; out float vOuter;
void main() {
  vCol = aCol; vSize = aSize;
  vOuter = aSize.x * 2.6 + 3.0;
  gl_PointSize = vOuter * 2.0;
  gl_Position = vec4(aPos / uRes * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;
const TIP_FS = `#version 300 es
precision highp float;
in vec4 vCol; in vec2 vSize; in float vOuter; out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0 * vOuter;
  float r = vSize.x, sharp = vSize.y;
  float core = exp(-d * d / (r * r) * 1.6) * 1.8;
  float disc = smoothstep(r + 0.9, r - 0.9, d) * (0.8 + 0.4 * smoothstep(r * 0.55, r, d));
  float halo = exp(-d * d / (r * r) * 0.18) * 0.12;
  o = vec4(vCol.rgb * vCol.a * (mix(disc, core, sharp) + halo), 1.0);
}`;

// The room, the base, the desk and its reflection; then bloom, tone and grain.
const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloom;
uniform vec2 uRes, uCenter;
uniform float uFpx, uTime, uYaw, uDeskY;
uniform vec3 uCam, uR, uU, uF, uLamp, uLampHot;
float dot2(vec2 v) { return dot(v, v); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Iq's capped cone and capped cylinder.
float sdCone(vec3 p, float h, float r1, float r2) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(r2, h), k2 = vec2(r2 - r1, 2.0 * h);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? r1 : r2), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot2(k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot2(ca), dot2(cb)));
}
float sdCyl(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
// The base: a plinth, a frosted cone with glitter, a chrome collar.
vec2 map(vec3 p) {
  float plinth = sdCyl(p - vec3(0.0, uDeskY + 0.007, 0.0), 0.007, 0.128) - 0.002;
  float cone = sdCone(p - vec3(0.0, uDeskY + 0.152, 0.0), 0.138, 0.118, 0.036) - 0.003;
  float collar = sdCyl(p - vec3(0.0, -0.02, 0.0), 0.024, 0.026) - 0.0015;
  vec2 h = vec2(plinth, 1.0);
  if (cone < h.x) h = vec2(cone, 2.0);
  if (collar < h.x) h = vec2(collar, 3.0);
  return h;
}
vec3 nrm(vec3 p) {
  vec2 e = vec2(0.0008, 0.0);
  return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x));
}
// A ray against the base's bounding cylinder, then a short march.
vec2 trace(vec3 ro, vec3 rd) {
  vec2 oc = ro.xz; float b = dot(oc, rd.xz), a = dot(rd.xz, rd.xz), c = dot(oc, oc) - 0.135 * 0.135;
  float disc = b * b - a * c;
  if (disc < 0.0 || a < 1e-6) return vec2(-1.0);
  float t = max((-b - sqrt(disc)) / a, 0.0), t1 = (-b + sqrt(disc)) / a;
  for (int i = 0; i < 40; i++) {
    if (t > t1) break;
    vec3 p = ro + rd * t;
    vec2 h = map(p);
    if (h.x < 0.0004) return vec2(t, h.y);
    t += max(h.x, 0.0006);
  }
  return vec2(-1.0);
}
// The lamp lights the room from the middle of the spray.
const vec3 LAMP_AT = vec3(0.0, 0.28, 0.0);
vec3 lampLight(vec3 p, vec3 n) {
  vec3 l = LAMP_AT - p; float d2 = dot(l, l);
  return uLamp * max(dot(n, l * inversesqrt(d2)), 0.0) * 0.05 / (d2 + 0.02);
}
// The dark room seen in chrome: the spray glows overhead.
vec3 envAt(vec3 d) { return uLamp * (0.9 * smoothstep(0.1, 0.7, d.y)) + uLampHot * 2.0 * pow(max(d.y, 0.0), 12.0) + vec3(0.002); }
vec3 shadeBase(vec3 p, vec3 rd, float id) {
  vec3 n = nrm(p);
  float fres = pow(1.0 - max(dot(-rd, n), 0.0), 4.0);
  if (id > 2.5) {
    // Chrome: the room reflected, a little rough.
    return envAt(reflect(rd, n)) * 0.85 + vec3(0.01);
  }
  if (id > 1.5) {
    // Frosted acrylic, lit from inside by the wheel; brightest under the collar.
    float up = clamp((p.y - uDeskY) / 0.29, 0.0, 1.0);
    vec3 c = vec3(0.004, 0.004, 0.006) + uLampHot * (0.04 + 0.5 * pow(up, 5.0));
    // Glitter flakes: each catches the light at its own angle.
    vec3 q = vec3((atan(p.z, p.x) + uYaw) * 0.12, p.y, length(p.xz)) * 260.0;
    vec3 cell = floor(q);
    float h = hash3(cell);
    float tw = pow(max(sin(uTime * (0.7 + 1.6 * h) + h * 40.0), 0.0), 18.0);
    float flake = step(0.86, h) * smoothstep(0.5, 0.15, length(fract(q.xy) - 0.5));
    c += mix(uLampHot, vec3(1.0), 0.25) * flake * (0.08 + 2.4 * tw) * (0.25 + up);
    c += envAt(reflect(rd, n)) * fres * 0.35;
    return c;
  }
  // The plinth: dark satin, lit from above.
  return vec3(0.006) + lampLight(p, n) * 0.6 + envAt(reflect(rd, n)) * fres * 0.2;
}
vec2 toScreen(vec3 w) {
  vec3 d = w - uCam;
  float z = dot(d, uF);
  return vec2(uCenter.x + dot(d, uR) * uFpx / z, uCenter.y - dot(d, uU) * uFpx / z);
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec3 rd = normalize(uF + uR * (px.x - uCenter.x) / uFpx - uU * (px.y - uCenter.y) / uFpx);
  vec3 ro = uCam;
  vec3 col;
  vec2 hit = trace(ro, rd);
  float tDesk = rd.y < 0.0 ? (uDeskY - ro.y) / rd.y : 1e9;
  float tWall = (-1.6 - ro.z) / rd.z;
  if (hit.x > 0.0 && hit.x < tDesk) {
    col = shadeBase(ro + rd * hit.x, rd, hit.y);
  } else if (tDesk < tWall) {
    vec3 p = ro + rd * tDesk;
    vec3 n = vec3(0.0, 1.0, 0.0);
    // A dark lacquered desk, with a faint grain.
    float grain = 0.8 + 0.2 * hash2(floor(vec2(p.x * 900.0, p.z * 40.0)));
    col = vec3(0.012, 0.010, 0.009) * grain * 0.3 + lampLight(p, n) * vec3(0.5, 0.45, 0.4) * grain;
    // The base's soft contact shadow.
    col *= mix(0.25, 1.0, smoothstep(0.12, 0.3, length(p.xz)));
    // The reflection: the spray seen in the desk, blurring with distance.
    vec3 r = reflect(rd, n);
    float fres = 0.04 + 0.96 * pow(1.0 - max(-rd.y, 0.0), 5.0);
    vec2 bh = trace(p + r * 0.001, r);
    vec3 refl;
    if (bh.x > 0.0) refl = shadeBase(p + r * bh.x, r, bh.y);
    else {
      vec3 nf = normalize(vec3(uF.x, 0.0, uF.z));
      float t = dot(-p, nf) / dot(r, nf);
      vec2 s = toScreen(p + r * max(t, 0.0)) / uRes;
      s.y = 1.0 - s.y;
      float gap = clamp(length(p.xz) * 1.5, 0.0, 1.0);
      refl = (texture(uScene, s).rgb * (1.0 - gap * 0.7) + texture(uBloom, s).rgb * (0.6 + gap)) * step(0.0, s.y) * step(s.y, 1.0);
    }
    col += refl * fres * 0.55;
  } else {
    // The far wall, washed by the lamp.
    vec3 p = ro + rd * tWall;
    col = vec3(0.004, 0.004, 0.005) + lampLight(p, vec3(0.0, 0.0, 1.0)) * 0.7;
  }
  col += texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * 0.42;
  // Filmic tone: the fitted ACES curve.
  col *= 1.25;
  col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  // A soft vignette, as a lens gives.
  vec2 v = vUv - 0.5;
  col *= 1.0 - 0.7 * dot(v, v);
  col = pow(col, vec3(1.0 / 2.2));
  // Fine grain hides banding in the dark.
  col += (hash2(px + fract(uTime) * 91.0) - 0.5) / 255.0 * 1.5;
  o = vec4(col, 1.0);
}`;

let P: { rib: Prog; tip: Prog; final: Prog } | null = null;
let scene: Target | null = null;
let bloom: ReturnType<typeof bloomChain> | null = null;
const vao = G.createVertexArray();
const ribVao = G.createVertexArray(), tipVao = G.createVertexArray();
const ribBuf = G.createBuffer(), ribIdx = G.createBuffer(), tipBuf = G.createBuffer();
// Each segment draws as this many pieces of a smooth curve.
const SUB = 3;
const PTS = (M - 1) * SUB + 1;
const SEGS = N * (PTS - 1);
// Ribbon vertex: x, y, r, g, b, intensity, across.
const RIB_STRIDE = 7;
const ribData = new Float32Array(SEGS * 4 * RIB_STRIDE);
// Tip vertex: x, y, r, g, b, intensity, radius, sharpness.
const TIP_STRIDE = 8;
const tipData = new Float32Array((N + 1) * TIP_STRIDE);
// Device-pixel positions and depths of every node, from the last frame.
const scr = new Float32Array(N * M * 3);
function setupVaos(p: Prog, q: Prog) {
  G.bindVertexArray(ribVao);
  G.bindBuffer(G.ARRAY_BUFFER, ribBuf);
  const s = RIB_STRIDE * 4;
  const a0 = G.getAttribLocation(p.p, 'aPos'), a1 = G.getAttribLocation(p.p, 'aCol'), a2 = G.getAttribLocation(p.p, 'aAcross');
  G.enableVertexAttribArray(a0); G.vertexAttribPointer(a0, 2, G.FLOAT, false, s, 0);
  G.enableVertexAttribArray(a1); G.vertexAttribPointer(a1, 4, G.FLOAT, false, s, 8);
  G.enableVertexAttribArray(a2); G.vertexAttribPointer(a2, 1, G.FLOAT, false, s, 24);
  const idx = new Uint32Array(SEGS * 6);
  for (let j = 0; j < SEGS; j++) idx.set([j * 4, j * 4 + 1, j * 4 + 2, j * 4 + 2, j * 4 + 1, j * 4 + 3], j * 6);
  G.bindBuffer(G.ELEMENT_ARRAY_BUFFER, ribIdx);
  G.bufferData(G.ELEMENT_ARRAY_BUFFER, idx, G.STATIC_DRAW);
  G.bindVertexArray(tipVao);
  G.bindBuffer(G.ARRAY_BUFFER, tipBuf);
  const t = TIP_STRIDE * 4;
  const b0 = G.getAttribLocation(q.p, 'aPos'), b1 = G.getAttribLocation(q.p, 'aCol'), b2 = G.getAttribLocation(q.p, 'aSize');
  G.enableVertexAttribArray(b0); G.vertexAttribPointer(b0, 2, G.FLOAT, false, t, 0);
  G.enableVertexAttribArray(b1); G.vertexAttribPointer(b1, 4, G.FLOAT, false, t, 8);
  G.enableVertexAttribArray(b2); G.vertexAttribPointer(b2, 2, G.FLOAT, false, t, 24);
  G.bindVertexArray(null);
}

/* ---------- input ---------- */
type Brush = { x: number; y: number; lx: number; ly: number; down: boolean; moved: boolean; sx: number; sy: number };
const brush: Brush = { x: 0, y: 0, lx: 0, ly: 0, down: false, moved: false, sx: 0, sy: 0 };
let lastInput = performance.now();
// Pointer positions arrive in CSS pixels; the sim works in device pixels.
function at(e: PointerEvent): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr];
}
canvas.addEventListener('pointerdown', e => {
  // Capture fails for a pointer the browser no longer tracks; the brush still works.
  try { canvas.setPointerCapture(e.pointerId); } catch { /* no capture */ }
  [brush.x, brush.y] = at(e);
  brush.sx = brush.x; brush.sy = brush.y;
  brush.lx = brush.x; brush.ly = brush.y;
  brush.down = true; brush.moved = false;
  canvas.style.cursor = 'grabbing';
  lastInput = performance.now();
  wake();
});
canvas.addEventListener('pointermove', e => {
  if (!brush.down) return;
  const [x, y] = at(e);
  if (!brush.moved && Math.hypot(x - brush.sx, y - brush.sy) < 8 * dpr) return;
  brush.moved = true;
  brush.x = x; brush.y = y;
  lastInput = performance.now();
  wake();
});
const end = () => { brush.down = false; canvas.style.cursor = ''; };
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('lostpointercapture', end);

let energy = 1, stroke = 0;
// A puff blows the whole spray sideways and kicks every tip off step a little.
function puff() {
  const dir = Math.random() < 0.5 ? -1 : 1;
  const c = Math.cos(-yaw), s = Math.sin(-yaw);
  for (let i = 0; i < N; i++) {
    for (let k = 1; k < M; k++) {
      const o = (i * M + k) * 3, w = Math.pow(k / (M - 1), 1.5);
      const gx = dir * (1.1 + 0.6 * rnd()) * w, gz = (rnd() - 0.5) * 0.8 * w;
      vel[o] += gx * c - gz * s; vel[o + 2] += gx * s + gz * c;
      vel[o + 1] += (rnd() - 0.3) * 0.3 * w;
    }
    shift[i] += 0.06 + 0.08 * rnd();
  }
  stroke += 2;
  lastInput = performance.now();
  wake();
}

/* ---------- step ---------- */
// Spring stiffness toward the rest shape at the root; it eases toward the tip.
const STIFF = 34, DAMP = 2.6;
// The finger's radius, in CSS pixels.
const FINGER_R = 13;
// A node this far from rest slips off the finger, in metres.
const SLIP_M = 0.06;
// Positions before this hop; velocity comes from how far a node really moved.
const prev = new Float32Array(N * M * 3);
// The fastest a node may move, in metres per second.
const VMAX = 1.0;
// Springs move the nodes; the finger and the constraints then fix them.
function integrate(dt: number) {
  prev.set(pos);
  for (let i = 0; i < N; i++) {
    for (let k = 1; k < M; k++) {
      const o = (i * M + k) * 3, s = k / (M - 1);
      const kk = STIFF * (1.7 - 1.2 * s);
      vel[o] += ((rest[o] - pos[o]) * kk - vel[o] * DAMP) * dt;
      vel[o + 1] += ((rest[o + 1] - pos[o + 1]) * kk - vel[o + 1] * DAMP) * dt;
      vel[o + 2] += ((rest[o + 2] - pos[o + 2]) * kk - vel[o + 2] * DAMP) * dt;
      pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
    }
  }
}
// The constraints hold, then each velocity is read back from the move.
function settle(dt: number) {
  energy = 0;
  for (let i = 0; i < N; i++) {
    smooth(i, fibres[i].len / (M - 1));
    for (let k = 1; k < M; k++) {
      const o = (i * M + k) * 3;
      let vx = (pos[o] - prev[o]) / dt, vy = (pos[o + 1] - prev[o + 1]) / dt, vz = (pos[o + 2] - prev[o + 2]) / dt;
      const v = Math.hypot(vx, vy, vz);
      if (v > VMAX) { vx *= VMAX / v; vy *= VMAX / v; vz *= VMAX / v; }
      vel[o] = vx; vel[o + 1] = vy; vel[o + 2] = vz;
      energy += vx * vx + vy * vy + vz * vz;
    }
    shift[i] *= Math.exp(-dt / RELAX_S);
    energy += shift[i] * shift[i] * 0.4;
  }
}
// Bending stiffness: each node pair two apart holds its rest span.
// A fibre then curves smoothly; it never folds at one node.
const BEND_K = 0.5;
// One distance constraint; the root never moves, other ends share the fix.
function hold(a: number, b: number, len: number, k: number, rootA: boolean) {
  const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
  const d = Math.hypot(dx, dy, dz) || 1;
  const e = ((d - len) / d) * k;
  const wa = rootA ? 0 : 0.5, wb = rootA ? 1 : 0.5;
  pos[a] += dx * e * wa; pos[a + 1] += dy * e * wa; pos[a + 2] += dz * e * wa;
  pos[b] -= dx * e * wb; pos[b + 1] -= dy * e * wb; pos[b + 2] -= dz * e * wb;
}
// Segment lengths hold firm; the bend span holds softer.
function smooth(i: number, seg: number) {
  const base = i * M;
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 1; k < M; k++) hold((base + k - 1) * 3, (base + k) * 3, seg, 1, k === 1);
    for (let k = 1; k < M - 1; k++) hold((base + k - 1) * 3, (base + k + 1) * 3, restSkip[base + k], BEND_K, k === 1);
  }
  // The fibres never sink into the desk.
  for (let k = 1; k < M; k++) { const o = (base + k) * 3 + 1; if (pos[o] < DESK_Y + 0.02) pos[o] = DESK_Y + 0.02; }
}

/* ---------- the finger ---------- */
// The finger is a solid rod along the view ray; fibres part round it.
const fsx = new Float32Array(M), fsy = new Float32Array(M), fsz = new Float32Array(M);
function collide(fx: number, fy: number, mx: number, my: number, dt: number) {
  const rf = FINGER_R * dpr, rf2 = rf * rf;
  const c = Math.cos(-yaw), sn = Math.sin(-yaw);
  for (let i = 0; i < N; i++) {
    // A cheap reject on last frame's screen box of the fibre.
    let near = false;
    for (let k = 1; k < M; k += 2) {
      const o = (i * M + k) * 3;
      if (Math.abs(scr[o] - fx) < rf * 4 && Math.abs(scr[o + 1] - fy) < rf * 4) { near = true; break; }
    }
    if (!near) continue;
    for (let k = 0; k < M; k++) {
      const o = (i * M + k) * 3;
      project(pos[o], pos[o + 1], pos[o + 2]);
      fsx[k] = proj[0]; fsy[k] = proj[1]; fsz[k] = proj[2];
    }
    let pushed = 0;
    for (let k = 1; k < M; k++) {
      // The nearest point on the segment to the finger, on screen.
      const ax = fsx[k - 1], ay = fsy[k - 1], bx = fsx[k], by = fsy[k];
      const ux = bx - ax, uy = by - ay, uu = ux * ux + uy * uy || 1;
      const t = Math.min(1, Math.max(0, ((fx - ax) * ux + (fy - ay) * uy) / uu));
      let dx = ax + ux * t - fx, dy = ay + uy * t - fy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rf2) continue;
      let d = Math.sqrt(d2);
      // A fibre dead on the finger goes to the side the finger leaves.
      if (d < 1e-3) { const still = mx === 0 && my === 0; dx = still ? 1 : -my; dy = still ? 0 : mx; d = Math.hypot(dx, dy); }
      const push = rf - d, nx = dx / d, ny = dy / d;
      const z = fsz[k], kz = (push * z) / fpx;
      const wx = (nx * R[0] - ny * U[0]) * kz, wy = (nx * R[1] - ny * U[1]) * kz, wz = (nx * R[2] - ny * U[2]) * kz;
      const lx = wx * c - wz * sn, lz = wx * sn + wz * c;
      // The far node takes the push by its share; the root never moves.
      for (const [kn, w] of [[k, t], [k - 1, 1 - t]] as const) {
        if (kn === 0) continue;
        const o = (i * M + kn) * 3;
        // A fibre bent far from rest slips off the finger and springs back.
        const off = Math.hypot(pos[o] - rest[o], pos[o + 1] - rest[o + 1], pos[o + 2] - rest[o + 2]);
        const grip = w * Math.max(0, 1 - off / SLIP_M);
        pos[o] += lx * grip; pos[o + 1] += wy * grip; pos[o + 2] += lz * grip;
      }
      pushed += push / rf;
    }
    if (pushed > 0) {
      // A fibre that the finger shoves slips off step with the wheel.
      shift[i] = Math.min(0.35, shift[i] + pushed * dt * 1.5);
      stroke += pushed * 0.05;
    }
  }
}

/* ---------- draw ---------- */
const col = new Float32Array(3), lamp = new Float32Array(3), hot = new Float32Array(3);
const nodeI = new Float32Array(M);
// One fibre's curve on screen: x, y, intensity per point.
const cv = new Float32Array(PTS * 3);
function fill() {
  // Every node to the screen once per frame; the brush reads these.
  for (let n = 0; n < N * M; n++) {
    project(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
    scr[n * 3] = proj[0]; scr[n * 3 + 1] = proj[1]; scr[n * 3 + 2] = proj[2];
  }
  const hw = 0.75 * dpr + 0.6;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  let ri = 0, ti = 0;
  lamp.fill(0);
  for (let i = 0; i < N; i++) {
    const f = fibres[i];
    wheelAt(f.bx, f.bz, shift[i], col, 0);
    lamp[0] += col[0]; lamp[1] += col[1]; lamp[2] += col[2];
    // Side glow: strong at the root, a faint leak along the length, more at new bends.
    for (let k = 0; k < M; k++) {
      let g = 0.04 + 0.42 * Math.exp(-(k / (M - 1)) * 4.0);
      if (k > 0 && k < M - 1) g += Math.min(1.2, Math.max(0, bendAt(pos, i, k) - restBend[i * M + k]) * 30);
      nodeI[k] = g;
    }
    // A Catmull-Rom curve through the nodes, on screen.
    for (let k = 0; k < M - 1; k++) {
      const k0 = Math.max(0, k - 1), k3 = Math.min(M - 1, k + 2);
      const p0 = (i * M + k0) * 3, p1 = (i * M + k) * 3, p2 = p1 + 3, p3 = (i * M + k3) * 3;
      for (let j = 0; j < SUB; j++) {
        const t = j / SUB, t2 = t * t, t3 = t2 * t;
        const b0 = -0.5 * t3 + t2 - 0.5 * t, b1 = 1.5 * t3 - 2.5 * t2 + 1, b2 = -1.5 * t3 + 2 * t2 + 0.5 * t, b3 = 0.5 * t3 - 0.5 * t2;
        const q = (k * SUB + j) * 3;
        cv[q] = b0 * scr[p0] + b1 * scr[p1] + b2 * scr[p2] + b3 * scr[p3];
        cv[q + 1] = b0 * scr[p0 + 1] + b1 * scr[p1 + 1] + b2 * scr[p2 + 1] + b3 * scr[p3 + 1];
        cv[q + 2] = nodeI[k] + (nodeI[k + 1] - nodeI[k]) * t;
      }
    }
    const lastN = (i * M + M - 1) * 3, lq = (PTS - 1) * 3;
    cv[lq] = scr[lastN]; cv[lq + 1] = scr[lastN + 1]; cv[lq + 2] = nodeI[M - 1];
    // Each point takes a normal from its neighbours, so the strip has no gaps.
    let pnx = 0, pny = 0;
    for (let j = 0; j < PTS; j++) {
      const a = Math.max(0, j - 1) * 3, b = Math.min(PTS - 1, j + 1) * 3;
      let dx = cv[b] - cv[a], dy = cv[b + 1] - cv[a + 1];
      const l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l;
      const nx = -dy * hw, ny = dx * hw;
      if (j > 0) {
        const q = (j - 1) * 3, r = j * 3;
        ribData.set([
          cv[q] + pnx, cv[q + 1] + pny, col[0], col[1], col[2], cv[q + 2], -1,
          cv[q] - pnx, cv[q + 1] - pny, col[0], col[1], col[2], cv[q + 2], 1,
          cv[r] + nx, cv[r + 1] + ny, col[0], col[1], col[2], cv[r + 2], -1,
          cv[r] - nx, cv[r + 1] - ny, col[0], col[1], col[2], cv[r + 2], 1,
        ], ri);
        ri += 4 * RIB_STRIDE;
      }
      pnx = nx; pny = ny;
    }
    // The cut end throws its light forward: a tip that faces the lens burns brightest.
    const o = (i * M + M - 1) * 3, q = o - 3;
    const tx = pos[o] - pos[q], ty = pos[o + 1] - pos[q + 1], tz = pos[o + 2] - pos[q + 2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    const dwx = (tx * c - tz * s) / tl, dwy = ty / tl, dwz = (tx * s + tz * c) / tl;
    const px = pos[o] * c - pos[o + 2] * s, pz = pos[o] * s + pos[o + 2] * c;
    const vx = CAM[0] - px, vy = CAM[1] - pos[o + 1], vz = CAM[2] - pz, vl = Math.hypot(vx, vy, vz);
    const face = Math.max(0, (dwx * vx + dwy * vy + dwz * vz) / vl);
    const z = scr[o + 2];
    // The circle of confusion grows away from the focus plane.
    const coc = (APERTURE * Math.abs(z - FOCUS_Z) / z) * fpx / FOCUS_Z;
    const core = 1.5 * dpr * (FOCUS_Z / z);
    const rad = Math.max(core, coc);
    const sharp = Math.min(1, core / Math.max(rad, 1e-3));
    // A disc spreads the same light over more area.
    const spread = (core * core) / (rad * rad);
    const I = (0.5 + 2.6 * Math.pow(face, 3) + 0.4 * f.seed) * (0.35 + 0.65 * spread);
    tipData.set([scr[o], scr[o + 1], col[0], col[1], col[2], I, rad, sharp], ti);
    ti += TIP_STRIDE;
  }
  lamp[0] /= N; lamp[1] /= N; lamp[2] /= N;
  wheelAt(0, 0, 0, hot, 0);
  // The ferrule mouth: a hot spot where every fibre takes its light.
  project(0, 0.004, 0);
  tipData.set([proj[0], proj[1], hot[0], hot[1], hot[2], 0.9, 7 * dpr, 1], ti);
}
function render() {
  if (!P || !scene || !bloom) return;
  fill();
  const w = canvas.width, h = canvas.height;
  G.bindFramebuffer(G.FRAMEBUFFER, scene.fb);
  G.viewport(0, 0, w, h);
  G.clearColor(0, 0, 0, 1);
  G.clear(G.COLOR_BUFFER_BIT);
  G.enable(G.BLEND);
  G.blendFunc(G.ONE, G.ONE);
  G.useProgram(P.rib.p);
  G.uniform2f(P.rib.u.uRes, w, h);
  G.bindVertexArray(ribVao);
  G.bindBuffer(G.ARRAY_BUFFER, ribBuf);
  G.bufferData(G.ARRAY_BUFFER, ribData, G.DYNAMIC_DRAW);
  G.drawElements(G.TRIANGLES, SEGS * 6, G.UNSIGNED_INT, 0);
  G.useProgram(P.tip.p);
  G.uniform2f(P.tip.u.uRes, w, h);
  G.bindVertexArray(tipVao);
  G.bindBuffer(G.ARRAY_BUFFER, tipBuf);
  G.bufferData(G.ARRAY_BUFFER, tipData, G.DYNAMIC_DRAW);
  G.drawArrays(G.POINTS, 0, N + 1);
  G.disable(G.BLEND);
  G.bindVertexArray(null);
  const bt = bloom.render(scene.tex, w, h, { threshold: 0.45, knee: 0.5, levels: 6, falloff: 0.25 });
  const p = P.final;
  G.useProgram(p.p);
  G.bindVertexArray(vao);
  G.uniform2f(p.u.uRes, w, h);
  G.uniform2f(p.u.uCenter, cx, cy);
  G.uniform1f(p.u.uFpx, fpx);
  G.uniform1f(p.u.uTime, (performance.now() / 1000) % 1000);
  G.uniform1f(p.u.uYaw, yaw);
  G.uniform1f(p.u.uDeskY, DESK_Y);
  G.uniform3f(p.u.uCam, CAM[0], CAM[1], CAM[2]);
  G.uniform3f(p.u.uR, R[0], R[1], R[2]);
  G.uniform3f(p.u.uU, U[0], U[1], U[2]);
  G.uniform3f(p.u.uF, F[0], F[1], F[2]);
  G.uniform3f(p.u.uLamp, lamp[0], lamp[1], lamp[2]);
  G.uniform3f(p.u.uLampHot, hot[0], hot[1], hot[2]);
  bind(G, p, 'uScene', 0, scene);
  G.activeTexture(G.TEXTURE1);
  G.bindTexture(G.TEXTURE_2D, bt);
  G.uniform1i(p.u.uBloom, 1);
  tri(G, null, vao);
}

/* ---------- sound ---------- */
// The hiss of fibres brushing past each other: band-passed noise, muted by default.
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2000 });
let hiss: { g: GainNode; f: BiquadFilterNode } | null = null;
function soundStep() {
  const ac = kit.live();
  if (!ac || !kit.out || !kit.noise) { stroke = 0; return; }
  if (!hiss) {
    const src = ac.createBufferSource();
    src.buffer = kit.noise; src.loop = true;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 2400;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(hp).connect(f).connect(g).connect(kit.out);
    src.start();
    hiss = { g, f };
  }
  const amt = Math.min(1, stroke);
  hiss.g.gain.setTargetAtTime(amt * 0.22, ac.currentTime, 0.05);
  hiss.f.frequency.setTargetAtTime(4200 + 2600 * amt, ac.currentTime, 0.08);
  stroke *= 0.82;
  if (amt < 0.002) kit.rest(() => !brush.down && stroke < 0.002);
}

/* ---------- loop ---------- */
let raf = 0, slow = 0, last = 0, visible = true, ready = false;
// Drifting redraws at 30 fps; the wheel and the base move slowly.
const DRIFT_MS = 33;
// The lamp sleeps 60 s after the last input; the wheel eases to a stop over 2 s.
const SLEEP_S = 60, EASE_S = 2;
const idleS = () => (performance.now() - lastInput) / 1000;
const lively = () => brush.down || energy > 2e-5;
function frameFn(now: number) {
  raf = 0;
  let live = false, turning = false;
  try {
    const dt = last ? Math.min(1 / 20, (now - last) / 1000) : 1 / 60;
    last = now;
    const idle = idleS();
    // Reduced motion holds the wheel and the base still.
    const turn = reduce ? 0 : Math.min(1, Math.max(0, (SLEEP_S + EASE_S - idle) / EASE_S));
    wheelTurn += (dt / WHEEL_S) * turn;
    yaw += ((dt / SPIN_S) * Math.PI * 2) * turn;
    // The finger sweeps from last frame's point to this one in small hops.
    const mx = brush.x - brush.lx, my = brush.y - brush.ly;
    const hop = Math.hypot(mx, my) / (FINGER_R * dpr * 0.4);
    const n = brush.down ? Math.min(16, Math.max(3, Math.ceil(hop))) : 3;
    for (let j = 0; j < n; j++) {
      integrate(dt / n);
      if (brush.down) collide(brush.lx + mx * (j + 1) / n, brush.ly + my * (j + 1) / n, mx, my, dt / n);
      settle(dt / n);
    }
    brush.lx = brush.x; brush.ly = brush.y;
    live = lively();
    turning = turn > 0;
    render();
    if (live) climb(dt);
    soundStep();
  } finally {
    schedule(live, turning);
  }
}
function schedule(live: boolean, turning: boolean) {
  if (!visible || !ready || raf || slow) return;
  if (live) raf = requestAnimationFrame(frameFn);
  else if (turning) slow = window.setTimeout(() => { slow = 0; raf = requestAnimationFrame(frameFn); }, DRIFT_MS);
  else last = 0;
}
function wake() {
  if (slow) { clearTimeout(slow); slow = 0; }
  if (visible && ready && !raf) raf = requestAnimationFrame(frameFn);
}
function sleep() {
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  if (slow) { clearTimeout(slow); slow = 0; }
  last = 0;
}

/* ---------- size ---------- */
// GPU safety: start small, raise the size only after clean frames.
const RUNGS = [{ budget: 0.45e6, maxDpr: 1 }, { budget: 1.2e6, maxDpr: 1.5 }, { budget: 2.4e6, maxDpr: 2 }];
let rung = 0, clean = 0;
// Each 60 frames under 1/40 s steps the size up one rung.
function climb(dt: number) {
  if (rung >= RUNGS.length - 1) return;
  clean = dt < 1 / 40 ? clean + 1 : 0;
  if (clean < 60) return;
  clean = 0; rung++;
  resize();
}
function resize() {
  fitCanvas(canvas, RUNGS[rung]);
  fitView();
  if (scene && (scene.w !== canvas.width || scene.h !== canvas.height)) { free(G, scene); scene = null; }
  if (!scene) scene = target(G, canvas.width, canvas.height);
  if (ready) render();
}

/* ---------- start ---------- */
async function boot() {
  P = await linked(G, { rib: program(G, RIB_VS, RIB_FS), tip: program(G, TIP_VS, TIP_FS), final: program(G, VS, FINAL_FS) }) as { rib: Prog; tip: Prog; final: Prog };
  setupVaos(P.rib, P.tip);
  bloom = bloomChain(G, { max: 6 });
  new ResizeObserver(() => resize()).observe(stage);
  onQuality(() => resize());
  resize();
  ready = true;
  render();
  markReady();
  wake();
  requestAnimationFrame(() => canvas.classList.add('on'));
  whenVisible(stage, v => {
    visible = v;
    if (v) wake();
    else sleep();
  });
}
// A lost context stops the toy; it never retries by itself.
onContextLoss(canvas, {
  lost: () => { ready = false; sleep(); (stage.querySelector('.fail') as HTMLElement).hidden = false; },
  restored: () => {},
});
boot().catch(err => { console.error(err); fail(); });
