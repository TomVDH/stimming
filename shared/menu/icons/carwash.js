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
      <path transform="skewX(-10) translate(4.4 0)" fill="${RED}" d="M42.05 27.75 41.53 22.34 40.6 27.75 39.19 33.5H35.11L30.85 16.34L34.64 15.95L36.55 23.61L37.48 29.14H37.53L38 23.55L39.82 16.25H43.08L44.9 23.56L45.84 29.26H45.89L46.36 23.59L48.19 16.25H51.86L47.57 33.5H43.48ZM52.07 33.5 56.65 18.73 57.05 16.32 61.4 15.96 66.9 33.5H62.97L61.64 28.59H57.13L55.83 33.5ZM59.38 17.85 58.77 22.12 57.81 26.07H60.96L59.98 22.12ZM77.26 19.95Q76.73 19.64 76.3 19.42Q75.87 19.19 75.5 19.04Q75.13 18.88 74.8 18.81Q74.48 18.73 74.15 18.73Q73.73 18.73 73.33 18.83Q72.92 18.93 72.61 19.14Q72.3 19.36 72.11 19.71Q71.92 20.06 71.92 20.56Q71.92 21.03 72.14 21.39Q72.36 21.75 72.72 22.03Q73.09 22.32 73.56 22.56Q74.03 22.79 74.53 23.02Q75.11 23.29 75.7 23.57Q76.29 23.85 76.85 24.19Q77.4 24.53 77.88 24.93Q78.36 25.34 78.73 25.84Q79.09 26.35 79.3 26.97Q79.5 27.59 79.5 28.35Q79.5 29.68 78.95 30.68Q78.4 31.68 77.48 32.35Q76.57 33.02 75.38 33.36Q74.19 33.7 72.92 33.7Q71.48 33.7 70.25 33.29Q69.03 32.88 67.8 32.11L69.38 29.5Q69.69 29.7 70.12 29.95Q70.54 30.2 71.02 30.41Q71.5 30.61 71.98 30.76Q72.46 30.9 72.9 30.9Q73.41 30.9 73.9 30.77Q74.4 30.65 74.78 30.37Q75.17 30.08 75.4 29.64Q75.64 29.2 75.64 28.55Q75.64 27.93 75.36 27.47Q75.07 27 74.62 26.64Q74.17 26.28 73.59 25.98Q73.02 25.69 72.43 25.42Q71.6 25.02 70.8 24.6Q70 24.19 69.36 23.66Q68.73 23.13 68.34 22.45Q67.94 21.78 67.94 20.88Q67.94 19.72 68.46 18.82Q68.97 17.92 69.81 17.3Q70.65 16.69 71.71 16.37Q72.77 16.05 73.88 16.05Q75.22 16.05 76.47 16.48Q77.71 16.91 78.98 17.76ZM91 33.5V25.59H85.87V33.5H81.88V18.98L81.52 16.32L85.87 15.95V22.97H91V16.3L94.98 15.94V33.5Z"/>`;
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
