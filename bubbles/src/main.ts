import { initPage, sound, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';
stage('libs');
const coarse = matchMedia('(pointer: coarse)').matches;
const ui = initPage({ id: 'bubbles', bar: {
  actions: [
    { verb: 'blow', key: 'Space', hold: true, onDown: () => blowStart(), onUp: () => blowEnd() },
    // The toy's own verb: pop. Its key is P.
    { verb: 'clear', label: 'Pop', key: 'P', onPress: () => popAll() },
  ],
  quality: true,
  keys: coarse
    ? [['drag slow', 'one big bubble'], ['drag fast', 'a spray of bubbles'], ['tap', 'pop a bubble']]
    : [['move slow', 'one big bubble'], ['move fast', 'a spray of bubbles'], ['click', 'pop a bubble']],
  // Bar v3 lists every input in How to play: one instruction per row.
  // On touch the builder draws a move as a drag and a click as a tap.
  help: [['move slow', 'Blow one big bubble'], ['move fast', 'Blow a spray of bubbles'], ['click', 'Pop a bubble'],
    ['space', 'Blow a stream of bubbles'], ['P', 'Pop all the bubbles']],
} });
const panel = document.getElementById('air')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease: (t: number) => number = t => t * t * (3 - 2 * t);

/* ---------- the air: panel pixels, y up ---------- */
let W = 640, H = 360, R0 = 40, S = 1, simT = 0, filmT = 0;
const rest = { x: 128, y: 108 };
// Bubbles never grow past a fifth of the short side.
const rCap = () => 0.2 * Math.min(W, H);

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 14, LEAD = 0.004;
let ac: AudioContext = null!, out: GainNode = null!, noise: AudioBuffer = null!, askedAt = -1e9, voices = 0, plipNext = 0, restT = 0;
let breath: GainNode = null!, breathF: AudioParam = null!, breathAt = 0;
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.08 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(comp);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Breath loops underneath, silent until the wand blows.
    const src = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    hp.type = 'highpass';
    hp.frequency.value = 360;
    hp.Q.value = 0.5;
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.Q.value = 0.7;
    breath = ac.createGain();
    breath.gain.value = 0;
    src.connect(hp).connect(lp).connect(breath).connect(out);
    src.start();
    breathF = lp.frequency;
  }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// Once the air is still, the context sleeps until the next gesture.
function doze() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  restT = setTimeout(() => {
    if (!raf && touchId < 0 && !puff.on && ac.state === 'running') ac.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set([' ', 'p', 'P', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Blowing: breathy noise that brightens with the air speed.
function whoosh(v: number) {
  if (!breath) return;
  const x = live() ? clamp(v) : 0;
  if (Math.abs(x - breathAt) < 0.01) return;
  breathAt = x;
  breath.gain.setTargetAtTime(x * 0.16, ac.currentTime, 0.06);
  breathF.setTargetAtTime(700 + 2400 * x, ac.currentTime, 0.08);
}
// Popping: a tiny wet plip, lower for bigger bubbles.
function plip(r: number) {
  const a = live();
  if (!a) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, plipNext);
  // A burst of pops thins to a crackle instead of a wall.
  if (t - t0 > 0.05 || voices >= MAXV) return;
  plipNext = t + 0.02 + Math.random() * 0.016;
  const f = clamp(2100 * (R0 / Math.max(2, r)) ** 0.45, 560, 4200) * jit(0.06), g = level() * jit(0.12);
  // A water drop is a sine that glides quickly upward.
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(f * 0.6, t);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.15 * g, t + 0.002);
  og.gain.setTargetAtTime(0, t + 0.008, 0.012);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.1);
  // The film tearing is a breath of highpassed noise.
  const src = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  hp.type = 'highpass';
  hp.frequency.value = 3800;
  hp.Q.value = 0.7;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.16 * g, t + 0.0008);
  ng.gain.setTargetAtTime(0, t + 0.0008, 0.004);
  src.connect(hp).connect(ng).connect(out);
  src.start(t, Math.random() * 0.9, 0.04);
  track(o, og, ng);
}

/* ---------- the wand: follows the pointer, rests low left ---------- */
const wand = {
  x: 128, y: 108, vx: 0, vy: 0, lt: 0, pt: -1e9, auto: true,
  dx: 0.6, dy: 0.8, tilt: 0, tv: 0, ax: 0, ay: 0, az: 1, flow: 0, rip: 0, ripT: 0, jx: 0, jy: 0,
};
// Space or the arrival puff: breath through the resting ring.
const puff = { on: false, held: false, t: 0, sig: 0, dx: 0.6, dy: 0.8 };
let THREE: typeof import('three') = null!, wq: import('three').Quaternion = null!, axis: import('three').Vector3 = null!, Z: import('three').Vector3 = null!, e1: import('three').Vector3 = null!, e2: import('three').Vector3 = null!;

function stepPuff(dt: number) {
  if (!puff.on) return;
  puff.t += dt;
  const t = puff.t, done = !puff.held && t > 1;
  // A soft start inflates one bubble, then the breath sprays.
  const goal = done ? 0 : t < 0.5 ? lerp(2.2, 6, t / 0.5) : 12 + 4 * Math.sin(t * 7);
  puff.sig += (goal - puff.sig) * (1 - Math.exp(-dt / 0.12));
  if (done && puff.sig < 0.5) { puff.on = false; puff.sig = 0; }
}
function stepWand(dt: number) {
  if (wand.auto) {
    // A critically damped spring carries it home.
    const w = 9;
    wand.vx += (w * w * (rest.x - wand.x) - 2 * w * wand.vx) * dt;
    wand.vy += (w * w * (rest.y - wand.y) - 2 * w * wand.vy) * dt;
    wand.x += wand.vx * dt;
    wand.y += wand.vy * dt;
    if (Math.hypot(rest.x - wand.x, rest.y - wand.y) < 0.2 && Math.hypot(wand.vx, wand.vy) < 3) {
      wand.x = rest.x; wand.y = rest.y; wand.vx = wand.vy = 0;
    }
  } else if (performance.now() - wand.pt > 40) {
    // Speed fades once pointer moves stop arriving.
    const k = Math.exp(-dt / 0.05);
    wand.vx *= k; wand.vy *= k;
    if (Math.hypot(wand.vx, wand.vy) < 1) wand.vx = wand.vy = 0;
  }
  // Air through the ring: the wand's own motion plus any breath.
  wand.jx = puff.on ? puff.dx * puff.sig * R0 : 0;
  wand.jy = puff.on ? puff.dy * puff.sig * R0 : 0;
  const own = wand.auto ? 0 : 1, fx = wand.jx - wand.vx * own, fy = wand.jy - wand.vy * own, sp = Math.hypot(fx, fy);
  const was = wand.flow;
  wand.flow += (sp / R0 - wand.flow) * (1 - Math.exp(-dt / 0.08));
  if (sp > 4) {
    const k = 1 - Math.exp(-dt / 0.06);
    wand.dx += (fx / sp - wand.dx) * k;
    wand.dy += (fy / sp - wand.dy) * k;
    const l = Math.hypot(wand.dx, wand.dy) || 1;
    wand.dx /= l; wand.dy /= l;
  }
  // The ring turns to face the air on a soft spring.
  // A grown film hangs behind it, so the ring stays turned.
  const held = form.pinching ? 1 : smooth(0.45 * R0, 1.1 * R0, rBall(form.V));
  const goal = 1.2 * Math.max(smooth(0.4, 3.5, wand.flow), held), w = 14, z = reduce ? 1 : 0.5;
  wand.tv += (w * w * (goal - wand.tilt) - 2 * z * w * wand.tv) * dt;
  wand.tilt = clamp(wand.tilt + wand.tv * dt, 0, 1.4);
  const s = Math.sin(wand.tilt);
  wand.ax = wand.dx * s; wand.ay = wand.dy * s; wand.az = Math.cos(wand.tilt);
  axis.set(wand.ax, wand.ay, wand.az);
  wq.setFromUnitVectors(Z, axis);
  // Changes in the air set the film rippling.
  wand.rip = Math.min(0.12, wand.rip * Math.exp(-dt * 3) + Math.abs(wand.flow - was) * (reduce ? 0.002 : 0.004));
  wand.ripT += dt * 13;
}

/* ---------- the film on the ring: dome, stretch, pinch ---------- */
// Cap volume on the ring; holds past a hemisphere too.
const vCap: (h: number) => number = h => (Math.PI * h * (3 * R0 * R0 + h * h)) / 6;
const vBall: (r: number) => number = r => (4 / 3) * Math.PI * r * r * r;
const rBall: (v: number) => number = v => Math.cbrt((3 * v) / (4 * Math.PI));
const hRest = () => 0.06 * R0;
// Inverts vCap with Cardano's formula.
function capH(v: number) {
  const p = 3 * R0 * R0, q = (-6 * v) / Math.PI, s = Math.sqrt((q * q) / 4 + (p * p * p) / 27);
  return Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s);
}
// Slow air holds one big film; fast air sprays small ones.
function targetR(sig: number) {
  const k = clamp(Math.log(Math.max(sig, 1e-3) / 3) / Math.log(28 / 3));
  return R0 * Math.exp(lerp(Math.log(2.6), Math.log(0.3), k));
}
const RATE = 34;
const form = {
  V: 0, h: 0, Rb: 0, Re: 0, zc: 0, s: 0, sFlow: 0, beta: 0, pinch: 0, pinching: false, pdur: 0.15,
  hold: 0, jit: 1, seed: Math.random(), acc: 0, tokens: 0,
};
type Merge = { into: Bubble, t: number, e: number, V0: number, K0: number, ang: number, ox: number, oy: number, amp: number };
type Bubble = {
  id: number, x: number, y: number, r: number, vx: number, vy: number, age: number, life: number, seed: number,
  w: number[], wv: number[], pop: number, popDur: number, tear: number, popAt: number,
  merge: Merge | null, fed: boolean, fresh: boolean, dead: boolean, fade: number,
};
let blowing = false, lastBorn: Bubble | null = null;
function resetForm() {
  form.h = hRest();
  form.V = vCap(form.h);
  form.s = form.sFlow = form.pinch = form.hold = form.acc = 0;
  form.pinching = false;
  form.seed = Math.random();
  form.jit = 0.85 + Math.random() * 0.3;
}
function startPinch() {
  if (form.pinching) return;
  form.pinching = true;
  form.pinch = 0;
  form.hold = 0;
  form.Re = rBall(form.V);
  form.pdur = 0.1 + 0.13 * clamp(form.Re / (2 * R0));
}
// The pinched body leaves as a free bubble at the same spot.
function release() {
  const c = form.zc + form.s, own = wand.auto ? 0 : 0.45;
  // Breath carries each bubble off, fanned a little to either side.
  const fan = (Math.random() - 0.5) * 0.5, jx = wand.jx * 0.4, jy = wand.jy * 0.4;
  const b = spawn(wand.x + wand.ax * c, wand.y + wand.ay * c, form.Rb,
    wand.vx * own + jx - jy * fan, wand.vy * own + jy + jx * fan, form.seed);
  // It leaves round but ringing, so it wobbles out of the neck.
  if (b) jolt(b, Math.atan2(wand.ay, wand.ax), 0.13 * Math.hypot(wand.ax, wand.ay) + 0.04, 0);
  lastBorn = b;
  resetForm();
  wand.rip = Math.max(wand.rip, reduce ? 0.04 : 0.09);
}
function spray(rb: number) {
  const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * 0.55 * R0;
  e1.set(1, 0, 0).applyQuaternion(wq);
  e2.set(0, 1, 0).applyQuaternion(wq);
  const off = form.h + rb * 0.9, ca = Math.cos(a) * q, sa = Math.sin(a) * q;
  const x = wand.x + wand.ax * off + e1.x * ca + e2.x * sa, y = wand.y + wand.ay * off + e1.y * ca + e2.y * sa;
  const sp = (14 + 30 * Math.random()) * S, d = Math.random() * TAU, own = wand.auto ? 0 : 0.3;
  const b = spawn(x, y, rb, wand.vx * own + wand.jx * 0.3 + Math.cos(d) * sp, wand.vy * own + wand.jy * 0.3 + Math.sin(d) * sp);
  if (b) { b.life = 5 + Math.random() * 6; jolt(b, Math.random() * TAU, 0.1, 0.05); }
}
function stepBlow(dt: number) {
  const sig = wand.flow;
  blowing = sig > 1.1;
  const flux = 2.6 * Math.PI * R0 * R0 * R0 * (2 + sig), Rt = Math.min(targetR(sig) * form.jit, rCap());
  if (form.pinching) {
    form.pinch += dt / form.pdur;
    if (form.pinch >= 1) release();
  } else if (blowing && Rt < 0.55 * R0) {
    // Fast air breaks the film into a spray.
    if (form.V > vBall(0.7 * R0)) startPinch();
    else {
      const hT = R0 * clamp(0.16 + sig / 80, 0.16, 0.5);
      form.h += (hT - form.h) * (1 - Math.exp(-dt / 0.05));
      form.V = vCap(form.h);
      form.tokens = Math.min(3, form.tokens + RATE * dt);
      form.acc = Math.min(form.acc + flux * dt, vBall(Rt) * 4);
      while (form.tokens >= 1) {
        const rb = Math.max(4, Rt * (0.6 + 0.9 * Math.random() ** 2));
        if (form.acc < vBall(rb)) break;
        form.acc -= vBall(rb);
        form.tokens -= 1;
        spray(rb);
      }
    }
  } else {
    form.acc = 0;
    const vr = vCap(hRest()), lb = lastBorn;
    // The next film waits until the last bubble has cleared the ring.
    const clear = !lb || lb.dead || lb.pop >= 0 || lb.merge || Math.hypot(lb.x - wand.x, lb.y - wand.y) > lb.r + 0.9 * R0;
    if (blowing) { if (clear) form.V += flux * dt; form.hold = 0; }
    else if (form.V > vBall(0.62 * R0)) {
      // A grown film left in still air lets go.
      form.hold += dt;
      if (form.hold > 0.18) startPinch();
    } else form.V = vr + (form.V - vr) * Math.exp(-dt * 5);
    if (blowing && rBall(form.V) >= Rt) startPinch();
    form.h = capH(form.V);
  }
  shape(dt);
}
// Body sphere through the ring, pushed out by stretch and pinch.
function shape(dt: number) {
  const h = Math.max(form.h, 0.02 * R0), Rd = (R0 * R0 + h * h) / (2 * h);
  const b0 = 2 * Math.asin(Math.sqrt(clamp(h / (2 * Rd)))), e = form.pinching ? ease(clamp(form.pinch)) : 0;
  // Pinching rounds the body to the radius of its volume.
  form.Rb = form.pinching ? lerp(Rd, form.Re, e) : Rd;
  form.zc = h - form.Rb;
  // Moving air stretches a grown bubble away from the ring.
  const sT = form.pinching ? form.sFlow : form.Rb * 0.32 * smooth(0.9, 2.2, h / R0) * smooth(1, 6, wand.flow) * (reduce ? 0.5 : 1);
  form.sFlow += (sT - form.sFlow) * (1 - Math.exp(-dt / 0.12));
  form.beta = lerp(b0, Math.PI * 0.985, e);
  const sb = Math.sin(form.beta / 2);
  // The neck lengthens as it pinches.
  form.s = Math.max(form.sFlow, 2 * form.Rb * sb * sb - h + 0.85 * R0 * e);
}
// Bursts whatever the ring holds, for P.
function burstForm() {
  const r = form.pinching ? form.Rb : rBall(form.V);
  if (r < 0.5 * R0) return;
  const c = Math.max(0, form.s + form.h - r), b = spawn(wand.x + wand.ax * c, wand.y + wand.ay * c, r, 0, 0, form.seed);
  if (b) startPop(b);
  resetForm();
}

/* ---------- bubbles ---------- */
const MAXB = 140, CAP = 200, MAXD = 900;
const bubbles: Bubble[] = [];
let nextId = 1;
function spawn(x: number, y: number, r: number, vx: number, vy: number, seed = Math.random()) {
  let n = 0, old: Bubble | null = null;
  for (const b of bubbles) if (b.pop < 0 && !b.merge) { n++; if (!old || b.age > old.age) old = b; }
  if (n >= MAXB && old) startPop(old);
  if (bubbles.length >= CAP) return null;
  const b = {
    id: nextId++, x, y, r, vx, vy, age: 0, life: 8 + Math.random() * 7, seed,
    w: [0, 0, 0, 0], wv: [0, 0, 0, 0], pop: -1, popDur: 0, tear: 0, popAt: Infinity,
    merge: null, fed: false, fresh: true, dead: false, fade: 1,
  };
  bubbles.push(b);
  return b;
}
function cull(i: number) {
  bubbles[i].dead = true;
  bubbles[i] = bubbles[bubbles.length - 1];
  bubbles.pop();
}
function startPop(b: Bubble, ang?: number) {
  if (b.pop >= 0 || b.merge || b.dead) return;
  b.pop = 0;
  b.popDur = lerp(0.075, 0.15, clamp(b.r / (2.5 * R0)));
  b.tear = ang ?? Math.random() * TAU;
  droplets(b);
  plip(b.r);
}
// Wobble: two stretch modes and two three-lobed ones, each a damped spring.
function wobble(b: Bubble, dt: number) {
  const z = reduce ? 0.4 : 0.09, w = Math.min(70, 15 * (R0 / Math.max(3, b.r)) ** 0.8);
  const n = Math.ceil((dt * w * 1.75) / 0.4), h = dt / n;
  for (let s = 0; s < n; s++) {
    for (let k = 0; k < 4; k++) {
      const o = k < 2 ? w : w * 1.75;
      b.wv[k] += (-o * o * b.w[k] - 2 * z * o * b.wv[k]) * h;
      b.w[k] = clamp(b.w[k] + b.wv[k] * h, -0.22, 0.22);
    }
  }
}
// Stretches the film along an angle; negative squashes it.
function stretch(b: Bubble, ang: number, a: number) {
  const s = reduce ? 0.35 : 1;
  b.w[0] = clamp(b.w[0] + a * s * Math.cos(2 * ang), -0.22, 0.22);
  b.w[1] = clamp(b.w[1] + a * s * Math.sin(2 * ang), -0.22, 0.22);
}
// Sets the film ringing without changing its shape this frame.
function jolt(b: Bubble, ang: number, a: number, a3: number) {
  const s = reduce ? 0.35 : 1, w = Math.min(70, 15 * (R0 / Math.max(3, b.r)) ** 0.8);
  b.wv[0] += a * s * w * Math.cos(2 * ang);
  b.wv[1] += a * s * w * Math.sin(2 * ang);
  if (a3) {
    const t = Math.random() * TAU;
    b.wv[2] += a3 * s * w * 1.75 * Math.cos(t);
    b.wv[3] += a3 * s * w * 1.75 * Math.sin(t);
  }
}

// Three slow waves of one stream function stay divergence-free.
const WAVES = [[1.1, 0.7, 0.05, 0], [-0.6, 1.3, -0.04, 2.1], [0.8, -1.2, 0.03, 4.2]];
let wu = 0, wv = 0;
function wind(x: number, y: number) {
  const L = Math.max(W, H) / TAU;
  wu = 0; wv = 0;
  for (const [kx, ky, f, ph] of WAVES) {
    const c = Math.cos((kx * x + ky * y) / L + f * TAU * simT + ph);
    wu += ky * c;
    wv -= kx * c;
  }
  const a = 8 * S * (reduce ? 0.4 : 1);
  wu *= a; wv *= a;
}
function stepBubbles(dt: number) {
  // Only the glide home ignores touches; a resting wand still pops.
  const m = reduce ? 0.4 : 1, ws = Math.hypot(wand.vx, wand.vy), lw = !wand.auto || (wand.x === rest.x && wand.y === rest.y);
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (b.merge) continue;
    b.age += dt;
    // Drift: air currents plus buoyancy, reached through drag.
    wind(b.x, b.y);
    const big = clamp(b.r / (2 * R0));
    let tx = wu, ty = wv + (10 + 8 * big) * S * m;
    // The moving wand drags nearby air along.
    if (lw && ws > 20) {
      const reach = 2.4 * R0 + b.r, f = 0.28 * Math.exp(-((b.x - wand.x) ** 2 + (b.y - wand.y) ** 2) / (reach * reach));
      tx += wand.vx * f;
      ty += wand.vy * f;
    }
    // Breath keeps pushing whatever sits downstream of the ring.
    if (puff.on) {
      const dx = b.x - wand.x, dy = b.y - wand.y, reach = 3.5 * R0 + b.r;
      if (dx * puff.dx + dy * puff.dy > -b.r) {
        const f = 0.35 * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
        tx += wand.jx * f;
        ty += wand.jy * f;
      }
    }
    const k = 1 - Math.exp(-dt / (0.3 + 0.5 * big));
    b.vx += (tx - b.vx) * k;
    b.vy += (ty - b.vy) * k;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    wobble(b, dt);
    if (b.pop >= 0) {
      b.pop += dt / b.popDur;
      if (b.pop >= 1) cull(i);
      continue;
    }
    const dw = Math.hypot(b.x - wand.x, b.y - wand.y);
    // A new bubble ignores the ring until it has drifted clear.
    if (b.fresh && dw > b.r + R0 * 0.95) b.fresh = false;
    // At the top edge a bubble drifts out and fades instead of popping.
    b.fade = 1 - smooth(H - b.r, H + 0.3 * b.r, b.y);
    if (!b.fade) { cull(i); continue; }
    if (b.fade < 1) continue;
    const e = b.r * 0.94;
    if (simT >= b.popAt || b.age > b.life) startPop(b);
    else if (b.age > 0.1 && (b.x < e || b.x > W - e || b.y < e)) {
      startPop(b, b.y < e ? -Math.PI / 2 : b.x < e ? Math.PI : 0);
    } else if (lw && !b.fresh && dw < b.r + R0 * 0.78) startPop(b, Math.atan2(wand.y - b.y, wand.x - b.x));
  }
  collide(dt);
  merges(dt);
}

// Touching films cling at a slight overlap, then merge.
const contact = new Map<number, { t: number, f: number }>();
let frameNo = 0;
function collide(dt: number) {
  frameNo++;
  const n = bubbles.length;
  for (let i = 0; i < n; i++) {
    const a = bubbles[i];
    if (a.pop >= 0 || a.merge || a.fed || a.fade < 1) continue;
    for (let j = i + 1; j < n; j++) {
      const b = bubbles[j];
      if (b.pop >= 0 || b.merge || b.fed || b.fade < 1) continue;
      const dx = b.x - a.x, dy = b.y - a.y, sum = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= sum * sum * 1.1) continue;
      const d = Math.sqrt(d2) || 1e-3, nx = dx / d, ny = dy / d;
      const ma = a.r * a.r, mb = b.r * b.r, wa = mb / (ma + mb), wb = ma / (ma + mb);
      const gap = d - 0.92 * sum, push = (gap < 0 ? 30 : 8) * gap * dt;
      // Approach speed is damped, so touching films stick.
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, dv = push + vn * (1 - Math.exp(-dt * 6));
      a.vx += nx * dv * wa; a.vy += ny * dv * wa;
      b.vx -= nx * dv * wb; b.vy -= ny * dv * wb;
      if (vn < -40 * S) {
        const k = clamp(-vn / (500 * S), 0, 0.06), ang = Math.atan2(ny, nx);
        jolt(a, ang, -k, 0); jolt(b, ang, -k, 0);
      }
      if (d >= sum) continue;
      const key = a.id < b.id ? a.id * 1e6 + b.id : b.id * 1e6 + a.id, c = contact.get(key) || { t: 0, f: 0 };
      c.t += dt;
      c.f = frameNo;
      contact.set(key, c);
      // Fresh films only cling; settled ones merge after a while.
      if (Math.min(a.age, b.age) < 0.8) continue;
      if (d < Math.max(a.r, b.r) * 0.9 || c.t > 0.8 + ((a.seed + b.seed) % 1)) {
        mergeInto(a, b);
        if (a.merge) break;
      }
    }
  }
  for (const [k, c] of contact) if (c.f !== frameNo) contact.delete(k);
}
function mergeInto(a: Bubble, b: Bubble) {
  const keep = a.r >= b.r ? a : b, gone = keep === a ? b : a;
  if (Math.cbrt(a.r ** 3 + b.r ** 3) > rCap()) return;
  const V0 = gone.r ** 3, K0 = keep.r ** 3;
  // A keeper takes one film at a time.
  keep.fed = true;
  gone.merge = {
    into: keep, t: 0, e: 0, V0, K0, ang: Math.atan2(gone.y - keep.y, gone.x - keep.x),
    ox: ((gone.x - keep.x) * V0) / (V0 + K0), oy: ((gone.y - keep.y) * V0) / (V0 + K0),
    amp: 0.16 * (V0 / (V0 + K0)) ** (1 / 3),
  };
}
// Volume flows from the smaller film into the larger over 0.18 s.
function merges(dt: number) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const g = bubbles[i], m = g.merge;
    if (!m) continue;
    const k = m.into;
    if (k.dead || k.pop >= 0) { k.fed = false; g.merge = null; startPop(g); continue; }
    g.age += dt;
    m.t = Math.min(1, m.t + dt / 0.18);
    const e = ease(m.t), de = e - m.e;
    m.e = e;
    k.x += m.ox * de;
    k.y += m.oy * de;
    k.r = Math.cbrt(m.K0 + m.V0 * e);
    g.r = Math.cbrt(m.V0 * (1 - e));
    g.x += (k.x - g.x) * Math.min(1, dt * 14);
    g.y += (k.y - g.y) * Math.min(1, dt * 14);
    // The keeper stretches toward the incoming film, then rings.
    stretch(k, m.ang, m.amp * de);
    if (m.t >= 1) {
      const A = m.V0 ** (2 / 3), B = m.K0 ** (2 / 3);
      k.vx = (k.vx * B + g.vx * A) / (A + B);
      k.vy = (k.vy * B + g.vy * A) / (A + B);
      k.life = Math.max(k.life, k.age + 4);
      k.fed = false;
      cull(i);
    }
  }
}
function popAt(x: number, y: number) {
  for (const b of bubbles) if (b.pop < 0 && !b.merge && Math.hypot(b.x - x, b.y - y) < b.r + 4) startPop(b, Math.atan2(y - b.y, x - b.x));
}
// P: everything pops in a quick crackle.
function popAll() {
  if (!ready) return;
  for (const b of bubbles) if (b.pop < 0 && !b.merge) b.popAt = Math.min(b.popAt, simT + Math.random() * 0.35);
  burstForm();
  wake();
}

/* ---------- droplets: a ring of them falls from each pop ---------- */
const DX = new Float32Array(MAXD), DY = new Float32Array(MAXD), DVX = new Float32Array(MAXD), DVY = new Float32Array(MAXD);
const DAGE = new Float32Array(MAXD), DLIFE = new Float32Array(MAXD), DSIZE = new Float32Array(MAXD);
let nd = 0;
function droplets(b: Bubble) {
  const n = Math.round(clamp(5 + (b.r / R0) * 7, 5, 24));
  for (let k = 0; k < n && nd < MAXD; k++) {
    const a = (k / n) * TAU + Math.random() * 0.4, sp = (20 + Math.random() * 45) * S;
    DX[nd] = b.x + Math.cos(a) * b.r * 0.96;
    DY[nd] = b.y + Math.sin(a) * b.r * 0.96;
    DVX[nd] = Math.cos(a) * sp + b.vx * 0.6;
    DVY[nd] = Math.sin(a) * sp + b.vy * 0.6 + 30 * S;
    DAGE[nd] = 0;
    DLIFE[nd] = 0.5 + Math.random() * 0.45;
    DSIZE[nd] = 1.3 + Math.random() * 1.1 + Math.min(1, b.r / (3 * R0));
    nd++;
  }
}
function stepDrops(dt: number) {
  const g = 760 * S, k = Math.exp(-dt * 1.2);
  for (let i = nd - 1; i >= 0; i--) {
    DAGE[i] += dt;
    if (DAGE[i] >= DLIFE[i] || DY[i] < -8) {
      nd--;
      DX[i] = DX[nd]; DY[i] = DY[nd]; DVX[i] = DVX[nd]; DVY[i] = DVY[nd];
      DAGE[i] = DAGE[nd]; DLIFE[i] = DLIFE[nd]; DSIZE[i] = DSIZE[nd];
      continue;
    }
    DVY[i] -= g * dt;
    DVX[i] *= k;
    DX[i] += DVX[i] * dt;
    DY[i] += DVY[i] * dt;
  }
}

/* ---------- shaders ---------- */
const OPD = 3200;
// Shared film model: a lit room, a window, interference and Fresnel.
const FILM = /* glsl */ `
uniform sampler2D uLut;
uniform sampler2D uBg;
uniform vec2 uRes;
uniform vec2 uView;
uniform float uTime;
vec3 room(vec3 r) {
  vec3 c = mix(vec3(0.018, 0.016, 0.032), vec3(0.32, 0.33, 0.42), smoothstep(-0.45, 0.85, r.y));
  c += vec3(0.12, 0.11, 0.16) * smoothstep(0.2, 1.0, r.z);
  c += vec3(0.5, 0.1, 0.4) * pow(max(dot(r, vec3(0.74, -0.4, 0.54)), 0.0), 5.0);
  c += vec3(0.05, 0.36, 0.48) * pow(max(dot(r, vec3(0.87, 0.36, 0.34)), 0.0), 7.0);
  c += vec3(0.42, 0.3, 0.08) * pow(max(dot(r, vec3(-0.8, -0.3, 0.52)), 0.0), 6.0);
  return c;
}
// A tall window up and to the left, transom near its top.
// Glazing bars fade on small bubbles, where they would blur.
float pane(vec3 r, float rad) {
  vec3 w = normalize(vec3(-0.5, 0.62, 0.6));
  float f = dot(r, w);
  if (f < 0.3) return 0.0;
  vec3 u = normalize(vec3(0.0, 1.0, 0.0) - w * w.y);
  vec3 x = cross(u, w);
  vec2 q = vec2(dot(r, x), dot(r, u)) / f;
  vec2 e = abs(q) - vec2(0.34, 0.56) + 0.07;
  float box = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.07;
  float lit = 1.0 - smoothstep(-0.02, 0.02, box);
  float bars = smoothstep(0.014, 0.028, min(abs(q.x), abs(q.y - 0.26)));
  return lit * mix(1.0, bars, smoothstep(18.0, 48.0, rad));
}
// Domain-warped sines make marbled, slowly turning swirls.
float swirl(vec3 p, float seed, float t) {
  float a = t * 0.09 + seed * 6.2832;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  vec3 q = p * 1.7 + seed * vec3(7.3, 3.1, 5.7);
  q += 0.7 * sin(q.yzx * 1.9 + t * vec3(0.21, -0.17, 0.13));
  q += 0.45 * sin(q.zxy * 3.3 - t * vec3(0.12, 0.19, -0.15));
  return sin(q.x * 1.6 + q.y * 1.2 - q.z);
}
// Film thickness in nanometres: drains thin at the top with age.
float thick(vec3 o, float seed, float age) {
  float sw = swirl(o, seed, uTime);
  float d = mix(480.0, 300.0, age) + (fract(seed * 13.7) - 0.5) * 90.0 - o.y * 160.0 + sw * 120.0;
  float blk = smoothstep(0.8, 1.0, age);
  d *= 1.0 - blk * smoothstep(0.5, 0.95, o.y + 0.12 * sw);
  return max(d, 0.0);
}
// Interference colour for a thickness, seen at an angle.
vec3 tint(float d, float c) {
  float opd = 2.66 * d * sqrt(1.0 - (1.0 - c * c) * 0.5653);
  return texture2D(uLut, vec2(opd / ${OPD.toFixed(1)}, 0.5)).rgb * 4.0;
}
// Premultiplied film: reflection, then faint refraction near the rim.
// The far wall's window is dimmer, seen through the near film.
vec4 shade(vec3 n, vec3 o, float seed, float age, float rad, float gain, float extra) {
  float c = clamp(n.z, 0.0, 1.0), win = gl_FrontFacing ? 9.0 : 4.0;
  vec3 t = tint(thick(o, seed, age) + extra, c);
  float F = min(1.0, (0.05 + 0.95 * pow(1.0 - c, 2.1)) * gain);
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 refl = F * (t * room(r) + mix(t, vec3(1.0), 0.82) * pane(r, rad) * win);
  float w = 0.35 * pow(1.0 - c, 1.6);
  vec2 uv = gl_FragCoord.xy / uRes - n.xy * rad * 0.3 * (1.0 - c) / uView;
  vec3 bg = texture2D(uBg, uv).rgb;
  return vec4(refl + (1.0 - F) * w * bg, F + w - F * w);
}
`;
const BUBBLE_VS = /* glsl */ `
attribute vec4 aPos;
attribute vec4 aWob;
attribute vec4 aFilm;
varying vec3 vN;
varying vec3 vO;
varying vec4 vF;
varying float vR;
varying float vFade;
void main() {
  vec3 p = position;
  // The z slot carries fade, not depth.
  vFade = aPos.z;
  float x = p.x, y = p.y;
  // Stretch and three-lobed modes, as polynomials on the sphere.
  float g = aWob.x * (x * x - y * y) + aWob.y * 2.0 * x * y + aWob.z * (x * x * x - 3.0 * x * y * y) + aWob.w * (3.0 * x * x * y - y * y * y);
  vec3 gr = vec3(
    2.0 * (aWob.x * x + aWob.y * y) + 3.0 * aWob.z * (x * x - y * y) + 6.0 * aWob.w * x * y,
    2.0 * (aWob.y * x - aWob.x * y) - 6.0 * aWob.z * x * y + 3.0 * aWob.w * (x * x - y * y),
    0.0);
  gr -= dot(gr, p) * p;
  vN = normalize(p * (1.0 + g) - gr);
  vO = p;
  vF = aFilm;
  vR = aPos.w;
  vec3 w = vec3(aPos.xy, 0.0) + p * aPos.w * (1.0 + g);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;
const BUBBLE_FS = /* glsl */ `
${FILM}
varying vec3 vN;
varying vec3 vO;
varying vec4 vF;
varying float vR;
varying float vFade;
void main() {
  vec3 o = normalize(vO);
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float c = clamp(n.z, 0.0, 1.0), aa = smoothstep(0.0, fwidth(c) * 1.5 + 1e-4, c);
  float edge = 0.0;
  // A tear opens from one point and races round the film.
  if (vF.z > 0.0) {
    vec3 tear = normalize(vec3(cos(vF.w), sin(vF.w), 0.6));
    float k = dot(o, tear) - (1.0 - 2.2 * vF.z);
    if (k > 0.0) discard;
    edge = 1.0 - smoothstep(0.0, 0.12, -k);
  }
  vec4 col = shade(n, o, vF.x, vF.y, vR, 1.0, 0.0);
  // The torn film flashes, brightest along its retreating rim.
  float flash = vF.z > 0.0 ? exp(-vF.z * 5.0) : 0.0;
  col.rgb *= 1.0 + 1.6 * flash;
  col += vec4(1.3, 1.2, 1.05, 0.6) * edge * (1.0 - 0.5 * vF.z);
  col.a = min(col.a, 1.0);
  gl_FragColor = col * aa * vFade;
}
`;
const FORM_VS = /* glsl */ `
uniform float uR0;
uniform float uH;
uniform float uRb;
uniform float uS;
uniform float uBeta;
uniform float uPinch;
uniform float uRip;
uniform float uRipT;
uniform float uSp;
varying vec3 vN;
varying vec3 vO;
varying float vRim;
const float TB = 0.8;
// Profile as radius and height, from tip (t = 0) to ring.
vec2 prof(float t) {
  if (t <= TB) {
    float g = t / TB * uBeta, sh = sin(g * 0.5);
    vec2 P = vec2(uRb * sin(g), uS + uH - 2.0 * uRb * sh * sh);
    float q = P.x / uR0;
    P.y += uRip * uR0 * sin(q * 10.0 - uRipT) * max(0.0, 1.0 - q * q);
    return P;
  }
  // The neck joins body to ring and pinches in the middle.
  float u = (t - TB) / (1.0 - TB), sb = sin(uBeta * 0.5);
  vec2 A = vec2(uRb * sin(uBeta), uS + uH - 2.0 * uRb * sb * sb);
  float rho = mix(A.x, uR0, u * u * (3.0 - 2.0 * u)) * (1.0 - 0.96 * uPinch * pow(sin(3.14159265 * u), 0.8));
  return vec2(rho, mix(A.y, 0.0, u));
}
void main() {
  float t = position.x, ph = position.y;
  vec2 P = prof(t);
  vec2 T = prof(min(t + 0.004, 1.0)) - prof(max(t - 0.004, 0.0));
  vec2 nn = length(T) > 1e-6 ? normalize(vec2(-T.y, T.x)) : vec2(0.0, 1.0);
  vec3 rad = vec3(cos(ph), sin(ph), 0.0);
  vec3 local = rad * P.x + vec3(0.0, 0.0, P.y);
  mat3 R = mat3(modelMatrix);
  vN = normalize(R * (rad * nn.x + vec3(0.0, 0.0, nn.y)));
  vO = R * ((local - vec3(0.0, 0.0, uS + uH - uSp)) / uSp);
  vRim = smoothstep(0.82, 1.0, P.x / uR0) * (1.0 - smoothstep(0.0, 0.35 * uR0, abs(P.y)));
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(local, 1.0);
}
`;
const FORM_FS = /* glsl */ `
${FILM}
uniform float uSeed;
uniform float uGain;
uniform float uR0;
varying vec3 vN;
varying vec3 vO;
varying float vRim;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // The meniscus by the ring is thick, so it reads pale.
  vec4 col = shade(n, vO, uSeed, 0.0, uR0, uGain + vRim * 0.6, vRim * 1500.0);
  float c = clamp(n.z, 0.0, 1.0);
  gl_FragColor = col * smoothstep(0.0, fwidth(c) * 1.5 + 1e-4, c);
}
`;
const DROP_VS = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
uniform float uDpr;
varying float vA;
void main() {
  vA = aAlpha;
  gl_PointSize = aSize * uDpr;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;
const DROP_FS = /* glsl */ `
varying float vA;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float a = vA * (1.0 - smoothstep(0.55, 1.0, d));
  float hi = 1.0 - smoothstep(0.0, 0.6, length(q - vec2(-0.35, -0.35)));
  gl_FragColor = vec4((vec3(0.32, 0.36, 0.48) + vec3(1.6) * hi * hi) * a, a * 0.8);
}
`;
const QUAD_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
// The backdrop: a deep gradient with out-of-focus discs of light.
const BACK_FS = /* glsl */ `
uniform vec2 uSize;
uniform vec3 uTop;
uniform vec3 uBot;
uniform vec3 uLift;
uniform vec4 uDisc[8];
uniform vec3 uHue[8];
varying vec2 vUv;
void main() {
  float m = min(uSize.x, uSize.y);
  vec2 q = vUv * uSize / m, tl = vec2(0.0, uSize.y / m);
  vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
  c += uLift * exp(-dot(q - tl, q - tl) * 1.1);
  for (int i = 0; i < 8; i++) {
    float d = length(q - uDisc[i].xy * uSize / m) / uDisc[i].z;
    // Lens bokeh is flat with a faintly brighter, soft edge.
    float disc = (1.0 - smoothstep(0.66, 1.0, d)) * (0.86 + 0.14 * smoothstep(0.45, 0.85, d));
    c += uHue[i] * uDisc[i].w * disc;
  }
  vec2 v = vUv - 0.5;
  gl_FragColor = vec4(c * (1.0 - 0.45 * dot(v, v)), 1.0);
}
`;
// Composite: soft highlight shoulder, sRGB, then dither against banding.
const POST_FS = /* glsl */ `
uniform sampler2D uScene;
varying vec2 vUv;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec3 x = max(texture2D(uScene, vUv).rgb, 0.0);
  x = mix(x, 0.78 + 0.22 * (1.0 - exp(-(x - 0.78) / 0.22)), step(0.78, x));
  x = clamp(x, 0.0, 1.0);
  x = mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x));
  gl_FragColor = vec4(x + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}
`;

/* ---------- colour ---------- */
// OKLCH to linear sRGB, negatives clipped.
type RGB = [number, number, number];
function oklin(L: number, C: number, h: number): RGB {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(v => Math.max(0, v)) as RGB;
}
// Two-beam interference, integrated over the visible spectrum.
// Stores colour over flat-white response, halved to fit a byte.
function filmLut() {
  const N = 512, g = (x: number, m: number, a: number, b: number) => Math.exp(-0.5 * ((x - m) / (x < m ? a : b)) ** 2), cmf: [number, number, number, number][] = [];
  for (let l = 380; l <= 780; l += 5) {
    cmf.push([l,
      1.056 * g(l, 599.8, 37.9, 31) + 0.362 * g(l, 442, 16, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
      0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
      1.217 * g(l, 437, 11.8, 36) + 0.681 * g(l, 459, 26, 13.8)]);
  }
  const rgb = (X: number, Y: number, Z: number) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  const white = rgb(...[1, 2, 3].map(k => cmf.reduce((s, c) => s + c[k], 0)) as RGB);
  const data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const opd = (i / (N - 1)) * OPD;
    let X = 0, Y = 0, Zc = 0;
    for (const [l, x, y, z] of cmf) {
      const s = Math.sin((Math.PI * opd) / l) ** 2;
      X += s * x; Y += s * y; Zc += s * z;
    }
    const c = rgb(X, Y, Zc);
    for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.round(clamp(c[k] / white[k] / 2) * 255);
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
// Disc layout in panel fractions: x, y, radius by short side, strength.
// Warm discs are coral; amber on blue reads as mud.
const DISCS: [number, number, number, number, RGB][] = [
  [0.8, 0.7, 0.25, 0.1, [0.72, 0.12, 205]],
  [0.14, 0.82, 0.2, 0.09, [0.62, 0.17, 330]],
  [0.92, 0.18, 0.16, 0.11, [0.78, 0.13, 28]],
  [0.36, 0.14, 0.2, 0.065, [0.75, 0.11, 165]],
  [0.56, 0.48, 0.32, 0.04, [0.6, 0.13, 290]],
  [0.28, 0.5, 0.08, 0.1, [0.72, 0.12, 205]],
  [0.66, 0.92, 0.1, 0.09, [0.78, 0.13, 28]],
  [0.06, 0.34, 0.12, 0.07, [0.62, 0.15, 315]],
];

/* ---------- rendering ---------- */
type Uniforms = Record<string, import('three').IUniform>;
type Lod = { geo: import('three').InstancedBufferGeometry, p: import('three').InstancedBufferAttribute, w: import('three').InstancedBufferAttribute, f: import('three').InstancedBufferAttribute, n: number, mesh: import('three').Mesh<import('three').InstancedBufferGeometry, import('three').Material> };
let renderer: import('three').WebGLRenderer = null!, scene: import('three').Scene = null!, top: import('three').Scene = null!, post: import('three').Scene = null!, back: import('three').Scene = null!, camera: import('three').OrthographicCamera = null!, quadCam: import('three').OrthographicCamera = null!;
let sceneRT: import('three').WebGLRenderTarget = null!, bgRT: import('three').WebGLRenderTarget = null!, dropGeo: import('three').BufferGeometry = null!, dropMat: import('three').ShaderMaterial = null!;
let formMesh: import('three').Mesh = null!, formMat: import('three').ShaderMaterial = null!, wandGroup: import('three').Group = null!, ringGroup: import('three').Group = null!, filmU: Uniforms = null!;
let dPos: import('three').BufferAttribute = null!, dSize: import('three').BufferAttribute = null!, dAlpha: import('three').BufferAttribute = null!;
const lods: Lod[] = [];
let ready = false, lowDpr = false;

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
function fitRenderer(renderer: import('three').WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: lowDpr }));
    renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { lowDpr = false; slow = 0; apply(); });
  apply();
}
function sizeAir(w: number, h: number) {
  const sx = w / W, sy = h / H;
  for (const b of bubbles) { b.x *= sx; b.y *= sy; }
  for (let i = 0; i < nd; i++) { DX[i] *= sx; DY[i] *= sy; }
  const homeX = wand.x === rest.x && wand.y === rest.y;
  W = w; H = h; S = Math.min(w, h) / 640;
  R0 = clamp(Math.min(w, h) * 0.068, coarse ? 28 : 22, 46);
  // A short stage moves it left, clear of the key strip.
  rest.x = w * (w <= h ? 0.27 : h < 480 ? 0.15 : 0.2);
  // The handle tip hangs 2.2 rings low; it clears the bottom controls.
  rest.y = Math.max(h * (w > h ? 0.3 : 0.24), 2.2 * R0 + 66);
  if (wand.auto && homeX) { wand.x = rest.x; wand.y = rest.y; }
  if (!form.pinching) resetForm();
}
function paintBack() {
  (back.children[0] as import('three').Mesh<import('three').BufferGeometry, import('three').ShaderMaterial>).material.uniforms.uSize.value.set(W, H);
  renderer.setRenderTarget(bgRT);
  renderer.render(back, quadCam);
  renderer.setRenderTarget(null);
}
function draw() {
  // Small bubbles use the coarse sphere; tiny triangles waste the GPU.
  const cut = 34 / renderer.getPixelRatio();
  for (const l of lods) l.n = 0;
  for (const b of bubbles) {
    const l = lods[b.r < cut ? 0 : 1], o = l.n++ * 4, P = l.p.array, Wb = l.w.array, F = l.f.array;
    P[o] = b.x; P[o + 1] = b.y; P[o + 2] = b.fade; P[o + 3] = Math.max(0, b.r);
    Wb[o] = b.w[0]; Wb[o + 1] = b.w[1]; Wb[o + 2] = b.w[2]; Wb[o + 3] = b.w[3];
    F[o] = b.seed; F[o + 1] = clamp(b.age / b.life); F[o + 2] = b.pop >= 0 ? Math.max(0.001, b.pop) : 0; F[o + 3] = b.tear;
  }
  for (const l of lods) {
    for (const a of [l.p, l.w, l.f]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * 4); a.needsUpdate = true; }
    l.geo.instanceCount = l.n;
    l.mesh.visible = l.n > 0;
  }
  const dp = dPos.array, ds = dSize.array, da = dAlpha.array;
  for (let i = 0; i < nd; i++) {
    dp[i * 3] = DX[i]; dp[i * 3 + 1] = DY[i]; dp[i * 3 + 2] = 0;
    ds[i] = DSIZE[i];
    da[i] = (1 - DAGE[i] / DLIFE[i]) ** 1.5;
  }
  for (const a of [dPos, dSize, dAlpha]) { a.clearUpdateRanges(); a.addUpdateRange(0, nd * a.itemSize); a.needsUpdate = true; }
  dropGeo.setDrawRange(0, nd);
  dropMat.uniforms.uDpr.value = renderer.getPixelRatio();
  // The wand and its film share one pose.
  wandGroup.position.set(wand.x, wand.y, 0);
  wandGroup.quaternion.copy(wq);
  ringGroup.position.copy(wandGroup.position);
  ringGroup.quaternion.copy(wq);
  const u = formMat.uniforms, h = form.h;
  const e = form.pinching ? ease(clamp(form.pinch)) : 0;
  u.uR0.value = R0;
  u.uH.value = h;
  u.uRb.value = form.Rb;
  u.uS.value = form.s;
  u.uBeta.value = form.beta;
  u.uPinch.value = e;
  u.uRip.value = wand.rip * (1 - smooth(0.2 * R0, 0.7 * R0, h));
  u.uRipT.value = wand.ripT;
  u.uSp.value = Math.min(form.Rb, lerp(1.2 * R0, form.Rb, smooth(0.3 * R0, R0, h)));
  u.uSeed.value = form.seed;
  // A flat film needs extra sheen to read at all.
  u.uGain.value = lerp(lerp(2.4, 1, smooth(0.15 * R0, R0, h)), 1, e);
  filmU.uTime.value = filmT;
  renderer.setRenderTarget(sceneRT);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(post, quadCam);
  renderer.autoClear = false;
  renderer.render(top, camera);
  renderer.autoClear = true;
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, quiet = 0, onScreen = true, slow = 0;
function wake() {
  quiet = 0;
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function still() {
  const home = !wand.auto || (wand.x === rest.x && wand.y === rest.y);
  return home && !wand.vx && !wand.vy && wand.tilt < 0.003 && Math.abs(wand.tv) < 0.01 && wand.rip < 0.002 &&
    !form.pinching && Math.abs(form.V - vCap(hRest())) < vCap(hRest()) * 0.01 && form.sFlow < 0.05;
}
function frame(ms: number) {
  raf = 0;
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(raw, 1 / 30);
  last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!lowDpr) {
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20) { lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  simT += dt;
  filmT += dt * (reduce ? 0.5 : 1);
  stepPuff(dt);
  stepWand(dt);
  stepBlow(dt);
  stepBubbles(dt);
  stepDrops(dt);
  whoosh(blowing ? smooth(1, 22, wand.flow) : 0);
  draw();
  const busy = bubbles.length || nd || puff.on || !still();
  quiet = busy ? 0 : quiet + 1;
  if (quiet < 8) {
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  } else {
    wand.tilt = wand.tv = wand.rip = 0;
    whoosh(0);
    doze();
  }
}

/* ---------- input ---------- */
let touchId = -1, homeT = 0;
function local(e: PointerEvent) {
  const r = panel.getBoundingClientRect();
  return { x: e.clientX - r.left, y: r.bottom - e.clientY };
}
// The ring sits on the pointer; speed comes from event timing.
function follow(p: { x: number, y: number }, ts: number, jump: boolean) {
  clearTimeout(homeT);
  const t = ts / 1000;
  if (jump || wand.auto) {
    wand.auto = false;
    wand.vx = wand.vy = 0;
  } else {
    const dt = t - wand.lt;
    if (dt > 0.001) {
      const k = 1 - Math.exp(-dt / 0.045);
      let ivx = (p.x - wand.x) / dt, ivy = (p.y - wand.y) / dt;
      const s = Math.hypot(ivx, ivy);
      if (s > 6000) { ivx *= 6000 / s; ivy *= 6000 / s; }
      wand.vx += (ivx - wand.vx) * k;
      wand.vy += (ivy - wand.vy) * k;
    }
  }
  wand.lt = t;
  wand.x = p.x;
  wand.y = p.y;
  wand.pt = performance.now();
  wake();
}
function goHome() {
  if (touchId >= 0 || wand.auto) return;
  wand.auto = true;
  wand.vx = wand.vy = 0;
  wake();
}
const hovers: (e: PointerEvent) => boolean = e => e.pointerType === 'mouse' || e.pointerType === 'pen';
panel.addEventListener('pointerdown', e => {
  if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const p = local(e);
  if (!hovers(e)) {
    touchId = e.pointerId;
    try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  }
  follow(p, e.timeStamp, !hovers(e));
  popAt(p.x, p.y);
});
panel.addEventListener('pointermove', e => {
  if (!ready || (!hovers(e) && e.pointerId !== touchId)) return;
  follow(local(e), e.timeStamp, false);
});
// A lifted finger leaves the wand a moment, then it glides home.
function lift(e: PointerEvent) {
  if (e.pointerId !== touchId) return;
  touchId = -1;
  clearTimeout(homeT);
  homeT = setTimeout(goHome, 800);
}
panel.addEventListener('pointerup', lift);
panel.addEventListener('pointercancel', lift);
panel.addEventListener('pointerleave', e => { if (hovers(e)) goHome(); });

function blowStart() {
  if (!ready) return;
  puff.on = true;
  puff.held = true;
  puff.t = 0;
  // Breath aims up into the open air.
  const tx = W * 0.6 - wand.x, ty = H * 0.8 - wand.y, l = Math.hypot(tx, ty) || 1;
  puff.dx = tx / l;
  puff.dy = ty / l;
  wake();
}
function blowEnd() { puff.held = false; }
sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});
new IntersectionObserver(([e]) => { onScreen = e!.isIntersecting; if (onScreen) wake(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
// Premultiplied, unsorted, depth-free: the films add light.
function filmMaterial(vs: string, fs: string, uniforms: Uniforms, extra: import('three').ShaderMaterialParameters = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: vs, fragmentShader: fs, uniforms,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, ...extra,
  });
}
function quad(fs: string, uniforms: Uniforms) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: QUAD_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false,
  }));
  m.frustumCulled = false;
  return m;
}
async function start() {
  let RoomEnvironment: typeof import('three/addons/environments/RoomEnvironment.js').RoomEnvironment;
  try {
    THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch (err) {
    console.error(err);
    return failed();
  }
  stage('build');
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 1);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  camera = new THREE.OrthographicCamera(0, 16, 9, 0, 1, 4000);
  camera.position.z = 2000;
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  wq = new THREE.Quaternion();
  axis = new THREE.Vector3(0, 0, 1);
  Z = new THREE.Vector3(0, 0, 1);
  e1 = new THREE.Vector3();
  e2 = new THREE.Vector3();
  await idle();

  // Half-float targets keep highlights and deep gradients clean.
  const hf = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const rto = { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false };
  sceneRT = new THREE.WebGLRenderTarget(1, 1, rto);
  bgRT = new THREE.WebGLRenderTarget(1, 1, rto);
  const lut = filmLut();
  filmU = {
    uLut: { value: lut }, uBg: { value: bgRT.texture }, uRes: { value: new THREE.Vector2(1, 1) },
    uView: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
  };

  const L = (c: RGB) => new THREE.Vector3(...oklin(...c));
  back = new THREE.Scene();
  back.add(quad(BACK_FS, {
    uSize: { value: new THREE.Vector2(16, 9) },
    uTop: { value: L([0.245, 0.05, 282]) }, uBot: { value: L([0.145, 0.04, 250]) }, uLift: { value: L([0.3, 0.05, 272]) },
    uDisc: { value: DISCS.map(([x, y, r, a]) => new THREE.Vector4(x, y, r, a)) },
    uHue: { value: DISCS.map(d => L(d[4])) },
  }));
  scene = new THREE.Scene();
  const bgQuad = quad(/* glsl */ `
uniform sampler2D uBg;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(uBg, vUv).rgb, 1.0); }
`, { uBg: filmU.uBg });
  bgQuad.renderOrder = 0;
  scene.add(bgQuad);

  // Every bubble is one instance of a unit sphere, coarse or fine.
  const bubbleMat = filmMaterial(BUBBLE_VS, BUBBLE_FS, filmU, { side: THREE.DoubleSide });
  for (const [ws, hs] of [[20, 14], [40, 28]]) {
    const sg = new THREE.SphereGeometry(1, ws, hs), geo = new THREE.InstancedBufferGeometry();
    const attr = () => new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const l: Lod = { geo, p: attr(), w: attr(), f: attr(), n: 0, mesh: null! };
    geo.index = sg.index;
    geo.setAttribute('position', sg.getAttribute('position'));
    geo.setAttribute('aPos', l.p);
    geo.setAttribute('aWob', l.w);
    geo.setAttribute('aFilm', l.f);
    geo.instanceCount = 0;
    l.mesh = new THREE.Mesh(geo, bubbleMat);
    l.mesh.frustumCulled = false;
    l.mesh.renderOrder = 1;
    scene.add(l.mesh);
    lods.push(l);
  }

  dropGeo = new THREE.BufferGeometry();
  dPos = new THREE.BufferAttribute(new Float32Array(MAXD * 3), 3).setUsage(THREE.DynamicDrawUsage);
  dSize = new THREE.BufferAttribute(new Float32Array(MAXD), 1).setUsage(THREE.DynamicDrawUsage);
  dAlpha = new THREE.BufferAttribute(new Float32Array(MAXD), 1).setUsage(THREE.DynamicDrawUsage);
  dropGeo.setAttribute('position', dPos);
  dropGeo.setAttribute('aSize', dSize);
  dropGeo.setAttribute('aAlpha', dAlpha);
  dropGeo.setDrawRange(0, 0);
  dropMat = filmMaterial(DROP_VS, DROP_FS, { uDpr: { value: 1 } });
  const drops = new THREE.Points(dropGeo, dropMat);
  drops.frustumCulled = false;
  drops.renderOrder = 2;
  scene.add(drops);

  // The ring's film: a grid in (t, angle) that the shader shapes.
  const NT = 50, NP = 64, fp = new Float32Array((NT + 1) * (NP + 1) * 3), fi: number[] = [];
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) {
    const k = (i * (NP + 1) + j) * 3;
    fp[k] = i / NT;
    fp[k + 1] = (j / NP) * TAU;
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) {
    const a = i * (NP + 1) + j, b = a + NP + 1;
    fi.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  fg.setIndex(fi);
  const fu: Uniforms = { uSeed: { value: 0 }, uGain: { value: 1 } };
  for (const k of ['uR0', 'uH', 'uRb', 'uS', 'uBeta', 'uPinch', 'uRip', 'uRipT', 'uSp']) fu[k] = { value: 0 };
  formMat = filmMaterial(FORM_VS, FORM_FS, { ...filmU, ...fu }, { side: THREE.DoubleSide });
  formMesh = new THREE.Mesh(fg, formMat);
  formMesh.frustumCulled = false;
  formMesh.renderOrder = 3;
  wandGroup = new THREE.Group();
  wandGroup.add(formMesh);
  scene.add(wandGroup);

  post = new THREE.Scene();
  post.add(quad(POST_FS, { uScene: { value: sceneRT.texture } }));
  await idle();

  // The ring and handle: glossy plastic lit by a soft room.
  top = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  top.environment = pm.fromScene(room, 0.04).texture;
  room.dispose();
  pm.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-60, 80, 100);
  top.add(sun);
  const plastic = new THREE.MeshStandardMaterial({ color: new THREE.Color(...oklin(0.76, 0.12, 352)), roughness: 0.3, metalness: 0 });
  ringGroup = new THREE.Group();
  const scaled = new THREE.Group();
  scaled.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 12, 72), plastic));
  const ha = -0.9, handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 1.6, 4, 10), plastic);
  handle.position.set(Math.cos(ha) * 1.92, Math.sin(ha) * 1.92, 0);
  handle.rotation.z = ha - Math.PI / 2;
  scaled.add(handle);
  ringGroup.add(scaled);
  top.add(ringGroup);

  panel.prepend(canvas);
  fitRenderer(renderer, panel, 1.5, (w, h) => {
    sizeAir(w, h);
    camera.left = 0; camera.right = w; camera.top = h; camera.bottom = 0;
    camera.updateProjectionMatrix();
    const bw = canvas.width, bh = canvas.height;
    sceneRT.setSize(bw, bh);
    bgRT.setSize(bw, bh);
    filmU.uRes.value.set(bw, bh);
    filmU.uView.value.set(w, h);
    scaled.scale.setScalar(R0);
    paintBack();
    if (ready) { draw(); wake(); }
  }, 1.4e6);
  wand.x = rest.x;
  wand.y = rest.y;
  resetForm();
  shape(1);
  // Async compile keeps shader builds off the main thread.
  renderer.setRenderTarget(sceneRT);
  const c1 = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await Promise.all([c1, renderer.compileAsync(top, camera), renderer.compileAsync(post, quadCam)]);
  ready = true;
  draw();
  requestAnimationFrame(() => canvas.classList.add('on'));
  stage('first-frame');
  // On arrival the resting wand breathes out one short stream.
  if (!reduce) setTimeout(() => { if (wand.auto && !puff.on) { blowStart(); puff.held = false; } }, 700);
}
start().catch(err => { console.error(err); failed(); });
