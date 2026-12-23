// Brings full detail back after a slow spell. Another program can load the GPU for a while.

interface Ladder { readonly rung: number; readonly frameTime: number; reset(): void }
// Smooth seconds before the first try. Each later try waits three times as long, to the last.
const FIRST = 8, LAST = 240, SMOOTH = 1 / 55;

export function makeClimb(D: Ladder) {
  let fair = 0, wait = FIRST;
  return {
    /** Once a frame, after the ladder's own watch. */
    frame(dt: number) {
      fair = D.rung && D.frameTime < SMOOTH ? fair + dt : 0;
      if (fair < wait) return;
      fair = 0;
      wait = Math.min(LAST, wait * 3);
      D.reset();
    },
    /** A pick in Settings starts the waits again. */
    reset() { fair = 0; wait = FIRST; },
  };
}
