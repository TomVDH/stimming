// Only the local trial has clips. Other builds use the live card.
import { SHOTS, STUDIES } from './burstshots.js';

const clips = new Set();
export async function loadClips() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname) || !document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"')) return;
  try {
    const index = await fetch(new URL('./baked/index.json', import.meta.url), { cache: 'no-store' });
    if (index.ok) for (const kind of await index.json()) if (Object.hasOwn(SHOTS, kind)) clips.add(kind);
  } catch { /* A checkout without the trial opens live. */ }
}
export const hasClip = kind => clips.has(kind);
export const baked = v => !v.live && hasClip(v.kind);
export const clipSeconds = kind => STUDIES[kind]?.seconds ?? ({ desert: 24, ocean: 30, underwater: 20, giant: 24, eruption: 20, frozen: 20 })[kind] ?? 12;
