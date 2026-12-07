// Menu icon: Boomerang, a shaded wooden one with red tips.
// Hover throws it: it spins round a small loop and comes home.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '8 24 112 82' };

const BODY = 'M-56 14C-34 -8 -20 -34 0 -34C20 -34 34 -8 56 14C64 23 54 36 44 29C24 15 12 -5 0 -5C-12 -5 -24 15 -44 29C-54 36 -64 23 -56 14Z';
// Where the boomerang rests, and its slant.
const HOME = { x: 58, y: 60, turn: -24 };

// The paint of one tip: a red end and a cream band; the left tip mirrors it.
const tip = '<path d="M15 32L53 -14L91 18L53 64Z" fill="url(#boom-red)"/><path d="M13 31L51 -15" stroke="oklch(0.95 0.04 85)" stroke-width="6"/>';

export const markup = `<defs>
  <linearGradient id="boom-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="boom-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="boom-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.85 0.1 76)"/><stop offset="1" style="stop-color: oklch(0.6 0.12 55)"/></linearGradient>
  <linearGradient id="boom-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.64 0.2 32)"/><stop offset="1" style="stop-color: oklch(0.44 0.16 27)"/></linearGradient>
  <clipPath id="boom-clip"><path d="${BODY}"/></clipPath>
  <filter id="boom-blur" x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="2.8"/></filter>
</defs>
<ellipse class="shade" cx="64" cy="108" rx="38" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#boom-blur)"/>
<g class="fly" transform="translate(${HOME.x} ${HOME.y}) rotate(${HOME.turn})">
  <path d="${BODY}" fill="url(#boom-wood)"/>
  <g clip-path="url(#boom-clip)">${tip}<g transform="scale(-1 1)">${tip}</g></g>
  <path d="${BODY}" fill="url(#boom-lit)"/>
  <path d="${BODY}" fill="none" stroke="url(#boom-rim)" stroke-width="2" stroke-linejoin="round"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'boomerang');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const fly = svg.querySelector('.fly'), shade = svg.querySelector('.shade');
  const f = n => +n.toFixed(2);
  // Seconds for one throw and one rest between throws.
  const LOOP = 1.6, PAUSE = 0.5;
  const st = { t: 0, last: 0, live: false, side: -1, reach: -1, on: false };

  const paint = () => {
    const u = Math.min(1, st.t / LOOP);
    // Out and home: slow at the far end, as a boomerang hangs there.
    const a = (u - Math.sin(u * Math.PI * 2) / 14) * Math.PI * 2;
    const far = (1 - Math.cos(a)) / 2;
    const x = HOME.x + st.reach * Math.sin(a) * 20 + (64 - HOME.x) * far;
    const y = HOME.y - far * 16;
    const size = 1 - far * 0.42;
    // Three whole spins, so it lands at its rest slant.
    const turn = HOME.turn - (u - Math.sin(u * Math.PI * 2) / 14) * 1080;
    fly.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${f(size)})`);
    shade.setAttribute('rx', f(38 * (1 - far * 0.6)));
    shade.setAttribute('cx', f(64 + st.reach * Math.sin(a) * 20));
    shade.setAttribute('opacity', f(0.55 - far * 0.35));
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = Math.min(0.05, now - (st.last || now));
    st.last = now;
    st.t += dt;
    if (st.t >= LOOP + (st.live ? PAUSE : 0)) {
      st.t = 0;
      st.reach = st.side;
      // The clock stops once the last throw is home.
      if (!st.live) { paint(); gsap.ticker.remove(tick); st.on = false; return; }
    }
    paint();
  };
  // The pointer picks the side of the next loop.
  const aim = p => { if (p) st.side = p[0] < 64 ? -1 : 1; };
  return {
    enter(p) {
      st.live = true;
      aim(p);
      if (st.on) return;
      Object.assign(st, { on: true, t: 0, last: 0, reach: st.side });
      gsap.ticker.add(tick);
    },
    move: aim,
    leave() { st.live = false; },
  };
}
