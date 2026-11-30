// @ts-nocheck: moved from index.html as it is.
// The sound: a simmer bed, the stir, plops, pops, breaks, the drain and the fill.
// Muted until the sound is switched on in the bar (audioKit).
import { audioKit, reduced } from '../../../shared/stim.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const FIRE0 = 0.5;

// ctx: what the sound reads from the pot each frame.
export function createSound(ctx) {
  let fire = FIRE0, omega = 0;
  const spoon = { x: 0 }, bubbles = [];
  const ui = { setting: () => ({ value: ctx.simmer() }) };
  const kit = audioKit({ gain: 0.6, sleepMs: 2500 });
  const jit = x => 1 + (Math.random() * 2 - 1) * x;
  // The pan of a soup point.
  const panOf = x => clamp(x * 0.7, -1, 1);
  function burst(ac, at, { f, q = 1.2, dur, level: lv, pan = 0, type = 'bandpass' }) {
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    const flt = ac.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = f * jit(0.1);
    flt.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(lv * jit(0.2), at + 0.004);
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    const pn = ac.createStereoPanner();
    pn.pan.value = pan;
    src.connect(flt).connect(g).connect(pn).connect(kit.out);
    src.start(at, Math.random() * Math.max(0.01, kit.noise.duration - dur - 0.05), dur + 0.03);
  }
  // An air pocket rings and rises in pitch as it closes: the blop of soup.
  function blop(ac, at, { f, rise = 1.8, dur, level: lv, pan = 0, type = 'sine' }) {
    const o = ac.createOscillator();
    o.type = type;
    const f0 = f * jit(0.1);
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f0 * rise, at + dur * 0.8);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(lv * jit(0.2), at + 0.006);
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    const pn = ac.createStereoPanner();
    pn.pan.value = pan;
    o.connect(g).connect(pn).connect(kit.out);
    o.start(at);
    o.stop(at + dur + 0.03);
  }
  // The bed: a low bubbling simmer and the fire's rumble, always on while it plays.
  let bed = null;
  function bedVoice(ac) {
    const mk = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    const simmer = ac.createGain(), rumble = ac.createGain(), slosh = ac.createGain(), scrape = ac.createGain();
    simmer.gain.value = rumble.gain.value = slosh.gain.value = scrape.gain.value = 0;
    src.connect(mk('lowpass', 520, 0.7)).connect(mk('peaking', 240, 1.2)).connect(simmer).connect(kit.out);
    src.connect(mk('lowpass', 150, 0.8)).connect(rumble).connect(kit.out);
    const sl = mk('lowpass', 500, 0.9);
    src.connect(sl).connect(slosh).connect(kit.out);
    const sc = mk('bandpass', 1300, 2.2);
    const pn = ac.createStereoPanner();
    src.connect(sc).connect(scrape).connect(pn).connect(kit.out);
    src.start();
    return { simmer, rumble, slosh, sl, scrape, sc, pn };
  }
  let bedT = 0;
  function bedSound(dt) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    bed ||= bedVoice(ac);
    bedT -= dt;
    const now = ac.currentTime;
    // The simmer swells and falls at random; the fire grumbles under it.
    if (bedT <= 0) {
      bedT = rand(0.12, 0.35);
      const on = ui.setting('simmer')?.value ?? true;
      const lvl = !on ? 0 : reduced() ? 0.03 : (0.02 + 0.16 * fire) * rand(0.5, 1.2);
      bed.simmer.gain.setTargetAtTime(lvl, now, 0.08);
      bed.rumble.gain.setTargetAtTime(on ? 0.05 + 0.3 * fire * rand(0.7, 1.1) : 0, now, 0.2);
    }
    // A turning pot sloshes.
    const sw = clamp(Math.abs(omega) / 3);
    bed.slosh.gain.setTargetAtTime(0.25 * sw * sw, now, 0.15);
    bed.sl.frequency.setTargetAtTime(300 + 600 * sw, now, 0.2);
    // Fire crackle.
    if (!reduced() && Math.random() < dt * (0.5 + 9 * fire * fire)) {
      const at = now + Math.random() * 0.05;
      burst(ac, at, { f: rand(1800, 5000), q: 2.5, dur: rand(0.004, 0.014), level: rand(0.1, 0.35) * (0.3 + fire), pan: rand(-0.6, 0.6) });
      if (Math.random() < 0.3) burst(ac, at + 0.02, { f: rand(2500, 6000), q: 3, dur: 0.006, level: 0.12 * fire, pan: rand(-0.6, 0.6) });
    }
  }
  // The stir: wood rasping on iron near the wall, louder with speed.
  let scrapeAt = 0;
  function stirSound(sp, r) {
    const ac = kit.live();
    if (!ac || !bed) return;
    const now = ac.currentTime;
    const wall = smooth(0.62, 0.9, r);
    const lvl = clamp(sp / 2.5) * (0.06 + 0.5 * wall) * jit(0.25);
    bed.scrape.gain.cancelScheduledValues(now);
    bed.scrape.gain.setTargetAtTime(lvl, now, 0.02);
    bed.scrape.gain.setTargetAtTime(0, now + 0.08, 0.06);
    bed.sc.frequency.setTargetAtTime((900 + 900 * clamp(sp / 3)) * jit(0.08), now, 0.04);
    bed.pn.pan.setTargetAtTime(panOf(spoon.x), now, 0.05);
    // A knock as the spoon meets the wall.
    if (wall > 0.8 && now - scrapeAt > 0.25 && sp > 0.8) {
      scrapeAt = now;
      blop(ac, now, { f: 190, rise: 0.8, dur: 0.07, level: 0.12, pan: panOf(spoon.x) });
      burst(ac, now, { f: 2400, q: 1.5, dur: 0.03, level: 0.08, pan: panOf(spoon.x) });
    }
  }
  function popSound(b) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    // The soup's thickness, 0 to 1, from the page.
    const T = ctx.thick?.() ?? 0, at = ac.currentTime + 0.003;
    // Bigger bubbles ring lower; stew adds a wet skin snap.
    const f = 3.2 / Math.max(b.rMax * 0.3, 0.005) * (1 - 0.25 * T);
    blop(ac, at, { f: clamp(f, 90, 900), rise: 1.6 + 0.5 * Math.random(), dur: 0.06 + 0.1 * T + b.rMax, level: 0.05 + 0.6 * b.rMax + 0.04 * T, pan: panOf(b.x) });
    if (T > 0.2 || b.rMax > 0.06) burst(ac, at, { f: 500 + 400 * Math.random(), type: 'lowpass', q: 0.7, dur: 0.05, level: 0.06 + 0.08 * T, pan: panOf(b.x) });
  }
  function plopSound(b) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.004, K = b.K, big = clamp(K.sq + 0.1), pan = panOf(b.x);
    // A big wet bloop, the splash hiss, then the droplets landing.
    blop(ac, at, { f: lerp(260, 80, big) * jit(0.1), rise: 2.2, dur: 0.12 + 0.2 * big, level: 0.18 + 0.3 * big, pan });
    burst(ac, at + 0.01, { f: 1400 + 800 * Math.random(), q: 0.8, dur: 0.18 + 0.25 * big, level: 0.07 + 0.12 * big, pan });
    for (let i = 0; i < 4 + 6 * big; i++) blop(ac, at + 0.12 + Math.random() * 0.4, { f: rand(500, 1300), rise: 1.8, dur: 0.035, level: 0.03, pan: clamp(pan + rand(-0.3, 0.3), -1, 1) });
    // The duck squeaks; the star chimes.
    if (K.k === 4) for (let i = 0; i < 2; i++) {
      const t = at + 0.05 + i * 0.16, o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(900 * jit(0.05), t);
      o.frequency.linearRampToValueAtTime(1500 * jit(0.05), t + 0.06);
      o.frequency.linearRampToValueAtTime(1150, t + 0.12);
      bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.13);
      o.connect(bp).connect(g).connect(kit.out);
      o.start(t);
      o.stop(t + 0.15);
    }
    // The hole lands with a long, deep groan; antimatter with a thin whine.
    if (K.k === 28) blop(ac, at, { f: 70, rise: 0.5, dur: 1.6, level: 0.3, pan });
    // The mandrake shrieks; the magnet hums.
    if (K.k === 35) shriek(ac, at, pan);
    if (K.k === 44) blop(ac, at, { f: 110, rise: 1.0, dur: 0.6, level: 0.05, pan, type: 'square' });
    // The moon rings low and long; the ice cracks as it lands.
    if (K.k === 32) for (const f of [196, 294, 392]) blop(ac, at + 0.02, { f, rise: 1.0, dur: 2.2, level: 0.035, pan, type: 'triangle' });
    if (K.k === 33) for (let i = 0; i < 5; i++) burst(ac, at + 0.05 + i * 0.04 * jit(0.4), { f: rand(3500, 6500), q: 4, dur: 0.03, level: 0.06, pan });
    if (K.k === 27) blop(ac, at, { f: 1800, rise: 1.3, dur: 0.7, level: 0.04, pan, type: 'triangle' });
    if (K.k === 7) for (let i = 0; i < 6; i++) blop(ac, at + 0.05 + i * 0.07, { f: rand(1800, 3600), rise: 1.02, dur: 0.5, level: 0.035, pan: rand(-0.5, 0.5), type: 'triangle' });
  }
  // The frog croaks: two short, buzzy, falling notes.
  function croak(b) {
    const ac = kit.live();
    if (!ac) return;
    const at = ac.currentTime + 0.01, pan = panOf(b.x);
    for (let i = 0; i < 2; i++) {
      const t = at + i * 0.13, o = ac.createOscillator(), am = ac.createOscillator(), ag = ac.createGain(), mg = ac.createGain(), g = ac.createGain(), lp = ac.createBiquadFilter(), pn = ac.createStereoPanner();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(190 * jit(0.06), t);
      o.frequency.exponentialRampToValueAtTime(120, t + 0.11);
      // A fast wobble makes the buzz.
      am.frequency.value = 38; ag.gain.value = 0.5; mg.gain.value = 0.5;
      am.connect(ag).connect(mg.gain);
      lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 4;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.12);
      pn.pan.value = pan;
      o.connect(lp).connect(mg).connect(g).connect(pn).connect(kit.out);
      o.start(t); am.start(t);
      o.stop(t + 0.14); am.stop(t + 0.14);
    }
  }
  // Wet feet land on iron.
  function rimSound(b) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.005, pan = panOf(b.wx ?? b.x);
    blop(ac, at, { f: 140, rise: 0.7, dur: 0.08, level: 0.1, pan });
    burst(ac, at, { f: 900, q: 0.8, dur: 0.06, level: 0.05, pan });
  }
  function hissSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    burst(ac, ac.currentTime + 0.005, { f: 3800, q: 0.6, dur: 0.35, level: 0.07, pan: panOf(x) });
  }
  // Antimatter: a bright crack, a falling zap and a low thump.
  function zapSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.003, pan = panOf(x);
    burst(ac, at, { f: 5000, q: 0.5, dur: 0.12, level: 0.2, pan });
    blop(ac, at, { f: 2400, rise: 0.05, dur: 0.35, level: 0.1, pan, type: 'square' });
    blop(ac, at, { f: 90, rise: 0.4, dur: 0.5, level: 0.35, pan });
  }
  // The mandrake's shriek: a rising, wavering scream that breaks off.
  function shriek(ac, at, pan) {
    const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), bp = ac.createBiquadFilter(), pn = ac.createStereoPanner();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(700, at);
    o.frequency.exponentialRampToValueAtTime(1700, at + 0.18);
    o.frequency.exponentialRampToValueAtTime(1100, at + 0.6);
    lfo.frequency.value = 13; lg.gain.value = 60;
    lfo.connect(lg).connect(o.frequency);
    bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 2;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.1, at + 0.04);
    g.gain.setValueAtTime(0.1, at + 0.5);
    g.gain.exponentialRampToValueAtTime(1e-4, at + 0.65);
    pn.pan.value = pan;
    o.connect(bp).connect(g).connect(pn).connect(kit.out);
    o.start(at); lfo.start(at);
    o.stop(at + 0.7); lfo.stop(at + 0.7);
  }
  function rainSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    burst(ac, ac.currentTime + Math.random() * 0.05, { f: rand(3000, 6000), q: 2, dur: 0.02, level: 0.012, pan: panOf(x) + rand(-0.2, 0.2) });
  }
  function tickSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    burst(ac, ac.currentTime + 0.005, { f: 3200, q: 6, dur: 0.012, level: 0.05, pan: panOf(x) });
  }
  // The lift: a deep swell that rises.
  function liftSound(x) {
    const ac = kit.live();
    if (!ac) return;
    blop(ac, ac.currentTime + 0.01, { f: 80, rise: 4, dur: 1.2, level: 0.18, pan: panOf(x) });
  }
  // Frost creeps: a tiny, high crackle.
  function crackSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    burst(ac, ac.currentTime + 0.005, { f: rand(4000, 7000), q: 5, dur: 0.02, level: 0.03, pan: panOf(x) });
  }
  // Spores: a soft, low puff and a few high sparkles.
  function poofSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.005, pan = panOf(x);
    burst(ac, at, { f: 400, type: 'lowpass', q: 0.7, dur: 0.25, level: 0.18, pan });
    for (let i = 0; i < 4; i++) blop(ac, at + 0.06 + i * 0.06, { f: rand(2600, 4200), rise: 1.02, dur: 0.3, level: 0.025, pan: rand(-0.5, 0.5), type: 'triangle' });
  }
  // The hole swallows a thing: a short note that slides away down.
  function gulpSound(o) {
    const ac = kit.live();
    if (!ac) return;
    blop(ac, ac.currentTime + 0.01, { f: 600, rise: 0.12, dur: 0.6, level: 0.08, pan: panOf(o.x), type: 'triangle' });
  }
  function holePopSound(x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.005, pan = panOf(x);
    blop(ac, at, { f: 300, rise: 3, dur: 0.18, level: 0.15, pan });
    for (let i = 0; i < 5; i++) blop(ac, at + 0.04 + i * 0.05, { f: rand(2000, 3800), rise: 1.02, dur: 0.4, level: 0.03, pan: rand(-0.5, 0.5), type: 'triangle' });
  }
  // A soft whoosh as a thing leaves the hand.
  // A throw: air past the thing. A long toss sweeps up and falls away: a whoosh.
  function throwSound(dur = 0.3) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.01;
    if (dur <= 0.3) { burst(ac, at, { f: 700, q: 0.6, dur: 0.3, level: 0.05 }); return; }
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 0.9;
    flt.frequency.setValueAtTime(380, at);
    flt.frequency.exponentialRampToValueAtTime(1500 * jit(0.1), at + dur * 0.45);
    flt.frequency.exponentialRampToValueAtTime(520, at + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.045 * jit(0.15), at + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    src.connect(flt).connect(g).connect(kit.out);
    src.start(at, Math.random() * Math.max(0.01, kit.noise.duration - dur - 0.05), dur + 0.03);
  }
  // A pour: a run of low glugs over a thin drizzle.
  function pourSound(kind, x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.01, pan = panOf(x);
    // Oil and cream glug lower and slower than ink.
    const low = kind === 'ink' || kind === 'saffron' ? 1.25 : 1;
    for (let i = 0; i < 6; i++) blop(ac, at + i * 0.18 * jit(0.2), { f: 170 * low, rise: 1.7, dur: 0.13, level: 0.05, pan });
    burst(ac, at, { f: 2800, q: 0.7, dur: 1.15, level: 0.018, pan });
  }
  // Wood on iron: a dry knock with a short ring.
  function clinkSound(force, x) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.004, pan = panOf(x), lv = 0.03 + 0.03 * Math.min(force, 2);
    burst(ac, at, { f: 1900 * jit(0.1), q: 5, dur: 0.07, level: lv, pan });
    blop(ac, at, { f: 620 * jit(0.05), rise: 1.02, dur: 0.22, level: lv * 0.5, pan, type: 'triangle' });
  }
  function breakSound(b) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.004, pan = panOf(b.x);
    blop(ac, at, { f: 140, rise: 1.5, dur: 0.18, level: 0.16, pan });
    burst(ac, at, { f: 600, type: 'lowpass', q: 0.7, dur: 0.12, level: 0.12, pan });
    if (b.K.k === 7) for (let i = 0; i < 8; i++) blop(ac, at + i * 0.05, { f: rand(2200, 4200), rise: 1.01, dur: 0.4, level: 0.03, pan: rand(-0.6, 0.6), type: 'triangle' });
  }
  function dripSound(d) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    blop(ac, ac.currentTime + 0.002, { f: rand(700, 1500), rise: 1.9, dur: 0.035, level: 0.025, pan: panOf(d.x) });
  }
  // A quick roar or sigh as the fire is turned.
  let lastFire = FIRE0, fireAt = 0;
  function fireSound(v) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const now = ac.currentTime;
    if (now - fireAt < 0.12) return;
    const d = v - lastFire;
    lastFire = v;
    fireAt = now;
    if (Math.abs(d) < 0.02) return;
    burst(ac, now, { f: d > 0 ? 500 : 300, type: 'lowpass', q: 0.6, dur: 0.35, level: 0.1 * clamp(Math.abs(d) * 6) });
  }
  function drainSound() {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.01;
    // Glugs that fall in pitch as the pot empties, then a last slurp.
    for (let i = 0; i < 9; i++) blop(ac, at + i * 0.14 + Math.random() * 0.04, { f: 320 - i * 22, rise: 1.4, dur: 0.12, level: 0.16, pan: rand(-0.2, 0.2) });
    burst(ac, at + 1.25, { f: 900, q: 1.5, dur: 0.35, level: 0.1 });
  }
  // The tip: the soup slops out and hits the coals: a heavy pour under a long hiss.
  function tipSound() {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.35;
    burst(ac, at, { f: 420, type: 'lowpass', q: 0.7, dur: 1.5, level: 0.12 });
    for (let i = 0; i < 5; i++) blop(ac, at + i * 0.2 * jit(0.2), { f: 150, rise: 1.5, dur: 0.16, level: 0.1, pan: rand(-0.2, 0.2) });
    burst(ac, at + 0.15, { f: 4200, q: 0.5, dur: 1.9, level: 0.06 });
  }
  // The pot lands back on its leg: a deep iron thud with a short ring.
  function clankSound() {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.004;
    blop(ac, at, { f: 95, rise: 0.8, dur: 0.25, level: 0.2 });
    blop(ac, at, { f: 410 * jit(0.04), rise: 1.01, dur: 0.6, level: 0.05, type: 'triangle' });
    burst(ac, at, { f: 1400, q: 3, dur: 0.12, level: 0.06 });
  }
  function fillSound() {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const at = ac.currentTime + 0.01, src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1;
    bp.frequency.setValueAtTime(500, at);
    bp.frequency.exponentialRampToValueAtTime(1400, at + 1.1);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.12, at + 0.15);
    g.gain.setValueAtTime(0.12, at + 0.8);
    g.gain.exponentialRampToValueAtTime(1e-4, at + 1.15);
    src.connect(bp).connect(g).connect(kit.out);
    src.start(at);
    src.stop(at + 1.2);
  }
  return {
    // Read the pot's state each frame, before any sound plays.
    sync() { fire = ctx.fire(); omega = ctx.omega(); spoon.x = ctx.spoonX(); },
    kit,
    burst,
    blop,
    bedVoice,
    bedSound,
    stirSound,
    popSound,
    plopSound,
    croak,
    rimSound,
    hissSound,
    tipSound,
    clankSound,
    zapSound,
    shriek,
    rainSound,
    tickSound,
    liftSound,
    crackSound,
    poofSound,
    gulpSound,
    holePopSound,
    throwSound,
    pourSound,
    clinkSound,
    breakSound,
    dripSound,
    fireSound,
    drainSound,
    fillSound,
  };
}
