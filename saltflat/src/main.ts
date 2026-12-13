import { initPage, fitCanvas, whenVisible, onQuality, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { SKY } from '../../shared/sky.js';
import { WATER } from '../../shared/water.js';
import { HOURS, dayAt } from '../../shared/daytime.js';
import { program, linked, target, bind, tri, onContextLoss } from '../../shared/gl.js';
import type { Prog, Target } from '../../shared/gl.js';

type Drop = { x: number; z: number; s: number };

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
let markReady: () => void = () => {};
const firstFrame = new Promise<void>(r => (markReady = r));
// The intro holds until the page, the font and the first frame are ready.
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, Promise.race([firstFrame, wait(6000)])]) });


/* ---------- bar ---------- */
const ui = initPage({ id: 'saltflat', bar: {
  quality: true,
  keys: [['drag', 'ripple the water'], ['click', 'drop a ring']],
  help: [['drag', 'Ripple the water'], ['click', 'Drop a ring']],
} });
void ui;

/* ---------- world ---------- */
// The eye stands 1.6 m above the water.
const EYE = 1.6;
// The ripple sim covers a 32 m square in front of the eye.
const SIM_N = 384, SIM_X0 = -16, SIM_Z0 = -34, SIM_SIZE = 32;
// The vertical half field of view, as a tangent.
const TAN_Y = Math.tan((25 * Math.PI) / 180);
// The horizon's height on the frame, 0 at the foot.
const horizonY = (w: number, h: number) => (w > h ? 0.46 : 0.5);
// ?hour=N starts the clock at that hour, for checks.
const startHour = Number(new URLSearchParams(location.search).get('hour'));
let hour: number = Number.isFinite(startHour) && startHour > 0 ? startHour : HOURS.golden;
let reduce = reduced();
onReducedChange(v => { reduce = v; wake(); });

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

// One wave-equation step: R is the height now, G the height before.
const SIM_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform vec4 uDrops[16];
uniform int uDropN;
void main() {
  vec2 c = texture(uSrc, vUv).rg;
  float l = texture(uSrc, vUv - vec2(uTexel.x, 0.0)).r, r = texture(uSrc, vUv + vec2(uTexel.x, 0.0)).r;
  float d = texture(uSrc, vUv - vec2(0.0, uTexel.y)).r, u = texture(uSrc, vUv + vec2(0.0, uTexel.y)).r;
  float h = (2.0 * c.r - c.g + 0.45 * (l + r + d + u - 4.0 * c.r)) * 0.992;
  for (int i = 0; i < 16; i++) {
    if (i >= uDropN) break;
    vec2 q = (vUv - uDrops[i].xy) / uDrops[i].z;
    h -= uDrops[i].w * exp(-dot(q, q));
  }
  // The sim's rim absorbs waves so they never bounce back.
  vec2 e = min(vUv, 1.0 - vUv);
  h *= smoothstep(0.0, 0.04, min(e.x, e.y));
  o = vec4(h, c.r, 0.0, 1.0);
}`;

const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSim;
uniform vec2 uRes, uTexel;
uniform float uTanY, uHorizon, uEye, uTime, uStars, uNight, uLevel, uExpo, uGain;
uniform vec3 uSun, uMoon, uZen, uMid, uBand, uAnti, uLight, uAmb, uCloudLit, uCloudShade;
uniform vec4 uSimBox;
${SKY}
${WATER}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(vec2(i, 0.0)), hash(vec2(i + 1.0, 0.0)), f); }
// The far range: low hills on a few bearings, as a sine of elevation.
float range(float az) {
  float h = 0.55 * vn(az * 9.0) + 0.3 * vn(az * 23.0) + 0.15 * vn(az * 61.0);
  float mask = smoothstep(0.35, 0.6, vn(az * 2.3 + 4.0));
  return mask * h * 0.028;
}
// Value noise in 3D, for the Milky Way's dust.
float vn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(i.xy + i.z * 17.0), b = hash(i.xy + vec2(1.0, 0.0) + i.z * 17.0);
  float c = hash(i.xy + vec2(0.0, 1.0) + i.z * 17.0), e = hash(i.xy + vec2(1.0) + i.z * 17.0);
  float a2 = hash(i.xy + (i.z + 1.0) * 17.0), b2 = hash(i.xy + vec2(1.0, 0.0) + (i.z + 1.0) * 17.0);
  float c2 = hash(i.xy + vec2(0.0, 1.0) + (i.z + 1.0) * 17.0), e2 = hash(i.xy + vec2(1.0) + (i.z + 1.0) * 17.0);
  return mix(mix(mix(a, b, f.x), mix(c, e, f.x), f.y), mix(mix(a2, b2, f.x), mix(c2, e2, f.x), f.y), f.z);
}
float fbm3(vec3 p) { return 0.5 * vn3(p) + 0.25 * vn3(p * 2.1) + 0.125 * vn3(p * 4.3) + 0.0625 * vn3(p * 8.7); }
// One star layer: cell size in degrees, share of lit cells, core radius in cells.
vec3 starLayer(vec3 d, float deg, float share, float core, float seed) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  vec2 g = vec2(atan(d.z, d.x), el) * (57.2958 / deg) + seed;
  vec2 cell = floor(g), f = fract(g);
  float on = step(1.0 - share, hash(cell));
  vec2 at = vec2((f.x - 0.2 - 0.6 * hash(cell + 13.7)) * cos(el), f.y - 0.2 - 0.6 * hash(cell + 27.4));
  float k = smoothstep(core, 0.0, length(at));
  float mag = pow(hash(cell + 41.1), 4.0);
  vec3 tint = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.88, 0.72), hash(cell + 68.5));
  return tint * on * k * mag;
}
// The night: a near-black sky, dense stars and the Milky Way.
vec3 nightSky(vec3 d) {
  vec3 c = skNight(d, uMoon) * 0.2;
  // The galaxy's plane, tilted across the sky.
  vec3 gp = normalize(vec3(0.75, 0.45, 0.2));
  float dust = fbm3(d * 9.0), clump = fbm3(d * 3.0 + 5.0);
  float lat = dot(d, gp) + 0.035 * (clump - 0.5);
  float band = exp(-lat * lat / 0.0045);
  // Dark rifts wander along the band's middle.
  float rift = smoothstep(0.55, 0.75, fbm3(d * 5.0 + 11.0)) * exp(-lat * lat / 0.0012);
  float glow = band * smoothstep(0.25, 0.85, dust * 0.6 + clump * 0.6) * (1.0 - 0.85 * rift);
  c += vec3(0.075, 0.072, 0.07) * glow;
  // More stars sit in the band.
  float dense = 1.0 + 3.0 * band;
  vec3 st = starLayer(d, 0.35, 0.05 * dense, 0.12, 0.0) * 1.6
          + starLayer(d, 0.9, 0.06, 0.09, 7.3) * 6.0
          + starLayer(d, 0.18, 0.04 * dense, 0.18, 3.1) * 0.5;
  float tw = 0.85 + 0.15 * sin(uTime * 3.0 + dot(d, vec3(91.0, 47.0, 13.0)));
  return c + st * tw * smoothstep(0.0, 0.08, d.y);
}
vec3 skyCol(vec3 d) {
  vec3 dd = normalize(vec3(d.x, max(d.y, 0.0), d.z));
  vec3 c = skSky(dd, uSun, uZen, uMid, uBand, uAnti, uStars * (1.0 - uNight), uTime);
  vec4 cl = skClouds(dd, uSun, uTime * 0.02, 0.28, uCloudLit, uCloudShade);
  c = mix(c, cl.rgb, cl.a * (1.0 - uNight));
  c = mix(c, nightSky(dd), uNight);
  // The range: the horizon's colour, darker, with height haze.
  float az = atan(d.x, -d.z);
  float r = range(az);
  if (d.y < r) {
    vec3 hor = skDusk(normalize(vec3(d.x, 0.02, d.z)), uSun, uZen, uMid, uBand, uAnti);
    hor = mix(hor, vec3(0.004, 0.006, 0.012), uNight);
    float k = d.y / max(r, 1e-4);
    c = mix(hor * 0.55, hor * 0.85, smoothstep(0.0, 1.0, 1.0 - k));
  }
  return c;
}
// Salt crust polygons: distance to the nearest Voronoi edge, in cells.
float crust(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), q = g + vec2(hash(i + g), hash(i + g + 17.3)) * 0.8 + 0.1 - f;
    float d = dot(q, q);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 s = vec2((vUv.x * 2.0 - 1.0) * aspect, (vUv.y - uHorizon) * 2.0) * uTanY;
  vec3 d = normalize(vec3(s, -1.0));
  vec3 col;
  if (d.y >= 0.0) {
    col = skyCol(d);
  } else {
    float t = uEye / -d.y;
    vec3 P = vec3(0.0, uEye, 0.0) + d * t;
    // The ripple slope, from the sim, faded where a pixel spans a wave.
    vec2 suv = (P.xz - uSimBox.xy) / uSimBox.z;
    vec2 slope = vec2(0.0);
    if (all(greaterThan(suv, vec2(0.0))) && all(lessThan(suv, vec2(1.0)))) {
      float l = texture(uSim, suv - vec2(uTexel.x, 0.0)).r, r = texture(uSim, suv + vec2(uTexel.x, 0.0)).r;
      float b = texture(uSim, suv - vec2(0.0, uTexel.y)).r, f = texture(uSim, suv + vec2(0.0, uTexel.y)).r;
      float foot = wtFoot(t, -d.y, uRes.y / (2.0 * uTanY));
      float cell = uSimBox.z * uTexel.x;
      slope = vec2(r - l, f - b) * uGain * smoothstep(cell * 3.0, cell * 0.6, foot);
    }
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 rd = reflect(d, n);
    rd.y = abs(rd.y);
    float F = wtFresnel(d, n);
    // The salt under a few centimetres of water: white crust, faint ridges.
    float e = crust(P.xz / 1.4);
    float w = fwidth(P.x / 1.4) + fwidth(P.z / 1.4);
    float ridge = (1.0 - smoothstep(0.0, 0.06 + w, e)) * (1.0 - smoothstep(0.3, 1.2, w));
    vec3 salt = vec3(0.78, 0.76, 0.72) * (1.0 + 0.35 * ridge);
    vec3 lit = uAmb * 0.9 + uLight * uLevel * max(uSun.y, 0.0) * 0.7;
    // At night the salt goes dark, so the mirror holds the stars.
    vec3 floorC = salt * lit * 0.45 * (1.0 - 0.9 * uNight);
    // Thin water reflects more than glass would: a mirror over white salt.
    col = mix(floorC, skyCol(rd), clamp(F * 1.6 + 0.35, 0.0, 0.97));
  }
  col *= uExpo;
  col = vec3(1.0) - exp(-col);
  col = pow(col, vec3(1.0 / 2.2));
  o = vec4(col, 1.0);
}`;

let P: { sim: Prog; scene: Prog } | null = null;
let simA: Target | null = null, simB: Target | null = null;
const vao = G.createVertexArray();

/* ---------- input ---------- */
const drops: Drop[] = [];
let lastImpulse = -1e9, t = 0;
// A frame point to the water, in sim uv, or null above the horizon.
function toWater(cx: number, cy: number): [number, number] | null {
  const r = canvas.getBoundingClientRect();
  const u = (cx - r.left) / r.width, v = 1 - (cy - r.top) / r.height;
  const aspect = r.width / r.height;
  const sx = (u * 2 - 1) * aspect * TAN_Y, sy = (v - horizonY(r.width, r.height)) * 2 * TAN_Y;
  if (sy > -0.004) return null;
  const k = EYE / -sy;
  const x = sx * k, z = -k;
  return [(x - SIM_X0) / SIM_SIZE, (z - SIM_Z0) / SIM_SIZE];
}
function push(cx: number, cy: number, s: number) {
  const p = toWater(cx, cy);
  if (!p || drops.length >= 16) return;
  drops.push({ x: p[0], z: p[1], s });
  lastImpulse = performance.now();
  wake();
}
const downs = new Map<number, { x: number; y: number; moved: boolean }>();
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  downs.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
});
canvas.addEventListener('pointermove', e => {
  const d = downs.get(e.pointerId);
  if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y, len = Math.hypot(dx, dy);
  if (!d.moved && len < 8) return;
  d.moved = true;
  // A long move lays a few drops along the stroke.
  const n = Math.min(4, Math.max(1, Math.round(len / 10)));
  for (let i = 1; i <= n; i++) push(d.x + (dx * i) / n, d.y + (dy * i) / n, 0.012);
  d.x = e.clientX; d.y = e.clientY;
});
const end = (e: PointerEvent) => {
  const d = downs.get(e.pointerId);
  downs.delete(e.pointerId);
  if (d && !d.moved && e.type === 'pointerup') push(e.clientX, e.clientY, 0.06);
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('lostpointercapture', end);

/* ---------- frame ---------- */
const dropBuf = new Float32Array(64);
function simStep() {
  if (!P || !simA || !simB) return;
  const p = P.sim;
  G.useProgram(p.p);
  G.uniform2f(p.u.uTexel, 1 / SIM_N, 1 / SIM_N);
  const n = drops.length;
  dropBuf.fill(0);
  drops.forEach((d, i) => dropBuf.set([d.x, d.z, 0.0035, d.s], i * 4));
  drops.length = 0;
  G.uniform4fv(p.u.uDrops, dropBuf);
  G.uniform1i(p.u.uDropN, n);
  bind(G, p, 'uSrc', 0, simA);
  tri(G, simB, vao);
  [simA, simB] = [simB, simA];
}
function render() {
  if (!P || !simA) return;
  const p = P.scene, D = dayAt(hour), S = D.sky;
  G.useProgram(p.p);
  const f3 = (n: string, v: number[]) => G.uniform3f(p.u[n], v[0], v[1], v[2]);
  G.uniform2f(p.u.uRes, canvas.width, canvas.height);
  G.uniform2f(p.u.uTexel, 1 / SIM_N, 1 / SIM_N);
  G.uniform1f(p.u.uTanY, TAN_Y);
  G.uniform1f(p.u.uHorizon, horizonY(canvas.width, canvas.height));
  G.uniform1f(p.u.uEye, EYE);
  G.uniform1f(p.u.uTime, t);
  G.uniform1f(p.u.uStars, D.stars);
  G.uniform1f(p.u.uNight, D.night);
  G.uniform1f(p.u.uLevel, D.level);
  // Night keeps a dark sky so the stars stand out.
  G.uniform1f(p.u.uExpo, 1.6 - 0.4 * D.night);
  G.uniform1f(p.u.uGain, 60);
  G.uniform4f(p.u.uSimBox, SIM_X0, SIM_Z0, SIM_SIZE, 0);
  f3('uSun', D.sun); f3('uMoon', D.moon); f3('uLight', D.light); f3('uAmb', D.ambient);
  f3('uZen', S.zen); f3('uMid', S.mid); f3('uBand', S.band); f3('uAnti', S.anti);
  f3('uCloudLit', S.cloudLit); f3('uCloudShade', S.cloudShade);
  bind(G, p, 'uSim', 0, simA);
  G.viewport(0, 0, canvas.width, canvas.height);
  tri(G, null, vao);
}

/* ---------- loop ---------- */
let raf = 0, slow = 0, last = 0, visible = true, ready = false;
// One hour of sky passes in 15 s; a full day takes 6 min.
const HOUR_S = 15;
// Still water redraws 4 times a second; the sky moves too slowly to need more.
const SLOW_MS = 250;
// Ripples die out about 7 s after the last touch.
const lively = () => downs.size > 0 || performance.now() - lastImpulse < 7000;
function frameFn(now: number) {
  raf = 0;
  const live = lively();
  try {
    const dt = last ? Math.min(0.5, (now - last) / 1000) : 0;
    last = now;
    t = now / 1000;
    // Reduced motion holds the hour still.
    if (!reduce) hour = (hour + dt / HOUR_S) % 24;
    // Two sim steps per frame keep the ripples quick.
    if (live) { simStep(); simStep(); }
    render();
  } finally {
    schedule(live);
  }
}
function schedule(live: boolean) {
  if (!visible || !ready || raf || slow) return;
  if (live) raf = requestAnimationFrame(frameFn);
  else if (!reduce) slow = window.setTimeout(() => { slow = 0; raf = requestAnimationFrame(frameFn); }, SLOW_MS);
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
// The first frames run small; full size comes after a clean frame.
let full = false;
function resize() {
  if (full) fitCanvas(canvas, { budget: 1.4e6 });
  else fitCanvas(canvas, { budget: 0.45e6, maxDpr: 1 });
  if (ready) render();
}
// After 2 s without a lost context, the canvas grows to full size.
function growWhenClean() {
  setTimeout(() => {
    if (!ready || G.isContextLost()) return;
    full = true;
    resize();
  }, 2000);
}

/* ---------- start ---------- */
async function boot() {
  P = await linked(G, { sim: program(G, VS, SIM_FS), scene: program(G, VS, SCENE_FS) }) as { sim: Prog; scene: Prog };
  simA = target(G, SIM_N, SIM_N, { clear: true });
  simB = target(G, SIM_N, SIM_N, { clear: true });
  new ResizeObserver(() => resize()).observe(stage);
  onQuality(() => resize());
  ready = true;
  resize();
  markReady();
  wake();
  growWhenClean();
  requestAnimationFrame(() => canvas.classList.add('on'));
  whenVisible(stage, v => {
    visible = v;
    if (v) wake();
    else sleep();
  });
}
// A lost context stops the toy; it never retries by itself.
onContextLoss(canvas, { lost: () => { ready = false; sleep(); (stage.querySelector('.fail') as HTMLElement).hidden = false; }, restored: () => {} });
boot().catch(err => { console.error(err); fail(); });
