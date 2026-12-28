// The level of detail of a diorama. One page shows one diorama, so one level serves it all.
export type Level = 'low' | 'medium' | 'high';
const heard: (() => void)[] = [];
/** now is null until the host picks a level. Then the site's Quality sets the pixels, and the host's own switches set the light. */
export const LEVEL = {
  now: null as Level | null,
  /** Takes a level, or null for none, and tells all that listen. */
  set(level: Level | null) { if (level === LEVEL.now) return; LEVEL.now = level; for (const f of heard) f(); },
  /** Calls f after each change. */
  on(f: () => void) { heard.push(f); },
};
