// Menu icon: rubens. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.17 0.012 50)"/>
                <g id="rubens-flames" fill="oklch(0.8 0.16 62)"><path d="M30 80 L26 80 L30 66 L34 80Z"/><path d="M38 80 L34 80 L38 66 L42 80Z"/><path d="M46 80 L42 80 L46 66 L50 80Z"/><path d="M54 80 L50 80 L54 66 L58 80Z"/><path d="M62 80 L58 80 L62 66 L66 80Z"/><path d="M70 80 L66 80 L70 66 L74 80Z"/><path d="M78 80 L74 80 L78 66 L82 80Z"/><path d="M86 80 L82 80 L86 66 L90 80Z"/><path d="M94 80 L90 80 L94 66 L98 80Z"/></g>
                <rect x="22" y="78" width="80" height="3" fill="oklch(0.62 0.17 262)"/>
                <rect x="20" y="81" width="84" height="9" fill="oklch(0.5 0.012 250)"/>
                <rect x="20" y="81" width="84" height="2" fill="oklch(0.86 0.06 70)"/>
              `;

export function draw(svg) {
  const { gsap, el, $$, toys } = context(svg, 'rubens');
  // A standing wave runs through the flames: nodes dip, antinodes leap.
  {
    const fl = [...$$('#rubens-flames path')];
    const st = { ph: 0, amp: 0 };
    const shape = () => fl.forEach((el, i) => {
      const a = Math.abs(Math.cos((i / (fl.length - 1)) * Math.PI * 2));
      gsap.set(el, { scaleY: 1 + st.amp * (2.1 * a * (0.75 + 0.25 * Math.sin(st.ph)) - 0.45), transformOrigin: '50% 100%' });
    });
    toys.rubens = {
      play: () => gsap.timeline()
        .to(st, { amp: 1, duration: 0.35, ease: 'power2.out', onUpdate: shape })
        .to(st, { ph: Math.PI * 2, duration: 0.5, ease: 'none', repeat: -1, onUpdate: shape }, 0),
      rest() { gsap.to(st, { amp: 0, duration: 0.4, ease: 'power2.out', onUpdate: shape, overwrite: true }); },
    };
  }
  return toys["rubens"];
}
