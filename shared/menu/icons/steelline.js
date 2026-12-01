// Menu icon: steelline. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.82 -6.82 139.64 139.64"};

export const markup = `<defs><linearGradient id="steelline-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="steelline-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="steelline-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="steelline-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter>
    <linearGradient id="steelline-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.5 0.02 250); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.34 0.02 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.18 0.015 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="steelline-steelbk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.26 0.02 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.14 0.015 260); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="steelline-strip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.99 0.05 95); stop-opacity: 1"></stop><stop offset="0.4" style="stop-color: oklch(0.9 0.15 78); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.21 38); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="steelline-wrap" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.42 0.15 30); stop-opacity: 0"></stop><stop offset="0.5" style="stop-color: oklch(0.55 0.19 35); stop-opacity: 0.2"></stop><stop offset="0.8" style="stop-color: oklch(0.68 0.2 42); stop-opacity: 0.8"></stop><stop offset="1" style="stop-color: oklch(0.86 0.16 70); stop-opacity: 1"></stop></radialGradient>
    <radialGradient id="steelline-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.9 0.13 75); stop-opacity: 0.9"></stop><stop offset="0.45" style="stop-color: oklch(0.72 0.2 45); stop-opacity: 0.45"></stop><stop offset="1" style="stop-color: oklch(0.6 0.2 35); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="64" cy="104" rx="58" ry="4.5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#steelline-b)"></ellipse>
        <circle class="halo" cx="68" cy="92" r="34" fill="url(#steelline-halo)" opacity="0.4"></circle>
        <path d="M124 48A34 34 0 1 0 56 48A34 34 0 1 0 124 48Z" fill="url(#steelline-steelbk)"></path><path d="M124 48A34 34 0 1 0 56 48A34 34 0 1 0 124 48Z" fill="url(#steelline-lit)"></path><path d="M124 48A34 34 0 1 0 56 48A34 34 0 1 0 124 48Z" fill="none" stroke="url(#steelline-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M98.13 85.81L112.13 73.81L67.87 22.19L53.87 34.19Z" fill="url(#steelline-steelbk)"></path>
        <path d="M110 60A34 34 0 1 0 42 60A34 34 0 1 0 110 60Z" fill="url(#steelline-steel)"></path><path d="M110 60A34 34 0 1 0 42 60A34 34 0 1 0 110 60Z" fill="url(#steelline-lit)"></path><path d="M110 60A34 34 0 1 0 42 60A34 34 0 1 0 110 60Z" fill="none" stroke="url(#steelline-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path class="glow" d="M110 60A34 34 0 1 0 42 60A34 34 0 1 0 110 60Z" fill="url(#steelline-wrap)" opacity="0.55"></path>
        <circle class="wrap" cx="76" cy="60" r="14.43" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="24.53 7.21" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="17.29" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="29.39 8.64" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="20.14" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="34.24 10.07" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="23" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="39.1 11.5" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="25.86" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="43.96 12.93" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="28.71" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="48.81 14.36" stroke-dashoffset="0"></circle><circle class="wrap" cx="76" cy="60" r="31.57" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.75" stroke-width="1.3" stroke-dasharray="53.67 15.79" stroke-dashoffset="0"></circle>
        <path d="M87 60A11 11 0 1 0 65 60A11 11 0 1 0 87 60Z" fill="oklch(0.08 0.01 260)"></path>
        <path d="M86 58A8 8 0 1 0 70 58A8 8 0 1 0 86 58Z" fill="oklch(0.18 0.02 255)" opacity="0.7"></path>
        <circle cx="22" cy="103" r="5" fill="url(#steelline-steelbk)"></circle><circle cx="46" cy="102" r="5" fill="url(#steelline-steelbk)"></circle>
        <path d="M4 98L76 94L90 82L18 86Z" fill="url(#steelline-strip)"></path>
        <path d="M4 98L76 94L90 82L18 86Z" fill="url(#steelline-lit)"></path>
        <path d="M4 98L76 94" stroke="oklch(0.6 0.2 35)" stroke-width="2.4" stroke-linecap="round"></path>
        <path class="pulse" d="M11 92L83 88" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="5 11" opacity="0" stroke-dashoffset="0"></path>
        <g class="sparks"><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M71.35 85.14L72.48 88.45"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M69.31 86.18L71.31 89.05"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M67.63 87.73L70.35 89.94"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M66.45 89.69L69.67 91.06"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M65.86 91.91L69.33 92.33"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.2" stroke-linecap="round" opacity="0" d="M65.9 94.19L69.36 93.64"></path></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'steelline');
  // Steel line: a hot strip coil fed by its strip (icon spike steelline-1, A).
  // Play runs the mill: the wraps spin up, a pulse races down the strip, the coil glows, scale sparks fly. Rest calms it.
  {
    const svg = $('steelline').querySelector('svg');
    const halo = svg.querySelector('.halo'), glow = svg.querySelector('.glow'), pulse = svg.querySelector('.pulse');
    const ws = [...svg.querySelectorAll('.wrap')], sparks = [...svg.querySelectorAll('.sparks path')];
    const r2 = n => +n.toFixed(2);
    const BITE = [74, 92];
    const st = { e: 0, to: 0, t: 0, spin: 0, last: 0, live: false };
    let ticking = false;
    const draw = () => {
      halo.setAttribute('opacity', r2(0.4 + 0.6 * st.e));
      glow.setAttribute('opacity', r2(0.55 + 0.45 * st.e));
      pulse.setAttribute('opacity', r2(st.e * 0.9));
      pulse.setAttribute('stroke-dashoffset', r2(-st.t * 40));
      ws.forEach((w, i) => w.setAttribute('stroke-dashoffset', r2(st.spin * (12 + i * 3))));
      // Scale flies off the strip where it bites the coil.
      sparks.forEach((p, i) => {
        const ph = st.t ? (st.t * 1.4 + i / sparks.length) % 1 : 0.3;
        const a = -1.9 - i * 0.28, r = 4 + ph * 14;
        const x = BITE[0] + Math.cos(a) * r, y = BITE[1] + Math.sin(a) * r + ph * ph * 10;
        p.setAttribute('d', `M${r2(x)} ${r2(y)}L${r2(x - Math.cos(a) * 3.5)} ${r2(y - Math.sin(a) * 3.5)}`);
        p.setAttribute('opacity', r2(st.e * Math.sin(Math.PI * ph)));
      });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time; st.t = time;
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.035);
      st.spin += dt * (0.3 + 2.2 * st.e);
      draw();
      // The clock stops once the mill has spun down.
      if (!st.live && st.e < 0.01) {
        Object.assign(st, { e: 0, t: 0, last: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.steelline = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["steelline"];
}
