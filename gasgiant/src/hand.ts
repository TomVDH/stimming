// Handwriting on a canvas: words in a pen's font, and rings and lines drawn in code.

// The three faces of the old papers. They load with the briefing.
export const FACES = { 1957: '"La Belle Aurore"', later: '"Nothing You Could Do"', data: '"Workbench"' };
const FILES: [string, string][] = [['La Belle Aurore', 'LaBelleAurore'], ['Nothing You Could Do', 'NothingYouCouldDo'], ['Workbench', 'Workbench']];
let loading: Promise<unknown> | null = null;
/** Loads the faces once. A face that fails leaves the device's own. */
export const loadFaces = () => loading ??= Promise.all(FILES.map(([name, file]) =>
  new FontFace(name, `url(${new URL(`fonts/${file}.woff2`, document.baseURI)})`).load().then(face => document.fonts.add(face), () => {})));

/** A hand that draws on a canvas. The same seed gives the same marks. `size` is a capital's height in pixels. */
export function makeHand(c: CanvasRenderingContext2D, seed: number, face = FACES.later) {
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
    /** Writes from a foot point, in the stroke's colour. Returns the right end. */
    write(text: string, x: number, y: number, size: number) {
      let at = x;
      c.save();
      c.fillStyle = c.strokeStyle;
      c.font = `${size * 1.3}px ${face}, cursive`;
      c.lineWidth = size * 0.03;
      const space = c.measureText(' ').width * 0.7;
      // Each word leaves the line a little.
      for (const word of text.split(' ')) {
        c.setTransform(1, jit(0.018), 0, 1, at, y + jit(size * 0.05));
        c.fillText(word, 0, 0);
        c.strokeText(word, 0, 0);
        at += c.measureText(word).width + space * (1 + jit(0.25));
      }
      c.restore();
      return at - space;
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
