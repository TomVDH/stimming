// Menu icon: prism. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, kit } = context(svg, 'prism');
  // Prism: white light as three primaries; the pointer pulls them apart (icon spike 8, E).
  {
    const { f, clamp, poly, hook } = kit;
    const svg = $('prism').querySelector('svg');
    const DEG = Math.PI / 180;
    const tri = [0, 1, 2].map(k => { const t = (-90 + k * 120) * DEG; return [64 + 54 * Math.cos(t), 70 + 54 * Math.sin(t)]; });
    const dp = poly(tri);
    const RGB = ['oklch(0.628 0.2577 29.23)', 'oklch(0.8664 0.2948 142.5)', 'oklch(0.452 0.313 264.05)'];
    svg.innerHTML = `<g style="isolation: isolate">${RGB.map(c => `<path d="${dp}" style="fill: ${c}; mix-blend-mode: screen"/>`).join('')}</g>`;
    const T = [...svg.querySelectorAll('path')];
    const st = { x: 1, y: 0 };
    const draw = () => T.forEach((t, k) => t.setAttribute('transform', `translate(${f((k - 1) * 3 * st.x)} ${f((k - 1) * 3 * st.y)})`));
    draw();
    const aimPrism = p => {
      if (!p) return;
      const dx = p[0] - 64, dy = p[1] - 70, r = Math.hypot(dx, dy) || 1, k = clamp(r / 50, 0, 1) * 4.2 + 1;
      gsap.to(st, { x: (dx / r) * k, y: (dy / r) * k, duration: 0.35, ease: 'power3.out', overwrite: true, onUpdate: draw });
    };
    hook('prism', { enter: p => aimPrism(p || [104, 40]), move: aimPrism, leave: () => gsap.to(st, { x: 1, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)', overwrite: true, onUpdate: draw }) });
  }
  return toys["prism"];
}
