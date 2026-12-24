// Havoc bookkeeping: calm detection and the start of a havoc chain.
import { awakeTiles } from './water.ts';
import { snapshotWorld } from './snapshot.ts';

export function isCalm(w) {
  return w.bus.emitters.length === 0 && awakeTiles(w.fluid) === 0 && !(w.debris?.awake > 0);
}

// The first trigger after calm marks the chain and keeps the calm world for Reset.
export function beginHavoc(w) {
  if (w.havocSince === null && isCalm(w)) {
    w.calm = snapshotWorld(w);
    w.havocSince = w.tick;
  }
}
