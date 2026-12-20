// Menu icon: depanneur. The menu boot and mountIcon() draw it into an svg.
// Tom picked A of spike depanneur-2 (2026-12-20).
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.24 -5.74 138.47 138.47"};

const f = n => +n.toFixed(2);
const stops = s => s.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('');
const lg = (id, s, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops(s)}</linearGradient>`;
const blur = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
const light = u => lg(`${u}rim`, [[0, '#fff', 0.62], [0.5, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"') + `<radialGradient id="${u}lit" cx="0.32" cy="0.26" r="0.7">${stops([[0, '#fff', 0.38], [1, '#fff', 0]])}</radialGradient>`;
const body = (d, u, fill) => `<path d="${d}" fill="url(#${u}${fill})"/><path d="${d}" fill="url(#${u}lit)"/><path d="${d}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;

// The toy's tokens: brick at night, slate, iron, violet snow, red neon, amber rooms.
const BRICK = [[0, 'oklch(0.43 0.09 15)'], [1, 'oklch(0.25 0.07 350)']];
const SLATE = [[0, 'oklch(0.5 0.06 285)'], [1, 'oklch(0.32 0.06 290)']];
const SNOW = [[0, 'oklch(0.97 0.015 285)'], [1, 'oklch(0.7 0.075 290)']];
const ROOM = [[0, 'oklch(0.92 0.12 88)'], [1, 'oklch(0.76 0.16 62)']];
const IRON = 'oklch(0.2 0.04 290)', RAIL = 'oklch(0.58 0.06 285)', DARK = 'oklch(0.14 0.03 300)';
const RED = 'oklch(0.68 0.25 25)', HOT = 'oklch(0.93 0.09 45)', PINK = 'oklch(0.62 0.25 350)';
// D, E with its accent, and P, as tubes on a 34 x 14 grid.
const DEP = 'M2 0V14H5A7 7 0 0 0 5 0ZM26 0H18V14H26M18 7H24.5M32 14V0H36A4.2 4.2 0 0 1 36 8.4H32M21 -4L24.5 -6.6';
const tubes = (d, w) => `<path d="${d}" stroke="${RED}" stroke-width="${w}"/><path d="${d}" stroke="${HOT}" stroke-width="${f(w * 0.4)}"/>`;

// The neon strikes, snow falls, and the pointer knocks the snow off the stair.
const LIVE = (svg, gsap, flakes, steps, floor) => {
  const neon = svg.querySelectorAll('.dp-n'), snow = [...svg.querySelectorAll('.dp-t')];
  const fl = [...svg.querySelectorAll('.dp-f')].map((e, i) => ({ e, x: flakes[i][0], y: flakes[i][1], y0: flakes[i][1], v: 13 + (i % 4) * 4 }));
  const bare = new Set();
  let on = false, live = false;
  const tick = (t, ms) => {
    const dt = Math.min(ms, 60) / 1000;
    let moving = false;
    fl.forEach((q, i) => {
      if (on) { q.y += q.v * dt; if (q.y > floor) q.y = 4; } else q.y += (q.y0 - q.y) * (1 - Math.exp(-dt * 5));
      if (Math.abs(q.y - q.y0) > 0.05) moving = true;
      q.e.setAttribute('cy', f(q.y));
      q.e.setAttribute('cx', f(q.x + (on ? Math.sin(t * 1.4 + i * 2) * 1.5 : 0)));
    });
    if (!on && !moving) { gsap.ticker.remove(tick); live = false; }
  };
  const run = () => { if (!live) { live = true; gsap.ticker.add(tick); } };
  const knock = p => steps.forEach(([x, y, r], i) => {
    if (bare.has(i) || Math.hypot(p[0] - x, (p[1] - y) * 1.6) > r) return;
    bare.add(i);
    // The snow drops, then builds up again.
    gsap.timeline({ onComplete: () => bare.delete(i) })
      .to(snow[i], { y: 9, opacity: 0, duration: 0.4, ease: 'power2.in' })
      .set(snow[i], { y: 0 }, 1.5).to(snow[i], { opacity: 1, duration: 0.9 });
  });
  return {
    enter(p) {
      on = true; run();
      gsap.killTweensOf(neon);
      gsap.timeline().set(neon, { opacity: 0.15 }).set(neon, { opacity: 1 }, 0.09).set(neon, { opacity: 0.25 }, 0.17).set(neon, { opacity: 1 }, 0.3).set(neon, { opacity: 0.6 }, 0.36).set(neon, { opacity: 1 }, 0.42);
      if (p) knock(p);
    },
    move(p) { if (p) { run(); knock(p); } },
    leave() { on = false; run(); },
  };
};

const FLAKES = [[15, 60], [26, 8], [42, 4], [95, 6], [117, 70], [10, 92], [119, 34]];
const A_WALL = 'M22 44H106V118H22Z';
const A_ROOF = 'M16 45L26 19H102L112 45Z';
const A_RIDGE = 'M22 21C22 15 30 14 36 16C44 12 54 14 64 14C76 12 86 14 93 16C100 13 107 16 106 21C98 25 90 20 82 22H46C38 20 30 25 22 21Z';
const A_EAVE = 'M13 43C20 40 108 40 115 43L113 49H15Z';
const A_BANK = 'M8 121C8 113 16 111 24 113C34 109 42 114 52 112C62 107 72 112 82 109C92 106 100 110 107 109C115 109 121 114 120 121Q64 125 8 121Z';
// The stair leaves the balcony, swings out to the right and widens to the street.
const STEPN = 8;
const STAIR = Array.from({ length: STEPN }, (_, i) => {
  const t = i / (STEPN - 1);
  return { x: 46 - 13 * t + 10 * Math.sin(Math.PI * t), y: 79 + 33 * Math.pow(t, 0.94), w: 6.5 + 8 * t, h: 3 + 1.3 * t, a: -13 + 24 * t };
});
const end = (s, k, up) => { const a = s.a * Math.PI / 180; return [s.x + k * s.w * Math.cos(a), s.y + k * s.w * Math.sin(a) - up]; };
const curve = p => p.map((q, i) => (i ? `Q${f(p[i - 1][0])} ${f(p[i - 1][1])} ${f((p[i - 1][0] + q[0]) / 2)} ${f((p[i - 1][1] + q[1]) / 2)}` : `M${q.map(f).join(' ')}`)).join('') + `L${p.at(-1).map(f).join(' ')}`;
const side = (k, up0, up1) => curve(STAIR.map((s, i) => end(s, k, up0 + (up1 - up0) * i / (STEPN - 1))).slice(up0 > 0 && k < 0 ? 1 : 0));
const sash = (x, y, w, h, fill) => `<path d="M${x - 2} ${y - 2}H${x + w + 2}V${y + h + 2}H${x - 2}Z" fill="${DARK}"/><path d="M${x} ${y}H${x + w}V${y + h}H${x}Z" fill="${fill}"/><path d="M${x} ${y + h / 2}H${x + w}" stroke="${DARK}" stroke-width="2"/><path d="M${x - 3} ${y + h + 3}H${x + w + 3}" stroke="oklch(0.86 0.04 285)" stroke-width="3" stroke-linecap="round"/>`;
const A_ART = u => `<defs>${light(u)}${blur(`${u}b`, 2.2)}${blur(`${u}h`, 8)}${lg(`${u}brick`, BRICK)}${lg(`${u}slate`, SLATE)}${lg(`${u}snow`, SNOW)}${lg(`${u}room`, ROOM)}
        <radialGradient id="${u}spill" gradientUnits="userSpaceOnUse" cx="82" cy="106" r="40">${[[0, 0.95], [1, 0]].map(([o, a]) => `<stop offset="${o}" style="stop-color: ${RED}; stop-opacity: ${a}"/>`).join('')}</radialGradient></defs>
      <ellipse class="dp-n" cx="82" cy="92" rx="42" ry="30" fill="${RED}" opacity="0.5" filter="url(#${u}h)"/>
      <path d="${A_WALL}" fill="url(#${u}brick)"/><path d="${A_WALL}" fill="none" stroke="url(#${u}rim)" stroke-width="2" opacity="0.6"/>
      <path class="dp-n" d="${A_WALL}" fill="url(#${u}spill)" opacity="0.7"/>
      ${body(A_ROOF, u, 'slate')}
      ${body(A_RIDGE, u, 'snow')}
      <path d="M53 45V23L64 11L75 23V45Z" fill="oklch(0.34 0.06 290)"/>
      <path d="M58 42V31A6 6 0 0 1 70 31V42Z" fill="url(#${u}room)"/>
      ${body('M47 27C46 23 50 21 53 18L64 5L75 18C78 21 82 23 81 27C77 28 75 25 73 23L64 14L55 23C53 25 51 28 47 27Z', u, 'snow')}
      ${body(A_EAVE, u, 'snow')}
      ${sash(62, 55, 12, 15, `url(#${u}room)`)}${sash(86, 55, 12, 15, 'oklch(0.36 0.07 265)')}
      <path d="M39 53H53V76H39Z" fill="${DARK}"/><path d="M41 55H51V76H41Z" fill="url(#${u}room)"/>
      <path d="M60 80H104V109H60Z" fill="${IRON}"/><path d="M62.5 82.5H101.5V107H62.5Z" fill="${DARK}"/>
      <path d="M65.5 85.5H98.5V104H65.5Z" class="dp-n" fill="none" stroke="${PINK}" stroke-width="1.8" stroke-linejoin="round"/>
      <g class="dp-n" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${DEP}" transform="translate(66.7 92) scale(0.74 0.64)" stroke="${RED}" stroke-width="7" opacity="0.75" filter="url(#${u}b)"/><g transform="translate(66.7 92) scale(0.74 0.64)">${tubes(DEP, 4.6)}</g></g>
      <path d="M26 76V65H36V76M31 65V76" fill="none" stroke="${RAIL}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M23 76H57V80H23Z" fill="${IRON}"/><path d="M22 76C22 72 30 73 36 73.5C44 72 57 72 58 76Z" fill="url(#${u}snow)"/>
      ${body(A_BANK, u, 'snow')}
      <path class="dp-n" d="${A_BANK}" fill="url(#${u}spill)"/>
      <path d="${side(-0.9, -1, -2)}L${end(STAIR[STEPN - 1], 0.9, -2).map(f).join(' ')}${side(0.9, -1, -2).replace('M', 'M')}" fill="none" stroke="${IRON}" stroke-width="3"/>
      ${STAIR.map(s => `<g transform="translate(${f(s.x)} ${f(s.y)}) rotate(${f(s.a)})"><path d="M${f(-s.w)} 0H${f(s.w)}V${f(s.h + 0.8)}H${f(-s.w)}Z" fill="${IRON}"/><path class="dp-t" d="M${f(-s.w)} 1C${f(-s.w - 1)} ${f(-s.h)} ${f(-s.w * 0.4)} ${f(-s.h * 0.8)} 0 ${f(-s.h * 0.75)}C${f(s.w * 0.5)} ${f(-s.h)} ${f(s.w + 1)} ${f(-s.h * 0.8)} ${f(s.w)} 1Z" fill="oklch(0.95 0.02 285)"/></g>`).join('')}
      <g fill="none" stroke="${RAIL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${side(-1, 11, 14)}"/><path d="${side(1, 11, 14)}"/>${[2, 5, 7].map(i => [-1, 1].map(k => `<path d="M${end(STAIR[i], k, 0).map(f).join(' ')}L${end(STAIR[i], k, 11 + 3 * i / 7).map(f).join(' ')}"/>`).join('')).join('')}</g>
      <g fill="#fff">${FLAKES.map(([x, y], i) => `<circle class="dp-f" cx="${x}" cy="${y}" r="${1.8 + (i % 3) * 0.4}"/>`).join('')}</g>`;
const A_LIVE = (svg, gsap) => LIVE(svg, gsap, FLAKES, STAIR.map(s => [s.x, s.y, s.w + 1]), 108);

export const markup = A_ART('depanneur-');

export function draw(svg) {
  const { gsap, toys, kit } = context(svg, 'depanneur');
  // With no pointer, the demo goes up and down the stair.
  kit.hook('depanneur', A_LIVE(svg, gsap), { period: 6, at: a => [44, 94 - 18 * Math.cos(a)] });
  return toys.depanneur;
}
