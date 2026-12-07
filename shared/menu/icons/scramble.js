// Menu icon: Scramble crossing, one block of junction at 30 degrees.
// Pavement corners, a zebra on each arm, an X of zebras across the middle.
// Hover sends the walkers across at once; a moving pointer hurries them.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 11 110 98' };

const f = n => +n.toFixed(2);

// Flat ground units: the block's top is L wide; C is a pavement corner.
const L = 64, C = 14, T = 20;
// The flat top maps to the screen at 30 degrees.
const A = 0.859, B = 0.496, OX = 64, OY = 24;
const iso = (x, y) => [OX + A * (x - y), OY + B * (x + y)];
const poly = pts => 'M' + pts.map(p => p.map(f).join(' ')).join('L') + 'Z';
const quad = (x0, y0, x1, y1) => poly([iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)]);

const TOP = quad(0, 0, L, L);
const LEFT = poly([iso(0, L), iso(L, L), [OX, iso(L, L)[1] + T], [iso(0, L)[0], iso(0, L)[1] + T]]);
const RIGHT = poly([iso(L, L), iso(L, 0), [iso(L, 0)[0], iso(L, 0)[1] + T], [OX, iso(L, L)[1] + T]]);

// Each arm zebra: three bars across the arm, along the traffic.
const BAR = 8, GAP = 5, DEEP = 11, IN = 1.5;
const arm = () => {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const a = C + 1 + k * (BAR + GAP), b = a + BAR;
    out.push(quad(a, IN, b, IN + DEEP), quad(a, L - IN - DEEP, b, L - IN), quad(IN, a, IN + DEEP, b), quad(L - IN - DEEP, a, L - IN, b));
  }
  return out;
};
// Each diagonal zebra: bars square to its corner to corner path.
const diag = sx => {
  const out = [], half = 6, w = 2.8, r = Math.SQRT1_2;
  // P runs along the path; Q runs across it, along the bar.
  const P = [sx * r, r], Q = [r, -sx * r];
  // The middle stays open, so the X reads at 64 px.
  for (const t of [C + 4, C + 10, L - C - 10, L - C - 4]) {
    const cx = sx > 0 ? t : L - t, cy = t;
    const p = (a, b) => iso(cx + Q[0] * a + P[0] * b, cy + Q[1] * a + P[1] * b);
    out.push(poly([p(-half, -w), p(half, -w), p(half, w), p(-half, w)]));
  }
  return out;
};
const STRIPES = [...arm(), ...diag(1), ...diag(-1)];
const KERBS = [quad(0, 0, C, C), quad(L - C, 0, L, C), quad(L - C, L - C, L, L), quad(0, L - C, C, L)];

// Corners in flat units: north, east, south, west on the screen.
const CORNERS = [[C / 2, C / 2], [L - C / 2, C / 2], [L - C / 2, L - C / 2], [C / 2, L - C / 2]];
// Coats, muted; one walker in white.
const COATS = ['oklch(0.62 0.13 30)', 'oklch(0.78 0.12 85)', 'oklch(0.58 0.08 200)', 'oklch(0.5 0.08 265)', 'oklch(0.92 0.01 90)', 'oklch(0.45 0.03 60)', 'oklch(0.66 0.1 150)', 'oklch(0.7 0.09 350)'];
// One walker waits on each corner; all four cross the X at once.
const WALKERS = [0, 2, 3, 6].map((c, i) => ({ coat: COATS[c], at: i }));

const person = (w, i) => `<g class="walker" data-i="${i}">
  <ellipse rx="5" ry="2.6" fill="oklch(0.15 0.01 260)" opacity="0.35"/>
  <rect x="-3.6" y="-14" width="7.2" height="14" rx="3.6" fill="${w.coat}"/>
  <rect x="-3.6" y="-14" width="7.2" height="14" rx="3.6" fill="url(#scr-lit)"/>
  <circle cy="-16.6" r="3" fill="oklch(0.4 0.04 50)"/>
</g>`;

const down = (id, a, b) => `<linearGradient id="scr-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: ${a}"/><stop offset="1" style="stop-color: ${b}"/></linearGradient>`;
const part = (d, fill) => `<path d="${d}" fill="url(#scr-${fill})"/><path d="${d}" fill="url(#scr-lit)"/><path d="${d}" fill="none" stroke="url(#scr-rim)" stroke-width="2" stroke-linejoin="round"/>`;

export const markup = `<defs>
  <linearGradient id="scr-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scr-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.36"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  ${down('top', 'oklch(0.44 0.012 260)', 'oklch(0.34 0.012 260)')}
  ${down('left', 'oklch(0.66 0.025 70)', 'oklch(0.52 0.03 60)')}
  ${down('right', 'oklch(0.5 0.03 60)', 'oklch(0.36 0.03 55)')}
  <filter id="scr-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
  ${down('kerb', 'oklch(0.8 0.012 80)', 'oklch(0.7 0.012 80)')}
</defs>
<ellipse cx="${OX}" cy="${f(OY + B * L + T + 16)}" rx="52" ry="18" fill="oklch(0.2 0.02 60)" opacity="0.28" filter="url(#scr-soft)"/>
${part(LEFT, 'left')}
${part(RIGHT, 'right')}
<path d="${TOP}" fill="url(#scr-top)"/>
${KERBS.map(d => `<path d="${d}" fill="url(#scr-kerb)"/>`).join('')}
<g fill="oklch(0.95 0.005 90)" opacity="0.92">${STRIPES.map(d => `<path d="${d}"/>`).join('')}</g>
<path d="${TOP}" fill="url(#scr-lit)"/>
<path d="${TOP}" fill="none" stroke="url(#scr-rim)" stroke-width="2" stroke-linejoin="round"/>
<g class="crowd">${WALKERS.map(person).join('')}</g>`;

// Seconds a crossing takes at rest pace, and the pause at the kerb.
const CROSS = 2.4, PAUSE = 0.5;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'scramble');
  const crowd = svg.querySelector('.crowd');
  const els = [...svg.querySelectorAll('.walker')];
  const st = WALKERS.map((w, i) => ({ w, el: els[i], from: w.at, to: w.at, t: 1, lag: 0.1 * i, pace: 0.88 + 0.08 * (i % 3) }));
  const place = () => {
    const order = st.map(s => {
      const a = CORNERS[s.from], b = CORNERS[s.to], k = Math.min(1, Math.max(0, s.t));
      // A walker eases off the kerb and onto the next one.
      const e = k * k * (3 - 2 * k);
      // Walkers step to their left mid-way, so they pass in the middle.
      const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, side = 4 * Math.sin(Math.PI * e);
      const [x, y] = iso(a[0] + dx * e + dy / n * side, a[1] + dy * e - dx / n * side);
      s.el.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
      return [y, s.el];
    });
    // Nearer walkers draw over farther ones.
    order.sort((p, q) => p[0] - q[0]).forEach(([, el]) => crowd.appendChild(el));
  };
  place();
  if (reduce) return { enter() {}, move() {}, leave() {} };

  const g = { live: false, on: false, last: 0, hurry: 0, wait: 0, p: null };
  const walking = () => st.some(s => s.t < 1);
  const go = () => st.forEach(s => { s.from = s.to; s.to = (s.to + 2) % 4; s.t = -s.lag; });
  const tick = () => {
    const t = gsap.ticker.time, dt = Math.min(0.05, t - (g.last || t));
    g.last = t;
    const speed = (1 + g.hurry) / CROSS;
    g.hurry *= Math.exp(-2.5 * dt);
    st.forEach(s => { if (s.t < 1) s.t = Math.min(1, s.t + dt * speed * s.pace); });
    if (!walking()) {
      // Hover keeps the light green: they cross again after a pause.
      if (g.live && (g.wait += dt) >= PAUSE) { g.wait = 0; go(); }
      else if (!g.live) { gsap.ticker.remove(tick); g.on = false; }
    }
    place();
  };
  return {
    enter(p) {
      g.live = true;
      g.p = p;
      if (!walking()) { g.wait = 0; go(); }
      if (g.on) return;
      g.on = true;
      g.last = 0;
      gsap.ticker.add(tick);
    },
    move(p) {
      if (p && g.p) g.hurry = Math.min(1.5, g.hurry + Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) * 0.02);
      g.p = p;
    },
    leave() { g.live = false; },
  };
}
