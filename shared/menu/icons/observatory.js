// Menu icon: observatory. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"23 13 87 103"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'observatory');
  // Observatory (a@observatory-3): refractor on German mount; slews to pointer star, flips across pier, catches starlight.
  {
    const { f, clamp, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('observatory').querySelector('svg'), u = 'obs-';
    const { sin, cos, atan2, PI } = Math, RAD = PI / 180;
    const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const LX = 0.6, LY = 0.8;
    const WHITE = [[0, 'oklch(0.99 0.004 250)'], [0.4, 'oklch(0.93 0.008 250)'], [0.78, 'oklch(0.72 0.018 255)'], [1, 'oklch(0.52 0.025 260)']];
    const CYL = (hi, mid, lo) => [[0, lo], [0.3, hi], [0.55, mid], [1, lo]];
    const BRASS = CYL('oklch(0.93 0.11 92)', 'oklch(0.76 0.13 78)', 'oklch(0.46 0.09 60)');
    const IRON = CYL('oklch(0.62 0.04 180)', 'oklch(0.44 0.035 186)', 'oklch(0.22 0.02 205)');
    const IRON_H = [[0, 'oklch(0.6 0.04 178)'], [0.45, 'oklch(0.42 0.035 186)'], [1, 'oklch(0.22 0.022 205)']];
    const GLASS = [[0, 'oklch(0.5 0.09 250)'], [0.6, 'oklch(0.22 0.05 265)'], [1, 'oklch(0.12 0.02 275)']];
    const STAR = 'oklch(0.97 0.04 230)';
    const PV = [55, 57], A_REST = 36;
    const T_MAIN = 'M-21 -7.2L40 -8.5L40 8.5L-21 7.2Z';
    const T_CAP = 'M39 -10.2H55.5Q57 -10.2 57 -8.7V8.7Q57 10.2 55.5 10.2H39Z';
    const T_CELL = 'M36.5 -9.6H42V9.6H36.5Z';
    const T_TAIL = 'M-24 -8.4H-19V8.4H-24Z';
    const T_DRAW = 'M-33 -4.4H-23.5V4.4H-33Z';
    const T_EYE = 'M-37.5 -3H-32.5V3H-37.5Z';
    const T_RINGS = 'M-4 -9.4H1V9.4H-4ZM15 -9.8H20V9.8H15Z';
    const EDGE = s => `M-21 ${s * 7.2}L40 ${s * 8.5}M39 ${s * 10.2}H55.5`;
    const PIER = 'M48.5 76H61.5L63.5 105H46.5Z';
    const FOOT = 'M44 103H66Q72 103 74 109L75 113Q75.5 116 72.5 116H37.5Q34.5 116 35 113L36 109Q38 103 44 103Z';
    const CAP = 'M45 72.5H65Q67 72.5 67 74.5V77.5Q67 79.5 65 79.5H45Q43 79.5 43 77.5V74.5Q43 72.5 45 72.5Z';
    const HEAD = 'M50.2 75.6L41.4 61.2Q39.6 58.2 42.6 56.4L50 52Q53 50.2 54.8 53.2L64 68.4Q65.6 71.2 62.8 73L56 77Q53 78.8 50.2 75.6Z';
    const W_SHAFT = 'M0 -2.4H38V2.4H0Z';
    const W_DISC = 'M24 -10.6Q24 -11.8 25.2 -11.8H35.6V11.8H25.2Q24 11.8 24 10.6Z';
    const W_FACE = 'M35.6 -11.8A3.4 11.8 0 0 1 35.6 11.8A3.4 11.8 0 0 1 35.6 -11.8Z';
    const W_NUT = 'M38.4 -3.6H41.4V3.6H38.4Z';
    const cwAngle = a => -90 + (90 - a) * 0.6;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}
        ${lg(`${u}wa`, WHITE, 'gradientUnits="userSpaceOnUse" x1="0" y1="-10" x2="0" y2="10"')}
        ${lg(`${u}wb`, WHITE, 'gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="-10"')}
        ${lg(`${u}brass`, BRASS)}${lg(`${u}iron`, IRON)}
        ${lg(`${u}ironh`, IRON_H, 'x1="0" y1="0" x2="1" y2="0.25"')}
        ${lg(`${u}steel`, CYL('oklch(0.9 0.008 250)', 'oklch(0.7 0.01 250)', 'oklch(0.4 0.015 255)'))}
        ${lg(`${u}glass`, GLASS, 'x1="0.2" y1="0" x2="0.8" y2="1"')}
        ${lg(`${u}face`, [[0, 'oklch(0.58 0.035 182)'], [1, 'oklch(0.32 0.025 198)']], 'x1="0" y1="0" x2="1" y2="1"')}
        ${rg(`${u}catch`, [[0, '#fff', 1], [0.35, STAR, 0.9], [1, STAR, 0.15]], 'cx="0.5" cy="0.5" r="0.6"')}
        ${rg(`${u}halo`, [[0, STAR, 0.55], [0.4, STAR, 0.18], [1, STAR, 0]])}</defs>
      <ellipse cx="55" cy="116" rx="27" ry="4" fill="oklch(0.05 0.01 260)" opacity="0.55" filter="url(#${u}b)"/>
      <circle class="halo" cx="0" cy="0" r="20" fill="url(#${u}halo)" opacity="0"/>
      ${body(FOOT, u, 'ironh')}${body(PIER, u, 'ironh')}${body(CAP, u, 'ironh')}${body(HEAD, u, 'ironh')}
      <g class="cw">${body(W_SHAFT, u, 'steel')}${body(W_DISC, u, 'iron')}<path d="${W_FACE}" fill="url(#${u}face)"/><path d="${W_FACE}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/><path d="${W_NUT}" fill="url(#${u}steel)"/></g>
      <circle cx="${PV[0]}" cy="${PV[1]}" r="9.5" fill="url(#${u}ironh)"/><circle cx="${PV[0]}" cy="${PV[1]}" r="9.5" fill="url(#${u}lit)"/>
      <g class="tube">
        <path d="${T_EYE}" fill="oklch(0.2 0.015 250)"/>
        ${body(T_DRAW, u, 'brass')}${body(T_TAIL, u, 'brass')}
        <path d="${T_MAIN}${T_CAP}" fill="url(#${u}wa)"/>
        <path class="wb" d="${T_MAIN}${T_CAP}" fill="url(#${u}wb)" opacity="0"/>
        <path d="${T_MAIN}" fill="url(#${u}lit)"/>
        <path class="ea" d="${EDGE(-1)}" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="2" stroke-linecap="round"/>
        <path class="eb" d="${EDGE(1)}" fill="none" stroke="#fff" stroke-opacity="0" stroke-width="2" stroke-linecap="round"/>
        ${body(T_CELL, u, 'brass')}${body(T_RINGS, u, 'iron')}
        <ellipse cx="57" cy="0" rx="3.6" ry="9.2" fill="url(#${u}glass)"/>
        <ellipse class="catch" cx="57" cy="0" rx="3.6" ry="9.2" fill="url(#${u}catch)" opacity="0"/>
      </g>`;
    const Q = s => svg.querySelector(s);
    const tube = Q('.tube'), cw = Q('.cw'), wb = Q('.wb'), ea = Q('.ea'), eb = Q('.eb'), catchE = Q('.catch'), halo = Q('.halo');
    const paint = (a, k) => {
      tube.setAttribute('transform', `translate(${PV[0]} ${PV[1]}) rotate(${f(-a)})`);
      cw.setAttribute('transform', `translate(${PV[0]} ${PV[1]}) rotate(${f(-cwAngle(a))})`);
      const r = a * RAD, ly = LX * sin(r) + LY * cos(r), t = sstep(0.22, -0.22, ly);
      wb.setAttribute('opacity', f(t));
      ea.setAttribute('stroke-opacity', f(0.75 * (1 - t)));
      eb.setAttribute('stroke-opacity', f(0.75 * t));
      catchE.setAttribute('opacity', f(k));
      const o = [PV[0] + 57 * cos(r), PV[1] - 57 * sin(r)];
      halo.setAttribute('cx', f(o[0])); halo.setAttribute('cy', f(o[1])); halo.setAttribute('opacity', f(k));
    };
    const ax = { x: A_REST, v: 0, to: A_REST, step(dt) { this.v += (13 * (this.to - this.x) - 5.4 * this.v) * dt; this.v = clamp(this.v, -140, 140); this.x += this.v * dt; } };
    const st = { live: false, k: 0, last: 0 };
    const clk = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time));
      st.last = time;
      ax.step(dt);
      const on = st.live && Math.abs(ax.v) < 5 && Math.abs(ax.to - ax.x) < 2.5;
      st.k += ((on ? 1 : 0) - st.k) * Math.min(1, dt * (on ? 3 : 6));
      paint(ax.x, st.k);
      if (!st.live && st.k < 0.005 && Math.abs(ax.to - ax.x) < 0.03 && Math.abs(ax.v) < 0.03) { ax.x = ax.to; ax.v = 0; st.k = 0; paint(ax.x, 0); st.last = 0; clk.stop(); }
    });
    const aim = p => {
      if (!p) return;
      let a = atan2(PV[1] - p[1], p[0] - PV[0]) / RAD;
      if (a < 0) a = a < -90 ? 166 : 14;
      a = clamp(a, 14, 166);
      ax.to = a > 78 && a < 102 ? (a < 90 ? 78 : 102) : a;
    };
    paint(A_REST, 0);
    const STARS = [[18, 30], [98, 22], [32, 16]];
    hook('observatory', {
      enter(p) { st.live = true; aim(p); clk.start(); },
      move(p) { aim(p); },
      leave() { st.live = false; ax.to = A_REST; clk.start(); },
    }, { period: 6, at: a => STARS[Math.floor((a / (PI * 2)) * STARS.length) % STARS.length] });
  }
  return toys["observatory"];
}
