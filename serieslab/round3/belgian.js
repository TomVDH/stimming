import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // Nine steel spheres, a cube stood on its corner, shining in the noon sun.
  ['Nine spheres', 1, k => {
    const e = 28, H = e * Math.sqrt(3) / 2, h = e * Math.sqrt(3) / 6, R = e * Math.sqrt(2 / 3), cy = 46, ph = 0.35;
    const ring = (o, y) => [0, 1, 2].map(i => { const a = ph + o + i * 2 * Math.PI / 3; return [50 + R * Math.cos(a), y, Math.sin(a)]; });
    const top = [50, cy - H, 0], up = ring(0, cy - h), lo = ring(Math.PI / 3, cy + h), bot = [50, cy + H, 0], mid = [50, cy, 0];
    const V = [top, ...up, ...lo, bot];
    const E = [...up.map(u => [top, u]), ...lo.map(l => [l, bot]), ...[0, 1, 2].flatMap(i => [[up[i], lo[i]], [up[(i + 1) % 3], lo[i]]]), ...V.map(v => [mid, v])];
    const ball = k.rad([[0, 'oklch(0.98 0.01 250)'], [0.55, 'oklch(0.8 0.02 250)'], [1, 'oklch(0.5 0.03 260)']], 0.36, 0.32, 0.75);
    const tubes = E.map(([a, b]) => `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="oklch(0.66 0.02 250)" stroke-width="2.2"/>`).join('');
    const legs = lo.map(([x, y]) => `<path d="M${f(x)} ${f(y)}L${f(x + (x - 50) * 0.25)} 88" stroke="oklch(0.46 0.02 260)" stroke-width="2.2"/>`).join('');
    const balls = [...V, mid].sort((a, b) => a[2] - b[2]).map(([x, y, z]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(5.8 + z * 0.9)}" fill="${ball}"/>`).join('');
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.46 0.1 50)'], [0.6, 'oklch(0.72 0.14 70)'], [1, 'oklch(0.9 0.1 90)']])}"/>${SUN(k, 22, 20, 5)}
      <path d="M-70 86H170V170H-70Z" fill="oklch(0.52 0.1 135)"/>
      ${legs}<path d="M50 ${f(bot[1])}V88" stroke="oklch(0.46 0.02 260)" stroke-width="3"/>${tubes}${balls}`;
  }],
  // Three stepped gables at sunset, their windows lit.
  ['Gable row', -1, k => {
    const gable = (x0, x1, ys, yp, n, c) => {
      const sw = (x1 - x0) / (2 * n + 1), sh = (ys - yp) / n, L = [[x0, 170], [x0, ys]];
      for (let i = 0; i < n; i++) L.push([x0 + (i + 1) * sw, ys - i * sh], [x0 + (i + 1) * sw, ys - (i + 1) * sh]);
      const Rr = L.slice(1).reverse().map(([x, y]) => [x0 + x1 - x, y]);
      return `<path d="${P([...L, ...Rr, [x1, 170]])}" fill="${c}"/>`;
    };
    const LIT = 'oklch(0.92 0.14 85)', DARK = 'oklch(0.3 0.04 260)';
    const win = (list) => list.map(([x, y, lit]) => `<rect x="${f(x - 2.3)}" y="${y}" width="4.6" height="7" rx="0.8" fill="${lit ? LIT : DARK}"/>`).join('');
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.36 0.1 300)'], [0.6, 'oklch(0.68 0.15 55)'], [1, 'oklch(0.88 0.13 75)']])}"/>
      ${glow(k, 50, 52, 24, 'oklch(0.92 0.14 85)', 0.3)}
      ${gable(14, 38, 46, 30, 3, 'oklch(0.84 0.05 85)')}${gable(62, 86, 44, 26, 3, 'oklch(0.5 0.06 200)')}${gable(36, 64, 40, 14, 4, 'oklch(0.52 0.14 32)')}
      ${win([[21, 52, 0], [31, 52, 1], [21, 64, 1], [31, 64, 0], [69, 50, 1], [79, 50, 0], [69, 62, 0], [79, 62, 1], [43, 46, 1], [50, 46, 0], [57, 46, 1], [43, 58, 0], [50, 58, 1], [57, 58, 1]])}
      <path d="M47.6 30V26Q50 23 52.4 26V30Z" fill="${LIT}"/>
      <path d="M45 86V76Q50 70 55 76V86Z" fill="${DARK}"/><path d="M19 86V76H26V86ZM74 86V76H81V86Z" fill="${DARK}"/>
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.3 0.04 280)"/>`;
  }],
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
  // A cut diamond on dark velvet, catching one beam of light.
  ['Diamond', 1, k => {
    const t = [38, 46, 54, 62].map(x => [x, 34]), g = [24, 42, 50, 58, 76].map(x => [x, 44]), C = [50, 78];
    const crown = [[g[0], t[0], g[1]], [t[0], g[1], t[1]], [g[1], t[1], g[2]], [t[1], g[2], t[2]], [g[2], t[2], g[3]], [t[2], g[3], t[3]], [g[3], t[3], g[4]]];
    const pav = [[g[0], g[1], C], [g[1], g[2], C], [g[2], g[3], C], [g[3], g[4], C]];
    const cc = ['oklch(0.97 0.03 230)', 'oklch(0.82 0.05 240)', 'oklch(0.99 0.05 90)', 'oklch(0.74 0.06 250)'];
    const pc = ['oklch(0.86 0.05 230)', 'oklch(0.66 0.07 250)', 'oklch(0.94 0.08 85)', 'oklch(0.56 0.07 260)'];
    const facet = (pts, c) => `<path d="${P(pts)}" fill="${c}" stroke="oklch(1 0 0 / 0.5)" stroke-width="0.6" stroke-linejoin="round"/>`;
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.16 0.04 300)'], [0.6, 'oklch(0.28 0.06 320)'], [1, 'oklch(0.42 0.08 50)']])}"/>
      <path d="${P([[-70, -70], [-40, -70], [46, 36], [36, 42]])}" fill="oklch(0.98 0.06 90 / 0.14)"/>
      ${glow(k, 50, 48, 30, 'oklch(0.9 0.12 80)', 0.4)}
      <path d="M-70 84Q50 78 170 84V170H-70Z" fill="oklch(0.3 0.08 20)"/>
      <ellipse cx="50" cy="82" rx="10" ry="2" fill="oklch(0.15 0.04 20 / 0.6)"/>
      ${crown.map((p, i) => facet(p, cc[i % 4])).join('')}${pav.map((p, i) => facet(p, pc[i])).join('')}`;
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
  // A bowler hat, and a green apple where the face should be.
  ['Bowler', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.55 0.1 235)'], [0.65, 'oklch(0.82 0.06 200)'], [1, 'oklch(0.93 0.09 80)']])}"/>${SUN(k, 78, 22, 4)}
    <g fill="oklch(0.98 0.02 90)"><circle cx="18" cy="26" r="6"/><circle cx="26" cy="22" r="7"/><circle cx="34" cy="27" r="5"/><rect x="12" y="24" width="28" height="8" rx="4"/>
      <circle cx="72" cy="46" r="5"/><circle cx="80" cy="42" r="6"/><circle cx="88" cy="47" r="4.4"/><rect x="66" y="45" width="28" height="7" rx="3.5"/></g>
    <path d="M8 170V88Q10 76 26 72L40 68H60L74 72Q90 76 92 88V170Z" fill="oklch(0.24 0.03 270)"/>
    <rect x="45" y="62" width="10" height="8" fill="oklch(0.76 0.06 60)"/>
    <path d="M42 68L50 80L58 68Z" fill="oklch(0.97 0.01 90)"/><path d="M48.4 72L50 86L51.6 72Z" fill="oklch(0.55 0.2 27)"/>
    <path d="M40 68L50 86L35 74ZM60 68L50 86L65 74Z" fill="oklch(0.3 0.03 270)"/>
    <ellipse cx="38" cy="52" rx="2.4" ry="4" fill="oklch(0.74 0.06 55)"/><ellipse cx="62" cy="52" rx="2.4" ry="4" fill="oklch(0.74 0.06 55)"/>
    <ellipse cx="50" cy="52" rx="12" ry="15" fill="oklch(0.8 0.06 60)"/>
    <circle cx="50" cy="57" r="11" fill="${k.rad([[0, 'oklch(0.86 0.17 130)'], [1, 'oklch(0.56 0.17 140)']], 0.35, 0.3, 0.8)}"/>
    <path d="M50 46Q50.6 43 52 41" stroke="oklch(0.36 0.06 50)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="55.4" cy="44" rx="3.6" ry="1.6" transform="rotate(-20 55.4 44)" fill="oklch(0.56 0.16 145)"/>
    <path d="M34 37Q34 14 50 14Q66 14 66 37Z" fill="oklch(0.2 0.02 270)"/><rect x="34" y="31" width="32" height="5" fill="oklch(0.3 0.02 270)"/>
    <ellipse cx="50" cy="38" rx="25" ry="3.6" fill="oklch(0.2 0.02 270)"/>
    ${hl('M38 28Q39 19 47 16', 1.4, 0.35)}`],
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
