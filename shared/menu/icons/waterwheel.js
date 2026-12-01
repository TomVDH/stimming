// Menu icon: waterwheel. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.51 3.49 121.02 121.02"};

export const markup = `<defs><linearGradient id="waterwheel-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="waterwheel-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="waterwheel-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter>
                <linearGradient id="waterwheel-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.085 58); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.36 0.06 45); stop-opacity: 1"></stop></linearGradient><linearGradient id="waterwheel-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.66 0.08 65); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.07 52); stop-opacity: 1"></stop></linearGradient><linearGradient id="waterwheel-wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.03 200); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.08 215); stop-opacity: 1"></stop></linearGradient>
                <radialGradient id="waterwheel-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.06 85); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.85 0.15 65); stop-opacity: 0.85"></stop><stop offset="1" style="stop-color: oklch(0.6 0.16 45); stop-opacity: 0"></stop></radialGradient></defs>
                <ellipse cx="68" cy="114" rx="34" ry="3.5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#waterwheel-b)"></ellipse>
                <circle class="sun" cx="59" cy="62" r="30" fill="url(#waterwheel-sun)" opacity="0.75"></circle>
                <g class="wh" transform="translate(68 70)"><path d="M38 0A38 38 0 1 0 -38 0A38 38 0 1 0 38 0ZM25 0A25 25 0 1 1 -25 0A25 25 0 1 1 25 0Z" fill="oklch(0.24 0.04 40)" fill-rule="evenodd"></path>
                <g class="fills"><path fill="oklch(0.9 0.06 205)" d="M13.5 -23.38L23.38 -13.5L26.11 -24.78L18.18 -29.64L11.66 -29.64ZM23.38 -13.5L27 0L35.01 -8.4L29.24 -19.03L24.72 -19.03ZM27 0L23.38 13.5L34.52 10.22L34.79 -0.01L27.01 -0.01ZM17.89 18.99L13.5 23.38L24.78 26.11L29.15 18.99Z"></path></g>
                <g class="turn" transform="rotate(0)">
                <path d="M-1.35 -26.97L1.35 -26.97L-7.19 -36.29L-10.07 -35.6ZM12.31 -24.03L14.65 -22.68L11.92 -35.03L9.08 -35.87ZM22.68 -14.65L24.03 -12.31L27.84 -24.38L25.8 -26.52ZM26.97 -1.35L26.97 1.35L36.29 -7.19L35.6 -10.07ZM24.03 12.31L22.68 14.65L35.03 11.92L35.87 9.08ZM14.65 22.68L12.31 24.03L24.38 27.84L26.52 25.8ZM1.35 26.97L-1.35 26.97L7.19 36.29L10.07 35.6ZM-12.31 24.03L-14.65 22.68L-11.92 35.03L-9.08 35.87ZM-22.68 14.65L-24.03 12.31L-27.84 24.38L-25.8 26.52ZM-26.97 1.35L-26.97 -1.35L-36.29 7.19L-35.6 10.07ZM-24.03 -12.31L-22.68 -14.65L-35.03 -11.92L-35.87 -9.08ZM-14.65 -22.68L-12.31 -24.03L-24.38 -27.84L-26.52 -25.8Z" fill="url(#waterwheel-wood)"></path>
                <path d="M38 0A38 38 0 1 0 -38 0A38 38 0 1 0 38 0ZM34 0A34 34 0 1 1 -34 0A34 34 0 1 1 34 0Z" fill="url(#waterwheel-wood)" fill-rule="evenodd"></path><path d="M38 0A38 38 0 1 0 -38 0A38 38 0 1 0 38 0ZM34 0A34 34 0 1 1 -34 0A34 34 0 1 1 34 0Z" fill="url(#waterwheel-lit)"></path><path d="M38 0A38 38 0 1 0 -38 0A38 38 0 1 0 38 0ZM34 0A34 34 0 1 1 -34 0A34 34 0 1 1 34 0Z" fill="none" stroke="url(#waterwheel-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <path d="M28 0A28 28 0 1 0 -28 0A28 28 0 1 0 28 0ZM25 0A25 25 0 1 1 -25 0A25 25 0 1 1 25 0Z" fill="url(#waterwheel-wood)" fill-rule="evenodd"></path><path d="M28 0A28 28 0 1 0 -28 0A28 28 0 1 0 28 0ZM25 0A25 25 0 1 1 -25 0A25 25 0 1 1 25 0Z" fill="url(#waterwheel-lit)"></path><path d="M28 0A28 28 0 1 0 -28 0A28 28 0 1 0 28 0ZM25 0A25 25 0 1 1 -25 0A25 25 0 1 1 25 0Z" fill="none" stroke="url(#waterwheel-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <path d="M0.36 -5.99L2.66 -5.38L9.13 -25.41L4.7 -26.59ZM5.37 -2.68L5.99 -0.38L26.57 -4.8L25.38 -9.22ZM5.01 3.31L3.32 4.99L17.44 20.61L20.68 17.36ZM-0.36 5.99L-2.66 5.38L-9.13 25.41L-4.7 26.59ZM-5.37 2.68L-5.99 0.38L-26.57 4.8L-25.38 9.22ZM-5.01 -3.31L-3.32 -4.99L-17.44 -20.61L-20.68 -17.36Z" fill="url(#waterwheel-wood)"></path><path d="M0.36 -5.99L2.66 -5.38L9.13 -25.41L4.7 -26.59ZM5.37 -2.68L5.99 -0.38L26.57 -4.8L25.38 -9.22ZM5.01 3.31L3.32 4.99L17.44 20.61L20.68 17.36ZM-0.36 5.99L-2.66 5.38L-9.13 25.41L-4.7 26.59ZM-5.37 2.68L-5.99 0.38L-26.57 4.8L-25.38 9.22ZM-5.01 -3.31L-3.32 -4.99L-17.44 -20.61L-20.68 -17.36Z" fill="url(#waterwheel-lit)"></path><path d="M0.36 -5.99L2.66 -5.38L9.13 -25.41L4.7 -26.59ZM5.37 -2.68L5.99 -0.38L26.57 -4.8L25.38 -9.22ZM5.01 3.31L3.32 4.99L17.44 20.61L20.68 17.36ZM-0.36 5.99L-2.66 5.38L-9.13 25.41L-4.7 26.59ZM-5.37 2.68L-5.99 0.38L-26.57 4.8L-25.38 9.22ZM-5.01 -3.31L-3.32 -4.99L-17.44 -20.61L-20.68 -17.36Z" fill="none" stroke="url(#waterwheel-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <path d="M8 0A8 8 0 1 1 -8 0A8 8 0 1 1 8 0Z" fill="url(#waterwheel-wood)"></path><path d="M8 0A8 8 0 1 1 -8 0A8 8 0 1 1 8 0Z" fill="url(#waterwheel-lit)"></path><path d="M8 0A8 8 0 1 1 -8 0A8 8 0 1 1 8 0Z" fill="none" stroke="url(#waterwheel-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <circle r="3" fill="oklch(0.2 0.02 40)"></circle>
                </g></g>
                <path d="M6 20H64V27H6Z" fill="url(#waterwheel-board)"></path><path d="M6 20H64V27H6Z" fill="url(#waterwheel-lit)"></path><path d="M6 20H64V27H6Z" fill="none" stroke="url(#waterwheel-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <path class="jet" fill="url(#waterwheel-wat)" d="M6 16.64H63Q72.2 16.64 78.8 34L73.4 35Q69 20 62 20H6Z"></path>
                <g class="drops"><circle r="2.4" fill="oklch(0.9 0.06 205)" opacity="0" cx="94" cy="98"></circle><circle r="2.4" fill="oklch(0.9 0.06 205)" opacity="0" cx="96.87" cy="99.78"></circle><circle r="2.4" fill="oklch(0.9 0.06 205)" opacity="0" cx="99.73" cy="105.11"></circle></g>
              `;

export function draw(svg) {
  const { gsap, TAU, d, $, toys } = context(svg, 'waterwheel');
  // Water wheel: an overshot wheel fed by a flume, the low sun behind its arms (icon spike waterwheel-1, A).
  // Play pours harder: the jet thickens and the wheel takes up speed; rest lets it run down and stop.
  {
    const tile = $('waterwheel'), svg = tile.querySelector('svg');
    const turn = svg.querySelector('.turn'), fp = svg.querySelector('.fills path'), jet = svg.querySelector('.jet');
    const drops = [...svg.querySelectorAll('.drops circle')], sun = svg.querySelector('.sun');
    const TAU = Math.PI * 2, NB = 12, R0 = 26, R1 = 38, LEAN = 0.45 * (TAU / NB), C = [68, 70], REST = 0.4;
    const r2 = n => +n.toFixed(2);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const at = (a, r) => [r * Math.sin(a), -r * Math.cos(a)];
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    // The part of a bucket under its water line; the line stays level as the wheel turns.
    const below = (pts, level) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], ia = a[1] >= level, ib = b[1] >= level;
        if (ia) out.push(a);
        if (ia !== ib) { const t = (level - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, level]); }
      }
      return out.length > 2 ? poly(out) : '';
    };
    const fills = (ang, k) => {
      let d = '';
      for (let b = 0; b < NB; b++) {
        const a0 = (((b * TAU) / NB + ang) % TAU + TAU) % TAU, a1 = a0 + TAU / NB;
        if (a0 < 0.05 || a0 > 2.4) continue;
        const full = k * clamp(1 - (a0 - 1.1) / 1.3);
        if (full < 0.08) continue;
        const pts = [at(a0, R0 + 1), at(a1, R0 + 1), at(a1 - LEAN, R1 - 2), at(a0 - LEAN, R1 - 2)];
        const ys = pts.map(p => p[1]), low = Math.max(...ys), top = Math.min(...ys);
        d += below(pts, low - (low - top) * (0.35 + 0.55 * full));
      }
      return d;
    };
    const jetOf = k => {
      const w = 2 + 3.4 * k;
      return `M6 ${r2(20 - w)}H63Q${r2(71 + 3 * k)} ${r2(20 - w)} ${r2(78 + 2 * k)} 34L${r2(73 + k)} 35Q69 20 62 20H6Z`;
    };
    const st = { flow: REST, to: REST, ang: 0, w: 0, t: 0, live: false, last: 0 };
    let ticking = false;
    const draw = () => {
      turn.setAttribute('transform', `rotate(${r2((st.ang * 180) / Math.PI)})`);
      fp.setAttribute('d', fills(st.ang, 0.6 + 0.4 * st.flow));
      jet.setAttribute('d', jetOf(st.flow));
      sun.setAttribute('opacity', r2(0.75 + 0.25 * clamp(st.w / 2)));
      // Drops fall from the low buckets while the wheel turns.
      drops.forEach((c, i) => {
        const ph = (st.t * 1.6 + i / drops.length) % 1, on = st.t ? clamp(st.w / 1.5) : 0;
        c.setAttribute('cx', r2(C[0] + 26 + i * 2.2 + ph * 2));
        c.setAttribute('cy', r2(C[1] + 28 + 16 * ph * ph));
        c.setAttribute('opacity', r2(on * (1 - ph * 0.6)));
      });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time; st.t = time;
      st.flow += (st.to - st.flow) * 0.08;
      // The wheel speeds up under flow and runs down slowly without it.
      st.w += ((st.live ? 0.6 + 2.4 * st.flow : 0) - st.w) * (st.live ? 0.03 : 0.05);
      st.ang += st.w * dt;
      draw();
      // The clock stops once the wheel stands and the jet is back to a trickle.
      if (!st.live && st.w < 0.01 && Math.abs(st.flow - REST) < 0.01) {
        Object.assign(st, { w: 0, flow: REST, last: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.waterwheel = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = REST; go(); },
    };
  }
  return toys["waterwheel"];
}
