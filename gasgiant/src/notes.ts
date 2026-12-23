// What people wrote on the briefing's old photographs, drawn on one canvas at each change.
import type { CanvasTexture } from 'three/webgpu';
import { FACES, loadFaces, makeHand } from './hand.js';

// The canvas covers one frame height, square, with the frame's middle in its middle.
const SIDE = 1024;
/** The planet's star, in frame heights from the middle. */
export const HOME = [0.054, 0.038];
// A star's shift is in this many parts of the frame's height.
export const TALL = 372;
// Per photograph, per exposure: the date, then the note. The star brightens by 4.1 percent every 258 days.
// The other measures scatter as those of their time did.
const NOTES: [string, string][][] = [
  [['14 March 1957', ''], ['18 May', 'moved'], ['21 July', 'brighter'], ['23 Sept.', 'other side']],
  [['1979 FEB 05', '1.004'], ['1979 APR 11', '0.997'], ['1979 JUN 14', '1.041'], ['1979 AUG 17', '1.002']],
  [['1996-01-19', '1.0008'], ['1996-03-24', '0.9991'], ['1996-05-27', '1.0410'], ['1996-07-30', '1.0005']],
];

export function makeNotes(G: typeof import('three/webgpu')) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), map: CanvasTexture = new G.CanvasTexture(canvas);
  const c = canvas.getContext('2d', { willReadFrequently: false })!;
  let shown = '', ready = false;
  void loadFaces().then(() => { ready = true; shown = ''; });
  const X = (q: number) => (q + 0.5) * SIDE, Y = (q: number) => (0.5 - q) * SIDE;
  function draw(kind: number, n: number, home: number) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, SIDE, SIDE);
    c.strokeStyle = c.fillStyle = '#fff';
    const hand = makeHand(c, 11 + kind * 17 + n * 5, kind ? FACES.later : FACES[1957]), [date, note] = NOTES[kind][n];
    const x = X(HOME[0] + home / TALL), y = Y(HOME[1]);
    if (kind === 0) {
      // The ring stays at the first plate's place. The star leaves it.
      hand.ring(x, y, 40, 38, 3.4);
      hand.write(date, X(-0.18), Y(0.2), 49);
      if (note) {
        const end = hand.write(note, X(-0.05), Y(-0.13), 50);
        hand.rule(x + 8, y + 50, x - 14, Y(-0.075), 3);
        if (note === 'brighter') for (const d of [18, 28]) hand.rule(X(-0.05), Y(-0.13) + d, end - 6, Y(-0.13) + d - 5, 3.2);
      }
      return;
    }
    // Hairs of a measuring machine, at the first exposure's place.
    for (const [a, b] of [[34, 74], [-34, -74]]) {
      c.fillRect(x + Math.min(a, b), y - 1, 40, 2);
      c.fillRect(x - 1, y + Math.min(a, b), 2, 40);
    }
    c.font = `44px ${FACES.data}, monospace`;
    c.fillText(date, X(-0.13), Y(0.2));
    c.fillText(`${kind === 1 ? 'REL. INT.' : 'REL. FLUX'} ${note}`, X(-0.13), Y(0.2) + 50);
    if (kind === 1 && n === 2) {
      hand.ring(X(-0.13) + 275, Y(0.2) + 35, 66, 32, 3.6);
      hand.write('same as 1957', X(-0.1), Y(-0.13), 38);
    }
  }
  return {
    map,
    /** Shows the notes of one exposure. home: the star's shift at the first one. */
    show(kind: number, n: number, home: number) {
      const key = `${kind} ${n}`;
      if (key === shown || !ready) return;
      shown = key;
      draw(kind, n, home);
      map.needsUpdate = true;
    },
    dispose() { map.dispose(); },
  };
}
