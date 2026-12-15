// What tints the soup: a queue of lumps, and the pot's mean colour.
// The mean is a weighted OKLab sum; its weight starts at 1 for fresh broth.

export type Lab = [number, number, number];
// type: 0 tint, 1 fat, 2 glitter, 3 skin, 4 a hole in the skin with a ring.
export type Emit = { x: number; z: number; r: number; mass: number; tint: Lab | null; type: 0 | 1 | 2 | 3 | 4 };
// A queued lump: amount is mass per area for a tint, the raw mass otherwise.
export type Lump = { x: number; z: number; r: number; amount: number; lab: Lab; type: Emit['type'] };

// OKLCH to OKLab.
export const lab = ([L, C, h]: Lab): Lab => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
export const BROTH = lab([0.56, 0.1, 78]);

export function createTint() {
  const queue: Lump[] = [];
  const m = [0, 0, 0, 0];
  const reset = () => { m[0] = BROTH[0]; m[1] = BROTH[1]; m[2] = BROTH[2]; m[3] = 1; };
  reset();
  return {
    emit(e: Emit) {
      if (e.type === 0 && e.tint) {
        // A lump of mass m over radius r raises the pot's mean by m.
        const c = lab(e.tint);
        m[0] += c[0] * e.mass; m[1] += c[1] * e.mass; m[2] += c[2] * e.mass; m[3] += e.mass;
        queue.push({ x: e.x, z: e.z, r: e.r, amount: e.mass / (e.r * e.r), lab: c, type: 0 });
      } else queue.push({ x: e.x, z: e.z, r: e.r, amount: e.mass, lab: [0, 0, 0], type: e.type });
    },
    take: (n: number) => queue.splice(0, n),
    mean: () => [m[0], m[1], m[2], m[3]] as [number, number, number, number],
    // The pot's thickness: 0 for broth, 1 for stew.
    thick: () => Math.min(1, Math.max(0, (m[3] - 1) * 0.32)),
    reset,
  };
}
export type Tint = ReturnType<typeof createTint>;
