// Beiaard: the notes, the bell sizes and the baton row. Pure logic, no DOM.

// Two octaves, C4 to C6, one bell per semitone.
export const COUNT = 25;
export const BASE_MIDI = 60;
const SHARP_CLASSES = new Set([1, 3, 6, 8, 10]);

export const isSharp = i => SHARP_CLASSES.has((BASE_MIDI + i) % 12);
export const freq = i => 440 * Math.pow(2, (BASE_MIDI + i - 69) / 12);

// A real bell doubles in width per octave down; this row halves that step.
// The small bells stay large enough to see and to press.
export const size = i => Math.pow(2, -i / 16);

// The ring time halves per octave up, as on cast bells.
export const ringScale = i => Math.pow(2, -i / 12);

// One bell partial: frequency ratio, level, seconds to silence on the lowest bell.
export const PARTS = [
  { name: 'hum', ratio: 0.5, level: 0.45, decay: 12 },
  { name: 'prime', ratio: 1, level: 1, decay: 7 },
  { name: 'tierce', ratio: 1.2, level: 0.55, decay: 5 },
  { name: 'quint', ratio: 1.5, level: 0.3, decay: 3.5 },
  { name: 'nominal', ratio: 2, level: 0.45, decay: 3 },
];
export const partialDecay = (i, p) => PARTS[p].decay * ringScale(i);

// The shiver: a heavy bell swings slowly and settles late.
export const swingPeriod = i => 0.2 + 1.0 * size(i);
export const swingSettle = i => 0.6 + 3.2 * size(i);

// Tracker layout: the Z row plays the low octave, the Q row the high one.
const LOW = 'zsxdcvgbhnjm', HIGH = 'q2w3er5t6y7ui';
/** @type {Map<string, number>} */
export const KEY_NOTE = new Map();
[...LOW].forEach((k, n) => KEY_NOTE.set(k, n));
[...HIGH].forEach((k, n) => KEY_NOTE.set(k, 12 + n));

// The baton row in unit space: x and y run 0 to 1 over the keyboard.
// Naturals fill the front row. Sharps sit in the back row, over the gaps.
export const NATURALS = [], SHARPS = [];
for (let i = 0; i < COUNT; i++) (isSharp(i) ? SHARPS : NATURALS).push(i);
export const SLOT = 1 / NATURALS.length;
// The back row ends here; the front row starts here.
export const ROW_SPLIT = 0.46;

/** @type {{ i: number, sharp: boolean, x: number }[]} */
export const BATONS = [];
for (let i = 0, n = 0; i < COUNT; i++) {
  const sharp = isSharp(i);
  // A sharp stands on the line between its two neighbours.
  BATONS.push({ i, sharp, x: sharp ? n * SLOT : (n + 0.5) * SLOT });
  if (!sharp) n++;
}

// The baton under a point, or -1.
// A point in the back row between two sharps falls to the natural below.
export function batonAt(u, v) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return -1;
  if (v < ROW_SPLIT) {
    for (const s of SHARPS) if (Math.abs(u - BATONS[s].x) <= SLOT * 0.32) return s;
  }
  return NATURALS[Math.min(NATURALS.length - 1, Math.floor(u / SLOT))];
}
