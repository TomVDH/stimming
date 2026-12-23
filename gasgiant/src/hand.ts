// Handwriting in code: one pencil line per stroke. No font file.
// A letter's strokes run on a grid: the foot is y 0, a small letter is 5 high, a capital 9. y runs down. A point given twice is a corner.
const GLYPHS: Record<string, string> = {
  a: '4.4,-4.6 2,-5 .3,-2.8 1.2,-.2 3.2,-.8 4.4,-4.6 4,-1.2 5,-.1',
  b: '.6,-9 .4,-4 .5,-.3 .5,-.3 .7,-3 2.4,-5 4,-3.4 3.2,-.5 1.4,0 .5,-.8',
  c: '4,-4.2 2.4,-5 .5,-3 1,-.4 2.8,0 4.2,-.9',
  d: '4.2,-4.3 2,-5 .3,-2.6 1.4,-.1 3.4,-1 4.4,-4;4.9,-9 4.3,-3 4.7,-.1',
  e: '.5,-2.5 3.5,-3.1 3.2,-4.8 1.6,-4.7 .4,-2.3 1.5,-.1 4.1,-.9',
  f: '4,-8.4 2.6,-9 1.7,-7 1.5,.1;0,-4.8 3.4,-5.1',
  g: '4.2,-4.5 2,-5 .4,-2.8 1.6,-.7 3.4,-1.5 4.2,-4.5 4,1.2 2.4,3.4 .4,2.6',
  h: '.7,-9 .5,-4 .4,0 .4,0 .7,-3 2.5,-5 3.8,-3.6 3.8,-.6 4.6,-.1',
  i: '.8,-4.8 .7,-1 1.4,0;1,-7.3 1.2,-7',
  j: '1.6,-4.8 1.4,1.6 .2,3.2;1.7,-7.3 1.9,-7',
  k: '.7,-9 .5,0;3.7,-4.9 .7,-2.4 .7,-2.4 4.1,0',
  l: '.9,-9 .6,-2 1.3,0',
  m: '.4,-4.8 .4,0 .4,0 .7,-3.2 1.9,-5 3,-3.4 3,0 3,0 3.3,-3.2 4.6,-5 5.8,-3.4 5.8,-.5 6.5,-.1',
  n: '.4,-4.8 .4,0 .4,0 .7,-3.2 2.3,-5 3.6,-3.5 3.6,-.5 4.4,-.1',
  o: '2.4,-5 .5,-3 1,-.4 3,-.1 4.3,-2.4 3.4,-4.8 2,-5',
  p: '.7,-4.8 .4,3.4;.5,-3 2.4,-5 4.1,-3.4 3.2,-.4 .6,-.6',
  r: '.5,-4.8 .5,0 .5,0 .7,-3 1.9,-4.8 3.2,-4.4',
  s: '3.4,-4.4 1.6,-5 .7,-3.8 3,-2.2 3,-.5 1.2,.1 .2,-.7',
  t: '1.8,-7.6 1.4,-1.2 2.4,0 3.4,-.6;0,-4.9 3.4,-5.2',
  u: '.5,-4.8 .5,-1.2 2,0 3.6,-1.6 3.9,-4.8 3.9,-4.8 3.8,-1 4.7,0',
  v: '.3,-4.8 1.8,0 1.8,0 3.7,-5',
  w: '.3,-4.8 1.4,0 1.4,0 2.9,-4 2.9,-4 4.2,0 4.2,0 5.8,-5',
  y: '.4,-4.8 .8,-2 2.6,-1.4 3.9,-4.8 3.9,-4.8 3.4,1.6 1.6,3.4 .2,2.6',
  A: '.1,0 2.9,-8.8 2.9,-8.8 5.4,0;1.1,-3 4.8,-3.3',
  C: '5,-7.2 3.2,-8.8 .7,-6 .8,-1.8 2.8,.1 5,-1.2',
  J: '1.2,-8.6 5.6,-8.8;3.8,-8.7 3.4,-1.8 1.8,.1 .2,-1.2',
  L: '1,-8.8 .6,-.2 .6,-.2 4.8,-.2',
  M: '.4,0 1.1,-8.6 1.1,-8.6 3.4,-2.6 3.4,-2.6 6,-8.8 6,-8.8 6.5,0',
  N: '.4,0 .8,-8.6 .8,-8.6 4.9,-.2 4.9,-.2 5.6,-8.9',
  P: '1,-8.6 .6,.1;.2,-8 3,-9 4.8,-7 3.2,-4.6 .9,-4.2',
  S: '5,-7.6 3,-8.9 .8,-7.2 2,-5 4.4,-3.6 4.2,-.8 2,.1 .2,-1.2',
  0: '2.4,-7.6 .5,-5 .7,-1.4 2.4,0 4.2,-2.6 3.8,-6.4 2.1,-7.6',
  1: '.8,-6 2.2,-7.7 2.2,-7.7 1.9,0',
  2: '.5,-6.2 2,-7.7 3.9,-6.2 2.6,-3 .3,-.1 .3,-.1 4.4,-.3',
  3: '.6,-6.9 2.6,-7.7 3.8,-6 1.8,-4.2 1.8,-4.2 4,-2.8 3,-.2 .4,-.5',
  4: '2.8,-7.6 .3,-2.6 .3,-2.6 4.5,-2.9;3.4,-4.9 3,.3',
  5: '4.2,-7.7 1.1,-7.5 1.1,-7.5 .8,-4.4 .8,-4.4 3.2,-4.4 3.9,-2 2.4,0 .3,-.6',
  6: '3.6,-7.6 1.2,-5 .6,-1.8 2.2,0 3.9,-1.6 2.8,-3.8 .9,-2.6',
  7: '.4,-7.3 4.2,-7.6 4.2,-7.6 1.6,.1;1.1,-3.8 3.8,-4.2',
  8: '3.9,-6.4 2.4,-7.7 .9,-6.2 3.4,-3.4 3.6,-1 2,.1 .5,-1.4 2,-3.8 3.9,-6.4',
  9: '3.9,-5.8 2.2,-7.6 .6,-5.8 1.8,-4 3.8,-5.4 3.9,-5.9 3.4,.1',
  '.': '.5,-.3 .8,0', ',': '.8,-.3 .4,1.2', '-': '.4,-2.8 3,-3', ':': '.6,-4 .8,-3.8;.6,-.4 .8,-.2',
  '?': '.4,-7 2.4,-8.7 4,-6.6 2,-3.8 1.9,-2.2;1.9,-.3 2.1,0',
};
const SLANT = 0.18, GAP = 1.15, SPACE = 3.4;

/** A hand that draws on a canvas. The same seed gives the same marks. `size` is a capital's height in pixels. */
export function makeHand(c: CanvasRenderingContext2D, seed: number) {
  let n = seed * 7919 + 1;
  const jit = (k: number) => {
    n = (n * 48271) % 2147483647;
    return k * (2 * n / 2147483647 - 1);
  };
  // A Catmull-Rom line through the points. The pencil's weight changes along it.
  function line(p: number[][], width: number) {
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, d, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
      if (b[0] === d[0] && b[1] === d[1]) continue;
      c.lineWidth = width * (1 + jit(0.22));
      c.beginPath();
      c.moveTo(b[0], b[1]);
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
      c.stroke();
    }
  }
  return {
    line,
    /** Writes from a foot point. Returns the right end. */
    write(text: string, x: number, y: number, size: number, width = size * 0.075) {
      const k = size / 9;
      let at = x, drift = 0;
      for (const letter of text) {
        if (letter === ' ') { at += SPACE * k; continue; }
        const strokes = GLYPHS[letter].split(';').map(s => s.split(' ').map(p => p.split(',').map(Number)));
        const grow = 1 + jit(0.06);
        drift = drift * 0.7 + jit(0.35);
        let last = [NaN, NaN], put = [0, 0];
        for (const s of strokes) line(s.map(p => {
          // A corner's two points stay one point.
          if (p[0] === last[0] && p[1] === last[1]) return put;
          last = p;
          const py = p[1] * grow + drift + jit(0.16);
          return put = [at + (p[0] * grow - py * SLANT + jit(0.16)) * k, y + py * k];
        }), width);
        at += (Math.max(...strokes.flat().map(p => p[0])) + GAP) * k;
      }
      return at;
    },
    /** A ring by hand: it overshoots its start. */
    ring(x: number, y: number, rx: number, ry: number, width: number) {
      const from = -2 + jit(0.4), lean = jit(0.05);
      line(Array.from({ length: 15 }, (_, i) => {
        const a = from + i * 0.485, r = 1 + 0.012 * (i - 7) / 2 + jit(0.02);
        return [x + rx * r * Math.cos(a + lean), y + ry * r * Math.sin(a)];
      }), width);
    },
    /** A straight stroke, as straight as a hand draws it. */
    rule(x0: number, y0: number, x1: number, y1: number, width: number) {
      const bow = 0.012 * Math.hypot(x1 - x0, y1 - y0);
      line([0, 0.33, 0.67, 1].map(k => [x0 + (x1 - x0) * k + jit(bow) , y0 + (y1 - y0) * k + jit(bow)]), width);
    },
  };
}
