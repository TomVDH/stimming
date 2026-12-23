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

/** A plume gets smaller and thinner with its distance from the crossing. */
const fit = (f: Flue, seed: number) => {
  const far = Math.min(1, Math.hypot(f.x, f.z) / REACH);
  return { ...f, seed, size: (.74 - .42 * far) * (.88 + .24 * seed), k: .72 - .44 * far };
};

/** near: the row houses, which all smoke. far: every stack behind the block. */
export function plumes(near: readonly Flue[], far: readonly Flue[]): Plume[] {
  const out: Plume[] = near.map((f, i) => fit(f, share(i + 20)));
  const clear = (f: Flue) => [FLUE, ...out].every(o => Math.hypot(o.x - f.x, o.z - f.z) >= APART);
  // The order is mixed, so the smoke spreads over the whole distance.
  const mixed = far.map((f, i) => ({ f, at: share(i + 50) })).sort((a, b) => a.at - b.at);
  let count = 0;
  for (const { f, at } of mixed) {
    if (count >= FAR_MAX) break;
    if (Math.hypot(f.x, f.z) > REACH || !clear(f)) continue;
    out.push(fit(f, at));
    count++;
  }
  return out;
}
