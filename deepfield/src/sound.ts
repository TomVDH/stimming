// @ts-nocheck: audioKit, sound and whenVisible are plain JS in shared/stim.js.
// The space rumble: a constant, dense, deep surround drone, a seamless loop.
// It plays only with sound on; the shell's sound button sets that, off by default.
// The loop, its zoom levels, the hall and the ease come from shared/space-sound.ts.
// K: starchart/src/sound.ts unfade and the rumble's chain.
// K: starchart/main.js hear and soundTick: the idle fade and cut.
import { audioKit, sound, whenVisible } from '../../shared/stim.js';
import { ease, echoHall, renderBed, zoomAt, LOOP } from '../../shared/space-sound.js';

// Gargantua's root in Hz.
const ROOT = 69.3;
// Nearness is 1 on the long lens, 0 on the full view, -1.75 at x32.
// Deep Field's zoom to nearness: long lens, wide, full, x4, x32.
const NEAR: [number, number][] = [[0, 1], [1, 0.69], [2, 0], [4, -0.7], [7, -1.75]];
// A table's value at x, straight between rows, held past each end.
const at = (tab: [number, number][], x: number) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    const [x1, y1] = tab[i], [x0, y0] = tab[i - 1];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
};
// The rumble's gain at Deep Field's zoom z; past x32 it holds.
export const rumbleAt = (z: number) => 10 ** (zoomAt(at(NEAR, z)).rumble / 20);

// The voice eases in over XIN s after XWAIT s; the loop plays at 0.12; the hall takes 0.8.
const XIN = 6, XWAIT = 0.4, BED = 0.12, HALL = 0.8;
// Left alone, the sound fades from 86 s and stops at 90 s; ?idle=0.1 scales both for checks.
const IDLE_K = Number(new URLSearchParams(location.search).get('idle')) || 1;
const CUT_AT = 90 * IDLE_K, CUT_FADE = 4 * IDLE_K;

export function createSound(stage: HTMLElement) {
  const kit = audioKit({ gain: 0.385, sleepMs: 3000 });
  // A wide hall: three long echoes, low passed.
  let hall = null;
  function hallOf(ac) {
    if (hall && hall.ac === ac) return hall.in;
    const inp = echoHall(ac, kit.out);
    hall = { ac, in: inp };
    return inp;
  }

  let bed = null, drone = null, level = rumbleAt(2);
  // The voice: the loop, its zoom level, then the eased gain into the out and the hall.
  function start() {
    const ac = kit.live();
    if (!ac || (drone && drone.ac === ac)) return;
    const t = ac.currentTime + 0.02;
    const g = ac.createGain();
    ease(g.gain, t + XWAIT, XIN, true, ac);
    g.connect(kit.out);
    const send = ac.createGain();
    send.gain.value = HALL;
    g.connect(send).connect(hallOf(ac));
    const rumOn = ac.createGain();
    rumOn.gain.value = level;
    rumOn.connect(g);
    const me = { ac, g, rumOn, src: null };
    drone = me;
    const bedP = bed && bed.ac === ac ? Promise.resolve(bed.b) : renderBed(ac, ROOT).then(b => (bed = { ac, b }).b);
    bedP.then(b => {
      // A mute or a hidden tab won the race: drop this one.
      if (drone !== me || kit.live() !== ac) return;
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const a = ac.createGain();
      a.gain.value = BED;
      s.connect(a).connect(rumOn);
      s.start(ac.currentTime + 0.02, Math.random() * LOOP);
      me.src = s;
    });
  }
  function quiet() {
    if (!drone) return;
    try { drone.src?.stop(); } catch { /* Not started. */ }
    drone.g.disconnect();
    drone = null;
  }
  // Fades the voice out over dur s, before the cut.
  function fade(dur) {
    if (drone) ease(drone.g.gain, drone.ac.currentTime, dur, false, drone.ac);
  }
  // Stops a fade and brings the voice back over about 2 s.
  function unfade() {
    if (!drone) return;
    const t = drone.ac.currentTime, p = drone.g.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); }
    p.setTargetAtTime(1, t, 0.7);
  }

  // The stage: awake, fade or cut.
  let heardAt = performance.now(), timer = 0, state = 'awake', visible = true;
  // Input brings the sound back from where it is.
  function hear() {
    heardAt = performance.now();
    if (!visible) return;
    const was = state;
    state = 'awake';
    if (was === 'fade') unfade();
    // The page has had a gesture, so the context may resume without a new one.
    if (was === 'cut' && sound.on && kit.ac?.state === 'suspended' && navigator.userActivation?.hasBeenActive !== false) kit.wake();
    if (sound.on) start();
    if (!timer) timer = setTimeout(tick, (CUT_AT - CUT_FADE) * 1000);
  }
  // One timer: it checks the idle time and arms itself for the next stage.
  function tick() {
    timer = 0;
    if (!visible || !sound.on || state === 'cut') return;
    const idle = (performance.now() - heardAt) / 1000;
    if (idle >= CUT_AT) {
      state = 'cut';
      quiet();
      kit.rest(() => state === 'cut');
      return;
    }
    let next = CUT_AT - CUT_FADE;
    if (idle >= CUT_AT - CUT_FADE) {
      if (state !== 'fade') { fade(CUT_AT - idle); state = 'fade'; }
      next = CUT_AT;
    }
    timer = setTimeout(tick, (next - idle) * 1000 + 20);
  }
  // Plain mouse moves do not wake it; presses, wheels and keys do.
  // The shell's unlock runs first, in the capture phase, so the context is asked to resume.
  for (const t of ['pointerdown', 'wheel', 'keydown']) addEventListener(t, hear, { passive: true });
  whenVisible(stage, on => {
    visible = on;
    if (on) hear();
    else { quiet(); clearTimeout(timer); timer = 0; }
  });
  sound.onChange(on => {
    if (on) { state = 'cut'; hear(); }
    else { quiet(); clearTimeout(timer); timer = 0; }
  });

  const api = {
    // The zoom mix, once a frame while the loop runs.
    mix(z: number) {
      const r = rumbleAt(z);
      if (Math.abs(r - level) < 0.01) return;
      level = r;
      if (drone) drone.rumOn.gain.setTargetAtTime(r, drone.ac.currentTime, 0.4);
    },
    // For checks under ?dev.
    get state() { return { state, on: sound.on, ac: kit.ac?.state ?? null, playing: !!drone?.src, level }; },
  };
  if (new URLSearchParams(location.search).has('dev')) Object.assign(globalThis, { deepfieldSound: api });
  return api;
}
