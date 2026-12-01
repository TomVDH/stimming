// Menu icon: dichroic. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -5.16 130.33 130.33"};

export const markup = `<defs><linearGradient id="dichroic-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="dichroic-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="dichroic-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter><filter id="dichroic-pb" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="dichroic-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.88 0.15 88); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.72 0.17 62); stop-opacity: 1"></stop></linearGradient><linearGradient id="dichroic-mag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.7 0.21 345); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.52 0.21 330); stop-opacity: 1"></stop></linearGradient><linearGradient id="dichroic-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.7 0.15 235); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.19 262); stop-opacity: 1"></stop></linearGradient><linearGradient id="dichroic-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.02 220); stop-opacity: 0.35"></stop><stop offset="1" style="stop-color: oklch(0.75 0.03 220); stop-opacity: 0.2"></stop></linearGradient></defs>
      <ellipse cx="64" cy="102" rx="50" ry="5" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#dichroic-b)"></ellipse>
      <g filter="url(#dichroic-pb)">
    <ellipse class="pg" cx="52.3" cy="104" rx="26" ry="7" fill="oklch(0.8 0.16 75)" opacity="0.75"></ellipse>
    <ellipse class="pb" cx="74.4" cy="105" rx="24.7" ry="7" fill="oklch(0.58 0.19 255)" opacity="0.8"></ellipse></g>
      <g class="lf0" opacity="0.9">
    <path d="M16 92L46 80L46 24L16 36Z" fill="url(#dichroic-glass)"></path>
    <path class="c0" d="M16 92L46 80L46 24L16 36Z" fill="url(#dichroic-blue)" opacity="0"></path>
    <path class="c1" d="M16 92L46 80L46 24L16 36Z" fill="url(#dichroic-mag)" opacity="0"></path>
    <path class="c2" d="M16 92L46 80L46 24L16 36Z" fill="url(#dichroic-gold)" opacity="1"></path>
    <path d="M16 92L46 80L46 24L16 36Z" fill="url(#dichroic-lit)"></path>
    <path d="M16 92L46 80L46 24L16 36Z" fill="none" stroke="url(#dichroic-rim)" stroke-width="2" stroke-linejoin="round"></path></g><g class="lf2" opacity="0.9">
    <path d="M84 100L112 86L112 38L84 52Z" fill="url(#dichroic-glass)"></path>
    <path class="c0" d="M84 100L112 86L112 38L84 52Z" fill="url(#dichroic-blue)" opacity="0"></path>
    <path class="c1" d="M84 100L112 86L112 38L84 52Z" fill="url(#dichroic-mag)" opacity="0"></path>
    <path class="c2" d="M84 100L112 86L112 38L84 52Z" fill="url(#dichroic-gold)" opacity="1"></path>
    <path d="M84 100L112 86L112 38L84 52Z" fill="url(#dichroic-lit)"></path>
    <path d="M84 100L112 86L112 38L84 52Z" fill="none" stroke="url(#dichroic-rim)" stroke-width="2" stroke-linejoin="round"></path></g><g class="lf1" opacity="0.9">
    <path d="M46 80L84 100L84 30L46 10Z" fill="url(#dichroic-glass)"></path>
    <path class="c0" d="M46 80L84 100L84 30L46 10Z" fill="url(#dichroic-blue)" opacity="1"></path>
    <path class="c1" d="M46 80L84 100L84 30L46 10Z" fill="url(#dichroic-mag)" opacity="0"></path>
    <path class="c2" d="M46 80L84 100L84 30L46 10Z" fill="url(#dichroic-gold)" opacity="0"></path>
    <path d="M46 80L84 100L84 30L46 10Z" fill="url(#dichroic-lit)"></path>
    <path d="M46 80L84 100L84 30L46 10Z" fill="none" stroke="url(#dichroic-rim)" stroke-width="2" stroke-linejoin="round"></path></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'dichroic');
  // Dichroic glass: a folded screen of three coated glass leaves (icon spike dichroic-1, A).
  // Play swings the lamp to the right: each leaf flips gold or blue, the pools swap. Rest swings it back.
  {
    const svg = $('dichroic').querySelector('svg');
    const q = c => svg.querySelector(c);
    const leaves = [0, 1, 2].map(k => [0, 1, 2].map(i => q(`.lf${k} .c${i}`)));
    const pg = q('.pg'), pb = q('.pb');
    const r2 = n => +n.toFixed(2);
    // Each leaf's face: +1 turns gold as the lamp moves right.
    const FACE = [-1, 1, -1], REST = -0.5;
    const refl = (k, lx) => Math.max(0, Math.min(1, 0.5 + 1.5 * FACE[k] * lx));
    const mixOf = r => [(1 - r) * (1 - r), Math.min(1, 2.6 * r * (1 - r)), r * r];
    const st = { l: REST, to: REST, last: 0 };
    let ticking = false;
    const paint = () => {
      leaves.forEach((cs, k) => { const m = mixOf(refl(k, st.l)); cs.forEach((c, i) => c.setAttribute('opacity', r2(m[i]))); });
      pg.setAttribute('cx', r2(64 + st.l * 23.4));
      pb.setAttribute('cx', r2(64 - st.l * 20.8));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.l += (st.to - st.l) * (1 - Math.exp(-dt / 0.3));
      paint();
      // The clock stops once the lamp is home.
      if (Math.abs(st.to - st.l) < 0.002) { st.l = st.to; paint(); st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.dichroic = {
      play() { st.to = 0.8; go(); return { kill() {} }; },
      rest() { st.to = REST; go(); },
    };
  }
  return toys["dichroic"];
}
