// Dev-only test blast: heat, a blast ring, shake, fear and ground marks.
import { emit, CH, SHAPE } from './hazards.ts';
import { stamp, GC } from './ground.ts';
import { beginHavoc } from './director.ts';
import { push } from './events.ts';
import { displace, depthAt } from './water.ts';
import type { World } from './world.ts';
import type { Point } from './grid.ts';

export function testBlast(w: World, { x, z, r = 60 }: Point & { r?: number }) {
  beginHavoc(w);
  const bus = w.bus;
  emit(bus, { ch: CH.HEAT, shape: SHAPE.DISC, x, z, r, s: 1, duration: 1 });
  emit(bus, { ch: CH.BLAST, shape: SHAPE.RING, x, z, r, r0: 0, speed: 120, s: 25, duration: 3 });
  emit(bus, { ch: CH.SHAKE, shape: SHAPE.GLOBAL, x, z, r: 1, s: 0.6, duration: 2 });
  emit(bus, { ch: CH.ALARM, shape: SHAPE.DISC, x, z, r: 6 * r, s: 1, duration: 6, fear: 1, fearR: 6 * r });
  // Over water the blast goes off at the surface; nothing scorches the seabed.
  if (depthAt(w.fluid, x, z) <= 0.4) {
    stamp(w.ground, GC.SCORCH, x, z, r, 255, 'max', 0.6);
    stamp(w.ground, GC.FLATTEN, x, z, 2 * r, 220, 'max', 0.5);
    // The core of the blast strips yards, roads, props and trees.
    stamp(w.ground, GC.STRIPPED, x, z, 0.45 * r, 255, 'max', 0.3);
  }
  // Water inside the blast is thrown outward as a ring wave.
  displace(w.fluid, x, z, r, r / 20);
  push(w, 'blast', r, x, z, { kind: 'test' });
  return { x, z, r };
}
