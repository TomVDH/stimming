// Menu icon: gasgiant. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-6.65 -4.65 137.31 137.31"};

export const markup = `<defs><linearGradient id="gasgiant-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="gasgiant-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="gasgiant-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="gasgiant-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter>
    <linearGradient id="gasgiant-zone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.93 0.04 165); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.78 0.06 185); stop-opacity: 1"></stop></linearGradient><linearGradient id="gasgiant-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.66 0.17 320); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.45 0.16 295); stop-opacity: 1"></stop></linearGradient><linearGradient id="gasgiant-ring" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" style="stop-color: oklch(0.92 0.025 290); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.8 0.035 280); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.62 0.05 275); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="gasgiant-night" cx="0.3" cy="0.28" r="0.8"><stop offset="0" style="stop-color: oklch(0.2 0.03 270); stop-opacity: 0"></stop><stop offset="0.55" style="stop-color: oklch(0.16 0.03 270); stop-opacity: 0.15"></stop><stop offset="1" style="stop-color: oklch(0.12 0.03 270); stop-opacity: 0.85"></stop></radialGradient><radialGradient id="gasgiant-flash" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.04 240); stop-opacity: 1"></stop><stop offset="0.4" style="stop-color: oklch(0.8 0.1 245); stop-opacity: 0.55"></stop><stop offset="1" style="stop-color: oklch(0.6 0.12 250); stop-opacity: 0"></stop></radialGradient>
          <clipPath id="gasgiant-disc"><circle cx="0" cy="0" r="38"></circle></clipPath>
          <clipPath id="gasgiant-back"><rect x="-70" y="-30" width="140" height="30"></rect></clipPath>
          <clipPath id="gasgiant-front"><rect x="-70" y="0" width="140" height="30"></rect></clipPath></defs>
        <ellipse cx="64" cy="108" rx="44" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#gasgiant-b)"></ellipse>
        <g transform="translate(62 64) rotate(-20)">
          <path d="M-62 0A62 15.5 0 1 0 62 0A62 15.5 0 1 0 -62 0ZM-45 0A45 10.5 0 1 1 45 0A45 10.5 0 1 1 -45 0Z" fill="url(#gasgiant-ring)" fill-rule="evenodd" clip-path="url(#gasgiant-back)" opacity="0.8"></path>
          <g clip-path="url(#gasgiant-disc)">
            <circle r="38" fill="url(#gasgiant-zone)"></circle>
            <g class="bands"><path data-y="-31 -25" fill="oklch(0.64 0.11 160)" d="M-80 -31.82L-76 -32.22L-72 -32.4L-68 -32.3L-64 -31.96L-60 -31.44L-56 -30.83L-52 -30.25L-48 -29.82L-44 -29.61L-40 -29.67L-36 -29.98L-32 -30.48L-28 -31.09L-24 -31.67L-20 -32.13L-16 -32.38L-12 -32.36L-8 -32.08L-4 -31.6L0 -31L4 -30.4L8 -29.92L12 -29.64L16 -29.62L20 -29.87L24 -30.33L28 -30.91L32 -31.52L36 -32.02L40 -32.33L44 -32.39L48 -32.18L52 -31.75L56 -31.17L60 -30.56L64 -30.04L68 -29.7L72 -29.6L76 -29.78L80 -30.18L80 -25.63L76 -26.17L72 -26.4L68 -26.26L64 -25.78L60 -25.11L56 -24.4L52 -23.85L48 -23.61L44 -23.73L40 -24.19L36 -24.86L32 -25.57L28 -26.13L24 -26.39L20 -26.28L16 -25.83L12 -25.17L8 -24.45L4 -23.88L0 -23.61L-4 -23.71L-8 -24.14L-12 -24.8L-16 -25.52L-20 -26.1L-24 -26.38L-28 -26.31L-32 -25.88L-36 -25.23L-40 -24.51L-44 -23.92L-48 -23.62L-52 -23.68L-56 -24.09L-60 -24.74L-64 -25.46L-68 -26.06L-72 -26.37L-76 -26.33L-80 -25.93Z"></path><path data-y="-17 -8" fill="oklch(0.55 0.09 205)" d="M-80 -18.4L-76 -18.23L-72 -17.83L-68 -17.27L-64 -16.66L-60 -16.12L-56 -15.74L-52 -15.6L-48 -15.73L-44 -16.1L-40 -16.64L-36 -17.25L-32 -17.82L-28 -18.22L-24 -18.4L-20 -18.3L-16 -17.96L-12 -17.44L-8 -16.83L-4 -16.26L0 -15.82L4 -15.61L8 -15.67L12 -15.97L16 -16.48L20 -17.08L24 -17.67L28 -18.13L32 -18.37L36 -18.36L40 -18.08L44 -17.6L48 -17L52 -16.41L56 -15.92L60 -15.64L64 -15.62L68 -15.87L72 -16.32L76 -16.91L80 -17.51L80 -7.29L76 -7.98L72 -8.68L68 -9.2L64 -9.4L60 -9.23L56 -8.74L52 -8.05L48 -7.35L44 -6.82L40 -6.6L36 -6.75L32 -7.24L28 -7.92L24 -8.63L20 -9.17L16 -9.4L12 -9.26L8 -8.79L4 -8.11L0 -7.4L-4 -6.85L-8 -6.61L-12 -6.73L-16 -7.19L-20 -7.86L-24 -8.57L-28 -9.13L-32 -9.39L-36 -9.28L-40 -8.84L-44 -8.17L-48 -7.46L-52 -6.89L-56 -6.61L-60 -6.7L-64 -7.14L-68 -7.8L-72 -8.52L-76 -9.09L-80 -9.38Z"></path><path data-y="3 10" fill="oklch(0.64 0.11 160)" d="M-80 2.31L-76 2.89L-72 3.5L-68 4.01L-64 4.33L-60 4.39L-56 4.19L-52 3.77L-48 3.19L-44 2.58L-40 2.05L-36 1.7L-32 1.6L-28 1.77L-24 2.16L-20 2.72L-16 3.33L-12 3.88L-8 4.26L-4 4.4L0 4.27L4 3.9L8 3.36L12 2.75L16 2.19L20 1.78L24 1.6L28 1.69L32 2.03L36 2.56L40 3.16L44 3.74L48 4.18L52 4.39L56 4.33L60 4.03L64 3.53L68 2.92L72 2.33L76 1.87L80 1.63L80 11.4L76 11.19L72 10.66L68 9.96L64 9.27L60 8.77L56 8.6L52 8.8L48 9.31L44 10.01L40 10.7L36 11.21L32 11.4L28 11.22L24 10.72L20 10.02L16 9.32L12 8.8L8 8.6L4 8.77L0 9.26L-4 9.95L-8 10.65L-12 11.18L-16 11.4L-20 11.25L-24 10.77L-28 10.08L-32 9.38L-36 8.84L-40 8.6L-44 8.74L-48 9.21L-52 9.89L-56 10.59L-60 11.15L-64 11.39L-68 11.27L-72 10.82L-76 10.14L-80 9.43Z"></path><path data-y="17 25" fill="oklch(0.55 0.09 205)" d="M-80 17.65L-76 18.12L-72 18.37L-68 18.36L-64 18.1L-60 17.62L-56 17.03L-52 16.43L-48 15.94L-44 15.65L-40 15.62L-36 15.85L-32 16.3L-28 16.89L-24 17.49L-20 18L-16 18.32L-12 18.39L-8 18.19L-4 17.77L0 17.2L4 16.59L8 16.06L12 15.71L16 15.6L20 15.76L24 16.16L28 16.72L32 17.33L36 17.88L40 18.26L44 18.4L48 18.27L52 17.91L56 17.37L60 16.76L64 16.19L68 15.78L72 15.6L76 15.69L80 16.03L80 25.8L76 26.26L72 26.4L68 26.16L64 25.61L60 24.91L56 24.23L52 23.75L48 23.6L44 23.83L40 24.36L36 25.06L32 25.75L28 26.24L24 26.4L20 26.19L16 25.67L12 24.97L8 24.28L4 23.78L0 23.6L-4 23.79L-8 24.31L-12 25L-16 25.7L-20 26.21L-24 26.4L-28 26.22L-32 25.72L-36 25.03L-40 24.33L-44 23.81L-48 23.6L-52 23.76L-56 24.25L-60 24.94L-64 25.64L-68 26.18L-72 26.4L-76 26.25L-80 25.77Z"></path><path data-y="29 34" fill="oklch(0.64 0.11 160)" d="M-80 30.39L-76 30.31L-72 29.98L-68 29.46L-64 28.86L-60 28.28L-56 27.84L-52 27.62L-48 27.66L-44 27.96L-40 28.45L-36 29.06L-32 29.65L-28 30.11L-24 30.37L-20 30.36L-16 30.1L-12 29.62L-8 29.03L-4 28.43L0 27.94L4 27.65L8 27.62L12 27.85L16 28.3L20 28.88L24 29.49L28 30L32 30.32L36 30.39L40 30.2L44 29.77L48 29.2L52 28.59L56 28.06L60 27.71L64 27.6L68 27.76L72 28.16L76 28.71L80 29.32L80 33.47L76 34.18L72 34.84L68 35.29L64 35.39L60 35.13L56 34.56L52 33.85L48 33.18L44 32.72L40 32.61L36 32.86L32 33.41L28 34.12L24 34.8L20 35.26L16 35.4L12 35.16L8 34.62L4 33.91L0 33.23L-4 32.75L-8 32.6L-12 32.82L-16 33.36L-20 34.06L-24 34.75L-28 35.24L-32 35.4L-36 35.19L-40 34.67L-44 33.97L-48 33.28L-52 32.78L-56 32.6L-60 32.79L-64 33.3L-68 34L-72 34.69L-76 35.21L-80 35.4Z"></path></g>
            <ellipse cx="13" cy="19" rx="12.5" ry="8" fill="oklch(0.95 0.03 170)"></ellipse>
            <g transform="translate(13 19)">
              <ellipse rx="9.5" ry="5.6" fill="url(#gasgiant-red)"></ellipse>
              <path class="swirl" d="M-6.65 -0.56Q0 -5.32 6.17 -1.12M5.7 0.84Q0 5.04 -5.23 1.4" fill="none" stroke="oklch(0.8 0.1 190)" stroke-width="2" stroke-linecap="round" opacity="0.75" transform="rotate(0)"></path>
            </g>
            <ellipse cx="0" cy="-5" rx="54" ry="13.5" fill="none" stroke="oklch(0.25 0.05 270)" stroke-width="5" opacity="0.32"></ellipse>
            <circle class="fl" cx="22" cy="-22" r="13" fill="url(#gasgiant-flash)" opacity="0"></circle>
            <circle r="38" fill="url(#gasgiant-night)"></circle>
            <circle class="fl2" cx="14" cy="30" r="11" fill="url(#gasgiant-flash)" opacity="0"></circle>
            <circle r="38" fill="url(#gasgiant-lit)"></circle>
          </g>
          <circle r="38" fill="none" stroke="url(#gasgiant-rim)" stroke-width="2"></circle>
          <path d="M-62 0A62 15.5 0 1 0 62 0A62 15.5 0 1 0 -62 0ZM-45 0A45 10.5 0 1 1 45 0A45 10.5 0 1 1 -45 0Z" fill="url(#gasgiant-ring)" fill-rule="evenodd" clip-path="url(#gasgiant-front)"></path>
          <path d="M-62 0A62 15.5 0 1 0 62 0A62 15.5 0 1 0 -62 0ZM-45 0A45 10.5 0 1 1 45 0A45 10.5 0 1 1 -45 0Z" fill="url(#gasgiant-lit)" fill-rule="evenodd" clip-path="url(#gasgiant-front)"></path>
          <ellipse rx="54.5" ry="13.6" fill="none" stroke="oklch(0.3 0.04 280)" stroke-width="2.4" clip-path="url(#gasgiant-front)" opacity="0.7"></ellipse>
        </g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'gasgiant');
  // Gas giant dive: the ringed planet in mint, jade, teal and purple (icon spike gasgiant-1, A).
  // Play drifts the bands, turns the storm and wakes a flash on the night side. Rest calms it.
  {
    const svg = $('gasgiant').querySelector('svg');
    const bands = [...svg.querySelectorAll('.bands path')], sw = svg.querySelector('.swirl'), fl = svg.querySelector('.fl2');
    const r2 = n => +n.toFixed(2);
    // A wavy band edge, and a band between two edges, as in the spike.
    const wave = (x0, x1, y, a, k, ph) => {
      let d = '';
      for (let x = x0; x <= x1; x += 4) d += `${d ? 'L' : 'M'}${r2(x)} ${r2(y + a * Math.sin(x * k + ph))}`;
      return d;
    };
    const band = (y0, y1, ph) => `${wave(-80, 80, y0, 1.4, 0.11, ph)}${wave(-80, 80, y1, 1.4, 0.13, ph + 1.7).replace('M', 'L').split('L').reverse().filter(Boolean).map(s => 'L' + s).join('')}Z`;
    // A flash: a fast rise and a flickering fall, once each 1.6 s.
    const flashAt = (t, e) => { const x = ((t * 0.62 + 0.2) % 1) * 1.6; return e * (x < 0.06 ? x / 0.06 : Math.max(0, Math.exp(-(x - 0.06) * 14) * (0.75 + 0.25 * Math.cos(x * 60)))); };
    const st = { e: 0, to: 0, live: false };
    let ticking = false;
    const draw = t => {
      bands.forEach((p, i) => {
        const [a, b] = p.dataset.y.split(' ').map(Number);
        p.setAttribute('d', band(a, b, t * (i % 2 ? 1.1 : -0.8) * st.e + i));
      });
      sw.setAttribute('transform', `rotate(${r2(-t * 90 * st.e)})`);
      fl.setAttribute('opacity', r2(flashAt(t, st.e)));
    };
    const tick = () => {
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.035);
      draw(gsap.ticker.time);
      // The clock stops once the planet is still.
      if (!st.live && st.e < 0.01) { st.e = 0; draw(0); gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.gasgiant = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["gasgiant"];
}
