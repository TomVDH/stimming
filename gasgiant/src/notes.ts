// What people wrote on the briefing's old photographs, drawn on one canvas at each change.
import type { CanvasTexture } from 'three/webgpu';
import { FACES, loadFaces, makeHand } from './hand.js';

// One frame height is SIDE pixels. The canvas is SPAN heights wide, with the frame's middle in its middle.
const SIDE = 1024;
export const SPAN = 2;
/** The planet's star, in frame heights from the middle. */
export const HOME = [0.054, 0.038];
// A star's shift is in this many parts of the frame's height.
export const TALL = 372;
// Red holds the plain marks, green the red pen, blue the black edge of the film.
const INK = '#f00', PEN = '#0f0', EDGE = '#00f';
// 1957: the picture's number, its date, and the note in red.
const PLATES = [['1188', '14 March 1957', ''], ['1243', '18 May 1957', 'moved'], ['1310', '21 July 1957', 'brighter'], ['1372', '23 Sept. 1957', 'other side']];
// The comparison stars of 1957: a letter, and its place beside a star.
const COMPARE: [string, number, number][] = [['a', 0.475, 0.165], ['b', -0.46, 0.1], ['c', 0.465, -0.135]];
// Each picture of 1957 has its own writer. Angles are in radians, and `slack` is how far words stray.
interface Writer { face: string; seed: number; worn: number; size: number; lean: number; turn: number; wide: number; gap: number; slack: number; red: number }
const WRITERS: Writer[] = [
  { face: FACES[1957], seed: 11, worn: 0.3, size: 34, lean: 0.04, turn: -0.012, wide: 1, gap: 0.42, slack: 0.5, red: 1 },
  { face: FACES.later, seed: 47, worn: 0.75, size: 27, lean: -0.1, turn: 0.035, wide: 1.12, gap: 0.6, slack: 1, red: 0.9 },
  { face: FACES[1957], seed: 83, worn: 0.9, size: 41, lean: 0.34, turn: -0.06, wide: 0.86, gap: 0.3, slack: 1.7, red: 1.25 },
  { face: FACES.later, seed: 29, worn: 0.4, size: 31, lean: 0.2, turn: -0.02, wide: 0.9, gap: 0.5, slack: 0.8, red: 0.85 },
];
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
    const w = WRITERS[n], hand = makeHand(c, w.seed, w.face, w.worn), [number, date, note] = PLATES[n], x = X(HOME[0] + home / TALL), y = Y(HOME[1]);
    // The briefing's letters are smaller on a narrow picture, so the notes are too.
    const slim = side < 0.5, k = slim ? 0.7 : 1;
    let roll = w.seed;
    const stray = (far: number) => { roll = (roll * 48271) % 2147483647; return far * w.slack * (2 * roll / 2147483647 - 1); };
    // Writes word by word. Each word has its own size, slope and pressure. Returns the right end.
    const say = (text: string, u: number, v: number, size: number, turn = w.turn) => {
      for (const word of text.split(' ')) {
        c.save();
        c.translate(u, v + stray(0.05 * size));
        c.rotate(turn + stray(0.022));
        c.transform(w.wide, 0, -w.lean - stray(0.05), 1, 0, 0);
        c.globalAlpha = 0.84 + stray(0.09);
        const step = (hand.write(word, 0, 0, size * (1 + stray(0.06))) + size * w.gap) * w.wide;
        c.restore();
        u += step * Math.cos(turn);
        v += step * Math.sin(turn);
      }
      return u - size * w.gap * w.wide;
    };
    const size = w.size * k, left = X(0.045 - side), top = Y(0.43);
    c.strokeStyle = INK;
    if (slim || n === 0) {
      say(`Plate ${number}`, left, top, size);
      say(date, left + stray(8), top + 1.65 * size, size);
    } else if (n === 1) {
      // One line in the far corner.
      say(`Plate ${number}`, X(side - 0.42), top, size);
      say(date, X(side - 0.4), top + 1.8 * size, size * 0.9);
    } else if (n === 2) {
      // Along the edge, with the plate on its side.
      say(`Plate ${number}`, X(0.085 - side), Y(0.12), size, -Math.PI / 2);
      say(date, X(0.14 - side), Y(0.1), size * 0.82, -Math.PI / 2);
    } else {
      say(date, left, top, size);
      say(`Plate ${number}`, left + 26, top + 1.9 * size, size * 1.15);
    }
    // Not every writer marks every star.
    COMPARE.forEach(([letter, a, b], i) => { if (n !== 1 || i !== 1) say(letter, X(a) + stray(5), Y(b) + stray(6), w.size * (n === 2 ? 0.8 : 1)); });
    c.strokeStyle = PEN;
    // The ring stays at the first plate's place. The star leaves it.
    const loop = [41, 46, 37, 43][n], pen = 4.4 * w.red;
    hand.ring(x, y, loop, loop * [0.95, 0.82, 1.06, 0.9][n], pen);
    if (n === 2) hand.ring(x + 3, y - 2, loop * 1.16, loop * 1.02, pen * 0.7);
    if (!note) return;
    const a = X(Math.min([0, 0.27, 0.22, 0.31][n], side - 0.21)), b = Y([0, -0.13, 0.27, 0.2][n]), tall = [0, 34, 52, 38][n] * k;
    const end = say(note, a, b, tall);
    if (n === 1) {
      // An arrow from the word up to the star.
      hand.rule(a - 14, b - 14, x + 40, y + 40, 3);
      hand.rule(x + 40, y + 40, x + 45, y + 60, 3);
      hand.rule(x + 40, y + 40, x + 61, y + 46, 3);
    } else hand.rule(a - 12, b + 4, x + loop * 0.95, y - loop * 0.85, 3.4 * w.red);
    if (n === 2) for (const d of [17, 29]) hand.rule(a + stray(6), b + d, end + stray(8), b + d - 12, 4.4);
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
