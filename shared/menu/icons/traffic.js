// Menu icon: traffic. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -4.16 130.33 130.33"};

export const markup = `<defs><linearGradient id="traffic-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="traffic-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="traffic-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"></feGaussianBlur></filter><filter id="traffic-r" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2"></feGaussianBlur></filter><filter id="traffic-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter>
          <linearGradient id="traffic-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.025 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.27 0.025 262); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="traffic-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.24 0.025 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.15 0.02 262); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="traffic-grass" cx="0.38" cy="0.3" r="0.75"><stop offset="0" style="stop-color: oklch(0.56 0.12 140); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.36 0.09 148); stop-opacity: 1"></stop></radialGradient></defs>
        <ellipse cx="64" cy="66" rx="54" ry="34" fill="oklch(0.55 0.1 250)" opacity="0.18" filter="url(#traffic-h)"></ellipse>
        <path d="M8 67a56 32.48 0 1 0 112 0a56 32.48 0 1 0 -112 0Z" fill="oklch(0.05 0.01 260)" opacity="0.45" filter="url(#traffic-b)" transform="translate(0 3)"></path>
        <path d="M8 58v9a56 32.48 0 0 0 112 0v-9Z" fill="url(#traffic-side)"></path>
        <path d="M8 58a56 32.48 0 1 0 112 0a56 32.48 0 1 0 -112 0Z" fill="url(#traffic-top)"></path>
        <path d="M13.5 58a50.5 29.29 0 1 0 101 0a50.5 29.29 0 1 0 -101 0ZM30.5 58a33.5 19.43 0 1 0 67 0a33.5 19.43 0 1 0 -67 0Z" fill="none" stroke="oklch(0.92 0.01 250)" stroke-width="2" opacity="0.6"></path>
        <path d="M36 58a28 16.24 0 1 0 56 0a28 16.24 0 1 0 -56 0Z" fill="url(#traffic-grass)"></path>
        <path d="M37 56.8a27 15.66 0 1 0 54 0a27 15.66 0 1 0 -54 0Z" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="2"></path>
        <path d="M8 58a56 32.48 0 1 0 112 0a56 32.48 0 1 0 -112 0Z" fill="url(#traffic-lit)" opacity="0.55"></path>
        <path d="M8 58a56 32.48 0 1 0 112 0a56 32.48 0 1 0 -112 0Z" fill="none" stroke="url(#traffic-rim)" stroke-width="2"></path>
        <ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0.52" cx="25.17" cy="48.72"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0.85" cx="22.48" cy="61.68"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0.85" cx="29.86" cy="72.19"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0.85" cx="44.63" cy="79.62"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0" cx="68.96" cy="82.19"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0" cx="105.83" cy="55.81"></ellipse><ellipse class="bglow" rx="11" ry="8.25" fill="oklch(0.62 0.25 27)" filter="url(#traffic-r)" opacity="0" cx="59.85" cy="33.76"></ellipse>
        <g class="car" transform="translate(22.61 53.86) scale(1.3 0.75) rotate(99.79)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.95 0.01 250)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="0.77"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(24.87 66.85) scale(1.3 0.75) rotate(68.71)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.62 0.2 27)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="1"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(36.02 76.17) scale(1.3 0.75) rotate(41.78)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.56 0.15 258)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="1"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(53.23 81.55) scale(1.3 0.75) rotate(14.85)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.86 0.15 92)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="1"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(77.94 80.98) scale(1.3 0.75) rotate(-19.38)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.78 0.012 250)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="0.4"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(104 50.57) scale(1.3 0.75) rotate(-107.76)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.66 0.11 196)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="0.4"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g><g class="car" transform="translate(50.83 34.87) scale(1.3 0.75) rotate(161.72)">
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.13 0.02 260)" transform="translate(0.5 1.3)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="oklch(0.72 0.16 55)"></rect>
      <rect x="0.6" y="-3" width="2.4" height="6" rx="1" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-4.7" y="-2.8" width="1.7" height="5.6" rx="0.8" fill="oklch(0.22 0.035 255)"></rect>
      <rect x="-6.6" y="-3.9" width="13.2" height="7.8" rx="2.7" fill="url(#traffic-lit)" opacity="0.75"></rect>
      <rect x="5" y="-3.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect><rect x="5" y="1.4" width="1.5" height="2" rx="0.7" fill="#fff"></rect>
      <g class="tail" opacity="0.4"><rect x="-7" y="-3.4" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect><rect x="-7" y="1.2" width="1.7" height="2.2" rx="0.7" fill="oklch(0.66 0.24 27)"></rect></g>
    </g>`;

export function draw(svg) {
  const { gsap, TAU, ring, $, toys } = context(svg, 'traffic');
  // Traffic wave: a ring road with a jam of cars, brake lights lit (icon spike traffic-1, A).
  // Play drives the cars and the jam slides backward. Rest eases the cars to a stop.
  {
    const svg = $('traffic').querySelector('svg');
    const cars = [...svg.querySelectorAll('.car')], glows = [...svg.querySelectorAll('.bglow')];
    const TAU = Math.PI * 2, r2 = n => +n.toFixed(2);
    // The queue model of the spike: a stopped car leaves a reaction time after its gap opens.
    const CAR = 0.4, GMIN = 0.06, GSTART = 0.16, GFREE = 0.55, W0 = 0.9, REACT = 1.0, JAM0 = 2.3;
    const gap = (cs, i) => ((cs[(i + 1) % cs.length].p - cs[i].p) % TAU + TAU) % TAU - CAR;
    const step = (cs, dt) => {
      cs.forEach((c, i) => {
        const g = gap(cs, i);
        if (c.stop) { c.v = 0; if (g > GSTART) c.wait += dt; if (c.wait > REACT) c.stop = false; return; }
        const want = W0 * Math.min(1, Math.max(0, (g - GMIN) / (GFREE - GMIN)));
        c.v = want < c.v ? want : c.v + (want - c.v) * Math.min(1, dt * 5);
        if (g <= GMIN + 0.01) { c.stop = true; c.wait = 0; c.v = 0; }
      });
      cs.forEach(c => { c.p = (c.p + c.v * dt) % TAU; });
    };
    // The rest state, as the spike makes it: one car stops and the jam forms.
    const cs = cars.map((_, i) => ({ p: (i * TAU) / cars.length, v: W0, stop: i === 0, wait: i === 0 ? -1.5 : 0 }));
    for (let t = 0; t < 41; t += 1 / 60) step(cs, 1 / 60);
    const jam = cs.filter(c => c.stop);
    const turn = JAM0 - Math.atan2(jam.reduce((k, c) => k + Math.sin(-c.p), 0), jam.reduce((k, c) => k + Math.cos(-c.p), 0));
    // The ring's centre, tilt, lane radius and car scale, as in the spike's A.
    const CX = 64, CY = 58, K = 0.58, R = 42, S = 1.3;
    const paint = () => cs.forEach((c, i) => {
      const phi = -c.p + turn, x = CX + R * Math.cos(phi), y = CY + R * Math.sin(phi) * K;
      const head = Math.atan2(-Math.cos(phi), Math.sin(phi)) * 180 / Math.PI;
      const lamp = c.stop ? 1 : Math.max(0, 1 - c.v / (0.45 * W0));
      cars[i].setAttribute('transform', `translate(${r2(x)} ${r2(y)}) scale(${S} ${r2(S * K)}) rotate(${r2(head)})`);
      cars[i].querySelector('.tail').setAttribute('opacity', r2(0.4 + 0.6 * lamp));
      glows[i].setAttribute('cx', r2(CX + R * Math.cos(phi + 0.22)));
      glows[i].setAttribute('cy', r2(CY + R * Math.sin(phi + 0.22) * K));
      glows[i].setAttribute('opacity', r2(0.85 * lamp));
    });
    const st = { k: 0, to: 0, last: 0 };
    let ticking = false;
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k += (st.to - st.k) * Math.min(1, dt * 4);
      // The clock stops once the cars stand still.
      if (!st.to && st.k < 0.01) { st.k = 0; st.last = 0; gsap.ticker.remove(tick); ticking = false; return; }
      step(cs, dt * 2 * st.k);
      paint();
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.traffic = {
      play() { st.to = 1; go(); return { kill() {} }; },
      rest() { st.to = 0; go(); },
    };
  }
  return toys["traffic"];
}
