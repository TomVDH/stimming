// Menu icon: hurricane. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-4.65 -7.65 137.31 137.31"};

export const markup = `<defs><linearGradient id="hurricane-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="hurricane-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="hurricane-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><linearGradient id="hurricane-cloud" x1="0.2" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color: oklch(0.98 0.008 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.03 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="hurricane-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.66 0.035 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.44 0.045 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="hurricane-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.01 85); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.86 0.025 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.04 255); stop-opacity: 1"></stop></linearGradient><linearGradient id="hurricane-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.09 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.22 0.07 255); stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="64" cy="100" rx="56" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#hurricane-b)"></ellipse>
        <path class="pr" fill="url(#hurricane-cloud)"></path><path class="pr" fill="url(#hurricane-lit)"></path>
        <path d="M118 66A54 30 0 1 0 10 66A54 30 0 1 0 118 66ZM91 70A27 13 0 1 0 37 70A27 13 0 1 0 91 70Z" fill="url(#hurricane-cloud)" fill-rule="evenodd"></path><path d="M118 66A54 30 0 1 0 10 66A54 30 0 1 0 118 66ZM91 70A27 13 0 1 0 37 70A27 13 0 1 0 91 70Z" fill="url(#hurricane-lit)" fill-rule="evenodd"></path>
        <path d="M88 79A24 9 0 1 0 40 79A24 9 0 1 0 88 79Z" fill="url(#hurricane-sea)"></path>
        <path class="st" d="M50 78Q64 82 79 77M55 82Q66 85 75 81" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="5 4"></path>
        <path d="M37 70A27 13 0 0 1 91 70L88 79A24 9 0 0 0 40 79Z" fill="url(#hurricane-wall)"></path>
        <path d="M39 74A25 11 0 0 1 89 74" fill="none" stroke="oklch(0.62 0.04 255)" stroke-opacity="0.55" stroke-width="1.6"></path>
        <g class="pl"></g>
        <path class="pf" fill="url(#hurricane-shade)"></path><path class="pf" fill="url(#hurricane-cloud)" transform="translate(0 -2.6)" opacity="0.92"></path><path class="pf" fill="url(#hurricane-lit)" transform="translate(0 -2.6)"></path>
        <path d="M118 66A54 30 0 1 0 10 66A54 30 0 1 0 118 66Z" fill="none" stroke="url(#hurricane-rim)" stroke-width="2"></path>`;

export function draw(svg) {
  const { gsap, d, ring, $, toys } = context(svg, 'hurricane');
  // Hurricane eye: a ring of cloud round the eye, the sea in its hole (icon spike hurricane-1, A).
  // Play turns the storm: billows march round the ring, the plane runs a lap. Rest slows it to a stop.
  {
    const svg = $('hurricane').querySelector('svg');
    const pr = [...svg.querySelectorAll('.pr')], pf = [...svg.querySelectorAll('.pf')], pl = svg.querySelector('.pl'), stk = svg.querySelector('.st');
    const r2 = n => +n.toFixed(2);
    // A ring of billows round an ellipse; ph turns it, k swells it.
    const ring = (cx, cy, rx, ry, n, r0, ph, k, from, to) => {
      let d = '';
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 2 * ((i + 0.5) / n) + ph, s = Math.sin(a);
        if (s < from * 2 - 1 || s > to * 2 - 1) continue;
        const R = (r0 + 2.4 * Math.sin(i * 2.3)) * (0.9 + 0.12 * k) * (0.8 + 0.25 * (s + 1) / 2);
        const x = cx + rx * Math.cos(a), y = cy + ry * s - R * 0.35;
        d += `M${r2(x + R)} ${r2(y)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(x - R)} ${r2(y)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(x + R)} ${r2(y)}Z`;
      }
      return d;
    };
    const PLANE = 'oklch(0.3 0.015 260)';
    const plane = (x, y, s, rot) => `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(rot)}) scale(${s})"><path d="M-1 -7L1 -7L1.4 5L4.5 6.2L4.5 7.4L-4.5 7.4L-4.5 6.2L-1.4 5Z" fill="${PLANE}"/><path d="M-11 -1.5L11 -1.5L11 0.6L-11 0.6Z" fill="${PLANE}"/><path d="M-7.5 -3L-6.3 -3L-6.3 0M-3.6 -3L-2.4 -3L-2.4 0M2.4 -3L3.6 -3L3.6 0M6.3 -3L7.5 -3L7.5 0" stroke="${PLANE}" stroke-width="1.3" fill="none"/></g>`;
    const st = { e: 0, to: 0, ph: 0, fly: 0, live: false, last: 0 };
    let ticking = false;
    const draw = () => {
      const back = ring(64, 66, 50, 27, 22, 9, st.ph, st.e, 0, 0.55), front = ring(64, 68, 51, 29, 22, 6.5, st.ph, st.e, 0.62, 1);
      pr.forEach(p => p.setAttribute('d', back));
      pf.forEach(p => p.setAttribute('d', front));
      const a = st.fly + 2.2;
      pl.innerHTML = plane(64 + 13 * Math.cos(a), 77 + 4 * Math.sin(a), 0.85, (a * 180) / Math.PI + 180);
      stk.setAttribute('stroke-dashoffset', r2(-st.fly * 9));
    };
    const tick = () => {
      const t = gsap.ticker.time, dt = st.last ? Math.min(0.05, t - st.last) : 0;
      st.last = t;
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.035);
      st.ph -= dt * 0.35 * st.e;
      st.fly += dt * 1.6 * st.e;
      draw();
      // The clock stops once the storm has slowed to rest.
      if (!st.live && st.e < 0.01) { st.e = 0; st.last = 0; draw(); gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    draw();
    toys.hurricane = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["hurricane"];
}
