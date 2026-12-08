import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const f = n => n.toFixed(1);

export default [
  // A round stained-glass window, lit from behind, in a dim stone wall.
  ['Rose window', 1, k => {
    const C = ['oklch(0.62 0.22 27)', 'oklch(0.62 0.16 250)', 'oklch(0.86 0.16 92)', 'oklch(0.66 0.16 150)'];
    const wedges = Array.from({ length: 8 }, (_, i) => {
      const [x0, y0] = pt(50, 46, 24, i * 45 - 90), [x1, y1] = pt(50, 46, 24, i * 45 - 45);
      return `<path d="M50 46L${f(x0)} ${f(y0)}A24 24 0 0 1 ${f(x1)} ${f(y1)}Z" fill="${C[i % 4]}"/>`;
    }).join('');
    const petals = Array.from({ length: 8 }, (_, i) => { const [x, y] = pt(50, 46, 15, i * 45 - 67.5); return `<circle cx="${f(x)}" cy="${f(y)}" r="4.6" fill="${C[(i + 2) % 4]}" stroke="${SIL}" stroke-width="1.2"/>`; }).join('');
    const spokes = Array.from({ length: 8 }, (_, i) => { const [x, y] = pt(50, 46, 24, i * 45 - 90); return `M50 46L${f(x)} ${f(y)}`; }).join('');
    return `${sky(k, 200, 0.18, 0.3, 0.46, 220)}
      <path d="M-70 86H170V170H-70Z" fill="oklch(0.24 0.04 230)"/>
      ${glow(k, 50, 46, 34, 'oklch(0.92 0.1 200)', 0.45)}
      <circle cx="50" cy="46" r="29" fill="oklch(0.5 0.03 230)"/><circle cx="50" cy="46" r="29" fill="none" stroke="oklch(0.62 0.03 230)" stroke-width="1.4"/>
      <circle cx="50" cy="46" r="24.6" fill="${SIL}"/>${wedges}
      <path d="${spokes}" stroke="${SIL}" stroke-width="1.6"/>${petals}
      <circle cx="50" cy="46" r="6.4" fill="oklch(0.94 0.12 92)" stroke="${SIL}" stroke-width="1.6"/>
      <circle cx="50" cy="46" r="24" fill="none" stroke="${SIL}" stroke-width="1.6"/>`;
  }],
  // A mirror ball turns over a dark floor; a spot catches its upper side.
  ['Mirror ball', -1, k => {
    const tiles = [];
    for (let la = -72; la <= 72; la += 16) for (let lo = -72; lo <= 72; lo += 16) {
      const cl = Math.cos(la * Math.PI / 180), x = 50 + 22 * cl * Math.sin(lo * Math.PI / 180), y = 46 + 22 * Math.sin(la * Math.PI / 180);
      const w = 5.2 * cl * Math.cos(lo * Math.PI / 180), h = 5.2 * cl;
      const lit = 0.42 + 0.5 * Math.max(0, (-(x - 50) - (y - 46)) / 44) + ((la * 7 + lo * 13) % 5 === 0 ? 0.2 : 0);
      tiles.push(`<rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${f(Math.max(w - 0.8, 0.6))}" height="${f(h - 0.8)}" fill="oklch(${Math.min(lit, 0.97).toFixed(2)} 0.04 210)"/>`);
    }
    return `${sky(k, 200, 0.12, 0.22, 0.36, 250)}
      <path d="M-70 82H170V170H-70Z" fill="oklch(0.18 0.05 250)"/>
      <g filter="${k.blur}"><ellipse cx="24" cy="86" rx="5" ry="1.6" fill="oklch(0.9 0.1 200 / 0.8)"/><ellipse cx="70" cy="90" rx="6" ry="1.8" fill="oklch(0.86 0.12 330 / 0.8)"/><ellipse cx="84" cy="30" rx="2.4" ry="3.4" fill="oklch(0.9 0.1 200 / 0.7)"/><ellipse cx="16" cy="40" rx="2.4" ry="3.4" fill="oklch(0.9 0.12 90 / 0.6)"/></g>
      <path d="M50 -70V24" stroke="oklch(0.6 0.02 250)" stroke-width="1"/><rect x="47" y="21" width="6" height="4" rx="1" fill="oklch(0.6 0.02 250)"/>
      <circle cx="50" cy="46" r="22.4" fill="oklch(0.3 0.03 240)"/>${tiles.join('')}
      ${glow(k, 40, 36, 6, 'oklch(0.97 0.08 200)', 0.6)}`;
  }],
  // A fibre-optic lamp at night: a fountain of strands, each tip lit.
  ['Fibre lamp', 1, k => {
    const C = ['oklch(0.86 0.14 200)', 'oklch(0.78 0.18 320)', 'oklch(0.82 0.14 260)', 'oklch(0.9 0.14 170)'];
    const tips = Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * 13 * Math.PI / 180; return [50 + 32 * Math.sin(a), 60 - 36 * Math.cos(a) + 8 * Math.sin(Math.abs(a)) ** 2, C[i % 4], a]; });
    return `${sky(k, 200, 0.14, 0.26, 0.42, 230)}
      ${glow(k, 50, 34, 30, 'oklch(0.86 0.12 220)', 0.35)}
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.2 0.05 240)"/>
      <g fill="none" stroke-width="0.8" stroke-linecap="round">${tips.map(([x, y, c, a]) => `<path d="M50 60Q${f(50 + 14 * Math.sin(a))} ${f(30 - 4 * Math.abs(a))} ${f(x)} ${f(y)}" stroke="${c}" stroke-opacity="0.75"/>`).join('')}</g>
      <g filter="${k.blur}">${tips.map(([x, y, c]) => `<circle cx="${f(x)}" cy="${f(y)}" r="3.6" fill="${c}"/>`).join('')}</g>
      ${tips.map(([x, y, c]) => `<circle cx="${f(x)}" cy="${f(y)}" r="1.8" fill="${c}"/><circle cx="${f(x)}" cy="${f(y)}" r="0.8" fill="white"/>`).join('')}
      <path d="M38 86L44 62H56L62 86Z" fill="oklch(0.3 0.03 260)"/><rect x="42" y="58" width="16" height="5" rx="1.6" fill="oklch(0.5 0.03 250)"/>
      ${hl('M42 82L46 66', 1.4, 0.35)}`;
  }],
  // Glass on the end of a blowpipe, white-hot and swelling, the furnace mouth behind.
  ['Blowpipe', -1, k => `${sky(k, 200, 0.16, 0.28, 0.44, 210)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.22 0.04 230)"/>
    <path d="M54 84V36Q54 14 74 14Q94 14 94 36V84Z" fill="oklch(0.32 0.03 240)"/>
    ${glow(k, 72, 30, 10, 'oklch(0.86 0.17 55)', 0.5)}<circle cx="72" cy="30" r="7.4" fill="oklch(0.18 0.03 250)"/><circle cx="72" cy="30" r="5" fill="oklch(0.88 0.15 65)"/>
    <path d="M-40 116L38 66" stroke="oklch(0.5 0.02 260)" stroke-width="3" stroke-linecap="round"/><path d="M-40 116L14 81" stroke="${SIL}" stroke-width="5.4" stroke-linecap="round"/>
    ${glow(k, 50, 54, 18, 'oklch(0.85 0.18 50)', 0.45)}
    <path d="M36 67Q40 66 42 62A13 13 0 1 0 39 58Q38 62 34 64Z" fill="${k.rad([[0, 'oklch(0.99 0.08 95)'], [0.5, 'oklch(0.88 0.16 75)'], [0.85, 'oklch(0.7 0.21 40)'], [1, 'oklch(0.58 0.2 30)']], 0.56, 0.42, 0.6)}"/>
    ${hl('M44 44Q47 40 52 40', 1.6, 0.6)}`],
  // A crystal chandelier at dusk: five lamps lit, crystal drops below.
  ['Chandelier', 1, k => {
    const drop = (x, y, s = 1) => `<path d="M${x} ${y}Q${f(x + 3.4 * s)} ${f(y + 5 * s)} ${x} ${f(y + 9 * s)}Q${f(x - 3.4 * s)} ${f(y + 5 * s)} ${x} ${y}Z" fill="oklch(0.94 0.06 200)"/>`;
    const lamps = [[20, 44], [34, 50], [50, 52], [66, 50], [80, 44]];
    return `${sky(k, 200, 0.24, 0.42, 0.66, 260)}
      ${glow(k, 50, 50, 34, 'oklch(0.95 0.11 85)', 0.4)}
      <path d="M50 -70V40" stroke="${SIL}" stroke-width="1.6"/><ellipse cx="50" cy="44" rx="5" ry="7" fill="${SIL}"/>
      <path d="M20 48Q50 82 80 48M34 54Q50 70 66 54" stroke="${SIL}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M50 50V62" stroke="${SIL}" stroke-width="2.6"/>
      ${[[29, 62], [40, 66.6], [50, 67.6], [60, 66.6], [71, 62]].map(([x, y], i) => `<path d="M${x} ${y}V${y + 3}" stroke="${SIL}" stroke-width="0.8"/>${drop(x, y + 3, i === 2 ? 1.4 : 1)}`).join('')}
      ${lamps.map(([x, y]) => `<path d="M${x - 3.6} ${y + 4}H${x + 3.6}L${x + 2} ${y + 7}H${x - 2}Z" fill="${SIL}"/>${glow(k, x, y, 6, 'oklch(0.96 0.12 88)', 0.8)}<ellipse cx="${x}" cy="${y}" rx="2.8" ry="4" fill="oklch(0.98 0.08 92)"/>`).join('')}
      ${hl('M27 72Q22 60 22 56', 1, 0.3)}`;
  }],
  // A glass marble in the sun; its shadow holds a bright spot of focused light.
  ['Marble', -1, k => `${sky(k, 200, 0.52, 0.76, 0.94, 190)}${SUN(k, 24, 20, 6)}
    <path d="M-70 60H170V170H-70Z" fill="${k.lin([[0, 'oklch(0.88 0.04 80)'], [0.4, 'oklch(0.76 0.05 70)']])}"/>
    <ellipse cx="60" cy="72" rx="20" ry="6.4" fill="oklch(0.5 0.08 210 / 0.45)"/>
    ${glow(k, 64, 72, 6, 'oklch(0.98 0.1 95)', 0.9)}<ellipse cx="64" cy="72" rx="3.6" ry="1.8" fill="oklch(0.99 0.06 95)"/>
    <circle cx="46" cy="50" r="20" fill="${k.rad([[0, 'oklch(0.96 0.04 200 / 0.6)'], [0.8, 'oklch(0.74 0.1 210 / 0.75)'], [1, 'oklch(0.5 0.12 220 / 0.9)']], 0.4, 0.38, 0.65)}"/>
    <path d="M30 58Q38 34 46 49Q54 64 62 40Q62 68 46 53Q38 44 30 58Z" fill="oklch(0.66 0.2 35)"/><path d="M38 36Q60 40 47 50Q36 58 54 66Q32 66 45 51Q56 42 38 36Z" fill="oklch(0.58 0.17 255)"/>
    <circle cx="46" cy="50" r="20" fill="none" stroke="oklch(0.98 0.02 200 / 0.8)" stroke-width="1"/>
    ${hl('M32 42Q35 34 43 32', 2.2, 0.85)}`],
];
