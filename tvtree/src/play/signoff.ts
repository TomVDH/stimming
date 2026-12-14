import { TESTCARD, SNOW } from '../lib.ts';
import { reduce } from '../setup.ts';
import { state } from '../state.ts';
import { rnd } from '../util.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { changeChannel, shown } from '../screens/channels.ts';
import { party } from '../screens/party.ts';
import { watch } from '../screens/watch.ts';

/* ---------- the sign-off: a long calm ends the broadcast day ---------- */
// A set that signed off: the channel it had, and the one the egg gave it.
interface Off { s: TvSet; was: number; at: number }
// Calm lasts 4 minutes; a test card holds 25 s.
const CALM_MS = 4 * 60 * 1000, HOLD_S = 25, BACK_MS = 150;
let phase: 'idle' | 'test' | 'snow' = 'idle', lastInput = performance.now(), calm = 0;
let offs: Off[] = [], timers: number[] = [];
const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
function mix<T>(a: T[]) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
// Party, sync and the watchers own the screens; the egg waits.
const busy = () => party.phase !== 'idle' || watch.on || sets.some(s => s.syncOn);
// One lit set at a time, 0.8 to 1.6 s apart.
function signOff() {
  if (phase !== 'idle' || TESTCARD < 0) return;
  phase = 'test';
  state.signoff = true;
  offs = [];
  let t = 0;
  for (const s of mix(sets.filter(x => x.power))) {
    later(() => {
      if (!s.power) return;
      offs.push({ s, was: shown(s), at: TESTCARD });
      changeChannel(s, TESTCARD, false);
    }, t);
    t += rnd(800, 1600);
  }
  // After the hold, the sets that still show the card go to snow.
  later(() => {
    phase = 'snow';
    let u = 0;
    for (const o of mix(offs)) {
      later(() => {
        if (!o.s.power || shown(o.s) !== o.at) return;
        o.at = SNOW;
        changeChannel(o.s, SNOW, false);
      }, u);
      u += rnd(800, 1600);
    }
  }, t + HOLD_S * 1000);
}
// Input brings each set back to its old channel, unless the hand changed it.
function restore() {
  timers.forEach(clearTimeout);
  timers = [];
  const back = mix(offs);
  offs = [];
  phase = 'idle';
  state.signoff = false;
  // The first step waits a beat, so a click on a set lands first.
  back.forEach((o, i) => later(() => {
    if (o.s.power && shown(o.s) === o.at) changeChannel(o.s, o.was, false);
  }, BACK_MS * (i + 1)));
}
// The timer checks the last input; it never polls each frame.
function arm(ms: number) {
  clearTimeout(calm);
  calm = window.setTimeout(check, ms);
}
function check() {
  const left = CALM_MS - (performance.now() - lastInput);
  if (left > 0) return arm(left);
  // A hidden page or a busy toy tries again later.
  if (phase !== 'idle' || reduce || !state.ready || document.visibilityState !== 'visible' || busy()) return arm(30000);
  signOff();
}
function touch() {
  lastInput = performance.now();
  if (phase !== 'idle') restore();
}
(['pointermove', 'pointerdown', 'keydown', 'wheel'] as const).forEach(t => addEventListener(t, touch, { passive: true, capture: true }));
arm(CALM_MS);
// With ?dev, window.__signoff() starts the sign-off at once.
if (new URLSearchParams(location.search).has('dev')) Object.assign(window, { __signoff: () => { if (state.ready) signOff(); } });
