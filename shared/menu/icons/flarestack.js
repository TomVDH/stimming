// Menu icon: flarestack. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'flarestack');
  // Flare stack: the rig at night, lit by its own flare (icon spike flarestack-5, A).
  // The pointer is the wind: the flare roars and leans to it.
  // The glints on the sea dance while the flare roars.
  {
    const { f, clamp, lg, rg, light, clock, hook } = kit;
    const svg = $('flarestack').querySelector('svg'), u = 'fls-';
    // Night steel: a dark blue silhouette, lit warm by the flare.
    const NIGHT = [[0, 'oklch(0.37 0.05 255)'], [0.6, 'oklch(0.26 0.045 258)'], [1, 'oklch(0.21 0.04 262)']];
    const FIRE = [[0, 'oklch(0.98 0.07 100)'], [0.35, 'oklch(0.88 0.17 80)'], [0.75, 'oklch(0.7 0.21 48)'], [1, 'oklch(0.58 0.21 32)']];
    const HALO = [[0, 'oklch(0.84 0.16 70)', 0.75], [0.35, 'oklch(0.72 0.19 52)', 0.3], [1, 'oklch(0.65 0.2 45)', 0]];
    const LAMP = 'oklch(0.88 0.13 82)';
    // Legs, deck, quarters, derrick and flare boom shade as one body.
    // The derrick's two openings make it read as a truss.
    const PARTS = [
      'M22 76H36V116H22Z', 'M54 76H68V116H54Z',
      'M10 68Q10 64 14 64H76Q80 64 80 68V76Q80 80 76 80H14Q10 80 10 76Z',
      'M12 64V49Q12 46 15 46H29Q32 46 32 49V64Z',
      'M37 64L44 28Q44.6 25 47 25Q49.4 25 50 28L57 64ZM41.3 60L44 46H50L52.7 60ZM44.6 43L47 33.5L49.4 43Z',
      'M71.53 67.53L98.23 42.23L101.77 45.77L76.47 72.47Z',
    ];
    // One row of lit windows in the quarters.
    const LAMPS = 'M15 52H29V57H15Z';
    // The flare, drawn round its base at the boom's tip; the wind lays it over.
    const TIP = [100, 44], WIND = -45;
    const FLAME = 'M0 4C-12 4 -15 -8 -11 -18C-9 -24 -4 -26 -5 -36C1 -30 2 -24 1 -19C4 -26 9 -30 8 -44C16 -34 18 -20 13 -8C10 -1 6 4 0 4Z';
    const CORE = 'M0 2C-6 2 -8 -4 -5 -11C-3 -8 -1 -9 0 -16C5 -11 7 -5 5 -1C4 1 2 2 0 2Z';
    // A far wave behind the legs, so the dark legs stand against water.
    const BACK = 'M2 99C22 94 44 98 64 96S104 92 126 97V112H2Z';
    // The near wave has a round foot, so it floats free on the menu ground.
    const SEA = 'M2 104C18 98 34 102 50 104S82 108 98 102S120 98 126 102V113Q126 122 117 122H11Q2 122 2 113Z';
    const CREST = 'M2 104C18 98 34 102 50 104S82 108 98 102S120 98 126 102';
    const GLINTS = [[88, 108, 12, 2.2, 0.9], [92, 113, 8.5, 2, 0.7], [87, 118, 5, 1.8, 0.5]];
    // The rig and its flare lean a little in the wind.
    const TILT = 'rotate(-3 64 96)';
    // Gradients in the art's own units, so every part shades as one body.
    const at = `gradientUnits="userSpaceOnUse"`, warm = `${at} cx="${TIP[0] - 4}" cy="${TIP[1] - 6}"`;
    const each = (fill, extra = '') => PARTS.map(p => `<path d="${p}" ${fill}${extra}/>`).join('');
    svg.dataset.box = '2 4 124 120';
    svg.innerHTML = `<defs>${light(u)}${lg(`${u}body`, NIGHT, `${at} x1="0" y1="24" x2="0" y2="116"`)}
        ${lg(`${u}edge`, [[0, '#fff', 0.55], [0.5, '#fff', 0]], `${at} x1="8" y1="20" x2="90" y2="110"`)}
        ${rg(`${u}wrim`, [[0, 'oklch(0.92 0.13 78)'], [0.55, 'oklch(0.78 0.17 58)', 0.5], [1, 'oklch(0.7 0.18 50)', 0]], `${warm} r="66"`)}
        ${rg(`${u}warm`, [[0, 'oklch(0.76 0.17 58)', 0.55], [0.5, 'oklch(0.6 0.16 45)', 0.14], [1, 'oklch(0.6 0.16 45)', 0]], `${warm} r="64"`)}
        ${rg(`${u}shine`, [[0, '#fff', 0.18], [1, '#fff', 0]], `${at} cx="30" cy="40" r="64"`)}
        ${rg(`${u}halo`, HALO, `${at} cx="86" cy="28" r="50"`)}
        ${lg(`${u}fire`, FIRE, 'x1="0" y1="1" x2="0" y2="0"')}
        ${lg(`${u}sea`, [[0, 'oklch(0.36 0.07 236)'], [1, 'oklch(0.17 0.045 250)']], `${at} x1="0" y1="98" x2="0" y2="122"`)}
        ${rg(`${u}pool`, [[0, 'oklch(0.72 0.17 55)', 0.38], [1, 'oklch(0.6 0.16 45)', 0]], `${at} cx="89" cy="108" r="26"`)}</defs>
      <path d="${BACK}" fill="oklch(0.27 0.06 240)"/>
      <g transform="${TILT}">
        <circle class="fls-halo" cx="86" cy="28" r="50" fill="url(#${u}halo)"/>
        ${each(`fill="none" stroke="url(#${u}edge)"`, ' stroke-width="4" stroke-linejoin="round"')}
        ${each(`fill="none" stroke="url(#${u}wrim)"`, ' stroke-width="4" stroke-linejoin="round"')}
        ${each(`fill="url(#${u}body)"`, ' fill-rule="evenodd"')}
        ${each(`fill="url(#${u}shine)"`, ' fill-rule="evenodd"')}
        ${each(`fill="url(#${u}warm)"`, ' fill-rule="evenodd"')}
        <path d="${LAMPS}" fill="${LAMP}"/>
        <g class="fls-fl" transform="translate(${TIP[0]} ${TIP[1]}) rotate(${WIND})">
          <path d="${FLAME}" fill="url(#${u}fire)"/><g class="fls-core"><path d="${CORE}" fill="oklch(0.99 0.05 100)"/></g></g>
      </g>
      <path d="${SEA}" fill="url(#${u}sea)"/><path d="${SEA}" fill="url(#${u}pool)"/>
      <path d="${CREST}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linecap="round"/>
      ${GLINTS.map(([x, y, rx, ry, o]) => `<ellipse class="fls-glint" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${LAMP}" opacity="${o}"/>`).join('')}`;
    const fl = svg.querySelector('.fls-fl'), core = svg.querySelector('.fls-core'), halo = svg.querySelector('.fls-halo');
    const glints = [...svg.querySelectorAll('.fls-glint')].map(g => [g, +g.getAttribute('rx')]);
    // s is the flare's height; glow is how far it roars.
    const st = { s: 0.86, v: 0, lean: WIND, leanTo: WIND, live: false, glow: 0 };
    const draw = t => {
      fl.setAttribute('transform', `translate(${TIP[0]} ${TIP[1]}) rotate(${f(st.lean)}) scale(${f(0.85 + st.s * 0.15)} ${f(st.s)})`);
      core.setAttribute('transform', `scale(${f(1 + 0.12 * st.glow * Math.sin(t * 13))})`);
      halo.setAttribute('opacity', f(0.8 + 0.2 * st.glow));
      glints.forEach(([g, rx], i) => g.setAttribute('rx', f(rx * (1 + 0.35 * st.glow * Math.sin(t * 5 + i * 2.1)))));
    };
    const lp = clock(t => {
      const to = st.live ? 1.12 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23.7) : 0.86;
      st.v = (st.v + (to - st.s) * 0.22) * 0.72;
      st.s += st.v;
      st.lean += (st.leanTo - st.lean) * 0.14;
      st.glow += ((st.live ? 1 : 0) - st.glow) * 0.1;
      draw(t);
      if (!st.live && Math.abs(st.v) < 0.003 && Math.abs(to - st.s) < 0.005 && Math.abs(st.lean - WIND) < 0.2 && st.glow < 0.01) { st.glow = 0; draw(0); lp.stop(); }
    });
    draw(0);
    const turn = p => { st.leanTo = WIND + clamp((p[0] - 64) / 50, -1, 1) * 22; lp.start(); };
    hook('flarestack', {
      enter(p) { st.live = true; st.v += 0.14; lp.start(); if (p) turn(p); },
      move(p) { if (p) turn(p); },
      leave() { st.live = false; st.leanTo = WIND; lp.start(); },
    }, { period: 3.2, at: t => [64 + 44 * Math.sin(t), 40] });
  }
  return toys["flarestack"];
}
