// Menu icon: musicbox. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="22" y="34" width="52" height="60" rx="10" fill="oklch(0.26 0.02 275)"/>
                <g clip-path="url(#mb-clip)">
                  <g id="mb-pins" fill="oklch(0.86 0.13 200)">
                    <circle cx="30" cy="24" r="2.2"/>
                    <circle cx="43" cy="30" r="2.2"/>
                    <circle cx="56" cy="36" r="2.2"/>
                    <circle cx="31" cy="42" r="2.2"/>
                    <circle cx="44" cy="48" r="2.2"/>
                    <circle cx="57" cy="54" r="2.2"/>
                    <circle cx="32" cy="60" r="2.2"/>
                    <circle cx="45" cy="66" r="2.2"/>
                    <circle cx="58" cy="72" r="2.2"/>
                    <circle cx="33" cy="78" r="2.2"/>
                    <circle cx="46" cy="84" r="2.2"/>
                    <circle cx="59" cy="90" r="2.2"/>
                    <circle cx="34" cy="96" r="2.2"/>
                    <circle cx="47" cy="102" r="2.2"/>
                  </g>
                </g>
                <rect x="22" y="34" width="52" height="60" rx="10" fill="url(#lit)"/>
                <g id="mb-teeth">
                  <rect x="82" y="44" width="2.6" height="40" rx="1.3" fill="oklch(0.76 0.16 25)"/>
                  <rect x="86" y="46" width="2.6" height="37" rx="1.3" fill="oklch(0.76 0.16 60)"/>
                  <rect x="90" y="48" width="2.6" height="34" rx="1.3" fill="oklch(0.76 0.16 100)"/>
                  <rect x="94" y="50" width="2.6" height="31" rx="1.3" fill="oklch(0.76 0.16 150)"/>
                  <rect x="98" y="52" width="2.6" height="28" rx="1.3" fill="oklch(0.76 0.16 200)"/>
                  <rect x="102" y="54" width="2.6" height="25" rx="1.3" fill="oklch(0.76 0.16 260)"/>
                  <rect x="106" y="56" width="2.6" height="22" rx="1.3" fill="oklch(0.76 0.16 320)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, ring, $, toys, loop } = context(svg, 'musicbox');
  // The drum turns one pin row per beat and the teeth ring.
  const mbPins = $('mb-pins'), mbTeeth = [...$('mb-teeth').children];
  toys.musicbox = {
    play: () => loop()
      .fromTo(mbPins, { y: 0 }, { y: -12, duration: 1, ease: 'none' })
      .fromTo(mbTeeth, { rotation: 0, svgOrigin: '94 86' }, { rotation: 4, svgOrigin: '94 86', duration: 0.08, yoyo: true, repeat: 1, stagger: { each: 0.13, from: 'random' } }, 0),
    rest: () => gsap.to(mbPins, { y: 0, duration: 0.3, overwrite: true }),
  };
  return toys["musicbox"];
}
