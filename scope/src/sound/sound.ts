import { sound } from '../../../shared/stim.js';
import { clamp, drifting, TAU } from '../util.ts';
import { type Chain, type Knot, type Shape, type Vec2, type Voice } from '../types.ts';
import { game } from '../state.ts';
import { FADE, KNOT_AMP, N, project, SPIN_T, thetaAt, TILT } from '../signal/space.ts';
import { kit, now, visible } from '../main.ts';
import { LOUD_RMS, meanSq } from '../tape/tape.ts';
export function fade(v: Voice, at: number) {
  v.gain.gain.cancelScheduledValues(at);
  v.gain.gain.setValueAtTime(v.gain.gain.value, at);
  v.gain.gain.linearRampToValueAtTime(0, at + FADE);
  try { v.src.stop(at + FADE + 0.02); } catch (err) { /* the node already stopped */ }
}

export function ensureChain(ac: AudioContext): Chain {
  if (game.chain?.ac === ac) return game.chain;
  // A low cut drops the offset; a gentle low pass softens sharp corners.
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 15; hp.Q.value = 0.5;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; lp.Q.value = 0.5;
  const level = ac.createGain(); level.gain.value = 0.38;
  const duck = ac.createGain();
  hp.connect(lp); lp.connect(level); level.connect(duck); duck.connect(kit.out!);
  game.chain = { ac, in: hp, duck };
  return game.chain;
}
// A still voice holds whole laps, about half a second of them.
// A spinning voice holds one whole turn, SPIN_T seconds.
export function penWave(S: Shape, sr: number) {
  const spin = drifting() && !S.flat, th0 = thetaAt(now());
  const laps = spin ? Math.max(1, Math.round(game.pitch * SPIN_T)) : Math.max(1, Math.round(game.pitch * 0.5));
  const len = spin ? Math.round(SPIN_T * sr) : Math.round(laps * sr / game.pitch);
  const L = new Float32Array(len), R = new Float32Array(len), lp = S.loop, out: Vec2 = [0, 0];
  const ct = Math.cos(S.flat ? 0 : TILT), st = Math.sin(S.flat ? 0 : TILT);
  for (let k = 0; k < len; k++) {
    const ph = ((k * laps) / len % 1) * N, i = ph | 0, f = ph - i, j = i + 1 === N ? 0 : i + 1;
    const x = lp[3 * i] + (lp[3 * j] - lp[3 * i]) * f, y = lp[3 * i + 1] + (lp[3 * j + 1] - lp[3 * i + 1]) * f, z = lp[3 * i + 2] + (lp[3 * j + 2] - lp[3 * i + 2]) * f;
    if (S.flat) { out[0] = x; out[1] = y; } else project(x, y, z, spin ? th0 + TAU * k / len : th0, ct, st, out);
    L[k] = clamp((out[0] + S.off[0]) / 5, -1, 1);
    R[k] = clamp((out[1] + S.off[1]) / 5, -1, 1);
  }
  return { L, R, len, pitch: game.pitch };
}
// The knot is a curve on a cylinder; a turn of spin adds one cycle on the left.
// The higher tone sits at the pitch.
export function knotWave(k: Knot, sr: number) {
  const spin = drifting(), T = spin ? SPIN_T : 1, len = Math.round(T * sr), th0 = thetaAt(now());
  const fb = Math.max(1, Math.round((game.pitch / Math.max(k.a, k.b)) * T)) / T, extra = spin ? 1 / T : 0;
  const L = new Float32Array(len), R = new Float32Array(len), A = KNOT_AMP / 5;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    L[i] = A * Math.sin(TAU * (k.a * fb + extra) * t + th0);
    R[i] = A * Math.sin(TAU * k.b * fb * t);
  }
  return { L, R, len, pitch: game.pitch };
}
export function signal(sr: number) {
  if (game.tape) return null;
  if (game.mode === 'pen') return game.pen ? penWave(game.pen, sr) : null;
  return game.knot ? knotWave(game.knot, sr) : null;
}
// The voice follows the current shape; a new shape crossfades in.
export function sync() {
  if (!visible || !sound.on || !game.dirty) return;
  const ac = kit.live();
  if (!ac) return;
  if (game.hooked !== ac) { game.hooked = ac; ac.addEventListener('statechange', () => { if (ac.state === 'running') sync(); }); }
  game.dirty = false;
  const at = ac.currentTime;
  if (game.voice) fade(game.voice, at);
  game.voice = null;
  const s = signal(ac.sampleRate);
  if (!s) return;
  const buf = ac.createBuffer(2, s.len, ac.sampleRate);
  buf.copyToChannel(s.L, 0); buf.copyToChannel(s.R, 1);
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  // Every shape plays at LOUD_RMS, the level the songs aim for.
  const gain = ac.createGain(), lv = Math.min(3, LOUD_RMS / Math.max(1e-4, Math.sqrt(meanSq(s.L, s.R))));
  gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(lv, at + FADE);
  src.connect(gain); gain.connect(ensureChain(ac).in);
  src.start(at);
  game.voice = { src, gain, pitch: s.pitch };
}
export function silence() {
  if (game.voice && kit.ac) fade(game.voice, kit.ac.currentTime);
  game.voice = null; game.dirty = true;
}
