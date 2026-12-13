import { initPage, whenVisible, fitCanvas, onQuality, reduced, stage as loadStage } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { TRI_VS, program, linked, tri, onContextLoss } from '../../shared/gl.js';
import { SMOKE, smConsts } from '../../shared/smoke.js';

type Vec3 = [number, number, number];

const stage = document.getElementById('stage')!;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

/* ---------- bar ---------- */
const DEF = { haze: 0.55, motor: 0.4 };
let haze = DEF.haze, motor = DEF.motor;
const ui = initPage({ id: 'mirrorball', silent: true, bar: {
  slider: { label: 'Haze', min: 0, max: 1, step: 0.01, value: haze, onInput: v => { haze = v; poke(); } },
  settings: [
    { type: 'slider', id: 'motor', label: 'Motor', min: 0, max: 1, step: 0.01, value: motor, persist: true, onInput: v => { motor = v; poke(); } },
  ],
  reset: () => { haze = DEF.haze; motor = DEF.motor; ui.setting('motor').set?.(motor); ang = 0; omega = 0; poke(); },
  quality: true,
  help: [['drag', 'Spin the ball'], ['hold', 'Cut the light'], ['release', 'Switch the light back on'],
    ['space', 'Cut the light'], ['← →', 'Spin the ball']],
} });
motor = ui.setting('motor')?.value ?? motor;

let markReady: () => void = () => {};
const glReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

/* ---------- the scene ---------- */
// Metres. The room is a box; the ball hangs near its middle.
const BALL: Vec3 = [0, 3.0, 0];
const LAMP: Vec3 = [-4.6, 2.6, -3.4];
const EYE: Vec3 = [1.0, 1.55, -4.0];
const AIM: Vec3 = [0, 2.65, 0];

// One pass draws the room, the ball, the lamp and the haze.
const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uFrame, uAng, uLight, uHaze, uTan;
// An int bound keeps the march a real loop; D3D fails to unroll it.
uniform int uSteps, uReach;
uniform vec3 uEye, uRight, uUp, uFwd;

const float PI = 3.14159265, TAU = 6.2831853;
const vec3 RMIN = vec3(-7.0, 0.0, -7.0), RMAX = vec3(7.0, 4.2, 7.0);
const vec3 C = vec3(${BALL.join(', ')});
const float R = 0.3;
const vec3 L = vec3(${LAMP.join(', ')});
// Tile rows from pole to pole; a row holds tiles in step with its girth.
const float ROWS = 72.0, DT = PI / ROWS;
// The spot's angular radius, a third of a tile.
const float SIG = 0.33 * DT;
// Lamp intensity and the pin spot's cone.
const float IL = 60.0, CONE_IN = 0.99863, CONE_OUT = 0.99731;
${SMOKE}
${smConsts()}

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

// The ball turns about the vertical axis.
vec3 toBall(vec3 v) { float c = cos(uAng), s = sin(uAng); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
vec3 toWorld(vec3 v) { float c = cos(uAng), s = sin(uAng); return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z); }

float rowN(float j) { float lat = -0.5 * PI + (j + 0.5) * DT; return max(1.0, floor(TAU * cos(lat) / DT + 0.5)); }
// A tile's normal in the ball's frame.
// Real tiles sit a little askew, so each gets a small tilt.
vec3 tileN(float j, float k, float n) {
  float lat = -0.5 * PI + (j + 0.5) * DT, lon = -PI + (k + 0.5) * TAU / n;
  vec2 h = vec2(h21(vec2(j, k)), h21(vec2(k + 17.0, j + 3.0))) - 0.5;
  lat += h.x * DT * 0.22;
  lon += h.y * TAU / n * 0.22;
  return vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
}

// Spot light from one tile toward direction d.
// i is the lamp's light as it travels.
float tileSpot(float j, float k, vec3 d, vec3 i) {
  float n = rowN(j);
  vec3 nw = toWorld(tileN(j, mod(k, n), n));
  float c = dot(reflect(i, nw), d);
  float ok = step(dot(nw, i), 0.0) * step(0.0, j) * step(j, ROWS - 1.0);
  return ok * exp((c - 1.0) / (SIG * SIG));
}
// The half vector picks the tile, in rows and columns.
vec3 tileOf(vec3 d, vec3 i, out float lon) {
  vec3 nb = toBall(normalize(d - i));
  float lat = asin(clamp(nb.y, -1.0, 1.0));
  lon = atan(nb.z, nb.x);
  float j = floor((lat + 0.5 * PI) / DT);
  return vec3(j, floor((lon + PI) / TAU * rowN(j)), 0.0);
}
// The near tile only: cheap, for the haze march.
float beam1(vec3 d, vec3 i) {
  float lon;
  vec3 t = tileOf(d, i, lon);
  return tileSpot(t.x, t.y, d, i);
}
// Nine tiles, so the askew tiles still land: for the walls.
// Int uniforms bound the loops, so D3D keeps them as loops.
float beam9(vec3 d, vec3 i) {
  float lon;
  vec3 t = tileOf(d, i, lon);
  float s = 0.0;
  for (int a = -uReach; a <= uReach; a++) {
    float j = t.x + float(a);
    float k0 = floor((lon + PI) / TAU * rowN(j));
    for (int b = -uReach; b <= uReach; b++) s += tileSpot(j, k0 + float(b), d, i);
  }
  return s;
}

// The pin spot's cone, with the ball's shadow cut from it.
float lampAt(vec3 p) {
  vec3 v = p - L;
  float dl = length(v);
  vec3 vn = v / dl, ax = normalize(C - L);
  float cone = smoothstep(CONE_OUT, CONE_IN, dot(vn, ax));
  float tc = dot(C - L, vn);
  float miss = length(L + vn * tc - C);
  float shadow = (tc > 0.0 && tc < dl && miss < R) ? 0.0 : 1.0;
  return cone * shadow * IL / (dl * dl);
}

float hitSphere(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 oc = ro - c;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + r * r;
  if (h < 0.0) return -1.0;
  return -b - sqrt(h);
}

void main() {
  vec2 q = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 rd = normalize(uFwd + (q.x * uRight + q.y * uUp) * uTan);
  vec3 ro = uEye;
  vec3 i = normalize(C - L);

  // The room from inside: the nearest wall on the way out.
  vec3 tw = (mix(RMIN, RMAX, step(0.0, rd)) - ro) / rd;
  float tEnd = min(tw.x, min(tw.y, tw.z));
  // Float literals only: ANGLE's D3D11 path fails on vec3(sign(x), 0, 0).
  vec3 nWall = tw.x < tw.y && tw.x < tw.z ? vec3(-sign(rd.x), 0.0, 0.0) : tw.y < tw.z ? vec3(0.0, -sign(rd.y), 0.0) : vec3(0.0, 0.0, -sign(rd.z));

  float tBall = hitSphere(ro, rd, C, R);
  float tLamp = hitSphere(ro, rd, L, 0.14);
  // The drop rod from the ceiling to the ball.
  vec2 oz = ro.xz - C.xz, dz = rd.xz;
  float ra = dot(dz, dz), rb = dot(oz, dz), rc = dot(oz, oz) - 0.012 * 0.012, rh = rb * rb - ra * rc;
  float tRod = rh > 0.0 ? (-rb - sqrt(rh)) / ra : -1.0;
  if (tRod > 0.0 && (ro.y + rd.y * tRod < C.y + R * 0.9 || ro.y + rd.y * tRod > RMAX.y)) tRod = -1.0;

  vec3 col = vec3(0.0);
  float tHit = tEnd;
  int what = 0;
  if (tBall > 0.0 && tBall < tHit) { tHit = tBall; what = 1; }
  if (tLamp > 0.0 && tLamp < tHit) { tHit = tLamp; what = 2; }
  if (tRod > 0.0 && tRod < tHit) { tHit = tRod; what = 3; }
  vec3 p = ro + rd * tHit;

  if (what == 0) {
    // Walls, floor and ceiling: dark matte paint.
    float alb = p.y < 0.01 ? 0.05 : p.y > RMAX.y - 0.01 ? 0.055 : 0.07;
    alb *= 0.85 + 0.3 * vnoise(p * 3.0);
    vec3 d = p - C;
    float D = length(d);
    d /= D;
    float spots = beam9(d, i) * 0.55 / (D * D) * max(dot(nWall, -d), 0.0);
    vec3 lv = normalize(L - p);
    float direct = lampAt(p) * max(dot(nWall, lv), 0.0);
    col = alb * (vec3(1.0, 0.97, 0.92) * (spots + direct) * uLight + 0.0025 * uLight + 0.0004);
  } else if (what == 1) {
    vec3 n = normalize(p - C), nb = toBall(n);
    float lat = asin(clamp(nb.y, -1.0, 1.0)), lon = atan(nb.z, nb.x);
    float j = floor((lat + 0.5 * PI) / DT), nr = rowN(j);
    float k = floor((lon + PI) / TAU * nr);
    vec3 nw = toWorld(tileN(j, mod(k, nr), nr));
    // Grout between tiles reads dark.
    float fu = fract((lat + 0.5 * PI) / DT), fv = fract((lon + PI) / TAU * nr);
    float edge = min(min(fu, 1.0 - fu) * DT, min(fv, 1.0 - fv) * TAU / nr * cos(lat));
    float grout = smoothstep(0.03 * DT, 0.09 * DT, edge);
    vec3 rv = reflect(rd, nw);
    float glint = exp((dot(rv, normalize(L - p)) - 1.0) / 0.0015) * 60.0;
    // Each tile sees a different patch of the dark room.
    float env = 0.006 + 0.03 * pow(h21(vec2(j, k) + 0.5), 3.0) + 0.02 * pow(max(rv.y, 0.0), 6.0);
    col = grout * vec3(0.85, 0.86, 0.9) * (env * (0.3 + 0.7 * uLight) + glint * uLight * 0.6);
    col += (1.0 - grout) * 0.002;
  } else if (what == 2) {
    // The lamp: a dark can with a hot lens toward the ball.
    float lens = smoothstep(0.75, 0.9, dot(normalize(p - L), i));
    col = mix(vec3(0.004), vec3(1.0, 0.95, 0.85) * 60.0, lens * clamp(uLight, 0.0, 2.0));
  } else {
    col = vec3(0.01) * (0.3 + uLight);
  }

  // Haze: march the ray and gather beam light.
  float dt = tHit / float(uSteps);
  float jit = fract(h21(gl_FragCoord.xy) + uFrame * 0.618034);
  float T = 1.0;
  vec3 fog = vec3(0.0);
  for (int s = 0; s < uSteps; s++) {
    vec3 hp = ro + rd * (float(s) + jit) * dt;
    // Slow sine swirls stand in for noise: the march is the cost.
    float dens = uHaze * (0.7 + 0.15 * sin(hp.x * 0.9 + uTime * 0.07) * sin(hp.z * 0.7 - uTime * 0.05) + 0.15 * sin(hp.y * 1.3 + hp.x * 0.4));
    vec3 d = hp - C;
    float D = max(length(d), R);
    d /= D;
    float b = D > R * 1.02 ? beam1(d, i) * 0.55 / max(D * D, 0.16) : 0.0;
    float sun = b * smPhase(dot(d, -rd), smG) * 12.566;
    float lp = lampAt(hp);
    float lamp = lp > 0.0 ? lp * smPhase(dot(normalize(hp - L), -rd), smG) * 12.566 : 0.0;
    fog += T * dens * (sun + lamp) * dt * uLight * 0.035;
    T *= exp(-dens * dt * 0.6);
  }
  col = col * T + fog * vec3(1.0, 0.97, 0.92);

  // Exposure, a soft shoulder, then display gamma.
  col = 1.0 - exp(-col * 9.0);
  col = pow(col, vec3(1.0 / 2.2));
  col += (h21(gl_FragCoord.xy + uFrame) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}`;

/* ---------- camera ---------- */
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FWD = norm(sub(AIM, EYE));
const RIGHT = norm(cross(FWD, [0, 1, 0]));
const UP = cross(RIGHT, FWD);

/* ---------- state ---------- */
let ang = 0, omega = 0;
let light = 1, lightT = 1, flash = 0;
let wake = 1;
let poked = performance.now();
function poke() { poked = performance.now(); wake = 1; start(); }
// The motor turns about 1 rpm; reduced motion stops it.
const motorSpeed = () => (reduced() ? 0 : 0.03 + motor * 0.22);

/* ---------- gl ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
const failLine = stage.querySelector<HTMLElement>('.fail');
function fail(err?: unknown) {
  if (err) console.error(err);
  if (failLine) failLine.hidden = false;
  canvas.remove();
  markReady();
}

const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let prog: ReturnType<typeof program> | null = null;
let vao: WebGLVertexArrayObject | null = null;
let low = false;
// A loss before the first good frame means this GPU cannot run the shader.
let everShown = false;

async function build() {
  if (!gl) return;
  loadStage('build');
  vao = gl.createVertexArray();
  const set = await linked(gl, { main: program(gl, TRI_VS, FS) });
  prog = set.main;
}

let W = 1, H = 1;
function resize() {
  ({ W, H } = fitCanvas(canvas, { maxDpr: 1, budget: 0.45e6, low }));
}

let frame = 0;
function render(now: number) {
  if (!gl || !prog) return;
  const u = prog.u;
  gl.useProgram(prog.p);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform1f(u.uTime, now / 1000);
  gl.uniform1f(u.uFrame, frame++ % 1024);
  gl.uniform1f(u.uAng, ang);
  gl.uniform1f(u.uLight, light + flash);
  gl.uniform1f(u.uHaze, 0.02 + haze * 0.16);
  gl.uniform1i(u.uSteps, low ? 16 : 24);
  gl.uniform1i(u.uReach, 1);
  // A tall screen widens the view so the ball stays whole.
  const aspect = W / H;
  gl.uniform1f(u.uTan, aspect < 1 ? 0.5 / Math.max(aspect, 0.45) * 0.8 : 0.5);
  gl.uniform3f(u.uEye, ...EYE);
  gl.uniform3f(u.uRight, ...RIGHT);
  gl.uniform3f(u.uUp, ...UP);
  gl.uniform3f(u.uFwd, ...FWD);
  tri(gl, null, vao);
  if (!everShown && !gl.isContextLost()) everShown = frame > 3;
}

/* ---------- loop ---------- */
// Lively on input, 30 fps while it drifts, asleep after 60 s.
let raf = 0, visible = true, last = 0, drawn = 0;
let slowT = 0, slowSum = 0, slowN = 0;
function start() { if (!raf && visible && prog) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function stop() { cancelAnimationFrame(raf); raf = 0; }

function step(dt: number, now: number) {
  const idle = now - poked;
  // After 60 s of no input the motor winds down over 2 s.
  wake = idle > 60000 ? Math.max(0, wake - dt / 2) : 1;
  if (!drag) omega += (motorSpeed() * wake - omega) * ease(dt, 2.5);
  ang += omega * dt;
  light += (lightT - light) * ease(dt, lightT < light ? 0.09 : 0.04);
  flash *= Math.exp(-dt / 0.22);
}

function loop(now: number) {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const lively = now - poked < 2000 || drag || holding || flash > 0.01;
  try {
    step(dt, now);
    if (lively || now - drawn > 32) {
      render(now);
      drawn = now;
      watchSlow(dt, now);
    }
  } finally {
    // With no motor (reduced motion) the loop sleeps once the ball stops.
    const asleep = (wake <= 0 || motorSpeed() === 0) && !lively && Math.abs(omega) < 1e-3 && Math.abs(light - lightT) < 1e-3 && flash < 1e-3;
    if (!asleep && visible) raf = requestAnimationFrame(loop);
  }
}

// After 4 s, slow frames for 2 s step the pixel ratio down once.
function watchSlow(dt: number, now: number) {
  if (low || now - poked < 0) return;
  slowT += dt;
  if (slowT < 4) return;
  slowSum += dt; slowN++;
  if (slowSum >= 2) {
    if (slowSum / slowN > 1 / 38) { low = true; resize(); }
    slowSum = 0; slowN = 0;
  }
}

/* ---------- input ---------- */
let drag = false, holding = false;
let downX = 0, downY = 0, lastX = 0, lastT = 0, pid = -1;
let holdTimer = 0;
function cut() { holding = true; lightT = 0; poke(); }
function relight() {
  if (!holding) return;
  holding = false;
  // The lamp snaps on with a short overshoot.
  light = 1; lightT = 1;
  flash = reduced() ? 0 : 0.7;
  poke();
}
function endPress() {
  clearTimeout(holdTimer);
  if (pid >= 0) { try { canvas.releasePointerCapture(pid); } catch { /* already released */ } }
  pid = -1;
  drag = false;
  stage.classList.remove('grab');
  relight();
}
canvas.addEventListener('pointerdown', e => {
  if (pid >= 0) return;
  pid = e.pointerId;
  canvas.setPointerCapture(pid);
  downX = lastX = e.clientX; downY = e.clientY; lastT = e.timeStamp;
  holdTimer = window.setTimeout(() => { if (!drag) cut(); }, 260);
  poke();
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== pid) return;
  if (!drag && !holding && Math.hypot(e.clientX - downX, e.clientY - downY) > 8) {
    drag = true;
    clearTimeout(holdTimer);
    stage.classList.add('grab');
  }
  if (drag) {
    const dt = Math.max(1, e.timeStamp - lastT) / 1000;
    // A drag across the stage turns the ball half round.
    const v = -(e.clientX - lastX) / Math.max(1, canvas.clientWidth) * Math.PI / dt;
    const k = reduced() ? 0.5 : 1;
    omega += (clamp(v * k, -6, 6) - omega) * 0.5;
    lastX = e.clientX; lastT = e.timeStamp;
  }
  poke();
});
canvas.addEventListener('pointerup', e => { if (e.pointerId === pid) endPress(); });
canvas.addEventListener('pointercancel', e => { if (e.pointerId === pid) endPress(); });
canvas.addEventListener('lostpointercapture', e => { if (e.pointerId === pid) endPress(); });

// Toy keys skip modifiers, repeats, text fields and open sheets.
const skipKey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey
  || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable], .sg-sheet, [role="dialog"]'));
addEventListener('keydown', e => {
  if (skipKey(e)) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) cut(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    omega += (e.key === 'ArrowLeft' ? 1 : -1) * (reduced() ? 0.2 : 0.5);
    poke();
  }
});
addEventListener('keyup', e => { if (e.code === 'Space') relight(); });
addEventListener('blur', () => relight());

/* ---------- boot ---------- */
if (!gl) fail();
else {
  onContextLoss(canvas, {
    lost: () => { stop(); prog = null; if (failLine) failLine.hidden = false; },
    restored: async () => {
      if (!everShown) return;
      await build(); if (failLine) failLine.hidden = true; resize(); start();
    },
    failed: fail,
  });
  build().then(() => {
    resize();
    new ResizeObserver(() => { resize(); if (!raf) render(performance.now()); }).observe(stage);
    onQuality(() => { low = false; slowT = 0; resize(); poke(); });
    whenVisible(stage, v => { visible = v; if (v) start(); else stop(); });
    render(performance.now());
    loadStage('first-frame');
    canvas.classList.add('on');
    markReady();
    start();
  }).catch(fail);
}
