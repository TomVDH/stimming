// Menu icon: vortex. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-2 -2 132 132"};

export const markup = `
                <defs>
                  <radialGradient id="vortex-bg" cx="0.15" cy="0.1" r="1.1"><stop offset="0" stop-color="oklch(0.22 0.01 250)"/><stop offset="1" stop-color="oklch(0.11 0.008 255)"/></radialGradient>
                  <radialGradient id="vortex-fan" cx="10" cy="-8" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.62 0.2 142)" stop-opacity="0.95"/><stop offset="0.5" stop-color="oklch(0.42 0.13 145)" stop-opacity="0.5"/><stop offset="1" stop-color="oklch(0.3 0.08 150)" stop-opacity="0.1"/></radialGradient>
                  <radialGradient id="vortex-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
                  <linearGradient id="vortex-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.62"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>
                  <clipPath id="vortex-clip"><rect x="14" y="14" width="100" height="100" rx="7"/></clipPath>
                  <!-- Laser grain: green speckle inside a blurred shape, as the toy draws it. -->
                  <filter id="vortex-cone" x="-0.2" y="-0.2" width="1.4" height="1.4"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="src"/><feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="1" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 1  0 0 0 0 0.4  0 0 0 2.2 -0.9" result="s"/><feComposite in="s" in2="src" operator="in" result="k"/><feComposite in="k" in2="src" operator="arithmetic" k1="0" k2="0.9" k3="0.6" k4="0"/></filter>
                  <filter id="vortex-floorline" x="-0.2" y="-0.2" width="1.4" height="1.4"><feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="src"/><feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="1" seed="6" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 1  0 0 0 0 0.4  0 0 0 2.2 -0.9" result="s"/><feComposite in="s" in2="src" operator="in" result="k"/><feComposite in="k" in2="src" operator="arithmetic" k1="0" k2="0.9" k3="0.6" k4="0"/></filter>
                  <filter id="vortex-soft" x="-0.2" y="-0.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="0.45"/></filter>
                </defs>
                <!-- One frame of the toy: a ring of smoke particles crosses the green laser cone. -->
                <rect x="20" y="20" width="100" height="100" rx="7" fill="oklch(0.07 0.01 265)"/>
                <rect x="14" y="14" width="100" height="100" rx="7" fill="url(#vortex-bg)"/>
                <g clip-path="url(#vortex-clip)">
                  <g transform="translate(14 14) scale(0.78125)">
                    <path d="M-10 -10L60 -10L104 140L-10 140Z" fill="url(#vortex-fan)" filter="url(#vortex-cone)"/>
                    <path d="M-6 97L134 116L134 121L-6 103Z" fill="oklch(0.62 0.2 142)" opacity="0.85" filter="url(#vortex-floorline)"/>
                  </g>
                  <g id="vortex-smoke" filter="url(#vortex-soft)"></g>
                </g>
                <rect x="14" y="14" width="100" height="100" rx="7" fill="url(#vortex-lit)" opacity="0.4"/>
                <rect x="14.9" y="14.9" width="98.2" height="98.2" rx="6.2" fill="none" stroke="url(#vortex-rim)" stroke-width="1.8"/>
                <rect x="14" y="14" width="100" height="100" rx="7" fill="none" stroke="oklch(0.34 0.03 258)" stroke-width="1"/>
              `;

export function draw(svg) {
  const { gsap, TAU, d, ring, $, toys } = context(svg, 'vortex');
  // One frame of the toy: a ring of smoke particles crosses the green laser cone.
  // Particles in the cone turn green. The menu passes the pointer in viewBox units.
  {
    const smoke = $('vortex-smoke'), TAU = Math.PI * 2;
    // A seeded random source, so the smoke draws the same every load.
    let seed = 11;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // Each particle: an angle round the ring, an angle round the tube, a depth, a size, a shade.
    const ps = Array.from({ length: 1600 }, () => ({ th: rnd() * TAU, ph: rnd() * TAU, rho: Math.pow(rnd(), 0.7), s: 0.45 + rnd() * 0.6, k: rnd() }));
    const dots = ps.map(() => smoke.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle')));
    // The cone in tile units: its right edge runs from (60.9, 6.2) to (95.3, 123.4).
    const lit = (x, y) => (x - 60.9) * 117.2 - (y - 6.2) * 34.4 < 0;
    const R = 17, A = 12, TILT = 0.75, Y = 60, X0 = 76, X1 = 34, X2 = 100;
    const st = { x: X0, roll: 0 };
    const draw = () => ps.forEach((p, i) => {
      const ph = p.ph + st.roll, rr = R + A * p.rho * Math.cos(ph), h = A * p.rho * Math.sin(ph);
      const x = st.x + rr * Math.cos(p.th) * Math.cos(TILT) + h * Math.sin(TILT), y = Y + rr * Math.sin(p.th), on = lit(x, y);
      const e = dots[i];
      e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); e.setAttribute('r', (p.s * 0.95).toFixed(2));
      e.setAttribute('fill', on ? `oklch(${(0.7 + p.k * 0.22).toFixed(2)} ${(0.18 + p.k * 0.08).toFixed(2)} 142)` : `oklch(${(0.62 + p.k * 0.28).toFixed(2)} 0.03 240)`);
      e.setAttribute('opacity', ((on ? 0.6 : 0.4) + 0.35 * (1 - p.rho)).toFixed(2));
    });
    draw();
    let demo = null, roll = null;
    const rolling = () => { roll ||= gsap.to(st, { roll: `+=${TAU}`, duration: 1.6, repeat: -1, ease: 'none', onUpdate: draw }); };
    const to = (x, d = 0.4, ease = 'power2.out') => gsap.to(st, { x, duration: d, ease, overwrite: 'auto', onUpdate: draw });
    toys.vortex = {
      enter(p) {
        rolling();
        if (p) toys.vortex.move(p);
        else if (!demo) demo = gsap.fromTo(st, { x: X1 }, { x: X2, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: draw });
      },
      // Pointer x flies the ring through the cone; the tube rolls as a real ring does.
      move(p) { if (!p) return; demo?.kill(); demo = null; to(X1 + (X2 - X1) * Math.max(0, Math.min(1, (p[0] - 18) / 92))); },
      leave() { demo?.kill(); demo = null; roll?.kill(); roll = null; to(X0, 0.9, 'power3.out'); },
      play() { toys.vortex.enter(null); return { kill() {} }; },
      rest() { toys.vortex.leave(); },
    };
  }
  return toys["vortex"];
}
