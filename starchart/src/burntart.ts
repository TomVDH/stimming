// Star Chart, a spike: the article's text burnt into the picture (Tom, 2026-12-28).
// The page lays the article out and keeps its text unseen; this file paints the part in view on one strip.
// The page's own reveal plays in the strip: a shut part is not painted, a wipe's bar is.
// Photos and the source link stay page parts.
import { makeInk } from './burntink.ts';
import { drawnStrip, titlePlace, type StripPart, type TitlePlace, type TitleStrip } from '../../shared/burnin.js';

export interface BurntArt { strip: TitleStrip | null; place?: TitlePlace; light: number }

const OFF: BurntArt = { strip: null, light: 0 };
// A background with this much ink is a bar: its text is cut out of it.
const BAR = 0.3;

// One painted thing, in the scrolled text's own pixels; held is in the article's pixels and does not scroll.
interface Item { y: number; h: number; held: boolean; paint(c: CanvasRenderingContext2D, alpha: number): void }

export function makeBurntArt(G: typeof import('three/webgpu'), stage: HTMLElement) {
  const { inkOf, riseOf, seeThrough, rowsOf } = makeInk();
  let strip: TitleStrip | null = null, items: Item[] | null = null, read = '', laid = '', failed: Element | null = null;
  const drop = () => { strip?.map.dispose(); strip = null; items = null; read = laid = ''; };
  // The page hides what this file paints: by visibility, or by a clear text fill.
  const unseen = (css: CSSStyleDeclaration) => css.visibility === 'hidden' || inkOf(css.webkitTextFillColor) <= 0.01;

  // Every bar, line of text and keycap of the article.
  function itemsOf(root: HTMLElement, body: HTMLElement): Item[] | null {
    const out: Item[] = [], bars = new Set<Element>();
    const b = body.getBoundingClientRect(), a = root.getBoundingClientRect();
    // A part in the scrolled text takes the text's origin; the close line takes the article's.
    const from = (el: Element) => body.contains(el) ? { held: false, left: b.left, top: b.top - body.scrollTop } : { held: true, left: a.left, top: a.top };
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      const css = getComputedStyle(el);
      if (!unseen(css) || el.closest('.is-shut')) continue;
      const fill = inkOf(css.backgroundColor) * seeThrough(el, root);
      if (fill < BAR) continue;
      bars.add(el);
      const { held, left, top } = from(el);
      for (const r of el.getClientRects()) {
        const x = r.left - left, y = r.top - top, w = r.width, h = r.height;
        out.push({ y, h, held, paint(c, k) { c.globalAlpha = fill * k; c.fillRect(x, y, w, h); } });
      }
    }
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('svg, .is-shut')) continue;
      const css = getComputedStyle(el);
      if (!unseen(css)) continue;
      const px = parseFloat(css.fontSize), font = `${css.fontStyle} ${css.fontWeight} ${px}px ${css.fontFamily}`;
      // A face that still loads would paint in the wrong letters.
      if (!document.fonts.check(font, node.data)) return null;
      // Text on a bar is cut out of it.
      let cut = false;
      for (let e: Element | null = el; e && e !== root && !cut; e = e.parentElement) cut = bars.has(e);
      const alpha = cut ? 1 : inkOf(css.color) * seeThrough(el, root);
      if (alpha <= 0.01) continue;
      const rise = riseOf(`${css.fontStyle} ${css.fontWeight} 100px ${css.fontFamily}`);
      const first = getComputedStyle(el, '::first-letter').textTransform === 'uppercase' && node === el.firstChild;
      const shown = css.textTransform === 'uppercase' ? node.data.toUpperCase() : first ? node.data.replace(/\S/, ch => ch.toUpperCase()) : node.data;
      const track = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
      const { held, left, top } = from(el);
      for (const { s, x, y, h } of rowsOf(node, shown, left, top)) {
        out.push({ y, h, held, paint(c, k) {
          c.font = font; c.letterSpacing = track; c.globalAlpha = cut ? 1 : alpha * k;
          if (cut) c.globalCompositeOperation = 'destination-out';
          c.fillText(s, x, y + rise * px);
        } });
      }
    }
    for (const key of root.querySelectorAll<HTMLElement>('kbd')) {
      const css = getComputedStyle(key), wide = parseFloat(css.borderTopWidth), alpha = inkOf(css.color) * seeThrough(key, root);
      if (!wide || alpha <= 0.01 || !unseen(css) || key.closest('.is-shut')) continue;
      const r = key.getBoundingClientRect(), { held, left, top } = from(key), x = r.left - left, y = r.top - top, round = parseFloat(css.borderRadius) || 0;
      out.push({ y, h: r.height, held, paint(c, k) { c.globalAlpha = alpha * k; c.lineWidth = wide; c.beginPath(); c.roundRect(x + wide / 2, y + wide / 2, r.width - wide, r.height - wide, round); c.stroke(); } });
    }
    return out;
  }

  return {
    /** The article's strip, place and light for this frame. */
    read(canvas: HTMLElement): BurntArt {
      const root = stage.querySelector<HTMLElement>('.cat-art'), body = root?.querySelector<HTMLElement>('.a-body');
      if (!root || !body || root === failed) {
        if (!root) drop();
        return OFF;
      }
      root.classList.add('is-burnt-all');
      const at = root.getBoundingClientRect(), frame = canvas.getBoundingClientRect();
      if (!at.width || !at.height) return OFF;
      // The text is read again when its layout or its reveal changes.
      const key = `${Math.round(at.width)}|${body.scrollHeight}|${root.querySelectorAll('.is-shut').length}|${root.querySelectorAll('.is-wipe, .is-flash').length}`;
      if (key !== read || !items) {
        // A layout this file cannot read leaves the page's own article on show.
        let next: Item[] | null = null;
        try { next = itemsOf(root, body); } catch { failed = root; root.classList.remove('is-burnt-all'); drop(); return OFF; }
        if (!next) return OFF;
        items = next; read = key; laid = '';
      }
      const b = body.getBoundingClientRect(), top = body.scrollTop, tall = body.clientHeight;
      const css = getComputedStyle(body), fadeTop = parseFloat(css.getPropertyValue('--fade-top')) || 0, fadeEnd = parseFloat(css.getPropertyValue('--fade-end')) || 0;
      const lay = `${read}|${Math.round(top)}|${Math.round(at.height)}|${Math.round(frame.height)}|${fadeTop}|${fadeEnd}`;
      if (lay !== laid || !strip) {
        const bx = b.left - at.left, by = b.top - at.top, parts: StripPart[] = [];
        for (const it of items) {
          if (it.held) { parts.push({ turn: 0, box: [0, it.y - 3, at.width, it.h + 6], paint: c => it.paint(c, 1) }); continue; }
          const y = it.y - top;
          if (y + it.h < 0 || y > tall) continue;
          // The text fades at its top and foot where more text lies, as the page's mask does.
          const mid = y + it.h / 2, k = Math.min(1, fadeTop ? Math.max(0, mid / fadeTop) : 1, fadeEnd ? Math.max(0, (tall - mid) / fadeEnd) : 1);
          if (k <= 0.01) continue;
          parts.push({ turn: 0, box: [0, by + y - 3, at.width, it.h + 6], paint(c) {
            c.beginPath(); c.rect(bx - 8, by, b.width + 16, tall); c.clip();
            c.translate(bx, by - top);
            it.paint(c, k);
          } });
        }
        strip?.map.dispose();
        laid = lay;
        // One strip pixel for each pixel of the picture, within reason.
        strip = drawnStrip(G, at.width, at.height, parts, { scale: Math.min(3, Math.max(1, (canvas as HTMLCanvasElement).height / frame.height || 2)), glow: 5 });
      }
      const place = titlePlace(strip, 1 / frame.height, 2 * (at.left - frame.left) / frame.width - 1, 1 - 2 * (at.top - frame.top) / frame.height, frame.width / frame.height);
      return { strip, place, light: seeThrough(root, stage) };
    },
    dispose() { drop(); stage.querySelector('.cat-art.is-burnt-all')?.classList.remove('is-burnt-all'); },
  };
}
