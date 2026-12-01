// Menu icon: doubleslit. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"1.16 0.16 125.67 125.67"};

export const markup = `<defs><linearGradient id="doubleslit-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="doubleslit-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="doubleslit-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="doubleslit-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"></feGaussianBlur></filter><filter id="doubleslit-c" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter>
          <linearGradient id="doubleslit-frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.012 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.22 0.01 262); stop-opacity: 1"></stop></linearGradient><linearGradient id="doubleslit-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.33 0.05 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.035 266); stop-opacity: 1"></stop></linearGradient><radialGradient id="doubleslit-fl" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.3" style="stop-color: oklch(0.86 0.12 252); stop-opacity: 0.9"></stop><stop offset="1" style="stop-color: oklch(0.66 0.2 260); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="64" cy="103" rx="50" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#doubleslit-b)"></ellipse>
        <path d="M21 30H107A9 9 0 0 1 116 39V91A9 9 0 0 1 107 100H21A9 9 0 0 1 12 91V39A9 9 0 0 1 21 30Z" fill="oklch(0.14 0.008 262)"></path>
        <path d="M21 24H107A9 9 0 0 1 116 33V85A9 9 0 0 1 107 94H21A9 9 0 0 1 12 85V33A9 9 0 0 1 21 24Z" fill="url(#doubleslit-frame)"></path><path d="M21 24H107A9 9 0 0 1 116 33V85A9 9 0 0 1 107 94H21A9 9 0 0 1 12 85V33A9 9 0 0 1 21 24Z" fill="url(#doubleslit-lit)"></path><path d="M21 24H107A9 9 0 0 1 116 33V85A9 9 0 0 1 107 94H21A9 9 0 0 1 12 85V33A9 9 0 0 1 21 24Z" fill="none" stroke="url(#doubleslit-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M23 31H105A4 4 0 0 1 109 35V83A4 4 0 0 1 105 87H23A4 4 0 0 1 19 83V35A4 4 0 0 1 23 31Z" fill="url(#doubleslit-glass)"></path>
        <ellipse cx="64" cy="59" rx="22" ry="20" fill="oklch(0.6 0.2 260)" opacity="0.28" filter="url(#doubleslit-g)"></ellipse>
        <ellipse cx="34" cy="59" rx="4" ry="15.35" fill="oklch(0.62 0.2 260)" opacity="0.41" filter="url(#doubleslit-c)"></ellipse><ellipse cx="49" cy="59" rx="4" ry="19.82" fill="oklch(0.62 0.2 260)" opacity="0.54" filter="url(#doubleslit-c)"></ellipse><ellipse cx="64" cy="59" rx="4" ry="22" fill="oklch(0.62 0.2 260)" opacity="0.6" filter="url(#doubleslit-c)"></ellipse><ellipse cx="79" cy="59" rx="4" ry="19.82" fill="oklch(0.62 0.2 260)" opacity="0.54" filter="url(#doubleslit-c)"></ellipse><ellipse cx="94" cy="59" rx="4" ry="15.35" fill="oklch(0.62 0.2 260)" opacity="0.41" filter="url(#doubleslit-c)"></ellipse>
        <g class="dots"><circle cx="33.92" cy="45.16" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="33.32" cy="50.09" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="33.71" cy="54.52" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="34.56" cy="63.73" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="33.95" cy="67.83" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="34.71" cy="72.13" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="49.52" cy="45.63" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="50.08" cy="54.72" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="49.28" cy="62.94" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="65.2" cy="35.9" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="64.02" cy="40.22" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="62.92" cy="45.65" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="63.64" cy="49.87" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="63.93" cy="53.86" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="63.22" cy="59.1" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="65.02" cy="63.05" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="63.69" cy="73.3" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="64.01" cy="77.13" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="63.42" cy="82.64" r="2.4" fill="oklch(0.88 0.1 252)"></circle><circle cx="80.11" cy="40.86" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="79.78" cy="45.01" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="78.04" cy="54.81" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="79.87" cy="63.51" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="77.85" cy="67.56" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="78.51" cy="73.23" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="79.33" cy="78.08" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="93.52" cy="45.19" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="93.08" cy="49.98" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="94.66" cy="58.83" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="94.17" cy="63.44" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="94.03" cy="68.78" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="93.19" cy="73.27" r="2.2" fill="oklch(0.72 0.18 258)"></circle><circle cx="41.5" cy="47.04" r="2.2" fill="oklch(0.72 0.18 258)" fill-opacity="0.7"></circle><circle cx="71.5" cy="73.72" r="2.2" fill="oklch(0.72 0.18 258)" fill-opacity="0.7"></circle><circle cx="101.5" cy="55.32" r="2.2" fill="oklch(0.72 0.18 258)" fill-opacity="0.7"></circle><circle cx="25" cy="68.66" r="2.2" fill="oklch(0.72 0.18 258)" fill-opacity="0.7"></circle></g>
        <path d="M23 31H105A4 4 0 0 1 109 35V83A4 4 0 0 1 105 87H23A4 4 0 0 1 19 83V35A4 4 0 0 1 23 31Z" fill="url(#doubleslit-lit)" opacity="0.7"></path>
        <g><circle class="fl" cx="64" cy="60" r="2" fill="url(#doubleslit-fl)" opacity="0"></circle><circle class="fl" cx="64" cy="60" r="2" fill="url(#doubleslit-fl)" opacity="0"></circle><circle class="fl" cx="64" cy="60" r="2" fill="url(#doubleslit-fl)" opacity="0"></circle><circle class="fl" cx="64" cy="60" r="2" fill="url(#doubleslit-fl)" opacity="0"></circle><circle class="fl" cx="64" cy="60" r="2" fill="url(#doubleslit-fl)" opacity="0"></circle></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'doubleslit');
  // Double slit: a detector plate, five fringe columns of photon dots (icon spike doubleslit-1, A).
  // Play dims the plate; photons land one by one with a flash and relight the fringes. Rest relights every dot.
  {
    const svg = $('doubleslit').querySelector('svg');
    const dots = [...svg.querySelectorAll('.dots circle')], fl = [...svg.querySelectorAll('.fl')];
    const at = dots.map(d => [d.getAttribute('cx'), d.getAttribute('cy')]);
    const st = { live: false, lit: dots.map(() => 1), next: 0, wait: 0, last: 0, n: 0 };
    let ticking = false;
    const paint = () => dots.forEach((d, i) => d.setAttribute('opacity', +(0.16 + 0.84 * st.lit[i]).toFixed(2)));
    // One photon lands on a dim dot; a full plate waits, then dims again.
    const land = () => {
      const dim = st.lit.map((v, i) => (v < 0.5 ? i : -1)).filter(i => i >= 0);
      if (!dim.length) { st.wait = 0.9; return; }
      const i = dim[Math.floor(Math.random() * dim.length)];
      st.lit[i] = 1;
      const c = fl[st.n++ % fl.length];
      c.setAttribute('cx', at[i][0]); c.setAttribute('cy', at[i][1]);
      gsap.fromTo(c, { attr: { r: 2 }, opacity: 1 }, { attr: { r: 9 }, opacity: 0, duration: 0.5, ease: 'power2.out' });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (st.live) {
        if (st.wait > 0) {
          st.wait -= dt;
          if (st.wait <= 0) st.lit = st.lit.map(() => 0);
        } else if ((st.next -= dt) <= 0) {
          st.next = 0.07 + Math.random() * 0.09;
          land();
        }
      } else st.lit = st.lit.map(v => Math.min(1, v + dt * 2.5));
      paint();
      // The clock stops once every dot is lit again.
      if (!st.live && st.lit.every(v => v >= 1)) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.doubleslit = {
      play() { st.live = true; st.lit = st.lit.map(() => 0); st.wait = 0; st.next = 0.05; paint(); go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["doubleslit"];
}
