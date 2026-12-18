// Muddy rivulet heads: they run down the wall from the jet.
// A head stops on a window ledge, runs along it to a mullion, then pours on.
// It dies when its water runs out.
import { ledgeBelow, nearestDrip } from './layout.js';

const ALONG = 0.4;
const WANDER = 0.05;
const THIN = 0.25;
// A pouring head starts this far under its ledge.
const POUR = 0.02;

/**
 * @param {{ max?: number, rnd?: () => number }} [o]
 */
export function createRivulets({ max = 40, rnd = Math.random } = {}) {
  /** @type {{ x: number, y: number, vol: number, mud: number, held: boolean, ledge: number | null, drip: number }[]} */
  const heads = [];
  return {
    heads,
    spawn(x, y, mud, vol = 1) {
      if (heads.length >= max) return;
      heads.push({ x, y, vol, mud, held: false, ledge: ledgeBelow(x, y), drip: 0 });
    },
    step(dt) {
      for (let i = heads.length - 1; i >= 0; i--) {
        const h = heads[i];
        if (h.held) {
          const d = h.drip - h.x, s = ALONG * dt;
          if (Math.abs(d) <= s) {
            h.x = h.drip; h.y = h.ledge - POUR; h.held = false;
            h.ledge = ledgeBelow(h.x, h.y);
          } else h.x += Math.sign(d) * s;
        } else {
          h.y -= (0.5 + 0.7 * Math.min(1, h.vol)) * dt;
          h.x += (rnd() - 0.5) * 2 * WANDER * dt;
          if (h.ledge !== null && h.y <= h.ledge) {
            h.y = h.ledge; h.held = true; h.drip = nearestDrip(h.x);
          }
        }
        h.vol -= THIN * dt;
        if (h.vol <= 0) { heads[i] = heads[heads.length - 1]; heads.pop(); }
      }
    }
  };
}
