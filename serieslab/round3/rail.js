import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A stone viaduct at sunset; the sun shows through its middle arch.
  ['Viaduct', -1, k => `${sky(k, 95, 0.4, 0.7, 0.92, 40)}${SUN(k, 52, 74, 7)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.5 0.1 60)"/><path d="M44 86h16M47 90h10" stroke="oklch(0.97 0.1 90 / 0.7)" stroke-width="1.2" stroke-linecap="round"/>
    <g transform="translate(0 5)"><path fill-rule="evenodd" fill="${SIL}" d="M-70 44H170V100H-70Z${Array.from({ length: 12 }, (_, i) => { const x = 44 + 21 * (i - 5); return `M${x} 100V64A8 8 0 0 1 ${x + 16} 64V100Z`; }).join('')}"/>
    <path d="M-70 40H170V44H-70Z" fill="oklch(0.3 0.06 40)"/>
    <path d="M-70 52H170" stroke="oklch(0.34 0.06 40)" stroke-width="1"/></g>`],
  // Points on a misty morning: the line forks, a switch lamp beside it.
  ['Points', 1, k => {
    const f = n => n.toFixed(1);
    const at = t => [46 + 30 * t * t, 80 - 56 * t], tan = t => { const d = [60 * t, -56], l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; };
    const rail = o => Array.from({ length: 11 }, (_, i) => { const t = i / 10, [x, y] = at(t), [dx, dy] = tan(t); return `${i ? 'L' : 'M'}${f(x - dy * o)} ${f(y + dx * o)}`; }).join('');
    const sleeper = t => { const [x, y] = at(t), [dx, dy] = tan(t), a = Math.atan2(dy, dx) * 180 / Math.PI + 90; return `<rect x="${f(x - 10)}" y="${f(y - 1.6)}" width="20" height="3.2" transform="rotate(${f(a)} ${f(x)} ${f(y)})"/>`; };
    return `${sky(k, 95, 0.5, 0.76, 0.94, 70)}
    <path d="M-70 20H170V170H-70Z" fill="${k.lin([[0, 'oklch(0.7 0.05 85)'], [1, 'oklch(0.5 0.05 65)']])}"/>
    <g fill="oklch(0.38 0.05 50)">${[96, 88, 80, 72, 64, 56, 48, 40, 32, 24].map(y => `<rect x="35" y="${y}" width="22" height="3.2"/>`).join('')}${[0.4, 0.55, 0.7, 0.85, 1].map(sleeper).join('')}</g>
    <g stroke="oklch(0.9 0.02 250)" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M40 100V14M52 100V14"/><path d="${rail(-6)}"/><path d="M52 100V80${rail(6).replace('M', 'L')}"/></g>
    <rect x="25" y="50" width="2.6" height="30" fill="${SIL}"/><rect x="21" y="78" width="11" height="3" fill="${SIL}"/>
    ${glow(k, 26.3, 46, 9, 'oklch(0.95 0.14 92)', 0.7)}<circle cx="26.3" cy="46" r="4.6" fill="${SIL}"/><circle cx="26.3" cy="46" r="2.8" fill="oklch(0.94 0.15 95)"/>`;
  }],
  // An old fuel pump at night, its globe lit.
  ['Fuel pump', -1, k => `${sky(k, 95, 0.14, 0.24, 0.4, 60)}${STARS}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.26 0.02 260)"/><rect x="28" y="78" width="44" height="5" rx="1" fill="oklch(0.5 0.02 260)"/>
    <g transform="translate(0 3)"><path d="M62 50Q78 54 74 68Q72 76 64 72" stroke="${SIL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M38 76V42Q38 35 45 35H55Q62 35 62 42V76Z" fill="oklch(0.58 0.2 27)"/>
    <rect x="42" y="42" width="16" height="13" rx="2" fill="oklch(0.94 0.03 90)"/><circle cx="50" cy="48.6" r="4.4" fill="none" stroke="${SIL}" stroke-width="0.9"/><path d="M50 48.6L52.6 46" stroke="${SIL}" stroke-width="1.2" stroke-linecap="round"/>
    <rect x="43" y="60" width="14" height="10" rx="1" fill="oklch(0.48 0.18 27)"/><path d="M62 56H66V62H62Z" fill="${SIL}"/>
    <rect x="45" y="32" width="10" height="4" fill="${SIL}"/>
    ${glow(k, 50, 25, 13, 'oklch(0.95 0.12 92)', 0.65)}<circle cx="50" cy="25" r="7.4" fill="oklch(0.97 0.07 95)"/><path d="M42.6 25H57.4" stroke="oklch(0.62 0.2 27)" stroke-width="2.4"/>
    ${hl('M41 44V70', 1.4, 0.35)}</g>`],
];
