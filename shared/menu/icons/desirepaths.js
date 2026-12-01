// Menu icon: desirepaths. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.49 -3.49 134.98 134.98"};

export const markup = `<defs><linearGradient id="desirepaths-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="desirepaths-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="desirepaths-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="desirepaths-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"></feGaussianBlur></filter><linearGradient id="desirepaths-grass" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.8 0.16 130); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.64 0.16 137); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.13 145); stop-opacity: 1"></stop></linearGradient><linearGradient id="desirepaths-stone" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.96 0.012 85); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.018 78); stop-opacity: 1"></stop></linearGradient><linearGradient id="desirepaths-earth" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.84 0.07 75); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.08 60); stop-opacity: 1"></stop></linearGradient><clipPath id="desirepaths-clip"><path d="M27 16H101A13 13 0 0 1 114 29V99A13 13 0 0 1 101 112H27A13 13 0 0 1 14 99V29A13 13 0 0 1 27 16Z"></path></clipPath></defs>
        <ellipse cx="66" cy="117" rx="50" ry="4.5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#desirepaths-b)"></ellipse>
        <g transform="rotate(-6 64 64)">
          <path d="M27 16H101A13 13 0 0 1 114 29V99A13 13 0 0 1 101 112H27A13 13 0 0 1 14 99V29A13 13 0 0 1 27 16Z" fill="url(#desirepaths-grass)"></path>
          <g clip-path="url(#desirepaths-clip)"><rect x="14" y="16" width="25" height="96" fill="oklch(0.92 0.12 125)" opacity="0.13"></rect><rect x="64" y="16" width="25" height="96" fill="oklch(0.92 0.12 125)" opacity="0.13"></rect><rect x="114" y="16" width="25" height="96" fill="oklch(0.92 0.12 125)" opacity="0.13"></rect>
            <path class="verge" d="M34 80Q66 70 82 38" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" opacity="0" filter="url(#desirepaths-s)"></path>
            <path d="M34 80Q66 70 82 38" fill="none" stroke="oklch(0.84 0.13 98)" stroke-width="20.9" stroke-linecap="round" opacity="0.55" filter="url(#desirepaths-s)"></path>
        <path d="M34 80Q66 70 82 38" fill="none" stroke="url(#desirepaths-earth)" stroke-width="11" stroke-linecap="round"></path>
        <path class="core" d="M34 80Q66 70 82 38" fill="none" stroke="oklch(0.9 0.06 80)" stroke-width="4.95" stroke-linecap="round" stroke-dasharray="65.65 69.65" stroke-dashoffset="36.11"></path>
            <path d="M0 80H128V95H0Z M82 0H97V128H82Z" fill="url(#desirepaths-stone)"></path>
            <path d="M0 80H82V0 M97 0V80H128 M0 95H82V128 M97 128V95H128" fill="none" stroke="oklch(0.3 0.06 140)" stroke-width="2.5" opacity="0.3" transform="translate(1.2 1.2)"></path>
          </g>
          <path d="M27 16H101A13 13 0 0 1 114 29V99A13 13 0 0 1 101 112H27A13 13 0 0 1 14 99V29A13 13 0 0 1 27 16Z" fill="url(#desirepaths-lit)"></path>
          <path d="M27 16H101A13 13 0 0 1 114 29V99A13 13 0 0 1 101 112H27A13 13 0 0 1 14 99V29A13 13 0 0 1 27 16Z" fill="none" stroke="url(#desirepaths-rim)" stroke-width="2" stroke-linejoin="round"></path>
        </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'desirepaths');
  // Desire paths: a tile of mown lawn where two paved paths cross (icon spike desirepaths-1, A).
  // Play wears a bare core along the worn line. Rest lets the lawn heal back.
  {
    const svg = $('desirepaths').querySelector('svg');
    const core = svg.querySelector('.core'), verge = svg.querySelector('.verge');
    const len = parseFloat(core.getAttribute('stroke-dasharray'));
    const r2 = n => +n.toFixed(2);
    const st = { live: false, k: 0, last: 0 };
    let ticking = false;
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 0.9) : Math.max(0, st.k - dt * 0.45);
      const e = st.k * st.k * (3 - 2 * st.k);
      core.setAttribute('stroke-dashoffset', r2(len * 0.55 * (1 - e)));
      verge.setAttribute('opacity', r2(0.15 * e));
      // The clock stops once the lawn has healed.
      if (!st.live && st.k <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.desirepaths = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["desirepaths"];
}
