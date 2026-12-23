// The egg hint shows every 45 to 90 s, for EGG_T seconds, while no song plays; it names each codeword in turn.
// Its HUD repaints only while it shows.
// The first showing, soon after start, lists all codewords for EGG_LIST_T seconds.
import { reduced } from '../../../shared/stim.js';
import { clamp, fromHz, PHOS_KEY } from '../util.ts';
import { type Vec2 } from '../types.ts';
import { game } from '../state.ts';
import { sync } from '../sound/sound.ts';
import { setTheta, thetaAt } from '../signal/space.ts';
import { PRESETS } from '../signal/shapes.ts';
import { changed } from '../signal/beam.ts';
import { egg, kit, now, PHOS, PHOS_DEFAULT, store, ui, visible, WORDS } from '../main.ts';
import { poke } from '../loop.ts';
import { gcd } from '../input.ts';
import { paintHud } from '../hud.ts';
export const EGG_T = 2.6, EGG_LIST_T = 7, GLYPHS = '#%&/<>_|01';

export function setPitch(f: number) {
  game.pitch = clamp(f, 40, 400);
  paintHud();
  // Playback rate moves the pitch now; a fresh buffer follows at rest.
  if (game.voice && kit.ac) game.voice.src.playbackRate.setValueAtTime(game.pitch / game.voice.pitch, kit.ac.currentTime);
  game.sliding = true;
  clearTimeout(game.pitchT);
  game.pitchT = setTimeout(() => { game.sliding = false; game.dirty = true; sync(); poke(); }, 160);
  poke();
}
export function stepPitch(dir: number) {
  const f = clamp(game.pitch * 2 ** (dir / 12), 40, 400);
  ui.slider!.set(fromHz(f));
  setPitch(f);
}
export function shuffle() {
  if (game.mode === 'pen') {
    let k = game.presetIdx;
    while (k === game.presetIdx) k = Math.floor(Math.random() * PRESETS.length);
    game.presetIdx = k;
    game.pen = PRESETS[k]();
    setTheta(0);
  } else {
    const pairs: Vec2[] = [];
    for (let a = 1; a <= game.KG; a++) for (let b = 1; b <= game.KG; b++) if (gcd(a, b) === 1 && !(game.knot && game.knot.a === a && game.knot.b === b)) pairs.push([a, b]);
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    game.knot = { a, b };
  }
  changed();
}
export function clear() {
  if (game.mode === 'pen') game.pen = null; else game.knot = null;
  changed();
}
export function setPhosphor(i: string | number) {
  game.phos = clamp(Math.floor(Number(i) || 0), 0, PHOS.length - 1);
  store.set(PHOS_KEY, String(game.phos));
  if (ui.setting('phosphor')?.value !== String(game.phos)) ui.setting('phosphor')?.set(String(game.phos));
  paintHud(); poke();
}
export const nextPhosphor = () => setPhosphor((game.phos + 1) % PHOS.length);
// Spin freezes the figure where it stands, or sets it turning again.
export function toggleSpin() {
  if (reduced()) return;
  const th = thetaAt(now());
  game.spinOn = !game.spinOn; setTheta(th);
  paintHud(); game.dirty = true; sync(); poke();
}
// Reset returns to the first visit: Knot 3:2 (the cube waits in Pen), 110 hertz, teal, turning.
export function resetAll() {
  game.mode = 'knot'; ui.choice!.set('knot');
  game.presetIdx = 0; game.pen = PRESETS[0](); game.knot = { a: 3, b: 2 }; game.pickCell = [3, 2];
  setPhosphor(PHOS_DEFAULT);
  game.spinOn = !reduced(); setTheta(0);
  ui.slider!.set(fromHz(110));
  setPitch(110);
  changed();
}
export function scheduleEgg(ms = 45000 + Math.random() * 45000) { setTimeout(showEgg, ms); }
export function showEgg() {
  // The list waits until the tube has been on for 1.5 s.
  if (egg.all && !(now() - game.powerT0 > 1.5)) { scheduleEgg(500); return; }
  if (!visible || game.tape || document.hidden) { scheduleEgg(egg.all ? 3000 : undefined); return; }
  // Each later showing names one codeword, in turn.
  if (!egg.all) egg.word = WORDS[egg.n++ % WORDS.length];
  egg.t0 = now();
  const iv = setInterval(() => {
    if (now() - egg.t0 > (egg.all ? EGG_LIST_T : EGG_T)) { clearInterval(iv); egg.t0 = -1; egg.all = false; paintHud(); scheduleEgg(); return; }
    paintHud(); poke();
  }, 70);
}
// Typing "hint" lists every codeword again, while no song plays.
export function hintEgg() {
  if (game.tape) return;
  egg.all = true;
  if (egg.t0 >= 0) { egg.t0 = now(); return; }
  egg.t0 = now();
  const iv = setInterval(() => {
    if (now() - egg.t0 > EGG_LIST_T) { clearInterval(iv); egg.t0 = -1; egg.all = false; paintHud(); return; }
    paintHud(); poke();
  }, 70);
}
