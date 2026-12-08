// The tower as a slot grid, and the planner that brings one pallet to the exit.
// Slot i is bay i % B on floor Math.floor(i / B). Floor 0 is the ground.
// A slot holds a pallet id, or GAP. Pure: no three.js, no DOM.

export const GAP = -1;

export interface Grid { B: number; F: number; slot: Int16Array }

// One move: pallet p goes from slot a to the next slot b.
export interface Move { p: number; a: number; b: number }
// A move on the clock, in seconds from the start of the run.
export interface Timed extends Move { t0: number; t1: number; lift: boolean }

// The run times. The Dev sheet edits these.
export const TIME = { slide: 2.6, lift: 2.2, pause: 0.3 };

/** The slots next to slot i: left, right, down, up. */
export function next(g: Grid, i: number): number[] {
  const x = i % g.B, y = (i / g.B) | 0, out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < g.B - 1) out.push(i + 1);
  if (y > 0) out.push(i - g.B);
  if (y < g.F - 1) out.push(i + g.B);
  return out;
}

/** A full tower with one gap on each floor under the top, at seeded places. */
export function makeGrid(B: number, F: number, seed = 1): Grid {
  const slot = new Int16Array(B * F);
  let s = seed >>> 0 || 1;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  // The exit slot is never a gap at the start.
  const gaps = new Set<number>();
  for (let y = 0; y < F - 1; y++) gaps.add(y * B + (y === 0 ? 1 + Math.floor(r() * (B - 1)) : Math.floor(r() * B)));
  let p = 0;
  for (let i = 0; i < slot.length; i++) slot[i] = gaps.has(i) ? GAP : p++;
  return { B, F, slot };
}

/** The slot that holds pallet p, or -1. */
export const where = (g: Grid, p: number) => g.slot.indexOf(p);

// A small binary heap on cost.
class Heap {
  k: number[] = []; v: number[] = [];
  get size() { return this.k.length; }
  push(key: number, val: number) {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const u = (i - 1) >> 1;
      if (k[u] <= key) break;
      k[i] = k[u]; v[i] = v[u]; i = u;
    }
    k[i] = key; v[i] = val;
  }
  pop(): number {
    const k = this.k, v = this.v, top = v[0], lk = k.pop()!, lv = v.pop()!;
    const n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}

/**
 * A short list of moves that brings pallet p to slot goal.
 * The search state is the pallet's slot and the gap set; other pallets are all alike.
 * Cost is clock time: a slide costs TIME.slide, a lift costs TIME.lift.
 * Throws when no plan exists inside the search cap.
 */
export function plan(g: Grid, p: number, goal = 0, cap = 400000): Move[] {
  const n = g.slot.length, B = g.B;
  if (n > 30) throw new RangeError('plan: at most 30 slots, for the gap bit mask');
  const from = where(g, p);
  if (from < 0) throw new RangeError(`plan: no pallet ${p}`);
  if (from === goal) return [];
  let mask = 0;
  for (let i = 0; i < n; i++) if (g.slot[i] === GAP) mask |= 1 << i;
  const gx = goal % B, gy = (goal / B) | 0;
  // The pallet must make at least these slides and lifts itself.
  // A gap must also reach the pallet before its first step.
  const lo = Math.min(TIME.slide, TIME.lift);
  const h = (t: number, m: number) => {
    if (t === goal) return 0;
    let d = 99;
    for (let i = 0; i < n; i++) if (m & (1 << i)) d = Math.min(d, Math.abs(i % B - t % B) + Math.abs(((i / B) | 0) - ((t / B) | 0)));
    return Math.abs(t % B - gx) * TIME.slide + Math.abs(((t / B) | 0) - gy) * TIME.lift + (d - 1) * lo;
  };
  // A state is t * 2^30 + mask; a float holds it whole.
  const S = 2 ** 30;
  const cost = new Map<number, number>(), back = new Map<number, number>();
  const start = from * S + (mask >>> 0);
  cost.set(start, 0);
  const open = new Heap();
  open.push(h(from, mask), start);
  const nb = Array.from({ length: n }, (_, i) => next(g, i));
  let seen = 0;
  while (open.size) {
    const st = open.pop();
    const t = Math.floor(st / S), m = st - t * S, c = cost.get(st)!;
    if (t === goal) return unwind(g, back, st, S);
    if (++seen > cap) break;
    for (let gp = 0; gp < n; gp++) {
      if (!(m & (1 << gp))) continue;
      for (const q of nb[gp]) {
        if (m & (1 << q)) continue;
        // The pallet in q moves into the gap gp; q becomes the gap.
        const nm = ((m & ~(1 << gp)) | (1 << q)) >>> 0;
        const nt = q === t ? gp : t;
        const ns = nt * S + nm;
        const nc = c + (Math.abs(q - gp) === 1 ? TIME.slide : TIME.lift);
        const old = cost.get(ns);
        if (old !== undefined && old <= nc) continue;
        cost.set(ns, nc);
        back.set(ns, st);
        // A weight of 3 on the guess keeps a plan under 20 ms, near the best.
        open.push(nc + 3 * h(nt, nm), ns);
      }
    }
  }
  throw new Error(`plan: no plan for pallet ${p} inside ${cap} states`);
}

// Walks the states back to the start and turns each step into a move.
function unwind(g: Grid, back: Map<number, number>, end: number, S: number): Move[] {
  const chain: number[] = [end];
  for (let s = end; back.has(s);) chain.push(s = back.get(s)!);
  chain.reverse();
  const slot = g.slot.slice(), moves: Move[] = [];
  for (let i = 1; i < chain.length; i++) {
    const m0 = chain[i - 1] % S, m1 = chain[i] % S;
    // The new gap is where the pallet left; the old gap is where it went.
    const a = 31 - Math.clz32((m1 & ~m0) >>> 0), b = 31 - Math.clz32((m0 & ~m1) >>> 0);
    const q = slot[a];
    moves.push({ p: q, a, b });
    slot[b] = q; slot[a] = GAP;
  }
  return moves;
}

/** Applies moves to a grid in place. Throws on a move into a full slot. */
export function apply(g: Grid, moves: Move[]) {
  for (const m of moves) {
    if (g.slot[m.a] !== m.p || g.slot[m.b] !== GAP) throw new Error(`apply: bad move ${m.p} ${m.a}>${m.b}`);
    g.slot[m.b] = m.p; g.slot[m.a] = GAP;
  }
}

/**
 * Puts moves on the clock. A move starts when both its slots are free.
 * Moves on separate slots run at the same time, as separate drives do.
 */
export function schedule(g: Grid, moves: Move[]): Timed[] {
  const free = new Float64Array(g.slot.length);
  return moves.map(m => {
    const lift = Math.abs(m.a - m.b) !== 1;
    const t0 = Math.max(free[m.a], free[m.b]);
    const t1 = t0 + (lift ? TIME.lift : TIME.slide);
    free[m.a] = free[m.b] = t1 + TIME.pause;
    return { ...m, t0, t1, lift };
  });
}
