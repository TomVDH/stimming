// Leaf shadows: late sun through a tree's leaves, dappled on a plaster wall.
// The breeze sways the branches; a tap sends a gust; the pointer casts a shadow.
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange, audioKit, sound } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { onContextLoss } from '../../shared/gl.js';
import { slowTV } from '../../shared/slowtv.js';
import { detail } from '../../shared/detail.js';
import { makeRenderer } from './render.ts';
import { growLeaves, goboWind } from '../../shared/gobo.js';
import { makeSound } from './sound.ts';
import { CASTERS } from './casters.ts';
import { SCENES, makeLight } from './scenes.ts';
mark('libs');

declare global {
  var __leaf: {
    readonly caster: string; readonly busy: boolean; readonly fronts: number;
    readonly view: { x: number; y: number; w: number; h: number; cssW: number; cssH: number };
    gust: (a: number, x: number | null) => void; setBreeze: (v: number) => void;
    showHand: (x: number, y: number) => void; run: (sec: number) => void;
    only: (i: number) => void; over: (o: Record<string, unknown>) => void;
    freeze: (on: boolean) => void; readonly rung: number;
  };
}

const ID = 'leafshadows';
const stage = document.getElementById('stage') as HTMLElement;
const fail = stage.querySelector('.fail') as HTMLElement;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ---------- state ---------- */
const saved: (k: string) => string | null = k => { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } };
const save = (k: string, v: string | number) => { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* private mode */ } };
let breeze = clamp(parseFloat(saved('breeze') ?? '0.35'), 0, 1);
if (!Number.isFinite(breeze)) breeze = 0.35;
let gl: WebGL2RenderingContext | null = null, R: Awaited<ReturnType<typeof makeRenderer>> | null = null, raf = 0, timer = 0, visible = true, last = 0, frameNo = 0, calm = reduced();
let cssW = 1, cssH = 1, dpr = 1, started = false, lastMove = 0, frozen = false;
// True when the last frame asked for the next one at once.
let atFull = false;
let view = { x: -1.2, y: -0.75, w: 2.4, h: 1.5 };
let drifting = 1;
// The scene: stored; ?scene=<id> picks one.
const sceneArg = new URLSearchParams(location.search).get('scene') ?? saved('scene');
const light = makeLight(SCENES.find(s => s.id === sceneArg) ?? SCENES[0]);

// The caster: ?caster=<id>, else one at random, never the last one twice.
const casterArg = new URLSearchParams(location.search).get('caster');
const caster = CASTERS.find(c => c.id === casterArg) ?? (() => {
  const pool = CASTERS.filter(c => c.id !== saved('caster'));
  return pool[Math.floor(Math.random() * pool.length)];
})();
save('caster', caster.id);

// ?kind= picks a leaf kind from LEAF_KINDS; the default is the toy's own leaf.
const tree = growLeaves(7, { kind: new URLSearchParams(location.search).get('kind') ?? 'default' });
// The wind holds the branch springs, the gust fronts and the phases.
const wind = goboWind(tree);
const fronts = wind.fronts;
// A press held on the wall: a front that stays at the pointer.
const held: { x: number; a: number; f: (typeof fronts)[number] | null } = { x: 0, a: 0, f: null };
let qaOnly: number | undefined, qaOver: Record<string, unknown> = {};

// The hand: where it is, where it goes, how present, its angle and splay.
const hand = { x: 0.3, y: -0.2, tx: 0.3, ty: -0.2, vx: 0, vy: 0, a: 0, ta: 0, ang: 0, splay: 0.5, over: false };

// Left alone, the breeze eases out and the loop stops.
const tv = slowTV({
  toy: ID,
  // Input that skips poke() restarts the loop too.
  onWake: () => { if (!raf && !timer) { last = performance.now(); schedule(); } },
});

/* ---------- bar ---------- */
const ui = initPage({ id: ID, bar: {
  choice: {
    label: 'Scene', display: 'stepper', value: light.scene.id,
    options: SCENES.map(s => ({ value: s.id, label: s.label })),
    onPick: v => { const s = SCENES.find(x => x.id === v); if (s) { light.set(s); save('scene', s.id); poke(); } },
  },
  actions: [
    { verb: 'gust', key: 'Space', onPress: () => gust() },
  ],
  slider: { label: 'Breeze', min: 0, max: 1, step: 0.01, value: breeze, onInput: v => {
    const was = breeze;
    breeze = v; save('breeze', v);
    // Reduced motion: a move of the slider gives one soft sway.
    if (calm && Math.abs(v - was) > 0.02) gust(0.25);
    poke();
  } },
  quality: true,
  dev: tv.devRows(),
  keys: [['move', 'cast a shadow'], ['click', 'send a gust'], ['Space', 'gust']],
  help: [
    ['move', 'Move over the wall to cast a shadow'],
    ['click', 'Tap to send a gust through the leaves'],
    ['Space', 'Press Space for a gust'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set([' ']), sleepMs: 1500 });
const snd = makeSound(kit);

/* ---------- GL ---------- */
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
// Rungs: the pixel ratio, then fewer blur taps, then a smaller bloom.
const D = detail({ maxDpr: 2, budget: 2.4e6, steps: 3, settle: 2, onChange: () => resize(true) });

// The view: 1.5 m of wall tall on a wide stage, 1.25 m wide on a narrow one.
function fitView() {
  const mpp = Math.max(1.5 / cssH, 1.25 / cssW);
  const w = cssW * mpp, h = cssH * mpp;
  // A tall stage slides right, so the near sprig stays in the shot.
  const cx = clamp((1 - cssW / cssH) * 0.8, 0, 0.42);
  view = { x: cx - w / 2, y: -h / 2, w, h };
}
let sizeKey = '';
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = D.dpr(cssW, cssH);
  const key = [cssW, cssH, dpr, D.rung].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  fitView();
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr), view);
  draw();
}

/* ---------- gusts ---------- */
// A gust front runs in from the left; at a tap it starts just upwind.
function gust(a = 1, x: number | null = null) {
  const x0 = x === null ? view.x - 0.6 : x - 0.35;
  wind.gust(x0, a * (calm ? 0.45 : 1));
  snd.gust({ a, pan: clamp((x0 - (view.x + view.w / 2)) / view.w * 2, -1, 1) });
  poke();
}

/* ---------- the branches ---------- */
// Each branch is a damped spring: the wind leans it and buffets it.
// Falling asleep, or reduced motion: more damping.
const stepBranches: (dt: number) => ReturnType<typeof wind.springs> = dt => wind.springs(dt, calm ? 0 : breeze * drifting, { settle: 1 - drifting, calm });

/* ---------- the held wind ---------- */
// A press held 260 ms, or dragged, pulls the wind along under the pointer.
function stepHeld(dt: number, now: number) {
  const on = pointer.id !== null && (pointer.drag || now - pointer.at > 260);
  if (on) tv.touch();
  held.x = hand.tx;
  held.a += ((on ? (calm ? 0.25 : 0.55) : 0) - held.a) * (1 - Math.exp(-dt / 0.6));
  if (held.a < 0.01) {
    if (held.f) { const i = fronts.indexOf(held.f); if (i >= 0) fronts.splice(i, 1); held.f = null; }
    return;
  }
  if (!held.f || !fronts.includes(held.f)) { held.f = { x: held.x, a: 0, age: 0 }; fronts.push(held.f); }
  // advance() moves and fades every front: pre-set this one against that.
  held.f.x = held.x - 2.3 * dt;
  held.f.a = held.a * Math.exp(dt / 3.2);
}

/* ---------- the hand ---------- */
// The arm reaches in from a shoulder below the lower right.
function armAngle() {
  const sx = view.x + view.w * 1.15, sy = view.y - view.h * 0.55;
  return Math.atan2(-(hand.x - sx), hand.y - sy) + 0.12;
}
function stepHand(dt: number) {
  // A soft spring: the shadow trails the pointer a little.
  const k = 1 - Math.exp(-dt / 0.055);
  const ox = hand.x, oy = hand.y;
  hand.x += (hand.tx - hand.x) * k;
  hand.y += (hand.ty - hand.y) * k;
  const sp = dt > 0 ? Math.hypot(hand.x - ox, hand.y - oy) / dt : 0;
  hand.a += (hand.ta - hand.a) * (1 - Math.exp(-dt / 0.12));
  hand.ang += (armAngle() - hand.ang) * (1 - Math.exp(-dt / 0.2));
  // Fingers spread as the hand sweeps.
  hand.splay += (0.45 + 0.7 * Math.min(1, sp / 0.9) - hand.splay) * (1 - Math.exp(-dt / 0.25));
  return Math.abs(hand.ta - hand.a) > 0.002 || sp > 0.004 || Math.abs(hand.tx - hand.x) + Math.abs(hand.ty - hand.y) > 0.0005;
}

/* ---------- frame state ---------- */
// The light comes from the scene: src/scenes.ts.
function state() {
  const Lt = light.frame();
  return {
    br: wind.pack(), pt: wind.pt, pf: wind.pf, frameNo,
    hand: [hand.x, hand.y, hand.a, hand.ang], splay: hand.splay,
    sun: Lt.sun, lean: Lt.lean, tint: Lt.tint, pool: Lt.pool,
    sunC: Lt.sunC, skyC: Lt.skyC, bounce: Lt.bounce, bump: 4,
    only: qaOnly, expo: Lt.expo, bloomK: 0.22, bloomLevels: D.rung >= 3 ? 3 : 5, taps: D.rung >= 2 ? 0.6 : 1,
    ...qaOver,
  };
}
function draw() { if (R) R.frame(state()); }

/* ---------- frame loop ---------- */
// Lively while a gust runs or the hand moves; drifting at 30 fps.
function frame(now: number) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const t0 = performance.now();
  const dt = frozen ? 0 : Math.max(0, Math.min(1 / 15, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    // The breeze eases out over 2 s in the run-out.
    drifting = Math.max(0, 1 - tv.outMs / 2000);
    // The sound falls to a low bed in calm.
    const near = tv.level;
    const amb = calm ? 0 : breeze * drifting;
    stepHeld(dt, t0);
    // Slow motion under reduced motion: the leaves sway, they do not shiver.
    const { mean, motion } = wind.advance(dt, { amb, settle: 1 - drifting, calm, pace: calm ? 0.45 : 1, right: view.x + view.w + 6 });
    const handMoving = stepHand(dt);
    const lightMoving = light.step(dt, mean, calm);
    snd.frame({ breeze: amb, mean, fronts, view, g: wind.gph, level: near });
    draw();
    // The drift runs at 30 fps on purpose, so the slow-frame watch skips it.
    if (atFull) D.frame(dt);
    frameNo++;
    lively = fronts.length > 0 || handMoving || lightMoving || t0 - lastMove < 400;
    again = amb > 0 || lively || motion > 2e-4;
  } finally {
    // A thrown error still leaves the loop able to wake.
    atFull = lively;
    if (again) schedule(lively ? 0 : t0 + 34 - performance.now()); else rest();
  }
}
function rest() { snd.quiet(); kit.rest(() => !raf && !timer && !snd.busy); }
// One frame at most is ever pending, so loops never stack.
function schedule(delay = 0) {
  if (raf || timer || !visible || !gl || !started) return;
  if (delay > 4) timer = setTimeout(() => { timer = 0; schedule(); }, delay - 2);
  else raf = requestAnimationFrame(frame);
}
function poke() {
  tv.touch();
  if (!raf && !timer) last = performance.now();
  if (timer) { clearTimeout(timer); timer = 0; }
  schedule();
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }

/* ---------- pointer ---------- */
// A press turns into a drag after 8 px, or a hold after 260 ms; otherwise a tap.
// A mouse shows the hand on hover; touch shows it while the finger is down.
const pointer: { id: number | null; x0: number; y0: number; drag: boolean; at: number; touch: boolean } = { id: null, x0: 0, y0: 0, drag: false, at: 0, touch: false };
const local: (e: PointerEvent) => number[] = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const onWall: (e: PointerEvent) => boolean = e => e.target === canvas || e.target === stage;
function aim(x: number, y: number) {
  hand.tx = view.x + x / cssW * view.w;
  hand.ty = view.y + (1 - y / cssH) * view.h;
  // The first sight of the hand starts where the pointer is.
  if (hand.a < 0.02) { hand.x = hand.tx; hand.y = hand.ty; hand.ang = armAngle(); }
  lastMove = performance.now();
  poke();
}
stage.addEventListener('pointermove', e => {
  const [x, y] = local(e);
  if (e.pointerId === pointer.id) {
    if (!pointer.drag && Math.hypot(x - pointer.x0, y - pointer.y0) > 8) pointer.drag = true;
    aim(x, y);
    return;
  }
  if (e.pointerType !== 'mouse' || pointer.id !== null) return;
  hand.ta = onWall(e) ? 1 : 0;
  if (onWall(e)) aim(x, y); else poke();
});
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && pointer.id === null) { hand.ta = 0; poke(); } });
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !R || pointer.id !== null || !onWall(e)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  const [x, y] = local(e);
  Object.assign(pointer, { id: e.pointerId, x0: x, y0: y, drag: false, at: performance.now(), touch: e.pointerType !== 'mouse' });
  hand.ta = 1;
  aim(x, y);
});
function endPointer(e: PointerEvent) {
  if (e.pointerId !== pointer.id) return;
  const tap = !pointer.drag && e.type === 'pointerup' && performance.now() - pointer.at < 260;
  pointer.id = null;
  if (pointer.touch) hand.ta = 0;
  if (tap) gust(0.85, view.x + pointer.x0 / cssW * view.w);
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPointer as EventListener));

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) { last = performance.now(); schedule(); }
  else { halt(); snd.quiet(true); }
});
onReducedChange(on => { calm = on; poke(); });
sound.onChange(on => { if (on) poke(); else snd.quiet(true); });
new ResizeObserver(() => resize()).observe(stage);

// ?qa hands the state to a test script.
if (new URLSearchParams(location.search).has('qa')) globalThis.__leaf = {
  get caster() { return caster.id; },
  get busy() { return !!(raf || timer); }, get fronts() { return fronts.length; }, get view() { return { ...view, cssW, cssH }; },
  gust: (a, x) => gust(a, x), setBreeze(v) { breeze = v; poke(); },
  showHand(x, y) { hand.ta = hand.a = 1; hand.tx = hand.x = x; hand.ty = hand.y = y; hand.ang = armAngle(); draw(); },
  // Runs the sim ahead by sec seconds in small steps, then draws.
  run(sec) { for (let s = 0; s < sec; s += 1 / 30) { wind.gph += (0.22 + 0.55 * breeze) / 30; const m = stepBranches(1 / 30).mean; wind.pt += (1.3 + 2.4 * m) / 30; wind.pf += (4.5 + 9 * m) / 30; } draw(); },
  only(i) { qaOnly = i; draw(); }, over(o) { qaOver = o; draw(); }, freeze(on) { frozen = on; if (!on) poke(); }, get rung() { return D.rung; },
};

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl, { tree, caster });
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
  // The first frame shows the breeze already under way.
  for (let i = 0; i < 90; i++) stepBranches(1 / 30);
  resize(true);
  draw();
  gl!.finish();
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
