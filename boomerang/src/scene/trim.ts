// The cuts for a slow device, one more at each rung.
import { sun } from './world.ts';
import { tufts } from './grass.ts';
import { crowns } from './trees.ts';

const TUFTS = tufts.count;

export function trim(rung: number) {
  const size = rung >= 2 ? 1024 : 2048;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    // The next frame builds the map at the new size.
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  tufts.count = rung >= 3 ? TUFTS / 2 : TUFTS;
  // Six card corners each; the cut thins every lump alike.
  for (const g of crowns) g.setDrawRange(0, rung >= 3 ? Math.floor(g.getAttribute('position').count / 6 * 0.6) * 6 : Infinity);
}
