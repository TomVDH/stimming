// Menu icon: peapod. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.49 -4.49 134.98 134.98"};

export const markup = `<defs><linearGradient id="peapod-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="peapod-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="peapod-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter>
          <linearGradient id="peapod-pod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.8 0.17 130); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.15 140); stop-opacity: 1"></stop></linearGradient><linearGradient id="peapod-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.74 0.17 132); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.44 0.13 142); stop-opacity: 1"></stop></linearGradient><linearGradient id="peapod-lin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.93 0.08 115); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.11 122); stop-opacity: 1"></stop></linearGradient><linearGradient id="peapod-cal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.14 140); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.4 0.11 146); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="peapod-pea" cx="0.36" cy="0.3" r="0.72"><stop offset="0" style="stop-color: oklch(0.93 0.15 122); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.76 0.19 132); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.52 0.16 140); stop-opacity: 1"></stop></radialGradient></defs>
        <ellipse cx="64" cy="89" rx="40" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#peapod-b)"></ellipse>
        <g transform="translate(64 66) rotate(-18)">
          <path d="M-46 0C-54 -2 -60 -8 -61 -17L-57 -18C-56 -11 -51 -6 -45 -4Z" fill="url(#peapod-cal)"></path><path d="M-46 0C-54 -2 -60 -8 -61 -17L-57 -18C-56 -11 -51 -6 -45 -4Z" fill="url(#peapod-lit)"></path><path d="M-46 0C-54 -2 -60 -8 -61 -17L-57 -18C-56 -11 -51 -6 -45 -4Z" fill="none" stroke="url(#peapod-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-50 2C-38 -25 30 -30 52 -6C40 23 -30 28 -50 2Z" fill="url(#peapod-pod)"></path><path d="M-50 2C-38 -25 30 -30 52 -6C40 23 -30 28 -50 2Z" fill="url(#peapod-lit)"></path><path d="M-50 2C-38 -25 30 -30 52 -6C40 23 -30 28 -50 2Z" fill="none" stroke="url(#peapod-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-44 0C-30 -19 26 -23 46 -6C30 1 -28 4 -44 0Z" fill="url(#peapod-lin)"></path>
          <g class="peas"><g transform="translate(-31 -2.08)"><g class="p" transform="translate(0 -0.4)"><circle r="6.4" fill="url(#peapod-pea)"></circle><circle r="6.4" fill="url(#peapod-lit)"></circle></g></g><g transform="translate(-17 -3.42)"><g class="p" transform="translate(0 -0.4)"><circle r="7.6" fill="url(#peapod-pea)"></circle><circle r="7.6" fill="url(#peapod-lit)"></circle></g></g><g transform="translate(-2 -3.99)"><g class="p" transform="translate(0 -0.4)"><circle r="8.2" fill="url(#peapod-pea)"></circle><circle r="8.2" fill="url(#peapod-lit)"></circle></g></g><g transform="translate(13 -3.66)"><g class="p" transform="translate(0 -0.4)"><circle r="8.2" fill="url(#peapod-pea)"></circle><circle r="8.2" fill="url(#peapod-lit)"></circle></g></g><g transform="translate(27 -2.54)"><g class="p" transform="translate(0 -0.4)"><circle r="7.6" fill="url(#peapod-pea)"></circle><circle r="7.6" fill="url(#peapod-lit)"></circle></g></g><g transform="translate(39 -0.96)"><g class="p" transform="translate(0 -0.4)"><circle r="6.4" fill="url(#peapod-pea)"></circle><circle r="6.4" fill="url(#peapod-lit)"></circle></g></g></g>
          <path class="front" fill="url(#peapod-front)" d="M-50 2C-34 3.8 32 -0.2 52 -6C40 23 -30 28 -50 2Z"></path><path class="frontLit" fill="url(#peapod-lit)" d="M-50 2C-34 3.8 32 -0.2 52 -6C40 23 -30 28 -50 2Z"></path><path class="frontRim" fill="none" stroke="url(#peapod-rim)" stroke-width="2" stroke-linejoin="round" d="M-50 2C-34 3.8 32 -0.2 52 -6C40 23 -30 28 -50 2Z"></path>
          <path d="M-46 1L-30 -9L-38 1L-28 7L-40 5L-34 14L-46 5Z" fill="url(#peapod-cal)"></path><path d="M-46 1L-30 -9L-38 1L-28 7L-40 5L-34 14L-46 5Z" fill="url(#peapod-lit)"></path><path d="M-46 1L-30 -9L-38 1L-28 7L-40 5L-34 14L-46 5Z" fill="none" stroke="url(#peapod-rim)" stroke-width="2" stroke-linejoin="round"></path>
        </g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'peapod');
  // Pea pod: a fresh pod on a slant, its seam open on six peas (icon spike peapod-1, A).
  // Play squeezes: the front valve drops wide and the peas hop in a wave; rest closes it to a gape.
  {
    const svg = $('peapod').querySelector('svg');
    const front = [...svg.querySelectorAll('.front, .frontLit, .frontRim')], peas = [...svg.querySelectorAll('.p')];
    const REST = 0.2;
    const r2 = n => +n.toFixed(2);
    const frontOf = k => { const lip = 2 + 9 * k; return `M-50 2C-34 ${r2(lip)} 32 ${r2(lip - 4)} 52 -6C40 23 -30 28 -50 2Z`; };
    // Each pea hops in turn: a wave from the stem to the tip.
    const hop = (i, n) => {
      if (!st.amp) return 0;
      const ph = (st.t * 1.4 - i / n) % 1;
      return st.amp * Math.max(0, Math.sin(Math.max(0, ph) * Math.PI * 2.2)) * (ph < 0.45 ? 1 : 0);
    };
    const st = { open: REST, to: REST, amp: 0, t: 0, live: false, last: 0 };
    let ticking = false;
    const draw = () => {
      const d = frontOf(st.open);
      front.forEach(p => p.setAttribute('d', d));
      peas.forEach((p, i) => p.setAttribute('transform', `translate(0 ${r2(-7 * hop(i, peas.length) - 2 * st.open)})`));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.open += (st.to - st.open) * 0.14;
      st.amp += ((st.live ? 1 : 0) - st.amp) * 0.1;
      st.t += dt;
      draw();
      // The clock stops once the pod is back to its gape and the peas lie still.
      if (!st.live && st.amp < 0.01 && Math.abs(st.open - REST) < 0.005) {
        Object.assign(st, { open: REST, amp: 0, t: 0, last: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.peapod = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = REST; go(); },
    };
  }
  return toys["peapod"];
}
