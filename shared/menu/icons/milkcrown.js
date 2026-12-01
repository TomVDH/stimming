// Menu icon: milkcrown. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 5.04 130.33 130.33"};

export const markup = `<defs><linearGradient id="milkcrown-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="milkcrown-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="milkcrown-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="milkcrown-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2"></feGaussianBlur></filter><filter id="milkcrown-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter>
          <linearGradient id="milkcrown-milk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.004 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.82 0.03 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="milkcrown-wall" x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" style="stop-color: oklch(0.97 0.006 250); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.9 0.02 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.74 0.045 252); stop-opacity: 1"></stop></linearGradient><linearGradient id="milkcrown-inner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.52 0.07 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.84 0.03 250); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="milkcrown-bead" cx="0.35" cy="0.3" r="0.8"><stop offset="0" style="stop-color: oklch(0.99 0.004 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.82 0.03 250); stop-opacity: 1"></stop></radialGradient><radialGradient id="milkcrown-pool" cx="0.45" cy="0.4" r="0.6"><stop offset="0" style="stop-color: oklch(0.95 0.01 250); stop-opacity: 1"></stop><stop offset="0.7" style="stop-color: oklch(0.78 0.04 252); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.08 255); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="64" cy="70" rx="44" ry="30" fill="oklch(0.48 0.14 258)" opacity="0.55" filter="url(#milkcrown-h)"></ellipse>
        <ellipse cx="64" cy="95" rx="56" ry="14" fill="url(#milkcrown-pool)"></ellipse>
        <ellipse cx="64" cy="95" rx="48" ry="11.5" fill="none" stroke="#fff" stroke-width="1.6" opacity="0.4"></ellipse>
        <ellipse cx="64" cy="95" rx="40" ry="9.4" fill="none" stroke="oklch(0.6 0.07 254)" stroke-width="1.6" opacity="0.45"></ellipse>
        <ellipse cx="66" cy="93" rx="34" ry="7" fill="oklch(0.5 0.08 256)" opacity="0.35" filter="url(#milkcrown-b)"></ellipse>
        <g class="crown" data-o="64 90">
        <path d="M24.05 69.05Q24.09 63.32 22.05 58.59Q25.29 63.32 28.85 69.05Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-2.2" cx="22.05" cy="56.72" r="3.13" fill="url(#milkcrown-bead)"></circle><path d="M36.68 64.51Q37.23 59.32 36.19 55.14Q38.29 59.32 40.93 64.51Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-1.31" cx="36.19" cy="53.48" r="2.77" fill="url(#milkcrown-bead)"></circle><path d="M55.92 62.24Q57.17 57.33 57.31 53.41Q58.17 57.33 59.89 62.24Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-0.3" cx="57.31" cy="51.86" r="2.59" fill="url(#milkcrown-bead)"></circle><path d="M76.62 62.86Q78.71 57.87 80.09 53.88Q79.73 57.87 80.67 62.86Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="0.72" cx="80.09" cy="52.3" r="2.64" fill="url(#milkcrown-bead)"></circle><path d="M93.23 66.2Q96.27 60.81 98.88 56.42Q97.38 60.81 97.68 66.2Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="1.71" cx="98.88" cy="54.68" r="2.9" fill="url(#milkcrown-bead)"></circle><path d="M101.3 71.35Q105.18 65.35 108.78 60.35Q106.45 65.35 106.38 71.35Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="2.47" cx="108.78" cy="58.36" r="3.31" fill="url(#milkcrown-bead)"></circle>
        <ellipse cx="64" cy="72" rx="40.3" ry="10.88" fill="url(#milkcrown-inner)"></ellipse>
        <ellipse cx="64" cy="81.9" rx="24.8" ry="6.7" fill="oklch(0.62 0.05 254)" opacity="0.45" filter="url(#milkcrown-b)"></ellipse>
        <path d="M23.7 72L33 90A31 8.37 0 0 0 95 90L104.3 72A40.3 10.88 0 0 1 23.7 72Z" fill="url(#milkcrown-wall)"></path><path d="M23.7 72L33 90A31 8.37 0 0 0 95 90L104.3 72A40.3 10.88 0 0 1 23.7 72Z" fill="url(#milkcrown-lit)"></path><path d="M23.7 72L33 90A31 8.37 0 0 0 95 90L104.3 72A40.3 10.88 0 0 1 23.7 72Z" fill="none" stroke="url(#milkcrown-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M39.01 80.7L43.54 96.03" stroke="#fff" stroke-width="4.96" stroke-linecap="round" opacity="0.55" filter="url(#milkcrown-s)"></path>
        <path d="M23.7 72A40.3 10.88 0 0 0 104.3 72" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="0.95"></path>
        <path d="M98.67 76.95Q102.94 70.28 106.83 64.61Q104.38 70.28 104.43 76.95Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="2.64" cx="106.83" cy="62.36" r="3.75" fill="url(#milkcrown-bead)"></circle><path d="M86.04 81.49Q89.96 74.28 93.08 68.06Q91.54 74.28 92.35 81.49Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="1.94" cx="93.08" cy="65.6" r="4.11" fill="url(#milkcrown-bead)"></circle><path d="M66.8 83.76Q69.66 76.27 71.07 69.79Q71.31 76.27 73.39 83.76Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="0.49" cx="71.07" cy="67.21" r="4.29" fill="url(#milkcrown-bead)"></circle><path d="M46.1 83.14Q47.61 75.73 47.03 69.32Q49.24 75.73 52.61 83.14Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-1.16" cx="47.03" cy="66.77" r="4.24" fill="url(#milkcrown-bead)"></circle><path d="M29.49 79.8Q29.91 72.79 27.85 66.78Q31.43 72.79 35.6 79.8Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-2.35" cx="27.85" cy="64.39" r="3.98" fill="url(#milkcrown-bead)"></circle><path d="M21.42 74.65Q21.34 68.25 18.83 62.85Q22.71 68.25 26.9 74.65Z" fill="url(#milkcrown-milk)"></path><circle class="bead" data-dx="-2.67" cx="18.83" cy="60.71" r="3.57" fill="url(#milkcrown-bead)"></circle>
      </g>
      <g class="drop"><ellipse cx="64" cy="36.68" rx="5.27" ry="5.59" fill="url(#milkcrown-bead)"></ellipse><ellipse cx="64" cy="36.68" rx="5.27" ry="5.59" fill="url(#milkcrown-lit)"></ellipse></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'milkcrown');
  // Milk crown: a crown on its pool of milk, the next drop above (icon spike milkcrown-1, A).
  // Play drops the drop: the crown sinks, springs up and throws its beads. Rest settles it back.
  {
    const svg = $('milkcrown').querySelector('svg');
    const crown = svg.querySelector('.crown'), beads = svg.querySelectorAll('.bead'), drop = svg.querySelector('.drop');
    const o = crown.dataset.o;
    let tl = null;
    toys.milkcrown = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline();
        tl.to(crown, { scaleY: 0.35, svgOrigin: o, duration: 0.18, ease: 'power2.in' })
          .to(beads, { opacity: 0, duration: 0.1 }, '<')
          .to(drop, { y: 47.92, duration: 0.24, ease: 'power2.in' }, '<')
          .set(drop, { opacity: 0, y: -24 })
          .set(beads, { opacity: 1, y: 0, x: 0 })
          .to(crown, { scaleY: 1.1, svgOrigin: o, duration: 0.34, ease: 'back.out(2.2)' })
          .to(beads, { y: -9, x: (i, b) => +b.dataset.dx, duration: 0.5, ease: 'power2.out', stagger: { each: 0.012, from: 'random' } }, '<0.12')
          .to(crown, { scaleY: 1, svgOrigin: o, duration: 0.5, ease: 'sine.inOut' }, '<0.2')
          .to(drop, { opacity: 1, y: 0, duration: 0.7, ease: 'power1.in' }, '<0.3');
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(drop, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
        gsap.to(crown, { scaleY: 1, svgOrigin: o, duration: 0.4, ease: 'power2.out' });
        gsap.to(beads, { y: 0, x: 0, opacity: 1, duration: 0.5, ease: 'power2.inOut' });
      },
    };
  }
  return toys["milkcrown"];
}
