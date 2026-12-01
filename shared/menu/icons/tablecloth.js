// Menu icon: tablecloth. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.82 -4.82 139.64 139.64"};

export const markup = `<defs><linearGradient id="tablecloth-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="tablecloth-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="tablecloth-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter>
          <linearGradient id="tablecloth-cloth" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.005 85); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.84 0.012 80); stop-opacity: 1"></stop></linearGradient><linearGradient id="tablecloth-clothm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.01 80); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.72 0.014 75); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="tablecloth-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.48 0.08 50); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.06 45); stop-opacity: 1"></stop></linearGradient><linearGradient id="tablecloth-woodt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.58 0.09 55); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.08 50); stop-opacity: 1"></stop></linearGradient><linearGradient id="tablecloth-woodd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.05 45); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.24 0.04 40); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="tablecloth-wine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.5 0.19 20); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.13 15); stop-opacity: 1"></stop></linearGradient><linearGradient id="tablecloth-glass" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" style="stop-color: oklch(0.96 0.02 220); stop-opacity: 0.34"></stop><stop offset="1" style="stop-color: oklch(0.82 0.03 220); stop-opacity: 0.12"></stop></linearGradient></defs>
        <ellipse cx="60" cy="123" rx="48" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#tablecloth-b)"></ellipse>
        <path d="M12 87L19 87L18 124L13 124ZM91 87L98 87L97 124L92 124Z" fill="url(#tablecloth-woodd)"></path>
        <path d="M104 78L110 71L110 80L104 87Z" fill="url(#tablecloth-woodd)"></path>
        <path d="M6 78L104 78L104 87L6 87Z" fill="url(#tablecloth-wood)"></path><path d="M6 78L104 78L104 87L6 87Z" fill="url(#tablecloth-lit)"></path><path d="M6 78L104 78L104 87L6 87Z" fill="none" stroke="url(#tablecloth-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M12 71L110 71L104 78L6 78Z" fill="url(#tablecloth-woodt)"></path><path d="M12 71L110 71L104 78L6 78Z" fill="url(#tablecloth-lit)"></path><path d="M12 71L110 71L104 78L6 78Z" fill="none" stroke="url(#tablecloth-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <g class="cloth" opacity="1">
          <path class="cb" d="M10 70L111 70L113 75L115 98L110 103L102 101.5L96 104L103 94L105 80L104 90L62 92.5L46 90L4 92L3 77Z" fill="url(#tablecloth-cloth)"></path>
          <path class="cl" d="M10 70L111 70L113 75L115 98L110 103L102 101.5L96 104L103 94L105 80L104 90L62 92.5L46 90L4 92L3 77Z" fill="url(#tablecloth-lit)"></path>
          <path class="cf" d="M110 76Q108 88 105 100" fill="none" stroke="url(#tablecloth-clothm)" stroke-width="5" stroke-linecap="round" opacity="0.8"></path>
          <path class="cr" d="M10 70L111 70L113 75L115 98L110 103L102 101.5L96 104L103 94L105 80L104 90L62 92.5L46 90L4 92L3 77Z" fill="none" stroke="url(#tablecloth-rim)" stroke-width="2" stroke-linejoin="round"></path>
        </g>
        <g transform="translate(52 74.5)"><g class="rock" transform="rotate(0 -13 0) translate(0 0)"><g class="gl">
      <ellipse cx="0" cy="0" rx="11.7" ry="2.34" fill="url(#tablecloth-glass)"></ellipse>
      <path d="M-1.44 -1L-1.26 -19.8L1.26 -19.8L1.44 -1Z" fill="url(#tablecloth-glass)"></path>
      <path class="wine" d="M-16.65 -37.12L-16.44 -35.23L-15.83 -33.34L-14.8 -31.45L-13.35 -29.56L-11.49 -27.67L-9.16 -25.78L-6.22 -23.89L-1.35 -22L1.35 -22L6.22 -23.89L9.16 -25.78L11.49 -27.67L13.35 -29.56L14.8 -31.45L15.83 -33.34L16.44 -35.23L16.65 -37.12L16.65 -37.12L-16.65 -37.12Z" fill="url(#tablecloth-wine)"></path>
      <path d="M-12.98 -58L-13.52 -55.75L-14.04 -53.5L-14.52 -51.25L-14.98 -49L-15.41 -46.75L-15.79 -44.5L-16.14 -42.25L-16.42 -40L-16.62 -37.75L-16.5 -35.5L-15.79 -33.25L-14.49 -31L-12.61 -28.75L-10.11 -26.5L-6.85 -24.25L-1.35 -22L1.35 -22L6.85 -24.25L10.11 -26.5L12.61 -28.75L14.49 -31L15.79 -33.25L16.5 -35.5L16.62 -37.75L16.42 -40L16.14 -42.25L15.79 -44.5L15.41 -46.75L14.98 -49L14.52 -51.25L14.04 -53.5L13.52 -55.75L12.98 -58Z" fill="url(#tablecloth-glass)"></path><path d="M-12.98 -58L-13.52 -55.75L-14.04 -53.5L-14.52 -51.25L-14.98 -49L-15.41 -46.75L-15.79 -44.5L-16.14 -42.25L-16.42 -40L-16.62 -37.75L-16.5 -35.5L-15.79 -33.25L-14.49 -31L-12.61 -28.75L-10.11 -26.5L-6.85 -24.25L-1.35 -22L1.35 -22L6.85 -24.25L10.11 -26.5L12.61 -28.75L14.49 -31L15.79 -33.25L16.5 -35.5L16.62 -37.75L16.42 -40L16.14 -42.25L15.79 -44.5L15.41 -46.75L14.98 -49L14.52 -51.25L14.04 -53.5L13.52 -55.75L12.98 -58Z" fill="url(#tablecloth-lit)"></path><path d="M-12.98 -58L-13.52 -55.75L-14.04 -53.5L-14.52 -51.25L-14.98 -49L-15.41 -46.75L-15.79 -44.5L-16.14 -42.25L-16.42 -40L-16.62 -37.75L-16.5 -35.5L-15.79 -33.25L-14.49 -31L-12.61 -28.75L-10.11 -26.5L-6.85 -24.25L-1.35 -22L1.35 -22L6.85 -24.25L10.11 -26.5L12.61 -28.75L14.49 -31L15.79 -33.25L16.5 -35.5L16.62 -37.75L16.42 -40L16.14 -42.25L15.79 -44.5L15.41 -46.75L14.98 -49L14.52 -51.25L14.04 -53.5L13.52 -55.75L12.98 -58Z" fill="none" stroke="url(#tablecloth-rim)" stroke-width="2" stroke-linejoin="round"></path>
      <path d="M-9.9 -43.2Q-11.7 -32.4 -8.1 -25.2" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="1.98" stroke-linecap="round"></path>
    </g></g></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'tablecloth');
  // Tablecloth yank: a glass of wine on a cloth over a table's end (icon spike tablecloth-1, A).
  // Play whips the cloth out; the glass rocks and stays. Rest lays the cloth back.
  {
    const svg = $('tablecloth').querySelector('svg');
    const q = c => svg.querySelector(c);
    const cloth = q('.cloth'), parts = ['.cb', '.cl', '.cr'].map(q), fold = q('.cf'), rock = q('.rock'), wine = q('.wine');
    const r2 = n => +n.toFixed(2);
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    const TX0 = 6, TX1 = 104, TY = 78, TOPD = 7, SA = 0.9;
    // The cloth for a yank of e: its left edge slides right; the hang grows and swings out.
    const clothA = e => {
      const x0 = TX0 - 2 + e * (TX1 - TX0 + 4), L = 30 + e * 70, sw = e * 0.9;
      const hx = TX1 + 8 + Math.sin(sw) * L, hy = TY - TOPD + Math.cos(sw) * L;
      const skirt = e < 0.96 ? [[TX1, TY + 12], [(x0 + TX1) / 2 + 8, TY + 14.5], [(x0 + TX1) / 2 - 8, TY + 12], [x0, TY + 14]] : [];
      return poly([[x0 + 6, TY - TOPD - 1], [TX1 + 7, TY - TOPD - 1], [TX1 + 9, TY - TOPD + 4], [hx + 3, hy - 3], [hx - 2, hy + 2], [hx - 10, hy + 0.5], [hx - 16, hy + 3],
        [TX1 - 1 + Math.sin(sw) * 18, TY + 16 - e * 4], [TX1 + 1, TY + 2], ...skirt, [x0 - 1, TY - 1]]);
    };
    const clothFold = e => {
      const L = 30 + e * 70, sw = e * 0.9, hx = TX1 + 8 + Math.sin(sw) * L, hy = TY - TOPD + Math.cos(sw) * L;
      return `M${r2(TX1 + 6)} ${r2(TY - 2)}Q${r2(TX1 + 4 + Math.sin(sw) * 14)} ${r2(TY + 10)} ${r2(hx - 7)} ${r2(hy - 1)}`;
    };
    // The wine's level surface tilts as the glass rocks.
    const bowlR = t => (1.5 + 17 * Math.sin(Math.PI / 2 * Math.min(1, t / 0.42)) ** 0.7 * (1 - 0.24 * Math.max(0, (t - 0.42) / 0.58) ** 1.4)) * SA;
    const winePath = tilt => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = (i / 8) * 0.42; pts.push([bowlR(t), -22 - t * 40 * SA]); }
      const top = pts[pts.length - 1];
      return 'M' + [...pts.map(([r, y]) => [-r, y]).reverse(), ...pts].map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + `L${r2(top[0])} ${r2(top[1] - tilt)}L${r2(-top[0])} ${r2(top[1] + tilt)}Z`;
    };
    const st = { live: false, k: 0, t: 0, last: 0 };
    let ticking = false;
    const paint = () => {
      const e = st.live ? 1 - (1 - st.k) ** 3 : st.k * st.k;
      const d = clothA(e);
      parts.forEach(p => p.setAttribute('d', d));
      fold.setAttribute('d', clothFold(e));
      cloth.setAttribute('opacity', r2(Math.min(1, Math.max(0, 1 - (e - 0.8) / 0.2))));
      // A damped wobble once the cloth has gone.
      const a = st.live && st.k > 0.55 && st.t > 0.25 ? 7 * Math.exp(-(st.t - 0.25) * 4) * Math.sin((st.t - 0.25) * 26) : 0;
      rock.setAttribute('transform', `rotate(${r2(a)} ${a > 0 ? 13 : -13} 0) translate(${r2(e * 2.5)} 0)`);
      wine.setAttribute('d', winePath(a * 0.6));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.t += dt;
      st.k = st.live ? Math.min(1, st.k + dt * 2.6) : Math.max(0, st.k - dt * 1.3);
      paint();
      // The clock stops when the cloth is back, or the glass has settled.
      if ((!st.live && st.k <= 0) || (st.live && st.k >= 1 && st.t > 1.6)) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.tablecloth = {
      play() { st.live = true; st.t = 0; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["tablecloth"];
}
