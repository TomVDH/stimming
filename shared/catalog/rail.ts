// Catalog kit: the zoom rail, ported from Star Chart's.
// A dashed left half for the close views, a pip at the full view, a plain right half for the pull back. No words.
// It shows while the zoom moves and leaves 1.4 s after it stops.
// A tap on the line glides the zoom there.

const RM = matchMedia('(prefers-reduced-motion: reduce)');

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  return el;
}

export interface RailOptions {
  frame: HTMLElement;
  // The zoom at the pip.
  mid: number;
  max: number;
  // The smaller magnet marks on the close half.
  notches?: number[];
  // Names a zoom for screen readers.
  text: (z: number) => string;
  cover: () => { top: number; bottom: number };
  onPick: (z: number) => void;
}

export function makeRail(o: RailOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('rail.css', import.meta.url).href;
  document.head.append(link);

  // The pip sits at the middle: each half holds its own stretch of the zoom.
  const at = (z: number) => z <= o.mid ? 0.5 * z / o.mid : 0.5 + 0.5 * (z - o.mid) / (o.max - o.mid);
  const zAt = (p: number) => p <= 0.5 ? 2 * p * o.mid : o.mid + (2 * p - 1) * (o.max - o.mid);

  const el = h('div', 'cat-rail');
  el.hidden = true;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', 'Zoom');
  el.setAttribute('aria-valuemin', '0');
  el.setAttribute('aria-valuemax', String(o.max));
  const mark = h('i', 'cat-rail-mark');
  el.append(h('i', 'cat-rail-near'), h('i', 'cat-rail-far'), h('i', 'cat-rail-pip'));
  for (const z of o.notches ?? []) {
    const n = h('i', 'cat-rail-notch');
    n.style.left = `${at(z) * 100}%`;
    el.append(n);
  }
  el.append(mark);
  el.addEventListener('click', e => {
    const r = el.getBoundingClientRect();
    o.onPick(zAt(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))));
  });
  o.frame.append(el);

  let timer: ReturnType<typeof setTimeout> | undefined, held = false;
  function hide() {
    clearTimeout(timer);
    if (el.hidden) return;
    el.classList.add('is-leaving');
    timer = setTimeout(() => { el.hidden = true; el.classList.remove('is-leaving'); }, RM.matches ? 0 : 100);
  }
  const later = () => {
    clearTimeout(timer);
    if (!held) timer = setTimeout(hide, 1400);
  };
  // The pointer on the rail keeps it.
  el.addEventListener('pointerenter', () => { held = true; clearTimeout(timer); });
  el.addEventListener('pointerleave', () => { held = false; later(); });
  return {
    // The mark stands at z; screen readers hear where the zoom is going.
    show(z: number, to: number) {
      el.style.setProperty('--foot', `${o.cover().bottom}px`);
      mark.style.left = `${at(z) * 100}%`;
      el.setAttribute('aria-valuenow', to.toFixed(2));
      el.setAttribute('aria-valuetext', o.text(to));
      el.classList.remove('is-leaving');
      el.hidden = false;
      later();
    },
    hide,
  };
}

export type Rail = ReturnType<typeof makeRail>;
