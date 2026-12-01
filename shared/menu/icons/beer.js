// Menu icon: beer. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { el, d, $, toys, kit } = context(svg, 'beer');
  // Beer pour: a tulip glass of golden ale, backlit (icon spike beer-1, A).
  // Near the pointer the head swells, the lamp brightens and bubbles rise.
  // The pointer's side leans the glass; the beer slops after it.
  {
    const { f, clamp, lerp, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('beer').querySelector('svg'), u = 'beer-';
    const BEER = [[0, 'oklch(0.84 0.16 86)'], [0.5, 'oklch(0.73 0.17 72)'], [1, 'oklch(0.56 0.15 55)']];
    const FOAM = [[0, 'oklch(0.99 0.01 95)'], [1, 'oklch(0.9 0.035 85)']];
    const GLASS = [[0, 'oklch(0.95 0.02 220)', 0.45], [0.22, 'oklch(0.8 0.02 220)', 0.03], [0.78, 'oklch(0.8 0.02 220)', 0.03], [1, 'oklch(0.95 0.02 220)', 0.38]];
    const SOLID = [[0, 'oklch(0.92 0.02 210)', 0.75], [1, 'oklch(0.7 0.03 210)', 0.55]];
    const LAMP = 'oklch(0.82 0.14 70)';
    // The glass about its axis x = 64, foot on y = 104.
    const OUT = 'M43 16C39 30 36 40 37 49C38 62 48 72 60 76L60 92C50 94 42 96.5 42 99.5C42 103 86 103 86 99.5C86 96.5 78 94 68 92L68 76C80 72 90 62 91 49C92 40 89 30 85 16Z';
    const IN = 'M46 18C42.5 31 40 41 41 49C42 60 51 68 64 70C77 68 86 60 87 49C88 41 85.5 31 82 18Z';
    const BOWL = 'M43 16C39 30 36 40 37 49C38 62 48 72 60 76L68 76C80 72 90 62 91 49C92 40 89 30 85 16Z';
    const FOOT = 'M60 75L60 92C50 94 42 96.5 42 99.5C42 103 86 103 86 99.5C86 96.5 78 94 68 92L68 75Z';
    const LEV = 37, HEAD = 21;
    // A few bold bubbles: x, start depth, size.
    const BUBS = [[58, 0.1, 2.4], [64, 0.45, 2], [70, 0.75, 2.6], [61, 0.6, 1.8], [67, 0.25, 2.2]];
    // The head: one soft dome that rises from inside the rim; k swells it.
    const crown = k => {
      const T = HEAD - 9 - 9 * k;
      return `M46 25C45.6 ${HEAD - 5} 48.5 ${f(T + 1)} 58 ${f(T)}C67 ${f(T - 0.5)} 79 ${f(T + 1.6)} 81.6 ${HEAD - 5}C82.4 ${HEAD - 2} 82.3 23 82 25Z`;
    };
    svg.dataset.box = '28 4 72 104';
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}
        ${lg(`${u}beer`, BEER)}${lg(`${u}foam`, FOAM, `gradientUnits="userSpaceOnUse" x1="0" y1="${HEAD - 18}" x2="0" y2="${LEV}"`)}
        ${lg(`${u}glass`, GLASS, 'x1="0" y1="0" x2="1" y2="0"')}${lg(`${u}solid`, SOLID)}
        ${rg(`${u}lamp`, [[0, LAMP, 0.55], [1, LAMP, 0]])}
        ${rg(`${u}glow`, [[0, 'oklch(0.96 0.12 95)', 0.8], [1, 'oklch(0.9 0.14 85)', 0]])}
        <clipPath id="${u}in"><path d="${IN}"/></clipPath></defs>
      <ellipse cx="64" cy="104" rx="30" ry="3.5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#${u}b)"/>
      <circle class="beer-lamp" cx="64" cy="44" r="46" fill="url(#${u}lamp)" opacity="0.5"/>
      <g class="beer-glass">
        <g clip-path="url(#${u}in)"><g class="beer-liquid">
          <rect x="20" y="${LEV}" width="88" height="50" fill="url(#${u}beer)"/>
          <circle class="beer-glow" cx="57" cy="53" r="21" fill="url(#${u}glow)" opacity="0.6"/>
          ${BUBS.map(([x, , r]) => `<circle class="beer-bub" cx="${x}" cy="60" r="${r}" fill="oklch(0.97 0.07 95)" opacity="0"/>`).join('')}
          <rect x="20" y="${HEAD - 2}" width="88" height="${LEV - HEAD + 3}" fill="url(#${u}foam)"/>
          <rect x="20" y="${LEV - 1}" width="88" height="3" fill="oklch(0.94 0.08 90)"/>
        </g></g>
        <g class="beer-crown"><path d="${crown(0)}" fill="url(#${u}foam)"/><path d="${crown(0)}" fill="url(#${u}lit)"/></g>
        <path d="${BOWL}" fill="url(#${u}glass)"/>
        <path d="M46.5 27C43 37 42.5 47 46 57" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/>
        ${body(FOOT, u, 'solid')}
        <path d="${OUT}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      </g>`;
    const q = s => svg.querySelector(s);
    const g = q('.beer-glass'), liq = q('.beer-liquid'), cr = q('.beer-crown'), lamp = q('.beer-lamp'), glow = q('.beer-glow');
    const heads = [...svg.querySelectorAll('.beer-crown path')], bubs = [...svg.querySelectorAll('.beer-bub')];
    const B = BUBS.map(([x, d]) => ({ x, y: lerp(68, LEV + 2, d), a: 0 }));
    // t: the glass's lean; v: its swing; k: the head's swell.
    const st = { t: 0, to: 0, v: 0, k: 0, kTo: 0, live: false };
    const fade = y => clamp((y - LEV - 1) / 6) * clamp((70 - y) / 4);
    const draw = () => {
      g.setAttribute('transform', `rotate(${f(st.t * 0.35)} 64 102)`);
      // The surface stays level as the glass leans, and slops past it.
      liq.setAttribute('transform', `rotate(${f(-st.t * 0.35 - st.v * 6)} 64 ${LEV})`);
      cr.setAttribute('transform', `rotate(${f(-st.v * 3)} 64 ${HEAD})`);
      heads.forEach(p => p.setAttribute('d', crown(st.k)));
      lamp.setAttribute('opacity', f(0.5 + 0.4 * st.k));
      glow.setAttribute('opacity', f(0.6 + 0.4 * st.k));
      bubs.forEach((el, i) => { el.setAttribute('cy', f(B[i].y)); el.setAttribute('opacity', f(B[i].a)); });
    };
    const lp = clock(() => {
      st.v = (st.v + (st.to - st.t) * 0.06) * 0.86;
      st.t += st.v;
      st.k += (st.kTo - st.k) * 0.08;
      let busy = Math.abs(st.v) > 0.01 || Math.abs(st.to - st.t) > 0.05 || Math.abs(st.kTo - st.k) > 0.005;
      // Bubbles speed up as they rise and fade at the head.
      B.forEach(b => {
        b.y -= 0.35 + 0.025 * (70 - b.y);
        if (b.y < LEV + 1) b.y = 70;
        b.a += ((st.live ? fade(b.y) : 0) - b.a) * 0.15;
        if (b.a > 0.01) busy = true;
      });
      draw();
      if (!st.live && !busy) lp.stop();
    });
    draw();
    hook('beer', {
      enter(p) { st.live = true; st.kTo = 1; lp.start(); if (p) st.to = clamp((p[0] - 64) / 34, -1, 1) * 22; },
      move(p) { if (p) st.to = clamp((p[0] - 64) / 34, -1, 1) * 22; },
      leave() { st.live = false; st.to = 0; st.kTo = 0; lp.start(); },
    }, { period: 3.2, at: a => [64 + 30 * Math.sin(a), 50] });
  }
  return toys["beer"];
}
