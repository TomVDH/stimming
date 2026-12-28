// Star Chart, a spike: how the burnt card and the burnt article read the page's text.
// Each reads a colour's ink, a face's ascent, an element's opacity and a text node's lines.

export interface TextRow { s: string; x: number; y: number; h: number }

export function makeInk() {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const range = document.createRange();
  const inks = new Map<string, number>(), rises = new Map<string, number>();
  return {
    /** A colour's ink: its light times its alpha. A dark colour leaves none. */
    inkOf(colour: string) {
      let k = inks.get(colour);
      if (k === undefined) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = colour;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
        inks.set(colour, k = Math.max(r, g, b) / 255 * a / 255);
      }
      return k;
    },
    /** A face's ascent, in em: the text's box starts that far above its baseline. */
    riseOf(font: string) {
      let k = rises.get(font);
      if (k === undefined) { probe.font = font; rises.set(font, k = probe.measureText('H').fontBoundingBoxAscent / 100); }
      return k;
    },
    /** An element's opacity with its parents', up to the box. */
    seeThrough(el: Element, box: Element) {
      let k = 1;
      for (let e: Element | null = el; e && e !== box; e = e.parentElement) k *= Number(getComputedStyle(e).opacity);
      return k;
    },
    /** A text node's lines as the page breaks them, from the point (left, top). shown is the text as the page shows it. */
    rowsOf(node: Text, shown: string, left: number, top: number): TextRow[] {
      const words = shown.replace(/\s+/g, ' ').trim().split(' '), rows: TextRow[] = [];
      let last = NaN, n = 0;
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const r = range.getBoundingClientRect();
        // Each word tells which line it stands on.
        if (!(Math.abs(r.top - last) <= 2)) rows.push({ s: '', x: r.left - left, y: r.top - top, h: r.height });
        last = r.top;
        const row = rows[rows.length - 1];
        row.s += (row.s ? ' ' : '') + words[n++];
      }
      return rows;
    },
  };
}
