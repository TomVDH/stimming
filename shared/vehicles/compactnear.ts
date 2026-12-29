// The near model of the compact sedan of 2000, as the Blender build packs it. Units are metres.
// car.ts loads it on a page with the rare car. A page that always shows the car loads it itself:
//   await loadCompact();
//   const car = makeCar(keep, { kind: 'compact' });
// Without it makeCar() gives the car its first body (compact.ts).
// tools/compact-sedan/build/step6_module.mjs writes the levels.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Coat } from './meshwork.js';

/** One part: its coat, then places, ways, uv, shade and the corners of its triangles, each packed as text. */
type Row = [string, string, string, string, string, string];
/** One level of the near model. face is the sheet of the dials. leather holds the grain and the wear of the seats. */
export interface Near { level: number; body: Row[]; wheel: Row[]; face: string; leather: { bump: string; wear: string } | null }

/** The level that the toys draw. Level 0 is the finest, for a viewer page. */
export const NEAR_LEVEL = 1;

let near: Near | null = null;

/** Loads one level of the near model. The first level that a page loads stays. */
export async function loadCompact(level = NEAR_LEVEL): Promise<void> {
  near ??= (await import(`./compactnear/level${level}.js`)).NEAR as Near;
}

/** Takes a level that the page holds already. */
export function useCompact(data: Near): void { near = data; }

/** The loaded level, or null. */
export const compactNear = (): Near | null => near;

const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

/** Unpacks parts. Each triangle gets its own three corners, as the car's code expects. unit: steps in one metre. */
function unpack(rows: Row[], unit: number): [Coat, BufferGeometry][] {
  return rows.map(([coat, p, n, uv, tone, corners]) => {
    const P = new Int16Array(bytes(p)), N = new Int8Array(bytes(n)), U = uv ? new Float32Array(bytes(uv)) : null, T = tone ? new Float32Array(bytes(tone)) : null;
    const at = P.length / 3 > 65535 ? new Uint32Array(bytes(corners)) : new Uint16Array(bytes(corners)), count = at.length;
    const place = new Float32Array(3 * count), way = new Float32Array(3 * count), map = new Float32Array(2 * count), shade = T ? new Float32Array(count) : null;
    for (let i = 0; i < count; i++) {
      const j = at[i];
      for (let k = 0; k < 3; k++) { place[3 * i + k] = P[3 * j + k] / unit; way[3 * i + k] = N[3 * j + k] / 127; }
      if (U) { map[2 * i] = U[2 * j]; map[2 * i + 1] = U[2 * j + 1]; }
      if (shade && T) shade[i] = T[j];
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(place, 3));
    g.setAttribute('normal', new Float32BufferAttribute(way, 3));
    g.setAttribute('uv', new Float32BufferAttribute(map, 2));
    if (shade) g.setAttribute('tone', new Float32BufferAttribute(shade, 1));
    return [(/^\d+$/.test(coat) ? +coat : coat) as Coat, g];
  });
}

/** The body, the lamps, the glass and the cabin, per coat. It needs a loaded level. */
export function compactBody(): [Coat, BufferGeometry][] {
  if (!near) throw new RangeError('compactBody: call loadCompact() first');
  return unpack(near.body, 12000);
}

/** One wheel, per coat, with its axle on the origin. It needs a loaded level. */
export function compactWheel(): [Coat, BufferGeometry][] {
  if (!near) throw new RangeError('compactWheel: call loadCompact() first');
  return unpack(near.wheel, 1e5);
}
