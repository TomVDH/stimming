// Which chimneys smoke, and how big each plume stands. Pure.
import { FLUE } from '../measures.ts';

/** A chimney's mouth in the world, in metres. */
export interface Flue { x: number; y: number; z: number }
/** size: the plume's size against the shop's own. seed: 0 to 1, for its shape. k: its strength. */
export interface Plume extends Flue { size: number; seed: number; k: number }

/** Plumes stand this far apart, so each reads alone. */
const APART = 9;
/** No plume starts past this distance from the crossing: the lens ends at 90 m. */
const REACH = 74;
/** The most plumes over the far houses. */
export const FAR_MAX = 11;

const share = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** near: the row houses, which all smoke. far: every stack behind the block. */
export function plumes(near: readonly Flue[], far: readonly Flue[]): Plume[] {
  const out: Plume[] = near.map((f, i) => ({ ...f, size: .72 + .22 * share(i), seed: share(i + 20), k: .8 }));
  const clear = (f: Flue) => [FLUE, ...out].every(o => Math.hypot(o.x - f.x, o.z - f.z) >= APART);
  // The order is mixed, so the smoke spreads over the whole distance.
  const mixed = far.map((f, i) => ({ f, at: share(i + 50) })).sort((a, b) => a.at - b.at);
  let count = 0;
  for (const { f, at } of mixed) {
    if (count >= FAR_MAX) break;
    const way = Math.hypot(f.x, f.z);
    if (way > REACH || !clear(f)) continue;
    // A far plume stands taller, so it clears the roofs before it.
    out.push({ ...f, size: 1 + .9 * way / REACH, seed: at, k: 1 });
    count++;
  }
  return out;
}
