// Menu icon: bread. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs><clipPath id="bread-win-clip"><rect x="50" y="52" width="16" height="48"/></clipPath></defs>
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.16 0.03 265)"/>
                <rect x="16" y="70" width="92" height="12" fill="oklch(0.3 0.08 45)"/>
                <rect x="16" y="82" width="92" height="26" fill="oklch(0.11 0.012 265)"/>
                <path id="bread-pool" d="M40 104H88L102 108H26Z" fill="oklch(0.9 0.05 160)" opacity="0.15"/>
                <rect x="46" y="40" width="34" height="64" fill="oklch(0.8 0.02 95)"/>
                <path d="M44 40V32Q44 26 50 26H76Q84 26 84 34V40Z" fill="oklch(0.82 0.17 85)"/>
                <rect id="bread-win" x="50" y="52" width="16" height="48" fill="oklch(0.62 0.1 62)"/>
                <g id="bread-drum" clip-path="url(#bread-win-clip)" fill="oklch(0.42 0.11 50)">
                  <path d="M38 55h7v3h-7zM48 55h7v3h-7zM58 55h7v3h-7zM68 55h7v3h-7zM38 67h7v3h-7zM48 67h7v3h-7zM58 67h7v3h-7zM68 67h7v3h-7zM38 79h7v3h-7zM48 79h7v3h-7zM58 79h7v3h-7zM68 79h7v3h-7zM38 91h7v3h-7zM48 91h7v3h-7zM58 91h7v3h-7zM68 91h7v3h-7z"/>
                </g>
                <path d="M50 63h16v1.5H50zM50 75h16v1.5H50zM50 87h16v1.5H50z" fill="oklch(0.35 0.01 265)"/>
                <rect x="69" y="60" width="8" height="14" fill="oklch(0.3 0.01 265)"/>
                <rect id="bread-dot" x="70.5" y="66" width="2.5" height="2.5" fill="oklch(0.8 0.2 145)"/>
                <rect id="bread-tube" x="50" y="40" width="26" height="2.4" fill="oklch(0.97 0.04 160)"/>
              `;

export function draw(svg) {
  const { gsap, el, $, toys } = context(svg, 'bread');
  // The tube flickers on; the drum turns with the pointer.
  {
    const tube = $('bread-tube'), pool = $('bread-pool'), drum = $('bread-drum'), dot = $('bread-dot');
    let strike = null;
    toys.bread = {
      enter(p) {
        strike?.kill();
        strike = gsap.timeline()
          .to([tube, pool], { opacity: 0.15, duration: 0.05, ease: 'steps(1)' })
          .to([tube, pool], { opacity: 1, duration: 0.05, ease: 'steps(1)' }, '+=0.08')
          .to([tube, pool], { opacity: 0.3, duration: 0.05, ease: 'steps(1)' }, '+=0.06')
          .to(tube, { opacity: 1, duration: 0.05, ease: 'steps(1)' }, '+=0.1')
          .to(pool, { opacity: 0.55, duration: 0.3 }, '<');
        gsap.fromTo(dot, { opacity: 0.2 }, { opacity: 1, duration: 0.3, repeat: 1, yoyo: true });
        if (p) toys.bread.move(p);
      },
      // Pointer x turns the drum; the loaves slide past the window.
      move(p) { if (p) gsap.to(drum, { x: (64 - p[0]) * 0.16, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }); },
      leave() {
        strike?.kill();
        gsap.to(tube, { opacity: 1, duration: 0.3, overwrite: true });
        gsap.to(pool, { opacity: 0.15, duration: 0.4, overwrite: true });
        gsap.to(drum, { x: 0, duration: 0.6, ease: 'power3.out', overwrite: true });
      },
      play() { toys.bread.enter(null); return { kill() {} }; },
      rest() { toys.bread.leave(); },
    };
    // The Lab calls play and rest only; the icon follows the pointer itself.
    const el = $('bread'), svg = el.querySelector('svg');
    el.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect();
      toys.bread.move([((e.clientX - r.left) / r.width) * 128, ((e.clientY - r.top) / r.height) * 128]);
    });
  }
  return toys["bread"];
}
