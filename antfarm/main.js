// Ant farm: a leafcutter colony behind glass, run as a production line.
// Hold to drop leaves; tap a chamber to call workers; drag the sand to mark a tunnel.
// Plan: docs/plans/antfarm.md. Toy doc: docs/toys/antfarm.md. The production kit: k7.js.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { onContextLoss } from '../shared/gl.js';
import { detail } from '../shared/detail.js';
import { makeFarm, W, H, SURF, GATE_X, K, surfY } from './farm.js';
import { makeRenderer, MAX_SPRITES, SPRITE_FLOATS } from './render.js';
import { makeSound } from './sound.js';
mark('libs');

const ID = 'antfarm';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const store = {
  get(k) { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(`stimming.${ID}.${k}`); } catch { /* private mode */ } },
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Ants draw a little larger than the world's unit, so a figure reads.
const ANT = 1.22;

/* ---------- state ---------- */
const savedSpeed = Number(store.get('dayspeed'));
const st = {
  speed: store.get('dayspeed') !== null && Number.isFinite(savedSpeed) ? clamp(savedSpeed, 0, 100) : 50,
  t: 0, wake: 1, drop: false, dropX: GATE_X, dropT: 0, panX: W / 2, light: 1, night: 0,
};
let F = null;
function newFarm(saved) {
  const f = makeFarm();
  if (!(saved && f.load(saved))) f.fresh();
  f.on('beat', b => snd.chime(panOf(b.x), b.k));
  f.on('land', l => snd.land(panOf(l.x)));
  f.on('dig', p => { if (Math.random() < 0.6) snd.dig(panOf(f.line.places.get(p.face)?.x ?? GATE_X)); });
  return f;
}
function readSave() { try { return JSON.parse(store.get('state') ?? 'null'); } catch { return null; } }
function save() { if (F) store.set('state', JSON.stringify(F.save())); }
const daySpeed = () => 2 ** ((st.speed - 50) / 25);

let gl = null, R = null, raf = 0, timer = 0, visible = true, last = 0, frameNo = 0, calm = reduced();
let cssW = 1, cssH = 1, dpr = 1, started = false, lastInput = 0, saveT = 0;
const view = { s: 3, ox: 0, oy: 0, wide: false };
const sprites = new Float32Array(MAX_SPRITES * SPRITE_FLOATS);
let nSprites = 0;
if (new URLSearchParams(location.search).has('qa')) globalThis.__af = {
  st, view, get F() { return F; }, draw: () => draw(), save, run: secs => { for (let i = 0; i < secs * 30; i++) step(1 / 30); draw(); },
  get loop() { return { raf, timer }; },
};

/* ---------- bar ---------- */
const ui = initPage({ id: ID, bar: {
  actions: [{ verb: 'leaves', key: 'Space', hold: true, onDown: () => holdLeaves(true, null), onUp: () => holdLeaves(false) }],
  slider: { label: 'Day speed', min: 0, max: 100, step: 1, value: st.speed, onInput: v => { st.speed = v; store.set('dayspeed', v); poke(); } },
  quality: true,
  reset: () => resetColony(),
  keys: [['hold', 'leaves'], ['click', 'call'], ['drag', 'tunnel'], ['Space', 'leaves']],
  help: [
    ['hold', 'Hold over the farm to drop leaves where you point'],
    ['click', 'Tap a chamber to call workers there for a while'],
    ['drag', 'Drag across the sand to mark a tunnel; diggers follow it'],
    ['Space', 'Hold Space to drop leaves at the entrance'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ']), sleepMs: 1500 });
const snd = makeSound(kit);
F = newFarm(readSave());

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
const D = detail({ maxDpr: 2, budget: 2.6e6, steps: 2, settle: 2, onChange: () => resize(true) });

let sizeKey = '';
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = D.dpr(cssW, cssH);
  fitView();
  const key = [cssW, cssH, dpr, D.rung].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) { draw(); return; }
  sizeKey = key;
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr));
  draw();
}
// The slab and its frame fit the stage clear of the bar. A tall stage zooms in and pans.
function fitView() {
  const c = ui.cover?.() ?? { top: 0, bottom: 0 };
  const top = c.top + 12, bot = c.bottom + 12;
  const aw = cssW - 24, ah = Math.max(80, cssH - top - bot);
  const FW = W + 18, FH = H + 24;
  let s = Math.min(aw / FW, ah / FH);
  // A portrait stage shows the slab larger and pans along it.
  if (cssW < cssH * 0.9) s = Math.max(s, Math.min(ah * 0.62 / FH, cssW / 150));
  view.s = s;
  view.wide = FW * s > cssW;
  const half = cssW / 2 / s;
  st.panX = view.wide ? clamp(st.panX, half - 9, W + 9 - half) : W / 2;
  view.ox = cssW / 2 - st.panX * s;
  view.oy = top + (ah - FH * s) / 2 + 9 * s;
}
const toWorld = (x, y) => [(x - view.ox) / view.s, (y - view.oy) / view.s];
const panOf = x => clamp(((x * view.s + view.ox) / cssW) * 2 - 1, -0.9, 0.9);

/* ---------- day and night ---------- */
// day runs 0 to 1: 0 is dawn, 0.25 noon, 0.5 dusk.
function sky() {
  const sun = Math.sin(F.day * Math.PI * 2);
  const light = smooth(-0.14, 0.32, sun), night = 1 - smooth(-0.26, 0.04, sun);
  const low = smooth(0.04, 0.5, sun);
  const dayC = [1.25, 1.12, 0.95], dusk = [1.15, 0.62, 0.3], moon = [0.11, 0.14, 0.24];
  const lit = dayC.map((v, i) => dusk[i] + (v - dusk[i]) * low);
  const sunC = lit.map((v, i) => moon[i] + (v - moon[i]) * light);
  const skyC = [0.012 + 0.03 * light, 0.012 + 0.026 * light, 0.018 + 0.02 * light];
  st.light = light; st.night = night;
  return { sun: sunC, sky: skyC, lamp: 0.25 + 0.75 * light };
}

/* ---------- the frame state ---------- */
const ch = new Float32Array(48), chK = new Float32Array(48), beats = new Float32Array(24);
function chambers() {
  ch.fill(0); chK.fill(0);
  const L = F.line;
  const list = [...F.chambers, ...F.nooks];
  let n = 0;
  for (const c of list) {
    if (n >= 12) break;
    let fill = 0, extra = 0;
    if (c.kind === K.STORE) fill = L.fill('stack');
    else if (c.kind === K.GARDEN) {
      // The fungus grows with what the garden has made.
      const made = L.stores.get(`${c.id}.food`)?.made ?? 0;
      const goal = 0.36 + 0.3 * Math.min(1, made / 160) + 0.18 * L.fill(`${c.id}.leaf`);
      c.mass = c.mass === undefined ? goal : c.mass + (goal - c.mass) * 0.02;
      fill = c.mass; extra = L.fill(`${c.id}.leaf`);
    } else if (c.kind === K.DUMP) fill = clamp((L.stores.get('d.waste')?.n ?? 0) / 70, 0.04, 1);
    ch.set([c.x, c.y, c.rx, c.ry], n * 4);
    chK.set([c.kind, fill, extra, Math.min(1, (c.called ?? 0) / 4)], n * 4);
    n++;
  }
  return n;
}
function state() {
  const nch = chambers();
  beats.fill(0);
  F.beats.forEach((b, i) => { const a = F.clock - b.t0; if (a < 5) beats.set([b.x, b.y, a, b.k], i * 4); });
  return {
    ...sky(), ox: view.ox * dpr, oy: view.oy * dpr, scale: view.s * dpr,
    t: st.t, mound: F.mound(), night: st.night, ch, chK, nch, beats,
    bloomLevels: D.rung >= 2 ? 3 : 5, bloomK: 0.7, expo: 1.0, frameNo,
  };
}

/* ---------- sprites ---------- */
function put(x, y, ang, size, kind, phase, carry, seed, extra = 0, alpha = 1, glow = 0, tint = 1) {
  if (nSprites >= MAX_SPRITES) return;
  sprites.set([x, y, ang, size, kind, phase, carry, seed, extra, alpha, glow, tint], nSprites * SPRITE_FLOATS);
  nSprites++;
}
const h1 = n => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
// A small heap of items on a chamber floor, the same each frame.
function pile(c, n, kind, x0, spread, size, base = 0) {
  if (!c) return;
  n = Math.min(Math.floor(n), 40);
  for (let i = 0; i < n; i++) {
    const r = h1(i + base), row = Math.floor(Math.sqrt(i * 1.6));
    const x = c.x + x0 * c.rx + (r - 0.5) * spread * (1 - row * 0.12);
    const u = clamp((x - c.x) / c.rx, -0.95, 0.95);
    const fy = c.y + c.ry * Math.sqrt(1 - u * u) - 1.2 - row * size * 0.9 - h1(i + 7 + base) * 0.4;
    put(x, fy, h1(i + 3 + base) * 6.28, size, kind, 0, 0, h1(i + 11 + base));
  }
}
function build() {
  nSprites = 0;
  const L = F.line, mound = F.mound();
  const n = id => L.stores.get(id)?.n ?? 0;
  const ofKind = k => F.chambers.filter(c => c.kind === k);
  // Leaves on the surface; cut pieces wait by the gate.
  for (const l of F.leaves) put(l.x, l.y, l.ang, l.size, 5, 0, 0, l.hue, 1, l.spare ? clamp(l.spare) : 1, l.cut);
  const cut = Math.min(24, Math.floor(n('cut')));
  for (let i = 0; i < cut; i++) {
    const x = GATE_X + 9 + (i % 6) * 1.7 + h1(i) * 0.8, row = Math.floor(i / 6);
    put(x, surfY(x, mound) - 0.6 - row * 0.9, h1(i + 2) * 6.28, 0.75, 6, 0, 0, h1(i + 5));
  }
  // The nursery: larvae, eggs, food. The queen's room: eggs and food by her.
  for (const c of ofKind(K.NURSERY)) {
    pile(c, n(`${c.id}.brood`), 3, -0.3, c.rx * 0.9, 1.2, 1);
    pile(c, n(`${c.id}.egg`), 4, 0.45, c.rx * 0.5, 1, 40);
    pile(c, n(`${c.id}.food`), 7, 0.2, c.rx * 0.5, 0.9, 80);
  }
  const qc = F.chambers.find(c => c.id === F.queenAt);
  if (qc) { pile(qc, n('q.egg'), 4, -0.55, qc.rx * 0.4, 1, 120); pile(qc, n('q.food'), 7, 0.6, qc.rx * 0.3, 0.9, 160); }
  put(F.queen.x, F.queen.y - 0.4, 0, 1.25, 2, 0, 0, 0.5, Math.sin(st.t * 0.8) * 0.3, 1, 0, 1.4);
  // The workers. Each keeps its own lane, so a crowd spreads across the tunnel.
  for (const w of L.workers) {
    const lane = (w.seed - 0.5) * 1.5;
    const x = w.x - Math.sin(w.ang) * lane, y = w.y + Math.cos(w.ang) * lane * 0.6;
    const work = w.state === 'work' ? 0.5 + 0.5 * Math.sin(st.t * 11 + w.seed * 30) : 0;
    put(x, y, w.ang, w.size * ANT, 1, w.walk * 2.4, w.carry ?? 0, w.seed, calm ? 0 : work, 1, 0, w.size);
  }
  for (const f of F.falling) put(f.x, f.y, f.ang, f.size, 5, 0, 0, f.hue, Math.abs(Math.cos(f.t * 2.3)) * 0.8 + 0.2, 1, 0);
  // Marked tunnels: dots of light along the part still to dig.
  const dots = (pts, from, seed) => {
    let s = 0;
    for (let i = 2; i < pts.length; i += 2) {
      const ax = pts[i - 2], ay = pts[i - 1], L2 = Math.hypot(pts[i] - ax, pts[i + 1] - ay);
      for (let d = (3 - (s % 3)) % 3; d < L2; d += 3) if (s + d >= from) put(ax + (pts[i] - ax) * d / L2, ay + (pts[i + 1] - ay) * d / L2, 0, 1, 8, 0, 0, h1(s + d + seed), 0, 0.85);
      s += L2;
    }
  };
  for (const p of F.projects) if (!p.room) dots(p.pts, p.prog + 2, p.prog);
  if (pointer.marking && pointer.path.length >= 4) dots(pointer.path, 0, 3);
}

function draw() {
  if (!R || !F) return;
  if (F.grid.dirty) { R.setGrid(F.grid.data); F.grid.clean(); }
  build();
  R.frame(state(), sprites, nSprites);
}

/* ---------- the clock ---------- */
function step(dt) {
  st.t += dt * (calm ? 0.4 : 1);
  F.day = (F.day + dt * daySpeed() / 300) % 1;
  sky();
  // Ants slow down at night. Reduced motion runs them at an even, slower pace.
  F.line.pace = (0.45 + 0.55 * st.light) * (calm ? 0.6 : 1);
  if (st.drop) {
    st.dropT -= dt;
    if (st.dropT <= 0) { st.dropT = 0.2; F.drop(st.dropX + (Math.random() - 0.5) * 14); }
  }
  F.tick(dt, { calm });
}
const lively = () => pointer.id !== null || st.drop || F.falling.length > 0 || performance.now() - lastInput < 3000;
function frame(now) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const t0 = performance.now();
  const dt = Math.max(0, Math.min(1 / 15, (now - last) / 1000));
  last = Math.max(last, now);
  let again = false, fast = false;
  try {
    const idleFor = (t0 - lastInput) / 1000;
    // The colony sleeps 60 s after the last input; its clock eases to a stop over 2 s.
    st.wake = idleFor > 60 ? Math.max(0, 1 - (idleFor - 60) / 2) : 1;
    step(dt * st.wake);
    let moving = 0, cutting = 0;
    for (const w of F.line.workers) { if (w.path && w.state !== 'work' && w.state !== 'wait') moving++; if (w.state === 'work' && w.task?.id === 'cut') cutting++; }
    snd.frame(dt * st.wake, { moving: moving * st.wake, cutting: cutting * st.wake, night: st.night, pan: panOf(GATE_X) });
    draw();
    D.frame(dt);
    frameNo++;
    saveT += dt;
    if (saveT > 15) { saveT = 0; save(); }
    fast = lively();
    again = st.wake > 0;
  } finally {
    // Drifting frames hold to about 30 fps.
    if (again) schedule(fast ? 0 : t0 + 33 - performance.now()); else rest();
  }
}
function rest() { save(); snd.quiet(); kit.rest(() => !raf && !timer && !snd.busy); }
function schedule(delay = 0) {
  if (raf || timer || !visible || !gl || !started) return;
  if (delay > 4) timer = setTimeout(() => { timer = 0; schedule(); }, delay - 2);
  else raf = requestAnimationFrame(frame);
}
function poke() {
  lastInput = performance.now();
  if (!raf && !timer) last = performance.now();
  if (timer) { clearTimeout(timer); timer = 0; }
  schedule();
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }

/* ---------- the hand ---------- */
function holdLeaves(on, x) {
  st.drop = on;
  if (on) { st.dropX = x ?? GATE_X; st.dropT = 0; }
  poke();
}
function resetColony() {
  store.del('state');
  F = newFarm(null);
  F.grid.clean();
  if (R) R.setGrid(F.grid.data);
  st.panX = W / 2;
  fitView();
  draw();
  poke();
}

// A press: a tap calls a chamber or drops a leaf; a hold drops leaves; a drag marks a tunnel, or pans the air.
const pointer = { id: null, x0: 0, y0: 0, t0: 0, drag: false, held: false, marking: false, panning: false, pan0: 0, path: [], holdT: 0 };
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !R || pointer.id !== null || (e.target !== canvas && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const [x, y] = local(e);
  Object.assign(pointer, { id: e.pointerId, x0: x, y0: y, t0: performance.now(), drag: false, held: false, marking: false, panning: false, pan0: st.panX, path: [] });
  clearTimeout(pointer.holdT);
  pointer.holdT = setTimeout(() => {
    if (pointer.id === null || pointer.drag) return;
    pointer.held = true;
    holdLeaves(true, toWorld(pointer.x0, pointer.y0)[0]);
  }, 260);
  poke();
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== pointer.id) return;
  const [x, y] = local(e);
  if (pointer.held) { st.dropX = toWorld(x, y)[0]; poke(); return; }
  if (!pointer.drag && Math.hypot(x - pointer.x0, y - pointer.y0) > 8) {
    pointer.drag = true;
    clearTimeout(pointer.holdT);
    const [wx, wy] = toWorld(pointer.x0, pointer.y0);
    if (wy > surfY(wx, F.mound()) + 3 && wy < H && wx > 0 && wx < W) { pointer.marking = true; pointer.path = [wx, wy]; }
    else if (view.wide) pointer.panning = true;
  }
  if (pointer.marking) {
    const [wx, wy] = toWorld(x, y), p = pointer.path;
    if (Math.hypot(wx - p[p.length - 2], wy - p[p.length - 1]) > 1.5) p.push(wx, wy);
  } else if (pointer.panning) { st.panX = pointer.pan0 - (x - pointer.x0) / view.s; fitView(); }
  poke();
});
function endPointer(e) {
  if (e.pointerId !== pointer.id) return;
  clearTimeout(pointer.holdT);
  const tap = !pointer.drag && !pointer.held && e.type === 'pointerup';
  if (pointer.held) holdLeaves(false);
  if (pointer.marking && e.type === 'pointerup') {
    const p = F.mark(pointer.path);
    if (p) snd.knock(panOf(pointer.path[0]));
  }
  pointer.id = null; pointer.marking = false; pointer.path = [];
  if (tap) tapAt(pointer.x0, pointer.y0);
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer));
function tapAt(x, y) {
  const [wx, wy] = toWorld(x, y);
  const c = F.chamberAt(wx, wy);
  if (c) { F.call(c); snd.knock(panOf(c.x)); return; }
  // A tap over the surface drops one leaf there.
  if (wx > 0 && wx < W && wy < surfY(wx, F.mound()) + 2 && wy > -10) F.drop(wx);
}
stage.addEventListener('keydown', e => {
  if (!view.wide || e.altKey || e.ctrlKey || e.metaKey) return;
  const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
  if (!d) return;
  e.preventDefault();
  st.panX += d;
  fitView();
  poke();
});

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) { last = performance.now(); schedule(); }
  else { halt(); save(); snd.quiet(); }
});
addEventListener('pagehide', save);
onReducedChange(on => { calm = on; draw(); poke(); });
sound.onChange(on => { if (on) poke(); });
new ResizeObserver(() => resize()).observe(stage);
ui.onCover?.(() => resize(true));

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl);
  F.grid.clean();
  R.setGrid(F.grid.data);
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { halt(); gl = null; R = null; },
  restored: async () => { await setup(); resize(true); poke(); },
  failed: () => fail.removeAttribute('hidden'),
});

mark('build');
try {
  await setup();
  resize(true);
  draw();
  gl.finish();
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
