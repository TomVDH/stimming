// The room's lamps: which ones burn, and how bright. Here a lamp is a sconce.
// A theme with other lamps uses the same twelve places.
// A sconce lights its three candles together.
// Sconce i hangs on pier row (i >> 1) + 1; an even i is on the left.
export const SCONCES = 12;

// The middle of a sconce's flames, in metres, as in shaders.js.
export const flameAt = i => [(i & 1 ? 1 : -1) * 5.33, 2.98, 6.5 * ((i >> 1) + 1)];

const RISE = 0.7, FALL = 0.35;
// The wait between two rows when all light at once, in seconds.
const ROW_GAP = 0.13;

export function makeCandles() {
  // The candle order: row by row, from the back row in view to the rose.
  // Within a row, either side goes first.
  // right: candles lit in the order so far; -1 once it breaks. from: its back row.
  let right = 0, from = 0;
  const want = new Uint8Array(SCONCES), wait = new Float32Array(SCONCES);
  // level: 0 out, 1 burning. glow: the level times the flicker.
  const level = new Float32Array(SCONCES), glow = new Float32Array(SCONCES);
  const c = {
    level, glow,
    // True while any sconce gives light.
    get lit() { return level.some(k => k > 0); },
    // True when any sconce burns or is about to.
    get on() { return want.some(Boolean); },
    // back: the back row in view; one row alone makes no order.
    // Returns true when this candle completes the order.
    toggle(i, back = 0) {
      want[i] ^= 1; wait[i] = 0;
      // The order starts again only from a dark nave.
      if (!want[i]) { right = c.on ? -1 : 0; return false; }
      if (right === 0) from = back;
      right = right >= 0 && from > 0 && from - (right >> 1) === i >> 1 ? right + 1 : -1;
      return right === 2 * (from + 1);
    },
    // All lights run from the rose to the back of the nave.
    setAll(on) { right = on ? -1 : 0; for (let i = 0; i < SCONCES; i++) { want[i] = on ? 1 : 0; wait[i] = on ? (i >> 1) * ROW_GAP : 0; } },
    // Moves the levels. calm: no fade. Returns true while a level still moves.
    step(dt, calm) {
      let busy = false;
      for (let i = 0; i < SCONCES; i++) {
        if (calm) { level[i] = want[i]; wait[i] = 0; continue; }
        if (wait[i] > 0) { wait[i] -= dt; busy = true; continue; }
        level[i] = want[i] ? Math.min(1, level[i] + dt / RISE) : Math.max(0, level[i] - dt / FALL);
        if (level[i] !== want[i]) busy = true;
      }
      return busy;
    },
    // t: seconds. amp: 0 holds the flames steady.
    flicker(t, amp) {
      for (let i = 0; i < SCONCES; i++) {
        const a = i * 2.4;
        const n = 0.45 * Math.sin(t * 1.9 + a) + 0.3 * Math.sin(t * 7.3 + a * 3.1) + 0.25 * Math.sin(t * 12.7 + a * 5.3);
        glow[i] = level[i] * (1 + amp * 0.12 * n);
      }
    },
  };
  return c;
}
