// Menu icon: carwash. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 8 106 115"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, kit } = context(svg, 'carwash');
  // Car wash: the pylon at night. Its arrow's bulbs, most of them dead, chase toward the door;
  // Car wash (a@carwash-1): WASH pylon sign with chasing arrow bulbs, stuttering red neon, and pointer swell.
  {
    const { lg, rg, blur, light, body, hook } = kit;
    const svg = $('carwash').querySelector('svg'), u = 'cw-';
    const CREAM = [[0, 'oklch(0.9 0.04 88)'], [1, 'oklch(0.7 0.05 72)']];
    const RED = 'oklch(0.55 0.19 28)';
    const AMBER = [[0, 'oklch(0.8 0.13 80)'], [1, 'oklch(0.56 0.12 58)']];
    const STEEL = [[0, 'oklch(0.66 0.01 80)'], [1, 'oklch(0.4 0.012 70)']];
    const BOX = [[0, 'oklch(0.3 0.015 270)'], [1, 'oklch(0.14 0.01 270)']];
    const NEON_R = 'oklch(0.66 0.25 28)', NEON_B = 'oklch(0.7 0.16 248)';
    const BULB_ON = 'oklch(0.96 0.11 90)', BULB_DEAD = 'oklch(0.44 0.07 62)';
    const BULBS = [20, 31, 42, 53, 64, 75, 86, 99, 109];
    const LIVE = [1, 0, 1, 1, 0, 1, 0, 1, 1], TRIER = 4;
    const ARROW = 'M12 51H90V43L118 59L90 75V67H12Z';
    const PANEL = 'M30 42L36 8H98L92 42Z';
    const NBOX = 'M35 74H93Q96 74 96 77V95Q96 98 93 98H35Q32 98 32 95V77Q32 74 35 74Z';
    const LEGS = ['M50 30H57V122H50Z', 'M71 30H78V122H71Z'];
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.4)}${blur(`${u}g`, 1.8)}
        ${lg(`${u}cream`, CREAM)}${lg(`${u}amber`, AMBER)}${lg(`${u}box`, BOX)}
        ${lg(`${u}steel`, STEEL, 'x1="0" y1="0" x2="1" y2="0"')}
        ${rg(`${u}halo`, [[0, 'oklch(0.9 0.14 85)', 0.9], [1, 'oklch(0.8 0.14 70)', 0]])}</defs>
      <ellipse cx="64" cy="122" rx="28" ry="3.6" fill="oklch(0.05 0.01 275)" opacity="0.55" filter="url(#${u}b)"/>
      ${LEGS.map(d => body(d, u, 'steel')).join('')}
      <path d="${NBOX}" transform="translate(2.5 2.5)" fill="oklch(0.08 0.01 270)"/>
      ${body(NBOX, u, 'box')}
      <g class="neon">
        <g filter="url(#${u}g)" opacity="0.8">
          <path class="open" d="M42 82.5H63" stroke="${NEON_R}" stroke-width="7" stroke-linecap="round"/>
          <path d="M70 82.5H86M42 91H86" stroke="${NEON_B}" stroke-width="6" stroke-linecap="round"/>
        </g>
        <path class="open" d="M42 82.5H63" stroke="${NEON_R}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M70 82.5H86M42 91H86" stroke="${NEON_B}" stroke-width="4" stroke-linecap="round"/>
      </g>
      <ellipse class="warm" cx="66" cy="59" rx="62" ry="26" fill="url(#${u}halo)" opacity="0.18"/>
      <path d="${ARROW}" transform="translate(2.5 3)" fill="oklch(0.36 0.08 50)"/>
      ${body(ARROW, u, 'amber')}
      <g class="halos">${BULBS.map((x, i) => `<circle cx="${x}" cy="59" r="9" fill="url(#${u}halo)" opacity="${LIVE[i] ? 0.55 : 0}"/>`).join('')}</g>
      <g class="bulbs">${BULBS.map((x, i) => `<circle cx="${x}" cy="59" r="3.8" fill="${LIVE[i] ? BULB_ON : BULB_DEAD}"/>`).join('')}</g>
      <path d="${PANEL}" transform="translate(3 3)" fill="oklch(0.42 0.05 55)"/>
      ${body(PANEL, u, 'cream')}
      <text x="64" y="33.5" transform="skewX(-10) translate(4.4 0)" text-anchor="middle" font-family="B612, sans-serif" font-weight="900" font-size="23" letter-spacing="0.5" fill="${RED}">WASH</text>`;
    const bulbs = [...svg.querySelectorAll('.bulbs circle')], halos = [...svg.querySelectorAll('.halos circle')];
    const opens = svg.querySelectorAll('.open'), warm = svg.querySelector('.warm');
    let chase = null, openTl = null, trierTl = null, live = false;
    const glow = i => (LIVE[i] ? 0.55 : 0);
    const c = {
      enter(p) {
        live = true;
        chase?.kill(); openTl?.kill(); trierTl?.kill();
        chase = gsap.timeline({ repeat: -1, repeatDelay: 0.15 });
        BULBS.forEach((x, i) => { if (LIVE[i]) chase.to(halos[i], { opacity: 1, scale: 1.25, svgOrigin: `${x} 59`, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, i * 0.11); });
        openTl = gsap.timeline().to(opens, { opacity: 0.2, duration: 0.05 }).to(opens, { opacity: 1, duration: 0.05 }, 0.12)
          .to(opens, { opacity: 0.25, duration: 0.05 }, 0.45).to(opens, { opacity: 1, duration: 0.05 }, 0.56);
        trierTl = gsap.timeline().set(bulbs[TRIER], { attr: { fill: BULB_ON } }, 0.2).set(bulbs[TRIER], { attr: { fill: BULB_DEAD } }, 0.28)
          .set(bulbs[TRIER], { attr: { fill: BULB_ON } }, 0.5).to(halos[TRIER], { opacity: 0.6, duration: 0.2 }, 0.5);
        gsap.to(warm, { opacity: 0.4, duration: 0.5, overwrite: true });
        if (p) c.move(p);
      },
      move(p) {
        if (!p || !live) return;
        bulbs.forEach((b, i) => {
          const near = Math.max(0, 1 - Math.hypot(p[0] - BULBS[i], p[1] - 59) / 24);
          gsap.to(b, { scale: 1 + 0.45 * near, svgOrigin: `${BULBS[i]} 59`, duration: 0.25, overwrite: 'auto' });
        });
      },
      leave() {
        live = false;
        chase?.kill(); openTl?.kill(); trierTl?.kill();
        chase = openTl = trierTl = null;
        gsap.to(bulbs, { scale: 1, duration: 0.4, overwrite: 'auto' });
        gsap.set(bulbs[TRIER], { attr: { fill: BULB_DEAD } });
        halos.forEach((h, i) => gsap.to(h, { opacity: glow(i), scale: 1, duration: 0.4, overwrite: 'auto' }));
        gsap.to(opens, { opacity: 1, duration: 0.3, overwrite: true });
        gsap.to(warm, { opacity: 0.18, duration: 0.5, overwrite: true });
      },
    };
    hook('carwash', c);
  }
  return toys["carwash"];
}
