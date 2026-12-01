// Menu icon: steelworks. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.65 -8.65 137.31 137.31"};

export const markup = `<defs><linearGradient id="steelworks-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="steelworks-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="steelworks-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="steelworks-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter>
    <linearGradient id="steelworks-round" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.16 0.015 260); stop-opacity: 1"></stop><stop offset="0.28" style="stop-color: oklch(0.36 0.02 250); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.3 0.02 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.14 0.015 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="steelworks-rust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.11 45); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.07 35); stop-opacity: 1"></stop></linearGradient><linearGradient id="steelworks-rustbk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.32 0.06 40); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.04 35); stop-opacity: 1"></stop></linearGradient><linearGradient id="steelworks-trough" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.03 50); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.02 40); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="steelworks-iron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.04 95); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.92 0.14 82); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.68 0.21 44); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="steelworks-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.93 0.13 78); stop-opacity: 0.95"></stop><stop offset="0.4" style="stop-color: oklch(0.75 0.2 50); stop-opacity: 0.5"></stop><stop offset="1" style="stop-color: oklch(0.6 0.2 35); stop-opacity: 0"></stop></radialGradient>
    <radialGradient id="steelworks-warm" cx="0.85" cy="0.85" r="0.75"><stop offset="0" style="stop-color: oklch(0.78 0.18 55); stop-opacity: 0.75"></stop><stop offset="0.5" style="stop-color: oklch(0.6 0.17 45); stop-opacity: 0.3"></stop><stop offset="1" style="stop-color: oklch(0.5 0.15 40); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="66" cy="113" rx="56" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#steelworks-b)"></ellipse>
        <circle class="halo" cx="88" cy="104" r="30" fill="url(#steelworks-glow)" opacity="0.45"></circle>
        <path d="M7 34A41 8.5 0 0 1 89 34" fill="none" stroke="url(#steelworks-rustbk)" stroke-width="7" stroke-linecap="round"></path>
        <path d="M22 104L22 64L15 46L31 6L65 6L81 46L74 64L74 104A26 5.5 0 0 1 22 104Z" fill="url(#steelworks-round)"></path><path d="M22 104L22 64L15 46L31 6L65 6L81 46L74 64L74 104A26 5.5 0 0 1 22 104Z" fill="url(#steelworks-lit)"></path><path d="M22 104L22 64L15 46L31 6L65 6L81 46L74 64L74 104A26 5.5 0 0 1 22 104Z" fill="none" stroke="url(#steelworks-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path class="warm" d="M22 104L22 64L15 46L31 6L65 6L81 46L74 64L74 104A26 5.5 0 0 1 22 104Z" fill="url(#steelworks-warm)" opacity="0.35"></path>
        <path d="M22 74A26 5 0 0 0 74 74M22 84A26 5 0 0 0 74 84M22 94A26 5 0 0 0 74 94" fill="none" stroke="oklch(0.12 0.015 260)" stroke-opacity="0.7" stroke-width="2"></path>
        <path d="M14 44A34 7 0 0 0 82 44L82 50A34 7 0 0 1 14 50Z" fill="url(#steelworks-rust)"></path><path d="M14 44A34 7 0 0 0 82 44L82 50A34 7 0 0 1 14 50Z" fill="url(#steelworks-lit)"></path>
        <path d="M14 44A34 7 0 0 0 82 44" fill="none" stroke="#fff" stroke-opacity="0.32" stroke-width="1.6"></path>
        <path d="M22 39.5L26 62" stroke="oklch(0.28 0.04 40)" stroke-width="4" stroke-linecap="round"></path><path d="M40 42L41 60" stroke="oklch(0.28 0.04 40)" stroke-width="4" stroke-linecap="round"></path><path d="M58 42L57 60" stroke="oklch(0.28 0.04 40)" stroke-width="4" stroke-linecap="round"></path><path d="M75 39L71 61" stroke="oklch(0.28 0.04 40)" stroke-width="4" stroke-linecap="round"></path>
        <path d="M7 34A41 8.5 0 0 0 89 34" fill="none" stroke="url(#steelworks-rust)" stroke-width="8" stroke-linecap="round"></path>
        <path d="M8 31.8A40 8.5 0 0 0 88 31.8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="1.8" stroke-linecap="round"></path>
        <circle class="peep" cx="26" cy="63.5" r="2.4" fill="oklch(0.88 0.15 72)" opacity="0.7"></circle><circle class="peep" cx="41" cy="61.5" r="2.4" fill="oklch(0.88 0.15 72)" opacity="0.7"></circle><circle class="peep" cx="57" cy="61.5" r="2.4" fill="oklch(0.88 0.15 72)" opacity="0.7"></circle><circle class="peep" cx="71" cy="62.5" r="2.4" fill="oklch(0.88 0.15 72)" opacity="0.7"></circle>
        <ellipse cx="70.5" cy="93" rx="3.2" ry="4.4" fill="url(#steelworks-iron)"></ellipse>
        <path d="M76 106L124 98L124 104L78 113Z" fill="url(#steelworks-trough)"></path><path d="M76 106L124 98L124 104L78 113Z" fill="url(#steelworks-lit)"></path><path d="M76 106L124 98L124 104L78 113Z" fill="none" stroke="url(#steelworks-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M80 108.6L122 101" fill="none" stroke="url(#steelworks-iron)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"></path>
        <path class="pulse" d="M80 108.6L122 101" fill="none" stroke="oklch(0.99 0.04 95)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="4 12" opacity="0" stroke-dashoffset="0"></path>
        <path class="jet" fill="url(#steelworks-iron)" d="M70 89.9C78.55 88.3 86.1 97.6 88.99 106L84.58 106C84.1 100.4 75.7 93.26 70 94.1Z"></path>
        <g class="sparks"><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.21" d="M87.03 102.13L89.72 105.1"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.25" d="M88.35 99.56L89.49 103.39"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.29" d="M90.87 97.66L90.38 101.62"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.31" d="M94.03 98.63L91.71 101.89"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.33" d="M96.88 101.31L93.12 102.68"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.35" d="M88.71 93.32L89.23 97.28"></path><path fill="none" stroke="oklch(0.95 0.11 85)" stroke-width="2.4" stroke-linecap="round" opacity="0.23" d="M91.65 98.48L90.71 102.36"></path></g><g class="stars"><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="87.03" cy="102.13"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="88.35" cy="99.56"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="90.87" cy="97.66"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="94.03" cy="98.63"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="96.88" cy="101.31"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="88.71" cy="93.32"></circle><circle r="0.6" fill="oklch(0.95 0.11 85)" opacity="0" cx="91.65" cy="98.48"></circle></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'steelworks');
  // Steelworks: a blast furnace hearth taps iron into a trough (icon spike steelworks-1, A).
  // Play opens the tap: the stream swells, sparks arc and burst, the glow climbs the shell. Rest calms it.
  {
    const svg = $('steelworks').querySelector('svg');
    const jt = svg.querySelector('.jet'), halo = svg.querySelector('.halo'), warm = svg.querySelector('.warm'), pulse = svg.querySelector('.pulse');
    const peeps = [...svg.querySelectorAll('.peep')], sparks = [...svg.querySelectorAll('.sparks path')], stars = [...svg.querySelectorAll('.stars circle')];
    const r2 = n => +n.toFixed(2);
    const TAP = [70, 92], REACH = 19, DROP = 14, SPLASH = [90, 106], SPRAY = 22;
    const SP = [[-1.0, -1.5, 0], [-0.45, -2.0, 0.17], [0.2, -2.2, 0.34], [0.8, -1.8, 0.5], [1.2, -1.2, 0.67], [-0.2, -2.4, 0.84], [0.5, -2.5, 0.08]];
    // The stream: from the taphole it arcs down to the splash; k swells it.
    const jet = k => {
      const [x, y] = TAP, w = 1.5 + 1.5 * k, ex = x + REACH * (0.8 + 0.25 * k), ey = y + DROP;
      return `M${r2(x)} ${r2(y - w)}C${r2(x + REACH * 0.45)} ${r2(y - w - 4 * k)} ${r2(ex - 1)} ${r2(ey - DROP * 0.6)} ${r2(ex + w * 0.9)} ${r2(ey)}L${r2(ex - w * 1.2)} ${r2(ey)}C${r2(ex - 3)} ${r2(ey - DROP * 0.4)} ${r2(x + REACH * 0.3)} ${r2(y + w * 0.6)} ${r2(x)} ${r2(y + w)}Z`;
    };
    const st = { e: 0, to: 0, t: 0, live: false };
    let ticking = false;
    const draw = () => {
      jt.setAttribute('d', jet(0.4 + 0.6 * st.e));
      halo.setAttribute('opacity', r2(0.45 + 0.55 * st.e));
      warm.setAttribute('opacity', r2(0.35 + 0.65 * st.e));
      pulse.setAttribute('opacity', r2(st.e * 0.85));
      pulse.setAttribute('stroke-dashoffset', r2(-st.t * 22));
      peeps.forEach((p, i) => p.setAttribute('opacity', r2(0.7 + 0.3 * Math.sin(st.t * 4 + i * 1.9) * st.e)));
      // Sparks fly on arcs from the splash; every other one bursts at its end.
      sparks.forEach((p, i) => {
        const s = SP[i], ph = st.t ? (st.t * 1.05 + s[2]) % 1 : 0.18 + s[2] * 0.25, reach = SPRAY * (0.75 + 0.35 * st.e);
        const x = SPLASH[0] + s[0] * reach * ph, y = SPLASH[1] + s[1] * reach * ph + reach * 1.1 * ph * ph;
        const vx = s[0], vy = s[1] + 2.2 * ph, l = Math.hypot(vx, vy) || 1, len = 4 + 3 * st.e;
        p.setAttribute('d', `M${r2(x)} ${r2(y)}L${r2(x - (vx / l) * len)} ${r2(y - (vy / l) * len)}`);
        p.setAttribute('opacity', r2((0.35 + 0.65 * st.e) * Math.sin(Math.PI * Math.min(1, ph * 1.15))));
        const b = stars[i], k = Math.max(0, (ph - 0.78) / 0.22);
        b.setAttribute('cx', r2(x)); b.setAttribute('cy', r2(y));
        b.setAttribute('r', r2(0.6 + 2.6 * k));
        b.setAttribute('opacity', r2(st.e * (k > 0 ? 1 - k : 0) * (i % 2 ? 1 : 0)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.035);
      draw();
      // The clock stops once the stream has sunk back.
      if (!st.live && st.e < 0.01) {
        Object.assign(st, { e: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.steelworks = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["steelworks"];
}
