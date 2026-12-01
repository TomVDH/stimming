// Menu icon: harp. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <line x1="26" y1="26" x2="102" y2="38" stroke="oklch(0.48 0.08 40)" stroke-width="7" stroke-linecap="round"/>
                <line x1="20" y1="104" x2="108" y2="104" stroke="oklch(0.9 0.02 85)" stroke-width="4" stroke-linecap="round"/>
                <g id="harp-strings" fill="none" stroke-width="2.2" stroke-linecap="round"></g>
              `;

export function draw(svg) {
  const { gsap, el, d, $, toys, loop } = context(svg, 'harp');
  const strings = Array.from({ length: 6 }, (_, k) => {
    const x1 = 31 + k * 13, y1 = 27 + k * 2, x2 = 26 + k * 15, y2 = 104;
    const s = { b: 0, p: el('path', { style: `stroke: oklch(0.76 0.15 ${10 + k * 60})` }, $('harp-strings')) };
    s.draw = () => s.p.setAttribute('d', `M${x1} ${y1}Q${(x1 + x2) / 2 + s.b} ${(y1 + y2) / 2} ${x2} ${y2}`);
    s.draw();
    return s;
  });
  toys.harp = {
    // A strum runs across the strings and each one rings down.
    play() {
      const t = loop({ repeatDelay: 0.3 });
      strings.forEach((s, k) => t.fromTo(s, { b: 7 }, { b: 0, duration: 1.1, ease: 'elastic.out(1.4, 0.08)', onUpdate: s.draw }, k * 0.08));
      return t;
    },
    rest: () => strings.forEach(s => gsap.to(s, { b: 0, duration: 0.3, onUpdate: s.draw, overwrite: true })),
  };
  return toys["harp"];
}
