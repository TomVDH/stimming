// First light: a world's glide in, seen through the probe that first imaged it.
// The picture holds after the glide, then dissolves into the live view.
// Tom, 2026-12-06: "emulate the first good image made of it with the probe that made it".
import type { BandNumbers, ProbeNumbers } from '../../../shared/probecam.js';
import type { WorldId } from '../world/bodies.ts';
import type { Post } from './post.ts';

// Each world's first good image: a camera and a band from the shared module.
export const FIRST: Partial<Record<WorldId, { camera: string; band: string | null }>> = {
  // Mariner 10, 5 February 1974: Venus's cloud markings, first seen in UV.
  venus: { camera: 'mariner10', band: 'uv' },
  // Luna 3, 7 October 1959: the first picture of the far side, on film.
  moon: { camera: 'luna3', band: null },
};

// After the glide, the old picture holds this long.
const HOLD_MS = 1500;
const FADE_MS = 2500;
// Reduced motion has no glide: the picture holds longer instead.
const HOLD_STILL_MS = 3000;

export function makeFirstLight(o: {
  post: Post;
  probeOf: (cam: string) => ProbeNumbers | null;
  bandOf: (id: string) => BandNumbers | null;
  world: () => WorldId;
  // Puts the player's own camera and filter back.
  restore: () => void;
  request: () => void;
}) {
  let on: WorldId | null = null, timer = 0, raf = 0;
  // Ends First light; restore puts the player's settings back.
  const end = (restore: boolean) => {
    if (!on) return;
    on = null;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    o.post.fade(1);
    if (restore) o.restore();
  };
  const dissolve = () => {
    const t0 = performance.now();
    const tick = () => {
      if (on !== o.world()) { end(true); return; }
      const k = Math.min(1, (performance.now() - t0) / FADE_MS);
      // An even S-curve from the old picture to the live one.
      o.post.fade(1 - k * k * (3 - 2 * k));
      o.request();
      if (k < 1) raf = requestAnimationFrame(tick);
      else end(true);
    };
    tick();
  };
  return {
    // Starts at the glide; glideMs is 0 under reduced motion.
    start(id: WorldId, glideMs: number) {
      const f = FIRST[id], cam = f ? o.probeOf(f.camera) : null;
      if (!f || !cam) return;
      on = id;
      o.post.probe(cam);
      o.post.band(f.band ? o.bandOf(f.band) : null);
      o.post.fade(1);
      o.request();
      timer = window.setTimeout(dissolve, glideMs ? glideMs + HOLD_MS : HOLD_STILL_MS);
    },
    // A world change or a new setting ends it at once.
    stop: () => end(true),
    cancel: () => end(false),
  };
}
