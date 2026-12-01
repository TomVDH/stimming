// The cold glass's clock: cold beer chills the wall, then fog, beads and runs.
// The same as the cold part of foamStep() in beer/index.html at c1e9e727.
import { wetGlassMotion } from '../../../shared/wetglass.js';
import { ease } from '../util.ts';

export function createWetClock() {
  const move = wetGlassMotion();
  const s = {
    cold: 0, wetT: 0, move,
    // filled: the glass holds beer. slow: reduced motion.
    step(dt: number, filled: boolean, slow: boolean) {
      const coldT = filled ? 1 : 0;
      s.cold += (coldT - s.cold) * ease(dt, coldT > s.cold ? 5 : 90);
      // Fog first, then beads, then runs: about 40 s from a fresh pour.
      if (s.cold > 0.3) s.wetT = Math.min(s.wetT + dt / 40, 1);
      move.step(dt * (slow ? 0.3 : 1) * s.wetT, 0);
    },
    reset() { s.cold = 0; s.wetT = 0; },
  };
  return s;
}
