// Menu icon: balloons. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <defs><path id="balloon-shape" d="M87.7 7.9L91.5 2.6A6.8 6.8 0 0 1 102.5 10.4L98.3 16.4Q96.3 19.2 98.6 21.9A45.5 48 0 0 1 45.5 96.8Q42.4 95.2 40.3 98.1L36.5 103.4A6.8 6.8 0 0 1 25.5 95.6L29.7 89.6Q31.7 86.8 29.4 84.1A45.5 48 0 0 1 82.5 9.2Q85.6 10.8 87.7 7.9ZM79.8 42.5L58.2 72.9Q55.3 77 60 78.6A22.5 26 0 0 0 84.8 43Q82.7 38.5 79.8 42.5ZM48.2 63.5L69.8 33.1Q72.7 29 68 27.4A22.5 26 0 0 0 43.2 63Q45.3 67.5 48.2 63.5Z"/></defs>
              <linearGradient id="g-balloon" gradientUnits="userSpaceOnUse" x1="20" y1="6" x2="108" y2="106"><stop offset="0" stop-color="oklch(0.93 0.1 95)"/><stop offset="0.45" stop-color="oklch(0.82 0.15 82)"/><stop offset="0.72" stop-color="oklch(0.68 0.15 60)"/><stop offset="1" stop-color="oklch(0.78 0.14 75)"/></linearGradient>
              <!-- The shape's own edge makes the shade, so it follows the whole letter. -->
              <filter id="balloon-puff" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
                <feComponentTransfer in="SourceAlpha" result="out"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
                <!-- Soft shade on the side away from the light. -->
                <feOffset in="out" dx="-5" dy="-6"/><feGaussianBlur stdDeviation="5"/><feComposite in2="SourceAlpha" operator="in" result="shade-mask"/>
                <feFlood flood-color="oklch(0.36 0.11 42)" flood-opacity="0.9"/><feComposite in2="shade-mask" operator="in" result="shade"/>
                <!-- Soft glow on the side toward the light. -->
                <feOffset in="out" dx="3" dy="4"/><feGaussianBlur stdDeviation="3.5"/><feComposite in2="SourceAlpha" operator="in" result="glow-mask"/>
                <feFlood flood-color="#fff" flood-opacity="0.7"/><feComposite in2="glow-mask" operator="in" result="glow"/>
                <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="glow"/></feMerge>
              </filter>
              <!-- One foil Ø on a curly ribbon. It turns about the ribbon end. -->
              <g id="balloon">
                <path d="M64 103C64 108 70 109 69 113.5C68 118 59 117 60 121.5C61 125.5 67 124.5 66 128" fill="none" stroke="oklch(0.68 0.21 350)" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M59 100.5H69L65.5 105L68.5 108.5H59.5L62.5 105Z" fill="oklch(0.56 0.12 55)"/>
                <use href="#balloon-shape" fill="none" stroke="oklch(0.42 0.1 48)" stroke-width="3" stroke-linejoin="round"/>
                <use href="#balloon-shape" fill="url(#g-balloon)" filter="url(#balloon-puff)"/>
                <g fill="none" stroke="#fff" stroke-linecap="round">
                  <path d="M25.7 48.7A38.5 41 0 0 1 48.3 15.5M56 12.9A38.5 41 0 0 1 62.7 12" stroke-width="4.2" stroke-opacity="0.85"/>
                  <path d="M63.8 49.2L72.5 36.9M87.5 15.7L91 10.8" stroke-width="2.8" stroke-opacity="0.7"/>
                  <path d="M92.3 65.7A30.5 34 0 0 1 73.4 85.3" stroke-width="2.4" stroke-opacity="0.28"/>
                </g>
              </g>
            `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'balloons');
  // Balloon letters: the Ø leans away from the pointer, then bobs back.
  // It turns about its ribbon end; the lean fades with distance.
  // The lean is zero at the middle and peaks to either side.
  const balloon = $('balloon');
  const balloonLean = p => {
    const u = (p[0] - 64) / 34, k = Math.exp(-u * u / 2);
    gsap.to(balloon, { rotation: (-11 * u * k) / 0.6065, y: -5 * k, svgOrigin: '66 128', duration: 0.5, ease: 'power2.out', overwrite: true });
  };
  toys.balloons = {
    enter: p => balloonLean(p || [34, 60]),
    move: p => p && balloonLean(p),
    leave: () => gsap.to(balloon, { rotation: 0, y: 0, svgOrigin: '66 128', duration: 1.4, ease: 'elastic.out(1, 0.3)', overwrite: true }),
  };
  return toys["balloons"];
}
