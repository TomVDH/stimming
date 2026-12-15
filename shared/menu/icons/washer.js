// Menu icon: washer. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"11 11 106 108"};

export const markup = '';

export function draw(svg) {
  const { el, $, toys, kit } = context(svg, 'washer');
  // Pressure washer: the patio as an isometric block (icon spike washer-3, D).
  // Hover opens the jet; the pointer drags it along the stripe.
  // Off the tile, the grime grows back over the new cut.
  {
    const { f, clamp, poly, lg, rg, blur, light, clock, hash, hook } = kit;
    const svg = $('washer').querySelector('svg'), u = 'washer-';
    // The toy's tokens: patio brick, olive grime, moss, steel, the green nozzle.
    const YEL = [[0, 'oklch(0.93 0.13 98)'], [0.45, 'oklch(0.84 0.17 84)'], [1, 'oklch(0.64 0.18 52)']];
    const STEEL = [[0, 'oklch(0.96 0.008 250)'], [0.45, 'oklch(0.74 0.015 250)'], [1, 'oklch(0.44 0.015 250)']];
    const TIP = [[0, 'oklch(0.86 0.17 140)'], [1, 'oklch(0.55 0.16 138)']];
    const BRICK = 'oklch(0.66 0.15 42)', BRICK2 = 'oklch(0.6 0.15 34)', MORTAR = 'oklch(0.46 0.06 50)';
    const GRIME = 'oklch(0.31 0.045 105)', GRIME2 = 'oklch(0.24 0.035 80)', MOSS = 'oklch(0.46 0.1 132)';
    const DROP = 'oklch(0.95 0.04 215)';
    // The block: a square top of half width HALF, sides T high.
    const CY = 86, HALF = 31, T = 16;
    const iso = (gx, gy) => [64 + (gx - gy) * 0.866, CY + (gx + gy) * 0.5];
    const ISO = `matrix(0.866 0.5 -0.866 0.5 64 ${CY})`;
    const top = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].map(([x, y]) => iso(x, y));
    const [N, E, S, W] = top;
    const down = p => [p[0], p[1] + T];
    // The stripe runs along x in the top's own frame.
    const SY = 2, SW = 21, X0 = -HALF - 4, X1 = HALF + 4, REST = 0.62;
    const blotch = Array.from({ length: 14 }, (_, i) => `<circle cx="${f((hash(i) - 0.5) * 54)}" cy="${f((hash(i + 40) - 0.5) * 54)}" r="${f(4 + 6 * hash(i + 80))}" fill="${i % 3 ? GRIME2 : MOSS}" opacity="${i % 3 ? 0.8 : 0.55}"/>`).join('');
    const water = lg(`${u}water`, [[0, '#fff', 1], [0.5, 'oklch(0.93 0.06 215)', 0.85], [1, 'oklch(0.86 0.09 222)', 0.05]]);
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}h`, 2.4)}${lg(`${u}yel`, YEL)}${lg(`${u}steel`, STEEL)}${lg(`${u}tip`, TIP)}${water}
        <pattern id="${u}brk" patternUnits="userSpaceOnUse" width="12" height="12"><rect width="12" height="12" fill="${MORTAR}"/><rect x="0.6" y="0.6" width="10.8" height="4.8" rx="0.6" fill="${BRICK}"/><rect x="-5.4" y="6.6" width="10.8" height="4.8" rx="0.6" fill="${BRICK2}"/><rect x="6.6" y="6.6" width="10.8" height="4.8" rx="0.6" fill="${BRICK2}"/></pattern>
        <clipPath id="${u}top"><rect x="${-HALF}" y="${-HALF}" width="${2 * HALF}" height="${2 * HALF}"/></clipPath>
        <mask id="${u}mk" maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="80"><rect x="-40" y="-40" width="80" height="80" fill="#fff"/><path class="cut" d="M${X0} ${SY}H${X1}" stroke="#000" stroke-width="${SW}" fill="none"/></mask></defs>
      <g transform="translate(64 65) scale(0.86) translate(-64.6 -74.8)">
      <path d="${poly([E, S, W, down(W), down(S), down(E)])}" fill="oklch(0.05 0.01 290)" opacity="0.5" filter="url(#${u}h)" transform="translate(0 4)"/>
      <path d="${poly([W, S, down(S), down(W)])}" fill="oklch(0.56 0.13 40)"/>
      <path d="${poly([S, E, down(E), down(S)])}" fill="oklch(0.38 0.1 36)"/>
      <g transform="${ISO}" clip-path="url(#${u}top)">
        <rect x="${-HALF}" y="${-HALF}" width="${2 * HALF}" height="${2 * HALF}" fill="url(#${u}brk)"/>
        <g mask="url(#${u}mk)"><rect x="${-HALF}" y="${-HALF}" width="${2 * HALF}" height="${2 * HALF}" fill="${GRIME}"/>${blotch}</g>
        <path class="cut" d="M${X0} ${SY}H${X1}" stroke="oklch(0.97 0.05 85)" stroke-opacity="0.3" stroke-width="${SW}" fill="none"/>
      </g>
      <path d="${poly(top)}" fill="url(#${u}lit)"/>
      <path d="M${f(W[0])} ${f(W[1])}L${f(N[0])} ${f(N[1])}L${f(E[0])} ${f(E[1])}" stroke="#fff" stroke-opacity="0.3" stroke-width="2" fill="none" stroke-linejoin="round"/>
      <path d="M${f(W[0])} ${f(W[1])}L${f(S[0])} ${f(S[1])}L${f(E[0])} ${f(E[1])}" stroke="#fff" stroke-opacity="0.6" stroke-width="2" fill="none" stroke-linejoin="round"/>
      <path class="jfan" style="fill: oklch(0.96 0.05 215 / 0.82)"/>
      <g class="jdrops"></g>
      <g class="jet"><g transform="rotate(-62) translate(-2 -2.6)">
        <path d="M-4 -4H6V4H-4L-8 1.6V-1.6Z" fill="url(#${u}tip)"/>
        <rect x="4" y="-3" width="30" height="6" rx="3" fill="url(#${u}steel)"/>
        <rect x="32" y="-7" width="20" height="14" rx="4" fill="url(#${u}yel)"/><rect x="32" y="-7" width="20" height="14" rx="4" fill="url(#${u}lit)"/>
      </g></g>
      </g>`;
    const cut = svg.querySelectorAll('.cut'), jet = svg.querySelector('.jet'), jfan = svg.querySelector('.jfan'), dg = svg.querySelector('.jdrops');
    const drops = Array.from({ length: 10 }, (_, i) => ({ el: el('circle', { r: f(2 + 1.4 * hash(i + 3)), fill: DROP }, dg), a: (hash(i) - 0.5) * 0.5, s: 0.7 + 0.6 * hash(i + 9), ph: hash(i + 20) }));
    const st = { t: REST, tTo: REST, dr: 0, drTo: 0, ph: 0, t0: 0, live: false };
    const draw = () => {
      const L = X1 - X0, gx = X0 + L * st.t;
      cut.forEach(e => e.setAttribute('stroke-dasharray', `${f(L * st.t)} 999`));
      const g1 = iso(gx, SY - SW / 2), g2 = iso(gx, SY + SW / 2), h = iso(gx, SY), tip = [h[0] + 9, h[1] - 30];
      jfan.setAttribute('d', `M${f(tip[0] - 1)} ${f(tip[1])}L${f(g1[0])} ${f(g1[1])}L${f(g2[0])} ${f(g2[1])}L${f(tip[0] + 1)} ${f(tip[1])}Z`);
      jet.setAttribute('transform', `translate(${f(tip[0])} ${f(tip[1])})`);
      for (const p of drops) {
        const q = (st.ph * p.s + p.ph) % 1, b = iso(gx, SY + p.a * 2 * SW);
        p.el.setAttribute('cx', f(b[0] - 4 - q * 14)); p.el.setAttribute('cy', f(b[1] - q * 12 + q * q * 14));
        p.el.setAttribute('opacity', f(st.dr * (1 - q)));
      }
    };
    const tick = clock(time => {
      const dt = Math.min(0.1, time - (st.t0 || time)); st.t0 = time;
      st.t += (st.tTo - st.t) * (st.live ? 0.12 : 0.04); st.dr += (st.drTo - st.dr) * 0.15; st.ph += dt * 1.7;
      draw();
      // A jet at rest stops its tick: an idle menu does no work.
      if (!st.live && Math.abs(st.t - REST) + st.dr < 0.005) { Object.assign(st, { t: REST, dr: 0 }); draw(); tick.stop(); }
    });
    draw();
    const c = {
      enter(p) { st.live = true; st.drTo = 1; tick.start(); if (p) c.move(p); },
      // The pointer drags the jet along the stripe; the cut follows it.
      move(p) { if (p && st.live) st.tTo = clamp((p[0] - 30) / 76, 0.12, 1); },
      // The grime grows back over the new cut.
      leave() { st.live = false; st.tTo = REST; st.drTo = 0; tick.start(); },
    };
    hook('washer', c, { period: 4, at: a => [68 + 36 * Math.sin(a), 70] });
  }
  return toys["washer"];
}
