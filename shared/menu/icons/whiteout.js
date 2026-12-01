// Menu icon: whiteout. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-22.67 -7.64 153.63 153.63"};

export const markup = `<defs><linearGradient id="whiteout-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="whiteout-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="whiteout-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"></feGaussianBlur></filter><filter id="whiteout-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1"></feGaussianBlur></filter><filter id="whiteout-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter>
          <linearGradient id="whiteout-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.64 0.17 42); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.48 0.16 32); stop-opacity: 1"></stop></linearGradient><linearGradient id="whiteout-rime" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color: oklch(0.6 0.16 40); stop-opacity: 1"></stop><stop offset="0.38" style="stop-color: oklch(0.64 0.12 45); stop-opacity: 1"></stop><stop offset="0.62" style="stop-color: oklch(0.88 0.025 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.74 0.04 252); stop-opacity: 1"></stop></linearGradient><linearGradient id="whiteout-roof" x1="0.2" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color: oklch(0.98 0.006 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.82 0.03 252); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="whiteout-snow" cx="0.45" cy="0.4" r="0.6"><stop offset="0" style="stop-color: oklch(0.86 0.03 252); stop-opacity: 1"></stop><stop offset="0.75" style="stop-color: oklch(0.62 0.05 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.45 0.06 258); stop-opacity: 0"></stop></radialGradient><linearGradient id="whiteout-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.06 85); stop-opacity: 0.95"></stop><stop offset="0.55" style="stop-color: oklch(0.86 0.11 72); stop-opacity: 0.5"></stop><stop offset="1" style="stop-color: oklch(0.8 0.12 65); stop-opacity: 0.12"></stop></linearGradient><radialGradient id="whiteout-pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.05 85); stop-opacity: 1"></stop><stop offset="0.6" style="stop-color: oklch(0.88 0.09 75); stop-opacity: 0.75"></stop><stop offset="1" style="stop-color: oklch(0.8 0.1 70); stop-opacity: 0"></stop></radialGradient><radialGradient id="whiteout-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.99 0.03 90); stop-opacity: 1"></stop><stop offset="0.25" style="stop-color: oklch(0.92 0.1 80); stop-opacity: 0.8"></stop><stop offset="1" style="stop-color: oklch(0.8 0.12 65); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse class="haze" cx="64.34" cy="58.99" rx="66.6" ry="48.1" fill="oklch(0.55 0.06 255)" opacity="0.5" filter="url(#whiteout-h)"></ellipse>
        <ellipse cx="58.79" cy="92.29" rx="62.9" ry="19.43" fill="url(#whiteout-snow)"></ellipse><path class="pool" d="M43.31 99.39L38.79 100.56L32.83 101.33L25.82 101.66L18.24 101.52L10.62 100.92L3.46 99.91L-2.74 98.55L-7.57 96.93L-10.68 95.17L-11.87 93.38L-11.06 91.69L-8.31 90.22L-3.79 89.05L2.17 88.28L9.18 87.95L16.76 88.09L24.38 88.68L31.54 89.7L37.74 91.06L42.56 92.68L45.68 94.44L46.87 96.22L46.06 97.91Z" fill="url(#whiteout-pool)" filter="url(#whiteout-b)"></path><g class="hut">
        <path d="M40.7 26.64L103.3 37.76L120.15 43.29L57.55 32.16Z" fill="url(#whiteout-roof)"></path><path d="M40.7 26.64L103.3 37.76L120.15 43.29L57.55 32.16Z" fill="url(#whiteout-lit)"></path><path d="M40.7 26.64L103.3 37.76L120.15 43.29L57.55 32.16Z" fill="none" stroke="url(#whiteout-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M85.65 94.36L114.96 83.7L114.96 42.08L100.31 37.23L85.65 52.73Z" fill="url(#whiteout-rime)"></path><path d="M85.65 94.36L114.96 83.7L114.96 42.08L100.31 37.23L85.65 52.73Z" fill="url(#whiteout-lit)"></path><path d="M85.65 94.36L114.96 83.7L114.96 42.08L100.31 37.23L85.65 52.73Z" fill="none" stroke="url(#whiteout-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M29.04 84.3L85.65 94.36L85.65 52.73L29.04 42.67Z" fill="url(#whiteout-wall)"></path><path d="M29.04 84.3L85.65 94.36L85.65 52.73L29.04 42.67Z" fill="url(#whiteout-lit)"></path><path d="M29.04 84.3L85.65 94.36L85.65 52.73L29.04 42.67Z" fill="none" stroke="url(#whiteout-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M37.7 84.91L52.35 87.52L52.35 55.51L37.7 52.91Z" fill="oklch(0.34 0.1 30)"></path>
        <path d="M65.67 72.31L76 74.14L76 63.97L65.67 62.13Z" fill="oklch(0.84 0.12 72)"></path>
        <path d="M70.83 73.23L70.83 63.05" stroke="oklch(0.3 0.06 35)" stroke-width="1.6" stroke-linecap="round"></path><path d="M65.67 67.22L76 69.06" stroke="oklch(0.3 0.06 35)" stroke-width="1.6" stroke-linecap="round"></path>
        <path d="M40.7 26.64L103.3 37.76L86.45 55.55L23.85 44.42Z" fill="url(#whiteout-roof)"></path><path d="M40.7 26.64L103.3 37.76L86.45 55.55L23.85 44.42Z" fill="url(#whiteout-lit)"></path><path d="M40.7 26.64L103.3 37.76L86.45 55.55L23.85 44.42Z" fill="none" stroke="url(#whiteout-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M23.85 44.42L86.45 55.55" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.9"></path>
      </g>
      <g class="lit">
        <path d="M40.67 51.08L45.47 51.08L40.87 96.22L25.82 101.66L-9.87 93.38Z" fill="url(#whiteout-cone)" filter="url(#whiteout-s)"></path>
        <circle cx="43.07" cy="50.48" r="16.65" fill="url(#whiteout-glow)"></circle>
        <circle cx="43.07" cy="50.48" r="3.7" fill="#fff"></circle>
      </g>
      <g class="streaks"><path class="streak" d="M40.26 60.77l-10.8 1.94" stroke="oklch(0.98 0.04 85)" stroke-width="2.4" stroke-linecap="round"></path><path class="streak" d="M41.89 70.79l-13.2 2.38" stroke="oklch(0.98 0.04 85)" stroke-width="2.4" stroke-linecap="round"></path><path class="streak" d="M22.82 79.3l-9.6 1.73" stroke="oklch(0.98 0.04 85)" stroke-width="2.4" stroke-linecap="round"></path><path class="streak" d="M38.84 87.27l-12 2.16" stroke="oklch(0.98 0.04 85)" stroke-width="2.4" stroke-linecap="round"></path><path class="streak" d="M21.23 94.65l-9.6 1.73" stroke="oklch(0.98 0.04 85)" stroke-width="2.4" stroke-linecap="round"></path></g>`;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'whiteout');
  // Whiteout: the hut in the storm, its door lamp pouring a cone (icon spike whiteout-1, A).
  // Play catches the lamp with two flickers; a gust fades the hut and the snow streams. Rest settles it.
  {
    const svg = $('whiteout').querySelector('svg');
    const hut = svg.querySelector('.hut'), lit = svg.querySelector('.lit'), pool = svg.querySelector('.pool'), haze = svg.querySelector('.haze');
    const streaks = svg.querySelectorAll('.streak');
    let tl = null, loop = null;
    toys.whiteout = {
      play() {
        if (tl) tl.kill();
        if (loop) loop.kill();
        tl = gsap.timeline();
        tl.to([lit, pool], { opacity: 0.1, duration: 0.05 })
          .to([lit, pool], { opacity: 0.8, duration: 0.04 })
          .to([lit, pool], { opacity: 0.2, duration: 0.05 })
          .to([lit, pool], { opacity: 1, duration: 0.18, ease: 'power2.out' })
          .to(hut, { opacity: 0.4, duration: 0.6, ease: 'sine.inOut' }, 0.15)
          .to(haze, { opacity: 0.85, duration: 0.6, ease: 'sine.inOut' }, '<')
          .to(hut, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, '>0.2')
          .to(haze, { opacity: 0.5, duration: 0.9, ease: 'sine.inOut' }, '<');
        loop = gsap.to(streaks, { keyframes: { x: [8, -10], opacity: [0, 1, 1, 0] }, duration: 0.45, ease: 'none', stagger: { each: 0.09, repeat: -1 } });
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        if (loop) loop.kill();
        tl = loop = null;
        gsap.to([lit, pool, hut], { opacity: 1, duration: 0.4, ease: 'power2.out' });
        gsap.to(haze, { opacity: 0.5, duration: 0.4 });
        gsap.to(streaks, { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
      },
    };
  }
  return toys["whiteout"];
}
