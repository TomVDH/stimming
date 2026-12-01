// Carillon: strike the batons; each one rings a bell in the frame above.
// Nothing drifts. The loop runs only while a bell, a clapper or a baton moves.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound, fitCanvas, onQuality } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { COUNT, size, partialDecay, swingPeriod, swingSettle, KEY_NOTE, NATURALS, BATONS, SLOT, ROW_SPLIT, batonAt } from './notes.js';
import { bellVoice } from './voice.js';
mark('libs');

const ID = 'beiaard';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- bar ---------- */
const ui = initPage({ id: ID, bar: {
  quality: true,
  keys: [['press', 'ring'], ['drag', 'run'], ['Z-M Q-I', 'notes']],
  help: [
    ['press', 'Press a baton to ring its bell'],
    ['drag', 'Drag across the batons to play a run'],
    ['Z-M', 'Press keys Z to M for the low octave; S D G H J are its sharps'],
    ['Q-I', 'Press keys Q to I for the high octave; 2 3 5 6 7 are its sharps'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([...KEY_NOTE.keys(), ...[...KEY_NOTE.keys()].map(k => k.toUpperCase())]), noiseSeconds: 0, sleepMs: 600 });
const voice = bellVoice(kit);

/* ---------- state ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
const ctx = canvas.getContext('2d', { alpha: false });
const bg = document.createElement('canvas');
let w = 1, h = 1, dpr = 1, raf = 0, last = 0, visible = true, started = false, calm = reduced(), frames = 0;
// Per bell: swing angle, swing speed, ring light, seconds since the strike.
const th = new Float32Array(COUNT), om = new Float32Array(COUNT), ring = new Float32Array(COUNT);
const clapT = new Float32Array(COUNT).fill(-1);
// Per baton: how far it is down, and how many fingers or keys hold it.
const dep = new Float32Array(COUNT), held = new Uint8Array(COUNT);
// ?qa hands the state to a test script.
if (new URLSearchParams(location.search).has('qa')) globalThis.__beiaard = { th, ring, dep, held, get frames() { return frames; }, get raf() { return raf; }, kit, voice };

/* ---------- layout ---------- */
// Bells hang in rows, the heaviest in the lowest row. A tall stage gets more rows.
/** @type {{ cx: number, hy: number, W: number, H: number }[]} */
let bells = [];
/** @type {{ y: number, t: number }[]} */
let beams = [];
let L = { kx: 0, ky: 0, kw: 1, kh: 1, U: 1, pier: 0, top: 0, sill: 0 };
function rowsFor(aspect) {
  const cuts = aspect > 1.15 ? [7, 15, 25] : aspect > 0.7 ? [5, 11, 17, 25] : [4, 9, 14, 19, 25];
  return cuts.map((end, r) => Array.from({ length: end - (cuts[r - 1] || 0) }, (_, n) => (cuts[r - 1] || 0) + n));
}
function layout() {
  const c = ui.cover?.() || { top: 0, bottom: 0 };
  const kw = Math.min(w - 28, 1080), kh = clamp(h * 0.24, 84, 190);
  const ky = h - (c.bottom || 0) - 14 - kh;
  const sill = ky - clamp(h * 0.07, 22, 60);
  const top = (c.top || 0) + 8;
  const pier = clamp(w * 0.06, 16, 70);
  const rows = rowsFor(w / h);
  const GAP = 1.18, HEAD = 0.34, TALL = 0.95;
  const wide = w - 2 * pier - 16, tall = Math.max(60, sill - top - 8);
  const rowW = rows.map(r => r.reduce((s, i) => s + size(i), 0) * GAP);
  const rowH = rows.map(r => size(r[0]) * TALL + HEAD);
  // A stage with no size yet still gets a drawable bell.
  const U = Math.max(4, Math.min(wide / Math.max(...rowW), tall / rowH.reduce((a, b) => a + b, 0)));
  bells = new Array(COUNT);
  beams = [];
  // The smallest bells take the top beam.
  let y = top + (tall - rowH.reduce((a, b) => a + b, 0) * U) * 0.4;
  for (let r = rows.length - 1; r >= 0; r--) {
    const t = 0.11 * U;
    beams.push({ y, t });
    let x = (w - rowW[r] * U) / 2;
    for (const i of rows[r]) {
      const cell = size(i) * GAP * U;
      bells[i] = { cx: x + cell / 2, hy: y + t + 0.08 * U, W: size(i) * U, H: size(i) * U * TALL };
      x += cell;
    }
    y += rowH[r] * U;
  }
  L = { kx: (w - kw) / 2, ky, kw, kh, U, pier, top, sill };
}

/* ---------- the still picture: square, louvres, frame ---------- */
// A fixed seed keeps the same square on every visit.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function paintStill() {
  bg.width = canvas.width; bg.height = canvas.height;
  const g = bg.getContext('2d', { alpha: false });
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { pier, sill, U } = L;
  // Dusk sky, warm at the roofs.
  const horizon = sill * 0.78;
  const sky = g.createLinearGradient(0, 0, 0, sill);
  sky.addColorStop(0, 'oklch(0.42 0.08 275)');
  sky.addColorStop(0.45, 'oklch(0.62 0.1 330)');
  sky.addColorStop(0.8, 'oklch(0.82 0.12 65)');
  sky.addColorStop(1, 'oklch(0.62 0.1 50)');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, sill);
  // The square: stepped gables against the sky, a few windows lit.
  const rnd = rng(1561);
  const unit = clamp(U * 0.5, 22, 64);
  for (let x = pier - unit; x < w - pier + unit;) {
    const hw = unit * (0.9 + rnd() * 0.7), body = horizon - unit * (1.3 + rnd() * 1.1);
    const steps = 3 + Math.floor(rnd() * 3), sh = unit * 0.22, sw = hw / (2 * steps + 1);
    g.fillStyle = `oklch(${0.2 + rnd() * 0.06} 0.03 ${280 + rnd() * 40})`;
    g.beginPath();
    g.moveTo(x, sill); g.lineTo(x, body);
    for (let s = 1; s <= steps; s++) { g.lineTo(x + sw * s, body - sh * (s - 1)); g.lineTo(x + sw * s, body - sh * s); }
    for (let s = steps; s >= 1; s--) { g.lineTo(x + hw - sw * s, body - sh * s); g.lineTo(x + hw - sw * s, body - sh * (s - 1)); }
    g.lineTo(x + hw, body); g.lineTo(x + hw, sill);
    g.fill();
    const cols = Math.max(2, Math.round(hw / (unit * 0.3))), ww = hw / (cols * 2 + 1);
    for (let row = 0; row < 4; row++) for (let col = 0; col < cols; col++) {
      const lit = rnd() < 0.3;
      g.fillStyle = lit ? `oklch(${0.78 + rnd() * 0.1} 0.13 ${70 + rnd() * 20})` : 'oklch(0.15 0.02 280)';
      g.fillRect(x + ww * (1 + col * 2), body + unit * (0.16 + row * 0.36), ww, unit * 0.2);
    }
    x += hw + 1;
  }
  // Louvre boards: the square shows in the gaps.
  const period = clamp(sill / 15, 16, 34);
  for (let y = -period * 0.3; y < sill; y += period) {
    const b = g.createLinearGradient(0, y, 0, y + period * 0.5);
    b.addColorStop(0, 'oklch(0.34 0.04 60)');
    b.addColorStop(0.12, 'oklch(0.2 0.025 60)');
    b.addColorStop(1, 'oklch(0.11 0.02 60)');
    g.fillStyle = b;
    g.fillRect(0, y, w, period * 0.5);
  }
  // Stone piers at both sides.
  for (const [x0, x1] of [[0, pier], [w - pier, w]]) {
    const s = g.createLinearGradient(x0, 0, x1, 0);
    const inner = x0 === 0 ? 1 : 0;
    s.addColorStop(inner, 'oklch(0.3 0.02 70)');
    s.addColorStop(1 - inner, 'oklch(0.14 0.015 70)');
    g.fillStyle = s;
    g.fillRect(x0, 0, pier, sill);
  }
  // The cabin wall under the sill.
  const wall = g.createLinearGradient(0, sill, 0, h);
  wall.addColorStop(0, 'oklch(0.22 0.03 60)');
  wall.addColorStop(1, 'oklch(0.1 0.02 60)');
  g.fillStyle = wall;
  g.fillRect(0, sill, w, h - sill);
  g.fillStyle = 'oklch(0.42 0.05 65)';
  g.fillRect(0, sill, w, 2);
  // The oak frame: one beam per row of bells, a post at each pier.
  for (const b of beams) oak(g, pier * 0.6, b.y, w - pier * 1.2, b.t, false);
  const postW = Math.max(6, U * 0.1);
  oak(g, pier - postW * 0.2, beams[0].y, postW, sill - beams[0].y, true);
  oak(g, w - pier - postW * 0.8, beams[0].y, postW, sill - beams[0].y, true);
  // One work lamp on the right pier warms the cabin.
  const lx = w - pier * 0.5, ly = sill * 0.62, lr = Math.max(w, h) * 0.6;
  g.globalCompositeOperation = 'lighter';
  const lamp = g.createRadialGradient(lx, ly, 0, lx, ly, lr);
  lamp.addColorStop(0, 'oklch(0.5 0.1 70 / 0.5)');
  lamp.addColorStop(0.25, 'oklch(0.4 0.09 65 / 0.16)');
  lamp.addColorStop(1, 'oklch(0.3 0.08 60 / 0)');
  g.fillStyle = lamp;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'oklch(0.95 0.08 85)';
  g.beginPath(); g.arc(lx, ly, Math.max(3, U * 0.035), 0, Math.PI * 2); g.fill();
  // Dark corners keep the eye on the bells.
  const vg = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'oklch(0 0 0 / 0)');
  vg.addColorStop(1, 'oklch(0 0 0 / 0.5)');
  g.fillStyle = vg;
  g.fillRect(0, 0, w, h);
}
function oak(g, x, y, bw, bh, upright) {
  const o = upright ? g.createLinearGradient(x, 0, x + bw, 0) : g.createLinearGradient(0, y, 0, y + bh);
  o.addColorStop(0, 'oklch(0.44 0.07 62)');
  o.addColorStop(0.2, 'oklch(0.33 0.06 58)');
  o.addColorStop(1, 'oklch(0.19 0.04 55)');
  g.fillStyle = o;
  g.fillRect(x, y, bw, bh);
}

/* ---------- the moving parts ---------- */
// The clapper flies to the lip, then falls back; a heavy one takes longer.
function clapAt(i) {
  const t = clapT[i];
  if (t < 0) return 0;
  const up = 0.03 + 0.05 * size(i);
  return t < up ? t / up : Math.exp(-(t - up) / (0.1 + 0.3 * size(i)));
}
const batonTop = b => L.ky + (b.sharp ? 0 : ROW_SPLIT * L.kh + 4) + dep[b.i] * L.kh * 0.05;

function drawBell(i) {
  const b = bells[i], { W, H } = b, c = clapAt(i);
  ctx.save();
  ctx.translate(b.cx, b.hy);
  // The bolt from the beam to the crown.
  ctx.fillStyle = 'oklch(0.2 0.02 60)';
  ctx.fillRect(-W * 0.05, -W * 0.1, W * 0.1, W * 0.12);
  ctx.rotate(th[i]);
  // The clapper ball shows under the lip; the wire pulls it to the left.
  const bx = -c * W * 0.33, by = H + W * 0.05 - c * W * 0.06;
  ctx.strokeStyle = 'oklch(0.16 0.01 60)';
  ctx.lineWidth = Math.max(1.5, W * 0.035);
  ctx.beginPath(); ctx.moveTo(0, H * 0.3); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = 'oklch(0.24 0.015 60)';
  ctx.beginPath(); ctx.arc(bx, by, W * 0.075, 0, Math.PI * 2); ctx.fill();
  // The profile: crown, shoulder, waist, and the flare to the lip.
  ctx.beginPath();
  ctx.moveTo(-W * 0.15, 0);
  ctx.bezierCurveTo(-W * 0.3, 0, -W * 0.3, H * 0.2, -W * 0.31, H * 0.36);
  ctx.bezierCurveTo(-W * 0.33, H * 0.7, -W * 0.4, H * 0.86, -W * 0.5, H);
  ctx.lineTo(W * 0.5, H);
  ctx.bezierCurveTo(W * 0.4, H * 0.86, W * 0.33, H * 0.7, W * 0.31, H * 0.36);
  ctx.bezierCurveTo(W * 0.3, H * 0.2, W * 0.3, 0, W * 0.15, 0);
  ctx.closePath();
  const m = ctx.createLinearGradient(-W * 0.5, 0, W * 0.5, 0);
  m.addColorStop(0, 'oklch(0.2 0.04 70)');
  m.addColorStop(0.26, 'oklch(0.42 0.08 75)');
  m.addColorStop(0.62, 'oklch(0.62 0.11 80)');
  m.addColorStop(0.74, 'oklch(0.78 0.1 85)');
  m.addColorStop(0.86, 'oklch(0.5 0.1 72)');
  m.addColorStop(1, 'oklch(0.26 0.05 65)');
  ctx.fillStyle = m;
  ctx.fill();
  // The top is in shade; the lamp reaches the lower half.
  const sh = ctx.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'oklch(0.1 0.02 60 / 0.55)');
  sh.addColorStop(0.6, 'oklch(0.1 0.02 60 / 0)');
  ctx.fillStyle = sh;
  ctx.fill();
  // Two cast bands and the dark lip.
  ctx.strokeStyle = 'oklch(0.18 0.04 65 / 0.6)';
  ctx.lineWidth = Math.max(1, W * 0.014);
  ctx.beginPath();
  ctx.moveTo(-W * 0.305, H * 0.3); ctx.lineTo(W * 0.305, H * 0.3);
  ctx.moveTo(-W * 0.41, H * 0.87); ctx.lineTo(W * 0.41, H * 0.87);
  ctx.stroke();
  ctx.fillStyle = 'oklch(0.16 0.03 60 / 0.75)';
  ctx.fillRect(-W * 0.5, H * 0.965, W, H * 0.035);
  // A ringing bell holds a warm light that fades with its sound.
  if (ring[i] > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(0, H * 0.62, 0, 0, H * 0.62, W * 0.8);
    const a = Math.min(1, ring[i]) * 0.4;
    gl.addColorStop(0, `oklch(0.8 0.13 80 / ${a})`);
    gl.addColorStop(1, 'oklch(0.6 0.12 70 / 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(-W * 0.8, -W * 0.2, W * 1.6, H + W * 0.4);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function drawWires() {
  ctx.lineWidth = 1;
  for (const b of BATONS) {
    const bell = bells[b.i], c = clapAt(b.i);
    const x0 = bell.cx - c * bell.W * 0.33, y0 = bell.hy + bell.H + bell.W * 0.05;
    const lit = Math.min(1, ring[b.i]);
    ctx.strokeStyle = `oklch(${0.55 + 0.3 * lit} 0.04 80 / ${0.28 + 0.5 * lit})`;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(L.kx + b.x * L.kw, batonTop(b));
    ctx.stroke();
  }
}

function drawBatons() {
  const { kx, ky, kw, kh } = L, slot = SLOT * kw;
  // The keyboard frame.
  const board = ctx.createLinearGradient(0, ky - 10, 0, ky + kh + 10);
  board.addColorStop(0, 'oklch(0.27 0.05 58)');
  board.addColorStop(1, 'oklch(0.15 0.03 55)');
  ctx.fillStyle = board;
  ctx.beginPath(); ctx.roundRect(kx - 10, ky - 10, kw + 20, kh + 20, 8); ctx.fill();
  ctx.fillStyle = 'oklch(0.4 0.06 62)';
  ctx.fillRect(kx - 4, ky - 10, kw + 8, 2);
  for (const pass of [true, false]) for (const b of BATONS) {
    if (b.sharp !== pass) continue;
    const bw = Math.max(5, slot * (b.sharp ? 0.44 : 0.54)), x = kx + b.x * kw - bw / 2;
    const y0 = ky + (b.sharp ? 0 : ROW_SPLIT * kh + 4), len = (b.sharp ? ROW_SPLIT * kh - 4 : (1 - ROW_SPLIT) * kh - 4);
    const d = dep[b.i], y = y0 + d * kh * 0.05, r = bw / 2;
    // The slot the baton moves in.
    ctx.fillStyle = 'oklch(0.09 0.015 55)';
    ctx.beginPath(); ctx.roundRect(x - 1.5, y0 - 1, bw + 3, len + kh * 0.05 + 2, r + 1.5); ctx.fill();
    // Turned wood, round at the hand end; it darkens as it goes down.
    const lum = (b.sharp ? 0.34 : 0.62) - d * 0.1;
    const wood = ctx.createLinearGradient(x, 0, x + bw, 0);
    wood.addColorStop(0, `oklch(${lum * 0.6} 0.06 68)`);
    wood.addColorStop(0.4, `oklch(${lum + 0.1} 0.08 75)`);
    wood.addColorStop(1, `oklch(${lum * 0.55} 0.05 62)`);
    ctx.fillStyle = wood;
    ctx.beginPath(); ctx.roundRect(x, y, bw, len, r); ctx.fill();
    ctx.fillStyle = `oklch(${lum + 0.2} 0.07 80 / 0.5)`;
    ctx.beginPath(); ctx.arc(x + bw * 0.42, y + len - r, r * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawWires();
  // The top row is farthest; the heavy row hangs in front.
  for (let i = COUNT - 1; i >= 0; i--) drawBell(i);
  drawBatons();
}

/* ---------- strike and step ---------- */
let restT = 0;
function strike(i, force = 0.75) {
  const tail = voice.strike(i, force);
  ring[i] = Math.min(1.4, ring[i] + 0.4 + 0.6 * force);
  // The clapper pushes the bell away; reduced motion keeps a small shiver.
  om[i] += force * 0.02 * (2 * Math.PI / swingPeriod(i)) * (calm ? 0.25 : 1);
  clapT[i] = 0;
  dep[i] = 1;
  // The context sleeps once the last bell is silent.
  if (tail > 0) {
    clearTimeout(restT);
    restT = setTimeout(() => kit.rest(() => !voice.busy()), voice.tail() * 1000 + 100);
  }
  wake();
}
function step(dt) {
  let busy = false;
  for (let i = 0; i < COUNT; i++) {
    if (th[i] || om[i]) {
      const w0 = 2 * Math.PI / swingPeriod(i), tau = swingSettle(i) / 4.6 * (calm ? 0.4 : 1);
      om[i] -= w0 * w0 * th[i] * dt;
      om[i] *= Math.exp(-dt / tau);
      th[i] = (th[i] + om[i] * dt) * Math.exp(-dt / tau);
      if (Math.abs(th[i]) < 2e-4 && Math.abs(om[i]) < 2e-3) th[i] = om[i] = 0;
      else busy = true;
    }
    if (ring[i]) {
      ring[i] *= Math.exp(-dt / (partialDecay(i, 0) / 6));
      if (ring[i] < 0.01) ring[i] = 0; else busy = true;
    }
    if (clapT[i] >= 0) {
      clapT[i] += dt;
      if (clapT[i] > 0.1 && clapAt(i) < 0.01) clapT[i] = -1; else busy = true;
    }
    if (held[i]) { dep[i] = 1; busy = true; }
    else if (dep[i]) {
      dep[i] *= Math.exp(-dt * 16);
      if (dep[i] < 0.004) dep[i] = 0; else busy = true;
    }
  }
  return busy;
}

/* ---------- frame loop ---------- */
function frame(now) {
  raf = 0;
  if (!visible || !started) return;
  // A frame stamp can predate the wake, so dt never goes below zero.
  const dt = Math.max(0, Math.min(1 / 30, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true;
  try {
    again = step(dt);
    draw();
    frames++;
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (again) schedule();
  }
}
// One frame at most is ever pending, so loops never stack.
function schedule() {
  if (raf || !visible || !started) return;
  raf = requestAnimationFrame(frame);
}
function wake() {
  if (!raf) last = performance.now();
  schedule();
}

/* ---------- pointer: press a baton or a bell; drag to run ---------- */
const pointers = new Map();
function targetAt(e) {
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const i = batonAt((x - L.kx) / L.kw, (y - L.ky) / L.kh);
  if (i >= 0) return { i, baton: true };
  // The heavy row is in front, so it takes the press first.
  for (let n = 0; n < COUNT; n++) {
    const b = bells[n];
    if (Math.abs(x - b.cx) <= b.W / 2 && y >= b.hy && y <= b.hy + b.H * 1.08) return { i: n, baton: false };
  }
  return { i: -1, baton: false };
}
function release(ptr) {
  if (ptr.baton && ptr.i >= 0 && held[ptr.i]) held[ptr.i]--;
}
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !started || (e.target !== canvas && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const t = targetAt(e);
  pointers.set(e.pointerId, { ...t, x: e.clientX, y: e.clientY, at: e.timeStamp });
  if (t.i < 0) return;
  if (t.baton) held[t.i]++;
  strike(t.i);
});
stage.addEventListener('pointermove', e => {
  const ptr = pointers.get(e.pointerId);
  if (!ptr) return;
  const t = targetAt(e);
  // A fast hand strikes harder.
  const dt = Math.max(1, e.timeStamp - ptr.at);
  const speed = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) / dt;
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = e.timeStamp;
  if (t.i === ptr.i && t.baton === ptr.baton) return;
  release(ptr);
  ptr.i = t.i; ptr.baton = t.baton;
  if (t.i < 0) { wake(); return; }
  if (t.baton) held[t.i]++;
  strike(t.i, clamp(0.35 + speed * 0.5, 0.35, 1));
});
function endPointer(e) {
  const ptr = pointers.get(e.pointerId);
  if (!ptr) return;
  pointers.delete(e.pointerId);
  release(ptr);
  wake();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));

/* ---------- keys: Z to M and Q to I ---------- */
const keysDown = new Map();
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !started) return;
  if (/** @type {Element} */ (e.target).closest?.('input, textarea, select, [contenteditable]')) return;
  const i = KEY_NOTE.get(e.key.toLowerCase());
  if (i === undefined || keysDown.has(e.code)) return;
  keysDown.set(e.code, i);
  held[i]++;
  strike(i);
});
function keyUp(code) {
  const i = keysDown.get(code);
  if (i === undefined) return;
  keysDown.delete(code);
  if (held[i]) held[i]--;
  wake();
}
addEventListener('keyup', e => keyUp(e.code));
// A lost window never gets the keyup.
addEventListener('blur', () => { for (const code of [...keysDown.keys()]) keyUp(code); });

/* ---------- life cycle ---------- */
function resize() {
  const f = fitCanvas(canvas);
  w = f.w; h = f.h; dpr = f.dpr;
  layout();
  paintStill();
  draw();
}
whenVisible(stage, on => {
  visible = on;
  if (on) { wake(); return; }
  cancelAnimationFrame(raf); raf = 0;
  for (const p of pointers.values()) release(p);
  pointers.clear();
  for (const code of [...keysDown.keys()]) keyUp(code);
  clearTimeout(restT);
  voice.hush();
  kit.rest(() => true);
});
onReducedChange(on => { calm = on; wake(); });
sound.onChange(on => { if (!on) voice.hush(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
ui.onCover?.(() => resize());

mark('build');
try {
  if (!ctx || !ctx.roundRect) throw new Error('no canvas 2d');
  resize();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
