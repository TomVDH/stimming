// Menu icon: kaleido. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
            <defs><radialGradient id="kaleido-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="kaleido-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.62"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="kaleido-c0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.8 0.15 350)"/><stop offset="1" stop-color="oklch(0.58 0.21 310)"/></linearGradient><linearGradient id="kaleido-c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.88 0.11 180)"/><stop offset="1" stop-color="oklch(0.6 0.14 235)"/></linearGradient><linearGradient id="kaleido-c2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.93 0.13 95)"/><stop offset="1" stop-color="oklch(0.74 0.17 55)"/></linearGradient></defs>
            <g id="kaleido-all"><g class="petal"><path d="M64.0 51.0L52.4 33.1L64.0 10.0L75.6 33.1Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M64.0 51.0L52.4 33.1L64.0 10.0L75.6 33.1Z" fill="url(#kaleido-c0)"/><path d="M64.0 51.0L52.4 33.1L64.0 10.0L75.6 33.1Z" fill="url(#kaleido-lit)"/><path d="M64.0 51.0L52.4 33.1L64.0 10.0L75.6 33.1Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><g class="petal"><path d="M75.3 57.5L84.9 38.5L110.8 37.0L96.6 58.6Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M75.3 57.5L84.9 38.5L110.8 37.0L96.6 58.6Z" fill="url(#kaleido-c1)"/><path d="M75.3 57.5L84.9 38.5L110.8 37.0L96.6 58.6Z" fill="url(#kaleido-lit)"/><path d="M75.3 57.5L84.9 38.5L110.8 37.0L96.6 58.6Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><g class="petal"><path d="M75.3 70.5L96.6 69.4L110.8 91.0L84.9 89.5Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M75.3 70.5L96.6 69.4L110.8 91.0L84.9 89.5Z" fill="url(#kaleido-c2)"/><path d="M75.3 70.5L96.6 69.4L110.8 91.0L84.9 89.5Z" fill="url(#kaleido-lit)"/><path d="M75.3 70.5L96.6 69.4L110.8 91.0L84.9 89.5Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><g class="petal"><path d="M64.0 77.0L75.6 94.9L64.0 118.0L52.4 94.9Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M64.0 77.0L75.6 94.9L64.0 118.0L52.4 94.9Z" fill="url(#kaleido-c0)"/><path d="M64.0 77.0L75.6 94.9L64.0 118.0L52.4 94.9Z" fill="url(#kaleido-lit)"/><path d="M64.0 77.0L75.6 94.9L64.0 118.0L52.4 94.9Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><g class="petal"><path d="M52.7 70.5L43.1 89.5L17.2 91.0L31.4 69.4Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M52.7 70.5L43.1 89.5L17.2 91.0L31.4 69.4Z" fill="url(#kaleido-c1)"/><path d="M52.7 70.5L43.1 89.5L17.2 91.0L31.4 69.4Z" fill="url(#kaleido-lit)"/><path d="M52.7 70.5L43.1 89.5L17.2 91.0L31.4 69.4Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><g class="petal"><path d="M52.7 57.5L31.4 58.6L17.2 37.0L43.1 38.5Z" fill="none" stroke="oklch(0.16 0.012 275)" stroke-width="5" stroke-linejoin="round"/><path d="M52.7 57.5L31.4 58.6L17.2 37.0L43.1 38.5Z" fill="url(#kaleido-c2)"/><path d="M52.7 57.5L31.4 58.6L17.2 37.0L43.1 38.5Z" fill="url(#kaleido-lit)"/><path d="M52.7 57.5L31.4 58.6L17.2 37.0L43.1 38.5Z" fill="none" stroke="url(#kaleido-rim)" stroke-width="1.5" stroke-linejoin="round"/></g><path d="M64.0 56.0L70.9 60.0L70.9 68.0L64.0 72.0L57.1 68.0L57.1 60.0Z" fill="oklch(0.96 0.04 95)" stroke="oklch(0.16 0.012 275)" stroke-width="3" stroke-linejoin="round"/></g>
            `;

export function draw(svg) {
  const { gsap, $, $$, toys, hoverLoop } = context(svg, 'kaleido');
  // Kaleidoscope (earlier menu tile, menu2): the petals breathe as the flower turns a third.
  const kAll = $('kaleido-all'), kPetals = $$('#kaleido .petal');
  toys.kaleido = hoverLoop(
    () => gsap.timeline()
      .to(kAll, { rotation: '+=120', svgOrigin: '64 64', duration: 2.4, ease: 'none', repeat: -1 }, 0)
      .to(kPetals, { scale: 0.86, svgOrigin: '64 64', duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 0),
    () => {
      gsap.to(kAll, { rotation: Math.round(gsap.getProperty(kAll, 'rotation') / 120) * 120, svgOrigin: '64 64', duration: 0.4, ease: 'power2.out' });
      gsap.to(kPetals, { scale: 1, svgOrigin: '64 64', duration: 0.3 });
    });
  return toys["kaleido"];
}
