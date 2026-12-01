// Menu icon: subway. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"18 15 95 91"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'subway');
  // Subway: a stainless metro car (icon spike subway-1, A).
  // Tunnel lamps sweep its side; the car leans toward the pointer.
  {
    const { f, clamp, lerp2, poly, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('subway').querySelector('svg'), u = 'subway-', { sin } = Math;
    // The toy's tokens: stainless steel, the line's orange, warm cabin light.
    const STEEL = [[0, 'oklch(0.93 0.008 250)'], [0.5, 'oklch(0.76 0.014 250)'], [1, 'oklch(0.56 0.02 255)']];
    const STEEL_SIDE = [[0, 'oklch(0.6 0.016 250)'], [1, 'oklch(0.38 0.02 258)']];
    const STEEL_ROOF = [[0, 'oklch(0.86 0.01 250)'], [1, 'oklch(0.66 0.014 252)']];
    const GLASS = [[0, 'oklch(0.36 0.04 250)'], [1, 'oklch(0.13 0.02 265)']];
    const CABIN = [[0, 'oklch(0.94 0.09 85)'], [1, 'oklch(0.74 0.14 62)']];
    const BAND = [[0, 'oklch(0.8 0.17 42)'], [1, 'oklch(0.62 0.18 34)']];
    const SKIRT = 'oklch(0.22 0.012 260)', HEAD = 'oklch(0.98 0.05 92)';
    // The sodium lamps in the tunnel: a warm amber.
    const LAMP = 'oklch(0.86 0.16 72)';
    // The car seen three-quarter from the front: front face, roof, left side.
    const FRONT = 'M26 30Q28 16 50 15Q72 16 76 30L80 96Q80 102 74 102H26Q20 102 20 96Z';
    const ROOF = 'M50 15L86 25Q108 27 112 40L76 30Q72 16 50 15Z';
    const SIDE = 'M76 30L112 40L113 92L80 98Z';
    // A point on the side: s runs front to back, v runs top to bottom.
    const sideP = (s, v) => lerp2(lerp2([76, 30], [112, 40], s), lerp2([80, 98], [113, 92], s), v);
    const sideQuad = (s0, s1, v0, v1) => poly([sideP(s0, v0), sideP(s1, v0), sideP(s1, v1), sideP(s0, v1)]);
    const WS = 'M30 34Q31 27 38 27H62Q69 27 70 34L71 56H29Z';
    const F_BAND = 'M23.1 62H77.9L78.4 70H22.4Z';
    const F_SKIRT = 'M20.8 88H79.5L80 96Q80 102 74 102H26Q20 102 20 96Z';
    const S_WIN = [sideQuad(0.1, 0.42, 0.16, 0.4), sideQuad(0.55, 0.87, 0.16, 0.4)];
    const S_BAND = sideQuad(0, 1, 0.47, 0.59), S_SKIRT = sideQuad(0, 1, 0.86, 1);
    const LIGHTS = [[25, 76], [63, 76]];
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}h`, 2.4)}${blur(`${u}g`, 3)}
        ${lg(`${u}steel`, STEEL, 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}side`, STEEL_SIDE)}
        ${lg(`${u}roof`, STEEL_ROOF, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}glass`, GLASS)}
        ${lg(`${u}cabin`, CABIN)}
        ${lg(`${u}band`, BAND, 'x1="0" y1="0" x2="1" y2="0"')}
        ${rg(`${u}head`, [[0, HEAD, 0.9], [0.5, 'oklch(0.9 0.1 85)', 0.35], [1, HEAD, 0]])}
        ${lg(`${u}lamp`, [[0, LAMP, 0], [0.5, LAMP, 0.75], [1, LAMP, 0]], 'x1="0" y1="0" x2="1" y2="0"')}
        <clipPath id="${u}sc"><path d="${SIDE}"/></clipPath>
        <clipPath id="${u}wc"><path d="${WS}"/></clipPath></defs>
      <ellipse cx="66" cy="104" rx="48" ry="5" fill="oklch(0.05 0.01 270)" opacity="0.55" filter="url(#${u}h)"/>
      <g class="car">
        <path d="${SIDE}" fill="url(#${u}side)"/>
        ${S_WIN.map(d => `<path d="${d}" fill="url(#${u}cabin)"/>`).join('')}
        <path d="${S_BAND}" fill="url(#${u}band)"/>
        <path d="${S_SKIRT}" fill="${SKIRT}"/>
        <g clip-path="url(#${u}sc)"><path class="lamp" d="M-14 0H14L18 128H-10Z" fill="url(#${u}lamp)" opacity="0"/></g>
        <path d="${SIDE}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
        ${body(ROOF, u, 'roof')}
        ${body(FRONT, u, 'steel')}
        <path d="${WS}" fill="url(#${u}glass)"/>
        <g clip-path="url(#${u}wc)">
          <ellipse cx="50" cy="56" rx="22" ry="9" fill="url(#${u}cabin)" opacity="0.4" filter="url(#${u}g)"/>
          <path class="glint" d="M34 56L46 27H56L44 56Z" fill="#fff" opacity="0.16"/>
        </g>
        <path d="${F_BAND}" fill="url(#${u}band)"/>
        <path d="${F_SKIRT}" fill="${SKIRT}"/>
        <rect x="44" y="98" width="12" height="8" rx="2" fill="${SKIRT}"/>
        ${LIGHTS.map(([x, y]) => `<ellipse class="glow" cx="${x + 6}" cy="${y + 3.5}" rx="13" ry="10" fill="url(#${u}head)" opacity="0.4"/><rect x="${x}" y="${y}" width="12" height="7" rx="3.5" fill="${HEAD}"/>`).join('')}
        <path d="${FRONT}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      </g>`;
    const car = svg.querySelector('.car'), lamp = svg.querySelector('.lamp'), glint = svg.querySelector('.glint');
    const glows = svg.querySelectorAll('.glow');
    // lean: degrees. on: the headlamp level. p: the lamp's place along the side.
    const st = { lean: 0, leanTo: 0, on: 0.4, onTo: 0.4, p: 2, t: 0, live: false, rock: 0, rockTo: 0 };
    const draw = () => {
      const rock = st.rock * sin(st.t * 7) * 0.9;
      car.setAttribute('transform', `rotate(${f(st.lean + rock)} 66 104)`);
      glows.forEach(g => g.setAttribute('opacity', f(st.on)));
      // The lamp pool slides from the front to the back of the car.
      const [x, y] = sideP(clamp(st.p, -0.4, 1.4), 0);
      lamp.setAttribute('transform', `translate(${f(x)} ${f(y - 20)}) skewX(-4)`);
      lamp.setAttribute('opacity', st.p < 1.4 ? 1 : 0);
      glint.setAttribute('opacity', f(0.16 + 0.2 * clamp(1 - Math.abs(st.p + 0.15) * 3)));
    };
    const tick = clock(time => {
      const dt = Math.min(0.1, time - (st.t || time));
      st.t = time;
      st.lean += (st.leanTo - st.lean) * 0.1;
      st.on += (st.onTo - st.on) * 0.15;
      st.rock += (st.rockTo - st.rock) * 0.08;
      // A new lamp comes in at the front while the car runs.
      if (st.p < 1.4) st.p += dt * 1.7;
      else if (st.live) st.p = -0.4;
      draw();
      // A car at rest stops its tick: an idle menu does no work.
      if (!st.live && st.p >= 1.4 && Math.abs(st.lean) + Math.abs(st.on - 0.4) + st.rock < 0.02) {
        Object.assign(st, { lean: 0, on: 0.4, rock: 0 }); draw(); tick.stop();
      }
    });
    draw();
    const c = {
      enter(p) { st.live = true; st.onTo = 1; st.rockTo = 1; if (st.p >= 1.4) st.p = -0.4; tick.start(); c.move(p); },
      // The car leans into a bend toward the pointer.
      move(p) { if (p) st.leanTo = clamp((p[0] - 64) / 44, -1, 1) * 5; },
      leave() { st.live = false; st.leanTo = 0; st.onTo = 0.4; st.rockTo = 0; tick.start(); },
    };
    // The demo swings the bend from side to side.
    hook('subway', c, { period: 3.6, at: a => [64 + 40 * sin(a), 60] });
  }
  return toys["subway"];
}
