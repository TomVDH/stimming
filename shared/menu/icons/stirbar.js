// Menu icon: stirbar. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"5.82 9.82 116.36 116.36"};

export const markup = `<defs><linearGradient id="stirbar-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="stirbar-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="stirbar-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter>
          <linearGradient id="stirbar-glass" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" style="stop-color: oklch(0.36 0.03 215); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.025 230); stop-opacity: 1"></stop></linearGradient><linearGradient id="stirbar-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.025 225); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.62 0.04 232); stop-opacity: 1"></stop></linearGradient><linearGradient id="stirbar-dye" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.2 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.36 0.19 266); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="stirbar-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.01 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.15 0.008 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="stirbar-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.95 0.004 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.76 0.01 250); stop-opacity: 1"></stop></linearGradient><radialGradient id="stirbar-knob" cx="0.35" cy="0.3" r="0.8"><stop offset="0" style="stop-color: oklch(0.34 0.01 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.12 0.006 260); stop-opacity: 1"></stop></radialGradient></defs>
        <ellipse cx="64" cy="119" rx="50" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#stirbar-b)"></ellipse>
        
        <path d="M22 89L106 89Q109 89 109 92L109 97L19 97L19 92Q19 89 22 89Z" fill="url(#stirbar-plate)"></path><path d="M22 89L106 89Q109 89 109 92L109 97L19 97L19 92Q19 89 22 89Z" fill="url(#stirbar-lit)"></path><path d="M22 89L106 89Q109 89 109 92L109 97L19 97L19 92Q19 89 22 89Z" fill="none" stroke="url(#stirbar-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M20 97L108 97Q114 97 114 103L114 112Q114 118 108 118L20 118Q14 118 14 112L14 103Q14 97 20 97Z" fill="url(#stirbar-body)"></path><path d="M20 97L108 97Q114 97 114 103L114 112Q114 118 108 118L20 118Q14 118 14 112L14 103Q14 97 20 97Z" fill="url(#stirbar-lit)"></path><path d="M20 97L108 97Q114 97 114 103L114 112Q114 118 108 118L20 118Q14 118 14 112L14 103Q14 97 20 97Z" fill="none" stroke="url(#stirbar-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <circle class="lamp" cx="28" cy="107.5" r="2.6" fill="oklch(0.85 0.15 70)" opacity="0.55"></circle>
        <g class="knob" data-o="94 107.5"><circle cx="94" cy="107.5" r="7" fill="url(#stirbar-knob)"></circle><circle cx="94" cy="107.5" r="7" fill="none" stroke="url(#stirbar-rim)" stroke-width="2"></circle><path d="M94 107.5L94 102" stroke="#fff" stroke-width="2.4" stroke-linecap="round"></path></g>
        
        <path d="M40 91Q36 91 36 87L36 25Q32 22 32 18L94 18Q95 21 92 23L92 87Q92 91 88 91Z" fill="url(#stirbar-glass)"></path><path d="M40 91Q36 91 36 87L36 25Q32 22 32 18L94 18Q95 21 92 23L92 87Q92 91 88 91Z" fill="url(#stirbar-lit)"></path><path d="M40 91Q36 91 36 87L36 25Q32 22 32 18L94 18Q95 21 92 23L92 87Q92 91 88 91Z" fill="none" stroke="url(#stirbar-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <clipPath id="stirbar-in"><path d="M43 87Q40 87 40 84L40 23L88 23L88 84Q88 87 85 87Z"></path></clipPath>
        <g clip-path="url(#stirbar-in)">
          <path class="water" d="M38 40C52 40 58 44 61 51.76L64 68L67 51.76C70 44 76 40 90 40L90 92L38 92Z" fill="url(#stirbar-water)"></path>
          <path d="M83.4 47.47L80.76 48.11L77.71 48.69L74.33 49.22L70.72 49.68L66.98 50.08L63.23 50.4L59.57 50.65L56.1 50.82L52.91 50.93L50.09 50.98L47.71 50.97L45.83 50.92L44.49 50.82L43.73 50.71L43.54 50.57L43.92 50.44L44.86 50.31L46.31 50.21L48.23 50.14L50.55 50.12L53.2 50.15L56.1 50.23L59.16 50.39L62.3 50.61L65.41 50.91L68.43 51.28L71.26 51.72L73.82 52.22L76.06 52.79L77.92 53.41L79.35 54.08L80.31 54.78L80.81 55.5L80.82 56.24L80.36 56.97L79.46 57.69L78.15 58.38L76.47 59.04L74.48 59.66L72.24 60.21L69.82 60.71L67.3 61.14L64.75 61.5L62.23 61.78L59.82 61.99L57.59 62.14L55.59 62.21L53.87 62.23L52.48 62.2L51.44 62.12L50.78 62.02L50.51 61.89L50.61 61.76L51.09 61.62L51.92 61.51L53.06 61.42L54.48 61.37L56.13 61.37L57.95 61.43L59.9 61.55L61.9 61.74L63.91 62L65.87 62.33L67.72 62.74L69.41 63.21L70.91 63.75L72.17 64.35L73.17 64.99L73.88 65.67L74.29 66.39L74.4 67.12L74.22 67.85L73.76 68.58L73.05 69.29L72.1 69.97L70.95 70.61L69.64 71.19L68.22 71.72L66.73 72.18L65.2 72.58L63.69 72.9L62.24 73.15L60.89 73.32L59.66 73.43L58.6 73.48L57.73 73.47L57.06 73.42L56.61 73.32L56.38 73.21L56.37 73.07L56.57 72.94L56.98 72.81L57.57 72.71L58.31 72.64L59.19 72.62L60.17 72.65L61.22 72.73L62.31 72.89L63.41 73.11L64.48 73.41L65.5 73.78L66.45 74.22L67.28 74.72L68 75.29L68.57 75.91L69 76.58L69.27 77.28L69.39 78L69.35 78.74L69.17 79.47L68.84 80.19L68.4 80.88L67.85 81.54L67.22 82.16L66.52 82.71L65.77 83.21L65 83.64L64.23 84L63.46 84.28L62.73 84.49" fill="none" stroke="oklch(0.3 0.16 266)" stroke-width="3.4" stroke-linecap="round" opacity="0.55"></path>
          <path class="dye" d="M83.4 47.47L80.76 48.11L77.71 48.69L74.33 49.22L70.72 49.68L66.98 50.08L63.23 50.4L59.57 50.65L56.1 50.82L52.91 50.93L50.09 50.98L47.71 50.97L45.83 50.92L44.49 50.82L43.73 50.71L43.54 50.57L43.92 50.44L44.86 50.31L46.31 50.21L48.23 50.14L50.55 50.12L53.2 50.15L56.1 50.23L59.16 50.39L62.3 50.61L65.41 50.91L68.43 51.28L71.26 51.72L73.82 52.22L76.06 52.79L77.92 53.41L79.35 54.08L80.31 54.78L80.81 55.5L80.82 56.24L80.36 56.97L79.46 57.69L78.15 58.38L76.47 59.04L74.48 59.66L72.24 60.21L69.82 60.71L67.3 61.14L64.75 61.5L62.23 61.78L59.82 61.99L57.59 62.14L55.59 62.21L53.87 62.23L52.48 62.2L51.44 62.12L50.78 62.02L50.51 61.89L50.61 61.76L51.09 61.62L51.92 61.51L53.06 61.42L54.48 61.37L56.13 61.37L57.95 61.43L59.9 61.55L61.9 61.74L63.91 62L65.87 62.33L67.72 62.74L69.41 63.21L70.91 63.75L72.17 64.35L73.17 64.99L73.88 65.67L74.29 66.39L74.4 67.12L74.22 67.85L73.76 68.58L73.05 69.29L72.1 69.97L70.95 70.61L69.64 71.19L68.22 71.72L66.73 72.18L65.2 72.58L63.69 72.9L62.24 73.15L60.89 73.32L59.66 73.43L58.6 73.48L57.73 73.47L57.06 73.42L56.61 73.32L56.38 73.21L56.37 73.07L56.57 72.94L56.98 72.81L57.57 72.71L58.31 72.64L59.19 72.62L60.17 72.65L61.22 72.73L62.31 72.89L63.41 73.11L64.48 73.41L65.5 73.78L66.45 74.22L67.28 74.72L68 75.29L68.57 75.91L69 76.58L69.27 77.28L69.39 78L69.35 78.74L69.17 79.47L68.84 80.19L68.4 80.88L67.85 81.54L67.22 82.16L66.52 82.71L65.77 83.21L65 83.64L64.23 84L63.46 84.28L62.73 84.49" fill="none" stroke="url(#stirbar-dye)" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="26 4"></path>
          <path class="edge" d="M38 40C52 40 58 44 61 51.76L64 68L67 51.76C70 44 76 40 90 40" fill="none" stroke="#fff" stroke-width="2" opacity="0.8"></path>
          <rect class="bar" x="53" y="83" width="22" height="6" rx="3" fill="oklch(0.97 0.004 250)"></rect>
        </g>
        <path d="M43 30L43 82" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="0.4"></path>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'stirbar');
  // Stir vortex: a beaker on a stirrer, a funnel and a dye helix (icon spike stirbar-1, A).
  // Play turns the knob up: the bar spins, the funnel deepens, the dye runs down. Rest turns it back.
  {
    const svg = $('stirbar').querySelector('svg');
    const knob = svg.querySelector('.knob'), bar = svg.querySelector('.bar'), dye = svg.querySelectorAll('.dye');
    const water = svg.querySelector('.water'), edge = svg.querySelector('.edge'), lamp = svg.querySelector('.lamp');
    const r2 = n => +n.toFixed(2);
    const fun = tip => `M38 40C52 40 58 44 61 ${r2(40 + (tip - 40) * 0.42)}L64 ${r2(tip)}L67 ${r2(40 + (tip - 40) * 0.42)}C70 44 76 40 90 40`;
    const tip = { v: 68 };
    const draw = () => { water.setAttribute('d', `${fun(tip.v)}L90 92L38 92Z`); edge.setAttribute('d', fun(tip.v)); };
    let tl = null;
    toys.stirbar = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline();
        tl.to(knob, { rotation: 100, svgOrigin: knob.dataset.o, duration: 0.35, ease: 'power2.out' })
          .to(lamp, { opacity: 1, duration: 0.2 }, '<')
          .to(tip, { v: 82, duration: 0.9, ease: 'power2.out', onUpdate: draw }, '<0.1')
          .to(bar, { scaleX: 0.2, svgOrigin: '64 86', duration: 0.07, repeat: -1, yoyo: true, ease: 'sine.inOut' }, '<')
          .to(dye, { strokeDashoffset: -60, duration: 1.6, repeat: -1, ease: 'none' }, '<');
        return { kill() {} };
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(knob, { rotation: 0, svgOrigin: knob.dataset.o, duration: 0.4, ease: 'power2.out' });
        gsap.to(lamp, { opacity: 0.55, duration: 0.3 });
        gsap.to(bar, { scaleX: 1, svgOrigin: '64 86', duration: 0.2 });
        gsap.to(tip, { v: 68, duration: 1.2, ease: 'power2.inOut', onUpdate: draw });
        gsap.to(dye, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out' });
      },
    };
  }
  return toys["stirbar"];
}
