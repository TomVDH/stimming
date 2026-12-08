import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // The grain terminal's silos on the inlet at sunrise, mountains behind.
  ['Silos', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.48 0.08 225)'], [0.6, 'oklch(0.8 0.1 165)'], [1, 'oklch(0.95 0.09 95)']])}"/>${SUN(k, 20, 46, 5)}
    <path d="M-70 62L-10 48L14 56L36 44L60 54L86 46L170 60V170H-70Z" fill="oklch(0.66 0.06 210)"/>
    <rect x="-70" y="74" width="240" height="100" fill="${k.lin([[0, 'oklch(0.6 0.08 190)'], [0.3, 'oklch(0.38 0.07 220)']])}"/>
    <rect x="26" y="76" width="48" height="10" fill="oklch(0.86 0.03 85 / 0.35)" filter="${k.blur}"/>
    <path d="M12 78h8M16 82h6" stroke="oklch(0.97 0.08 95 / 0.7)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M69 24L92 50" stroke="oklch(0.62 0.03 80)" stroke-width="3"/><path d="M86 44V74M78 35V74" stroke="${SIL}" stroke-width="1.2"/>
    ${Array.from({ length: 6 }, (_, i) => { const x = 26 + i * 8; return `<rect x="${x}" y="36" width="8" height="38" fill="oklch(0.86 0.03 85)"/><rect x="${x + 5}" y="36" width="3" height="38" fill="oklch(0.72 0.03 80)"/>`; }).join('')}
    <rect x="25" y="34" width="50" height="3" fill="oklch(0.7 0.03 80)"/>
    <rect x="56" y="18" width="13" height="17" fill="oklch(0.8 0.03 80)"/><rect x="65" y="18" width="4" height="17" fill="oklch(0.66 0.03 80)"/>
    <path d="M58.6 22h2.6v4h-2.6zM58.6 28h2.6v4h-2.6z" fill="${SIL}"/>
    <rect x="20" y="73" width="60" height="2" fill="${SIL}"/>`],
  // A bike with a front basket on a wet street, the sun out after rain.
  ['Bike', -1, k => {
    const wheel = cx => `<circle cx="${cx}" cy="64" r="11" fill="none" stroke="${SIL}" stroke-width="3"/><circle cx="${cx}" cy="64" r="8.6" fill="none" stroke="oklch(0.85 0.02 250)" stroke-width="1"/>
      ${[0, 60, 120].map(a => { const r = a * Math.PI / 180; return `<path d="M${f(cx - 8.6 * Math.cos(r))} ${f(64 - 8.6 * Math.sin(r))}L${f(cx + 8.6 * Math.cos(r))} ${f(64 + 8.6 * Math.sin(r))}" stroke="oklch(0.85 0.02 250)" stroke-width="0.7"/>`; }).join('')}<circle cx="${cx}" cy="64" r="1.6" fill="${SIL}"/>`;
    return `${sky(k, 165, 0.5, 0.74, 0.92, 120)}${SUN(k, 24, 24, 5)}
      <g fill="oklch(0.7 0.03 230)"><circle cx="72" cy="20" r="8"/><circle cx="82" cy="24" r="7"/><circle cx="62" cy="24" r="6"/><rect x="62" y="22" width="22" height="8" rx="4"/></g>
      <path d="M-70 75H170V170H-70Z" fill="oklch(0.5 0.04 220)"/>
      <ellipse cx="50" cy="82" rx="30" ry="4" fill="oklch(0.82 0.07 165)"/>
      ${wheel(33)}${wheel(67)}
      <circle cx="48" cy="64" r="3.4" fill="none" stroke="${SIL}" stroke-width="1.2"/>
      <path d="M33 64L48 64L44 44ZM44 44L63 43M48 64L64.4 47.6M63 41L67 64" stroke="oklch(0.6 0.2 30)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
      <path d="M44 44L43.2 40" stroke="${SIL}" stroke-width="1.4"/><path d="M38.6 39.4H47.4Q47 41.4 43 41.4Q39 41 38.6 39.4Z" fill="${SIL}"/>
      <path d="M63 41L62 36H66Q69 36 69 39" stroke="${SIL}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="69" cy="37" r="2.2" fill="oklch(0.66 0.2 0)"/><circle cx="74" cy="36" r="2.2" fill="oklch(0.9 0.15 95)"/><circle cx="77" cy="38.4" r="2" fill="oklch(0.66 0.2 0)"/>
      <rect x="66" y="39" width="13" height="9" rx="1.4" fill="oklch(0.62 0.1 70)"/><path d="M66 42.4H79M66 45.4H79" stroke="oklch(0.5 0.08 60)" stroke-width="0.8"/>`;
  }],
];
