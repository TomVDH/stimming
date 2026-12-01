// Menu icon: wires. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"14.26 -1.74 138.47 138.47"};

export const markup = `
              <defs><linearGradient id="wires-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient><radialGradient id="wires-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient><filter id="wires-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>
              <linearGradient id="wires-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.66 0.05 68); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.44 0.05 52); stop-opacity: 1"/></linearGradient><linearGradient id="wires-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.78 0.01 250); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.52 0.012 250); stop-opacity: 1"/></linearGradient><linearGradient id="wires-timber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.76 0.09 72); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.54 0.08 60); stop-opacity: 1"/></linearGradient>
              <linearGradient id="wires-can" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.82 0.008 250); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.56 0.01 250); stop-opacity: 1"/></linearGradient><linearGradient id="wires-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.2 26); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.44 0.16 24); stop-opacity: 1"/></linearGradient><linearGradient id="wires-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.78 0.01 250); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.52 0.012 250); stop-opacity: 1"/></linearGradient></defs>
              <g transform="rotate(9 64 70)">
              <ellipse cx="64" cy="126" rx="22" ry="3.4" fill="oklch(0.05 0.01 275)" opacity="0.55" filter="url(#wires-b)"/>
              <path d="M56 126L58.5 22Q64 17 69.5 22L72 126Z" fill="url(#wires-wood)"/><path d="M56 126L58.5 22Q64 17 69.5 22L72 126Z" fill="url(#wires-lit)"/><path d="M56 126L58.5 22Q64 17 69.5 22L72 126Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/>
              <path d="M60 40V118M66.5 30V122" stroke="oklch(0.36 0.04 50)" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>
              <path d="M34 45H94Q96 45 96 47V52Q96 54 94 54H34Q32 54 32 52V47Q32 45 34 45Z" fill="url(#wires-timber)"/><path d="M34 45H94Q96 45 96 47V52Q96 54 94 54H34Q32 54 32 52V47Q32 45 34 45Z" fill="url(#wires-lit)"/><path d="M34 45H94Q96 45 96 47V52Q96 54 94 54H34Q32 54 32 52V47Q32 45 34 45Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/>
              <path d="M40 54L60 66M88 54L68 66" stroke="oklch(0.6 0.01 250)" stroke-width="3" stroke-linecap="round"/>
              <path d="M28 29H100Q102 29 102 31V35Q102 37 100 37H28Q26 37 26 35V31Q26 29 28 29Z" fill="url(#wires-steel)"/><path d="M28 29H100Q102 29 102 31V35Q102 37 100 37H28Q26 37 26 35V31Q26 29 28 29Z" fill="url(#wires-lit)"/><path d="M28 29H100Q102 29 102 31V35Q102 37 100 37H28Q26 37 26 35V31Q26 29 28 29Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/>
              <path d="M28 27Q33 24 38 27Q33 28.6 28 27ZM28 23Q33 20 38 23Q33 24.6 28 23ZM28 19Q33 16 38 19Q33 20.6 28 19ZM31.2 28V16H34.8V28ZM90 27Q95 24 100 27Q95 28.6 90 27ZM90 23Q95 20 100 23Q95 24.6 90 23ZM90 19Q95 16 100 19Q95 20.6 90 19ZM93.2 28V16H96.8V28ZM59 15Q64 12 69 15Q64 16.6 59 15ZM59 11Q64 8 69 11Q64 12.6 59 11ZM59 7Q64 4 69 7Q64 8.6 59 7ZM62.2 16V4H65.8V16Z" fill="url(#wires-post)"/>
              <path d="M30 68Q30 64 42 64Q54 64 54 68V96Q54 100 42 100Q30 100 30 96Z" fill="url(#wires-can)"/><path d="M30 68Q30 64 42 64Q54 64 54 68V96Q54 100 42 100Q30 100 30 96Z" fill="url(#wires-lit)"/><path d="M30 68Q30 64 42 64Q54 64 54 68V96Q54 100 42 100Q30 100 30 96Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/>
              <path d="M28.5 66Q28.5 61 42 61Q55.5 61 55.5 66Q55.5 69 42 69Q28.5 69 28.5 66Z" fill="url(#wires-can)"/><path d="M28.5 66Q28.5 61 42 61Q55.5 61 55.5 66Q55.5 69 42 69Q28.5 69 28.5 66Z" fill="url(#wires-lit)"/><path d="M28.5 66Q28.5 61 42 61Q55.5 61 55.5 66Q55.5 69 42 69Q28.5 69 28.5 66Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/>
              <path d="M30 95Q30 99 42 99Q54 99 54 95" stroke="oklch(0.2 0.02 275)" stroke-width="2.4" fill="none" opacity="0.5"/>
              <path d="M54 72H58M54 90H58" stroke="oklch(0.58 0.012 250)" stroke-width="4" stroke-linecap="round"/>
              <g id="wires-line">
              <path id="wires-wire" d="M95 17Q114 38 138 40" stroke="oklch(0.24 0.02 275)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
              <g id="wires-pair2">
              <path d="M119.6 35.4L127.1 62.4" stroke="oklch(0.96 0.01 90)" stroke-width="1.4" fill="none"/>
              <g transform="translate(127.1 62.4) rotate(-6)"><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="url(#wires-red)"/><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="url(#wires-lit)"/><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/><path d="M-7 5Q-7 3 -4.5 3H-3.2V28Q-3.2 30.6 -0.4 30.6H4.6Q9.6 30.2 10.2 26.6Q10.6 33.4 4 34.4H-2.6Q-7 34 -7 30Z" fill="oklch(0.96 0.01 90)"/><path d="M-7 5Q-7 3 -4.5 3H-3.2V28Q-3.2 30.6 -0.4 30.6H4.6Q9.6 30.2 10.2 26.6Q10.6 33.4 4 34.4H-2.6Q-7 34 -7 30Z" fill="url(#wires-lit)"/><path d="M-2.6 2.4Q1 0.8 4.8 2.4Q1 4.2 -2.6 2.4Z" fill="oklch(0.2 0.02 275)"/><path d="M6.5 13.5L9.2 15.6M7.3 17.4L10 19.6M7.6 21.4L10 23.4" stroke="oklch(0.96 0.01 90)" stroke-width="1.5" stroke-linecap="round"/></g>
              </g>
              <g id="wires-pair">
              <path d="M119.6 35.4L115.1 50.4" stroke="oklch(0.96 0.01 90)" stroke-width="1.4" fill="none"/>
              <g transform="translate(115.1 50.4) rotate(4)"><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="url(#wires-red)"/><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="url(#wires-lit)"/><path d="M-3.5 2Q1 0 5.5 2L6.5 12Q10 16 10 22Q10 29.5 4 30.5H-3.5Z" fill="none" stroke="url(#wires-rim)" stroke-width="2" stroke-linejoin="round"/><path d="M-7 5Q-7 3 -4.5 3H-3.2V28Q-3.2 30.6 -0.4 30.6H4.6Q9.6 30.2 10.2 26.6Q10.6 33.4 4 34.4H-2.6Q-7 34 -7 30Z" fill="oklch(0.96 0.01 90)"/><path d="M-7 5Q-7 3 -4.5 3H-3.2V28Q-3.2 30.6 -0.4 30.6H4.6Q9.6 30.2 10.2 26.6Q10.6 33.4 4 34.4H-2.6Q-7 34 -7 30Z" fill="url(#wires-lit)"/><path d="M-2.6 2.4Q1 0.8 4.8 2.4Q1 4.2 -2.6 2.4Z" fill="oklch(0.2 0.02 275)"/><path d="M6.5 13.5L9.2 15.6M7.3 17.4L10 19.6M7.6 21.4L10 23.4" stroke="oklch(0.96 0.01 90)" stroke-width="1.5" stroke-linecap="round"/></g>
              </g>
              </g>
              </g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys, loop } = context(svg, 'wires');
  // East Van Alley: the cable bobs and the sneakers swing over it.
  {
    const line = $('wires-line'), wire = $('wires-wire'), p1 = $('wires-pair'), p2 = $('wires-pair2');
    const WIRE = 'M95 17Q114 38 138 40', origin = '119.6 35.4';
    toys.wires = {
      play: () => loop({ repeatDelay: 0.25 })
        .fromTo(line, { y: 0 }, { y: 2.4, duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(wire, { attr: { d: WIRE } }, { attr: { d: 'M95 17Q114 42 138 42' }, duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(p1, { rotation: 0 }, { rotation: -14, svgOrigin: origin, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(p2, { rotation: 0 }, { rotation: 10, svgOrigin: origin, duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0),
      rest() {
        gsap.to(line, { y: 0, duration: 0.5, overwrite: true });
        gsap.to(wire, { attr: { d: WIRE }, duration: 0.5, overwrite: true });
        gsap.to([p1, p2], { rotation: 0, svgOrigin: origin, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: true });
      },
    };
  }
  return toys["wires"];
}
