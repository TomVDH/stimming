// Menu icon: fire. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <!-- One bold flame; it leans from its base on hover. -->
              <g id="fire-flame">
                <path id="fire-outer" fill="url(#g-fire)"/>
                <path id="fire-lit" fill="url(#lit)" fill-opacity="0.55"/>
                <path id="fire-inner" fill="url(#g-fire-core)"/>
                <path id="fire-rim" fill="none" stroke="url(#rim)" stroke-width="2"/>
              </g>
            `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'fire');
  // One flame: a pose moves the main tip and the side tongue; the base stays put.
  const fireFlame = $('fire-flame'), fireInner = $('fire-inner');
  const fireBody = ['fire-outer', 'fire-lit', 'fire-rim'].map(id => $(id));
  const fireFlameOf = ([tx, ty, lx, ly]) => `M${tx} ${ty}C${tx + 6} ${ty + 24} 94 44 97 70C100 94 84 116 64 116C44 116 29 101 30 80C31 63 ${lx - 5} ${ly + 12} ${lx} ${ly}C${lx + 1} ${ly + 13} 50 66 57 69C52 48 ${tx - 9} ${ty + 22} ${tx} ${ty}Z`;
  const fireCore = ([tx, ty]) => `M${tx} ${ty}C${tx + 6} ${ty + 15} 79 84 78 97C77 105 72 110 64 110C56 110 51 105 51 97C51 86 ${tx - 4} ${ty + 17} ${tx} ${ty}Z`;
  const firePoses = [[[64, 6, 45, 44], [64, 60]], [[57, 11, 41, 50], [61, 64]], [[71, 9, 48, 40], [67, 61]], [[60, 4, 43, 46], [63, 59]]]
    .map(([o, c]) => [fireFlameOf(o), fireCore(c)]);
  const firePose = (k, duration, ease) => [[fireBody, { morphSVG: firePoses[k][0], duration, ease }], [fireInner, { morphSVG: firePoses[k][1], duration, ease }]];
  fireBody.forEach(p => p.setAttribute('d', firePoses[0][0]));
  fireInner.setAttribute('d', firePoses[0][1]);
  toys.fire = {
    // The flame flickers, leans and settles, then rests before the next gust.
    play() {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
      [1, 2, 3, 1, 0].forEach((k, i) => firePose(k, 0.16, 'steps(2)').forEach(([t, v]) => tl.to(t, v, i * 0.16)));
      tl.to(fireFlame, { skewX: -9, duration: 0.4, ease: 'sine.out', transformOrigin: '50% 100%' }, 0)
        .to(fireFlame, { skewX: 0, duration: 0.5, ease: 'back.out(2.4)', transformOrigin: '50% 100%' }, 0.5);
      return tl;
    },
    rest() {
      firePose(0, 0.3, 'power2.out').forEach(([t, v]) => gsap.to(t, v));
      gsap.to(fireFlame, { skewX: 0, duration: 0.3, transformOrigin: '50% 100%' });
    },
  };
  return toys["fire"];
}
