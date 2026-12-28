// The level of detail of a diorama. One page shows one diorama, so one level serves it all.
import type { GraphicsFlags } from '../graphics.js';

export type Level = 'low' | 'medium' | 'high';
/** What each level switches on (graphics.ts). At High, the traced reflections stand in for those of the picture. */
export const LIGHTING: Record<Level, Required<GraphicsFlags>> = {
  low: { gi: false, ao: false, rays: false, ssr: true },
  medium: { gi: false, ao: true, rays: false, ssr: true },
  high: { gi: true, ao: true, rays: true, ssr: true },
};
const heard: (() => void)[] = [];
/** now is null until the host picks a level. Then the site's Quality sets the pixels, and the host's own switches set the light. */
export const LEVEL = {
  now: null as Level | null,
  /** The viewer's own switches, or null while the level decides. */
  light: null as GraphicsFlags | null,
  /** Takes a level, or null for none, and tells all that listen. */
  set(level: Level | null) { if (level === LEVEL.now) return; LEVEL.now = level; for (const f of heard) f(); },
  /** Whether a switch is on. Without a level, none is. */
  has: (k: keyof GraphicsFlags) => LEVEL.now !== null && (LEVEL.light?.[k] ?? LIGHTING[LEVEL.now][k]),
  /** Calls f after each change. */
  on(f: () => void) { heard.push(f); },
};
