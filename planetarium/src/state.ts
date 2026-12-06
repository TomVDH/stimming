// Values that more than one module writes.
import { isWorld, type WorldId } from './world/bodies.ts';
import { isRate, RATE0, type RateId } from './turn.ts';
import { saved } from './setup.ts';

const w = saved('world'), r = saved('rate');

export const state = {
  world: (isWorld(w) ? w : 'earth') as WorldId,
  rate: (isRate(r) ? r : RATE0) as RateId,
  // The stage is on screen and the tab shows.
  visible: true,
  // The first frame is drawn.
  ready: false,
};
