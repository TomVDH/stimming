// Menu icon: Pottery wheel, a wet grey pot on an aluminium wheel head.
// Hover spins the wheel and pulls the pot taller.
// A pointer off the middle makes the rim swing round with the wheel.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 16 110 98' };

// The pot, with its foot at the origin and its rim 80 up.
const BODY = 'M-24 0C-38 -10 -40 -34 -26 -52C-18 -62 -16 -68 -20 -76C-21 -79 -21 -80 -20 -80L20 -80C21 -80 21 -79 20 -76C16 -68 18 -62 26 -52C40 -34 38 -10 24 0Q0 5 -24 0Z';
// The wheel head: its centre and its radii.
const HEAD = { x: 64, y: 100, rx: 55, ry: 12, edge: 7 };
const FOOT = { x: 64, y: 99 };
// The wheel turn where the slip smear rests: front right.
const REST = 0.9;
// Throwing rings: their heights up the wall.
const RINGS = [-16, -37, -59];
// The pot is drawn narrow and widened here.
const WIDE = 1.3;

const ring = y => `<path d="M-44 ${y}Q0 ${y + 6} 44 ${y}" stroke="oklch(0.25 0.02 60)" stroke-opacity="0.24" stroke-width="6" fill="none"/>`
  + `<path d="M-44 ${y - 4}Q0 ${y + 2} 44 ${y - 4}" stroke="#fff" stroke-opacity="0.1" stroke-width="4" fill="none"/>`;
const { x: hx, y: hy, rx, ry, edge } = HEAD;
const SIDE = `M${hx - rx} ${hy}A${rx} ${ry} 0 0 0 ${hx + rx} ${hy}L${hx + rx} ${hy + edge}A${rx} ${ry} 0 0 1 ${hx - rx} ${hy + edge}Z`;

export const markup = `<defs>
  <linearGradient id="pot-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="pot-lit" cx="0.3" cy="0.28" r="0.72"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.42"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="pot-clay" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" style="stop-color: oklch(0.74 0.02 70)"/><stop offset="1" style="stop-color: oklch(0.44 0.02 60)"/></linearGradient>
  <linearGradient id="pot-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.24 0.02 60)"/><stop offset="1" style="stop-color: oklch(0.36 0.02 60)"/></linearGradient>
  <linearGradient id="pot-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.93 0.005 250)"/><stop offset="1" style="stop-color: oklch(0.66 0.01 250)"/></linearGradient>
  <linearGradient id="pot-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.56 0.01 250)"/><stop offset="1" style="stop-color: oklch(0.34 0.01 250)"/></linearGradient>
  <clipPath id="pot-clip"><path d="${BODY}"/></clipPath>
  <filter id="pot-blur" x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="2.8"/></filter>
  <filter id="pot-soft" x="-100%" y="-20%" width="300%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<ellipse cx="64" cy="113" rx="50" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#pot-blur)"/>
<path d="${SIDE}" fill="url(#pot-side)"/>
<ellipse cx="${hx}" cy="${hy}" rx="${rx}" ry="${ry}" fill="url(#pot-top)"/>
<ellipse cx="${hx}" cy="${hy}" rx="${rx}" ry="${ry}" fill="url(#pot-lit)"/>
<ellipse cx="${hx}" cy="${hy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#pot-rim)" stroke-width="2"/>
<ellipse class="smear" cx="${(hx + 40 * Math.sin(REST)).toFixed(2)}" cy="${(hy + 8 * Math.cos(REST)).toFixed(2)}" rx="11" ry="3.2" fill="oklch(0.58 0.02 65)" opacity="0.75"/>
<ellipse cx="${FOOT.x}" cy="${FOOT.y + 1}" rx="42" ry="7" fill="oklch(0.5 0.02 62)" opacity="0.7"/>
<g class="pot" transform="translate(${FOOT.x} ${FOOT.y}) scale(${WIDE} 1)">
  <path d="${BODY}" fill="url(#pot-clay)"/>
  <g clip-path="url(#pot-clip)">${RINGS.map(ring).join('')}
    <path d="M-17 -8C-26 -24 -26 -40 -16 -54" stroke="#fff" stroke-opacity="0.4" stroke-width="5" stroke-linecap="round" fill="none" filter="url(#pot-soft)"/>
  </g>
  <path d="${BODY}" fill="url(#pot-lit)"/>
  <path d="${BODY}" fill="none" stroke="url(#pot-rim)" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="0" cy="-80" rx="20" ry="4.5" fill="url(#pot-in)"/>
  <ellipse cx="0" cy="-80" rx="20" ry="4.5" fill="none" stroke="oklch(0.8 0.02 70)" stroke-width="2"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'pottery');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const pot = svg.querySelector('.pot'), smear = svg.querySelector('.smear');
  const f = n => +n.toFixed(2);
  // Turns a second at full speed; the pulled height; the largest lean in degrees.
  const SPIN = 1.1, TALL = 1.14, LEAN = 9;
  const st = { phase: REST, spin: 0, tall: 1, lean: 0, drift: 0, live: false, on: false, last: 0 };
  const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

  const paint = () => {
    // The rim swings round once a turn, toward the drift side.
    const skew = st.lean * Math.sin(st.phase);
    pot.setAttribute('transform', `translate(${FOOT.x} ${FOOT.y}) skewX(${f(skew)}) scale(${WIDE} ${f(st.tall)})`);
    // The slip smear rides round the wheel head; the pot hides it at the back.
    const a = st.phase;
    smear.setAttribute('cx', f(hx + 40 * Math.sin(a)));
    smear.setAttribute('cy', f(hy + 8 * Math.cos(a)));
    smear.setAttribute('opacity', f(0.75 * Math.max(0, Math.min(1, Math.cos(a) * 2 + 0.6))));
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = Math.min(0.05, now - (st.last || now));
    st.last = now;
    st.spin = ease(st.spin, st.live ? SPIN : 0, st.live ? 2.5 : 1.6, dt);
    st.phase += st.spin * Math.PI * 2 * dt;
    st.tall = ease(st.tall, st.live ? TALL : 1, st.live ? 1.4 : 2.5, dt);
    st.lean = ease(st.lean, st.live ? st.drift * LEAN : 0, 3, dt);
    paint();
    // The clock stops once the wheel and the pot are at rest.
    if (!st.live && st.spin < 0.01 && Math.abs(st.tall - 1) < 0.002 && Math.abs(st.lean) < 0.05) {
      st.spin = 0; st.tall = 1; st.lean = 0;
      paint();
      gsap.ticker.remove(tick);
      st.on = false;
    }
  };
  // The pointer's distance from the middle is the hand's drift.
  const aim = p => { if (p) st.drift = Math.max(0, Math.min(1, (Math.abs(p[0] - 64) - 10) / 36)); };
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
