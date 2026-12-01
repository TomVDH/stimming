// Menu icon: volcano. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -8.16 130.33 130.33"};

export const markup = `<defs><linearGradient id="volcano-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="volcano-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="volcano-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="volcano-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"></feGaussianBlur></filter>
          <linearGradient id="volcano-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.44 0.035 35); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.24 0.025 25); stop-opacity: 1"></stop></linearGradient><linearGradient id="volcano-ash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.02 40); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.4 0.03 35); stop-opacity: 1"></stop></linearGradient><linearGradient id="volcano-lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.08 90); stop-opacity: 1"></stop><stop offset="0.4" style="stop-color: oklch(0.85 0.17 65); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.62 0.22 35); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="volcano-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.9 0.15 70); stop-opacity: 0.95"></stop><stop offset="0.45" style="stop-color: oklch(0.72 0.2 45); stop-opacity: 0.55"></stop><stop offset="1" style="stop-color: oklch(0.6 0.2 35); stop-opacity: 0"></stop></radialGradient>
          <linearGradient id="volcano-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.75 0.17 50); stop-opacity: 0"></stop><stop offset="1" style="stop-color: oklch(0.72 0.19 45); stop-opacity: 0.75"></stop></linearGradient></defs>
        <ellipse cx="64" cy="112" rx="52" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#volcano-b)"></ellipse>
        <circle class="halo" cx="64" cy="50" r="30" fill="url(#volcano-glow)" opacity="0.5"></circle>
        <g class="pl"><path class="pp" fill="url(#volcano-ash)" d="M69.53 44.35A10.92 10.92 0 1 0 47.68 44.35A10.92 10.92 0 1 0 69.53 44.35ZM82.65 39.25A12.35 12.35 0 1 0 57.95 39.25A12.35 12.35 0 1 0 82.65 39.25ZM68.15 30.75A10.45 10.45 0 1 0 47.25 30.75A10.45 10.45 0 1 0 68.15 30.75ZM82.13 26.5A10.92 10.92 0 1 0 60.28 26.5A10.92 10.92 0 1 0 82.13 26.5ZM72.6 19.7A9.5 9.5 0 1 0 53.6 19.7A9.5 9.5 0 1 0 72.6 19.7Z"></path><path class="pp" fill="url(#volcano-lit)" d="M69.53 44.35A10.92 10.92 0 1 0 47.68 44.35A10.92 10.92 0 1 0 69.53 44.35ZM82.65 39.25A12.35 12.35 0 1 0 57.95 39.25A12.35 12.35 0 1 0 82.65 39.25ZM68.15 30.75A10.45 10.45 0 1 0 47.25 30.75A10.45 10.45 0 1 0 68.15 30.75ZM82.13 26.5A10.92 10.92 0 1 0 60.28 26.5A10.92 10.92 0 1 0 82.13 26.5ZM72.6 19.7A9.5 9.5 0 1 0 53.6 19.7A9.5 9.5 0 1 0 72.6 19.7Z"></path><path class="pp" fill="url(#volcano-under)" d="M69.53 44.35A10.92 10.92 0 1 0 47.68 44.35A10.92 10.92 0 1 0 69.53 44.35ZM82.65 39.25A12.35 12.35 0 1 0 57.95 39.25A12.35 12.35 0 1 0 82.65 39.25ZM68.15 30.75A10.45 10.45 0 1 0 47.25 30.75A10.45 10.45 0 1 0 68.15 30.75ZM82.13 26.5A10.92 10.92 0 1 0 60.28 26.5A10.92 10.92 0 1 0 82.13 26.5ZM72.6 19.7A9.5 9.5 0 1 0 53.6 19.7A9.5 9.5 0 1 0 72.6 19.7Z"></path><path class="pp" fill="none" stroke="url(#volcano-rim)" stroke-width="2" d="M69.53 44.35A10.92 10.92 0 1 0 47.68 44.35A10.92 10.92 0 1 0 69.53 44.35ZM82.65 39.25A12.35 12.35 0 1 0 57.95 39.25A12.35 12.35 0 1 0 82.65 39.25ZM68.15 30.75A10.45 10.45 0 1 0 47.25 30.75A10.45 10.45 0 1 0 68.15 30.75ZM82.13 26.5A10.92 10.92 0 1 0 60.28 26.5A10.92 10.92 0 1 0 82.13 26.5ZM72.6 19.7A9.5 9.5 0 1 0 53.6 19.7A9.5 9.5 0 1 0 72.6 19.7Z"></path></g>
        <path d="M8 110C29 106 35 80 50 54Q64 59 78 54C93 80 99 106 120 110Z" fill="url(#volcano-rock)"></path><path d="M8 110C29 106 35 80 50 54Q64 59 78 54C93 80 99 106 120 110Z" fill="url(#volcano-lit)"></path><path d="M8 110C29 106 35 80 50 54Q64 59 78 54C93 80 99 106 120 110Z" fill="none" stroke="url(#volcano-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path class="tg" d="M67 56Q72 68 76 78Q80 88 78 100L72 100Q74 88 70 78Q65 67 61 57Z" fill="url(#volcano-lava)" opacity="0.75"></path>
        <ellipse class="cr" cx="64" cy="55.5" rx="13" ry="3.4" fill="url(#volcano-lava)"></ellipse>
        <g class="bombs"><circle r="3.2" fill="oklch(0.93 0.13 80)" opacity="0" cx="64" cy="50"></circle><circle r="3.2" fill="oklch(0.93 0.13 80)" opacity="0" cx="64" cy="50"></circle><circle r="3.2" fill="oklch(0.93 0.13 80)" opacity="0" cx="64" cy="50"></circle><circle r="3.2" fill="oklch(0.93 0.13 80)" opacity="0" cx="64" cy="50"></circle></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'volcano');
  // Volcano: a basalt cone, a white-hot crater, a plume lit from below (icon spike volcano-1, A).
  // Play erupts it: the glow flares, the plume swells and bombs fly out; rest lets it settle.
  {
    const tile = $('volcano'), svg = tile.querySelector('svg');
    const pp = [...svg.querySelectorAll('.pp')], halo = svg.querySelector('.halo'), tg = svg.querySelector('.tg');
    const bombs = [...svg.querySelectorAll('.bombs circle')];
    const CX = 64, CY = 54;
    const r2 = n => +n.toFixed(2);
    const PUFFS = [[-6, -9, 11.5], [7, -15, 13], [-7, -25, 11], [8, -30, 11.5], [-1, -38, 10]];
    const ARCS = [[-26, -30, 0], [24, -36, 0.25], [-14, -44, 0.5], [32, -22, 0.75]];
    // Five billows over the crater; k swells them and lifts them.
    const plume = k => PUFFS.map(([x, y, r]) => {
      const R = r * (0.95 + 0.3 * k), px = CX + x * (0.9 + 0.2 * k), py = CY - 2 + y * (0.85 + 0.35 * k);
      return `M${r2(px + R)} ${r2(py)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(px - R)} ${r2(py)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(px + R)} ${r2(py)}Z`;
    }).join('');
    const st = { e: 0, to: 0, t: 0, live: false };
    let ticking = false;
    const draw = () => {
      const d = plume(st.e);
      pp.forEach(p => p.setAttribute('d', d));
      halo.setAttribute('opacity', r2(0.5 + 0.5 * st.e));
      halo.setAttribute('r', r2(30 + 8 * st.e));
      tg.setAttribute('opacity', r2(0.75 + 0.25 * st.e));
      // Bombs fly out on arcs, each on its own phase.
      bombs.forEach((c, i) => {
        const a = ARCS[i], ph = st.t ? (st.t * 0.7 + a[2]) % 1 : 0;
        c.setAttribute('cx', r2(CX + a[0] * ph));
        c.setAttribute('cy', r2(CY - 4 + a[1] * 2 * ph + 46 * ph * ph));
        c.setAttribute('opacity', r2(st.e * Math.sin(Math.PI * ph)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.04);
      draw();
      // The clock stops once the plume settles and the glow is low.
      if (!st.live && st.e < 0.01) {
        Object.assign(st, { e: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.volcano = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["volcano"];
}
