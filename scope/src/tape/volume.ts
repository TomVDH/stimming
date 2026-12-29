/* ---------- the volume of each voice in a song ---------- */
// Voice -1 is the main scope; 0 and up are the minis.
import { clamp } from '../util.ts';
import { type Vec2 } from '../types.ts';
import { game } from '../state.ts';
import { now } from '../main.ts';
import { MINI_R, partLevel } from './tape.ts';
// The voice under a point on the face, or null between the rings.
export function voiceAt(p: Vec2) {
  const T = game.tape!, m = T.song!.pos.findIndex(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= MINI_R * 1.1);
  if (m >= 0) return m < T.parts!.length ? m : null;
  return Math.abs(p[0]) <= 2.9 && Math.abs(p[1]) <= 2.9 ? -1 : null;
}
const volOf = (m: number) => (m < 0 ? game.tape!.mainVol : game.tape!.vol[m]) ?? 1;
// The main voice runs from mute to 100 %, a mini to 150 %.
function setVol(m: number, v: number) {
  const T = game.tape!;
  if (m < 0) { T.mainVol = clamp(v); T.mainVolT = now(); } else { T.vol[m] = clamp(v, 0, 1.5); T.volT[m] = now(); }
  const g = m < 0 ? T.mg0 : T.pg?.[m];
  g?.gain.setTargetAtTime(m < 0 ? T.mainVol : partLevel(m), g.context.currentTime, 0.03);
}
export function turnVoice(m: number, step: number) {
  // A plain scroll makes the present levels the new mix.
  game.tape!.solo = null;
  setVol(m, volOf(m) - step);
}
// Every voice but m scales by one factor, so the balance between them holds.
// Scrolling back up to 1 restores the mix.
export function turnOthers(m: number, step: number) {
  const T = game.tape!;
  T.solo ||= { f: 1, mix: [-1, ...T.parts!.keys()].map(volOf) };
  T.solo.f = clamp(T.solo.f - step);
  T.solo.mix.forEach((v, i) => setVol(i - 1, i - 1 === m ? v : v * T.solo!.f));
}
