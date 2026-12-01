// Menu icon: opal. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 2 128 128"};

export const markup = `<defs><linearGradient id="opal-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="opal-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="opal-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="opal-hb" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2"></feGaussianBlur></filter><linearGradient id="opal-body" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.26 0.05 268); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.14 0.035 268); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.08 0.02 270); stop-opacity: 1"></stop></linearGradient><radialGradient id="opal-edge" cx="0.5" cy="0.5" r="0.5"><stop offset="0.62" style="stop-color: #000; stop-opacity: 0"></stop><stop offset="1" style="stop-color: #000; stop-opacity: 0.6"></stop></radialGradient><clipPath id="opal-clip"><path d="M12 64A52 38 0 1 0 116 64A52 38 0 1 0 12 64Z" transform="rotate(-8 64 64)"></path></clipPath></defs> <ellipse cx="66" cy="102" rx="46" ry="5" fill="oklch(0.05 0.01 240)" opacity="0.65" filter="url(#opal-b)"></ellipse> <g transform="rotate(-8 64 64)"> <path d="M12 64A52 38 0 1 0 116 64A52 38 0 1 0 12 64Z" fill="url(#opal-body)"></path> <g clip-path="url(#opal-clip)"><path class="p0" d="M30 52L46 44L56 58L44 70L30 66Z" fill="oklch(0.64 0.24 28)" opacity="0.62"></path><path class="p1" d="M56 40L74 36L80 50L66 58L56 52Z" fill="oklch(0.8 0.22 145)" opacity="0.63"></path><path class="p2" d="M80 46L98 50L100 64L86 70L78 58Z" fill="oklch(0.62 0.2 262)" opacity="0.29"></path><path class="p3" d="M44 70L60 62L70 74L58 86L44 82Z" fill="oklch(0.78 0.18 62)" opacity="0.57"></path><path class="p4" d="M70 62L86 70L84 86L70 88L66 76Z" fill="oklch(0.77 0.15 192)" opacity="0.52"></path><path class="p5" d="M18 66L30 62L40 74L30 86L18 80Z" fill="oklch(0.58 0.22 298)" opacity="0.23"></path><path class="p6" d="M88 72L106 66L110 80L96 90Z" fill="oklch(0.82 0.21 132)" opacity="0.19"></path><path class="p7" d="M38 32L54 30L52 42L40 46Z" fill="oklch(0.66 0.23 22)" opacity="0.26"></path></g> <path d="M12 64A52 38 0 1 0 116 64A52 38 0 1 0 12 64Z" fill="url(#opal-edge)"></path> <path d="M12 64A52 38 0 1 0 116 64A52 38 0 1 0 12 64Z" fill="url(#opal-lit)"></path> <path d="M12 64A52 38 0 1 0 116 64A52 38 0 1 0 12 64Z" fill="none" stroke="url(#opal-rim)" stroke-width="2"></path> <g class="hl"><g transform="rotate(-10 47 40)"><rect x="31" y="33" width="32" height="14" rx="7" fill="#fff" opacity="0.22" filter="url(#opal-hb)"></rect><rect x="34" y="36" width="26" height="8" rx="4" fill="#fff" opacity="0.92"></rect></g></g> </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'opal');
  // Opal turn: a black opal cabochon with play-of-colour (icon spike opal-1, A).
  // Play turns the stone slowly: each patch flashes at its own tilt, the window slides. Rest settles it.
  {
    const svg = $('opal').querySelector('svg');
    // The tilt at which each patch flashes, as in the spike.
    const AIM = [[-0.45, -0.1], [0.2, -0.4], [0.75, -0.3], [-0.3, 0.4], [0.45, 0.3], [-0.85, 0.4], [0.9, 0.55], [-0.2, -0.85]];
    const ps = AIM.map((_, i) => svg.querySelector(`.p${i}`)), hl = svg.querySelector('.hl');
    const r2 = n => +n.toFixed(2);
    const st = { live: false, k: 0, a: 0, last: 0 };
    let ticking = false;
    const paint = () => {
      const tx = Math.cos(st.a) * 0.62 * st.k, ty = Math.sin(st.a) * 0.5 * st.k;
      ps.forEach((p, i) => p.setAttribute('opacity', r2(0.16 + 0.84 * Math.exp(-((AIM[i][0] - tx) ** 2 + (AIM[i][1] - ty) ** 2) / 0.35))));
      hl.setAttribute('transform', `translate(${r2(-tx * 7)} ${r2(-ty * 4)})`);
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 2) : Math.max(0, st.k - dt * 1.5);
      st.a += dt * 2.2;
      paint();
      // The clock stops once the stone lies still.
      if (!st.live && st.k <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.opal = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["opal"];
}
