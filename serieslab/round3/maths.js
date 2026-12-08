import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A wooden abacus on a desk, a sum half counted.
  ['Abacus', 1, k => `${sky(k, 345, 0.3, 0.56, 0.86, 25)}
    ${glow(k, 30, 26, 22, 'oklch(0.96 0.1 85)', 0.35)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.46 0.08 50)"/><path d="M-70 82H170" stroke="oklch(0.58 0.08 55)" stroke-width="1.4"/>
    <path d="M24 76V86M76 76V86" stroke="oklch(0.4 0.08 45)" stroke-width="3.4" stroke-linecap="round"/>
    <rect x="22" y="24" width="56" height="54" rx="2" fill="oklch(0.98 0.01 340 / 0.12)" stroke="oklch(0.56 0.1 50)" stroke-width="4"/>
    ${[0, 1, 2, 3, 4].map(r => {
      const y = 33 + r * 9, left = [3, 5, 2, 6, 4][r], c = ['oklch(0.64 0.21 25)', 'oklch(0.86 0.15 90)', 'oklch(0.66 0.15 240)', 'oklch(0.7 0.16 150)', 'oklch(0.66 0.2 345)'][r];
      const xs = [...Array.from({ length: left }, (_, i) => 28.4 + i * 6.2), ...Array.from({ length: 7 - left }, (_, i) => 71.6 - i * 6.2)];
      return `<path d="M24 ${y}H76" stroke="oklch(0.78 0.02 260)" stroke-width="0.8"/>${xs.map(x => `<ellipse cx="${x.toFixed(1)}" cy="${y}" rx="3" ry="3.6" fill="${c}"/>`).join('')}`;
    }).join('')}
    ${hl('M26 27H40', 1.2, 0.5)}`],
  // A clear protractor stands on the desk edge; the sun sets through it.
  ['Protractor', -1, k => `${sky(k, 345, 0.26, 0.54, 0.86, 40)}${SUN(k, 50, 58, 8)}
    <path d="M-70 66H170V170H-70Z" fill="oklch(0.34 0.1 330)"/><path d="M-70 66H170" stroke="oklch(0.5 0.12 335)" stroke-width="1.2"/>
    <path d="M22 66A28 28 0 0 1 78 66Z" fill="oklch(0.92 0.05 200 / 0.3)" stroke="oklch(0.98 0.02 200)" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M31 66A19 19 0 0 1 69 66" stroke="oklch(0.98 0.02 200 / 0.8)" stroke-width="1" fill="none"/>
    ${Array.from({ length: 19 }, (_, i) => { const a = Math.PI + i * Math.PI / 18, l = i % 3 ? 2.6 : 5.4; return `<path d="M${(50 + 28 * Math.cos(a)).toFixed(1)} ${(66 + 28 * Math.sin(a)).toFixed(1)}L${(50 + (28 - l) * Math.cos(a)).toFixed(1)} ${(66 + (28 - l) * Math.sin(a)).toFixed(1)}" stroke="oklch(0.98 0.02 200)" stroke-width="0.8"/>`; }).join('')}
    <path d="M50 66L64 41.8" stroke="oklch(0.36 0.12 345)" stroke-width="1.6" stroke-linecap="round"/><path d="M50 66H80" stroke="oklch(0.36 0.12 345)" stroke-width="1.6"/>
    <path d="M59 66A9 9 0 0 0 54.5 58.2" stroke="oklch(0.92 0.16 95)" stroke-width="1.6" fill="none"/>
    <circle cx="50" cy="66" r="2" fill="oklch(0.98 0.02 200)"/>${hl('M27 57Q31 46 41 41', 1.6, 0.6)}`],
  // A pyramid on the dunes at sunset: lit face, shadow face.
  ['Pyramid', 1, k => `${sky(k, 345, 0.3, 0.6, 0.88, 55)}${SUN(k, 76, 34, 6)}
    <path d="${P([[10, 78], [20, 62], [30, 76]])}" fill="oklch(0.6 0.1 45)"/>
    <path d="M-70 78Q0 72 50 77T170 74V170H-70Z" fill="oklch(0.74 0.1 70)"/>
    <path d="${P([[50, 22], [22, 78], [56, 80]])}" fill="oklch(0.84 0.1 75)"/><path d="${P([[50, 22], [56, 80], [82, 74]])}" fill="oklch(0.54 0.1 40)"/>
    ${[36, 50, 64].map(y => { const t = (y - 22) / 58; return `<path d="M${(50 - 28 * t).toFixed(1)} ${(22 + 56 * t).toFixed(1)}L${(50 + 6 * t).toFixed(1)} ${y}" stroke="oklch(0.7 0.1 65)" stroke-width="0.8"/>`; }).join('')}
    <path d="M-70 90Q30 82 170 92" stroke="oklch(0.84 0.08 75)" stroke-width="1.4" fill="none"/>`],
  // A honeycomb, its cells capped and brimming, one dripping.
  ['Honeycomb', -1, k => {
    const R = 7, hex = (cx, cy) => P(Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }));
    const cells = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2) cells.push([50 + R * Math.sqrt(3) * (q + r / 2), 48 + R * 1.5 * r, (q * 3 + r * 5 + 20) % 4]);
    return `${sky(k, 345, 0.3, 0.52, 0.82, 60)}${glow(k, 50, 48, 28, 'oklch(0.9 0.16 80)', 0.45)}
      ${cells.map(([x, y, n]) => `<path d="${hex(x, y)}" fill="${['oklch(0.74 0.16 70)', 'oklch(0.9 0.1 90)', 'oklch(0.66 0.17 60)', 'oklch(0.8 0.15 78)'][n]}" stroke="oklch(0.93 0.08 90)" stroke-width="1.4" stroke-linejoin="round"/>`).join('')}
      <path d="M53 76Q54 82 52 86Q50 90 52 92Q56 92 55 87Q54 82 58 76Z" fill="oklch(0.74 0.16 70)"/>
      ${hl('M28 38Q32 32 38 31', 1.6, 0.6)}`;
  }],
  // A sunflower whose seeds spiral out at the golden angle.
  ['Sunflower', 1, k => `${sky(k, 345, 0.44, 0.7, 0.92, 85)}${SUN(k, 82, 18, 5)}
    <path d="M50 60Q52 100 48 170" stroke="oklch(0.5 0.14 140)" stroke-width="3.4" fill="none"/><path d="M50 82Q64 72 74 80Q64 90 50 84Z" fill="oklch(0.56 0.15 140)"/>
    ${Array.from({ length: 22 }, (_, i) => { const a = i * 360 / 22; return `<ellipse cx="50" cy="${44 - 22}" rx="4" ry="9" transform="rotate(${a.toFixed(1)} 50 44)" fill="${i % 2 ? 'oklch(0.84 0.17 85)' : 'oklch(0.88 0.16 95)'}"/>`; }).join('')}
    <circle cx="50" cy="44" r="17" fill="oklch(0.36 0.07 50)"/>
    ${Array.from({ length: 120 }, (_, i) => { const a = i * 2.39996, r = 1.45 * Math.sqrt(i + 0.5); return `<circle cx="${(50 + r * Math.cos(a)).toFixed(1)}" cy="${(44 + r * Math.sin(a)).toFixed(1)}" r="0.8" fill="oklch(0.62 0.1 65)"/>`; }).join('')}`],
  // A fractal tree, each branch splitting in two, on a hill at dusk.
  ['Fractal tree', -1, k => {
    const out = [], tips = [];
    const grow = (x, y, a, l, w, d) => {
      const x2 = x + l * Math.cos(a), y2 = y + l * Math.sin(a);
      out.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${SIL}" stroke-width="${Math.max(w, 0.7).toFixed(1)}" stroke-linecap="round"/>`);
      if (d === 0) { tips.push([x2, y2]); return; }
      grow(x2, y2, a - 0.38, l * 0.74, w * 0.68, d - 1);
      grow(x2, y2, a + 0.38, l * 0.74, w * 0.68, d - 1);
    };
    grow(50, 86, -Math.PI / 2, 17, 4.4, 6);
    return `${sky(k, 345, 0.2, 0.4, 0.68, 300)}${glow(k, 50, 84, 22, 'oklch(0.9 0.12 60)', 0.4)}${dots([[16, 20], [84, 16], [70, 10]])}
      <path d="M-70 94Q0 84 50 86T170 92V170H-70Z" fill="${SIL}"/>${out.join('')}
      <g fill="oklch(0.86 0.12 350)">${tips.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4"/>`).join('')}</g>`;
  }],
];
