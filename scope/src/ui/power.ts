/* ---------- power-on ---------- */
import { sound, reduced } from '../../../shared/stim.js';
import { game } from '../state.ts';
import { now } from '../main.ts';
import { poke } from '../loop.ts';
import { paintHud } from '../hud.ts';
export const SND_BLINK = 2.8, sndBlink = { t0: -1e9 };

export function powerOn() { if (game.powerT0 === Infinity) { game.powerT0 = now(); poke(); blinkSound(); } }
// The sound reminder blinks four times; the HUD repaints only while it blinks.
export function blinkSound() {
  if (sound.on || reduced()) return;
  sndBlink.t0 = now();
  const iv = setInterval(() => { paintHud(); poke(); if (now() - sndBlink.t0 > SND_BLINK) clearInterval(iv); }, 175);
}
