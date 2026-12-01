// Menu icon: postcard. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 24 110 84"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, loop, kit } = context(svg, 'postcard');
  // East Van postcards: card 1 of the toy as a postcard (icon spike postcard-2, A).
  // Enter: rain falls, the bulbs chase, the windows warm, the road shimmers.
  // The card lifts and tilts after the pointer under a gloss sheen.
  {
    const { clamp, poly, lg, rg, blur, light, body, hook } = kit;
    const svg = $('postcard').querySelector('svg'), u = 'postcard-';
    // The toy's tokens: card 1, East 4th, rain at dusk.
    // Deep indigo sky, ochre house, warm porch light.
    const PAPER = [[0, 'oklch(0.97 0.022 88)'], [1, 'oklch(0.84 0.04 78)']];
    const BACK = [[0, 'oklch(0.99 0.012 90)'], [1, 'oklch(0.86 0.03 80)']];
    const SKY = [[0, 'oklch(0.2 0.08 274)'], [0.62, 'oklch(0.29 0.11 282)'], [1, 'oklch(0.38 0.1 292)']];
    const GABLE_G = [[0, 'oklch(0.5 0.09 92)'], [0.55, 'oklch(0.62 0.11 86)'], [1, 'oklch(0.72 0.13 72)']];
    const POLE_G = [[0, 'oklch(0.72 0.13 62)'], [0.5, 'oklch(0.58 0.12 52)'], [1, 'oklch(0.34 0.07 45)']];
    const STREET_G = [[0, 'oklch(0.2 0.04 280)'], [1, 'oklch(0.1 0.025 275)']];
    const PINE = 'oklch(0.14 0.035 280)', ROOF = 'oklch(0.18 0.03 275)', BARGE = 'oklch(0.36 0.05 80)';
    const PORCH = 'oklch(0.27 0.05 178)', BEAM = 'oklch(0.48 0.09 80)', POST = 'oklch(0.7 0.08 85)';
    const DOOR = 'oklch(0.62 0.21 31)', WARM = 'oklch(0.86 0.13 68)', HOT = 'oklch(0.95 0.09 85)';
    const ATTIC = 'oklch(0.7 0.15 246)', GREENWIN = 'oklch(0.52 0.13 158)', CAT = 'oklch(0.16 0.02 280)';
    const NEIGH_L = 'oklch(0.3 0.03 262)', NEIGH_R = 'oklch(0.3 0.08 338)', NEIGH_R_ROOF = 'oklch(0.2 0.05 330)';
    const LAWN = 'oklch(0.4 0.11 145)', WALK = 'oklch(0.5 0.025 280)', CURB = 'oklch(0.68 0.04 75)', STEP = 'oklch(0.36 0.02 280)';
    const LEAF = ['oklch(0.52 0.13 52)', 'oklch(0.6 0.13 70)', 'oklch(0.44 0.11 40)'];
    // The porch string: five bulbs in the toy's party colours.
    const BULBS = ['oklch(0.7 0.2 28)', 'oklch(0.78 0.17 145)', 'oklch(0.72 0.15 250)', 'oklch(0.88 0.16 90)', 'oklch(0.7 0.2 340)'];
    // The card is 104 by 72; the picture sits 4 in, and 7 at the foot.
    const CW = 52, CH = 36, PX = 48, PT = -32, PB = 29;
    // The lower right corner folds up; the flap shows the card's back.
    const C1 = [37, 36], C2 = [52, 23], FLAP = [40.6, 21.4];
    const CARD = `M-48 -36H48Q52 -36 52 -32V${C2[1]}L${C1[0]} 36H-48Q-52 36 -52 32V-32Q-52 -36 -48 -36Z`;
    const FLAP_D = poly([C1, C2, FLAP]);
    const PIC = `M${-PX} ${PT}H${PX}V${PB}H${-PX}Z`;
    // The house is drawn small, then scaled up to fill the frame.
    const HOUSE_T = 'translate(-3 13) scale(1.22) translate(2 -10)';
    const GABLE = 'M-19 -8L-2 -24L15 -8V-4H-19Z';
    const ROOF_L = 'M-24 -5L-2 -26L-2 -21L-20 -4Z', ROOF_R = 'M20 -5L-2 -26L-2 -21L16 -4Z';
    const SIDE_WALL = 'M15 -8L19 -10V8H15Z';
    const PINES = 'M-22 -42L-15 -4H-29ZM19 -46L26 -8H12ZM46 -38L52 -4H40Z';
    const CAT_D = 'M10.5 5V2.3Q10.5 0.6 11.6 0.4L11.3 -1.4L12.5 -0.3L13.7 -1.4L13.4 0.4Q14.5 0.6 14.5 2.3V5Z';
    // Rain drops repeat every 30 down, so the fall can loop.
    const DROPS = [[-40, -10], [-30, -26], [-20, -2], [-9, -20], [2, -30], [12, -6], [23, -24], [33, -12], [43, -28], [-36, 8], [6, 12], [28, 6]];
    const rainPath = DROPS.flatMap(([x, y]) => [-1, 0, 1].map(k => `M${x} ${y + k * 30}l-1.6 6`)).join('');
    // Each lit thing drops a streak into the wet road.
    const REFL = [[-7.9, 8.5, DOOR, 0.95], [4.3, 15.9, WARM, 0.8], [-21.3, 8.5, GREENWIN, 0.7], [-45, 10, WARM, 0.6], [26, 6, WARM, 0.55], [37, 4, 'oklch(0.62 0.12 55)', 0.75]];
    const ROAD = 19, ROT = -5;
    // The house: ochre gable, porch, red door, warm window.
    const house = `
      <path d="${SIDE_WALL}" fill="oklch(0.36 0.07 88)"/>
      <path d="${GABLE}" fill="url(#${u}gable)"/>
      <path d="${GABLE}" fill="url(#${u}lit)"/>
      <ellipse cx="-2" cy="-14" rx="10" ry="8" fill="url(#${u}blue)"/>
      <path class="attic" d="M-5 -18H1V-11H-5Z" fill="${ATTIC}"/>
      <path d="${ROOF_L}" fill="${ROOF}"/><path d="${ROOF_R}" fill="${ROOF}"/>
      <path d="M-24 -5L-2 -26L20 -5" fill="none" stroke="${BARGE}" stroke-width="1.4" stroke-linejoin="round" opacity="0.85"/>
      <path d="M-21 -2H17V8H-21Z" fill="${PORCH}"/>
      <path d="M-17 -1H-10V5H-17Z" fill="${GREENWIN}"/>
      <path d="M3 -3H19V7H3Z" fill="${WARM}" filter="url(#${u}g3)" opacity="0.85"/>
      <path class="glow" d="M5 -1H17V5.5H5Z" fill="${WARM}"/>
      <path d="${CAT_D}" fill="${CAT}"/>
      <path d="M-6 -1H1V8H-6Z" fill="oklch(0.66 0.2 34)" filter="url(#${u}g)" opacity="0.9"/>
      <path class="door" d="M-6 -1H1V8H-6Z" fill="${DOOR}"/>
      <path d="M-4.2 0.6H-0.8V3H-4.2Z" fill="${HOT}"/>
      <ellipse cx="-2" cy="3" rx="22" ry="10" fill="url(#${u}warm)" opacity="0.7"/>
      <path d="M-22 -5H18V-2H-22Z" fill="${BEAM}"/>
      <path d="M-22 -5H18V-4H-22Z" fill="#fff" opacity="0.18"/>
      <path d="M-22 -2H-19.5V8H-22ZM15.5 -2H18V8H15.5Z" fill="${POST}"/>
      <g class="bulbs" filter="url(#${u}g2)">${BULBS.map((c, i) => `<circle cx="${-16 + i * 7.5}" cy="-1.3" r="2" fill="${c}"/>`).join('')}</g>
      <g>${BULBS.map((c, i) => `<circle class="bulb" cx="${-16 + i * 7.5}" cy="-1.3" r="1.2" fill="${c}"/>`).join('')}</g>
      <path d="M-22 8H18V10H-22Z" fill="oklch(0.2 0.025 275)"/>
      <path d="M-8 8H3V9.6H-8ZM-9 9.6H4V12H-9Z" fill="${STEP}"/>`;
    // The scene: card 1 of the toy, in its own light.
    const scene = `
      <path d="${PIC}" fill="url(#${u}sky)"/>
      <ellipse cx="-4" cy="-4" rx="50" ry="18" fill="url(#${u}mist)"/>
      <path d="${PINES}" fill="${PINE}"/>
      <path d="M-48 -14H-29L-27 -11V13H-48Z" fill="${NEIGH_L}"/>
      <ellipse cx="-40" cy="-3" rx="13" ry="11" fill="url(#${u}warm)"/>
      <path class="glow" d="M-45 -8H-35V1H-45Z" fill="${WARM}"/>
      <path d="M24 -4L37 -19L50 -4V13H24Z" fill="${NEIGH_R}"/>
      <path d="M21 -3L37 -21.5L53 -3" fill="none" stroke="${NEIGH_R_ROOF}" stroke-width="3.2" stroke-linejoin="miter"/>
      <ellipse cx="29" cy="3" rx="9" ry="9" fill="url(#${u}warm)" opacity="0.8"/>
      <path class="glow" d="M26 -2H32V7H26Z" fill="${WARM}"/>
      <path d="M-33.5 -32Q-32.5 -12 -32 13H-29Q-28.5 -12 -30.5 -32Z" fill="oklch(0.2 0.03 40)"/>
      <circle cx="-41" cy="-31" r="8" fill="${LEAF[2]}"/><circle cx="-29" cy="-35" r="7" fill="${LEAF[0]}"/><circle cx="-36" cy="-23" r="6" fill="${LEAF[1]}"/>
      <g transform="${HOUSE_T}">${house}</g>
      <path d="M${-PX} 13H${PX}V15H${-PX}Z" fill="${LAWN}"/>
      <path d="M${-PX} 15H${PX}V17.5H${-PX}Z" fill="${WALK}"/>
      <ellipse cx="-3" cy="16" rx="22" ry="3" fill="url(#${u}warm)" opacity="0.7"/>
      <path d="M37 -32H41V17.5H37Z" fill="url(#${u}pole)"/>
      <path d="M32.5 -26H37V-19H32.5Z" fill="oklch(0.56 0.1 78)"/>
      <path d="M32.5 -26H34V-19H32.5Z" fill="#fff" opacity="0.25"/>
      <path d="M39 -24Q22 -25 6 -34M39 -24L49 -21" fill="none" stroke="oklch(0.1 0.02 280)" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M${-PX} 17.5H${PX}V${ROAD}H${-PX}Z" fill="${CURB}"/>
      <path d="M${-PX} ${ROAD}H${PX}V${PB}H${-PX}Z" fill="url(#${u}street)"/>
      <g class="refl" mask="url(#${u}rm)"><g filter="url(#${u}rb)">${REFL.map(([x, w, c, o]) => `<path d="M${x} ${ROAD}h${w}V${PB}h${-w}Z" fill="${c}" opacity="${o}"/>`).join('')}</g></g>
      <path class="rain" d="${rainPath}" fill="none" stroke="oklch(0.88 0.04 250)" stroke-width="1.5" stroke-linecap="round" opacity="0"/>
      <path d="${PIC}" fill="url(#${u}gloss)"/>`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${blur(`${u}g`, 2.2)}${blur(`${u}g2`, 1.1)}${blur(`${u}g3`, 3.4)}
        <filter id="${u}rb" x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="0.9 0.3"/></filter>
        ${lg(`${u}paper`, PAPER, 'x1="0" y1="0" x2="0.4" y2="1"')}${lg(`${u}back`, BACK, 'x1="1" y1="1" x2="0.3" y2="0"')}
        ${lg(`${u}sky`, SKY)}${lg(`${u}gable`, GABLE_G)}${lg(`${u}pole`, POLE_G, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}street`, STREET_G)}
        ${rg(`${u}warm`, [[0, 'oklch(0.88 0.14 72)', 0.85], [0.45, 'oklch(0.72 0.15 60)', 0.32], [1, 'oklch(0.6 0.12 50)', 0]])}
        ${rg(`${u}blue`, [[0, 'oklch(0.78 0.15 246)', 0.85], [1, 'oklch(0.6 0.15 250)', 0]])}
        ${rg(`${u}mist`, [[0, 'oklch(0.5 0.1 300)', 0.55], [1, 'oklch(0.4 0.1 300)', 0]])}
        ${lg(`${u}fade`, [[0, '#fff', 1], [1, '#fff', 0.05]])}
        ${lg(`${u}gloss`, [[0, '#fff', 0.16], [0.42, '#fff', 0.03], [1, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}sheen`, [[0, '#fff', 0], [0.5, '#fff', 0.24], [1, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
        <clipPath id="${u}pc"><path d="${PIC}"/></clipPath><clipPath id="${u}cc"><path d="${CARD}"/></clipPath>
        <mask id="${u}rm"><rect x="${-PX}" y="${ROAD}" width="${2 * PX}" height="${PB - ROAD}" fill="url(#${u}fade)"/></mask></defs>
      <ellipse class="shadow" cx="64" cy="104" rx="44" ry="5" fill="oklch(0.05 0.01 275)" opacity="0.55" filter="url(#${u}b)"/>
      <g class="card" transform="translate(64 64) rotate(${ROT})">
        ${body(CARD, u, 'paper')}
        <g clip-path="url(#${u}pc)">${scene}</g>
        <path d="${PIC}" fill="none" stroke="oklch(0.3 0.04 70)" stroke-opacity="0.35" stroke-width="0.8"/>
        <path d="${poly([C1, C2, [44, 31]])}" fill="oklch(0.1 0.02 280)" opacity="0.45" filter="url(#${u}g2)"/>
        ${body(FLAP_D, u, 'back')}
        <g clip-path="url(#${u}cc)"><path class="sheen" d="M-30 -60H0L-20 60H-50Z" fill="url(#${u}sheen)" opacity="0"/></g>
      </g>`;
    const q = s => svg.querySelector(s), qa = s => svg.querySelectorAll(s);
    const card = q('.card'), shadow = q('.shadow');
    const rain = q('.rain'), sheen = q('.sheen'), refl = q('.refl'), door = q('.door'), attic = q('.attic');
    const bulbs = [...qa('.bulb'), ...qa('.bulbs circle')], glows = qa('.glow');
    gsap.set(card, { svgOrigin: '0 0', x: 64, y: 64, rotation: ROT });
    // A tile point in the card's frame.
    const rad = (ROT * Math.PI) / 180;
    const to = p => { const x = p[0] - 64, y = p[1] - 64; return [x * Math.cos(rad) + y * Math.sin(rad), -x * Math.sin(rad) + y * Math.cos(rad)]; };
    // The card lifts and tilts; its shadow softens.
    const tilt = (dx, dy, up) => {
      gsap.to(card, { rotation: ROT + dx * 4, y: 64 - (up ? 4 : 0) + dy * 1.5, scale: up ? 1.03 : 1, duration: up ? 0.4 : 0.9, ease: up ? 'power2.out' : 'elastic.out(1, 0.45)', overwrite: 'auto' });
      gsap.to(shadow, { opacity: up ? 0.32 : 0.55, attr: { rx: up ? 40 : 44 }, duration: 0.4, overwrite: 'auto' });
    };
    // Tweens only: each loop is killed on leave, so a card at rest does no work.
    let fall = null, chase = null, live = false;
    const c = {
      enter(p) {
        live = true;
        fall?.kill(); chase?.kill();
        fall = gsap.fromTo(rain, { y: 0, x: 0 }, { y: 30, x: -8, duration: 0.5, ease: 'none', repeat: -1 });
        gsap.to(rain, { opacity: 0.6, duration: 0.3 });
        // The bulbs chase along the porch beam.
        chase = gsap.to(bulbs, { opacity: 0.25, duration: 0.18, stagger: { each: 0.09, repeat: -1, yoyo: true } });
        // The porch and the windows warm up; the road shimmers.
        gsap.to(glows, { attr: { fill: HOT }, duration: 0.25 });
        gsap.to(door, { attr: { fill: 'oklch(0.7 0.2 36)' }, duration: 0.25 });
        gsap.fromTo(attic, { opacity: 1 }, { opacity: 0.55, duration: 0.12, yoyo: true, repeat: 3 });
        gsap.to(refl, { scaleX: 1.25, transformOrigin: '50% 0%', duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(sheen, { opacity: 1, duration: 0.3 });
        if (p) c.move(p); else tilt(0, 0, true);
      },
      move(p) {
        if (!p || !live) return;
        const qq = to(p), dx = clamp(qq[0] / CW, -1, 1), dy = clamp(qq[1] / CH, -1, 1);
        gsap.to(sheen, { x: qq[0] + 20, duration: 0.3, overwrite: 'auto' });
        tilt(dx, dy, true);
      },
      leave() {
        live = false;
        fall?.kill(); chase?.kill(); fall = chase = null;
        gsap.to(rain, { opacity: 0, duration: 0.3, overwrite: true });
        gsap.to(bulbs, { opacity: 1, duration: 0.3, overwrite: true });
        gsap.to(glows, { attr: { fill: WARM }, duration: 0.5, overwrite: true });
        gsap.to(door, { attr: { fill: DOOR }, duration: 0.5, overwrite: true });
        gsap.to(refl, { scaleX: 1, duration: 0.4, overwrite: true });
        gsap.to(sheen, { opacity: 0, duration: 0.3 });
        tilt(0, 0, false);
      },
    };
    // The demo tilts the card from side to side.
    hook('postcard', c, { period: 4, at: a => [64 + 30 * Math.sin(a), 64 + 12 * Math.cos(a)] });
  }
  return toys["postcard"];
}
