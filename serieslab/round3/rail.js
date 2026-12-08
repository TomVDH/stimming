import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // The end of the line at night: a buffer stop and its red lamp.
  ['Buffer stop', 1, k => `${sky(k, 95, 0.2, 0.34, 0.52, 60)}${STARS}
    <path d="M-70 64H170V170H-70Z" fill="oklch(0.3 0.03 60)"/>
    ${[[66, 30], [72, 38], [80, 48], [91, 62]].map(([y, w]) => `<rect x="${50 - w}" y="${y}" width="${2 * w}" height="${(y - 60) / 6}" fill="oklch(0.4 0.05 50)"/>`).join('')}
    <path d="M38 64L-6 170M62 64L106 170" stroke="oklch(0.86 0.02 250)" stroke-width="2.4"/>
    <path d="${P([[34, 56], [40, 56], [38, 68], [32, 68]])}${P([[60, 56], [66, 56], [68, 68], [62, 68]])}" fill="${SIL}"/>
    <rect x="30" y="48" width="40" height="9" rx="1" fill="oklch(0.6 0.2 27)"/><path d="M36 48L40 57H44L40 48ZM50 48L54 57H58L54 48Z" fill="oklch(0.96 0.01 90)"/>
    <circle cx="35" cy="60" r="4" fill="oklch(0.5 0.02 260)"/><circle cx="65" cy="60" r="4" fill="oklch(0.5 0.02 260)"/><circle cx="35" cy="60" r="2.2" fill="oklch(0.7 0.02 260)"/><circle cx="65" cy="60" r="2.2" fill="oklch(0.7 0.02 260)"/>
    <rect x="49" y="38" width="2.4" height="10" fill="${SIL}"/><rect x="45.6" y="32" width="9" height="8" rx="2" fill="${SIL}"/>
    ${glow(k, 50.2, 36, 10, 'oklch(0.7 0.24 27)', 0.7)}<circle cx="50.2" cy="36" r="2.6" fill="oklch(0.78 0.2 30)"/>`],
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
  // A road roller at noon on fresh black tarmac.
  ['Roller', 1, k => `${sky(k, 95, 0.5, 0.76, 0.94, 80)}${SUN(k, 26, 26, 5)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.28 0.02 260)"/><path d="M60 76H170V170H60Z" fill="oklch(0.44 0.02 260)"/>
    <path d="M52 50V34H72V50ZM55 37V48H63V37Z" fill-rule="evenodd" fill="oklch(0.58 0.16 50)"/><rect x="49" y="30" width="26" height="4.4" rx="1" fill="oklch(0.7 0.18 55)"/>
    <rect x="44" y="36" width="2.6" height="14" fill="${SIL}"/>
    <path d="M40 50H74V68H40Z" fill="oklch(0.7 0.18 55)"/><path d="M28 58L44 54V64L34 66Z" fill="oklch(0.6 0.16 50)"/>
    <circle cx="33" cy="64" r="13" fill="oklch(0.42 0.02 260)"/><circle cx="33" cy="64" r="8.4" fill="oklch(0.52 0.02 260)"/><circle cx="33" cy="64" r="2.6" fill="oklch(0.7 0.18 55)"/>
    <circle cx="66" cy="69" r="8" fill="${SIL}"/><circle cx="66" cy="69" r="3" fill="oklch(0.7 0.18 55)"/>
    ${hl('M42 52H72', 1.2, 0.4)}${hl('M26 62Q27 58 30 56', 1.4, 0.4)}`],
  // A bus shelter on a wet evening, its light box glowing.
  ['Bus stop', -1, k => `${sky(k, 95, 0.24, 0.42, 0.64, 250)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.28 0.03 260)"/>
    <g filter="${k.blur}"><rect x="58" y="78" width="12" height="20" fill="oklch(0.95 0.1 90 / 0.45)"/></g>
    <g transform="translate(5 7) scale(0.9)"><rect x="27" y="36" width="46" height="36" fill="oklch(0.9 0.04 220 / 0.18)" stroke="oklch(0.92 0.03 220 / 0.6)" stroke-width="0.8"/>
    ${glow(k, 64, 55, 12, 'oklch(0.95 0.1 90)', 0.55)}<rect x="58" y="40" width="12" height="30" rx="0.8" fill="oklch(0.95 0.08 92)"/>
    <rect x="33" y="60" width="22" height="2.6" rx="0.8" fill="oklch(0.62 0.12 40)"/><path d="M35 62V70M53 62V70" stroke="${SIL}" stroke-width="1.4"/>
    <path d="M26 34V76M74 34V76" stroke="${SIL}" stroke-width="2.4"/><rect x="22" y="30" width="56" height="5" rx="1" fill="${SIL}"/>
    <path d="M38 30V24" stroke="${SIL}" stroke-width="1.6"/><circle cx="38" cy="21" r="5" fill="oklch(0.6 0.2 27)"/><circle cx="38" cy="21" r="3" fill="oklch(0.97 0.01 90)"/></g>
    <g stroke="oklch(1 0 0 / 0.3)" stroke-width="0.8" stroke-linecap="round">${[[14, 40], [40, 14], [62, 22], [84, 34], [18, 66], [82, 60], [46, 4], [70, 4]].map(([x, y]) => `<path d="M${x} ${y}l-3 9"/>`).join('')}</g>`],
  // A platform clock under the canopy at dawn.
  ['Station clock', 1, k => {
    const f = n => n.toFixed(1), hand = (a, r) => `M50 52L${f(50 + r * Math.sin(a))} ${f(52 - r * Math.cos(a))}`;
    return `${sky(k, 95, 0.34, 0.66, 0.9, 30)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.5 0.02 260)"/><path d="M-70 84H170" stroke="oklch(0.86 0.16 92)" stroke-width="1.6"/>
    <path d="M-70 -70H170V20${Array.from({ length: 40 }, (_, i) => `L${164 - i * 6} 24L${161 - i * 6} 20`).join('')}H-70Z" fill="${SIL}"/>
    <path d="M50 20V32" stroke="${SIL}" stroke-width="2"/>
    ${glow(k, 50, 52, 24, 'oklch(0.97 0.08 90)', 0.4)}
    <circle cx="50" cy="52" r="20" fill="${SIL}"/><circle cx="50" cy="52" r="17" fill="oklch(0.98 0.01 90)"/>
    <g stroke="${SIL}" stroke-width="1.6">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${f(50 + 12.6 * Math.sin(a))} ${f(52 - 12.6 * Math.cos(a))}L${f(50 + 15.4 * Math.sin(a))} ${f(52 - 15.4 * Math.cos(a))}"/>`; }).join('')}</g>
    <path d="${hand(-1.1, 9)}" stroke="${SIL}" stroke-width="2.4" stroke-linecap="round"/><path d="${hand(-0.5, 13)}" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${hand(2.3, 12)}" stroke="oklch(0.6 0.22 27)" stroke-width="0.8"/><circle cx="50" cy="52" r="1.6" fill="oklch(0.6 0.22 27)"/>`;
  }],
  // A winding-road sign at the roadside, the sun setting behind.
  ['Road sign', -1, k => `${sky(k, 95, 0.4, 0.7, 0.92, 60)}${SUN(k, 26, 60, 5)}
    <path d="M-70 62Q0 54 50 60T170 58V170H-70Z" fill="oklch(0.6 0.12 120)"/>
    <path d="${P([[62, 60], [65, 60], [120, 170], [10, 170]])}" fill="oklch(0.4 0.02 260)"/><path d="M63.6 62L62 76M61 82L58 100" stroke="oklch(0.95 0.1 92)" stroke-width="1.4"/>
    <rect x="48.8" y="54" width="2.4" height="40" fill="${SIL}"/>
    <path d="${P([[50, 21], [70, 41], [50, 61], [30, 41]])}" fill="${SIL}"/><path d="${P([[50, 24.4], [66.6, 41], [50, 57.6], [33.4, 41]])}" fill="oklch(0.86 0.17 92)"/>
    <path d="M46 52C46 44 54 44 54 37" stroke="${SIL}" stroke-width="2.6" fill="none"/><path d="${P([[49.6, 38], [54, 30.6], [58.4, 38]])}" fill="${SIL}"/>`],
];
