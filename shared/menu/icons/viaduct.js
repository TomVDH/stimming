// Menu icon: viaduct. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <circle cx="64" cy="64" r="46" fill="url(#g-dusk)"/>
                <path d="M22 74H114V110H22ZM28 110V88A11.5 11.5 0 0 1 51 88V110ZM57 110V88A11.5 11.5 0 0 1 80 88V110ZM86 110V88A11 11 0 0 1 108 88V110Z" fill="oklch(0.12 0.02 265)" fill-rule="evenodd"/>
                <path d="M18 70H110V106H18ZM24 106V84A11.5 11.5 0 0 1 47 84V106ZM53 106V84A11.5 11.5 0 0 1 76 84V106ZM82 106V84A11 11 0 0 1 104 84V106Z" fill="url(#g-stone)" fill-rule="evenodd"/>
                <g id="viaduct-train">
                  <rect x="30" y="58" width="40" height="12" fill="oklch(0.42 0.13 28)"/>
                  <rect x="33" y="61" width="34" height="3.5" fill="oklch(0.86 0.13 75)"/>
                </g>
                <g id="viaduct-snow" fill="oklch(0.97 0.006 250)"></g>
              `;

export function draw(svg) {
  const { gsap, el, $, toys, loop } = context(svg, 'viaduct');
  // A lit train crosses the viaduct while snow falls.
  const vTrain = $('viaduct-train');
  const vSnow = Array.from({ length: 10 }, (_, k) => el('circle', {
    cx: (30 + ((k * 41) % 70)).toFixed(1), cy: (26 + ((k * 17) % 30)).toFixed(1), r: k % 3 ? 1.3 : 2,
  }, $('viaduct-snow')));
  toys.viaduct = {
    play: () => loop()
      .fromTo(vTrain, { x: -14 }, { x: 34, duration: 2.6, ease: 'none' })
      .fromTo(vSnow, { y: -8, opacity: 0 }, { y: 16, x: 'random(-4, 4)', opacity: 1, duration: 2.6, ease: 'sine.in', stagger: 0.1 }, 0),
    rest() {
      gsap.to(vTrain, { x: 0, duration: 0.3, overwrite: true });
      gsap.to(vSnow, { y: 0, x: 0, opacity: 1, duration: 0.3, overwrite: true });
    },
  };
  return toys["viaduct"];
}
