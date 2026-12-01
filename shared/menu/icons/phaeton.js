// Menu icon: phaeton. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="10" y="20" width="108" height="50" fill="oklch(0.42 0.08 280)"/>
                <rect x="10" y="56" width="108" height="14" fill="oklch(0.72 0.12 52)"/>
                <rect x="10" y="70" width="108" height="38" fill="oklch(0.9 0.015 70)"/>
                <rect x="14" y="74" width="30" height="8" fill="oklch(0.3 0.01 250)"/>
                <line x1="16" y1="74" x2="46" y2="74" stroke="oklch(0.66 0.12 50)" stroke-width="2.4"/>
                <rect id="phaeton-a" x="60" y="62" width="3" height="16" fill="oklch(0.85 0.06 215)"/>
                <circle id="phaeton-b" cx="82" cy="72" r="5" fill="oklch(0.5 0.12 145)"/>
                <rect id="phaeton-c" x="100" y="63" width="4" height="15" fill="oklch(0.5 0.01 250)"/>
                <line id="phaeton-slug" x1="46" y1="72" x2="56" y2="72" stroke="oklch(0.97 0.06 85)" stroke-width="2.4" stroke-linecap="round" opacity="0"/>
                <g fill="oklch(0.38 0.01 250)"><rect x="61" y="78" width="1" height="20"/><rect x="81.5" y="77" width="1" height="21"/><rect x="101.5" y="78" width="1" height="20"/></g>
              `;

export function draw(svg) {
  const { gsap, el, $, toys, loop } = context(svg, 'phaeton');
  // The slug crosses the lane and each target jumps off its stand.
  {
    const slug = $('phaeton-slug'), hits = ['phaeton-a', 'phaeton-b', 'phaeton-c'].map($);
    toys.phaeton = {
      play: () => {
        const tl = loop({ repeatDelay: 0.5 });
        tl.fromTo(slug, { x: 0, opacity: 1 }, { x: 60, duration: 0.6, ease: 'none' }, 0)
          .set(slug, { opacity: 0 });
        hits.forEach((el, i) => tl.fromTo(el,
          { x: 0, y: 0, rotation: 0, opacity: 1, transformOrigin: '50% 50%' },
          { x: 14, y: -6 + i * 3, rotation: 70, opacity: 0, duration: 0.45, ease: 'power2.out' }, 0.12 + i * 0.2));
        return tl;
      },
      rest() {
        gsap.to(slug, { opacity: 0, x: 0, duration: 0.2, overwrite: true });
        gsap.to(hits, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.35, overwrite: true });
      },
    };
  }
  return toys["phaeton"];
}
