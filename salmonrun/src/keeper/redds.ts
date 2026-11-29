// Redds: the gravel nests a female digs, and the eggs in them.
// Pure logic with no three.js, so node tests can run it.

// Eggs a chum female lays in one redd.
export const EGGS = 2500;

// A female digs only in clean gravel, 15 to 50 cm deep, in water of 0.3 to 0.8 m/s.
export function reddSiteOk(depth: number, speed: number, gravel: number, taken: boolean): boolean {
  return !taken && gravel >= 0.5 && depth >= 0.15 && depth <= 0.5 && speed >= 0.3 && speed <= 0.8;
}

// xs, ys: grid metres. dug: how far the digging went, 0 to 1.
// scour: seconds of flood water over it so far.
export interface Redd { id: number; xs: number; ys: number; eggs: number; alive: boolean; scour: number; dug: number }

export function makeRedds() {
  let nextId = 1;
  let list: Redd[] = [];
  return {
    add(xs: number, ys: number): Redd {
      const r: Redd = { id: nextId++, xs, ys, eggs: 0, alive: true, scour: 0, dug: 0 };
      list.push(r);
      return r;
    },
    // The nearest redd within r metres, or null.
    near(xs: number, ys: number, r: number): Redd | null {
      let best: Redd | null = null, bestD = r;
      for (const q of list) {
        const d = Math.hypot(q.xs - xs, q.ys - ys);
        if (d <= bestD) { bestD = d; best = q; }
      }
      return best;
    },
    all: (): Redd[] => list,
    clear(): void { list = []; },
  };
}

export type Redds = ReturnType<typeof makeRedds>;
