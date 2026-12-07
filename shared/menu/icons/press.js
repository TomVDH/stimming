// Menu icon: Hydraulic press, a blue press with a can on its bed.
// Hover drives the ram down and folds the can.
// A pointer lower on the tile presses deeper.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '14 9 100 110' };

// The bed top, the ram face at rest, and the can at rest.
const BED = 92;
const FACE = 54;
const CAN = { w: 26, h: 32 };
// The ram's deepest travel: the can folds to a quarter of its height.
const DEEP = 30;

// The can parts, for a crush of height h and width w.
const canBody = (w, h) => ({ x: -w / 2, y: -h, width: w, height: h });
const crease = (w, h, k) => {
  const y = -h * k, n = 4, step = w / n;
  let d = `M${-w / 2} ${y}`;
  for (let i = 1; i <= n; i++) d += `L${-w / 2 + i * step} ${y + (i % 2 ? -2.5 : 2.5)}`;
  return d;
};
const attrsOf = o => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');

export const markup = `<defs>
  <linearGradient id="prs-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="prs-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="prs-paint" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.1 250)"/><stop offset="1" style="stop-color: oklch(0.32 0.08 256)"/></linearGradient>
  <linearGradient id="prs-chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.5 0.01 250)"/><stop offset="0.3" style="stop-color: oklch(0.96 0.003 250)"/><stop offset="0.6" style="stop-color: oklch(0.72 0.01 250)"/><stop offset="1" style="stop-color: oklch(0.42 0.01 250)"/></linearGradient>
  <linearGradient id="prs-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.005 250)"/><stop offset="1" style="stop-color: oklch(0.6 0.01 250)"/></linearGradient>
  <linearGradient id="prs-can" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.6 0.01 250)"/><stop offset="0.35" style="stop-color: oklch(0.97 0.004 250)"/><stop offset="0.65" style="stop-color: oklch(0.78 0.01 250)"/><stop offset="1" style="stop-color: oklch(0.5 0.01 250)"/></linearGradient>
  <clipPath id="prs-clip"><rect class="clip" ${attrsOf(canBody(CAN.w, CAN.h))}/></clipPath>
  <filter id="prs-blur" x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="2.8"/></filter>
</defs>
<ellipse cx="64" cy="118" rx="52" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#prs-blur)"/>
<rect x="24" y="30" width="12" height="64" fill="url(#prs-chrome)"/>
<rect x="92" y="30" width="12" height="64" fill="url(#prs-chrome)"/>
<rect x="16" y="9" width="96" height="22" rx="5" fill="url(#prs-paint)"/>
<rect x="16" y="9" width="96" height="22" rx="5" fill="url(#prs-lit)"/>
<rect x="16" y="9" width="96" height="22" rx="5" fill="none" stroke="url(#prs-rim)" stroke-width="2"/>
<rect class="rod" x="53" y="31" width="22" height="${FACE - 14 - 31}" fill="url(#prs-chrome)"/>
<g class="ram" transform="translate(0 0)">
  <rect x="20" y="${FACE - 14}" width="88" height="14" rx="3" fill="url(#prs-paint)"/>
  <rect x="20" y="${FACE - 14}" width="88" height="14" rx="3" fill="url(#prs-lit)"/>
  <rect x="20" y="${FACE - 14}" width="88" height="14" rx="3" fill="none" stroke="url(#prs-rim)" stroke-width="2"/>
  <rect x="24" y="${FACE - 4}" width="80" height="4" fill="url(#prs-steel)"/>
</g>
<g class="can" transform="translate(64 ${BED})">
  <rect class="body" ${attrsOf(canBody(CAN.w, CAN.h))} fill="url(#prs-can)"/>
  <g clip-path="url(#prs-clip)" class="folds" opacity="0">
    ${[0.3, 0.55, 0.8].map(k => `<path class="fold" d="${crease(CAN.w, CAN.h, k)}" stroke="oklch(0.3 0.01 250)" stroke-opacity="0.55" stroke-width="4" fill="none" stroke-linejoin="round"/>`).join('')}
  </g>
  <rect class="body" ${attrsOf(canBody(CAN.w, CAN.h))} fill="url(#prs-lit)"/>
  <rect class="body" ${attrsOf(canBody(CAN.w, CAN.h))} fill="none" stroke="url(#prs-rim)" stroke-width="2"/>
  <ellipse class="lid" cx="0" cy="${-CAN.h}" rx="${CAN.w / 2}" ry="3.5" fill="oklch(0.84 0.005 250)"/>
</g>
<rect x="14" y="${BED}" width="100" height="27" rx="4" fill="url(#prs-paint)"/>
<rect x="14" y="${BED}" width="100" height="27" rx="4" fill="url(#prs-lit)"/>
<rect x="14" y="${BED}" width="100" height="27" rx="4" fill="none" stroke="url(#prs-rim)" stroke-width="2"/>
<rect x="18" y="${BED}" width="92" height="5" fill="url(#prs-steel)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'press');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const ram = svg.querySelector('.ram'), rod = svg.querySelector('.rod');
  const bodies = svg.querySelectorAll('.can .body, .clip'), lid = svg.querySelector('.lid');
  const folds = svg.querySelector('.folds'), fold = svg.querySelectorAll('.fold');
  const f = n => +n.toFixed(2);
  const st = { depth: 0, goal: 0, live: false, on: false, last: 0 };
  const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

  const paint = () => {
    const face = FACE + st.depth * DEEP;
    ram.setAttribute('transform', `translate(0 ${f(face - FACE)})`);
    rod.setAttribute('height', f(face - 14 - 31));
    // The can keeps its wall: as it shortens it bulges and folds.
    const h = Math.min(CAN.h, BED - face), crush = 1 - h / CAN.h;
    const w = CAN.w * (1 + 0.35 * crush);
    const box = canBody(w, h);
    for (const b of bodies) for (const k in box) b.setAttribute(k, f(box[k]));
    lid.setAttribute('cy', f(-h));
    lid.setAttribute('rx', f(w / 2));
    folds.setAttribute('opacity', f(Math.min(1, crush * 2.5)));
    [0.3, 0.55, 0.8].forEach((k, i) => fold[i].setAttribute('d', crease(w, h, k)));
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = Math.min(0.05, now - (st.last || now));
    st.last = now;
    // The ram is slow and heavy going down, quicker going home.
    st.depth = ease(st.depth, st.live ? st.goal : 0, st.live ? 2 : 3.5, dt);
    paint();
    // The clock stops once the ram is home.
    if (!st.live && st.depth < 0.002) {
      st.depth = 0;
      paint();
      gsap.ticker.remove(tick);
      st.on = false;
    }
  };
  // A pointer low on the tile presses deeper.
  const aim = p => { st.goal = p ? 0.35 + 0.65 * Math.max(0, Math.min(1, (p[1] - 30) / 60)) : 0.8; };
  return {
    enter(p) {
      st.live = true;
      aim(p);
      if (st.on) return;
      st.on = true;
      st.last = 0;
      gsap.ticker.add(tick);
    },
    move: aim,
    leave() { st.live = false; },
  };
}
