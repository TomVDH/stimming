// Values that more than one module writes.
import { isWorld, type WorldId } from './world/bodies.ts';
import { RATE0, type RateId } from './turn.ts';
import { saved } from './setup.ts';

const w = saved('world');
// Settings > Detail; with none stored, the site's Quality High reads High.
const siteHigh = () => { try { return localStorage.getItem('stimming.quality') === 'high'; } catch { return false; } };
const d = saved('detail'), m = saved('motion');

export const state = {
  world: (isWorld(w) ? w : 'earth') as WorldId,
  // Every visit starts at real time (Tom, 2026-12-07).
  rate: RATE0 as RateId,
  // The stage is on screen and the tab shows.
  visible: true,
  // The first frame is drawn.
  ready: false,
  // Settings > Detail: low, std or high.
  detail: d === 'low' || d === 'std' || d === 'high' ? d : siteHigh() ? 'high' : 'std',
  // Settings > Motion: lively, film or slow.
  motion: m === 'film' || m === 'slow' ? m : 'lively',
};
