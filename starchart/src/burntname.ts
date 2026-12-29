// Star Chart: the card's name, burnt into the picture (Tom, 2026-12-28).
// The page's name keeps its place and its flash; this file reads that place each frame.
// shared/burnin.ts draws the letters; the renderer's burn-in pass puts them in the picture.
import { titlePlace, titleStrip, type TitlePlace, type TitleStrip } from '../../shared/burnin.js';

export interface BurntName { strip: TitleStrip | null; place?: TitlePlace; light: number }

// The strip's baseline stands this far under its em top, in em: shared/burnin.ts.
const BASE = 0.8;
const OFF: BurntName = { strip: null, light: 0 };

export function makeBurntName(G: typeof import('three/webgpu'), stage: HTMLElement) {
  let strip: TitleStrip | null = null, said = '', laid = '', lines: string[] = [], rise = BASE;
  const probe = document.createElement('canvas').getContext('2d')!;
  const range = document.createRange();
  // The name's lines, as the page breaks them.
  const linesOf = (text: Text) => {
    const out: string[] = [];
    let top = NaN, from = 0;
    for (const word of text.data.matchAll(/\S+/g)) {
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      const y = range.getBoundingClientRect().top;
      if (Math.abs(y - top) > 2) { out.push(text.data.slice(from, word.index).trim()); from = word.index; }
      top = y;
    }
    out.push(text.data.slice(from).trim());
    return out.filter(Boolean);
  };
  const drop = () => { strip?.map.dispose(); strip = null; said = laid = ''; };
  return {
    /** The name's strip, place and light for this frame. canvas is the picture's element. */
    read(canvas: HTMLElement): BurntName {
      const box = stage.querySelector<HTMLElement>('.cat-card--intro');
      const name = box?.querySelector<HTMLElement>('.c-name');
      const text = name?.lastChild?.nodeType === 3 ? name.lastChild as Text : name?.lastElementChild?.firstChild as Text | null | undefined;
      // The veil dims and blurs the canvas: the page's name stays above it.
      if (!box || !name || text?.nodeType !== 3 || stage.querySelector('.cat-veil.is-on')) {
        box?.classList.remove('is-burnt');
        if (!box) drop();
        return OFF;
      }
      const css = getComputedStyle(name), px = parseFloat(css.fontSize);
      // The page breaks the lines again when the name's size or width changes.
      const lay = `${text.data}|${px}|${name.clientWidth}`;
      if (lay !== laid) {
        laid = lay;
        lines = linesOf(text).map(l => l.toUpperCase());
        probe.font = `${css.fontWeight} 100px ${css.fontFamily}`;
        rise = probe.measureText('H').fontBoundingBoxAscent / 100;
      }
      const key = lines.join('\n');
      if (key !== said) {
        strip?.map.dispose();
        said = key;
        strip = titleStrip(G, lines, { face: css.fontFamily, weight: Number(css.fontWeight) || 800, lead: parseFloat(css.lineHeight) / px || 1.05, w: 2048, h: 512, pad: 64 });
      }
      // The page's name hides only when the burnt name can stand in for it.
      box.classList.toggle('is-burnt', !!strip?.px);
      if (!strip?.px || name.classList.contains('is-shut') || name.classList.contains('is-flash')) return { strip, light: 0 };
      range.setStart(text, 0);
      range.setEnd(text, Math.max(1, text.data.search(/\s|$/)));
      const first = range.getBoundingClientRect(), frame = canvas.getBoundingClientRect();
      // The text's box starts one ascent above the baseline; the strip's em starts BASE above it.
      const top = first.top + (rise - BASE) * px;
      const place = titlePlace(strip, px / frame.height, 2 * (first.left - frame.left) / frame.width - 1, 1 - 2 * (top - frame.top) / frame.height, frame.width / frame.height);
      return { strip, place, light: Number(getComputedStyle(box).opacity) };
    },
    dispose: drop,
  };
}
