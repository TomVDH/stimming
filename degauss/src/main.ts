// Degauss: a colour tube drifts out of purity; the coil swirls it clean.
// A magnet on the glass leaves colour marks; Power folds the picture to a dot.
// Bean: stimming-1hgf. Toy doc: docs/toys/degauss.md.
import { initPage, whenVisible, fitCanvas, reduced, onReducedChange, onQuality, audioKit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { TRI_VS, program, linked, target, free, bind, tri, onContextLoss } from '../../shared/gl.js';
import { progFS, STATIC, TUBE_FS } from './tube.ts';
mark('libs');
playIntro({ ready: pageReady() });

const ID = 'degauss';
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
let reduce = reduced();

/* ---------- settings ---------- */
const saved = (k: string) => { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(`stimming.${ID}.${k}`, v); } catch { /* storage is optional */ } };
// The set opens on the test card; it comes back on the last channel.
const CHANNELS = 25;
let ch = (() => { const v = Number(saved('channel')); return saved('channel') != null && Number.isInteger(v) && v >= 0 && v < CHANNELS ? v : 5; })();

/* ---------- bar ---------- */
const ui = initPage({ id: ID, bar: {
  actions: [
    { verb: 'degauss', label: 'Degauss', key: 'Space', onPress: () => degauss(1) },
    { verb: 'zap', label: 'Zap', key: 'Z', onPress: () => zap(1) },
    { verb: 'power', label: 'Power', key: 'P', onPress: () => power(!pw.on) },
  ],
  quality: true,
  reset: () => resetSet(),
  keys: [['drag', 'magnet'], ['Space', 'degauss'], ['Z', 'zap'], ['P', 'power']],
  help: [['drag', 'Hold a magnet to the glass'], ['Space', 'Degauss the tube'], ['Z', 'Zap to the next channel'],
    ['up down', 'Zap up or down the channels'], ['click', 'Turn a knob: channel or power'], ['P', 'Switch the set off and on']],
} });

/* ---------- WebGL2 ---------- */
const stage = document.getElementById('stage')!;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' })!;
let failed = false;
function fail(err?: unknown) {
  if (err) console.error(err);
  failed = true;
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.action('degauss').disabled = ui.action('power').disabled = ui.action('zap').disabled = true;
  mark('first-frame');
}

// The programme draws at 640 by 480, a tube's own line count.
const PW = 640, PH = 480;
// The magnet marks live on a coarse grid over the face.
const MW = 48, MH = 36;
// Per cell: landing error x and y, then burn: how dark the glass has gone.
const magData = new Float32Array(MW * MH * 4);
let P: Awaited<ReturnType<typeof linked>> = null!, prog: ReturnType<typeof target> = null!, vao: WebGLVertexArrayObject = null!, magTex: WebGLTexture = null!;
let W = 1, H = 1, rung = 0, dpr = 1;
const view = { w: 1, h: 1 };
// Linked channel programs, by channel; Static is the last.
type Prog = Awaited<ReturnType<typeof linked>>[string];
let progs: (Prog | undefined)[] = [];
let gen = 0;
async function build() {
  progs = [];
  const g = ++gen;
  // The set, Static and the current channel link first; the rest follow.
  const first = await linked(gl, { tube: program(gl, TRI_VS, TUBE_FS), snow: program(gl, TRI_VS, progFS(STATIC)), ch: program(gl, TRI_VS, progFS(ch)) });
  P = first;
  progs[STATIC] = first.snow; progs[ch] = first.ch;
  void linkRest(g);
  prog = target(gl, PW, PH, { format: gl.RGBA8, mips: true });
  vao = gl.createVertexArray()!;
  magTex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, magTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, MW, MH, 0, gl.RGBA, gl.FLOAT, magData);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// The other channels link a few at a time, so frames stay smooth.
async function linkRest(g: number) {
  const todo = Array.from({ length: CHANNELS }, (_, k) => k).filter(k => !progs[k]);
  while (todo.length && g === gen && !failed) {
    const batch = todo.splice(0, 4), set: Record<string, ReturnType<typeof program>> = {};
    for (const k of batch) set[k] = program(gl, TRI_VS, progFS(k));
    try {
      const done = await linked(gl, set);
      if (g !== gen) return;
      for (const k of batch) progs[k] = done[k];
    } catch (err) { console.error(err); return; }
  }
}

/* ---------- the face ---------- */
// The face is 4:3, as large as the stage allows with a margin.
function faceHalf() {
  // The cabinet adds a bezel and a strip of knobs below the glass.
  // The cabinet spans 2.84 glass half-heights, plus room above for smoke.
  // The bar keeps 80 px below it.
  const hh = Math.min((view.h - 96) / 3.3, view.w * 0.38 * 0.75);
  return [hh * 4 / 3, hh];
}
// The glass centre, in CSS pixels from the stage's top left.
function faceCentre() {
  const hh = faceHalf()[1];
  return [view.w / 2, (view.h - 80) / 2 + 0.03 * hh];
}
// Client pixels to face units: -1 to 1 across the glass.
function toFace(cx: number, cy: number) {
  const r = canvas.getBoundingClientRect(), [hx, hy] = faceHalf(), [ox, oy] = faceCentre();
  return [(cx - r.left - ox) / hx, (r.top + oy - cy) / hy];
}

// Knob centres in glass units, as the shader places them.
function knobAt(x: number, y: number) {
  const a = 4 / 3, qx = x * a;
  for (let i = 0; i < 2; i++) if (Math.hypot(qx - (a - 0.12 - i * 0.34), y + 1.33) < 0.13) return i;
  return -1;
}

/* ---------- set state ---------- */
// drift: how far the mask has crept out of purity, 0 to 1.
// Purity creeps back over about three minutes after each degauss.
const DRIFT_FULL = 180;
let driftAt = performance.now() / 1000 - DRIFT_FULL * 0.45, drift = 0.45, seed = Math.random() * 50;
// A degauss pulse: amplitude, age and the clock of its swirl.
const deg = { a: 0, t: 9, ring: 0, shake: 0, keep: 1, last: -99 };
// Power: the raster's width and height, the dot and the beam level.
const pw = { on: true, sx: 1, sy: 1, dot: 0, lit: 1, t: 9 };
// The hand's magnet: its face position and strength.
const hand = { x: 0, y: 0, s: 0, held: false, still: 0 };
// Coil heat: each pulse warms it; past 1 it is tired and smokes.
let heat = 0;
// Smoke puffs from the top vents: position in glass units, age and seed.
type Puff = { x: number, y: number, age: number, seed: number };
const puffs: Puff[] = [];
const PUFFS = 6;
function puff(n: number) {
  for (let i = 0; i < n; i++) {
    if (puffs.length >= PUFFS) puffs.shift();
    puffs.push({ x: (Math.random() * 2 - 1) * 0.9, y: 1.24, age: -i * 0.18, seed: Math.random() * 40 });
  }
}
let time = 0;

function driftNow() {
  return reduce ? drift : clamp((performance.now() / 1000 - driftAt) / DRIFT_FULL);
}
// One pulse of the coil. A second press soon after is weaker: the coil is warm.
function degauss(k: number) {
  if (failed || !ready || !pw.on) return;
  const now = performance.now() / 1000, cool = clamp((now - deg.last) / 6, 0.25, 1);
  deg.last = now;
  // A tired coil pulses weaker; it smokes and its hum turns sour.
  const tired = clamp(heat - 1, 0, 1);
  deg.a = Math.min(1.6, deg.a + k * cool * (1 - 0.6 * tired));
  heat += 0.3 * k;
  if (heat > 1.05) puff(2 + Math.round(tired * 2));
  deg.t = 0;
  thunk(cool * k);
  poke();
}
// The coil's work ends: the marks and the drift are gone.
function settle() {
  magData.fill(0);
  upMag();
  driftAt = performance.now() / 1000;
  drift = 0;
  seed = Math.random() * 50;
  deg.keep = 1;
}
// A zap: static, a rolling frame, then the next channel locks in.
const zp = { t: 9, roll: 0, dial: 0 };
function zap(d: number) {
  if (failed || !ready || !pw.on) return;
  ch = (ch + d + CHANNELS) % CHANNELS;
  save('channel', String(ch));
  zp.t = 0;
  zp.roll = reduce ? 0 : 0.35 + Math.random() * 0.4;
  clack();
  poke();
}
function power(on: boolean) {
  if (failed || !ready || on === pw.on) return;
  pw.on = on; pw.t = 0;
  click(on);
  poke();
}

/* ---------- magnet ---------- */
// The hand paints a swirl of landing error into the grid.
// burn darkens the cells under a magnet held still.
function imprint(x: number, y: number, k: number, burn = 0) {
  const [hx, hy] = faceHalf(), asp = hx / hy;
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const fx = (i + 0.5) / MW * 2 - 1, fy = (j + 0.5) / MH * 2 - 1;
    const dx = (fx - x) * asp, dy = fy - y, d2 = dx * dx + dy * dy;
    const w = Math.exp(-d2 / 0.06) * k;
    if (w < 1e-4) continue;
    const o = (j * MW + i) * 4;
    magData[o] = clamp(magData[o] + (dx * 2 + dy) * w * 6, -2.2, 2.2);
    magData[o + 1] = clamp(magData[o + 1] + (dy * 2 - dx) * w * 6 + w * 0.6, -2.2, 2.2);
    if (burn) magData[o + 2] = Math.min(1, magData[o + 2] + Math.exp(-d2 / 0.03) * burn);
  }
  upMag();
}
function upMag() {
  if (!magTex) return;
  gl.bindTexture(gl.TEXTURE_2D, magTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MW, MH, gl.RGBA, gl.FLOAT, magData);
}

/* ---------- step ---------- */
function step(dt: number) {
  time += dt;
  // The pulse rings down over about two seconds.
  if (deg.t < 9) {
    deg.t += dt;
    deg.a *= Math.exp(-dt / 0.6);
    deg.ring += dt * (reduce ? 3 : 15);
    deg.shake += dt * 2 * Math.PI * 7.3;
    deg.keep = Math.min(deg.keep, 1 - clamp(deg.t / 1.4));
    if (deg.t > 1.4 && deg.keep <= 0) settle();
    if (deg.a < 0.004 && deg.t > 1.4) { deg.a = 0; deg.t = 9; }
  }
  // Power off: the height falls to a line, then the width to a dot.
  pw.t += dt;
  if (!pw.on) {
    pw.sy = Math.max(0.004, 1 - pw.t / 0.16);
    pw.sx = pw.t < 0.16 ? 1 : Math.max(0.004, 1 - (pw.t - 0.16) / 0.18);
    pw.dot = pw.t < 0.3 ? 0 : Math.exp(-(pw.t - 0.3) / 0.7);
    pw.lit = pw.t < 0.34 ? 1 : 0;
  } else if (pw.t < 0.9) {
    // Power on: a dot opens to a line, then to the full raster.
    pw.dot = 0; pw.lit = 1;
    pw.sx = clamp(pw.t / 0.18, 0.004, 1);
    pw.sy = clamp((pw.t - 0.18) / 0.32, 0.004, 1);
    // A real set degausses itself each time it powers on.
    if (pw.t - dt < 0.5 && pw.t >= 0.5) degauss(1);
  } else { pw.sx = pw.sy = pw.lit = 1; pw.dot = 0; }
  // The magnet ramps in while held and leaves its marks.
  hand.s = lerp(hand.s, hand.held ? 1 : 0, 1 - Math.exp(-dt / 0.12));
  // Held still past 2 s, the magnet burns its mark deeper and darker.
  if (hand.held) hand.still += dt; else hand.still = 0;
  const burn = clamp((hand.still - 2) / 3);
  if (hand.held && pw.on) imprint(hand.x, hand.y, dt * 1.4 * (1 + 2.5 * burn), dt * 0.22 * burn);
  // The coil cools over about half a minute.
  heat *= Math.exp(-dt / 25);
  if (heat > 1.1 && Math.random() < dt * 0.6) puff(1);
  for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].age += dt; if (puffs[i].age > 4.5) puffs.splice(i, 1); }
  // The roll slows and the frame locks; the knob turns to its detent.
  if (zp.t < 9) { zp.t += dt; if (zp.t > 0.2) zp.roll *= Math.exp(-dt / 0.12); if (zp.t > 1.2) { zp.t = 9; zp.roll = 0; } }
  zp.dial = lerp(zp.dial, ch / CHANNELS * Math.PI * 1.6 - Math.PI * 0.8, 1 - Math.exp(-dt / 0.06));
  humTick();
}
function moving() {
  return hand.held || hand.s > 0.01 || deg.t < 9 || pw.t < 2.4 || zp.t < 9 || puffs.length > 0;
}

/* ---------- render ---------- */
function render() {
  gl.bindVertexArray(vao);
  gl.disable(gl.BLEND);
  // A channel still linking shows static, as an untuned set does.
  const cp = progs[ch] ?? progs[STATIC]!;
  gl.useProgram(cp.p);
  gl.uniform1f(cp.u.uTime, time);
  gl.uniform1f(cp.u.uZap, zp.t < 9 ? 1 - clamp(zp.t / 0.32) : 0);
  gl.uniform1f(cp.u.uRoll, zp.roll);
  tri(gl, prog);
  gl.bindTexture(gl.TEXTURE_2D, prog.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.useProgram(P.tube.p);
  const u = P.tube.u, [hx, hy] = faceHalf();
  bind(gl, P.tube, 'uProg', 0, prog);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, magTex);
  gl.uniform1i(u.uMag, 1);
  gl.uniform2f(u.uRes, W, H);
  gl.uniform2f(u.uHalf, hx * dpr, hy * dpr);
  const [ox, oy] = faceCentre();
  gl.uniform2f(u.uCen, ox * dpr, H - oy * dpr);
  // One phosphor stripe: two CSS pixels, snapped to whole device pixels.
  gl.uniform1f(u.uPitch, Math.max(2, Math.round(2 * dpr)));
  gl.uniform1f(u.uDial, zp.dial);
  gl.uniform1f(u.uTime, time);
  gl.uniform1f(u.uDrift, driftNow());
  gl.uniform1f(u.uSeed, seed);
  gl.uniform1f(u.uKeep, deg.keep);
  gl.uniform4f(u.uDeg, reduce ? deg.a * 0.6 : deg.a, deg.ring, reduce ? 0 : deg.shake, 0);
  gl.uniform4f(u.uPow, pw.sx, pw.sy, pw.dot, pw.lit);
  gl.uniform4f(u.uHand, hand.x, hand.y, hand.s * (pw.on ? 1 : 0), 0);
  const pf = new Float32Array(PUFFS * 4);
  puffs.forEach((p, i) => pf.set([p.x, p.y, p.age, p.seed], i * 4));
  gl.uniform4fv(u.uPuff, pf);
  tri(gl, null);
}

/* ---------- pointer ---------- */
canvas.addEventListener('pointerdown', e => {
  if (failed) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
  const [x, y] = toFace(e.clientX, e.clientY);
  // The knobs: the right one changes channel, the left one is power.
  const k = knobAt(x, y);
  if (k >= 0) { if (k === 0) zap(1); else power(!pw.on); return; }
  [hand.x, hand.y] = [x, y];
  hand.held = true;
  stage.focus({ preventScroll: true });
  poke();
});
canvas.addEventListener('pointermove', e => {
  if (!hand.held) return;
  const [x, y] = toFace(e.clientX, e.clientY);
  // A sweep marks the glass along its path, not only where it rests.
  if (pw.on) imprint(x, y, Math.min(0.5, Math.hypot(x - hand.x, y - hand.y) * 2));
  if (Math.hypot(x - hand.x, y - hand.y) > 0.02) hand.still = 0;
  [hand.x, hand.y] = [x, y];
  poke();
});
// Up and down zap through the channels.
stage.addEventListener('keydown', e => {
  if (failed || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  zap(e.key === 'ArrowUp' ? 1 : -1);
});
const release = () => { hand.held = false; poke(); };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);

/* ---------- sound ---------- */
// Space and P act on the set, so they count as gestures.
const kit = audioKit({ keys: new Set([' ', 'p', 'P', 'z', 'Z', 'ArrowUp', 'ArrowDown']) });
type Hum = { ac: AudioContext, g: GainNode, o: OscillatorNode[], sour: GainNode };
let hum: Hum | null = null;
// The coil hums at mains rate and its second harmonic.
function humVoice() {
  const ac = kit.live();
  if (!ac || !kit.out) return null;
  if (hum) return hum;
  const g = ac.createGain(); g.gain.value = 0;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  g.connect(lp).connect(kit.out);
  const o = [50, 100, 150].map((f, i) => {
    const os = ac.createOscillator(), og = ac.createGain();
    os.type = i ? 'sine' : 'sawtooth';
    os.frequency.value = f;
    og.gain.value = [0.5, 0.35, 0.12][i];
    os.connect(og).connect(g);
    os.start();
    return os;
  });
  // A sour voice a little off the mains rate beats against it.
  const sour = ac.createGain(); sour.gain.value = 0;
  const so = ac.createOscillator(); so.type = 'square'; so.frequency.value = 53.5;
  so.connect(sour).connect(g); so.start();
  hum = { ac, g, o, sour };
  return hum;
}
function humTick() {
  const h = humVoice();
  if (!h) return;
  h.g.gain.setTargetAtTime(Math.min(0.5, deg.a * 0.35), h.ac.currentTime, 0.04);
  h.sour.gain.setTargetAtTime(clamp(heat - 1, 0, 1) * 0.35, h.ac.currentTime, 0.1);
}
// The relay: a hard click, then the coil's first bang of current.
function thunk(k: number) {
  const ac = kit.live();
  if (!ac || !kit.out || !kit.noise) return;
  const t = ac.currentTime + 0.005;
  const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = kit.noise;
  hp.type = 'highpass'; hp.frequency.value = 1800;
  g.gain.setValueAtTime(0.5 * k, t);
  g.gain.exponentialRampToValueAtTime(1e-4, t + 0.03);
  s.connect(hp).connect(g).connect(kit.out);
  s.start(t, Math.random() * 0.5, 0.05);
  const b = ac.createOscillator(), bg = ac.createGain();
  b.frequency.setValueAtTime(110, t); b.frequency.exponentialRampToValueAtTime(48, t + 0.2);
  bg.gain.setValueAtTime(0.4 * k, t);
  bg.gain.exponentialRampToValueAtTime(1e-4, t + 0.3);
  b.connect(bg).connect(kit.out);
  b.start(t); b.stop(t + 0.32);
}
// The power switch: a click and, going off, a falling whine.
function click(on: boolean) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  const t = ac.currentTime + 0.005, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(on ? 3200 : 9000, t);
  o.frequency.exponentialRampToValueAtTime(on ? 6000 : 1200, t + (on ? 0.25 : 0.4));
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(1e-4, t + 0.45);
  o.connect(g).connect(kit.out);
  o.start(t); o.stop(t + 0.5);
}
// The channel knob: a hard detent clack, then a short hiss of static.
function clack() {
  const ac = kit.live();
  if (!ac || !kit.out || !kit.noise) return;
  const t = ac.currentTime + 0.005;
  const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = kit.noise;
  bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 2;
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(1e-4, t + 0.025);
  s.connect(bp).connect(g).connect(kit.out);
  s.start(t, Math.random() * 0.5, 0.04);
  const n = ac.createBufferSource(), hp = ac.createBiquadFilter(), ng = ac.createGain();
  n.buffer = kit.noise;
  hp.type = 'highpass'; hp.frequency.value = 3000;
  ng.gain.setValueAtTime(0.06, t + 0.02);
  ng.gain.exponentialRampToValueAtTime(1e-4, t + 0.32);
  n.connect(hp).connect(ng).connect(kit.out);
  n.start(t + 0.02, Math.random() * 0.5, 0.34);
}
function hush() { if (hum) hum.g.gain.setTargetAtTime(0, hum.ac.currentTime, 0.03); }

/* ---------- loop ---------- */
let raf = 0, last = 0, visible = true, ready = false, lastInput = performance.now(), timer = 0, wasLive = false;
const lively = () => moving() || performance.now() - lastInput < 2500;
function schedule(live: boolean) {
  if (live) { raf = requestAnimationFrame(frame); return; }
  raf = -1;
  timer = window.setTimeout(() => { timer = 0; raf = requestAnimationFrame(frame); }, 28);
}
function halt() { if (raf > 0) cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; }
function frame(t: number) {
  raf = 0;
  const live = lively();
  const dt = last ? Math.min(1 / 20, (t - last) / 1000) : 1 / 60;
  last = t;
  let more = false;
  try {
    step(dt);
    render();
    if (live) watchdog(dt);
    // The card keeps playing at 30 fps; a minute without input, the loop sleeps.
    more = live || (!reduce && pw.on && t - lastInput < 60000);
  } finally {
    if (wasLive && !live) { hush(); kit.rest(() => !lively()); }
    wasLive = live;
    if (visible && more) schedule(live);
    else { hush(); kit.rest(() => !raf); }
  }
}
function wake() { if (visible && ready && !raf && !failed) { last = 0; raf = requestAnimationFrame(frame); } }
function poke() { lastInput = performance.now(); wake(); }

/* ---------- performance ---------- */
// The set starts small; clean frames raise the pixel budget a step at a time.
// A heavy first frame can lose the GPU, so cost rises only after it proves fast.
const TIERS = [{ budget: 0.45e6, maxDpr: 1 }, { budget: 1.2e6, maxDpr: 1 }, { budget: 2e6, maxDpr: 2 }, { budget: 3.2e6, maxDpr: 2 }];
let avg = 1 / 60, slowT = 0, fastT = 0, cap = TIERS.length - 1;
function watchdog(dt: number) {
  avg = lerp(avg, dt, 0.1);
  slowT = avg > 1 / 38 ? slowT + dt : 0;
  fastT = avg < 1 / 50 ? fastT + dt : 0;
  // A slow tier steps down and becomes the ceiling.
  if (slowT > 2 && rung > 0) { rung--; cap = rung; slowT = fastT = 0; resize(true); }
  else if (fastT > 3 && rung < cap) { rung++; fastT = 0; resize(true); }
}

/* ---------- size ---------- */
function fit() {
  return fitCanvas(canvas, TIERS[rung]);
}
function resize(force = false) {
  if (failed || !P) return;
  const f = fit();
  if (f.W === W && f.H === H && !force) return;
  W = f.W; H = f.H; view.w = f.w; view.h = f.h; dpr = W / Math.max(1, f.w);
  if (!raf) render();
}

/* ---------- reset ---------- */
function resetSet() {
  if (failed || !ready) return;
  hand.held = false; hand.s = 0;
  deg.a = 0; deg.t = 9; deg.keep = 1;
  heat = 0; puffs.length = 0; hand.still = 0;
  settle();
  if (!pw.on) power(true);
  poke();
}

/* ---------- start ---------- */
onReducedChange(v => { reduce = v; drift = driftNow(); poke(); });
async function start() {
  if (!gl) return fail();
  mark('build');
  try { await build(); } catch (err) { return fail(err); }
  const f = fit();
  W = f.W; H = f.H; view.w = f.w; view.h = f.h; dpr = W / Math.max(1, f.w);
  // The set starts dark; it switches on once the intro clears.
  pw.on = false; pw.t = 9; pw.sx = pw.sy = 0.004; pw.lit = 0;
  render();
  gl.finish();
  ready = true;
  mark('first-frame');
  requestAnimationFrame(() => canvas.classList.add('on'));
  new ResizeObserver(() => resize()).observe(stage);
  onQuality(() => { rung = 0; cap = TIERS.length - 1; avg = 1 / 60; resize(true); });
  whenVisible(stage, v => {
    visible = v;
    if (v) wake();
    else { halt(); hush(); }
  });
  onContextLoss(canvas, {
    // A lost GPU stays lost: the page asks for a reload, never retries.
    lost: () => { halt(); hush(); fail(); },
    restored: () => {},
  });
  await pageReady();
  setTimeout(() => power(true), 400);
}
start();
