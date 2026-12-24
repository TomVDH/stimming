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
// 1957: the plate's number, its date, and the note in red pen.
const PLATES = [['1188', '14 March 1957', ''], ['1243', '18 May 1957', 'moved'], ['1310', '21 July 1957', 'brighter'], ['1372', '23 Sept. 1957', 'other side']];
// The comparison stars of 1957: a letter, and its place beside a star.
const COMPARE: [string, number, number][] = [['a', 0.475, 0.165], ['b', -0.46, 0.1], ['c', 0.465, -0.135]];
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
    const hand = makeHand(c, 11 + n * 5, FACES[1957], 0.3), [number, date, note] = PLATES[n], x = X(HOME[0] + home / TALL), y = Y(HOME[1]);
    // The briefing's letters are smaller on a narrow picture, so the notes are too.
    const k = side < 0.5 ? 0.7 : 1;
    c.strokeStyle = INK;
    // The plate's own label stands along its edge.
    hand.write(`Plate ${number}`, X(0.045 - side), Y(0.43), 34 * k);
    hand.write(date, X(0.045 - side), Y(0.43 - 0.055 * k), 34 * k);
    for (const [letter, a, b] of COMPARE) hand.write(letter, X(a), Y(b), 34);
    c.strokeStyle = PEN;
    // The ring stays at the first plate's place. The star leaves it.
    hand.ring(x, y, 41, 39, 4.4);
    if (!note) return;
    const a = X(Math.min(0.3, side - 0.21)), b = Y(0.25), end = hand.write(note, a, b, 42 * k);
    hand.rule(a - 12, b + 6, x + 38, y - 36, 3.6);
    if (note === 'brighter') for (const d of [17, 27]) hand.rule(a, b + d, end - 4, b + d - 4, 3.8);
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
