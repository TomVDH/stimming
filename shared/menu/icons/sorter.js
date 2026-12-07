// Menu icon: Parcel sorter, one big parcel on a short belt.
// Hover runs the belt; each new parcel wears the next colour.
// A moving pointer runs the belt faster.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 16 108 108' };

const f = n => +n.toFixed(2);

const FRONT = 'M24 52H84V98H24Z';
const TOP = 'M24 52L44 30H104L84 52Z';
const SIDE = 'M84 52L104 30V76L84 98Z';
const BELT = 'M21 96H107Q118 96 118 107Q118 118 107 118H21Q10 118 10 107Q10 96 21 96Z';
const LABELS = ['oklch(0.62 0.19 28)', 'oklch(0.84 0.16 88)', 'oklch(0.62 0.15 250)'];
// The span a parcel rides before the next one takes its place.
const SPAN = 56;

const part = (d, fill) => `<path d="${d}" fill="url(#srt-${fill})"/><path d="${d}" fill="url(#srt-lit)"/><path d="${d}" fill="none" stroke="url(#srt-rim)" stroke-width="2" stroke-linejoin="round"/>`;
const down = (id, a, b) => `<linearGradient id="srt-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: ${a}"/><stop offset="1" style="stop-color: ${b}"/></linearGradient>`;

export const markup = `<defs>
  <linearGradient id="srt-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="srt-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.36"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  ${down('front', 'oklch(0.76 0.09 70)', 'oklch(0.6 0.09 62)')}
  ${down('top', 'oklch(0.88 0.07 76)', 'oklch(0.78 0.085 72)')}
  ${down('side', 'oklch(0.58 0.08 60)', 'oklch(0.42 0.07 54)')}
  ${down('belt', 'oklch(0.48 0.012 260)', 'oklch(0.28 0.012 260)')}
</defs>
${part(BELT, 'belt')}
<g class="rollers" fill="oklch(0.74 0.012 260)">
  ${[24, 64, 104].map(x => `<g transform="translate(${x} 107)"><circle r="6"/><path class="spoke" d="M-4 0H4" stroke="oklch(0.3 0.012 260)" stroke-width="2.6" stroke-linecap="round"/></g>`).join('')}
</g>
<g class="box">
  ${part(FRONT, 'front')}
  ${part(TOP, 'top')}
  ${part(SIDE, 'side')}
  <path d="M49 52L69 30H79L59 52Z" fill="oklch(0.93 0.035 85)" opacity="0.85"/>
  <path d="M49 52H59V62H49Z" fill="oklch(0.9 0.04 85)" opacity="0.85"/>
  <rect class="label" x="33" y="66" width="42" height="23" rx="3" fill="${LABELS[0]}"/>
  <rect x="39" y="72" width="30" height="4" rx="2" fill="#fff" opacity="0.9"/>
  <rect x="39" y="80" width="18" height="4" rx="2" fill="#fff" opacity="0.9"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'sorter');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const box = svg.querySelector('.box'), label = svg.querySelector('.label');
  const spokes = svg.querySelectorAll('.spoke');
  const st = { x: 0, n: 0, turn: 0, boost: 0, live: false, on: false, last: 0, p: null };

  const paint = () => {
    // A parcel fades at the two ends of its ride.
    const edge = Math.abs(st.x) / (SPAN / 2);
    box.setAttribute('transform', `translate(${f(st.x)} 0)`);
    box.setAttribute('opacity', f(Math.min(1, Math.max(0, (1 - edge) * 3))));
    spokes.forEach(s => s.setAttribute('transform', `rotate(${f(st.turn)})`));
  };
  const tick = () => {
    const t = gsap.ticker.time, dt = Math.min(0.05, t - (st.last || t));
    st.last = t;
    const was = st.x;
    let move = (46 + st.boost) * dt;
    // After the pointer leaves, the belt stops at the next centred parcel.
    if (!st.live && was <= 0 && was + move >= 0) move = -was;
    st.boost *= Math.exp(-3 * dt);
    st.x += move;
    st.turn += move * 9;
    if (st.x > SPAN / 2) {
      st.x -= SPAN;
      st.n = (st.n + 1) % LABELS.length;
      label.setAttribute('fill', LABELS[st.n]);
    }
    paint();
    if (!st.live && st.x === 0) {
      gsap.ticker.remove(tick);
      st.on = false;
    }
  };
  return {
    enter(p) {
      st.live = true;
      st.p = p;
      if (st.on) return;
      st.on = true;
      st.last = 0;
      gsap.ticker.add(tick);
    },
    move(p) {
      if (p && st.p) st.boost = Math.min(90, st.boost + Math.hypot(p[0] - st.p[0], p[1] - st.p[1]) * 1.4);
      st.p = p;
    },
    leave() { st.live = false; },
  };
}
