// Star catalog: the star card. It shows when the zoom settles on the full star.
// Three styles (Tom, 2026-11-24); Dev picks one.
// intro: the name flashes in a white box and opens, as the intro's title does;
// the type and the facts wipe on behind a white bar, a line at a time.
// stamp: the name sits in a white box with a hard offset shadow.
// caption: Frietkot's typed camcorder caption.
// It stands in the view's open sky (Tom, 2026-11-24): setView names the view.

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// The card holds this long after its last line, in ms.
const HOLD = 6000;
// One film frame at the menu's 30 fps, in ms.
const FRAME = 1000 / 30;
// The i hint comes on this long after the card's last line, in ms.
const TIP_AFTER = 700;
export const CARD_STYLES = [['intro', 'Intro'], ['stamp', 'Stamp'], ['caption', 'Caption']];
// The card keeps three facts; the article holds them all (Tom, 2026-11-25).
const CARD_ROWS = new Set(['mass', 'radius', 'distance']);

const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * Builds the star card on the stage.
 * @param {{ stage: HTMLElement }} o
 */
export function makeCard(o) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('card.css', import.meta.url).href;
  document.head.append(link);

  let box = null, view = 'full';
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function stop() { for (const t of timers) clearTimeout(t); timers.clear(); }
  // Removes the card at once.
  function clear() { stop(); box?.remove(); box = null; }
  // Fades the card out, as when the view leaves the full star.
  function fade() {
    if (!box) return;
    stop();
    const el = box;
    el.classList.add('out');
    later(() => { if (box === el) clear(); }, 1400);
  }

  // The intro and stamp parts: the name, the type, the formal name, then label and value rows.
  function build(c) {
    const name = h('p', 'c-name', c.name);
    // The kind and the spectral class, parted by the bar's slash.
    const type = h('p', 'c-type', c.type);
    if (c.spec) type.append(h('i', null, '/'), c.spec);
    const latin = c.latin ? h('p', 'c-latin', c.latin) : null;
    const rows = c.rows.map(([k, v]) => {
      const r = h('p', 'c-row');
      r.append(h('span', 'c-k', k), h('span', 'c-v', v));
      return r;
    });
    const facts = h('div', 'c-facts');
    facts.append(...rows);
    box.append(...[name, type, latin, facts].filter(Boolean));
    return { name, lines: [type, latin, ...rows].filter(Boolean) };
  }

  // Intro: the name flashes white, then opens; each line wipes on behind a bar.
  function intro({ name, lines }) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-flash'); }, 0);
    later(() => name.classList.remove('is-flash'), 7 * FRAME);
    let at = 11 * FRAME;
    for (const el of lines) {
      later(() => { el.classList.remove('is-shut'); el.classList.add('is-wipe'); }, at);
      later(() => el.classList.remove('is-wipe'), at + 3 * FRAME);
      at += 3 * FRAME;
    }
    later(fade, at + HOLD);
    return at;
  }
  // Stamp: the box lands in three frames, then the lines come on.
  function stamp({ name, lines }) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-land'); }, 0);
    let at = 6 * FRAME;
    for (const el of lines) { later(() => el.classList.remove('is-shut'), at); at += 2 * FRAME; }
    later(fade, at + HOLD);
    return at;
  }
  // The caption's lines: the name, the type and formal name, then rows padded so values line up.
  const captionLines = c => [
    [c.name, 'e1'], ...[c.type, c.latin].filter(Boolean).map(t => [t, 'e2']),
    ...c.rows.map(([k, v]) => [`${k.padEnd(11)}${v}`, 'e2 e3']),
  ];
  // Caption: each line types on in the monospace face, the name slowly and the facts fast.
  // done runs when the last line has typed on.
  function caption(c, done) {
    const cl = captionLines(c), text = cl.map(([t]) => t);
    const lines = cl.map(([, cls]) => box.appendChild(h('p', cls)));
    const cur = h('span', 'cur', '█');
    let li = 0, ci = 0;
    const type = () => {
      lines[li].textContent = text[li].slice(0, ++ci);
      lines[li].append(cur);
      if (ci < text[li].length) return later(type, li === 0 ? 40 + Math.random() * 30 : 14 + Math.random() * 10);
      if (++li < lines.length) { ci = 0; return later(type, li === 1 ? 260 : 90); }
      later(() => cur.remove(), 1600);
      later(done, TIP_AFTER);
      later(fade, HOLD);
    };
    type();
  }

  // Our Sun beside the object at their true ratio, above the card (Tom, 2026-11-24).
  // k is the object's radius in R☉; a black hole gives its horizon's.
  // The Sun always stands at the left and counts as 1 (Tom, 2026-11-25).
  // The larger is H/2 tall at most; past that the smaller keeps 4 px of radius,
  // and the larger shows only the arc of its edge, as wide as the box allows (Tom, 2026-11-24).
  function sizeMark({ k }) {
    const W = 150, H = 52, MID = H / 2, GAP = 8, BIG = H / 2 - 2, SMALL = 4;
    const sunBig = k < 1;
    const ratio = sunBig ? 1 / k : k;
    const fits = SMALL * ratio <= BIG;
    const rBig = fits ? BIG : SMALL * ratio, rSmall = fits ? Math.max(BIG / ratio, 1.5) : SMALL;
    const el = h('div', 'c-sun');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const circle = (cx, r, cls) => {
      const c = document.createElementNS(NS, 'circle');
      Object.entries({ cx, cy: MID, r }).forEach(([a, v]) => c.setAttribute(a, v));
      c.setAttribute('class', cls);
      svg.append(c);
    };
    let w;
    if (!sunBig) {
      // A small Sun at the left, the larger object to its right.
      const sx = rSmall + 1, limb = sx + rSmall + GAP;
      w = fits ? Math.ceil(limb + 2 * rBig + 1) : W;
      circle(sx, rSmall, 'c-sun-sol');
      circle(limb + rBig, rBig, 'c-sun-obj' + (fits ? '' : ' is-arc'));
    } else {
      // A large Sun at the left, or the arc of its right edge; the object to its right.
      // A Sun too large to fit shows its right edge in BIG px.
      const edge = fits ? 2 * rBig + 1 : Math.min(2 * rBig, BIG);
      circle(edge - rBig, rBig, 'c-sun-sol');
      circle(edge + GAP + rSmall, rSmall, 'c-sun-obj');
      w = Math.ceil(edge + GAP + 2 * rSmall + 1);
    }
    svg.setAttribute('width', w); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
    el.append(svg, h('span', 'c-sun-k', `☉ 1 : ${fmtRatio(k)}`));
    return el;
  }
  // A ratio: two figures from 0.01 to 10, whole to 100,000, else powers of ten.
  const SUP = n => String(n).replace(/-/, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const fmtRatio = r => {
    if (r >= 0.01 && r < 10) return String(+r.toPrecision(2));
    if (r >= 10 && r < 1e5) return Math.round(r).toLocaleString('en');
    const e = Math.floor(Math.log10(r));
    return `${(r / 10 ** e).toFixed(1)} × 10${SUP(e)}`;
  };

  return {
    /**
     * @param {{ name: string, type: string, latin: string | null, rows: [string, string][] }} c
     * @param {string} style One of CARD_STYLES.
     * @param {{ k: number } | null} sun The object's radius in R☉ beside our Sun, or null on the Sun.
     * @param {boolean} again The i key opened it: the hint says press i again.
     */
    show(c, style = 'intro', sun = null, again = false) {
      const spec = c.rows.find(([k]) => k === 'spectral class')?.[1] ?? null;
      c = { ...c, spec, rows: c.rows.filter(([k]) => CARD_ROWS.has(k)) };
      clear();
      box = h('div', `sl-card sl-card--${style}`);
      // The card takes the bar's star colour, as the article does.
      const ui = (o.stage.closest('.stim-frame') || o.stage.parentElement)?.querySelector('.sg-ui');
      const ink = ui?.style.getPropertyValue('--sc-acc').trim();
      if (ink) box.style.setProperty('--sc-acc', ink);
      box.dataset.view = view;
      box.setAttribute('aria-hidden', 'true');
      o.stage.append(box);
      // The Sun's outline appears a beat after the card starts.
      if (sun) {
        const mark = sizeMark(sun);
        box.append(mark);
        if (!RM.matches) { mark.classList.add('is-shut'); later(() => mark.classList.remove('is-shut'), 300); }
      }
      // The i key's hint stands under the facts on every card (Tom, 2026-11-24).
      // It comes on a little after the card's last line.
      const tip = h('p', 'c-hint');
      tip.append(h('kbd', null, 'I'), again ? 'again for the article' : 'for the article');
      const open = () => tip.classList.remove('is-shut');
      if (style === 'caption') {
        if (RM.matches) { for (const [t, cls] of captionLines(c)) box.append(h('p', cls, t)); later(fade, HOLD); }
        else caption(c, open);
        box.append(tip);
      } else {
        const parts = build(c);
        box.append(tip);
        if (RM.matches) later(fade, HOLD);
        else { const end = style === 'stamp' ? stamp(parts) : intro(parts); later(open, end + TIP_AFTER); }
      }
      if (!RM.matches) tip.classList.add('is-shut');
    },
    fade,
    clear,
    /** Names the view, so the card stands in its open sky: long, wide, full or far. */
    setView(v) { view = v; if (box) box.dataset.view = v; },
    /** True while the card stands on the stage, before it fades. */
    isOpen: () => !!box && !box.classList.contains('out'),
  };
}
