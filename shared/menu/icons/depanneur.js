// Menu icon: depanneur. The menu boot and mountIcon() draw it into an svg.
// Tom picked A of spike depanneur-3 (2026-12-22).
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.49 -0.49 134.98 134.98"};

const f = n => +n.toFixed(2);
const stops = s => s.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('');
const lg = (id, s, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops(s)}</linearGradient>`;
const blur = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
const light = u => lg(`${u}rim`, [[0, '#fff', 0.62], [0.5, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"') + `<radialGradient id="${u}lit" cx="0.32" cy="0.26" r="0.7">${stops([[0, '#fff', 0.38], [1, '#fff', 0]])}</radialGradient>`;
const body = (d, u, fill) => `<path d="${d}" fill="url(#${u}${fill})"/><path d="${d}" fill="url(#${u}lit)"/><path d="${d}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;

// The toy's own colours: cream acrylic, sign red, green tin, warm shop light.
const CREAM = [[0, 'oklch(0.99 0.03 92)'], [1, 'oklch(0.89 0.09 82)']];
const SIGNRED = [[0, 'oklch(0.63 0.23 27)'], [1, 'oklch(0.47 0.19 27)']];
const TIN = [[0, 'oklch(0.5 0.06 165)'], [1, 'oklch(0.27 0.045 168)']];
const SNOW = [[0, 'oklch(0.99 0.008 260)'], [1, 'oklch(0.76 0.065 275)']];
const RED = 'oklch(0.55 0.22 27)', INK = 'oklch(0.97 0.04 90)', WARM = 'oklch(0.78 0.16 65)';
// Letters as strokes, 14 high.
const DEP = 'M2 0H5A7 7 0 0 1 5 14H2ZM26 0H18V14H26M18 7H24.5M32 16.4V0H36A4.2 4.2 0 0 1 36 8.4H32';
// The accents, as bold slanted bars.
const ACUTE = 'M19.4 -4.6L24.4 -10H29.4L23.6 -4.6Z', GRAVE = 'M27.4 -4L23.6 -8.6H18.8L23 -4Z';
const BIERE = 'M0 0H4.5A3.4 3.4 0 0 1 4.5 6.8H0H5A3.6 3.6 0 0 1 5 14H0ZM14 -1.8V15.8M28 0H20V14H28M20 7H27M34 15.8V0H38.5A4 4 0 0 1 38.5 8H34M39 8L43 15.8M56 0H48V14H56M48 7H55';

// Flakes fall while the pointer is here, and go home after.
const flakes = (svg, home, floor) => {
  const list = [...svg.querySelectorAll('.dp-f')].map((e, i) => ({ e, x: home[i][0], y: home[i][1], y0: home[i][1], v: 13 + (i % 4) * 4 }));
  return (t, dt, on) => {
    let moving = false;
    list.forEach((q, i) => {
      if (on) { q.y += q.v * dt; if (q.y > floor) q.y = 2; } else q.y += (q.y0 - q.y) * (1 - Math.exp(-dt * 5));
      if (Math.abs(q.y - q.y0) > 0.05) moving = true;
      q.e.setAttribute('cy', f(q.y));
      q.e.setAttribute('cx', f(q.x + (on ? Math.sin(t * 1.4 + i * 2) * 1.5 : 0)));
    });
    return moving;
  };
};
const dots = list => `<g fill="#fff">${list.map(([x, y], i) => `<circle class="dp-f" cx="${x}" cy="${y}" r="${f(1.9 + (i % 3) * 0.4)}"/>`).join('')}</g>`;
// The ticker runs only while something moves.
const loop = (gsap, step) => {
  let on = false, live = false;
  const tick = (t, ms) => { if (!step(t, Math.min(ms, 60) / 1000, on) && !on) { gsap.ticker.remove(tick); live = false; } };
  return v => { on = v; if (!live) { live = true; gsap.ticker.add(tick); } };
};
// Old tubes catch one after the other.
const strike = (gsap, off, halo) => {
  gsap.killTweensOf([...off, halo]);
  off.forEach((e, i) => gsap.timeline({ delay: i * 0.12 }).set(e, { opacity: 0.7 }).set(e, { opacity: 0.1 }, 0.08).set(e, { opacity: 0.55 }, 0.15).set(e, { opacity: 0 }, 0.27));
  gsap.fromTo(halo, { opacity: 0.2 }, { opacity: 0.75, duration: 0.3, delay: 0.25 });
};
const rest = (gsap, off, halo) => { gsap.killTweensOf([...off, halo]); gsap.set(off, { opacity: 0 }); gsap.to(halo, { opacity: 0.5, duration: 0.5 }); };

const round = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const CASE = round(9, 29, 110, 86, 7), TOP = round(14.5, 34, 99, 49, 3), LOW = round(14.5, 87, 99, 22.5, 3);
// The snow on the case is a row of heights; the pointer cuts it and it grows back.
const X0 = 6, X1 = 122, N = 27, Y = 31, STEP = (X1 - X0) / (N - 1);
const REST = Array.from({ length: N }, (_, i) => {
  const s = i / (N - 1);
  return 17 * Math.pow(Math.sin(Math.PI * (0.004 + 0.992 * s)), 0.4) + 2.4 * Math.sin(i * 0.62 + 0.6) + 1.2 * Math.sin(i * 1.3);
});
const FOOT = 'C122 38 115 39 111 36C107 34 103 35 100 39C97 43 91 42 88 37C82 33 60 34 50 35C46 41 39 40 36 36C31 33 28 35 25 38C20 42 6 41 6 31Z';
const cap = h => {
  const p = h.map((v, i) => [X0 + i * STEP, Y - Math.max(v, 0.5)]);
  let s = `M${X0} ${Y}L${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < N; i++) s += `Q${f(p[i - 1][0])} ${f(p[i - 1][1])} ${f((p[i - 1][0] + p[i][0]) / 2)} ${f((p[i - 1][1] + p[i][1]) / 2)}`;
  return `${s}L${X1} ${f(p[N - 1][1])}L${X1} ${Y}${FOOT}`;
};
const HOME = [[4, 58], [24, 5], [70, 3], [110, 7], [125, 66], [3, 100], [124, 98]];
const A_ART = u => `<defs>${light(u)}${blur(`${u}h`, 9)}${lg(`${u}cream`, CREAM)}${lg(`${u}red`, SIGNRED)}${lg(`${u}tin`, TIN)}${lg(`${u}snow`, SNOW)}${lg(`${u}ice`, [[0, 'oklch(0.95 0.02 250)'], [1, 'oklch(0.72 0.08 255)']])}<clipPath id="${u}c"><path d="${TOP}"/></clipPath></defs>
  <path class="dp-halo" d="${CASE}" fill="${WARM}" opacity="0.5" filter="url(#${u}h)"/>
  <path d="M22 113H33L28 124ZM40 113H49L44.5 120ZM94 113H106L100 125Z" fill="url(#${u}ice)" stroke="url(#${u}ice)" stroke-width="1.5" stroke-linejoin="round"/>
  ${body(CASE, u, 'tin')}
  <path d="${TOP}" fill="url(#${u}cream)"/>
  <g clip-path="url(#${u}c)" fill="${RED}"><path d="M14 77H114V84H14Z"/></g>
  <g transform="translate(23.2 51.6) scale(1.95 1.36)" fill="none" stroke="${RED}" stroke-width="4.8" stroke-linejoin="round"><path d="${DEP}"/><path d="${ACUTE}" fill="${RED}" stroke="none"/></g>
  <path class="dp-off" d="${TOP}" fill="oklch(0.2 0.03 60)" opacity="0"/>
  <path d="${LOW}" fill="url(#${u}red)"/>
  <g transform="translate(31.4 95.7) scale(1.16 0.72)" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"><path d="${BIERE}"/><path d="${GRAVE}" fill="${INK}" stroke="none"/></g>
  <path class="dp-off" d="${LOW}" fill="oklch(0.2 0.03 60)" opacity="0"/>
  <path class="dp-cap" d="${cap(REST)}" fill="url(#${u}snow)"/><path class="dp-cap" d="${cap(REST)}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
  ${dots(HOME)}`;
const A_LIVE = (svg, gsap) => {
  const h = REST.slice(), caps = svg.querySelectorAll('.dp-cap'), off = [...svg.querySelectorAll('.dp-off')], halo = svg.querySelector('.dp-halo');
  const fall = flakes(svg, HOME, 122);
  const run = loop(gsap, (t, dt, on) => {
    let moving = fall(t, dt, on), grown = false;
    for (let i = 0; i < N; i++) {
      const gap = REST[i] - h[i];
      if (Math.abs(gap) > 0.02) { h[i] += gap * (1 - Math.exp(-dt * (on ? 0.4 : 3))); moving = grown = true; } else h[i] = REST[i];
    }
    if (grown) { const d = cap(h); caps.forEach(c => c.setAttribute('d', d)); }
    return moving;
  });
  const clear = p => {
    if (!p || p[1] > 46) return;
    for (let i = 0; i < N; i++) h[i] -= Math.max(0, h[i] - 2) * 0.7 * Math.exp(-(((i - (p[0] - X0) / STEP) / 1.6) ** 2));
  };
  return {
    enter(p) { clear(p); run(true); strike(gsap, off, halo); },
    move(p) { clear(p); run(true); },
    leave() { run(false); rest(gsap, off, halo); },
  };
};

export const markup = A_ART('depanneur-');

export function draw(svg) {
  const { gsap, toys, kit } = context(svg, 'depanneur');
  // With no pointer, the demo clears the snow from end to end.
  kit.hook('depanneur', A_LIVE(svg, gsap), { period: 6, at: a => [64 - 48 * Math.cos(a), 24] });
  return toys.depanneur;
}
