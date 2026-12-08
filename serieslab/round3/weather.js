import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const RAIN = (a = 0.4) => `<g stroke="oklch(1 0 0 / ${a})" stroke-width="0.8" stroke-linecap="round">${Array.from({ length: 26 }, (_, i) => { const x = -6 + (i * 37) % 116, y = 4 + (i * 23) % 84; return `<path d="M${x} ${y}l-3 8"/>`; }).join('')}</g>`;

export default [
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
];
