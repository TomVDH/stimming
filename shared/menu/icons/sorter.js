// Menu icon: Parcel sorter, one parcel tipping into its pit.
// The pit's collar wears the parcel's ink.
// Hover drops the parcel; the next one brings the next ink.
// A moving pointer makes it drop sooner.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 16 108 108' };

const f = n => +n.toFixed(2);

// Hall inks, two halves each.
const INKS = [
  ['#f5780f', '#1f6fd0'], ['#d8302a', '#d8302a'], ['#f6c915', '#1f9a4a'],
  ['#ee5aa0', '#7a3fc0'], ['#f6c915', '#f6c915'], ['#1f6fd0', '#f4f4f0'],
];

// The pit is a 30 degree block with a square mouth.
const COLLAR_L = 'M64 54L12 84L64 114V104.8L28 84L64 63.2Z';
const COLLAR_R = 'M64 54L116 84L64 114V104.8L100 84L64 63.2Z';
const WALL_L = 'M12 84L64 114V124L12 94Z';
const WALL_R = 'M64 114L116 84V94L64 124Z';
const RING = 'M12 84L64 54L116 84L64 114ZM28 84L64 104.8L100 84L64 63.2Z';
const MOUTH = 'M28 84L64 63.2L100 84L64 104.8Z';

// The parcel.
const TOP = 'M36 34L64 17.8L92 34L64 50.2Z';
const LEFT = 'M36 34L64 50.2V80.2L36 64Z';
const RIGHT = 'M64 50.2L92 34V64L64 80.2Z';

const face = (d, fill) => `<path d="${d}" fill="url(#srt-${fill})"/><path d="${d}" fill="url(#srt-lit)"/>`;
const rim = d => `<path d="${d}" fill="none" stroke="url(#srt-rim)" stroke-width="2" stroke-linejoin="round"/>`;
const down = (id, a, b) => `<linearGradient id="srt-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: ${a}"/><stop offset="1" style="stop-color: ${b}"/></linearGradient>`;
const ink = (d, side) => `<path class="ink-${side}" d="${d}" fill="${INKS[0][side === 'a' ? 0 : 1]}"/>`;

export const markup = `<defs>
  <linearGradient id="srt-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="srt-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.36"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  ${down('front', 'oklch(0.74 0.09 68)', 'oklch(0.6 0.09 62)')}
  ${down('top', 'oklch(0.89 0.07 76)', 'oklch(0.8 0.085 72)')}
  ${down('side', 'oklch(0.56 0.08 60)', 'oklch(0.43 0.07 54)')}
  ${down('deep', '#2a2d35', '#07080a')}
  <clipPath id="srt-mouth"><path d="M-20 -80H148V84H100L64 104.8L28 84H-20Z"/></clipPath>
</defs>
<g class="pit">
  ${ink(WALL_L, 'a')}<path d="${WALL_L}" fill="#000" opacity="0.3"/>
  ${ink(WALL_R, 'b')}<path d="${WALL_R}" fill="#000" opacity="0.5"/>
  ${ink(COLLAR_L, 'a')}${ink(COLLAR_R, 'b')}
  <path d="${RING}" fill="url(#srt-lit)" fill-rule="evenodd"/>
  <path d="${MOUTH}" fill="url(#srt-deep)"/>
  <path d="M28 84L64 63.2V79L41.7 91.9Z" fill="#2b2f38"/>
  <path d="M64 63.2L100 84L86.3 91.9L64 79Z" fill="#1c1f26"/>
  ${rim('M12 84L64 54L116 84L64 114Z')}
</g>
<g clip-path="url(#srt-mouth)">
  <g class="box" transform="translate(0 6) rotate(-7 64 49)">
    ${face(LEFT, 'front')}
    ${face(RIGHT, 'side')}
    ${face(TOP, 'top')}
    <path d="M45 39.2L55 45V75L45 69.2Z" fill="oklch(0.9 0.04 85)" opacity="0.8"/>
    ${ink('M49 34L64 25.3V42.7Z', 'a')}
    ${ink('M64 25.3L79 34L64 42.7Z', 'b')}
    ${rim('M36 34L64 17.8L92 34V64L64 80.2L36 64Z')}
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'sorter');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const box = svg.querySelector('.box'), pit = svg.querySelector('.pit');
  const a = svg.querySelectorAll('.ink-a'), b = svg.querySelectorAll('.ink-b');
  // y is the parcel's height off its rest; hold counts down at rest.
  const st = { y: 0, v: 0, n: 0, hold: 0, dip: 0, live: false, on: false, last: 0, p: null };

  const paint = () => {
    const turn = -7 + Math.max(0, st.y) * 0.32;
    box.setAttribute('transform', `translate(0 ${f(6 + st.y)}) rotate(${f(turn)} 64 49)`);
    // A new parcel fades in from above.
    box.setAttribute('opacity', f(Math.min(1, Math.max(0, (st.y + 44) / 24))));
    pit.setAttribute('transform', `translate(0 ${f(st.dip)})`);
  };
  const tick = () => {
    const t = gsap.ticker.time, dt = Math.min(0.05, t - (st.last || t));
    st.last = t;
    st.dip *= Math.exp(-11 * dt);
    if (st.y < 0) {
      st.y *= Math.exp(-8 * dt);
      if (st.y > -0.4) { st.y = 0; st.hold = 0.35; }
    } else if (st.hold > 0) {
      st.hold -= dt;
    } else if (st.live || st.y > 0) {
      st.v += 330 * dt;
      st.y += st.v * dt;
      // The pit swallows the parcel and takes the next ink.
      if (st.y > 88) {
        st.n = (st.n + 1) % INKS.length;
        a.forEach(p => p.setAttribute('fill', INKS[st.n][0]));
        b.forEach(p => p.setAttribute('fill', INKS[st.n][1]));
        st.y = -44;
        st.v = 0;
        st.dip = 3;
      }
    }
    paint();
    if (!st.live && st.y === 0 && st.dip < 0.05) {
      st.dip = 0;
      paint();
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
      st.hold = 0;
      st.v = 0;
      gsap.ticker.add(tick);
    },
    move(p) {
      if (p && st.p) st.hold -= Math.hypot(p[0] - st.p[0], p[1] - st.p[1]) * 0.01;
      st.p = p;
    },
    leave() { st.live = false; },
  };
}
