// Menu icon: tarpwrap. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'tarpwrap');
  // Leaky condo: the block in its white tarp, a work lamp behind it (icon spike tarpwrap-1, A).
  // Near the pointer a gust fills the sheet: its sides belly and its loose hem waves.
  // The lamp behind the sheet follows the pointer.
  {
    const { f, clamp, lerp, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('tarpwrap').querySelector('svg'), u = 'tpw-';
    const SHEET = [[0, 'oklch(0.95 0.015 95)'], [0.55, 'oklch(0.8 0.022 240)'], [1, 'oklch(0.55 0.04 256)']];
    const WARM = [[0, 'oklch(0.98 0.07 92)', 1], [0.4, 'oklch(0.86 0.14 76)', 0.85], [1, 'oklch(0.8 0.14 70)', 0]];
    const COLD = [[0, 'oklch(0.97 0.03 230)', 0.9], [1, 'oklch(0.85 0.07 235)', 0]];
    const urg = (id, stops, cx, cy, r) => rg(id, stops, `gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"`);
    // The sheet's corners: top left, top right, bottom right, bottom left.
    const A = [22, 30], B = [106, 22], C = [106, 92], E = [22, 100], N = 6;
    const at = (x, y) => [lerp(A[0], B[0], x), lerp(lerp(A[1], E[1], y), lerp(B[1], C[1], y), x)];
    // The top edge is tied and straight; the sides and the hem run smooth.
    const soft = pts => {
      let d = `M${f(pts[0][0])} ${f(pts[0][1])}L${f(pts[1][0])} ${f(pts[1][1])}`;
      for (let i = 2; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        d += `Q${f(p[0])} ${f(p[1])} ${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
      }
      return d + 'Z';
    };
    // g: the gust, 0 to 1. ph: the wave's phase.
    const sheet = (g, ph) => {
      const pts = [A, B];
      for (let i = 1; i <= N; i++) { const t = i / N; pts.push([B[0] + Math.sin(t * Math.PI) * (1.5 + 5 * g) + Math.sin(ph + t * 4) * 1.6 * g, lerp(B[1], C[1], t)]); }
      for (let i = 1; i <= N; i++) { const t = i / N; pts.push([lerp(C[0], E[0], t), lerp(C[1], E[1], t) + Math.sin(ph * 1.3 + t * 7) * (1.2 + 4.2 * g) * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.9 + 0.15)]); }
      for (let i = 1; i < N; i++) { const t = i / N; pts.push([E[0] - Math.sin(t * Math.PI) * (1.5 + 5 * g) - Math.sin(ph + 2 + t * 4) * 1.6 * g, lerp(E[1], A[1], t)]); }
      return soft(pts);
    };
    const ln = (p, q) => `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
    svg.dataset.box = '12 12 104 104';
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 3)}${lg(`${u}sheet`, SHEET, 'x1="0" y1="0" x2="0.6" y2="1"')}${urg(`${u}warm`, WARM, 56, 68, 38)}${urg(`${u}cold`, COLD, 86, 42, 17)}</defs>
      <ellipse cx="64" cy="112" rx="46" ry="6" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#${u}b)"/>
      <path d="M18 24L110 15V27L18 36Z" fill="oklch(0.24 0.025 262)"/>
      <path d="M24 96V114M51 94V112M78 91V110M104 88V107" stroke="oklch(0.72 0.012 250)" stroke-width="3.2" stroke-linecap="round"/>
      <path class="tpw-s" fill="url(#${u}sheet)"/><path class="tpw-s" fill="url(#${u}warm)"/><path class="tpw-s" fill="url(#${u}cold)"/>
      <path d="${ln(at(0.33, 0.03), at(0.33, 0.95))}${ln(at(0.66, 0.03), at(0.66, 0.95))}${ln(at(0.02, 0.5), at(0.98, 0.5))}" fill="none" stroke="oklch(0.3 0.04 258)" stroke-opacity="0.3" stroke-width="3"/>
      <path class="tpw-s" fill="url(#${u}lit)"/><path class="tpw-s" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
    const ss = svg.querySelectorAll('.tpw-s'), warm = svg.querySelector(`#${u}warm`);
    const st = { g: 0, v: 0, ph: 0, live: false, x: 0.4, xTo: 0.4, y: 0.6, yTo: 0.6 };
    const draw = () => {
      const d = sheet(st.g, st.ph), p = at(st.x, st.y);
      ss.forEach(e => e.setAttribute('d', d));
      warm.setAttribute('cx', f(p[0])); warm.setAttribute('cy', f(p[1])); warm.setAttribute('r', f(38 + 8 * st.g));
    };
    const lp = clock(() => {
      st.v = (st.v + ((st.live ? 1 : 0) - st.g) * 0.08) * 0.82;
      st.g += st.v;
      // The wave runs only while the gust blows.
      if (st.live || st.g > 0.02) st.ph += 0.11 + 0.2 * st.g;
      st.x += (st.xTo - st.x) * 0.14; st.y += (st.yTo - st.y) * 0.14;
      if (!st.live && Math.abs(st.v) < 0.002 && st.g < 0.02 && Math.abs(st.xTo - st.x) < 0.004) { st.g = 0; lp.stop(); }
      draw();
    });
    draw();
    const aim = p => { st.xTo = clamp((p[0] - 20) / 88); st.yTo = clamp((p[1] - 22) / 80); lp.start(); };
    hook('tarpwrap', {
      enter(p) { st.live = true; lp.start(); if (p) aim(p); },
      move(p) { if (p) aim(p); },
      leave() { st.live = false; st.xTo = 0.4; st.yTo = 0.6; lp.start(); },
    }, { period: 4, at: t => [64 + 34 * Math.sin(t), 62 + 16 * Math.cos(t)] });
  }
  return toys["tarpwrap"];
}
