// Star Chart, a spike: the whole card burnt into the picture (Tom, 2026-12-28).
// The page lays the card out and keeps it unseen; this file paints that layout on one strip.
// shared/burnin.ts makes the strip; the renderer's burn-in pass puts it in the picture.
import { drawnStrip, titlePlace, type StripPart, type TitlePlace, type TitleStrip } from '../../shared/burnin.js';

export interface BurntCard { strip: TitleStrip | null; place?: TitlePlace; light: number; typed: number; soft: number }

const OFF: BurntCard = { strip: null, light: 0, typed: 9, soft: 1 };
// The card burns on from its top line to its last in this many seconds; a line fades in SOFT of that.
// The Dev rows Burn-on time and Burn-on edge give other values.
const SECS = 1.5, SOFT = 0.14;
// The last line starts this far into the burn-on.
const LAST = 0.82;

export function makeBurntCard(G: typeof import('three/webgpu'), stage: HTMLElement) {
  let strip: TitleStrip | null = null, laid = '', seen: Element | null = null, from = 0, again = false, failed: Element | null = null;
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const range = document.createRange();
  const inks = new Map<string, number>(), rises = new Map<string, number>();
  // A colour's ink: its light times its alpha. A dark casing leaves none.
  const inkOf = (colour: string) => {
    let k = inks.get(colour);
    if (k === undefined) {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = colour;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
      inks.set(colour, k = Math.max(r, g, b) / 255 * a / 255);
    }
    return k;
  };
  // A face's ascent, in em: the text's box starts that far above its baseline.
  const riseOf = (font: string) => {
    let k = rises.get(font);
    if (k === undefined) { probe.font = font; rises.set(font, k = probe.measureText('H').fontBoundingBoxAscent / 100); }
    return k;
  };
  // An element's opacity with its parents', up to the card.
  const seeThrough = (el: Element, box: Element) => {
    let k = 1;
    for (let e: Element | null = el; e && e !== box; e = e.parentElement) k *= Number(getComputedStyle(e).opacity);
    return k;
  };
  const drop = () => { strip?.map.dispose(); strip = null; laid = ''; };

  // The card's parts in the card's own pixels: each line of text, each chart, each keycap.
  function partsOf(box: HTMLElement, at: DOMRect): StripPart[] | null {
    const parts: StripPart[] = [];
    const turn = (y: number) => LAST * Math.min(1, Math.max(0, y / at.height));
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('svg')) continue;
      const css = getComputedStyle(el), px = parseFloat(css.fontSize);
      const font = `${css.fontStyle} ${css.fontWeight} ${px}px ${css.fontFamily}`;
      // A face that still loads would paint in the wrong letters.
      if (!document.fonts.check(font, node.data)) return null;
      const alpha = inkOf(css.color) * seeThrough(el, box);
      if (alpha <= 0.01) continue;
      const rise = riseOf(`${css.fontStyle} ${css.fontWeight} 100px ${css.fontFamily}`);
      // The first letter of a kind or a label is a capital, as the page shows it.
      const capital = el.matches('.c-type, .c-gl') && node === el.firstChild;
      const shown = css.textTransform === 'uppercase' ? node.data.toUpperCase() : capital ? node.data.replace(/\S/, ch => ch.toUpperCase()) : node.data;
      const text = shown.replace(/\s+/g, ' ');
      // The page breaks the lines; each word tells which line it stands on.
      const words = text.trim().split(' '), rows: { s: string; x: number; y: number; h: number }[] = [];
      let last = NaN, n = 0;
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const r = range.getBoundingClientRect();
        if (!(Math.abs(r.top - last) <= 2)) rows.push({ s: '', x: r.left - at.left, y: r.top - at.top, h: r.height });
        last = r.top;
        const row = rows[rows.length - 1];
        row.s += (row.s ? ' ' : '') + words[n++];
      }
      const track = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
      for (const { s, x, y, h } of rows) {
        parts.push({
          turn: turn(y), box: [x - 4, y - 3, at.width - x + 8, h + 6],
          paint(c) { c.font = font; c.letterSpacing = track; c.globalAlpha = alpha; c.fillText(s, x, y + rise * px); },
        });
      }
    }
    // The charts: their lines and discs, in the chart's own scale. The keycap: its frame.
    for (const svg of box.querySelectorAll<SVGSVGElement>('svg')) {
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      if (!r.width || !vb.width) continue;
      const k = r.width / vb.width, x0 = r.left - at.left - vb.x * k, y0 = r.top - at.top - vb.y * k, veil = seeThrough(svg, box);
      const shapes = [...svg.querySelectorAll<SVGGeometryElement>('line, circle')].map(g => {
        const css = getComputedStyle(g), n = (a: string) => Number(g.getAttribute(a));
        return { line: g.tagName === 'line' ? [n('x1'), n('y1'), n('x2'), n('y2')] : null, disc: g.tagName === 'circle' ? [n('cx'), n('cy'), n('r')] : null,
          fill: css.fill === 'none' ? 0 : inkOf(css.fill), stroke: css.stroke === 'none' ? 0 : inkOf(css.stroke), wide: parseFloat(css.strokeWidth) || 1, see: Number(css.opacity) * veil };
      });
      // The size chart cuts its discs at its own edge.
      const cut = getComputedStyle(svg).overflow === 'hidden';
      parts.push({
        turn: turn(r.top - at.top), box: [r.left - at.left - 6, r.top - at.top - 6, r.width + 12, r.height + 12],
        paint(c) {
          if (cut) { c.beginPath(); c.rect(r.left - at.left, r.top - at.top, r.width, r.height); c.clip(); }
          c.translate(x0, y0);
          c.scale(k, k);
          c.lineCap = 'round';
          for (const { line, disc, fill, stroke, wide, see } of shapes) {
            c.beginPath();
            if (line) { c.moveTo(line[0], line[1]); c.lineTo(line[2], line[3]); }
            else if (disc) c.arc(disc[0], disc[1], disc[2], 0, 2 * Math.PI);
            if (fill > 0.01 && disc) { c.globalAlpha = fill * see; c.fill(); }
            if (stroke > 0.01) { c.globalAlpha = stroke * see; c.lineWidth = wide; c.stroke(); }
          }
        },
      });
    }
    for (const key of box.querySelectorAll<HTMLElement>('kbd')) {
      const r = key.getBoundingClientRect(), css = getComputedStyle(key), wide = parseFloat(css.borderTopWidth), alpha = inkOf(css.borderTopColor) * seeThrough(key, box);
      if (!wide || alpha <= 0.01) continue;
      parts.push({
        turn: turn(r.top - at.top), box: [r.left - at.left - 3, r.top - at.top - 3, r.width + 6, r.height + 6],
        paint(c) { c.globalAlpha = alpha; c.lineWidth = wide; c.beginPath(); c.roundRect(r.left - at.left + wide / 2, r.top - at.top + wide / 2, r.width - wide, r.height - wide, parseFloat(css.borderRadius) || 0); c.stroke(); },
      });
    }
    // The blue boxes go on from the top down, so a later line's box never covers an earlier one's letters.
    return parts.sort((a, b) => a.turn - b.turn);
  }

  return {
    /** Starts the burn-on again at the next frame. */
    replay() { again = true; },
    /** The card's strip, place, light and burn-on for this frame. still shows it whole at once. */
    read(canvas: HTMLElement, now: number, still: boolean, secs = SECS, soft = SOFT): BurntCard {
      const box = stage.querySelector<HTMLElement>('.cat-card--intro');
      // The veil dims and blurs the canvas: the page's card stays above it.
      if (!box || box === failed || stage.querySelector('.cat-veil.is-on')) {
        box?.classList.remove('is-burnt-all');
        if (!box) { drop(); seen = null; }
        return OFF;
      }
      // The class stills the page's own flash and wipes, so the layout reads the same in every frame.
      box.classList.add('is-burnt-all');
      if (box !== seen) { seen = box; from = now; drop(); }
      if (again) { again = false; from = now; }
      const at = box.getBoundingClientRect(), frame = canvas.getBoundingClientRect();
      const lay = `${Math.round(at.width)}|${Math.round(at.height)}|${Math.round(frame.height)}`;
      if (lay !== laid || !strip) {
        // A layout this file cannot read leaves the page's own card on show.
        let parts: StripPart[] | null = null;
        try { parts = partsOf(box, at); } catch { failed = box; box.classList.remove('is-burnt-all'); return OFF; }
        if (!parts) return OFF;
        strip?.map.dispose();
        laid = lay;
        // One strip pixel for each pixel of the picture, within reason.
        strip = drawnStrip(G, at.width, at.height, parts, { scale: Math.min(3, Math.max(1, (canvas as HTMLCanvasElement).height / frame.height || 2)), glow: 5 });
      }
      const place = titlePlace(strip, 1 / frame.height, 2 * (at.left - frame.left) / frame.width - 1, 1 - 2 * (at.top - frame.top) / frame.height, frame.width / frame.height);
      return { strip, place, light: Number(getComputedStyle(box).opacity), typed: still ? 9 : (now - from) / 1000 / Math.max(0.05, secs), soft };
    },
    dispose() { drop(); seen = null; },
  };
}
