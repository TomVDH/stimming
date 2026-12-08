// The look-back line: the card's figure, from now to the Big Bang.
// A log scale; a dot marks when the object's light left it.
// It takes the kit's mark classes, so the card and article style it.
import { AGE, type Lookback } from '../facts.ts';

const NS = 'http://www.w3.org/2000/svg';
// The line's left end stands for now; on a log scale it is 100,000 years.
const T0 = 1e5;

// Where a time sits on the line, from 0 (now) to 1 (the Big Bang).
export const placeOf = (t: number) => t <= T0 ? 0 : Math.min(1, Math.log10(t / T0) / Math.log10(AGE / T0));

/**
 * The line at a width of 3.2 S px.
 * light: years since the light left, 0 for now, 'all' for every age.
 * ago: the dot's label; null shows none.
 */
export function lookbackMark(light: Lookback, ago: string | null, S: number) {
  const W = Math.round(3.2 * S), Y = 6, H = ago ? 40 : 26, PAD = 7;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'df-look');
  svg.setAttribute('width', String(W + 2 * PAD));
  svg.setAttribute('height', String(H));
  svg.setAttribute('viewBox', `${-PAD} 0 ${W + 2 * PAD} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', ago ? `Light left ${ago}` : light === 'all' ? 'Light from every age' : 'Light from now');
  const add = (tag: string, attrs: Record<string, string | number>, cls?: string, style?: string) => {
    const e = document.createElementNS(NS, tag);
    for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, String(v));
    if (cls) e.setAttribute('class', cls);
    if (style) e.setAttribute('style', style);
    svg.append(e);
    return e;
  };
  const text = (x: number, y: number, s: string, anchor: string, size: number, op: number) => {
    const t = add('text', { x, y, 'text-anchor': anchor }, undefined,
      `fill: currentColor; opacity: ${op}; font: ${size}px var(--slab, "Iosevka Term Slab", ui-monospace, monospace); paint-order: stroke; stroke: oklch(0.05 0.01 275 / 0.8); stroke-width: 2.5px;`);
    t.textContent = s;
  };
  // The hairline, cased, as the constellation chart's lines.
  for (const cls of ['mk-case', 'mk-line']) add('line', { x1: 0, y1: Y, x2: W, y2: Y }, cls);
  // A faint tick at each power of ten, a million years and up.
  for (let t = 1e6; t < AGE; t *= 10) {
    const x = placeOf(t) * W;
    add('line', { x1: x, y1: Y - 2.5, x2: x, y2: Y + 2.5 }, 'mk-line', 'opacity: 0.45');
  }
  add('line', { x1: 0, y1: Y - 4, x2: 0, y2: Y + 4 }, 'mk-line');
  add('line', { x1: W, y1: Y - 4, x2: W, y2: Y + 4 }, 'mk-line');
  text(0, Y + 15, 'now', 'start', 9, 0.6);
  text(W, Y + 15, 'Big Bang', 'end', 9, 0.6);
  if (light === 'all') {
    // The web is everywhere: the whole line takes the object's ink.
    add('line', { x1: 0, y1: Y, x2: W, y2: Y }, undefined, 'stroke: var(--cat-acc, #fff); stroke-width: 2; stroke-linecap: round;');
    return svg;
  }
  const x = placeOf(light) * W;
  add('circle', { cx: x, cy: Y, r: 5.5 }, 'mk-ring');
  add('circle', { cx: x, cy: Y, r: 2.4 }, 'mk-me');
  if (ago) {
    // The label hangs under the dot; near an end it aligns to that end.
    const f = x / W, anchor = f < 0.3 ? 'start' : f > 0.7 ? 'end' : 'middle';
    text(anchor === 'start' ? Math.max(0, x - 6) : anchor === 'end' ? Math.min(W, x + 6) : x, H - 3, `light left ${ago}`, anchor, 10.5, 0.85);
  }
  return svg;
}
