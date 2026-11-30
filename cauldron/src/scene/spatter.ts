// Spatter on the rim: a wet spot that dries to a crust, then flakes off.
// The same as spats and stepSpats in index.html.
import type { Color } from 'three/webgpu';

// The rim holds twelve spots; a new one pushes out the oldest.
export const NSP = 12;

// x, y, z: the spot's centre on the rim, in world units.
// r: the spot's radius; age: 0 wet, 1 gone; col: its own colour, or null for the soup's.
export type Spat = { x: number; y: number; z: number; r: number; age: number; col: Color | null };

export function createSpatter() {
  const list: Spat[] = [];
  return {
    list,
    // A drop of radius r lands at a rim point; its spot is 2.6 times wider.
    add(x: number, y: number, z: number, r: number, col: Color | null = null) {
      if (list.length >= NSP) list.shift();
      list.push({ x, y, z, r: r * 2.6, age: 0, col });
    },
    // A spot dries in about 4 s, then its crust lasts about 20 s.
    step(dt: number) {
      for (let i = list.length - 1; i >= 0; i--) { list[i].age += dt / 24; if (list[i].age >= 1) list.splice(i, 1); }
    },
    clear() { list.length = 0; },
  };
}
