/* ---------- end finale hold ---------- */

/* ---------- city dimming ---------- */
// Live bursts push the city dark fast; it relights over about ten seconds.
import { reduced } from '../../../shared/stim.js';
import { cityDim } from '../util.ts';
import { game } from '../state.ts';
import { lights } from '../fx/lights.ts';
export function dimTick(dt: number) {
  if (game.place !== 'city') return;
  const goal = reduced() ? 0 : Math.min(1, lights.length / 12), up = goal > cityDim.value;
  cityDim.value += (goal - cityDim.value) * (1 - Math.exp(-dt / (up ? 1.5 : 10)));
  if (cityDim.value < 0.01 && !goal) cityDim.value = 0;
}
