// How the cat follows the camera: a slow turn that starts and stops softly. Pure.

/** ahead: radians that the model's face looks aside at no turn. most: the farthest it looks aside.
 *  ease: seconds of the turn. least: radians that it ignores. */
export const GAZE = { ahead: .88, most: .85, ease: 3.2, least: .004 };

/** The turn that points the face at an eye, x aside and z out from the cat. */
export const facing = (x: number, z: number) =>
  Math.min(GAZE.most, Math.max(-GAZE.most, Math.atan2(x, Math.max(.01, z)))) - GAZE.ahead;

/** still: the cat takes its place at once. */
export function turner(still: boolean) {
  let at = facing(0, 1), pace = 0;
  return {
    get at() { return at; },
    /** Goes on to the turn. True while it moves. */
    step(to: number, dt: number) {
      const off = at - to;
      if (Math.abs(off) < GAZE.least && Math.abs(pace) < GAZE.least) return false;
      if (still) { at = to; pace = 0; return true; }
      const o = 2 / GAZE.ease, e = Math.exp(-o * dt), v = (pace + o * off) * dt;
      pace = (pace - o * v) * e;
      at = to + (off + v) * e;
      return true;
    },
  };
}
