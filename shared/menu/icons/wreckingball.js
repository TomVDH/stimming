// Menu icon: wreckingball. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.06 -14.06 143.13 143.13"};

export const markup = `<defs><linearGradient id="wreckingball-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="wreckingball-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="wreckingball-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter>
          <linearGradient id="wreckingball-brick" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.15 38); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.48 0.14 32); stop-opacity: 1"></stop></linearGradient><linearGradient id="wreckingball-btop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.72 0.12 45); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.13 40); stop-opacity: 1"></stop></linearGradient><linearGradient id="wreckingball-bend" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.12 32); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.1 30); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="wreckingball-steel" cx="0.36" cy="0.3" r="0.8"><stop offset="0" style="stop-color: oklch(0.62 0.012 250); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.38 0.012 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.22 0.01 250); stop-opacity: 1"></stop></radialGradient><linearGradient id="wreckingball-chain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.78 0.01 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.012 250); stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="94.5" cy="117" rx="30" ry="5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#wreckingball-b)"></ellipse>
        <path d="M119 52L127 46L127 108L119 114Z" fill="url(#wreckingball-bend)"></path>
        <path d="M66 52L119 52L127 46L74 46Z" fill="url(#wreckingball-btop)"></path>
        <path d="M66 52L119 52L119 114L66 114Z" fill="oklch(0.8 0.025 75)"></path>
        <path d="M67.1 102.7L82.57 102.7L82.57 112.9L67.1 112.9Z" fill="url(#wreckingball-brick)"></path><path d="M84.77 102.7L100.23 102.7L100.23 112.9L84.77 112.9Z" fill="url(#wreckingball-brick)"></path><path d="M102.43 102.7L117.9 102.7L117.9 112.9L102.43 112.9Z" fill="url(#wreckingball-brick)"></path><path d="M67.1 90.3L73.73 90.3L73.73 100.5L67.1 100.5Z" fill="url(#wreckingball-brick)"></path><path d="M75.93 90.3L91.4 90.3L91.4 100.5L75.93 100.5Z" fill="url(#wreckingball-brick)"></path><path d="M93.6 90.3L109.07 90.3L109.07 100.5L93.6 100.5Z" fill="url(#wreckingball-brick)"></path><path d="M111.27 90.3L117.9 90.3L117.9 100.5L111.27 100.5Z" fill="url(#wreckingball-brick)"></path><path d="M67.1 77.9L82.57 77.9L82.57 88.1L67.1 88.1Z" fill="url(#wreckingball-brick)"></path><path d="M84.77 77.9L100.23 77.9L100.23 88.1L84.77 88.1Z" fill="url(#wreckingball-brick)"></path><path d="M102.43 77.9L117.9 77.9L117.9 88.1L102.43 88.1Z" fill="url(#wreckingball-brick)"></path><path d="M67.1 65.5L73.73 65.5L73.73 75.7L67.1 75.7Z" fill="url(#wreckingball-brick)"></path><path d="M93.6 65.5L109.07 65.5L109.07 75.7L93.6 75.7Z" fill="url(#wreckingball-brick)"></path><path d="M111.27 65.5L117.9 65.5L117.9 75.7L111.27 75.7Z" fill="url(#wreckingball-brick)"></path><path d="M84.77 53.1L100.23 53.1L100.23 63.3L84.77 63.3Z" fill="url(#wreckingball-brick)"></path><path d="M102.43 53.1L117.9 53.1L117.9 63.3L102.43 63.3Z" fill="url(#wreckingball-brick)"></path>
        <path d="M66 52L119 52L119 114L66 114Z" fill="url(#wreckingball-lit)"></path>
        <path d="M66 52L119 52L119 114L66 114Z" fill="none" stroke="url(#wreckingball-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <g class="pop0" data-cx="74.83" data-cy="58.2" transform="translate(0 0) rotate(0) rotate(0 74.83 58.2)"><path d="M67.1 53.1L82.57 53.1L82.57 63.3L67.1 63.3Z" fill="url(#wreckingball-brick)"></path><path d="M67.1 53.1L82.57 53.1L82.57 63.3L67.1 63.3Z" fill="url(#wreckingball-lit)" opacity="0.6"></path></g><g class="pop1" data-cx="83.67" data-cy="70.6" transform="translate(0 0) rotate(0) rotate(0 83.67 70.6)"><path d="M75.93 65.5L91.4 65.5L91.4 75.7L75.93 75.7Z" fill="url(#wreckingball-brick)"></path><path d="M75.93 65.5L91.4 65.5L91.4 75.7L75.93 75.7Z" fill="url(#wreckingball-lit)" opacity="0.6"></path></g>
        <g class="swing" transform="translate(44 -2) rotate(11)">
          <ellipse class="bshadow" cx="0" cy="103" rx="16" ry="3.5" fill="oklch(0.05 0.01 240)" opacity="0"></ellipse>
          <rect x="-4.6" y="34.34" width="9.2" height="7.39" rx="4.6" fill="none" stroke="url(#wreckingball-chain)" stroke-width="3"></rect><rect x="-2.2" y="28.06" width="4.4" height="7.64" rx="2.2" fill="url(#wreckingball-chain)"></rect><rect x="-4.6" y="22.02" width="9.2" height="7.39" rx="4.6" fill="none" stroke="url(#wreckingball-chain)" stroke-width="3"></rect><rect x="-2.2" y="15.74" width="4.4" height="7.64" rx="2.2" fill="url(#wreckingball-chain)"></rect><rect x="-4.6" y="9.7" width="9.2" height="7.39" rx="4.6" fill="none" stroke="url(#wreckingball-chain)" stroke-width="3"></rect><rect x="-2.2" y="3.42" width="4.4" height="7.64" rx="2.2" fill="url(#wreckingball-chain)"></rect><rect x="-4.6" y="-2.62" width="9.2" height="7.39" rx="4.6" fill="none" stroke="url(#wreckingball-chain)" stroke-width="3"></rect>
          <path d="M-3 47.12L-3 39.12L3 39.12L3 47.12Z" fill="oklch(0.3 0.01 250)"></path>
          <path d="M18.49 57.7L20.71 60.88L22.39 64.37L23.49 68.08L23.98 71.92L23.84 75.79L23.08 79.59L21.72 83.22L19.79 86.58L17.35 89.59L14.45 92.16L11.18 94.24L7.62 95.76L3.86 96.69L0 97L-3.86 96.69L-7.62 95.76L-11.18 94.24L-14.45 92.16L-17.35 89.59L-19.79 86.58L-21.72 83.22L-23.08 79.59L-23.84 75.79L-23.98 71.92L-23.49 68.08L-22.39 64.37L-20.71 60.88L-18.49 57.7L-10.08 46.12L10.08 46.12L18.49 57.7Z" fill="url(#wreckingball-steel)"></path><path d="M18.49 57.7L20.71 60.88L22.39 64.37L23.49 68.08L23.98 71.92L23.84 75.79L23.08 79.59L21.72 83.22L19.79 86.58L17.35 89.59L14.45 92.16L11.18 94.24L7.62 95.76L3.86 96.69L0 97L-3.86 96.69L-7.62 95.76L-11.18 94.24L-14.45 92.16L-17.35 89.59L-19.79 86.58L-21.72 83.22L-23.08 79.59L-23.84 75.79L-23.98 71.92L-23.49 68.08L-22.39 64.37L-20.71 60.88L-18.49 57.7L-10.08 46.12L10.08 46.12L18.49 57.7Z" fill="url(#wreckingball-lit)"></path><path d="M18.49 57.7L20.71 60.88L22.39 64.37L23.49 68.08L23.98 71.92L23.84 75.79L23.08 79.59L21.72 83.22L19.79 86.58L17.35 89.59L14.45 92.16L11.18 94.24L7.62 95.76L3.86 96.69L0 97L-3.86 96.69L-7.62 95.76L-11.18 94.24L-14.45 92.16L-17.35 89.59L-19.79 86.58L-21.72 83.22L-23.08 79.59L-23.84 75.79L-23.98 71.92L-23.49 68.08L-22.39 64.37L-20.71 60.88L-18.49 57.7L-10.08 46.12L10.08 46.12L18.49 57.7Z" fill="none" stroke="url(#wreckingball-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-13.2 81.4Q-2.4 93.4 13.2 86.2" fill="none" stroke="oklch(0.5 0.1 45)" stroke-width="2.4" stroke-linecap="round" opacity="0.55"></path>
        </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'wreckingball');
  // Wrecking ball: a steel ball on a chain beside a short brick wall (icon spike wreckingball-1, A).
  // Play swings the ball into the wall and two bricks pop out. Rest lays them back and swings it home.
  {
    const svg = $('wreckingball').querySelector('svg');
    const sw = svg.querySelector('.swing'), pops = [svg.querySelector('.pop0'), svg.querySelector('.pop1')];
    // Pivot, rest and hit angles; each pop is [dx, up, down, turn].
    const PIV = [44, -2], REST = -11, HIT = 1.5, POP = [[30, 16, 26, 80], [22, 10, 38, -60]];
    const r2 = n => +n.toFixed(2);
    const st = { live: false, k: 0, p: 0, hit: false, last: 0 };
    let ticking = false;
    const paint = () => {
      // The ball falls in like a pendulum: slow off the top, fast at the wall.
      const a = REST + (HIT - REST) * Math.sin(st.k * Math.PI / 2) ** 1.6;
      sw.setAttribute('transform', `translate(${PIV[0]} ${PIV[1]}) rotate(${r2(-a)})`);
      const e = 1 - (1 - st.p) ** 2;
      POP.forEach(([dx, up, down, rot], i) => {
        const g = pops[i];
        g.setAttribute('transform', `translate(${r2(dx * e)} ${r2(-up * 4 * e * (1 - e) + down * e * e)}) rotate(${r2(rot * st.p)} ${g.dataset.cx} ${g.dataset.cy})`);
      });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (st.live) {
        st.k = Math.min(1, st.k + dt * 2.4);
        if (st.k >= 1) st.hit = true;
        if (st.hit) st.p = Math.min(1, st.p + dt * 1.9);
      } else {
        st.k = Math.max(0, st.k - dt * 1.4);
        st.p = Math.max(0, st.p - dt * 2.2);
        if (st.p <= 0) st.hit = false;
      }
      paint();
      // The clock stops once the ball hangs and the bricks are back.
      if (!st.live && st.k <= 0 && st.p <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.wreckingball = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["wreckingball"];
}
