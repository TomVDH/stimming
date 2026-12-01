// Menu icon: windfarm. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.3 0.05 255)"/>
                <rect x="16" y="70" width="92" height="22" fill="oklch(0.38 0.04 250)"/>
                <rect x="16" y="92" width="92" height="16" fill="oklch(0.2 0.04 255)"/>
                <path d="M92 92V66M80 92V60M70 92V56" stroke="oklch(0.5 0.03 250)" stroke-width="1.6"/>
                <path d="M48 96V44" stroke="oklch(0.12 0.02 260)" stroke-width="3.2"/>
                <g id="windfarm-rotor" stroke="oklch(0.12 0.02 260)" stroke-width="2.6" stroke-linecap="square">
                  <path d="M48 44V18M48 44L70.5 57M48 44L25.5 57"/>
                </g>
                <circle id="windfarm-light" cx="48" cy="40" r="2.4" fill="oklch(0.62 0.23 25)"/>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'windfarm');
  // The near rotor turns and its red lamp flashes.
  const wfRotor = $('windfarm-rotor'), wfLight = $('windfarm-light');
  toys.windfarm = {
    play: () => loop({ repeatDelay: 0 })
      .fromTo(wfRotor, { rotation: 0, svgOrigin: '48 44' }, { rotation: 120, svgOrigin: '48 44', duration: 1.2, ease: 'none' })
      .fromTo(wfLight, { opacity: 1 }, { opacity: 0.15, duration: 0.6, ease: 'steps(1)' }, 0),
    rest() {
      gsap.to(wfRotor, { rotation: 0, svgOrigin: '48 44', duration: 0.4, overwrite: true });
      gsap.to(wfLight, { opacity: 1, duration: 0.3, overwrite: true });
    },
  };
  return toys["windfarm"];
}
