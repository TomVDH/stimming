// Menu icon: jellyfish. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"6.98 7.98 114.04 114.04"};

export const markup = `<defs><linearGradient id="jellyfish-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="jellyfish-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="jellyfish-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter><filter id="jellyfish-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><linearGradient id="jellyfish-bell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.96 0.03 230); stop-opacity: 0.95"></stop><stop offset="0.55" style="stop-color: oklch(0.83 0.08 240); stop-opacity: 0.9"></stop><stop offset="1" style="stop-color: oklch(0.64 0.12 252); stop-opacity: 0.88"></stop></linearGradient><linearGradient id="jellyfish-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.92 0.05 235); stop-opacity: 0.95"></stop><stop offset="1" style="stop-color: oklch(0.72 0.11 250); stop-opacity: 0.55"></stop></linearGradient></defs>
        <ellipse class="halo" cx="64" cy="58" rx="46" ry="44" fill="oklch(0.6 0.16 250)" opacity="0.35" filter="url(#jellyfish-h)"></ellipse>
        
        <g class="jel">
          <g class="arms"><path d="M53.43 56.91L52.32 60.12L54.5 64.11L54.38 67.56L53.07 70.71L55.12 74.68L56.23 78.42L53.64 81.27L52.84 84.55L53.46 88.18L50.52 90.95L47.7 93.75L48.36 97.38L47.23 100.58L43.97 103.28L47.53 104.13L51.8 101.68L53.69 98.65L53.28 95.08L55.79 92.21L58.04 89.27L56.75 85.49L57.32 82.15L60.38 79.41L60.47 75.96L60.03 72.38L62.84 69.58L63.82 66.34L61.57 62.33L61.76 58.9Z" fill="url(#jellyfish-arm)"></path><path d="M55.17 59.47L57.08 63.36L57.19 67.1L55.07 70.68L56 74.48L56.91 78.29L54.06 81.81L52.85 85.45L54.48 89.31L53.46 92.97L52.11 96.6L54.73 100.54L56.33 104.4L54.97 108.03L56.23 111.86L58.75 112.06L58.06 108.27L60.48 104.72L60.18 100.96L58.71 97.11L60.66 93.52L61.54 89.85L59.15 85.93L59.39 82.22L61.58 78.65L60.77 74.85L60.9 71.12L64.8 67.69L66.63 64.09L66.19 60.32Z" fill="url(#jellyfish-arm)"></path><path d="M62.55 60.48L65.4 63.73L64.71 67.46L66.07 70.91L68.54 74.21L67.31 78.02L66.57 81.77L69.34 85.02L70.08 88.56L68.95 92.36L71.1 95.7L73.01 99.07L71.09 102.98L70.69 106.68L72.48 110.07L76.02 109.58L73.78 106.25L74.03 102.57L76.37 98.6L75.49 95.09L74.76 91.55L77.26 87.56L77.38 83.9L74.68 80.63L74.72 76.99L74.84 73.33L71.42 70.17L69.82 66.75L71.3 62.9L70.16 59.42Z" fill="url(#jellyfish-arm)"></path><path d="M68.66 58.41L66.27 62.48L65.87 65.95L67.63 68.77L66.59 72.44L66 75.97L69.24 78.34L71.03 81.15L70.56 84.65L73.06 87.24L76.01 89.71L75.46 93.22L76.31 96.32L80.02 98.55L81.18 101.55L85.66 100.2L84.62 97.16L80.58 95.03L79.16 92.1L79.24 88.73L76.29 86.27L74.43 83.48L76.13 79.61L75.8 76.36L73.79 73.61L74.95 69.91L75.71 66.33L72.98 63.8L72.21 60.68L73.82 56.84Z" fill="url(#jellyfish-arm)"></path></g>
          <g class="bell">
            <path d="M22 54.44C22 30 40.9 20 64 20C87.1 20 106 30 106 54.44A42 10.92 0 0 1 22 54.44Z" fill="url(#jellyfish-bell)"></path><path d="M22 54.44C22 30 40.9 20 64 20C87.1 20 106 30 106 54.44A42 10.92 0 0 1 22 54.44Z" fill="url(#jellyfish-lit)"></path><path d="M22 54.44C22 30 40.9 20 64 20C87.1 20 106 30 106 54.44A42 10.92 0 0 1 22 54.44Z" fill="none" stroke="url(#jellyfish-rim)" stroke-width="2" stroke-linejoin="round"></path>
            <path d="M23 54.44A41 9.92 0 0 0 105 54.44" fill="none" stroke="#fff" stroke-width="2" opacity="0.55"></path>
            <ellipse cx="80" cy="36" rx="6.6" ry="3.5" fill="none" stroke="oklch(0.8 0.08 292)" stroke-width="3" opacity="0.9"></ellipse><ellipse cx="64" cy="43.5" rx="7" ry="4" fill="none" stroke="oklch(0.8 0.08 292)" stroke-width="3" opacity="0.9"></ellipse><ellipse cx="48" cy="36" rx="6.6" ry="3.5" fill="none" stroke="oklch(0.8 0.08 292)" stroke-width="3" opacity="0.9"></ellipse><ellipse cx="64" cy="28.5" rx="6.2" ry="3" fill="none" stroke="oklch(0.8 0.08 292)" stroke-width="3" opacity="0.9"></ellipse>
          </g>
          <g class="fringe"><path d="M23.8 55.58q-3.99 4 -3.98 8M26.13 57.78q-3.87 5.98 -3.81 11.96M30.67 59.79q-3.65 3.59 -3.47 7.17M37.14 61.49q-3.33 3.38 -2.99 6.76M45.18 62.78q-2.93 3.75 -2.39 7.49M54.31 63.59q-2.48 2.79 -1.72 5.58M64 63.86q-2 5.39 -1 10.78M73.69 63.59q-1.52 5.09 -0.28 10.18M82.82 62.78q-1.07 3.2 0.39 6.4M90.86 61.49q-0.67 4.09 0.99 8.18M97.33 59.79q-0.35 2.74 1.47 5.47M101.87 57.78q-0.13 3.71 1.81 7.42M104.2 55.58q-0.01 5.88 1.98 11.76" fill="none" stroke="oklch(0.9 0.05 235)" stroke-width="2.6" stroke-linecap="round" opacity="0.8"></path></g>
        </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'jellyfish');
  // Jellyfish tank: a moon jelly in a blue glow (icon spike jellyfish-1, A).
  // Play makes it pulse and rise. Rest finishes the stroke and lets it sink.
  {
    const svg = $('jellyfish').querySelector('svg');
    const q = c => svg.querySelector(c);
    const jel = q('.jel'), bell = q('.bell'), fr = q('.fringe'), arms = q('.arms'), halo = q('.halo');
    const r2 = n => +n.toFixed(2);
    // The stroke: a quick close, then a slow open.
    const stroke = p => p < 0.3 ? Math.sin(p / 0.3 * Math.PI / 2) : 1 - (1 - Math.pow(1 - (p - 0.3) / 0.7, 2));
    const st = { live: false, ph: 0, lift: 0, last: 0 };
    let ticking = false;
    const paint = time => {
      const k = stroke(st.ph % 1), sx = 1 - 0.13 * k, sy = 1 + 0.12 * k, dy = 4.13 * k;
      jel.setAttribute('transform', `translate(0 ${r2(-st.lift)})`);
      bell.setAttribute('transform', `translate(64 20) scale(${r2(sx)} ${r2(sy)}) translate(-64 -20)`);
      fr.setAttribute('transform', `translate(0 ${r2(dy)}) translate(64 0) scale(${r2(sx)} 1) translate(-64 0)`);
      // The arms sway once the jelly has lifted.
      const sw = Math.sin(time * 2.4) * 3 * Math.min(1, st.lift / 4);
      arms.setAttribute('transform', `translate(0 ${r2(dy * 0.6)}) translate(64 60) skewX(${r2(sw)}) scale(1 ${r2(1 - 0.07 * k)}) translate(-64 -60)`);
      halo.setAttribute('opacity', r2(0.35 + 0.2 * k));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      const p = st.ph % 1;
      // At rest the bell finishes its stroke, then stays open.
      if (st.live || p > 0.001) st.ph = st.live || p + dt / 1.05 < 1 ? st.ph + dt / 1.05 : Math.ceil(st.ph);
      st.lift = st.live ? Math.min(7, st.lift + stroke(st.ph % 1) * dt * 9) : Math.max(0, st.lift - dt * 6);
      paint(time);
      // The clock stops once the jelly is open and down.
      if (!st.live && st.ph % 1 === 0 && st.lift <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.jellyfish = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["jellyfish"];
}
