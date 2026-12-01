// Menu icon: putty. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <linearGradient id="g-putty-tin" gradientUnits="userSpaceOnUse" x1="14" y1="0" x2="114" y2="0"><stop offset="0" stop-color="oklch(0.42 0.02 275)"/><stop offset="0.15" stop-color="oklch(0.88 0.015 260)"/><stop offset="0.32" stop-color="oklch(0.64 0.02 268)"/><stop offset="0.72" stop-color="oklch(0.5 0.02 272)"/><stop offset="0.9" stop-color="oklch(0.76 0.015 262)"/><stop offset="1" stop-color="oklch(0.4 0.02 275)"/></linearGradient>
              <linearGradient id="g-putty-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.3 0.02 275)"/><stop offset="0.5" stop-color="oklch(0.55 0.02 268)"/></linearGradient>
              <radialGradient id="g-putty" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="oklch(0.66 0.16 305)"/><stop offset="1" stop-color="oklch(0.38 0.15 293)"/></radialGradient>
              <radialGradient id="g-putty-warm"><stop offset="0" stop-color="oklch(0.92 0.08 65)"/><stop offset="0.45" stop-color="oklch(0.74 0.19 355)"/><stop offset="1" stop-color="oklch(0.62 0.21 330)" stop-opacity="0"/></radialGradient>
              <linearGradient id="g-putty-dent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.36 0.14 310)" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0.5"/></linearGradient>
              <clipPath id="putty-clip"><ellipse cx="64" cy="46" rx="45" ry="22"/></clipPath>
              <!-- An open tin: the side wall, the rim, then the putty base. -->
              <path d="M14 50V67A50 25 0 0 0 114 67V50A50 25 0 0 1 14 50Z" fill="url(#g-putty-tin)"/>
              <ellipse cx="64" cy="50" rx="50" ry="25" fill="url(#g-putty-wall)"/>
              <ellipse cx="64" cy="50" rx="48" ry="23" fill="oklch(0.38 0.14 293)"/>
              <!-- The putty top holds an old print and the warm thumbprint. -->
              <g clip-path="url(#putty-clip)">
                <ellipse cx="64" cy="46" rx="45" ry="22" fill="url(#g-putty)"/>
                <ellipse cx="44" cy="41" rx="15" ry="7" fill="url(#g-putty-warm)" opacity="0.35"/>
                <ellipse id="putty-hot" rx="26" ry="13" fill="url(#g-putty-warm)"/>
                <ellipse cx="64" cy="46" rx="45" ry="22" fill="url(#lit)" opacity="0.6"/>
                <g id="putty-dent">
                  <ellipse id="putty-dn" fill="url(#g-putty-dent)"/>
                  <path id="putty-ridge" fill="none" stroke="oklch(0.96 0.04 70)" stroke-width="0.9" opacity="0.75"/>
                </g>
              </g>
              <path d="M14 50A50 25 0 0 0 114 50" fill="none" stroke="oklch(0.9 0.012 260)" stroke-width="2.6"/>
              <ellipse cx="64" cy="46" rx="45" ry="22" fill="none" stroke="url(#rim)" stroke-width="1.2"/>
            `;

export function draw(svg) {
  const { gsap, d, ring, $, toys } = context(svg, 'putty');
  // Heat putty: the pointer presses a warm thumbprint; it cools on leave.
  {
    const hot = $('putty-hot'), dent = $('putty-dent');
    const dn = $('putty-dn'), ridge = $('putty-ridge');
    const REST = { px: 74, py: 50, d: 0.7, heat: 0.8 };
    const st = { ...REST };
    const ring = (a, b) => `M${(-a).toFixed(2)} 0a${a.toFixed(2)} ${b.toFixed(2)} 0 1 0 ${(2 * a).toFixed(2)} 0a${a.toFixed(2)} ${b.toFixed(2)} 0 1 0 ${(-2 * a).toFixed(2)} 0`;
    // The print stays inside the putty top.
    const inside = ([x, y]) => {
      const k = Math.hypot((x - 64) / 31, (y - 46) / 14);
      return k > 1 ? [64 + (x - 64) / k, 46 + (y - 46) / k] : [x, y];
    };
    const draw = () => {
      const a = 8 + 5 * st.d, b = 4 + 2.4 * st.d;
      hot.setAttribute('cx', st.px.toFixed(2)); hot.setAttribute('cy', st.py.toFixed(2)); hot.setAttribute('opacity', st.heat.toFixed(2));
      dent.setAttribute('transform', `translate(${st.px.toFixed(2)} ${st.py.toFixed(2)})`);
      dent.setAttribute('opacity', Math.min(1, st.d * 1.4).toFixed(2));
      dn.setAttribute('rx', a.toFixed(2)); dn.setAttribute('ry', b.toFixed(2));
      ridge.setAttribute('d', ring(a * 0.66, b * 0.6) + ring(a * 0.33, b * 0.3));
    };
    draw();
    const press = p => { const [x, y] = inside(p); gsap.to(st, { px: x, py: y, d: 1, heat: 1, duration: 0.35, ease: 'power3.out', overwrite: true, onUpdate: draw }); };
    let demo = null;
    toys.putty = {
      enter(p) {
        if (p) return press(p);
        // Keyboard focus has no pointer, so the print drifts by itself.
        gsap.to(st, { d: 1, heat: 1, duration: 0.35, onUpdate: draw });
        demo = gsap.fromTo(st, { px: REST.px, py: REST.py }, { px: 50, py: 44, duration: 1.2, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: draw });
      },
      move: p => p && press(p),
      leave() {
        demo?.kill(); demo = null;
        gsap.killTweensOf(st);
        gsap.to(st, { px: REST.px, py: REST.py, d: REST.d, duration: 1, ease: 'elastic.out(1, 0.4)', onUpdate: draw });
        gsap.to(st, { heat: REST.heat, duration: 1.6, ease: 'power1.out', onUpdate: draw });
      },
    };
  }
  return toys["putty"];
}
