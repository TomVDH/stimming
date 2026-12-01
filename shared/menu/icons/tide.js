// Menu icon: tide. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.08 -2.58 129.16 129.16"};

export const markup = `<defs><linearGradient id="tide-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="tide-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="tide-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="tide-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2"></feGaussianBlur></filter><filter id="tide-c" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"></feGaussianBlur></filter>
          <linearGradient id="tide-water" x1="0.3" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color: oklch(0.44 0.09 238); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.3 0.08 248); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.06 258); stop-opacity: 1"></stop></linearGradient><radialGradient id="tide-sp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.85 0.13 222); stop-opacity: 0.9"></stop><stop offset="1" style="stop-color: oklch(0.7 0.17 235); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="64" cy="103" rx="54" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#tide-b)"></ellipse>
        <ellipse cx="48" cy="66" rx="11" ry="14" fill="oklch(0.8 0.15 225)" opacity="0.4" filter="url(#tide-g)"></ellipse>
        <path d="M8 98C20 97 32 92 40 82C46 74 50 66 56 60C58.5 57 60.5 54 60 50.5C59.5 46 54 43 48 44C42.5 45 38.5 50 39 56C39.5 60.5 35 62.5 31 59C26 55 26 46 31 38C38 27 52 20 68 20C90 20 106 34 114 54C118 66 119 84 119 98Z" fill="url(#tide-water)"></path><path d="M8 98C20 97 32 92 40 82C46 74 50 66 56 60C58.5 57 60.5 54 60 50.5C59.5 46 54 43 48 44C42.5 45 38.5 50 39 56C39.5 60.5 35 62.5 31 59C26 55 26 46 31 38C38 27 52 20 68 20C90 20 106 34 114 54C118 66 119 84 119 98Z" fill="url(#tide-lit)"></path><path d="M8 98C20 97 32 92 40 82C46 74 50 66 56 60C58.5 57 60.5 54 60 50.5C59.5 46 54 43 48 44C42.5 45 38.5 50 39 56C39.5 60.5 35 62.5 31 59C26 55 26 46 31 38C38 27 52 20 68 20C90 20 106 34 114 54C118 66 119 84 119 98Z" fill="none" stroke="url(#tide-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <clipPath id="tide-cl"><path d="M8 98C20 97 32 92 40 82C46 74 50 66 56 60C58.5 57 60.5 54 60 50.5C59.5 46 54 43 48 44C42.5 45 38.5 50 39 56C39.5 60.5 35 62.5 31 59C26 55 26 46 31 38C38 27 52 20 68 20C90 20 106 34 114 54C118 66 119 84 119 98Z"></path></clipPath>
        <path d="M33 59.5C27 55 26.5 46 31 38.5C38 27.5 52 20.5 68 20.5C86 20.5 99 29 107 41" fill="none" stroke="oklch(0.62 0.1 225)" stroke-width="16" opacity="0.3" clip-path="url(#tide-cl)" transform="translate(4 7)"></path>
        <path d="M8 98Q12 93 17 95Q22 90 27 93Q32 87 37 90Q41 83 46 86Q49 78 54 80Q58 76 57.5 83C57 90 53.5 95 50 98Z" fill="oklch(0.8 0.15 225)" opacity="0.5" filter="url(#tide-g)"></path>
        <path d="M8 98Q12 93 17 95Q22 90 27 93Q32 87 37 90Q41 83 46 86Q49 78 54 80Q58 76 57.5 83C57 90 53.5 95 50 98Z" fill="oklch(0.8 0.15 225)" opacity="0.7" filter="url(#tide-c)"></path>
        <circle cx="16" cy="95" r="2.2" fill="oklch(0.96 0.05 215)" opacity="0.8" filter="url(#tide-c)"></circle><circle cx="28" cy="92" r="2.2" fill="oklch(0.96 0.05 215)" opacity="0.8" filter="url(#tide-c)"></circle><circle cx="40" cy="87" r="2.2" fill="oklch(0.96 0.05 215)" opacity="0.8" filter="url(#tide-c)"></circle><circle cx="50" cy="81" r="2.2" fill="oklch(0.96 0.05 215)" opacity="0.8" filter="url(#tide-c)"></circle><circle cx="34" cy="96" r="2.2" fill="oklch(0.96 0.05 215)" opacity="0.8" filter="url(#tide-c)"></circle>
        <path d="M33 59.5C27 55 26.5 46 31 38.5C38 27.5 52 20.5 68 20.5C86 20.5 99 29 107 41" fill="none" stroke="oklch(0.8 0.15 225)" stroke-width="9" stroke-linecap="round" opacity="0.55" filter="url(#tide-g)"></path>
        <path class="lip" d="M33 59.5C27 55 26.5 46 31 38.5C38 27.5 52 20.5 68 20.5C86 20.5 99 29 107 41" fill="none" stroke="oklch(0.8 0.15 225)" stroke-width="4.6" stroke-linecap="round" opacity="0.75"></path>
        <path d="M33 59.5C27 55 26.5 46 31 38.5C38 27.5 52 20.5 68 20.5C86 20.5 99 29 107 41" fill="none" stroke="oklch(0.96 0.05 215)" stroke-width="1.8" stroke-linecap="round"></path>
        <path class="peel" d="M33 59.5C27 55 26.5 46 31 38.5C38 27.5 52 20.5 68 20.5C86 20.5 99 29 107 41" pathLength="100" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="22 200" stroke-dashoffset="100" opacity="0" filter="url(#tide-c)"></path>
        <g><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle><circle class="sp" cx="64" cy="96" r="1" fill="url(#tide-sp)" opacity="0"></circle></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'tide');
  // Glowing tide: a wave curls over, its lip glowing plankton blue (icon spike tide-1, A).
  // Play peels a bright pulse along the lip and pops sparks in the foam. Rest lets the lip settle.
  {
    const svg = $('tide').querySelector('svg');
    const peel = svg.querySelector('.peel'), lip = svg.querySelector('.lip'), sparks = [...svg.querySelectorAll('.sp')];
    const FOAM = [[16, 95], [28, 92], [40, 87], [50, 81], [34, 96]];
    const st = { live: false, k: 0, t: 0, last: 0, next: 0, n: 0 };
    const r2 = n => +n.toFixed(2);
    let ticking = false;
    const paint = () => {
      // The pulse runs from the crest to the tip once each 1.6 s.
      peel.setAttribute('stroke-dashoffset', r2(100 - ((st.t % 1.6) / 1.6) * 130));
      peel.setAttribute('opacity', r2(st.k));
      lip.setAttribute('opacity', r2(0.75 + 0.25 * st.k));
    };
    // One spark pops in the foam at the foot.
    const pop = () => {
      const c = sparks[st.n++ % sparks.length], [x, y] = FOAM[Math.floor(Math.random() * FOAM.length)];
      c.setAttribute('cx', r2(x + (Math.random() - 0.5) * 14)); c.setAttribute('cy', r2(y + (Math.random() - 0.5) * 6));
      gsap.fromTo(c, { attr: { r: 1 }, opacity: 1 }, { attr: { r: 4.2 }, opacity: 0, duration: 0.7, ease: 'power2.out' });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.t += dt;
      st.k = st.live ? Math.min(1, st.k + dt * 4) : Math.max(0, st.k - dt * 2.5);
      if (st.live && (st.next -= dt) <= 0) { st.next = 0.08 + Math.random() * 0.14; pop(); }
      paint();
      // The clock stops once the lip has settled.
      if (!st.live && st.k <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.tide = {
      play() { st.live = true; st.t = 0; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["tide"];
}
