// Menu icon: fakecash. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 22 110 86"};

export const markup = `
              <defs>
                <linearGradient id="fakecash-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.62"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>
                <radialGradient id="fakecash-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
                <linearGradient id="fakecash-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.68 0.16 250)"/><stop offset="1" stop-color="oklch(0.46 0.15 262)"/></linearGradient>
                <linearGradient id="fakecash-violet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.68 0.18 320)"/><stop offset="1" stop-color="oklch(0.46 0.16 334)"/></linearGradient>
                <linearGradient id="fakecash-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.88 0.15 95)"/><stop offset="1" stop-color="oklch(0.68 0.16 74)"/></linearGradient>
                <linearGradient id="fakecash-mint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.8 0.15 154)"/><stop offset="0.58" stop-color="oklch(0.66 0.15 162)"/><stop offset="1" stop-color="oklch(0.46 0.13 176)"/></linearGradient>
                <linearGradient id="fakecash-foil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.95 0.12 95)"/><stop offset="0.5" stop-color="oklch(0.86 0.15 198)"/><stop offset="1" stop-color="oklch(0.9 0.14 328)"/></linearGradient>
              </defs>
              <!-- Back fanned banknotes in cobalt and violet. -->
              <g class="fc-b2" transform="rotate(-14 64 88)">
                <path d="M18 44 Q64 38 110 44 L110 92 Q64 86 18 92 Z" fill="url(#fakecash-blue)"/>
                <path d="M18 44 Q64 38 110 44 L110 92 Q64 86 18 92 Z" fill="url(#fakecash-lit)"/>
                <path d="M18 44 Q64 38 110 44 L110 92 Q64 86 18 92 Z" fill="none" stroke="url(#fakecash-rim)" stroke-width="2" stroke-linejoin="round"/>
              </g>
              <g class="fc-b1" transform="rotate(-5 64 88)">
                <path d="M17 44 Q64 38 111 44 L111 93 Q64 87 17 93 Z" fill="url(#fakecash-violet)"/>
                <path d="M17 44 Q64 38 111 44 L111 93 Q64 87 17 93 Z" fill="url(#fakecash-lit)"/>
                <path d="M17 44 Q64 38 111 44 L111 93 Q64 87 17 93 Z" fill="none" stroke="url(#fakecash-rim)" stroke-width="2" stroke-linejoin="round"/>
              </g>
              <!-- Fluttering gold note peels off the stack on hover. -->
              <g class="fc-fly" opacity="0">
                <path d="M24 44 Q64 37 104 44 L104 86 Q64 79 24 86 Z" fill="url(#fakecash-gold)"/>
                <ellipse cx="64" cy="63" rx="11" ry="13" fill="oklch(0.95 0.08 92 / 0.45)"/>
                <path d="M24 44 Q64 37 104 44 L104 86 Q64 79 24 86 Z" fill="url(#fakecash-lit)"/>
                <path d="M24 44 Q64 37 104 44 L104 86 Q64 79 24 86 Z" fill="none" stroke="url(#fakecash-rim)" stroke-width="2" stroke-linejoin="round"/>
              </g>
              <!-- Hero emerald banknote with holographic security band and portrait medallion. -->
              <g class="fc-b0" transform="rotate(4 64 88)">
                <path d="M15 44 Q64 37 113 44 L113 96 Q64 89 15 96 Z" fill="url(#fakecash-mint)"/>
                <rect class="fc-foil" x="34" y="42" width="7" height="51" rx="1.5" fill="url(#fakecash-foil)" opacity="0.86"/>
                <ellipse cx="66" cy="68" rx="14" ry="17" fill="url(#fakecash-gold)"/>
                <ellipse cx="66" cy="68" rx="8" ry="10.5" fill="oklch(0.32 0.09 166 / 0.45)"/>
                <circle cx="26" cy="54" r="3.6" fill="oklch(0.95 0.07 148 / 0.72)"/>
                <circle cx="101" cy="83" r="3.6" fill="oklch(0.95 0.07 148 / 0.72)"/>
                <path d="M15 44 Q64 37 113 44 L113 96 Q64 89 15 96 Z" fill="url(#fakecash-lit)"/>
                <path d="M15 44 Q64 37 113 44 L113 96 Q64 89 15 96 Z" fill="none" stroke="url(#fakecash-rim)" stroke-width="2" stroke-linejoin="round"/>
              </g>
            `;

export function draw(svg) {
  const { gsap, el, $, toys } = context(svg, 'fakecash');
  // Fake Cash: fanned banknotes; hover fans the stack wider and peels a fluttering gold note off the top.
  {
    const el = $('fakecash');
    if (el) {
      const svg = el.querySelector('svg');
      const b0 = svg.querySelector('.fc-b0');
      const b1 = svg.querySelector('.fc-b1');
      const b2 = svg.querySelector('.fc-b2');
      const fly = svg.querySelector('.fc-fly');
      const foil = svg.querySelector('.fc-foil');
      toys.fakecash = {
        play() {
          const tl = gsap.timeline({ repeat: -1 });
          gsap.to(b2, { rotation: -23, y: -3, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          gsap.to(b1, { rotation: -11, y: -2, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          gsap.to(b0, { rotation: 7, y: 2, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          tl.fromTo(fly,
            { x: 0, y: 4, rotation: 2, scale: 0.92, opacity: 0, svgOrigin: '64 64' },
            { x: 10, y: -24, rotation: 16, scale: 0.98, opacity: 1, duration: 0.5, ease: 'power2.out' })
            .to(fly, { x: -8, y: -32, rotation: -12, scale: 0.9, duration: 0.55, ease: 'sine.inOut' })
            .to(fly, { x: 4, y: -14, rotation: 8, scale: 0.86, opacity: 0, duration: 0.5, ease: 'power1.in' });
          tl.to(foil, { opacity: 1, duration: 0.35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0);
          return tl;
        },
        rest() {
          gsap.killTweensOf([b0, b1, b2, fly, foil]);
          gsap.to(b2, { rotation: -14, y: 0, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          gsap.to(b1, { rotation: -5, y: 0, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          gsap.to(b0, { rotation: 4, y: 0, svgOrigin: '64 88', duration: 0.45, ease: 'power2.out' });
          gsap.to(fly, { x: 0, y: 4, rotation: 0, scale: 0.92, opacity: 0, duration: 0.3, ease: 'power2.out' });
          gsap.to(foil, { opacity: 0.86, duration: 0.3 });
        },
      };
    }
  }
  return toys["fakecash"];
}
