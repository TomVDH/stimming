// Menu icon: flarestack. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'flarestack');
  // Flare stack: the rig as one solid sea-blue shape, with a flare in the wind (icon spike flarestack-4, A).
  // Near the pointer the flare roars and the wave rolls under the rig.
  // The pointer's side turns the flame, as a change of wind.
  {
    const { f, clamp, lg, rg, clock, hook } = kit;
    const svg = $('flarestack').querySelector('svg'), u = 'fls-';
    const BODY = [[0, 'oklch(0.84 0.11 218)'], [0.5, 'oklch(0.63 0.15 238)'], [1, 'oklch(0.47 0.14 250)']];
    const FLAME = [[0, 'oklch(0.97 0.12 100)'], [0.45, 'oklch(0.85 0.18 78)'], [1, 'oklch(0.64 0.22 42)']];
    const WAVE = [[0, 'oklch(0.5 0.09 215)'], [1, 'oklch(0.2 0.06 240)']];
    // Legs, deck, quarters, helideck, derrick and flare boom shade as a single body.
    const PARTS = [
      'M28 84H44V112Q36 116 28 112Z', 'M72 84H88V112Q80 116 72 112Z',
      'M12 72Q12 66 18 66H98Q104 66 104 72V82Q104 88 98 88H18Q12 88 12 82Z',
      'M16 68V50Q16 46 20 46H34Q38 46 38 50V68Z',
      'M3 45Q3 41.5 6.5 41.5H25V47.5H6.5Q3 47.5 3 45Z',
      'M42 68L51 20Q51.5 17 54.5 17H59.5Q62.5 17 63 20L72 68Z',
      'M101.1 75.2L122.1 43.2L112 36.6L91 68.6Z',
    ];
    // Three openings make the derrick a truss; a dark band is the quarters' windows.
    const HOLES = 'M50.9 61L51.9 55.5H62.1L63.1 61ZM52.7 51L54.2 43H59.8L61.3 51ZM54.9 39L55.9 33.5H58.1L59.1 39ZM20 53H34V58H20Z';
    // The flame, drawn round its base at the boom's tip; the wind lays it over the rig.
    const TIP = [117, 39], FS = 1.9, WIND = -32;
    const FIRE = 'M0 3C-10 3 -11 -9 -5 -17C-4 -12 0 -12 -1 -25C8 -17 11 -7 7 0C5 3 2 3 0 3Z';
    const CORE = 'M0 2C-5 2 -6 -4 -3 -9C-2 -6 0 -6 0 -13C4 -9 6 -4 4 0C3 2 1 2 0 2Z';
    // The sea: a wave behind the legs, and a wave with a white crest in front of them.
    const BACK = 'M0 101C14 94 30 104 48 99S80 90 98 98S118 104 128 98V126H0Z';
    const SEA = 'M0 108C16 97 32 99 47 106S77 115 93 104C103 97 116 97 128 104V126H0Z';
    const CREST = 'M0 108C16 97 32 99 47 106S77 115 93 104C103 97 116 97 128 104';
    // Gradients in the art's own units, so every part shades as one body.
    const abs = (id, stops, x1, y1, x2, y2) => lg(id, stops, `gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`);
    svg.dataset.box = '-2 -4 132 130';
    svg.innerHTML = `<defs>${abs(`${u}body`, BODY, 0, 14, 0, 116)}${abs(`${u}edge`, [[0, '#fff', 0.7], [0.55, '#fff', 0]], 10, 14, 110, 110)}
        ${rg(`${u}shine`, [[0, '#fff', 0.26], [1, '#fff', 0]], 'gradientUnits="userSpaceOnUse" cx="38" cy="34" r="74"')}
        ${rg(`${u}warm`, [[0, 'oklch(0.86 0.17 70)', 0.42], [0.45, 'oklch(0.72 0.2 50)', 0.14], [1, 'oklch(0.7 0.2 48)', 0]], `gradientUnits="userSpaceOnUse" cx="${TIP[0] - 6}" cy="${TIP[1] - 4}" r="58"`)}
        ${lg(`${u}flame`, FLAME, 'x1="0" y1="1" x2="0" y2="0"')}${rg(`${u}halo`, [[0, 'oklch(0.85 0.19 70)', 0.8], [1, 'oklch(0.7 0.2 50)', 0]])}
        ${abs(`${u}sea`, WAVE, 0, 98, 0, 126)}</defs>
      <path d="${BACK}" fill="oklch(0.3 0.07 232)"/>
      <g transform="translate(-2 9) skewY(-5)">
        ${PARTS.map(d => `<path d="${d}" fill="none" stroke="url(#${u}edge)" stroke-width="3" stroke-linejoin="round"/>`).join('')}
        ${PARTS.map(d => `<path d="${d}" fill="url(#${u}body)"/>`).join('')}
        ${PARTS.map(d => `<path d="${d}" fill="url(#${u}shine)"/>`).join('')}
        ${PARTS.map(d => `<path d="${d}" fill="url(#${u}warm)"/>`).join('')}
        <path d="${HOLES}" fill="oklch(0.22 0.06 252)"/>
        <path d="M19 69.5H97" stroke="#fff" stroke-opacity="0.4" stroke-width="2" stroke-linecap="round" fill="none"/>
        <g class="fls-fl" transform="translate(${TIP[0]} ${TIP[1]}) rotate(${WIND})"><circle r="${f(20 * FS)}" cy="${f(-11 * FS)}" fill="url(#${u}halo)"/>
          <g transform="scale(${FS})"><path d="${FIRE}" fill="url(#${u}flame)"/><path d="${CORE}" fill="oklch(0.98 0.08 100)"/></g></g>
      </g>
      <g class="fls-sea"><path d="${SEA}" fill="url(#${u}sea)"/><path d="${SEA}" fill="url(#${u}shine)" opacity="0.5"/>
        <ellipse cx="103" cy="110" rx="17" ry="3.2" fill="oklch(0.84 0.17 70)" opacity="0.5"/>
        <path d="${CREST}" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/></g>`;
    const fl = svg.querySelector('.fls-fl'), sea = svg.querySelector('.fls-sea');
    // s is the flame's height; roll is how far the wave moves.
    const st = { s: 0.82, v: 0, lean: WIND, leanTo: WIND, roll: 0, live: false, ph: 0 };
    const draw = () => {
      fl.setAttribute('transform', `translate(${TIP[0]} ${TIP[1]}) rotate(${f(st.lean)}) scale(${f(0.8 + st.s * 0.2)} ${f(st.s)})`);
      sea.setAttribute('transform', `translate(${f(Math.sin(st.ph) * 5 * st.roll)} ${f(Math.cos(st.ph * 1.3) * 2 * st.roll)})`);
    };
    const lp = clock(t => {
      const to = st.live ? 1.1 + 0.09 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23.7) : 0.82;
      st.v = (st.v + (to - st.s) * 0.22) * 0.72;
      st.s += st.v;
      st.lean += (st.leanTo - st.lean) * 0.14;
      st.roll += ((st.live ? 1 : 0) - st.roll) * 0.08;
      st.ph += 0.09;
      draw();
      if (!st.live && Math.abs(st.v) < 0.003 && Math.abs(to - st.s) < 0.005 && Math.abs(st.lean - WIND) < 0.2 && st.roll < 0.01) lp.stop();
    });
    draw();
    const turn = p => { st.leanTo = WIND + clamp((p[0] - 64) / 50, -1, 1) * 26; lp.start(); };
    hook('flarestack', {
      enter(p) { st.live = true; st.v += 0.14; lp.start(); if (p) turn(p); },
      move(p) { if (p) turn(p); },
      leave() { st.live = false; st.leanTo = WIND; lp.start(); },
    }, { period: 3.2, at: t => [64 + 44 * Math.sin(t), 40] });
  }
  return toys["flarestack"];
}
