// @ts-check
// Sonder: the life in the windows.
// Each window has a habit: its light, its cover, and when it goes to bed.
// The loop turns lights on and off, a few at a time, and eases each change.
// It writes the room book only for the windows that change.
import { KIND } from '../shared/megacity/near/rooms.js';

/** Seconds a lamp takes to come up or go down. */
const LAMP_S = 0.6;
/** The levels a lit window burns at, besides full: evening, and one lamp. */
const EVENING_LEVEL = 0.62, LAMP_LEVEL = 0.32;
/** Seconds a blind takes to run. */
const BLIND_S = 1.2;
/** Seconds between two windows of a wave. */
const WAVE_S = 0.08;
/** Seconds a tapped window keeps its state against the loop. */
const HOLD_S = 90;
/** Seconds the field takes to reach a new night's share. */
const SETTLE_S = 20;

// The lit share by night: dusk, 22:00, midnight, 3 a.m.
const SHARE = [[0, 0.45], [0.35, 0.34], [0.6, 0.2], [1, 0.08]];
/**
 * The share of lit windows at a point in the night, 0 (dusk) to 1 (3 a.m.).
 * @param {number} h
 */
export function shareAt(h) {
  const x = Math.min(1, Math.max(0, h));
  for (let i = 1; i < SHARE.length; i++) {
    const [x1, y1] = SHARE[i], [x0, y0] = SHARE[i - 1];
    if (x <= x1) { const t = (x - x0) / (x1 - x0), s = t * t * (3 - 2 * t); return y0 + (y1 - y0) * s; }
  }
  return SHARE[SHARE.length - 1][1];
}

/**
 * @typedef {import('../shared/megacity/near/rooms.js').Slot} Slot
 * @typedef {ReturnType<import('../shared/megacity/near/rooms.js').makeRoomBook>} Book
 */

// A number from a window's place, 0 to 1: the same each time.
const fixed = (slot, f, c, k) => { const v = Math.sin((slot.x0 + c) * 12.9898 + (slot.y0 + f) * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

/**
 * The life of every window in the book.
 * @param {Book} book
 * @param {() => number} rng A seeded generator, 0 to 1.
 * @param {{ reduced?: () => boolean }} [o] reduced: true lands every change at once.
 */
export function makeLife(book, rng, { reduced = () => false } = {}) {
  let cap = 4096, n = 0;
  // One entry a window, in typed arrays: the field holds 100,000 and more.
  let at = new Uint32Array(cap), kind = new Uint8Array(cap), on = new Uint8Array(cap), rank = new Float32Array(cap);
  // dr: a window's draw for its dimmer; lvl: the level it burns at when on.
  let dr = new Float32Array(cap), lvl = new Float32Array(cap);
  // 1 for a bedroom window: bedrooms light late and go dark last.
  let bed = new Uint8Array(cap);
  let level = new Float32Array(cap), blind = new Float32Array(cap), blindT = new Float32Array(cap), rest = new Float32Array(cap);
  let curtain = new Float32Array(cap), hold = new Float32Array(cap), down = new Uint8Array(cap);
  // A home spans two or three windows of a floor: head is its first window.
  let head = new Int32Array(cap), span = new Uint8Array(cap);
  // A floor's pull: an empty floor stays dark, a busy one lights early.
  let lean = new Float32Array(cap);
  // A room's shape in the book's spare bits: place, width, depth.
  let shape = new Uint8Array(cap);
  const grow = () => {
    cap *= 2;
    const g = (A, a) => { const b = new A(cap); b.set(a); return b; };
    at = g(Uint32Array, at); kind = g(Uint8Array, kind); on = g(Uint8Array, on); rank = g(Float32Array, rank);
    bed = g(Uint8Array, bed); dr = g(Float32Array, dr); lvl = g(Float32Array, lvl); level = g(Float32Array, level); blind = g(Float32Array, blind); blindT = g(Float32Array, blindT); rest = g(Float32Array, rest);
    curtain = g(Float32Array, curtain); hold = g(Float32Array, hold); down = g(Uint8Array, down);
    head = g(Int32Array, head); span = g(Uint8Array, span); lean = g(Float32Array, lean); shape = g(Uint8Array, shape);
  };
  /** @type {Map<Slot, Int32Array>} */
  const index = new Map();
  /** Windows that ease now. */
  const moving = new Set();
  /** Timed flips from waves: [time, window]. */
  let queue = [];
  // The near towers' windows: first and end. They get a clock of their own.
  /** @type {[number, number][]} */
  const close = [];
  let closeT = 2;
  // The towers in the middle distance: one the picture shows, and the floors it shows.
  /** @type {null | (() => { slot: Slot, f0: number, f1: number } | null)} */
  let middle = null;
  let midT = 1;
  /** Towers in a show: the state each window goes back to, and when. */
  const shows = new Map();
  let clock = 0, target = shareAt(0), rate = 0.5, lit = 0, budget = 0;
  // The dimmer: how far lamps stray from full, and the night's pull toward the low levels.
  let dimK = 1, nightK = 0;
  // A lit window burns bright, at evening level, or on one lamp; later in the night, lower.
  const dimOf = d => { const lamp = dimK * (0.08 + 0.2 * nightK), evening = dimK * (0.25 + 0.1 * nightK); return d < lamp ? LAMP_LEVEL : d < lamp + evening ? EVENING_LEVEL : 1; };
  const data = book.data;

  const write = i => {
    const p = at[i];
    // A near room names its kind in the dark too: its furniture follows it.
    data[p] = (on[i] || level[i] > 0 || whole.has(head[i]) ? kind[i] * 64 : 0) | shape[i];
    data[p + 1] = Math.round(blind[i] * 255);
    data[p + 2] = Math.round(curtain[i] * 255);
    data[p + 3] = Math.round(level[i] * 255);
    book.mark(p);
  };
  // A suite's size in windows: studios to three bedrooms.
  const suite = () => { const v = rng(); return v < 0.12 ? 1 : v < 0.42 ? 2 : v < 0.72 ? 3 : v < 0.9 ? 4 : 5; };
  const pickKind = () => { const v = rng(); return v < 0.6 ? KIND.warm : v < 0.85 ? KIND.cool : KIND.tv; };
  // Every window of the room a window belongs to.
  const roomOf = (slot, f, c) => {
    const i = index.get(slot)?.[f * slot.cols + c] ?? -1;
    return i < 0 ? [] : whole.has(head[i]) ? mem[head[i]] : [i];
  };
  const setOn = (i, v) => {
    if (on[i] === v) return;
    on[i] = v;
    lit += v ? 1 : -1;
    // A far light that comes on picks its kind for the evening.
    // A near room keeps its kind, or its furniture would change.
    if (v && rng() < 0.3 && !whole.has(head[i])) kind[i] = pickKind();
    if (v) { dr[i] = rng(); lvl[i] = dimOf(dr[i]); }
    // The blind goes back to its habit when the light goes off.
    if (!v) { down[i] = 0; blindT[i] = rest[i]; }
    if (reduced()) { level[i] = v * lvl[i]; blind[i] = blindT[i]; write(i); } else moving.add(i);
  };
  // A home's windows; a room of a floor plan may span two faces.
  /** @type {number[][]} */
  const mem = [];
  // Homes that are one room: all their windows switch together.
  const whole = new Set();
  // A home's state: 1 when any of its windows is lit.
  const homeOn = h => { for (const i of mem[h]) if (on[i]) return 1; return 0; };
  const homeHeld = h => { for (const i of mem[h]) if (hold[i] > clock) return true; return false; };
  // A home comes home: most of its rooms light up, never none.
  const light = h => {
    const m = mem[h], first = Math.floor(rng() * m.length);
    m.forEach((i, j) => setOn(i, whole.has(h) || j === first || rng() < 0.6 ? 1 : 0));
  };
  const flipOne = want => {
    // A random home in the other state that no hand holds.
    for (let k = 0; k < 64; k++) {
      const h = head[Math.floor(rng() * n)];
      if (homeOn(h) === want || homeHeld(h)) continue;
      // A quiet floor turns most lights down.
      if (want ? rng() > lean[h] : rng() < (lean[h] - 1) * 0.4) continue;
      if (bedSkip(h, want)) continue;
      if (want) light(h); else for (const i of mem[h]) setOn(i, 0);
      return true;
    }
    return false;
  };

  // A bedroom home sits out most turns: it lights late and goes dark last.
  const bedSkip = (h, want) => mem[h].some(i => bed[i]) && rng() < (want ? 0.5 : 0.75);
  // One room of a near tower changes, and keeps its tower near the night's share.
  const closeFlip = () => flipIn(...close[rng() < 0.6 ? 0 : Math.floor(rng() * close.length)]);
  // One home of the windows a to b changes, and keeps the tower near the night's share.
  const flipIn = (a, b) => {
    let sum = 0;
    for (let i = a; i < b; i++) sum += on[i];
    const want = rng() < 0.5 + (target - sum / (b - a)) * 4 ? 1 : 0;
    for (let k = 0; k < 40; k++) {
      const h = head[a + Math.floor(rng() * (b - a))];
      if (homeOn(h) === want || homeHeld(h) || (want && rng() > lean[h]) || bedSkip(h, want)) continue;
      if (want) light(h); else for (const i of mem[h]) setOn(i, 0);
      return;
    }
  };

  // One home of a mid tower changes, on a floor the picture shows.
  const midFlip = () => {
    const at_ = middle?.(), map = at_ && index.get(at_.slot);
    if (!map) return;
    const { slot, f0, f1 } = at_;
    let sum = 0, all = 0;
    for (const i of map) if (i >= 0) { sum += on[i]; all++; }
    const want = rng() < 0.5 + (target - sum / Math.max(1, all)) * 4 ? 1 : 0;
    for (let k = 0; k < 40; k++) {
      const i = map[(f0 + Math.floor(rng() * (f1 - f0 + 1))) * slot.cols + Math.floor(rng() * slot.cols)] ?? -1;
      if (i < 0) continue;
      const h = head[i];
      if (homeOn(h) === want || homeHeld(h) || (want && rng() > lean[h]) || bedSkip(h, want)) continue;
      if (want) light(h); else for (const j of mem[h]) setOn(j, 0);
      return;
    }
  };

  // Sets a whole tower, floor by floor from one floor.
  const sweep = (slot, from, want) => {
    index.get(slot).forEach((i, k) => {
      if (i < 0) return;
      queue.push([clock + (reduced() ? 0 : Math.abs(Math.floor(k / slot.cols) - from) * 0.035 + (i % 7) * 0.02), i, want(i)]);
    });
    queue.sort((a, b) => a[0] - b[0]);
  };

  const life = {
    /**
     * Adds every window of a slot.
     * @param {Slot} slot
     * @param {(f: number, c: number) => boolean} [exists] False for a texel that is no window.
     * @param {(f: number, c: number) => number} [room] The column that owns a window's room; a room is one home.
     * @param {(f: number, c: number) => number} [use] The room's use: 2 is a bedroom.
     */
    add(slot, exists = () => true, room, use) {
      const map = new Int32Array(slot.cols * slot.floors).fill(-1);
      let left = 0, h = 0;
      let pull = 1;
      const first = n;
      for (let f = 0; f < slot.floors; f++, left = 0) for (let c = 0; c < slot.cols; c++) {
        // Lights gather in rows: a fifth of floors stay dark, a quarter run busy.
        if (!c) { const v = rng(); pull = v < 0.2 ? 0.05 : v < 0.45 ? 2.2 : 0.75; }
        if (!exists(f, c)) { left = 0; continue; }
        if (n === cap) grow();
        const i = n++;
        // A new home starts when the last one is full.
        const o = room ? room(f, c) : -1, oi = o >= 0 && o !== c ? map[f * slot.cols + o] : -1;
        if (room) { h = oi >= 0 ? oi : i; if (h === i) whole.add(i); left = 1; }
        else if (!left) { h = i; left = suite(); }
        if (h === i) { span[h] = 0; mem[h] = []; }
        mem[h].push(i);
        head[i] = h;
        lean[i] = pull;
        span[h]++;
        left--;
        at[i] = ((slot.y0 + f) * book.size + slot.x0 + c) * 4;
        kind[i] = pickKind();
        bed[i] = use && use(f, c) === 2 ? 1 : 0;
        rank[i] = rng();
        // The window's own place decides its dimmer, so rng stays as it was.
        dr[i] = fixed(slot, f, c, 4);
        lvl[i] = dimOf(dr[i]);
        // The cover: a blind, curtains, or bare glass.
        // The window's own place decides it, so it is the same on every visit.
        const v = fixed(slot, f, room ? o : c, 1), w = fixed(slot, f, c, 2), z = fixed(slot, f, c, 3);
        rest[i] = v < 0.4 ? (w < 0.6 ? 0.1 * z : w < 0.9 ? 0.15 + 0.4 * z : 0.8 + 0.2 * z) : 0;
        curtain[i] = v >= 0.4 && v < 0.88 ? (w < 0.72 ? 0.1 + 0.28 * z : w < 0.9 ? 0.45 + 0.3 * z : 1) : 0;
        blind[i] = blindT[i] = rest[i];
        // A home is lit as a whole, its rooms most of the time.
        on[i] = rank[h] < target * lean[h] / 0.8 && (i === h || room || rng() < 0.7) ? 1 : 0;
        lit += on[i];
        level[i] = on[i] * lvl[i];
        map[f * slot.cols + c] = i;
        write(i);
      }
      // Each home splits into rooms one to three windows wide.
      for (let i = first; i < n; i++) {
        if (head[i] !== i) continue;
        const deep = Math.floor(rng() * 4);
        for (let o = 0; o < span[i];) {
          const w = Math.min(span[i] - o, [1, 1, 2, 2, 3][Math.floor(rng() * 5)]);
          for (let j = 0; j < w; j++) { const k = mem[i][o + j]; shape[k] = j | (w - 1) << 2 | deep << 4; write(k); }
          o += w;
        }
      }
      index.set(slot, map);
      if (room && n > first) close.push([first, n]);
    },
    /**
     * @param {number} h The night: 0 dusk, 1 at 3 a.m.
     * @param {number} day 1 in full daylight, when few lamps burn.
     */
    night(h, day = 0) { nightK = Math.min(1, Math.max(0, h)); target = shareAt(h) * (1 - 0.8 * day); },
    /**
     * How far lit windows stray from full level, 0 to 1; 0 lights every room fully.
     * @param {number} k
     */
    dimmer(k) {
      const c = Math.min(1, Math.max(0, k));
      // A look change that leaves the dimmer alone costs nothing.
      if (c === dimK) return;
      dimK = c;
      for (let i = 0; i < n; i++) if (on[i] && hold[i] <= clock) { lvl[i] = dimOf(dr[i]); moving.add(i); }
    },
    /** @param {number} k How busy the field is, 0 to 1. */
    busy(k) { rate = 0.5 + 4 * Math.min(1, Math.max(0, k)); },
    /**
     * Names the mid towers in view; they change on a clock of their own.
     * @param {() => { slot: Slot, f0: number, f1: number } | null} find One tower and its floors in view.
     */
    watch(find) { middle = find; },
    get share() { return n ? lit / n : 0; },
    get count() { return n; },
    /** True when nothing eases and no wave is due. */
    get still() { return moving.size === 0 && queue.length === 0; },
    /** Seconds until the loop next changes a light on its own. */
    get next() { return 1 / rate; },
    /**
     * Steps the life.
     * @param {number} dt Seconds.
     * @returns {boolean} True while anything eases.
     */
    tick(dt) {
      clock += dt;
      for (const [slot, s] of shows) if (clock >= s.end) { shows.delete(slot); sweep(slot, s.from, i => s.was.get(i)); }
      // Waves: the flips that are due.
      if (queue.length) {
        const due = queue.filter(([t]) => t <= clock);
        queue = queue.filter(([t]) => t > clock);
        for (const [, i, to] of due) {
          const v = to ?? (on[i] ? 0 : 1);
          for (const k of whole.has(head[i]) ? mem[head[i]] : [i]) setOn(k, v);
        }
      }
      if (n) {
        // The field moves toward the night's share within SETTLE_S.
        const off = target * n - lit;
        const fix = Math.abs(off) > 0.5 ? Math.max(rate, Math.abs(off) / SETTLE_S) : 0;
        budget += (fix + rate) * dt;
        while (budget >= 1) {
          budget -= 1;
          const err = target * n - lit;
          if (err > 0.5) flipOne(1);
          else if (err < -0.5) flipOne(0);
          // At the share, one light goes off and another comes on.
          else if (flipOne(0)) flipOne(1);
        }
      }
      // Near at hand a room changes every few seconds, at no fixed beat.
      if (close.length && (closeT -= dt) <= 0) { closeFlip(); closeT = (1.2 + rng() * 5) / Math.max(0.6, rate * 0.5); }
      // Half of a mid tower's homes face away, so its clock runs faster.
      if (middle && (midT -= dt) <= 0) { midFlip(); midT = (0.35 + rng() * 1.3) / Math.max(0.6, rate * 0.4); }
      // Each moving window eases toward its state.
      // A tap acts at once; left alone, near lamps take their time.
      const kL = dt / LAMP_S, kB = dt / BLIND_S;
      for (const i of moving) {
        const kS = hold[i] > clock || !whole.has(head[i]) ? kL : kL / (1 + 7 * rank[i] * rank[i]);
        const to = on[i] ? lvl[i] : 0;
        level[i] += Math.max(-kS, Math.min(kS, to - level[i]));
        blind[i] += Math.max(-kB, Math.min(kB, blindT[i] - blind[i]));
        if (level[i] === to && blind[i] === blindT[i]) moving.delete(i);
        write(i);
      }
      return !life.still;
    },
    /**
     * Gives a room back to the life loop: its hold ends and its light goes to the state it had.
     * @param {Slot} slot @param {number} f @param {number} c @param {boolean} to On or off.
     */
    release(slot, f, c, to) {
      for (const k of roomOf(slot, f, c)) { hold[k] = 0; setOn(k, to ? 1 : 0); }
    },
    /** Ends every ease at once: what was told to go dark or come on is there at the next frame. */
    snap() {
      for (const i of moving) { level[i] = on[i] ? lvl[i] : 0; blind[i] = blindT[i]; write(i); }
      moving.clear();
    },
    /**
     * The state of one window: 'dark', 'lit' or 'blind'; 'none' off the grid.
     * @param {Slot} slot @param {number} f @param {number} c
     */
    state(slot, f, c) {
      const i = index.get(slot)?.[f * slot.cols + c] ?? -1;
      if (i < 0) return 'none';
      return !on[i] ? 'dark' : down[i] ? 'blind' : 'lit';
    },
    /**
     * Switches a room's light, all its windows at once.
     * @param {Slot} slot @param {number} f @param {number} c
     * @param {boolean} [to] On or off; without it, the other way.
     * @returns {string} The new state.
     */
    tap(slot, f, c, to = life.state(slot, f, c) === 'dark') {
      // A tapped room comes up at full.
      for (const k of roomOf(slot, f, c)) { hold[k] = clock + HOLD_S; setOn(k, to ? 1 : 0); if (to) { lvl[k] = 1; moving.add(k); } }
      return life.state(slot, f, c);
    },
    /**
     * Lowers or raises a room's shutters; its light comes on.
     * @param {Slot} slot @param {number} f @param {number} c @param {boolean} close
     * @returns {string} The new state.
     */
    shutter(slot, f, c, close) {
      for (const k of roomOf(slot, f, c)) {
        hold[k] = clock + HOLD_S;
        setOn(k, 1);
        lvl[k] = 1;
        down[k] = close ? 1 : 0;
        blindT[k] = close ? 1 : rest[k];
        if (reduced()) { blind[k] = blindT[k]; write(k); } else moving.add(k);
      }
      return life.state(slot, f, c);
    },
    /**
     * Lowers or raises a room's shutters; its light stays as it is.
     * @param {Slot} slot @param {number} f @param {number} c @param {boolean} close
     */
    blind(slot, f, c, close) {
      for (const k of roomOf(slot, f, c)) {
        hold[k] = clock + HOLD_S;
        down[k] = close ? 1 : 0;
        // A room whose blinds hang low by habit opens all the way.
        blindT[k] = close ? 1 : Math.min(rest[k], 0.1);
        if (reduced()) { blind[k] = blindT[k]; write(k); } else moving.add(k);
      }
    },
    /** True when no cloth hides a window. @param {Slot} slot @param {number} f @param {number} c */
    bare(slot, f, c) { const i = index.get(slot)?.[f * slot.cols + c] ?? -1; return i >= 0 && curtain[i] < 0.4 && blindT[i] < 0.3; },
    /** True while a room's shutters are down. @param {Slot} slot @param {number} f @param {number} c */
    shut(slot, f, c) { const i = index.get(slot)?.[f * slot.cols + c] ?? -1; return i >= 0 && blindT[i] > 0.6; },
    /**
     * A tower's show: all off, all on, or a shuffle. After 10 s it goes back.
     * @param {Slot} slot @param {number} from The floor it starts on.
     * @returns {'off' | 'on' | 'shuffle' | 'none'}
     */
    show(slot, from) {
      const map = index.get(slot);
      if (!map) return 'none';
      // A show on top of a show still goes back to the first state.
      const was = shows.get(slot)?.was ?? new Map([...map].filter(i => i >= 0).map(i => [i, on[i]]));
      queue = queue.filter(([, i]) => !was.has(i));
      const v = rng(), kind = v < 0.25 ? 'off' : v < 0.5 ? 'on' : 'shuffle', coin = new Map();
      const want = i => { if (kind !== 'shuffle') return kind === 'on' ? 1 : 0; const h = head[i]; if (!coin.has(h)) coin.set(h, rng() < 0.5 ? 1 : 0); return coin.get(h); };
      for (const i of was.keys()) hold[i] = clock + 16;
      shows.set(slot, { was, from, end: clock + 10 });
      sweep(slot, from, want);
      return kind;
    },
    /**
     * Sets a whole tower for a scene; the loop leaves it alone meanwhile.
     * @param {Slot} slot
     * @param {(on: number, f: number, c: number) => number} want Asked once a home, at its first window.
     * @param {{ spread?: number, pace?: number, hold?: number }} [o] spread: the changes fall within these seconds; pace: seconds a floor, from the foot.
     * @returns {Map<number, number>} Each window's state before, for `unstage`.
     */
    stage(slot, want, { spread = 0, pace = 0, hold: keep = 60 } = {}) {
      const was = new Map(), to = new Map();
      const own = new Set(index.get(slot));
      queue = queue.filter(([, i]) => !own.has(i));
      index.get(slot)?.forEach((i, k) => {
        if (i < 0 || was.has(i)) return;
        was.set(i, on[i]);
        const h = head[i], f = Math.floor(k / slot.cols);
        if (!to.has(h)) to.set(h, [want(on[i], f, k % slot.cols), rng()]);
        hold[i] = clock + keep;
        const [v, when] = to.get(h);
        if (v !== on[i]) queue.push([clock + (reduced() ? 0 : when * spread + f * pace), i, v]);
      });
      return was;
    },
    /** Puts back what `stage` changed. @param {Slot} slot @param {Map<number, number>} was @param {{ spread?: number, pace?: number, hold?: number }} [o] */
    unstage(slot, was, o) {
      const map = index.get(slot);
      life.stage(slot, (_, f, c) => was.get(map?.[f * slot.cols + c] ?? -1) ?? 0, o);
    },
    /** Keeps one room lit and open for the whole visit; a hand still works it. @param {Slot} slot @param {number} f @param {number} c */
    keep(slot, f, c) {
      for (const k of roomOf(slot, f, c)) { setOn(k, 1); hold[k] = Infinity; down[k] = 0; rest[k] = Math.min(rest[k], 0.05); blindT[k] = rest[k]; curtain[k] = Math.min(curtain[k], 0.12); if (reduced()) blind[k] = blindT[k]; write(k); moving.add(k); }
    },
    /**
     * Sends a whole tower to sleep, floor by floor from one floor; a tower asleep wakes.
     * @param {Slot} slot @param {number} from
     * @returns {'asleep' | 'awake' | 'none'}
     */
    sleep(slot, from) {
      const map = index.get(slot);
      if (!map) return 'none';
      // Each window, with its floor.
      const floorOf = new Map();
      map.forEach((i, k) => { if (i >= 0 && !floorOf.has(i)) floorOf.set(i, Math.floor(k / slot.cols)); });
      const all = [...floorOf.keys()], lights = all.filter(i => on[i]);
      const wake = lights.length < all.length * 0.04, seen = new Set();
      // The life loop leaves the whole tower alone for a while.
      for (const i of all) hold[i] = clock + HOLD_S * 4;
      for (const i of wake ? all.filter(i => rank[i] < 0.45) : lights) {
        if (whole.has(head[i])) { if (seen.has(head[i])) continue; seen.add(head[i]); }
        queue.push([clock + (reduced() ? 0 : Math.abs(floorOf.get(i) - from) * 0.09 + (i % 7) * 0.03), i]);
      }
      queue.sort((a, b) => a[0] - b[0]);
      return wake ? 'awake' : 'asleep';
    },
    /**
     * A wave along a floor: each window from c0 to c1 flips in turn.
     * @param {Slot} slot @param {number} f @param {number} c0 @param {number} c1
     */
    wave(slot, f, c0, c1) {
      const map = index.get(slot);
      if (!map || f < 0 || f >= slot.floors) return;
      const step = c1 >= c0 ? 1 : -1, seen = new Set();
      for (let c = c0, k = 0; step > 0 ? c <= c1 : c >= c1; c += step, k++) {
        const i = c >= 0 && c < slot.cols ? map[f * slot.cols + c] : -1;
        if (i < 0) continue;
        // A room flips once, at its first window.
        if (whole.has(head[i])) { if (seen.has(head[i])) continue; seen.add(head[i]); }
        hold[i] = clock + HOLD_S;
        queue.push([clock + (reduced() ? 0 : k * WAVE_S), i]);
      }
    },
  };
  return life;
}
