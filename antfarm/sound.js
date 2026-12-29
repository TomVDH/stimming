// Ant farm sound in Web Audio. Muted by default; the kit holds the context.
// The bed: a low hum under the garden. Ticks of feet in the tunnels.
// One-shots: the dry rustle of cutting, a leaf landing, a scrape of digging, a chime at a milestone.

const jit = (k = 0.1) => 1 + (Math.random() * 2 - 1) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const clampPan = p => Math.max(-0.9, Math.min(0.9, p));

export function makeSound(kit) {
  let bus = null, bed = null, pending = 0, tickT = 0, rustleT = 0;
  function out(ac) {
    if (!bus) { bus = ac.createGain(); bus.gain.value = 1.6; bus.connect(kit.out); }
    return bus;
  }
  function voice(ac, pan = 0) {
    const g = ac.createGain();
    g.gain.value = 0;
    const p = ac.createStereoPanner();
    p.pan.value = clampPan(pan);
    g.connect(p).connect(out(ac));
    return g;
  }
  const track = (n, tail = 0.2) => { pending++; n.onended = () => setTimeout(() => { pending--; }, tail * 1000); };
  // A short burst of filtered noise: the base of most sounds here.
  function burst(ac, { t, len, type = 'bandpass', f = 2000, q = 1, gain = 0.05, pan = 0, attack = 0.002 }) {
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    const bq = ac.createBiquadFilter();
    bq.type = type; bq.frequency.value = f; bq.Q.value = q;
    const g = voice(ac, pan);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0002, t + len);
    src.connect(bq).connect(g);
    src.start(t, Math.random() * 0.8, len + 0.05);
    track(src);
  }

  function startBed(ac) {
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 110; lp.Q.value = 0.7;
    const lp2 = ac.createBiquadFilter();
    lp2.type = 'lowpass'; lp2.frequency.value = 160;
    const g = voice(ac, 0.1);
    src.connect(lp).connect(lp2).connect(g);
    src.start(0, Math.random() * 0.9);
    // A soft drone a fifth apart, slowly beating.
    const o1 = ac.createOscillator(), o2 = ac.createOscillator();
    o1.frequency.value = 55; o2.frequency.value = 82.6;
    const og = voice(ac, 0);
    o1.connect(og); o2.connect(og);
    o1.start(); o2.start();
    bed = { g, og, nodes: [src, o1, o2] };
  }

  // Each frame: the bed follows the colony's bustle, feet tick, cutters rustle.
  function frame(dt, { moving = 0, cutting = 0, night = 0, pan = 0 } = {}) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    if (!bed) startBed(ac);
    const t = ac.currentTime;
    bed.g.gain.setTargetAtTime(0.05 + 0.04 * Math.min(1, moving / 80), t, 0.6);
    bed.og.gain.setTargetAtTime(0.006 + 0.008 * night, t, 1.2);
    // Ticks: tiny dry clicks, more with more ants on the move.
    tickT -= dt * Math.min(30, moving * 0.35);
    while (tickT < 0) {
      tickT += rnd(0.5, 1.5);
      burst(ac, { t: t + rnd(0, 0.05), len: 0.012 * jit(0.4), type: 'highpass', f: 4200 * jit(0.3), q: 0.7, gain: 0.025 * jit(0.5), pan: rnd(-0.6, 0.6) });
    }
    // Cutting: a crackle of small bites, in short runs.
    rustleT -= dt * Math.min(8, cutting * 2.2);
    if (rustleT < 0) {
      rustleT = rnd(0.4, 1.0);
      const n = 3 + Math.floor(Math.random() * 5), p = clampPan(pan + rnd(-0.25, 0.25));
      for (let i = 0; i < n; i++) burst(ac, { t: t + i * rnd(0.03, 0.07), len: 0.03 * jit(0.4), f: 3200 * jit(0.35), q: 2.5, gain: 0.05 * jit(0.4), pan: p });
    }
  }

  // A leaf lands on the sand: a soft papery tap.
  function land(pan) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const t = ac.currentTime + 0.005;
    burst(ac, { t, len: 0.09 * jit(0.3), f: 1700 * jit(0.3), q: 0.9, gain: 0.08 * jit(0.3), pan });
    burst(ac, { t: t + 0.02, len: 0.06, type: 'lowpass', f: 500, q: 1, gain: 0.05, pan });
  }
  // Digging: a grainy scrape and a trickle of sand.
  function dig(pan) {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const t = ac.currentTime + 0.01;
    burst(ac, { t, len: 0.14 * jit(0.3), f: 1100 * jit(0.3), q: 1.6, gain: 0.05 * jit(0.3), pan, attack: 0.03 });
    for (let i = 0; i < 4; i++) burst(ac, { t: t + 0.08 + i * rnd(0.02, 0.05), len: 0.02, type: 'highpass', f: 5000, q: 0.7, gain: 0.015, pan });
  }
  // A call: a soft wooden knock on the frame.
  function knock(pan) {
    const ac = kit.live();
    if (!ac) return;
    const t = ac.currentTime + 0.005;
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(240 * jit(0.05), t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.12);
    const g = voice(ac, pan);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 0.18);
    o.connect(g);
    o.start(t); o.stop(t + 0.2);
    track(o);
    if (kit.noise) burst(ac, { t, len: 0.03, f: 900, q: 1.2, gain: 0.05, pan });
  }
  // A milestone: a small glassy chime, two notes. k sets its size.
  function chime(pan, k = 1) {
    const ac = kit.live();
    if (!ac) return;
    const root = [523.25, 587.33, 659.25, 783.99][Math.floor(Math.random() * 4)] * jit(0.004);
    [[1, 0], [1.5, 0.11]].forEach(([r, dly]) => {
      const t = ac.currentTime + 0.01 + dly;
      [1, 2.76, 5.4].forEach((m, j) => {
        const o = ac.createOscillator();
        o.frequency.value = root * r * m * jit(0.002);
        const g = voice(ac, pan);
        const peak = 0.09 * k / (1 + j * 2.2);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (1.8 - j * 0.5) * (0.7 + 0.3 * k));
        o.connect(g);
        o.start(t); o.stop(t + 1.9);
        track(o, 0.1);
      });
    });
  }

  function quiet() {
    const ac = kit.ac;
    if (!bed || !ac) return;
    const b = bed, t = ac.currentTime;
    bed = null;
    b.g.gain.cancelScheduledValues(t);
    b.g.gain.setTargetAtTime(0, t, 0.2);
    b.og.gain.cancelScheduledValues(t);
    b.og.gain.setTargetAtTime(0, t, 0.2);
    b.nodes.forEach(n => { try { n.stop(t + 1); } catch { /* stopped already */ } });
  }

  return { frame, land, dig, knock, chime, quiet, get busy() { return pending > 0; } };
}
