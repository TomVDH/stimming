// What people wrote on the briefing's old photographs, drawn on one canvas at each change.
import type { CanvasTexture } from 'three/webgpu';
import { FACES, loadFaces, makeHand } from './hand.js';
import { write } from './pen.js';
import type { Paper, Part, Writer } from './pen.js';

// One frame height is SIDE pixels. The canvas is SPAN heights wide, with the frame's middle in its middle.
const SIDE = 1024;
export const SPAN = 2;
/** The planet's star, in frame heights from the middle. */
export const HOME = [0.054, 0.038];
// A star's shift is in this many parts of the frame's height.
export const TALL = 372;
// Red holds the plain marks, green the red pen, blue the black edge of the film.
const INK = '#f00', PEN = '#0f0', EDGE = '#00f';
// The comparison stars of 1957: a letter, and its place beside a star.
const COMPARE: ['a' | 'b' | 'c', number, number][] = [['a', 0.475, 0.165], ['b', -0.46, 0.1], ['c', 0.465, -0.135]];
// Each picture of 1957 has its own country and writer. The words are strokes in pen.ts.
// `size` is a capital's height in pixels, `red` the red pen's weight.
// `ring`: the ring's radius, and its height against that.
// `note`: the red note's left end and line in frame heights, then its size.
// `mark`: an arrow to the star, or a second ring.
interface Plate { who: Writer; seed: number; size: number; turn: number; red: number; ring: [number, number]; note?: [number, number, number]; mark?: 'arrow' | 'twice' }
const PLATES: Plate[] = [
  { who: 'india', seed: 11, size: 52, turn: 0.02, red: 0.9, ring: [44, 0.88] },
  { who: 'dutch', seed: 47, size: 48, turn: -0.03, red: 1, ring: [41, 0.95] },
  { who: 'japan', seed: 29, size: 50, turn: 0.012, red: 0.9, ring: [46, 0.82], note: [0.17, -0.175, 60], mark: 'arrow' },
  { who: 'russia', seed: 83, size: 52, turn: -0.05, red: 1.25, ring: [37, 1.06], note: [0.22, 0.27, 70], mark: 'twice' },
  { who: 'iran', seed: 5, size: 56, turn: -0.02, red: 0.85, ring: [43, 0.9], note: [0.22, 0.235, 70] },
  { who: 'china', seed: 61, size: 48, turn: 0.025, red: 0.8, ring: [48, 0.78] },
];
// Takes the strokes and draws nothing, to measure a word.
const blank: Paper = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, fillStyle: '', globalAlpha: 1 };
// 1979 and 1996: the data in the film's edge. The star brightens by 4.1 percent every 258 days.
// The other measures scatter as those of their time did.
const DATA = [
  [['1979 FEB 05', '12:50 UT', '1.004'], ['1979 APR 11', '11:15 UT', '0.997'], ['1979 JUN 14', '08:36 UT', '1.041'], ['1979 AUG 17', '05:10 UT', '1.002']],
  [['1996-01-19', '13:22:40', '1.0008'], ['1996-03-24', '11:48:05', '0.9991'], ['1996-05-27', '08:36:00', '1.0410'], ['1996-07-30', '05:31:20', '1.0005']],
];

export function makeNotes(G: typeof import('three/webgpu')) {
  const W = SIDE * SPAN, canvas = Object.assign(document.createElement('canvas'), { width: W, height: SIDE }), map: CanvasTexture = new G.CanvasTexture(canvas);
  const c = canvas.getContext('2d', { willReadFrequently: false })!;
  let shown = '', ready = false;
  void loadFaces().then(() => { ready = true; shown = ''; });
  const X = (q: number) => q * SIDE + W / 2, Y = (q: number) => (0.5 - q) * SIDE;
  function plate(n: number, home: number, side: number) {
    const { who, seed, size: tall, turn, red, ring, note, mark } = PLATES[n], hand = makeHand(c, seed, FACES.later, 0.5), x = X(HOME[0] + home / TALL), y = Y(HOME[1]);
    // The briefing's letters are smaller on a narrow picture, so the notes are too.
    const slim = side < 0.5, k = slim ? 0.7 : 1, size = tall * k;
    // Writes one part on its own slope. Returns the right end.
    const say = (part: Part, u: number, v: number, high: number, slope = turn, colour = INK) => {
      c.save();
      c.translate(u, v);
      c.rotate(slope);
      const end = write(c, who, part, 0, 0, high, colour, seed);
      c.restore();
      return u + end * Math.cos(slope);
    };
    const wide = (part: Part, high: number) => write(blank, who, part, 0, 0, high, INK, seed);
    const left = X(0.045 - side), right = X(side - 0.05), top = Y(0.425);
    if (slim) {
      say('plate', left, top, size);
      say('date', left + 9, top + 1.75 * size, size);
    } else if (who === 'dutch') {
      // Two lines in the far corner.
      const at = right - Math.max(wide('plate', size), wide('date', size)) - 40;
      say('plate', at + 34, top, size);
      say('date', at, top + 1.8 * size, size * 0.9);
    } else if (who === 'japan') {
      // One line, with a wide gap.
      const end = say('plate', left, top, size);
      say('date', end + 1.6 * size, top + 7, size * 0.86, turn + 0.014);
    } else if (who === 'russia') {
      // Along the edge, with the plate on its side.
      say('plate', X(0.085 - side), Y(0.1), size, -Math.PI / 2 + 0.02);
      say('date', X(0.16 - side), Y(0.125), size * 0.85, -Math.PI / 2 - 0.015);
    } else if (who === 'iran') {
      // This hand starts at the right.
      say('plate', right - wide('plate', size), top, size);
      say('date', right - 30 - wide('date', size * 0.95), top + 2 * size, size * 0.95, turn - 0.03);
    } else if (who === 'china') {
      say('date', left, top, size * 0.85);
      say('plate', left + 22, top + 1.9 * size, size * 1.12, turn + 0.02);
    } else {
      say('plate', left, top, size);
      say('date', left + 14, top + 1.75 * size, size);
    }
    // Not every writer marks every star.
    COMPARE.forEach(([letter, a, b], i) => { if (n !== 2 || i !== 1) say(letter, X(a) + 3 * (i - n % 3), Y(b) + 4 * ((i + n) % 3 - 1), tall * 0.72, turn * (i + 1)); });
    c.strokeStyle = PEN;
    // The ring stays at the star's usual place. The star leaves it.
    const [loop, flat] = ring, pen = 4.4 * red;
    hand.ring(x, y, loop, loop * flat, pen);
    if (mark === 'twice') hand.ring(x + 3, y - 2, loop * 1.16, loop * 1.02, pen * 0.7);
    if (!note) return;
    const high = note[2] * k, a = X(Math.min(note[0], side - 0.05 - wide('note', high) / SIDE)), b = Y(note[1]);
    say('note', a, b, high, turn, PEN);
    if (mark === 'arrow') {
      // An arrow from the word up to the star.
      hand.rule(a - 14, b - 14, x + 40, y + 40, 3);
      hand.rule(x + 40, y + 40, x + 45, y + 60, 3);
      hand.rule(x + 40, y + 40, x + 61, y + 46, 3);
    } else hand.rule(a - 12, b + 4, x + loop * 0.95, y - loop * 0.85, 3.4 * red);
  }
  function strip(kind: number, n: number, home: number, side: number) {
    const [date, time, light] = DATA[kind - 1][n], slim = side < 0.62, left = X(0.045 - side), right = X(side - 0.045), px = kind === 1 && !slim ? 34 : 26, foot = slim ? 104 : 72;
    c.fillStyle = EDGE;
    c.fillRect(0, 0, W, foot);
    c.fillStyle = INK;
    c.font = `${px}px ${FACES.data}, monospace`;
    const value = kind === 1 ? `REL. INT. ${light}` : `REL. FLUX ${light}`;
    c.fillText(slim ? `${date}  ${time}` : kind === 1 ? `S 4417   ${date}   ${time}   EXP 20 MIN` : `S4417  ${date}  ${time}  EXPTIME 120.0`, left, 48);
    const at = slim ? left : right - c.measureText(value).width;
    c.fillText(value, at, slim ? 84 : 48);
    // A scale along the edge. The long marks give the star's column and row.
    for (let i = -40; i <= 40; i++) c.fillRect(X(i * 0.025) - 1, foot, 2, i % 4 ? 7 : 13);
    c.fillRect(X(HOME[0] + home / TALL) - 1.5, foot, 3, 30);
    c.fillRect(X(side) - 34, Y(HOME[1]) - 1.5, 34, 3);
    if (kind === 1 && n === 2) {
      const hand = makeHand(c, 38, FACES.later, 0.3), wide = c.measureText(light).width, mid = at + c.measureText(value).width - wide / 2;
      c.strokeStyle = INK;
      hand.ring(mid, (slim ? 84 : 48) - 11, wide / 2 + 15, 25, 3.4);
      hand.write('same as 1957', slim ? left : right - 290, foot + (slim ? 46 : 62), slim ? 24 : 35);
    }
  }
  return {
    map,
    /** Shows the notes of one exposure. home: the star's shift at the first one. asp: the frame's width over its height. */
    show(kind: number, n: number, home: number, asp: number) {
      const side = Math.min(asp, SPAN) / 2, key = `${kind} ${n} ${side.toFixed(3)}`;
      if (key === shown || !ready) return;
      shown = key;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, SIDE);
      c.globalCompositeOperation = 'lighter';
      if (kind) strip(kind, n, home, side); else plate(n, home, side);
      map.needsUpdate = true;
    },
    dispose() { map.dispose(); },
  };
}
