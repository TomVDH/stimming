// Values that more than one module writes.
import { isWorld, type WorldId } from './world/bodies.ts';
import { RATE0, type RateId } from './turn.ts';
import { saved } from './setup.ts';

const w = saved('world');
// Settings > Detail; with none stored, the site's Quality High reads High.
const siteHigh = () => { try { return localStorage.getItem('stimming.quality') === 'high'; } catch { return false; } };
const d = saved('detail'), m = saved('motion');
// Motion split three ways (Tom, 2026-12-07/08): Look is Lively or Film, Slow became Battery saver, the frame cap its own row.
// An old Motion pick carries over once: Film keeps its 30 fps, Slow turns the saver on.
const lk = saved('look') ?? (m === 'film' ? 'film' : null), fp = saved('fps') ?? (m === 'film' ? 'capped' : null), sv = saved('saver') ?? (m === 'slow' ? '1' : null);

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
  // Settings > Performance > Look: lively or film (the blend and the shutter).
  look: (lk === 'film' ? 'film' : 'lively') as 'lively' | 'film',
  // Settings > Performance > Frame rate: capped at 30, smooth at 60, or the display's own.
  fps: (fp === 'capped' || fp === 'smooth' ? fp : 'max') as 'capped' | 'smooth' | 'max',
  // Settings > Performance > Battery saver: a slower drift, ambient motion held low, 30 fps at most.
  saver: sv === '1',
};
