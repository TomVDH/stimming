// Menu icon: pins. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"18 7 95 102"};

export const markup = '';

export function draw(svg) {
  const { el, d, $, toys, kit } = context(svg, 'pins');
  // Pin art: orange pin-screen box with a splayed chrome hand (icon spike pins-1, A).
  {
    const { f, clamp, poly, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('pins').querySelector('svg'), u = 'pins-';
    const OR = (l, c = 0.19, h = 45) => `oklch(${l} ${c} ${h})`;
    const grid = (cols, span) => {
      const pts = [], du = (2 * span) / (cols - 1), dv = du * 0.866;
      const rows = Math.floor((2 * span) / dv) + 1, v0 = -((rows - 1) * dv) / 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = -span + i * du + (j & 1 ? 0.25 : -0.25) * du;
        if (Math.abs(x) <= span + 0.01) pts.push([x, v0 + j * dv]);
      }
      return { pts, du };
    };
    const seg = (p, a, b, r) => {
      const pa = [p[0] - a[0], p[1] - a[1]], ba = [b[0] - a[0], b[1] - a[1]];
      const t = clamp((pa[0] * ba[0] + pa[1] * ba[1]) / (ba[0] ** 2 + ba[1] ** 2));
      return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t) - r;
    };
    const HAND = [
      [[-0.4, 0.4], [-0.84, 0], 0.12], [[-0.28, 0.02], [-0.53, -0.6], 0.11],
      [[-0.05, -0.02], [-0.09, -0.85], 0.115], [[0.19, 0.02], [0.36, -0.66], 0.11],
      [[0.36, 0.14], [0.68, -0.3], 0.1], [[0, 0.32], [0.02, 1.3], 0.34], [[-0.12, 0.26], [0.16, 0.26], 0.3],
    ];
    const hand = p => Math.min(...HAND.map(([a, b, r]) => seg(p, a, b, r)));
    const REST = p => clamp(0.5 - hand(p) / 0.09) * (0.6 + 0.14 * clamp(1 - Math.hypot(p[0] + 0.02, p[1] - 0.3) / 0.5));
    const TH = 24 * Math.PI / 180, CS = Math.cos(TH), SN = Math.sin(TH);
    const AS = 40, AV = 37, AE = 0.26, AC = [62, 60], AD = 0.5, AH = 0.62, AF = 1.17;
    const aP = (x, y, h) => [AC[0] + (x * CS - h * SN) * AS, AC[1] + y * AV + (x * SN + h * CS) * AE * AS];
    const aFace = p => { const x = (p[0] - AC[0]) / (CS * AS); return [x, (p[1] - AC[1] - x * SN * AE * AS) / AV]; };
    const AG = grid(14, 0.93), quad = (k, kv, h) => poly([aP(-k, -kv, h), aP(k, -kv, h), aP(k, kv, h), aP(-k, kv, h)]);
    const h0 = 0.08, hb = -AD;
    const B = {
      front: quad(AF, AF, h0), inner: quad(1, 1, h0), screen: quad(1, 1, 0),
      top: poly([aP(-AF, -AF, h0), aP(AF, -AF, h0), aP(AF, -AF, hb), aP(-AF, -AF, hb)]),
      side: poly([aP(AF, -AF, h0), aP(AF, AF, h0), aP(AF, AF, hb), aP(AF, -AF, hb)]),
      lip: poly([aP(-1, -1, h0), aP(1, -1, h0), aP(1, -1, 0), aP(-1, -1, 0)]),
    };
    const notches = [];
    for (const t of [-0.5, 0, 0.5]) {
      const e = AF - 0.01, k = (AF + 1) / 2;
      notches.push([aP(t, -e, h0), aP(t, -k, h0)], [aP(t, e, h0), aP(t, k, h0)], [aP(-e, t, h0), aP(-k, t, h0)], [aP(e, t, h0), aP(k, t, h0)]);
    }
    const hr = 0.46 * AG.du * AS * CS;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 3)}
        ${lg(`${u}front`, [[0, OR(0.8, 0.16, 56)], [0.55, OR(0.7)], [1, OR(0.58, 0.18, 40)]], 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}top`, [[0, OR(0.86, 0.13, 62)], [1, OR(0.76, 0.16, 54)]], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}side`, [[0, OR(0.52, 0.17, 42)], [1, OR(0.4, 0.14, 38)]])}
        ${lg(`${u}screen`, [[0, 'oklch(0.2 0.012 260)'], [1, 'oklch(0.1 0.01 260)']], 'x1="0" y1="0" x2="1" y2="1"')}
        ${rg(`${u}chrome`, [[0, 'oklch(0.99 0.005 250)'], [0.4, 'oklch(0.84 0.015 250)'], [1, 'oklch(0.44 0.02 255)']], 'cx="0.34" cy="0.3" r="0.75"')}
        ${rg(`${u}hot`, [[0, '#fff'], [0.45, 'oklch(0.95 0.01 250)'], [1, 'oklch(0.6 0.02 255)']], 'cx="0.34" cy="0.3" r="0.75"')}</defs>
      <ellipse cx="${AC[0] + 4}" cy="${f(aP(0, AF, 0)[1] + 4)}" rx="50" ry="6" fill="oklch(0.05 0.01 40)" opacity="0.55" filter="url(#${u}b)"/>
      <g class="fit">
        <path d="${B.side}" fill="url(#${u}side)"/>
        <path d="${B.top}" fill="url(#${u}top)"/>
        <path d="${B.front}${B.inner}" fill-rule="evenodd" fill="url(#${u}front)"/>
        <path d="${B.front}${B.inner}" fill-rule="evenodd" fill="url(#${u}lit)"/>
        <path d="${B.screen}" fill="url(#${u}screen)"/>
        <path d="${B.lip}" fill="${OR(0.46, 0.16, 40)}"/>
        <path d="${notches.map(([a, b]) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`).join('')}" stroke="${OR(0.5, 0.17, 40)}" stroke-width="2.6"/>
        <path d="${poly([aP(-AF, -AF, h0), aP(AF, -AF, h0), aP(AF, -AF, hb), aP(AF, AF, hb), aP(AF, AF, h0), aP(-AF, AF, h0)])}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
        <g class="pins"></g>
      </g>`;
    const box = svg.querySelector('.pins');
    const pins = AG.pts.map(c => {
      const g = el('g', {}, box);
      return { c, rest: REST(c), push: 0, hold: 0, g, rod: el('path', { stroke: 'oklch(0.5 0.02 255)', 'stroke-linecap': 'round', fill: 'none' }, g), hi: el('path', { stroke: 'oklch(0.9 0.01 250)', 'stroke-linecap': 'round', fill: 'none' }, g), hd: el('circle', { fill: `url(#${u}chrome)` }, g) };
    });
    const paint = () => {
      for (const p of pins) {
        const h = Math.max(p.rest, p.push), b = aP(p.c[0], p.c[1], 0), t = aP(p.c[0], p.c[1], h * AH);
        p.z = p.c[0] * SN + h * AH * CS;
        const w = hr * 1.05, dp = h > 0.04 ? `M${f(b[0])} ${f(b[1])}L${f(t[0])} ${f(t[1])}` : '';
        p.rod.setAttribute('d', dp); p.rod.setAttribute('stroke-width', f(w));
        p.hi.setAttribute('d', dp && `M${f(b[0])} ${f(b[1] - w * 0.22)}L${f(t[0])} ${f(t[1] - w * 0.22)}`); p.hi.setAttribute('stroke-width', f(w * 0.34));
        p.hd.setAttribute('cx', f(t[0])); p.hd.setAttribute('cy', f(t[1])); p.hd.setAttribute('r', f(hr * (1 + 0.12 * h)));
        p.g.setAttribute('opacity', f(0.38 + 0.62 * clamp(h * 2.5)));
        p.hd.setAttribute('fill', h > 0.95 ? `url(#${u}hot)` : `url(#${u}chrome)`);
      }
      pins.slice().sort((a, b) => a.z - b.z).forEach(p => box.appendChild(p.g));
    };
    const st = { live: false, p: null, last: 0 }, top = 1.55;
    const lp = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time));
      st.last = time;
      let moving = false;
      for (const p of pins) {
        if (st.live && st.p) {
          const k = top * Math.exp(-((p.c[0] - st.p[0]) ** 2 + (p.c[1] - st.p[1]) ** 2) / 0.06);
          if (k > p.push - 0.01) { p.push += (k - p.push) * Math.min(1, dt * 12); p.hold = 0.5; }
        }
        if (p.hold > 0) p.hold -= dt; else p.push = Math.max(0, p.push - dt * 0.7 * top);
        if (p.push > 0.002) moving = true;
      }
      paint();
      if (!st.live && !moving) { st.last = 0; lp.stop(); }
    });
    paint();
    hook('pins', {
      enter(p) { st.live = true; st.p = p && aFace(p); lp.start(); },
      move(p) { st.p = p && aFace(p); },
      leave() { st.live = false; st.p = null; lp.start(); },
    }, { period: 4, at: a => [62 + 24 * Math.cos(a), 60 + 20 * Math.sin(a)] });
  }
  return toys["pins"];
}
