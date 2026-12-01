// Menu icon: washline. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 26 104 84"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'washline');
  // Washing line: two worn posts, a pulley line and three pieces in the toy's colours.
  // The washing leans away from the pointer; a quick stroke blows it like a gust.
  {
    const svg = $('washline').querySelector('svg'), u = 'wl-';
    const f = n => +(+n).toFixed(2), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
    const NSV = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NSV, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
    const poly = pts => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
    // The wardrobe: a cream sheet, a blue shirt, a coral towel; each with a shade.
    const CLOTH = [
      { t: [0.07, 0.36], h: 33, base: 'oklch(0.93 0.03 85)', shade: 'oklch(0.76 0.04 75)' },
      { t: [0.42, 0.62], h: 26, base: 'oklch(0.6 0.14 250)', shade: 'oklch(0.42 0.13 256)' },
      { t: [0.68, 0.9], h: 21, base: 'oklch(0.72 0.15 35)', shade: 'oklch(0.55 0.15 30)' },
    ];
    // The line sags as a quadratic between the two pulley wheels.
    const A = [22, 37], B = [106, 40], C = [64, 50.5];
    const at = t => [lerp(lerp(A[0], C[0], t), lerp(C[0], B[0], t), t), lerp(lerp(A[1], C[1], t), lerp(C[1], B[1], t), t)];
    // A piece's top follows the line; its hem blows sideways and ripples.
    const piece = (c, sway, wave) => {
      const top = [], bot = [];
      for (let i = 0; i <= 6; i++) top.push(at(lerp(c.t[0], c.t[1], i / 6)));
      for (let i = 6; i >= 0; i--) {
        const p = top[i];
        bot.push([p[0] + sway * c.h * 0.55, p[1] + c.h * (1 - Math.abs(sway) * 0.18) + Math.sin(wave + (i / 6) * 4.2) * 1.4]);
      }
      return [...top, ...bot];
    };
    const stop = (o, c, a = 1) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${a}"/>`;
    let line = 'M' + at(0).map(f).join(' ');
    for (let i = 1; i <= 24; i++) line += 'L' + at(i / 24).map(f).join(' ');
    const post = 'oklch(0.6 0.04 65)';
    svg.innerHTML = `<defs>
        <linearGradient id="${u}rim" x1="0" y1="0" x2="1" y2="1">${stop(0, '#fff', 0.62)}${stop(0.5, '#fff', 0)}</linearGradient>
        <radialGradient id="${u}lit" cx="0.32" cy="0.26" r="0.7">${stop(0, '#fff', 0.38)}${stop(1, '#fff', 0)}</radialGradient>
        <linearGradient id="${u}post" x1="0" y1="0" x2="1" y2="0">${stop(0, post)}${stop(0.45, 'oklch(0.44 0.04 58)')}${stop(1, 'oklch(0.27 0.03 50)')}</linearGradient>
        ${CLOTH.map((c, i) => `<linearGradient id="${u}c${i}" x1="0" y1="0" x2="0.4" y2="1">${stop(0, c.base)}${stop(1, c.shade)}</linearGradient>`).join('')}
        <filter id="${u}b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>
      </defs>
      <ellipse cx="64" cy="106" rx="50" ry="3.6" fill="oklch(0.05 0.01 260)" opacity="0.55" filter="url(#${u}b)"/>
      <path d="M17 106V35Q17 31 20 31H21Q24 31 24 35V106Z" fill="url(#${u}post)"/>
      <path d="M17.6 104V35Q17.6 32 20 31.8" stroke="url(#${u}rim)" stroke-width="1" fill="none"/>
      <g transform="rotate(-3 107 106)"><path d="M104 106V38Q104 34 107 34H108Q111 34 111 38V106Z" fill="url(#${u}post)"/>
      <path d="M104.6 104V38Q104.6 35 107 34.8" stroke="url(#${u}rim)" stroke-width="1" fill="none"/></g>
      <path d="${line}" fill="none" stroke="oklch(0.22 0.01 260)" stroke-width="1.3"/>
      <g id="${u}cloth"></g>
      ${[A, B].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="3.8" fill="oklch(0.32 0.01 250)" stroke="oklch(0.7 0.01 250)" stroke-width="1.1"/><circle r="1.1" fill="oklch(0.85 0.01 250)"/></g>`).join('')}`;
    const cloth = svg.querySelector(`#${u}cloth`);
    const parts = CLOTH.map((c, i) => ({
      c,
      faces: [mk('path', { fill: `url(#${u}c${i})` }, cloth), mk('path', { fill: `url(#${u}lit)`, opacity: 0.5 }, cloth),
        mk('path', { fill: 'none', stroke: `url(#${u}rim)`, 'stroke-width': 0.8, opacity: 0.7 }, cloth)],
      pegs: [0, 1].map(() => mk('rect', { width: 2.2, height: 4.4, rx: 0.6, fill: 'oklch(0.78 0.1 65)' }, cloth)),
      sway: 0, v: 0,
    }));
    // px is the pointer's x, or null; wind is the last stroke's gust.
    const st = { px: null, wind: 0, live: false };
    const draw = time => {
      parts.forEach((p, i) => {
        const pts0 = piece(p.c, 0, 0), cx = (pts0[0][0] + pts0[6][0]) / 2;
        // A piece leans away from a near pointer; the gust adds on top.
        const dx = st.px == null ? 0 : cx - st.px;
        const push = st.px == null ? 0 : Math.sign(dx) * Math.exp(-Math.abs(dx) / 16) * 0.42;
        const target = push + st.wind * (1 - i * 0.12) + (st.live ? Math.sin(time * 2.1 + i * 1.7) * 0.05 : 0);
        // A spring carries each hem toward its target, so pieces lag and swing.
        p.v += (target - p.sway) * 0.22; p.v *= 0.72; p.sway += p.v;
        const pts = piece(p.c, p.sway, (st.live ? time * 3.2 : 0) + i * 2), d = poly(pts);
        p.faces.forEach(e => e.setAttribute('d', d));
        [pts[0], pts[6]].forEach((q, j) => { p.pegs[j].setAttribute('x', f(q[0] - 1.1 + (j ? -2 : 2))); p.pegs[j].setAttribute('y', f(q[1] - 2.2)); });
      });
      st.wind *= 0.9;
    };
    // The clock stops once the pointer has left and every hem has come to rest.
    const tick = () => {
      draw(gsap.ticker.time);
      if (!st.live && parts.every(p => Math.abs(p.sway) < 0.004 && Math.abs(p.v) < 0.004)) stopNow();
    };
    let running = false, demo = null, last = null;
    const start = () => { if (!running) { running = true; gsap.ticker.add(tick); } };
    const stopNow = () => { if (running) { running = false; gsap.ticker.remove(tick); parts.forEach(p => { p.sway = p.v = 0; }); draw(0); } };
    draw(0);
    const ctl = {
      // With no pointer, a breeze comes and goes by itself.
      enter() {
        st.live = true; start();
        demo = gsap.to(st, { wind: 0.35, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      },
      move(p) {
        if (!st.live) return;
        // The pointer takes over from the breeze.
        demo?.kill(); demo = null;
        st.px = p[0];
        if (last) st.wind = clamp(st.wind + (p[0] - last[0]) * 0.035, -0.6, 0.6);
        last = p;
      },
      leave() {
        demo?.kill(); demo = null; last = null; st.px = null; st.live = false; st.wind = 0;
      },
    };
    // The main shelf passes the pointer in viewBox units; focus passes none.
    toys.washline = {
      enter(p) { ctl.enter(); if (p) ctl.move(p); },
      move(p) { if (p) ctl.move(p); },
      leave() { ctl.leave(); },
      play() { ctl.enter(); return { kill() {} }; },
      rest() { ctl.leave(); },
    };
  }
  return toys["washline"];
}
