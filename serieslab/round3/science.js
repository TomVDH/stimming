import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A glass prism on the lab bench splits a low sunbeam into a rainbow.
  ['Prism', -1, k => `${sky(k, 250, 0.3, 0.56, 0.86, 215)}${SUN(k, 14, 46, 6)}
    <path d="M-70 68H170V170H-70Z" fill="oklch(0.9 0.02 90)"/><path d="M-70 68H170" stroke="oklch(0.76 0.03 90)" stroke-width="1.4"/>
    <path d="${P([[14, 44], [14, 48], [41, 52], [41, 49.6]])}" fill="oklch(0.99 0.05 95 / 0.9)"/>
    ${['oklch(0.62 0.22 27)', 'oklch(0.74 0.18 60)', 'oklch(0.86 0.17 100)', 'oklch(0.66 0.18 145)', 'oklch(0.58 0.17 245)', 'oklch(0.5 0.2 300)'].map((c, i) => {
      const t0 = 0.5 + i * 0.03, t1 = t0 + 0.03;
      return `<path d="${P([[50 + 24 * t0, 26 + 42 * t0], [50 + 24 * t1, 26 + 42 * t1], [170, 62 + (i + 1) * 14], [170, 62 + i * 14]])}" fill="${c}" fill-opacity="0.85"/>`;
    }).join('')}
    <path d="M41 51L63 49" stroke="oklch(1 0 0 / 0.6)" stroke-width="2.4"/>
    <path d="${P([[50, 26], [74, 68], [26, 68]])}" fill="oklch(0.9 0.04 230 / 0.3)" stroke="oklch(0.98 0.02 230)" stroke-width="1.4" stroke-linejoin="round"/>
    ${hl('M47 33L33 60', 1.6, 0.6)}`],
  // A DNA double helix rises through a night-blue sky.
  ['Helix', 1, k => {
    const X = (y, s) => (50 + s * 14 * Math.sin((y - 14) * Math.PI / 18)).toFixed(1);
    const strand = s => 'M' + Array.from({ length: 37 }, (_, i) => `${X(14 + i * 2, s)} ${14 + i * 2}`).join('L');
    const rungs = Array.from({ length: 11 }, (_, i) => {
      const y = 17 + i * 6.2, a = +X(y, 1), b = +X(y, -1), m = ((a + b) / 2).toFixed(1);
      return `<path d="M${a} ${y.toFixed(1)}H${m}" stroke="${['oklch(0.72 0.18 30)', 'oklch(0.86 0.15 95)'][i % 2]}" stroke-width="2.4"/><path d="M${m} ${y.toFixed(1)}H${b}" stroke="${['oklch(0.7 0.15 160)', 'oklch(0.66 0.17 300)'][i % 2]}" stroke-width="2.4"/>`;
    }).join('');
    return `${sky(k, 250, 0.16, 0.3, 0.52, 280)}${STARS}${glow(k, 50, 50, 22, 'oklch(0.85 0.12 220)', 0.4)}${rungs}
      <path d="${strand(-1)}" stroke="oklch(0.6 0.12 250)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${strand(1)}" stroke="oklch(0.94 0.05 220)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }],
];
