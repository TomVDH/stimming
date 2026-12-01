// Menu icon: flap. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="flap-set">
                  <g>
                    <rect x="18" y="40" width="28" height="48" rx="4" fill="url(#g-flap)"/>
                    <text x="32" y="77" text-anchor="middle" font-size="34" font-weight="600" fill="oklch(0.95 0.01 90)">0</text>
                    <rect class="flap-leaf" x="18" y="40" width="28" height="24" rx="4" fill="oklch(0.3 0.012 260)"/>
                    <line x1="18" y1="64" x2="46" y2="64" stroke="oklch(0.12 0.01 260)" stroke-width="1.5"/>
                  </g>
                  <g>
                    <rect x="50" y="40" width="28" height="48" rx="4" fill="url(#g-flap)"/>
                    <text x="64" y="77" text-anchor="middle" font-size="34" font-weight="600" fill="oklch(0.95 0.01 90)">1</text>
                    <rect class="flap-leaf" x="50" y="40" width="28" height="24" rx="4" fill="oklch(0.3 0.012 260)"/>
                    <line x1="50" y1="64" x2="78" y2="64" stroke="oklch(0.12 0.01 260)" stroke-width="1.5"/>
                  </g>
                  <g>
                    <rect x="82" y="40" width="28" height="48" rx="4" fill="url(#g-flap)"/>
                    <text x="96" y="77" text-anchor="middle" font-size="34" font-weight="600" fill="oklch(0.95 0.01 90)">2</text>
                    <rect class="flap-leaf" x="82" y="40" width="28" height="24" rx="4" fill="oklch(0.3 0.012 260)"/>
                    <line x1="82" y1="64" x2="110" y2="64" stroke="oklch(0.12 0.01 260)" stroke-width="1.5"/>
                  </g>
                </g>
              `;

export function draw(svg) {
  const { gsap, $$, toys, loop } = context(svg, 'flap');
  // Each leaf drops over its hinge and the digit steps on.
  const leaves = [...$$('#flap-set .flap-leaf')];
  const digits = [...$$('#flap-set text')];
  toys.flap = {
    play: () => loop({ repeatDelay: 0.25 }).to(leaves, {
      scaleY: -1, svgOrigin: '64 64', duration: 0.22, ease: 'power2.in',
      stagger: {
        each: 0.14,
        onComplete() {
          const i = leaves.indexOf(this.targets()[0]);
          digits[i].textContent = (+digits[i].textContent + 1) % 10;
          gsap.set(leaves[i], { scaleY: 1 });
        },
      },
    }),
    rest: () => gsap.set(leaves, { scaleY: 1 }),
  };
  return toys["flap"];
}
