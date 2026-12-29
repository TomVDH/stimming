// @ts-check
// The card frame: one lifecycle for every Shader bench card.
// It loads a card on first open, sizes it, hands it values, shows, plays and compares it.
// A card file exports make(canvas, ctx); the frame owns the canvas.

/**
 * What a card gets from the frame.
 * @typedef {object} CardCtx
 * @property {(r: Record<string, any>) => void} read Takes the card's live numbers, as { drawn }.
 * @property {(v: Record<string, number>) => void} view Takes knobs the picture's own drag moved.
 * @property {(v: Record<string, any>) => void} fallback Switches the open card to working settings after a load failure.
 * @property {() => number} random Math.random; seeded while two copies run side by side.
 * @property {'webgpu' | 'webgl2'} [backend] The backend to run, on a card whose effect has two.
 * @property {Record<string, any>} clock Two copies that run side by side share it: the card keeps its time and its camera here.
 * @property {(id: string, v: Record<string, any>) => Record<string, any>} post The post chain's values for one side.
 * @property {boolean} lead The copy that moves the shared clock on.
 */
/**
 * What make() returns. Only set and show are required.
 * @typedef {object} CardInst
 * @property {HTMLCanvasElement | HTMLVideoElement} [canvas] The surface, when the card swapped the frame's.
 * @property {boolean} [transient] Release a large stage as soon as it leaves the picture.
 * @property {(w: number, h: number) => void} [size] CSS pixels.
 * @property {(v: Record<string, any>, left: any, split: number, id: string) => void} set
 *   left: null, 'off', or a set of values, drawn left of the split.
 * @property {(on: boolean) => void} show
 * @property {(on: boolean) => void} [play]
 * @property {() => void} [step]
 * @property {() => void} [clear]
 * @property {() => void} [gust]
 * @property {() => void} [again]
 * @property {(n: number) => void} [warm] Runs n steps with no picture: a still for reduced motion.
 * @property {() => void} [dispose]
 * @property {string[]} [splits] The left sides the card draws itself: 'off', 'values'.
 * @property {'webgpu' | 'webgl2'} [backend]
 */
/**
 * One side of a compare.
 * @typedef {object} Side
 * @property {Record<string, any>} values
 * @property {'off' | 'values'} kind off: the card's own clean frame.
 */
/**
 * One canvas with its card on it.
 * @typedef {object} Slot
 * @property {string} key
 * @property {HTMLCanvasElement | HTMLVideoElement} canvas
 * @property {CardInst | null} inst
 * @property {boolean} ready
 * @property {string} note The loading, missing or error line.
 * @property {'loading' | 'ready' | 'missing' | 'failed'} state
 * @property {string} title What loads, for the state over the picture.
 * @property {string} why The error's own words, after a failure.
 * @property {string} size
 * @property {boolean} shown
 * @property {boolean} [retry] It failed to load; leaving the card frees it for a new try.
 */

/**
 * What a card needs to draw, for the line that shows when the browser has none.
 * The Albedo scene runs on WebGPU and falls back to WebGL2. A card's own scene needs what the card says.
 * @param {{ needs?: string | ((values: Record<string, any>) => string), stage?: (values: Record<string, any>) => string }} card
 * @param {Record<string, any>} values
 */
export function needsOf(card, values) {
  if (typeof card.needs === 'function') return card.needs(values);
  return card.stage?.(values) === 'Albedo' ? 'WebGPU or WebGL2' : card.needs ?? 'WebGL2';
}

/**
 * The state that stands over the picture, or null when the picture draws.
 * @param {(Pick<Slot, 'state' | 'note' | 'title' | 'why'> | null)[]} slots The open copies, the right one first.
 * @param {number} fails How many times the open card did not load.
 * @returns {{ kind: 'loading' | 'failed' | 'missing', title: string, text: string, action: 'retry' | 'reload' | null } | null}
 */
export function frameStatus(slots, fails = 0) {
  const s = slots.find(x => x?.state === 'failed') ?? slots.find(x => x?.state === 'missing') ?? slots.find(x => x?.state === 'loading');
  if (!s) return null;
  if (s.state === 'loading') return { kind: 'loading', title: `Loading ${s.title}`, text: '', action: null };
  if (s.state === 'missing') return { kind: 'missing', title: `${s.title} cannot draw here`, text: s.note, action: null };
  // A second failure is not a dropped request: a new page load is the next step.
  return { kind: 'failed', title: `${s.title} did not load`, text: s.why, action: fails > 1 ? 'reload' : 'retry' };
}

/** A small seeded generator, so two copies draw the same chance. */
const seeded = (a = 7) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Builds the frame.
 * @param {object} o
 * @param {HTMLElement} o.view The picture's box.
 * @param {HTMLCanvasElement} o.base The page's canvas; the cards' canvases follow it.
 * @param {CardInst & { blank: () => void }} o.shared The card that draws every module of bench.js.
 * @param {{ matches: boolean }} o.reduced prefers-reduced-motion.
 * @param {(id: string, v: Record<string, any>) => Record<string, any>} o.post The post chain's values for one side.
 * @param {() => void} o.onState Runs when the note, the run state or the numbers change.
 * @param {(v: Record<string, number>) => void} o.onView Runs when a drag on the picture moves knobs.
 * @param {(v: Record<string, any>) => void} o.onFall Runs when a scene did not load: it sets the card's plain scene.
 */
export function cardFrame({ view, base, shared, reduced, post, onState, onView, onFall }) {
  /** @type {Map<string, Slot>} */
  const slots = new Map();
  /** @type {Slot} */
  const bench = { key: 'shared', canvas: base, inst: shared, ready: true, note: '', size: '', shown: false, state: 'ready', title: '', why: '' };
  /** Which cards play; a card keeps its state while another is open. */
  const playing = new Map();
  /** @type {Slot | null} */
  let cur = null;
  /** The compare's left copy. @type {Slot | null} */
  let twin = null;
  /** @type {{ id: string, card: any, right: Side, left: Side | null, split: number } | null} */
  let now = null;
  /** @type {Record<string, any>} */
  let live = {};
  /** Why the plain scene stands in, until another card or scene opens. */
  let fell = '';
  /** How many times each card did not load. @type {Map<string, number>} */
  const fails = new Map();

  /** True when the card's own file draws this side; else bench.js does. @param {any} card @param {Side} side */
  const loads = (card, side) => !!card.load && (!card.loadFor || (typeof card.loadFor === 'function' ? card.loadFor(side.values) : card.loadFor.includes(side.values.call)));
  /** A card has a canvas for each backend, each stage, and each model that its key names. @param {string} id @param {any} card @param {Side} side */
  const keyOf = (id, card, side) => [typeof card.key === 'function' ? card.key(side.values) : card.key ?? id, card.fx?.backends && side.values.backend, card.stage?.(side.values)].filter(Boolean).join(':');
  /** @param {string} key @param {any} card @param {HTMLElement} after @param {boolean} pair @param {Side} side @param {Record<string, any>} [clock] @param {boolean} [lead] */
  function open(key, card, after, pair, side, clock = {}, lead = true) {
    const canvas = document.createElement('canvas');
    canvas.style.display = 'none';
    after.after(canvas);
    const stage = card.stage?.(side.values);
    /** @type {Slot} */
    const s = { key, canvas, inst: null, ready: false, note: 'Loading…', size: '', shown: false, state: 'loading', why: '', title: stage ? `${card.name} on ${stage}` : card.name };
    /** @type {CardCtx} */
    const ctx = {
      read: r => { if (s !== cur) return; live = r; onState(); },
      view: v => { if (s === cur) onView(v); },
      fallback: v => { if (s === cur) onFall(v); },
      random: pair ? seeded() : Math.random,
      backend: side.values.backend,
      clock, lead, post,
    };
    Promise.resolve(card.load(side.values)).then(m => m.make(canvas, ctx)).then(inst => {
      s.inst = inst;
      s.canvas = inst?.canvas ?? canvas;
      s.ready = !!inst;
      s.note = inst ? '' : `${card.name} needs ${needsOf(card, side.values)}. This browser has none.`;
      s.state = inst ? 'ready' : 'missing';
      if (inst) fails.delete(key);
      // A copy dropped while it loaded goes at once.
      if (s !== cur && s !== twin && (slots.get(key) !== s || inst?.transient)) {
        if (slots.get(key) === s) slots.delete(key);
        drop(s);
        return;
      }
      if (now) draw();
      onState();
    }).catch(e => {
      s.note = `${card.name} did not load: ${e.message}`;
      s.state = 'failed';
      s.why = e.message;
      fails.set(key, (fails.get(key) ?? 0) + 1);
      console.error(s.note, e);
      // The card's plain scene takes over; a new pick of the lost scene tries again.
      const to = card.stage?.(side.values) && card.fallback;
      if (to) {
        for (const [k, x] of slots) if (x === s) slots.delete(k);
        const open = s === cur || s === twin;
        drop(s);
        if (cur === s) cur = null;
        if (twin === s) twin = null;
        if (open) { fell = `${card.stage(side.values)} did not load: ${e.message}. ${card.fallbackName} draws the picture.`; onFall(to); return; }
      }
      onState();
      // The next draw after this card is left tries again.
      if (slots.get(key) === s && s !== cur) { s.canvas.remove(); slots.delete(key); }
      else if (slots.get(key) === s) s.retry = true;
    });
    return s;
  }
  /** A card that plays on open, or a still of it under reduced motion. @param {Slot} s */
  function start(s) {
    if (!now?.card.autoplay || playing.has(now.id)) return;
    playing.set(now.id, !reduced.matches);
    if (!reduced.matches || !s.inst?.warm) return;
    lay(s, now.right, null);
    s.inst.warm(240);
  }
  /** Frees a card's canvas and its GPU context. @param {Slot} s */
  function drop(s) {
    if (s.inst) {
      s.inst.show(false);
      s.inst.dispose?.();
      const gl = 'getContext' in s.canvas && s.canvas.getContext('webgl2');
      if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    s.canvas.remove();
  }
  /** Sizes a card, sets it and shows it. @param {Slot} s @param {Side} side @param {any} left */
  function lay(s, side, left) {
    const inst = s.inst;
    if (!inst || !now) return;
    if (s !== bench) s.canvas.style.display = '';
    const w = view.clientWidth, h = view.clientHeight, size = `${w}x${h}`;
    if (size !== s.size) { s.size = size; inst.size?.(w, h); }
    // A clean side is the card's own clean frame, across the whole picture.
    if (side.kind === 'off') inst.set(side.values, 'off', 1, now.id);
    else inst.set(side.values, left, now.split, now.id);
    if (!s.shown) { s.shown = true; inst.show(true); }
  }
  /** @param {Slot | null} s */
  function hide(s) {
    if (!s?.shown) return;
    s.shown = false;
    s.inst?.show(false);
    if (s !== bench) s.canvas.style.display = 'none';
    if (s.inst?.transient) { slots.delete(s.key); drop(s); }
  }
  /** Hands the run state to the card. @param {boolean} [again] Also when it did not change. */
  let ran = '', /** @type {(CardInst | null | undefined)[]} */ ranBy = [];
  function run(again = false) {
    if (!now || !cur?.inst) return;
    const on = !!playing.get(now.id), key = `${now.id}:${on}:${!!twin}`;
    // A backend switch brings another copy, which has not heard yet.
    if (key === ran && ranBy[0] === cur.inst && ranBy[1] === twin?.inst && !again) return;
    ran = key;
    ranBy = [cur.inst, twin?.inst];
    cur.inst.play?.(on);
    twin?.inst?.play?.(on);
  }
  function endTwin() {
    if (!twin) return;
    drop(twin);
    twin = null;
    if (cur && cur !== bench) cur.canvas.style.pointerEvents = '';
  }
  function draw() {
    if (!now) return;
    const { card, right, left, split } = now, key = loads(card, right) ? keyOf(now.id, card, right) : 'shared';
    if (cur && cur.key !== key) {
      endTwin(); hide(cur);
      if (cur.retry) { cur.canvas.remove(); slots.delete(cur.key); }
    }
    if (twin && left && twin.key !== keyOf(now.id, card, left)) endTwin();
    if (!loads(card, right)) cur = bench;
    else {
      shared.blank();
      const s = slots.get(key) ?? open(key, card, base, false, right);
      slots.set(key, s);
      cur = s;
    }
    if (!cur.ready) return;
    if (cur !== bench) start(cur);
    // The card draws both sides itself when it can; else a second copy draws the left.
    const own = !left || (right.kind !== 'off' && cur.inst?.splits?.includes(left.kind));
    if (own) {
      endTwin();
      lay(cur, right, left && (left.kind === 'off' ? 'off' : left.values));
      run();
      return;
    }
    if (!twin) {
      // Both copies start fresh, so they share a clock and a seed.
      const clock = {};
      drop(cur);
      cur = open(key, card, base, true, right, clock);
      slots.set(key, cur);
      twin = open(keyOf(now.id, card, left), card, cur.canvas, true, left, clock, false);
      ran = '';
      onState();
      return;
    }
    if (!twin.ready) return;
    const first = !twin.shown;
    lay(cur, right, null);
    lay(twin, left, null);
    // A paused simulation starts empty: both copies run to the same still.
    if (first && !playing.get(now.id)) for (const s of [cur, twin]) s.inst?.warm?.(240);
    twin.canvas.style.clipPath = `inset(0 ${(1 - split) * 100}% 0 0)`;
    twin.canvas.style.pointerEvents = 'none';
    // A drag that moves no knob would turn one copy only.
    cur.canvas.style.pointerEvents = (typeof card.dragsKnobs === 'function' ? card.dragsKnobs(right.values) : card.dragsKnobs) ? '' : 'none';
    run();
  }
  // A loop stops on a hidden page; it starts again with the page.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(true); });

  return {
    /**
     * Shows a card with its values; call it on each change.
     * @param {string} id
     * @param {any} card
     * @param {{ right: Side, left: Side | null, split: number }} sides
     */
    show(id, card, sides) {
      // Two views of the same shot share a pause as well as the camera.
      if (now && now.id !== id && card.share && now.card.share === card.share && playing.has(now.id)) playing.set(id, playing.get(now.id));
      // The shared cards have one clock: it stops with its card.
      if (now && now.id !== id) { live = {}; fell = ''; if (!loads(now.card, now.right)) playing.delete(now.id); ran = ''; }
      now = { id, card, ...sides };
      if (card.stage?.(sides.right.values)) fell = '';
      draw();
    },
    /** Leaves the cards: the stack, the checks and Plain draw their own. */
    hide() {
      endTwin();
      hide(cur);
      if (now && !loads(now.card, now.right)) playing.delete(now.id);
      now = null;
      cur = null;
      ran = '';
    },
    /** Starts or stops the open card. @param {boolean} on */
    play(on) {
      if (!now || !cur?.ready) return;
      playing.set(now.id, on);
      if (!on) live = {};
      run();
      onState();
    },
    /** Runs one of the card's actions: step, clear, gust or again. @param {'step' | 'clear' | 'gust' | 'again'} name */
    act(name) {
      if (!now || !cur?.ready) return;
      // Step needs a paused card; a gust shows only while it plays.
      if (name === 'step' && playing.get(now.id)) this.play(false);
      if (name === 'gust' && !playing.get(now.id)) this.play(true);
      for (const s of [cur, twin]) s?.inst?.[name]?.();
    },
    get playing() { return !!(now && playing.get(now.id)); },
    /** The loading, missing or failed state over the picture; null when the picture draws. */
    get status() { return now ? frameStatus([cur, twin], Math.max(0, ...[cur, twin].map(s => (s ? fails.get(s.key) ?? 0 : 0)))) : null; },
    /** Loads the open card again after a failure. */
    retry() {
      if (!now) return;
      for (const s of [cur, twin]) {
        if (s?.state !== 'failed') continue;
        for (const [k, x] of slots) if (x === s) slots.delete(k);
        drop(s);
        if (cur === s) cur = null; else twin = null;
      }
      draw();
      onState();
    },
    /** The loading, missing or error line of the open card. */
    get note() {
      const off = [cur, twin].some((s, i) => { const want = (i ? now?.left : now?.right)?.values.backend; return !!s?.inst?.backend && !!want && s.inst.backend !== want; });
      // The state over the picture says what loads or fails; the panel does not repeat it.
      return (this.status ? '' : cur?.note || twin?.note) || fell || (off ? (/[?&]gl\b/.test(globalThis.location?.search ?? '') ? 'The page is on WebGL2 (the switch in the bar). WebGL2 draws the picture.' : 'This browser has no WebGPU. WebGL2 draws the picture.') : '');
    },
    /** The open card's live numbers. */
    get live() { return live; },
    /** The open card, for its readout. */
    get inst() { return cur?.ready ? cur.inst : null; },
    /** True while two copies run. */
    get pair() { return !!twin; },
  };
}
