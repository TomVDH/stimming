// Shadow hold: decides when the sun's shadow map draws again.
// The map follows the camera, so a camera or sun move redraws it.
// A still, calm scene redraws it every few frames; windmill sails keep turning.

// Idle frames per redraw.
export const IDLE_EVERY = 3;
// Matrix and sun changes below this count as still.
const EPS = 1e-6;

export function createShadowHold() {
  const last = new Float64Array(35);
  let idle = 0, force = true;
  return {
    // Draws the map on the next frame: a rebuild, reset or tier change.
    dirty() { force = true; },
    // Input: camera view and projection elements, sun direction, and a busy flag.
    due({ view, proj, sun, busy }: { view: number[]; proj: number[]; sun: number[]; busy: boolean }) {
      let moved = false;
      const take = (src: number[], at: number) => {
        for (let i = 0; i < src.length; i++) {
          if (Math.abs(src[i] - last[at + i]) > EPS) moved = true;
          last[at + i] = src[i];
        }
      };
      take(view, 0);
      take(proj, 16);
      take(sun, 32);
      if (force || moved || busy || ++idle >= IDLE_EVERY) {
        force = false;
        idle = 0;
        return true;
      }
      return false;
    },
  };
}
