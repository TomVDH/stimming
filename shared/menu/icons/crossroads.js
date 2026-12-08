// Menu icon: Lonely light, one signal lens in its door.
// Amber burns at rest; each visit turns the lamp green, then red.
// The glint on the glass moves against the pointer.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 8 110 110' };

const f = n => +n.toFixed(2);
const lg = (id, stops, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('')}</linearGradient>`;
const rg = (id, stops, a) => `<radialGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('')}</radialGradient>`;

// The lamp colours: dark glass, lit glass and the hot core.
const LAMPS = [
  { off: 'oklch(0.3 0.1 25)', on: 'oklch(0.64 0.25 28)', core: 'oklch(0.95 0.08 45)' },
  { off: 'oklch(0.36 0.09 62)', on: 'oklch(0.8 0.17 66)', core: 'oklch(0.98 0.06 90)' },
  { off: 'oklch(0.32 0.07 168)', on: 'oklch(0.8 0.16 166)', core: 'oklch(0.97 0.05 170)' },
];
const defs = u => lg(`${u}rim`, [[0, '#fff', 0.62], [0.55, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"')
  + rg(`${u}lit`, [[0, '#fff', 0.34], [1, '#fff', 0]], 'cx="0.3" cy="0.22" r="0.75"')
  + lg(`${u}door`, [[0, 'oklch(0.38 0.012 250)'], [1, 'oklch(0.2 0.01 250)']], 'x1="0" y1="0" x2="1" y2="1"')
  + lg(`${u}hood`, [[0, 'oklch(0.34 0.012 250)'], [1, 'oklch(0.15 0.01 250)']])
  + lg(`${u}zinc`, [[0, 'oklch(0.86 0.01 250)'], [1, 'oklch(0.5 0.01 250)']], 'x1="0" y1="0" x2="1" y2="1"')
  + LAMPS.map((l, i) => rg(`${u}g${i}`, [[0, l.core], [0.4, l.on], [1, l.on, 0.9]], 'cx="0.45" cy="0.42" r="0.6"')).join('')
  + `<filter id="${u}b" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>`;

// The lens radius, centred on 0 0.
const LR = 34;
// Diamond knurls in the middle, two stepped rings outside, as pressed glass.
const KNURLS = (() => {
  let d = '';
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = (i + j) * 6.4, y = (i - j) * 6.4;
    if (Math.hypot(x, y) > 15) continue;
    d += `M${f(x)} ${f(y - 5)}L${f(x + 5)} ${f(y)}L${f(x)} ${f(y + 5)}L${f(x - 5)} ${f(y)}Z`;
  }
  return `<path d="${d}" fill="#fff" opacity="0.2"/>
    <circle r="21.5" fill="none" stroke="#fff" stroke-width="3.2" opacity="0.16"/>
    <circle r="28.5" fill="none" stroke="#fff" stroke-width="3.2" opacity="0.13"/>`;
})();
// The hood: a thick band round the top of the lens.
const HOOD = (() => {
  const a0 = Math.PI * 1.02, a1 = Math.PI * 1.98, o = LR + 9, i = LR + 1.5;
  const p = (r, a) => `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;
  return `M${p(o, a0)}A${o} ${o} 0 0 1 ${p(o, a1)}L${p(i, a1)}A${i} ${i} 0 0 0 ${p(i, a0)}Z`;
})();
const lens = (u, lv, gl) => `<circle r="${LR}" fill="oklch(0.2 0.02 60)"/>
  <circle r="${LR}" fill="${LAMPS[1].off}" opacity="${f(1 - Math.max(...lv))}"/>
  ${LAMPS.map((l, i) => `<circle r="${LR}" fill="url(#${u}g${i})" opacity="${f(lv[i])}"/>`).join('')}
  ${KNURLS}
  <ellipse cx="${f(gl[0])}" cy="${f(gl[1])}" rx="9" ry="5" transform="rotate(-30 ${f(gl[0])} ${f(gl[1])})" fill="#fff" opacity="0.55"/>
  <circle r="${LR + 1}" fill="none" stroke="oklch(0.12 0.01 250)" stroke-width="3"/>
  <path d="${HOOD}" fill="url(#${u}hood)"/>
  <path d="${HOOD}" fill="url(#${u}lit)"/>`;
const glow = (u, lv) => LAMPS.map((l, i) => `<circle r="${LR + 14}" fill="${l.on}" opacity="${f(lv[i] * 0.6)}" filter="url(#${u}b)"/>`).join('');
// The door: a rounded square, two hinges, a wing nut.
const door = u => `<rect x="-50" y="-48" width="100" height="100" rx="14" fill="url(#${u}door)"/>
  <rect x="-50" y="-48" width="100" height="100" rx="14" fill="url(#${u}lit)"/>
  <rect x="-49" y="-47" width="98" height="98" rx="13" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
  <rect x="-55" y="-30" width="8" height="16" rx="3" fill="url(#${u}zinc)"/>
  <rect x="-55" y="20" width="8" height="16" rx="3" fill="url(#${u}zinc)"/>
  <circle cx="44" cy="2" r="5.5" fill="url(#${u}zinc)"/>
  <rect x="41.5" y="-9" width="5" height="22" rx="2.5" fill="url(#${u}zinc)"/>`;
const scene = (u, lv, gl) => `<g transform="translate(64 62)">${door(u)}${glow(u, lv)}${lens(u, lv, gl)}</g>`;

// At rest the amber burns, and the glint sits top left.
const REST = [0, 1, 0], HOME = [-14, -16];
const play = (u, g, gsap, reduce) => {
  const lv = REST.slice(), goal = REST.slice(), gl = HOME.slice(), gw = HOME.slice();
  let on = false, last = 0, step = 0;
  const paint = () => { g.innerHTML = scene(u, lv, gl); };
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tick = () => {
    const now = gsap.ticker.time, dt = last ? Math.min(0.05, now - last) : 0;
    last = now;
    // A lamp lights fast and fades slowly, as a filament does.
    for (let i = 0; i < 3; i++) lv[i] += (goal[i] - lv[i]) * (1 - Math.exp(-(goal[i] > lv[i] ? 20 : 8) * dt));
    for (let i = 0; i < 2; i++) gl[i] += (gw[i] - gl[i]) * (1 - Math.exp(-10 * dt));
    const done = lv.every((l, i) => Math.abs(l - goal[i]) < 0.004) && Math.hypot(gl[0] - gw[0], gl[1] - gw[1]) < 0.05;
    if (done) { lv.splice(0, 3, ...goal); gl.splice(0, 2, ...gw); }
    paint();
    if (!done) return;
    gsap.ticker.remove(tick);
    on = false;
  };
  const run = () => {
    if (on) return;
    on = true;
    last = 0;
    gsap.ticker.add(tick);
  };
  const light = k => { goal.fill(0); goal[k] = 1; run(); };
  // The glint sits opposite the pointer, as a reflection does.
  const aim = p => {
    if (!p) return;
    const dx = Math.max(-1, Math.min(1, (p[0] - 64) / 50)), dy = Math.max(-1, Math.min(1, (p[1] - 62) / 50));
    gw[0] = -dx * 18;
    gw[1] = -dy * 18;
    run();
  };
  return {
    enter(p) { light([2, 0][step++ % 2]); aim(p); },
    move: aim,
    leave() { goal.splice(0, 3, ...REST); gw.splice(0, 2, ...HOME); run(); },
  };
};

export const markup = `<defs>${defs('crossroads-')}</defs><g class="scene">${scene('crossroads-', REST, HOME)}</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'crossroads');
  return play('crossroads-', svg.querySelector('.scene'), gsap, reduce);
}
