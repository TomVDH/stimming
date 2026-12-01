// Menu icon: forge. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-0.57 -1.07 136.15 136.15"};

export const markup = `<defs><linearGradient id="forge-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="forge-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="forge-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="forge-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2"></feGaussianBlur></filter><filter id="forge-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"></feGaussianBlur></filter>
          <linearGradient id="forge-iron" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.4 0.012 250); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.25 0.012 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.15 0.01 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="forge-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.01 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.012 250); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="forge-hot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.97 0.09 95); stop-opacity: 1"></stop><stop offset="0.18" style="stop-color: oklch(0.86 0.16 75); stop-opacity: 1"></stop><stop offset="0.38" style="stop-color: oklch(0.7 0.2 45); stop-opacity: 1"></stop><stop offset="0.58" style="stop-color: oklch(0.48 0.17 30); stop-opacity: 1"></stop><stop offset="0.78" style="stop-color: oklch(0.3 0.03 30); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.26 0.01 250); stop-opacity: 1"></stop></linearGradient><radialGradient id="forge-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.8 0.17 65); stop-opacity: 0.9"></stop><stop offset="1" style="stop-color: oklch(0.6 0.2 40); stop-opacity: 0"></stop></radialGradient></defs>
      <ellipse class="glow" cx="50" cy="46.5" rx="30" ry="22" fill="url(#forge-glow)" filter="url(#forge-h)"></ellipse>
      <g class="anvil" data-o="64 104">
        <path d="M10 54Q24 47.5 38 48L46 48.5L46 45L116 45Q119 45 119 48L119 53Q110 56 100 60Q90 64 88 72Q85 84 92 94L106 98L106 104L40 104L40 98L54 94Q61 84 58 72Q55 65 44 63Q24 61 10 54Z" fill="url(#forge-iron)"></path><path d="M10 54Q24 47.5 38 48L46 48.5L46 45L116 45Q119 45 119 48L119 53Q110 56 100 60Q90 64 88 72Q85 84 92 94L106 98L106 104L40 104L40 98L54 94Q61 84 58 72Q55 65 44 63Q24 61 10 54Z" fill="url(#forge-lit)"></path><path d="M10 54Q24 47.5 38 48L46 48.5L46 45L116 45Q119 45 119 48L119 53Q110 56 100 60Q90 64 88 72Q85 84 92 94L106 98L106 104L40 104L40 98L54 94Q61 84 58 72Q55 65 44 63Q24 61 10 54Z" fill="none" stroke="url(#forge-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M46 45L116 45Q119 45 119 48L46 48.5Z" fill="url(#forge-face)"></path>
        <path d="M48 49Q30 51 16 55" stroke="oklch(0.75 0.17 55)" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.5" filter="url(#forge-s)"></path>
        <path class="bar" d="M28 42.4Q34 39.2 48 39.4L126 39.6L126 45L48 45Q34 45.4 28 43.8Z" fill="url(#forge-hot)"></path>
        <ellipse class="hotspot" cx="44" cy="42.5" rx="9" ry="4" fill="oklch(0.98 0.07 95)" opacity="0.75" filter="url(#forge-s)"></ellipse>
      </g>
      <g class="sparks"><path class="spark" d="M38.01 42.17L30.03 41.72" data-dx="-9.98" data-dy="3.44" stroke="oklch(0.9 0.15 78)" stroke-width="1.6" stroke-linecap="round" fill="none"></path><path class="spark" d="M35.44 40.28L21.17 36.57" data-dx="-9.51" data-dy="1.53" stroke="oklch(0.9 0.15 78)" stroke-width="2.2" stroke-linecap="round" fill="none"></path><path class="spark" d="M34.05 37.13L24.1 31.76" data-dx="-8.29" data-dy="-0.47" stroke="oklch(0.9 0.15 78)" stroke-width="1.6" stroke-linecap="round" fill="none"></path><path class="spark" d="M40.31 38.72L34.77 33.04" data-dx="-6.16" data-dy="-2.3" stroke="oklch(0.9 0.15 78)" stroke-width="2.2" stroke-linecap="round" fill="none"></path><path class="spark" d="M49.54 36.83L59.39 26.74" data-dx="6.16" data-dy="-2.3" stroke="oklch(0.9 0.15 78)" stroke-width="1.6" stroke-linecap="round" fill="none"></path><path class="spark" d="M53.95 37.13L64.73 31.32" data-dx="8.29" data-dy="-0.47" stroke="oklch(0.9 0.15 78)" stroke-width="2.2" stroke-linecap="round" fill="none"></path><path class="spark" d="M49.71 41.02L59.22 38.54" data-dx="9.51" data-dy="1.53" stroke="oklch(0.9 0.15 78)" stroke-width="1.6" stroke-linecap="round" fill="none"></path><path class="spark" d="M52.95 41.75L69.86 40.33" data-dx="9.95" data-dy="3.16" stroke="oklch(0.9 0.15 78)" stroke-width="2.2" stroke-linecap="round" fill="none"></path><path class="spark" d="M32.18 40.83L18.39 38.89" data-dx="-9.85" data-dy="2.61" stroke="oklch(0.9 0.15 78)" stroke-width="1.6" stroke-linecap="round" fill="none"></path><path class="spark" d="M49.87 41.5L60.63 39.67" data-dx="9.78" data-dy="2.34" stroke="oklch(0.9 0.15 78)" stroke-width="2.2" stroke-linecap="round" fill="none"></path></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'forge');
  // Forge: an anvil with a bar at forging heat, sparks thrown wide (icon spike forge-1, A).
  // Play strikes two blows in rhythm: the anvil jolts, the bar flares, sparks fly. Rest settles it.
  {
    const svg = $('forge').querySelector('svg');
    const anvil = svg.querySelector('.anvil'), sparks = svg.querySelectorAll('.spark'), glow = svg.querySelector('.glow'), spot = svg.querySelector('.hotspot');
    const o = anvil.dataset.o;
    let tl = null;
    const blow = () => gsap.timeline()
      .to(anvil, { y: 1.6, duration: 0.06, ease: 'power3.in' })
      .to(anvil, { y: 0, duration: 0.3, ease: 'elastic.out(1.2, 0.4)' })
      .fromTo(spot, { opacity: 1, scale: 1.5, svgOrigin: o }, { opacity: 0.75, scale: 1, duration: 0.5, ease: 'power2.out' }, 0.05)
      .fromTo(glow, { opacity: 1 }, { opacity: 0.75, duration: 0.6, ease: 'power2.out' }, 0.05)
      .fromTo(sparks, { x: 0, y: 0, opacity: 1 }, { x: (i, s) => +s.dataset.dx, y: (i, s) => +s.dataset.dy, opacity: 0, duration: 0.55, ease: 'power2.out', stagger: { each: 0.008, from: 'random' } }, 0.05);
    toys.forge = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.35 });
        tl.add(blow()).add(blow(), 0.5);
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(anvil, { y: 0, duration: 0.3, ease: 'power2.out' });
        gsap.to(spot, { opacity: 0.75, scale: 1, svgOrigin: o, duration: 0.4 });
        gsap.to(glow, { opacity: 0.75, duration: 0.4 });
        gsap.to(sparks, { x: 0, y: 0, opacity: 1, duration: 0.45, ease: 'power2.inOut' });
      },
    };
  }
  return toys["forge"];
}
