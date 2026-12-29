/* ---------- the idle duck ---------- */
// With no input for IDLE_S seconds the sound sinks to DUCK of its level.
// Input brings it back slowly; a song never ducks.
import { game } from '../state.ts';
export const DUCK = 0.05, IDLE_S = 5, SINK = 1, RISE = 0.6;
let timer: ReturnType<typeof setTimeout> | undefined, low = false;
// tau is the time constant; the move is 95 % done after three of them.
function aim(to: number, tau: number) {
  low = to < 1;
  const g = game.chain?.duck;
  if (!g) return;
  const at = g.context.currentTime;
  g.gain.cancelScheduledValues(at);
  g.gain.setTargetAtTime(to, at, tau);
}
export function stir() {
  clearTimeout(timer);
  if (low) aim(1, RISE);
  timer = setTimeout(() => { if (!game.tape) aim(DUCK, SINK); }, IDLE_S * 1000);
}
