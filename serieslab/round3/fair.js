import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const RED = 'oklch(0.62 0.22 20)', CREAM = 'oklch(0.97 0.01 90)', YELLOW = 'oklch(0.9 0.16 95)';

export default [
  // A cloud of candy floss on a striped paper cone, against a sunny sky.
  ['Candy floss', 1, k => `${sky(k, 5, 0.42, 0.68, 0.92, 70)}
    ${glow(k, 50, 38, 26, 'oklch(0.98 0.08 95)', 0.5)}
    <path d="${P([[46, 50], [54, 50], [51.4, 88], [48.6, 88]])}" fill="${CREAM}"/>
    <path d="M46.6 58L53.4 54M47.2 66L52.8 62.6M47.8 74L52.2 71.2M48.4 82L51.6 80" stroke="${RED}" stroke-width="1.8"/>
    <g fill="oklch(0.84 0.12 355)">${[[50, 40, 18], [36, 44, 11], [64, 44, 11], [42, 28, 11], [58, 28, 11], [50, 22, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <g fill="oklch(0.92 0.08 355)">${[[44, 30, 7], [56, 26, 5], [36, 42, 5], [52, 38, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    ${hl('M34 34Q36 24 44 20', 1.8, 0.7)}`],
  // A high striker at dusk: the puck halfway up, the bell lit at the top.
  ['High striker', -1, k => `${sky(k, 0, 0.2, 0.38, 0.62, 330)}
    <path d="M-70 84H170V170H-70Z" fill="${SIL}"/>
    <rect x="43" y="22" width="14" height="62" fill="oklch(0.3 0.06 300)"/>
    ${['oklch(0.62 0.22 20)', 'oklch(0.74 0.19 45)', 'oklch(0.88 0.16 95)', 'oklch(0.74 0.18 145)', 'oklch(0.66 0.15 230)'].map((c, i) => `<rect x="45" y="${25 + i * 11}" width="10" height="9" fill="${c}"/>`).join('')}
    <path d="M50 24V82" stroke="${SIL}" stroke-width="1.6"/><rect x="45.6" y="46" width="8.8" height="5" rx="1.6" fill="${CREAM}"/>
    ${glow(k, 50, 16, 12, 'oklch(0.95 0.15 90)', 0.6)}<path d="M43 20Q43 10 50 10Q57 10 57 20Z" fill="oklch(0.86 0.15 85)"/><rect x="42" y="19" width="16" height="3" rx="1" fill="oklch(0.7 0.13 70)"/>
    <rect x="38" y="80" width="24" height="6" rx="1.4" fill="${RED}"/>
    <g transform="rotate(14 72 82)"><rect x="70.6" y="48" width="2.8" height="34" fill="oklch(0.7 0.1 65)"/><rect x="65" y="42" width="14" height="9" rx="2" fill="${RED}"/></g>`],
  // A helter skelter on a bright morning, its slide wound round the tower.
  ['Helter skelter', 1, k => `${sky(k, 5, 0.46, 0.72, 0.92, 60)}${SUN(k, 78, 24, 5)}
    <path d="M-70 84Q20 80 60 84T170 82V170H-70Z" fill="oklch(0.6 0.14 145)"/>
    <path d="${P([[40, 30], [60, 30], [62, 84], [38, 84]])}" fill="${CREAM}"/>
    ${[44, 50, 56].map(x => `<path d="${P([[x - 0.8, 30], [x + 2, 30], [x + 2.6, 84], [x - 0.4, 84]])}" fill="${RED}"/>`).join('')}
    <path d="${P([[50, 12], [65, 30], [35, 30]])}" fill="${RED}"/><path d="${P([[50, 12], [65, 30], [57, 30]])}" fill="oklch(0.52 0.2 18)"/>
    ${[40, 54, 68].map(y => `<path d="M35 ${y}L65 ${y - 8}V${y - 2.4}L35 ${y + 5.6}Z" fill="${YELLOW}"/><path d="M35 ${y + 5.6}L65 ${y - 2.4}" stroke="oklch(0.7 0.15 70)" stroke-width="1"/>`).join('')}
    <path d="M35 82L65 74V79.6Q74 84 82 86H60L35 87.6Z" fill="${YELLOW}"/>`],
  // A goldfish won at the fair, in a tied bag of water, a lamp behind it.
  ['Goldfish', -1, k => `${sky(k, 8, 0.22, 0.42, 0.68, 40)}
    ${dots([[18, 70, 1.6], [80, 22, 1.4], [84, 76, 1.8], [20, 30, 1.2]], 0.5)}
    ${glow(k, 50, 56, 24, 'oklch(0.95 0.12 85)', 0.45)}
    <path d="M50 26V-10" stroke="${CREAM}" stroke-width="1"/>
    <path d="M28.4 50Q50 45 71.6 50Q78 74 50 82Q22 74 28.4 50Z" fill="oklch(0.78 0.1 215 / 0.7)"/>
    <path d="M50 30Q42 34 30 50Q22 74 50 82Q78 74 70 50Q58 34 50 30Z" fill="oklch(0.98 0.01 220 / 0.16)" stroke="${CREAM}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M45 24L50 30L55 24Z" fill="oklch(0.98 0.01 220 / 0.3)" stroke="${CREAM}" stroke-width="1.2" stroke-linejoin="round"/><rect x="47.6" y="28" width="4.8" height="3.4" rx="1" fill="${RED}"/>
    <path d="M60 64L67 58V71Z" fill="oklch(0.72 0.19 50)"/><ellipse cx="51" cy="64" rx="10" ry="6" fill="oklch(0.72 0.19 50)"/><path d="M48 58Q52 54 55 58Z" fill="oklch(0.66 0.19 45)"/>
    <circle cx="45" cy="63" r="1.3" fill="${SIL}"/>
    ${[[40, 56, 1.6], [42, 50, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${CREAM}" stroke-width="0.8"/>`).join('')}
    ${hl('M33 54Q30 66 36 74', 1.8, 0.6)}`],
  // A roll of fair tickets unspooling in the afternoon sun.
  ['Ticket', 1, k => `${sky(k, 10, 0.36, 0.6, 0.88, 50)}${SUN(k, 76, 74, 6)}
    <g transform="rotate(-18 44 50)">
      <rect x="44" y="40" width="48" height="16" rx="1" fill="${RED}"/>
      <path d="M58 40V56M74 40V56" stroke="${CREAM}" stroke-width="1.2" stroke-dasharray="1.6 1.6"/>
      ${[66, 82].map(x => `<path d="${P(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.2 : 5; return [x + r * Math.cos(a), 48 + r * Math.sin(a)]; }))}" fill="${YELLOW}"/>`).join('')}
    </g>
    <circle cx="36" cy="56" r="17" fill="${RED}"/><circle cx="36" cy="56" r="13" fill="oklch(0.54 0.2 18)"/>
    <circle cx="36" cy="56" r="12" fill="none" stroke="oklch(0.66 0.2 22)" stroke-width="1"/><circle cx="36" cy="56" r="8" fill="none" stroke="oklch(0.66 0.2 22)" stroke-width="1"/>
    <circle cx="36" cy="56" r="5" fill="${CREAM}"/><circle cx="36" cy="56" r="3" fill="oklch(0.6 0.08 40)"/>
    ${hl('M22 50Q24 42 32 40', 1.8, 0.6)}`],
  // A roller-coaster loop at night, one car of lamps at the top.
  ['Coaster', -1, k => `${sky(k, 350, 0.12, 0.24, 0.46, 10)}${STARS}
    <path d="M30 84L36 62M70 84L64 62M50 84V64M22 84L26 72M78 84L74 72" stroke="oklch(0.36 0.06 320)" stroke-width="1.6"/>
    <path d="M-20 82Q26 82 42 64A20 20 0 1 1 58 64Q74 82 120 82" stroke="${SIL}" stroke-width="4.4" fill="none"/>
    <path d="M-20 82Q26 82 42 64A20 20 0 1 1 58 64Q74 82 120 82" stroke="oklch(0.7 0.16 10)" stroke-width="1.4" fill="none"/>
    <path d="M-70 84H170V170H-70Z" fill="${SIL}"/>
    ${glow(k, 50, 19, 10, 'oklch(0.95 0.14 90)', 0.6)}<rect x="42" y="16.4" width="16" height="7" rx="2.4" fill="${YELLOW}"/><path d="M44 23.4H56" stroke="${SIL}" stroke-width="1.4"/>
    ${dots([[30.6, 46], [33, 34], [41, 26.4], [59, 26.4], [67, 34], [69.4, 46], [64, 58], [36, 58]], 0.9)}`],
  // A dodgem in the warm light of its pavilion, the pole up to the mesh.
  ['Dodgem', 1, k => `${sky(k, 15, 0.26, 0.5, 0.78, 50)}
    <rect x="-70" y="-70" width="240" height="86" fill="oklch(0.26 0.04 300)"/>
    <path d="M-70 16H170" stroke="oklch(0.42 0.06 300)" stroke-width="1.6"/>
    ${[22, 36, 50, 64, 78].map((x, i) => `${glow(k, x, 17, 4, 'oklch(0.95 0.14 85)', 0.6)}<circle cx="${x}" cy="17" r="1.8" fill="${i % 2 ? YELLOW : 'oklch(0.97 0.06 95)'}"/>`).join('')}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.5 0.02 260)"/><path d="M-70 82L170 78" stroke="oklch(0.62 0.02 260)" stroke-width="1"/>
    <path d="M67 52L70 16" stroke="${SIL}" stroke-width="1.6"/><path d="M66 18H74" stroke="${SIL}" stroke-width="1.4"/>
    <path d="M24 70Q22 58 32 56H44L50 50H66Q76 52 78 62V70Z" fill="oklch(0.62 0.22 22)"/>
    <path d="M32 56H44L50 50H52V60H32Z" fill="oklch(0.3 0.04 280)"/>
    <path d="M40 48L44 56" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="39.4" cy="47" rx="4" ry="1.8" fill="${SIL}"/>
    <rect x="19" y="68" width="62" height="8" rx="4" fill="${SIL}"/>
    ${hl('M54 53H66Q72 54 74 58', 1.6, 0.6)}`],
  // A tightrope walker crossing in the spotlight under a dark tent.
  ['Tightrope', -1, k => `${sky(k, 350, 0.14, 0.26, 0.42, 340)}
    ${Array.from({ length: 6 }, (_, i) => `<path d="${P([[50, -40], [-40 + i * 36, 100], [-22 + i * 36, 100]])}" fill="oklch(0.34 0.12 15 / 0.35)"/>`).join('')}
    <path d="${P([[44, -70], [56, -70], [86, 120], [14, 120]])}" fill="oklch(0.95 0.1 90 / 0.18)"/>
    ${glow(k, 50, 46, 18, 'oklch(0.95 0.12 90)', 0.45)}
    <path d="M-70 64H170" stroke="${CREAM}" stroke-width="1.2"/>
    <path d="M16 42Q50 58 84 42" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="30" r="4" fill="${SIL}"/>
    <path d="M46.4 36H53.6L52.4 50H47.6Z" fill="${RED}"/>
    <path d="M47 37L38 49M53 37L62 49" stroke="${SIL}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M48.4 50L46 64M51.6 50L55 58L53.6 64" stroke="${SIL}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-70 88H170V170H-70Z" fill="${SIL}"/>`],
];
