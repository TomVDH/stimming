// Surge's map: when a heavy cloud that runs down the ground reaches each place, how fast, and which way. No renderer.
// The energy line of Malin and Sheridan (1982): the flow starts with height, and loses friction x distance of it on its way.
// Where the ground stands over that line, the flow stops. Valleys carry it far; a ridge turns it.
//   const map = surgeMap((x, z) => height(x, z), { x: -6000, z: -2000, size: 14000 }, { from: [[0, 0]], speed, release, friction });
//   map.data holds four numbers for each cell: arrival in s, the ground's height in m, and the velocity in x and z.

/** A square of ground: its low corner and its side in metres, and the cells across it. */
export type SurgeBox = { x: number; z: number; size: number; n?: number };
export type SurgeRun = {
  /** Where the cloud starts: x, z, and a delay in seconds. */
  from: readonly (readonly [x: number, z: number, delay?: number])[];
  speed: number; release: number; friction: number;
};
export type SurgeMap = { data: Float32Array; box: Required<SurgeBox>; /** The last arrival in s, and the farthest point it reaches from its start, in m. */ last: number; run: number };

/** The speed of a dead front, in m/s: it only keeps the map smooth. Under WAKES the cloud has no height. */
const DEAD = 3;
export const WAKES = [5, 22] as const;
/** The energy, in metres, at which the front runs at 71 % of its top speed. */
const HALF = 260;

/** The front's speed for the energy that is left, in metres. */
export const surgeSpeed = (energy: number, top: number): number => (energy <= 0 ? DEAD : Math.max(DEAD, top * Math.sqrt(energy / (energy + HALF))));

// Sixteen ways out of a cell, so the front stays round.
const WAYS = [[1, 0], [1, 1], [2, 1], [1, 2]].flatMap(([a, b]) => [[a!, b!], [-b!, a!], [-a!, -b!], [b!, -a!]]) as [number, number][];

export function surgeMap(height: (x: number, z: number) => number, box: SurgeBox, run: SurgeRun): SurgeMap {
  const n = box.n ?? 160, d = box.size / (n - 1), at = (i: number, j: number) => j * n + i;
  const ground = new Float32Array(n * n), when = new Float64Array(n * n).fill(Infinity), line = new Float32Array(n * n), way = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ground[at(i, j)] = height(box.x + i * d, box.z + j * d);

  // Dijkstra on the grid, with a binary heap of cells by arrival.
  const heap: number[] = [], key: number[] = [];
  const push = (cell: number, t: number) => {
    let k = heap.length;
    heap.push(cell); key.push(t);
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (key[up]! <= t) break;
      heap[k] = heap[up]!; key[k] = key[up]!; k = up;
    }
    heap[k] = cell; key[k] = t;
  };
  const pop = (): [number, number] => {
    const cell = heap[0]!, t = key[0]!, last = heap.pop()!, lk = key.pop()!;
    if (heap.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && key[c + 1]! < key[c]!) c++;
        if (key[c]! >= lk) break;
        heap[k] = heap[c]!; key[k] = key[c]!; k = c;
      }
      heap[k] = last; key[k] = lk;
    }
    return [cell, t];
  };
  for (const [x, z, delay = 0] of run.from) {
    const i = Math.min(n - 1, Math.max(0, Math.round((x - box.x) / d))), j = Math.min(n - 1, Math.max(0, Math.round((z - box.z) / d))), c = at(i, j);
    if (delay >= when[c]!) continue;
    when[c] = delay; line[c] = ground[c]! + run.release; way[c] = 0;
    push(c, delay);
  }
  let last = 0, far = 0;
  while (heap.length) {
    const [c, t] = pop();
    if (t > when[c]!) continue;
    const i = c % n, j = (c - i) / n, here = line[c]! - ground[c]!;
    if (here > 0) { last = t; far = Math.max(far, way[c]!); }
    for (const [a, b] of WAYS) {
      const p = i + a, q = j + b;
      if (p < 0 || q < 0 || p >= n || q >= n) continue;
      const o = at(p, q), dist = Math.hypot(a, b) * d;
      // A dead front stays dead: it takes no energy from a drop.
      const left = here > 0 ? line[c]! - run.friction * dist : ground[o]!, energy = Math.max(0, left - ground[o]!);
      const next = t + dist / (0.5 * (surgeSpeed(here, run.speed) + surgeSpeed(energy, run.speed)));
      if (next < when[o]!) { when[o] = next; line[o] = energy > 0 ? left : ground[o]!; way[o] = way[c]! + dist; push(o, next); }
    }
  }

  // Two light blurs take the grid's corners out of the front.
  const soft = (from: Float32Array | Float64Array) => {
    const to = new Float32Array(from.length);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let sum = 0, w = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const p = i + a, q = j + b;
        if (p < 0 || q < 0 || p >= n || q >= n) continue;
        const k = (a ? 1 : 2) * (b ? 1 : 2);
        sum += from[at(p, q)]! * k; w += k;
      }
      to[at(i, j)] = sum / w;
    }
    return to;
  };
  const energy = new Float32Array(n * n);
  for (let k = 0; k < energy.length; k++) energy[k] = line[k]! - ground[k]!;
  const time = soft(soft(when)), left = soft(energy), data = new Float32Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = at(i, j), gx = time[at(Math.min(n - 1, i + 1), j)]! - time[at(Math.max(0, i - 1), j)]!, gz = time[at(i, Math.min(n - 1, j + 1))]! - time[at(i, Math.max(0, j - 1))]!;
    const g = Math.hypot(gx, gz) || 1, v = surgeSpeed(left[c]!, run.speed);
    data.set([time[c]!, ground[c]!, gx / g * v, gz / g * v], c * 4);
  }
  return { data, box: { ...box, n }, last, run: far };
}

/** The map's four numbers at a place, blended as the GPU does it. */
export function surgeAt(map: SurgeMap, x: number, z: number): [arrival: number, ground: number, vx: number, vz: number] {
  const { n } = map.box, d = map.box.size / (n - 1), u = Math.min(n - 1.001, Math.max(0, (x - map.box.x) / d)), v = Math.min(n - 1.001, Math.max(0, (z - map.box.z) / d));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, get = (k: number) => {
    const m = (p: number, q: number) => map.data[((j + q) * n + i + p) * 4 + k]!;
    return (m(0, 0) * (1 - a) + m(1, 0) * a) * (1 - b) + (m(0, 1) * (1 - a) + m(1, 1) * a) * b;
  };
  return [get(0), get(1), get(2), get(3)];
}
