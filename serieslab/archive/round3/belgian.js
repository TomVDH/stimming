import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // A head of witloof on a wooden board, lit from a window.
  ['Endive', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.26 0.05 60)'], [0.6, 'oklch(0.42 0.08 72)'], [1, 'oklch(0.6 0.1 72)']])}"/>
    ${glow(k, 28, 22, 20, 'oklch(0.96 0.1 85)', 0.5)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.34 0.06 50)"/>
    <rect x="16" y="76" width="68" height="8" rx="3" fill="oklch(0.62 0.1 62)"/><rect x="16" y="76" width="68" height="2.4" rx="1.2" fill="oklch(0.74 0.1 68)"/>
    <ellipse cx="55" cy="77" rx="15" ry="2" fill="oklch(0.36 0.07 50 / 0.5)"/>
    <path d="M50 16Q63 26 64 50Q64 70 57 78H43Q36 70 36 50Q37 26 50 16Z" fill="${k.lin([[0, 'oklch(0.86 0.14 110)'], [0.3, 'oklch(0.95 0.06 100)'], [1, 'oklch(0.97 0.02 90)']])}"/>
    <path d="M50 16Q63 26 64 50Q64 70 57 78H52Q58 66 58 48Q57 28 50 16Z" fill="oklch(0.84 0.05 95)"/>
    <path d="M50 16Q43 30 43 54Q43 70 47 78" stroke="oklch(0.82 0.06 100)" stroke-width="1.2" fill="none"/>
    <path d="M50 16Q44 22 42 32Q46 26 50 26Q54 26 58 32Q56 22 50 16Z" fill="oklch(0.82 0.15 115)"/>
    ${hl('M40 42Q40 30 45 24', 1.6, 0.6)}`],
  // A stalk of sprouts standing in a frosted winter field, low sun.
  ['Sprouts', -1, k => {
    const sprout = k.rad([[0, 'oklch(0.86 0.14 125)'], [1, 'oklch(0.54 0.14 140)']], 0.35, 0.35, 0.75);
    const side = Array.from({ length: 9 }, (_, i) => { const s = i % 2 ? 1 : -1; return `<circle cx="${f(50 + s * 5.2)}" cy="${32 + i * 6}" r="${f(3.8 + i * 0.15)}" fill="${sprout}"/>`; }).join('');
    const front = [38, 50, 62, 74].map((y, i) => `<circle cx="50" cy="${y}" r="${f(3.8 + i * 0.3)}" fill="${sprout}"/>`).join('');
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.58 0.06 245)'], [0.6, 'oklch(0.82 0.08 72)'], [1, 'oklch(0.94 0.06 85)']])}"/>${SUN(k, 76, 60, 5)}
      <path d="M-70 72Q20 68 50 72T170 70V170H-70Z" fill="oklch(0.86 0.03 230)"/>
      <path d="M50 73L-70 120M50 73L0 170M50 73L100 170M50 73L170 120" stroke="oklch(0.74 0.04 230)" stroke-width="1.2"/>
      ${dots([[22, 80, 0.8], [30, 86, 0.8], [70, 84, 0.8], [80, 78, 0.8]], 0.9)}
      ${[-60, -30, 0, 30, 60].map(a => `<ellipse cx="50" cy="20" rx="5" ry="9" transform="rotate(${a} 50 29)" fill="oklch(0.48 0.08 170)"/>`).join('')}
      <path d="M47 86L47.6 26H52.4L53 86Z" fill="oklch(0.74 0.08 135)"/>${side}${front}`;
  }],
  // Three cuberdons, the purple sweet cones, on white paper.
  ['Cuberdon', -1, k => {
    const body = k.rad([[0, 'oklch(0.6 0.2 340)'], [0.7, 'oklch(0.42 0.18 330)'], [1, 'oklch(0.3 0.13 320)']], 0.4, 0.55, 0.7);
    const cone = (x, b, s, a) => {
      const p = (dx, dy) => `${f(x + dx * s)} ${f(b + dy * s)}`;
      return `<g transform="rotate(${a} ${x} ${b})"><path d="M${p(0, -40)}Q${p(6, -18)} ${p(13, -9)}Q${p(17, 0)} ${p(0, 1)}Q${p(-17, 0)} ${p(-13, -9)}Q${p(-6, -18)} ${p(0, -40)}Z" fill="${body}"/>
        <path d="M${p(-4, -24)}Q${p(-9, -10)} ${p(-10, -4)}" stroke="oklch(1 0 0 / 0.55)" stroke-width="${f(1.8 * s)}" fill="none" stroke-linecap="round"/></g>`;
    };
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.7 0.1 50)'], [0.6, 'oklch(0.86 0.1 72)'], [1, 'oklch(0.95 0.06 90)']])}"/>
      ${glow(k, 50, 52, 24, 'oklch(0.98 0.08 90)', 0.6)}
      <path d="M-70 74H170V170H-70Z" fill="oklch(0.56 0.1 50)"/>
      <path d="M8 76L92 72L96 90L4 94Z" fill="oklch(0.97 0.015 90)"/>
      ${cone(32, 80, 0.7, -14)}${cone(68, 80, 0.7, 12)}${cone(50, 83, 1.15, 0)}`;
  }],
  // A moated castle by night, one window lit in the keep.
  ['Castle', -1, k => {
    const S = 'oklch(0.26 0.04 290)';
    const cren = (x0, x1, y, n) => { const w = (x1 - x0) / (2 * n - 1); return Array.from({ length: n }, (_, i) => `<rect x="${f(x0 + i * 2 * w)}" y="${f(y - 3)}" width="${f(w)}" height="3.4" fill="${S}"/>`).join(''); };
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.24 0.06 285)'], [0.55, 'oklch(0.42 0.08 320)'], [1, 'oklch(0.72 0.12 72)']])}"/>${STARS}${MOON(k, 76, 22, 5)}
      <rect x="20" y="54" width="60" height="26" fill="${S}"/>${cren(20, 80, 54, 8)}
      <rect x="18" y="42" width="12" height="38" fill="${S}"/>${cren(18, 30, 42, 3)}
      <rect x="70" y="42" width="12" height="38" fill="${S}"/>${cren(70, 82, 42, 3)}
      <rect x="38" y="28" width="24" height="52" fill="${S}"/>${cren(38, 62, 28, 4)}
      <path d="M44 80V70Q50 63 56 70V80Z" fill="oklch(0.16 0.03 280)"/>
      <path d="M23.4 50h1.6v6h-1.6zM75 50h1.6v6h-1.6z" fill="oklch(0.16 0.03 280)"/>
      ${glow(k, 50, 42, 10, 'oklch(0.9 0.14 80)', 0.5)}<path d="M46 38h2.6v8h-2.6zM51.4 38h2.6v8h-2.6z" fill="oklch(0.92 0.14 85)"/>
      <rect x="-70" y="80" width="240" height="100" fill="oklch(0.3 0.06 290)"/>
      <rect x="20" y="81" width="60" height="8" fill="oklch(0.22 0.04 290 / 0.6)" filter="${k.blur}"/>
      <path d="M46 84h8M47 88h6" stroke="oklch(0.92 0.14 85 / 0.6)" stroke-width="1.2" stroke-linecap="round"/>`;
  }],
];
