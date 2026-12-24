// The tower as a slot grid, and the planner that brings one pallet to the exit.
// Slot i is bay x on floor y in row z: i = (z * F + y) * B + x.
// Floor 0 is the ground; row 0 is the front.
// A slot holds a pallet id, or GAP. Pure: no three.js, no DOM.

export const GAP = -1;

export interface Grid { B: number; F: number; R: number; slot: Int16Array }

// One move: pallet p goes from slot a in a straight line to slot b.
export interface Move { p: number; a: number; b: number }
// A move on the clock, in seconds from the start of the run. n: the slots it goes. one: the time of one slot.
export interface Timed extends Move { t0: number; t1: number; lift: boolean; n: number; one: number }

// The run times. The Dev sheet edits these.
export const TIME = { slide: 2.6, lift: 2.2, cross: 2.4, pause: 0.3 };

/** The slots next to slot i: left, right, down, up, and the other rows. */
export function next(g: Grid, i: number): number[] {
  const L = g.B * g.F, x = i % g.B, y = ((i / g.B) | 0) % g.F, out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < g.B - 1) out.push(i + 1);
  if (y > 0) out.push(i - g.B);
  if (y < g.F - 1) out.push(i + g.B);
  if (i >= L) out.push(i - L);
  if (i + L < g.slot.length) out.push(i + L);
  return out;
}

/** A full tower with one gap in each row on each floor under the top, at seeded places. */
export function makeGrid(B: number, F: number, R: number, seed = 1): Grid {
  const slot = new Int16Array(B * F * R);
  let s = seed >>> 0 || 1;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  // The first ground bay of a row is never a gap at the start, so no exit is empty.
  const gaps = new Set<number>();
  for (let z = 0; z < R; z++) for (let y = 0; y < F - 1; y++) gaps.add((z * F + y) * B + (y === 0 ? 1 + Math.floor(r() * (B - 1)) : Math.floor(r() * B)));
  let p = 0;
  for (let i = 0; i < slot.length; i++) slot[i] = gaps.has(i) ? GAP : p++;
  return { B, F, R, slot };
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

// One step of the pallet: a gap comes to the next slot, then the pallet moves in.
// way lists the slots from that next slot back to the gap.
interface Step { t: number; gaps: number[]; cost: number; back: Step | null; way: number[] }

// Each try has a pull to the goal and a cap on its steps.
// A strong pull finds a plan fast; a weak one finds a shorter run.
const TRIES = [[4, 6000], [3, 1200], [2, 1200]];

/**
 * A short list of moves that brings pallet p to slot goal.
 * Of a few searches, the plan with the shortest run on the clock wins.
 * No move goes through a slot in shut.
 * tries: how many searches run. One is quick, for a plan while cars move.
 * Throws when no search finds a plan.
 */
export function plan(g: Grid, p: number, goal = 0, shut: number[] = [], tries = TRIES.length): Move[] {
  let short: Move[] | null = null, end = Infinity;
  for (const [pull, cap] of TRIES.slice(0, tries)) {
    const steps = search(g, p, goal, pull, cap, shut);
    if (!steps) continue;
    const moves = join(g, steps);
    const t = schedule(g, moves).reduce((e, m) => Math.max(e, m.t1), 0);
    if (t < end) { end = t; short = moves; }
  }
  if (!short) throw new Error(`plan: no plan for pallet ${p}`);
  return short;
}

// Each step of the pallet needs a gap in front of it; the search tries the nearest few.
// Cost is clock time: a slide, a lift and a crossing each have their own.
function search(g: Grid, p: number, goal: number, pull: number, cap: number, shut: number[]): Move[] | null {
  const n = g.slot.length, { B, F } = g, L = B * F;
  const from = where(g, p);
  if (from < 0) throw new RangeError(`plan: no pallet ${p}`);
  if (from === goal) return [];
  const nb = Array.from({ length: n }, (_, i) => next(g, i).filter(v => !shut.includes(v)));
  const time = (a: number, b: number) => { const d = Math.abs(a - b); return d === L ? TIME.cross : d === 1 ? TIME.slide : TIME.lift; };
  // The pallet must make at least these moves itself, each but the first behind a new gap.
  const guess = (i: number) => Math.abs(i % B - goal % B) * TIME.slide + Math.abs(((i / B) | 0) % F - ((goal / B) | 0) % F) * TIME.lift
    + Math.abs(((i / L) | 0) - ((goal / L) | 0)) * TIME.cross;
  const first: Step = { t: from, gaps: [], cost: 0, back: null, way: [] };
  for (let i = 0; i < n; i++) if (g.slot[i] === GAP && !shut.includes(i)) first.gaps.push(i);
  const states = [first], open = new Heap(), best = new Map<string, number>();
  open.push(guess(from), 0);
  const far = new Float64Array(n), prev = new Int16Array(n);
  for (let done = 0; open.size && done < cap; done++) {
    const at = states[open.pop()];
    if (at.t === goal) return unwind(g, at);
    for (const q of nb[at.t]) {
      // The nearest gaps to q, on ways that leave the pallet alone.
      far.fill(Infinity);
      far[q] = 0; prev[q] = -1;
      const edge = new Heap();
      edge.push(0, q);
      for (let found = 0; edge.size && found < NEAR;) {
        const v = edge.pop();
        if (at.gaps.includes(v)) {
          found++;
          const way: number[] = [];
          for (let w = v; w >= 0; w = prev[w]) way.push(w);
          way.reverse();
          // The gap at v ends up where the pallet was.
          const gaps = at.gaps.filter(w => w !== v).concat(at.t).sort((a, b) => a - b);
          // A gap from behind the pallet makes it stop on a straight way.
          const stop = at.back && q - at.t === at.t - at.back.t && way.includes(at.back.t) ? STOP : 0;
          const cost = at.cost + far[v] + time(at.t, q) + stop, key = `${q}:${gaps}`;
          if (cost >= (best.get(key) ?? Infinity)) continue;
          best.set(key, cost);
          open.push(cost + pull * guess(q), states.push({ t: q, gaps, cost, back: at, way }) - 1);
          continue;
        }
        for (const w of nb[v]) {
          const c = far[v] + time(v, w);
          if (w === at.t || c >= far[w]) continue;
          far[w] = c; prev[w] = v;
          edge.push(c, w);
        }
      }
    }
  }
  return null;
}
const NEAR = 3;
// The cost of such a stop, in seconds.
const STOP = 4;

// Walks the steps back to the start and lists every single move.
function unwind(g: Grid, end: Step): Move[] {
  const steps: Step[] = [];
  for (let s: Step | null = end; s?.back; s = s.back) steps.push(s);
  const slot = g.slot.slice(), moves: Move[] = [];
  const move = (a: number, b: number) => { moves.push({ p: slot[a], a, b }); slot[b] = slot[a]; slot[a] = GAP; };
  for (const s of steps.reverse()) {
    for (let i = s.way.length - 1; i > 0; i--) move(s.way[i - 1], s.way[i]);
    move(s.back!.t, s.t);
  }
  return moves;
}

/** The slots of a move, from its start to its end. */
export function line(g: Grid, m: Move): number[] {
  const d = Math.abs(m.b - m.a), L = g.B * g.F, one = d % L === 0 ? L : d % g.B === 0 ? g.B : 1;
  return Array.from({ length: d / one + 1 }, (_, i) => m.a + i * one * Math.sign(m.b - m.a));
}

// Joins the moves of one pallet along one line, so it does not stop at each slot.
// The moves between them go before or after, when no slot forbids it.
function join(g: Grid, moves: Move[]): Move[] {
  let list = moves;
  const way = (m: Move) => { const s = line(g, m); return s[1] - s[0]; };
  for (let i = 0; i < list.length; i++) for (;;) {
    const m = list[i], j = list.findIndex((o, n) => n > i && o.p === m.p);
    if (j < 0 || way(m) !== way(list[j])) break;
    // A late move needs a slot that this pallet leaves.
    const used = new Set(line(g, m)), early: Move[] = [], late: Move[] = [], held = new Set<number>();
    for (const o of list.slice(i + 1, j)) {
      const s = line(g, o);
      if (!s.some(v => used.has(v))) { early.push(o); continue; }
      late.push(o);
      for (const v of s) { used.add(v); held.add(v); }
    }
    if (line(g, list[j]).some(v => held.has(v))) break;
    list = [...list.slice(0, i), ...early, { p: m.p, a: m.a, b: list[j].b }, ...late, ...list.slice(j + 1)];
    i += early.length;
  }
  return list;
}

/** Applies moves to a grid in place. Throws on a move into a full slot. */
export function apply(g: Grid, moves: Move[]) {
  for (const m of moves) {
    if (g.slot[m.a] !== m.p || line(g, m).some((s, i) => i > 0 && g.slot[s] !== GAP)) throw new Error(`apply: bad move ${m.p} ${m.a}>${m.b}`);
    g.slot[m.b] = m.p; g.slot[m.a] = GAP;
  }
}

// A move over n slots starts and stops as a move over one slot does.
// Between them it keeps the top speed of that move: 1.5 slots in its time.
const longer = (n: number, one: number) => one + (n - 1) * one / 1.5;

/** How many slots a move has gone, t seconds after its start. */
export function gone(m: Timed, t: number): number {
  const ease = (u: number) => u * u * (3 - 2 * u), all = longer(m.n, m.one), half = m.one / 2;
  if (t <= 0) return 0;
  if (t >= all) return m.n;
  if (t < half) return ease(t / m.one);
  return t > all - half ? m.n - ease((all - t) / m.one) : 0.5 + (t - half) * 1.5 / m.one;
}

/**
 * Puts moves on the clock. A move enters a slot when that slot is free.
 * Moves on separate slots run at the same time, as separate drives do.
 * free holds the time when each slot is free, and goes on to the next call.
 * No move starts before the time from.
 */
export function schedule(g: Grid, moves: Move[], free = new Float64Array(g.slot.length), from = 0): Timed[] {
  return moves.map(m => {
    const s = line(g, m), n = s.length - 1, way = Math.abs(s[1] - s[0]), lift = way === g.B;
    const one = lift ? TIME.lift : way === 1 ? TIME.slide : TIME.cross;
    // The time from the start until the pallet stands on slot i of its line.
    const on = (i: number) => (i === 0 ? 0 : i === n ? longer(n, one) : one / 2 + (i - 0.5) * one / 1.5);
    let t0 = from;
    s.forEach((v, i) => { t0 = Math.max(t0, free[v] - on(Math.max(0, i - 1))); });
    s.forEach((v, i) => { free[v] = t0 + on(Math.min(n, i + 1)) + TIME.pause; });
    return { ...m, t0, t1: t0 + on(n), lift, n, one };
  });
}
