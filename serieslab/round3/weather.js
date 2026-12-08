import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const RAIN = (a = 0.4) => `<g stroke="oklch(1 0 0 / ${a})" stroke-width="0.8" stroke-linecap="round">${Array.from({ length: 26 }, (_, i) => { const x = -6 + (i * 37) % 116, y = 4 + (i * 23) % 84; return `<path d="M${x} ${y}l-3 8"/>`; }).join('')}</g>`;

export default [
  // A red umbrella open in a grey downpour, a puddle under it.
  ['Umbrella', 1, k => `${sky(k, 240, 0.34, 0.56, 0.8, 225)}
    ${glow(k, 76, 14, 14, 'oklch(0.97 0.04 95)', 0.35)}
    ${RAIN(0.45)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.42 0.04 245)"/>
    <ellipse cx="46" cy="88" rx="22" ry="3.4" fill="oklch(0.7 0.06 235)"/><ellipse cx="46" cy="88" rx="28" ry="5" fill="none" stroke="oklch(0.8 0.05 235 / 0.6)" stroke-width="1"/>
    <path d="M50 50V78Q50 84 44.6 84Q40 84 40 79" stroke="${SIL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M18 50Q18 22 50 22Q82 22 82 50Q76.6 45 71.4 50Q66 45 60.6 50Q55.4 45 50 50Q44.6 45 39.4 50Q34 45 28.6 50Q23.4 45 18 50Z" fill="oklch(0.6 0.21 27)"/>
    <path d="M50 22Q40 32 39.4 50M50 22Q60 32 60.6 50M50 22Q28 30 28.6 50M50 22Q72 30 71.4 50" stroke="oklch(0.48 0.19 25)" stroke-width="1" fill="none"/>
    <path d="M50 22V15" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>
    ${hl('M24 40Q28 28 40 24', 1.8, 0.55)}`, { zoom: 0.84 }],
  // A snowman in a snowy night, scarf and hat on, the moon out.
  ['Snowman', -1, k => `${sky(k, 248, 0.14, 0.28, 0.5, 260)}${MOON(k, 76, 22, 6)}
    <path d="M-70 80Q0 74 50 78T170 76V170H-70Z" fill="oklch(0.9 0.03 245)"/>
    <ellipse cx="50" cy="86" rx="20" ry="3" fill="oklch(0.78 0.05 250)"/>
    <path d="M40 52L28 44M31 46L27 41M60 52L72 46M69 47.6L73 43" stroke="oklch(0.38 0.05 50)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="72" r="15" fill="oklch(0.95 0.02 245)"/>
    <circle cx="50" cy="51" r="11" fill="oklch(0.96 0.02 245)"/>
    <circle cx="50" cy="34" r="8" fill="oklch(0.97 0.015 245)"/>
    <rect x="43" y="16" width="14" height="11" fill="${SIL}"/><rect x="43" y="23" width="14" height="2" fill="oklch(0.6 0.21 27)"/><rect x="39" y="26" width="22" height="2.6" rx="1" fill="${SIL}"/>
    <circle cx="47" cy="32" r="1.2" fill="${SIL}"/><circle cx="53" cy="32" r="1.2" fill="${SIL}"/>
    <path d="M50 35L58 37L50 37.6Z" fill="oklch(0.72 0.18 50)"/>
    <path d="M41 41Q50 45 59 41V44.4Q50 48.4 41 44.4Z" fill="oklch(0.6 0.21 27)"/><path d="M53 45L55 55L58.4 54L57 44.6Z" fill="oklch(0.6 0.21 27)"/>
    <circle cx="50" cy="52" r="1.3" fill="${SIL}"/><circle cx="50" cy="58" r="1.3" fill="${SIL}"/><circle cx="50" cy="68" r="1.4" fill="${SIL}"/>
    ${dots([[20, 20, 1], [30, 44, 0.9], [64, 14, 0.8], [84, 40, 1], [24, 66, 1], [78, 62, 0.9], [36, 16, 0.8], [68, 36, 0.8]], 0.8)}`, { zoom: 0.9 }],
  // A thermometer under a high summer sun, the red column near the top.
  ['Thermometer', 1, k => `${sky(k, 235, 0.46, 0.7, 0.92, 85)}${SUN(k, 74, 24, 8)}
    <rect x="43" y="16" width="14" height="60" rx="7" fill="oklch(0.97 0.01 240)"/>
    <circle cx="50" cy="76" r="11" fill="oklch(0.97 0.01 240)"/>
    <rect x="47.2" y="26" width="5.6" height="52" rx="2.8" fill="oklch(0.6 0.22 27)"/>
    <circle cx="50" cy="76" r="7.6" fill="oklch(0.6 0.22 27)"/>
    <path d="M35 28H40M37 34H40M35 40H40M37 46H40M35 52H40M37 58H40M35 64H40" stroke="${SIL}" stroke-width="1.2"/>
    ${hl('M45.6 22V62', 1.2, 0.6)}${hl('M44 73Q44 69 47 68', 1.4, 0.7)}`, { zoom: 0.9 }],
  // A cup anemometer on its mast, spinning in a breezy blue sky.
  ['Anemometer', -1, k => `${sky(k, 232, 0.4, 0.64, 0.9, 200)}${SUN(k, 72, 68, 5)}
    <g fill="oklch(0.97 0.01 240)"><ellipse cx="30" cy="16" rx="12" ry="4.4"/><ellipse cx="38" cy="12" rx="7" ry="4"/><ellipse cx="26" cy="72" rx="10" ry="3.6"/></g>
    <path d="M-70 86Q20 80 60 86T170 82V170H-70Z" fill="oklch(0.54 0.12 150)"/>
    <path d="M26 30A26 10 0 0 1 74 30" stroke="oklch(1 0 0 / 0.55)" stroke-width="1.2" fill="none" stroke-dasharray="3 3" stroke-linecap="round"/>
    <rect x="48.6" y="42" width="2.8" height="50" fill="${SIL}"/>
    <path d="M22 40H78M50 40L42 53" stroke="${SIL}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="20" cy="40" r="7.4" fill="oklch(0.92 0.02 240)"/>
    <circle cx="80" cy="40" r="7.4" fill="oklch(0.92 0.02 240)"/><circle cx="80" cy="40" r="5.4" fill="oklch(0.56 0.04 245)"/>
    <path d="M41 46A7.4 7.4 0 0 1 41 60.8Z" fill="oklch(0.92 0.02 240)"/>
    <circle cx="50" cy="40" r="3.4" fill="${SIL}"/><rect x="48" y="34" width="4" height="4" rx="1" fill="${SIL}"/>
    ${hl('M15 37Q16 34 19 33.4', 1.2, 0.7)}`, { zoom: 0.82 }],
  // A weather balloon rising at dawn, its little instrument box swinging below.
  ['Balloon', 1, k => `${sky(k, 240, 0.28, 0.58, 0.9, 45)}${SUN(k, 28, 84, 7, 'oklch(0.95 0.1 70)')}
    <path d="M-70 86Q0 80 40 86T170 84V170H-70Z" fill="${SIL}"/>
    <path d="M50 56Q51 64 49 72" stroke="${SIL}" stroke-width="0.8" fill="none"/>
    <path d="M50 56Q30 48 30 32Q30 14 50 14Q70 14 70 32Q70 48 50 56Z" fill="${k.rad([[0, 'oklch(0.99 0.03 70)'], [0.7, 'oklch(0.9 0.04 250)'], [1, 'oklch(0.78 0.05 250)']], 0.32, 0.4, 0.8)}"/>
    <path d="M47.6 55H52.4L51.4 58H48.6Z" fill="oklch(0.8 0.04 250)"/>
    <rect x="44.6" y="72" width="9" height="8" rx="1" fill="oklch(0.7 0.18 50)"/><path d="M44.6 75H53.6" stroke="oklch(0.96 0.02 90)" stroke-width="1.2"/>
    ${hl('M36 28Q38 20 45 18', 1.8, 0.7)}`],
  // Icicles hanging from a snowy eave, a low winter sun behind them.
  ['Icicles', -1, k => {
    const e = x => 22 + (x + 70) / 240 * 8;
    const ice = [[24, 14], [31, 26], [38, 10], [45, 36], [52, 18], [59, 42], [66, 16], [73, 26], [80, 12]];
    return `${sky(k, 238, 0.44, 0.68, 0.92, 215)}${SUN(k, 68, 66, 6)}
      <path d="M-70 84Q20 80 60 84T170 82V170H-70Z" fill="oklch(0.92 0.03 240)"/>
      <path d="${P([[-70, -70], [170, -70], [170, 24], [-70, 16]])}" fill="${SIL}"/>
      ${ice.map(([x, l]) => { const t = e(x); return `<path d="${P([[x - 3.2, t], [x + 3.2, t], [x, t + l]])}" fill="oklch(0.94 0.04 220 / 0.9)"/>`; }).join('')}
      ${ice.filter(([, l]) => l > 20).map(([x, l]) => hl(`M${(x - 1.6).toFixed(1)} ${(e(x) + 2).toFixed(1)}L${(x - 0.4).toFixed(1)} ${(e(x) + l * 0.7).toFixed(1)}`, 1, 0.8)).join('')}
      <circle cx="59" cy="${(e(59) + 47).toFixed(1)}" r="1.6" fill="oklch(0.94 0.04 220)"/>
      <path d="${P([[-70, 16], [170, 24], [170, 31], [-70, 23]])}" fill="oklch(0.97 0.01 240)"/>`;
  }],
  // A lone tree on a hill at first light, fog lying in the valleys.
  ['Fog', 1, k => `${sky(k, 242, 0.4, 0.66, 0.9, 260)}${SUN(k, 64, 30, 7, 'oklch(0.98 0.04 90)')}
    <path d="M-70 60Q10 46 50 54T170 50V170H-70Z" fill="oklch(0.64 0.05 250)"/>
    <rect x="-70" y="53" width="240" height="10" fill="oklch(0.97 0.01 240 / 0.7)" filter="${k.blur}"/>
    <path d="M-70 74Q20 62 60 70T170 66V170H-70Z" fill="oklch(0.46 0.06 252)"/>
    <g fill="oklch(0.3 0.06 255)"><rect x="47" y="50" width="3" height="18"/><circle cx="48" cy="42" r="10"/><circle cx="41" cy="48" r="6.4"/><circle cx="55" cy="47" r="6.4"/></g>
    <rect x="-70" y="68" width="240" height="11" fill="oklch(0.97 0.01 240 / 0.65)" filter="${k.blur}"/>
    <path d="M-70 88Q30 76 70 84T170 82V170H-70Z" fill="oklch(0.3 0.06 255)"/>
    <rect x="-70" y="84" width="240" height="8" fill="oklch(0.97 0.01 240 / 0.4)" filter="${k.blur}"/>`],
  // A rain gauge on its post after a shower, drops falling into the funnel.
  ['Rain gauge', -1, k => `${sky(k, 236, 0.4, 0.62, 0.88, 205)}${SUN(k, 76, 20, 6)}
    <g fill="oklch(0.94 0.01 240)"><ellipse cx="24" cy="22" rx="12" ry="5"/><ellipse cx="34" cy="18" rx="8" ry="4.6"/></g>
    <path d="M-70 84Q20 78 60 84T170 80V170H-70Z" fill="oklch(0.52 0.12 145)"/>
    <rect x="46" y="62" width="8" height="108" fill="oklch(0.46 0.07 55)"/>
    <rect x="40" y="58" width="20" height="5" rx="1" fill="oklch(0.38 0.06 50)"/>
    <rect x="42" y="30" width="16" height="30" rx="2" fill="oklch(0.95 0.02 230 / 0.3)"/>
    <rect x="43" y="44" width="14" height="15" rx="1" fill="oklch(0.62 0.13 235)"/>
    <rect x="42" y="30" width="16" height="30" rx="2" fill="none" stroke="oklch(0.98 0.01 230)" stroke-width="1.2"/>
    <path d="M58 36H54M58 42H55M58 48H54M58 54H55" stroke="oklch(0.98 0.01 230)" stroke-width="1"/>
    <path d="M35 22H65L57 31H43Z" fill="oklch(0.95 0.02 230 / 0.35)" stroke="oklch(0.98 0.01 230)" stroke-width="1.2" stroke-linejoin="round"/>
    ${[[44, 13], [56, 9]].map(([x, y]) => `<path d="M${x} ${y}Q${x - 3.4} ${y + 5} ${x} ${y + 6.4}Q${x + 3.4} ${y + 5} ${x} ${y}Z" fill="oklch(0.66 0.13 235)"/>`).join('')}
    ${hl('M45 34V56', 1.2, 0.6)}`, { zoom: 0.84 }],
];
