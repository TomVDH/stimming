// Menu icon: shadyos. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"3 20 123 95"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'shadyos');
  // AnnaOS: cream chrome Notice dialog trailing three ghost copies (icon spike shadyos-1, A).
  {
    const { f, clamp, lg, blur, light, body, clock, hook } = kit;
    const svg = $('shadyos').querySelector('svg'), u = 'shady-';
    const CHROME = [[0, 'oklch(0.93 0.02 88)'], [1, 'oklch(0.76 0.03 80)']];
    const BAR = [[0, 'oklch(0.97 0.01 90)'], [0.5, 'oklch(0.86 0.02 85)'], [1, 'oklch(0.78 0.025 80)']];
    const PAGE = 'oklch(0.96 0.025 88)';
    const WARN = [[0, 'oklch(0.86 0.17 75)'], [1, 'oklch(0.66 0.19 45)']];
    const BLUE = [[0, 'oklch(0.86 0.09 220)'], [0.5, 'oklch(0.66 0.14 235)'], [1, 'oklch(0.56 0.15 240)']];
    const GREY = [[0, 'oklch(0.97 0.005 90)'], [1, 'oklch(0.8 0.01 85)']];
    const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    const FRAME = rr(0, 0, 100, 72, 6), AX = 24, AY = 22;
    const REST = [[-7, 7], [-14, 14], [-21, 21]], BASE = [0.75, 0.55, 0.35];
    const ghost = `<path d="${FRAME}" fill="url(#${u}chrome)"/><path d="${rr(1, 1, 98, 15, 5.5)}" fill="url(#${u}bar)"/><path d="${rr(6, 19, 88, 47, 2.5)}" fill="${PAGE}" opacity="0.8"/>`;
    const dialog = `${body(FRAME, u, 'chrome')}<path d="${rr(1, 1, 98, 15, 5.5)}" fill="url(#${u}bar)"/>
      <circle cx="9" cy="8.5" r="3.4" fill="oklch(0.64 0.2 28)"/><circle cx="18" cy="8.5" r="3.4" fill="oklch(0.8 0.15 80)"/><circle cx="27" cy="8.5" r="3.4" fill="oklch(0.72 0.17 145)"/>
      <path d="M42 8.5H62" stroke="oklch(0.45 0.02 80)" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
      <path d="${rr(6, 19, 88, 47, 2.5)}" fill="${PAGE}"/>
      <path d="M24 23L37 46H11Z" fill="url(#${u}warn)" stroke="oklch(0.6 0.17 45)" stroke-width="2" stroke-linejoin="round"/>
      <path d="M24 30V38" stroke="oklch(0.2 0.02 60)" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="42.2" r="1.8" fill="oklch(0.2 0.02 60)"/>
      <path d="M44 28H84M44 36H74" stroke="oklch(0.32 0.02 80)" stroke-width="3.6" stroke-linecap="round" opacity="0.8"/>
      <path d="${rr(40, 50, 22, 10, 5)}" fill="url(#${u}grey)" stroke="oklch(0.6 0.02 80)" stroke-width="1"/>
      <path d="${rr(66, 50, 24, 10, 5)}" fill="url(#${u}blue)"/><path d="${rr(68, 51, 20, 4, 2)}" fill="#fff" opacity="0.5"/>`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${lg(`${u}chrome`, CHROME)}${lg(`${u}bar`, BAR)}${lg(`${u}warn`, WARN)}${lg(`${u}blue`, BLUE)}${lg(`${u}grey`, GREY)}</defs>
      <ellipse cx="${AX + 40}" cy="${AY + 92}" rx="58" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#${u}b)"/>
      ${[2, 1, 0].map(i => `<g class="ghost" data-i="${i}">${ghost}</g>`).join('')}<g class="win">${dialog}</g>`;
    const win = svg.querySelector('.win'), gh = [...svg.querySelectorAll('.ghost')].sort((a, b) => a.dataset.i - b.dataset.i);
    const st = { live: false, k: 0, last: 0, t: [0, 0], w: [0, 0], g: REST.map(r => [...r]) };
    const place = (e, x, y) => e.setAttribute('transform', `translate(${f(AX + x)} ${f(AY + y)})`);
    const paint = () => {
      place(win, st.w[0], st.w[1]);
      gh.forEach((g, i) => {
        const lead = i ? st.g[i - 1] : st.w, dist = Math.hypot(st.g[i][0] - lead[0], st.g[i][1] - lead[1]);
        place(g, st.g[i][0], st.g[i][1]);
        g.setAttribute('opacity', f(BASE[i] * ((1 - st.k) + st.k * clamp(dist / 5))));
      });
    };
    const lp = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time)); st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 3) : Math.max(0, st.k - dt * 1.6);
      const tw = st.live ? st.t : [0, 0];
      st.w[0] += (tw[0] - st.w[0]) * Math.min(1, dt * 7); st.w[1] += (tw[1] - st.w[1]) * Math.min(1, dt * 7);
      st.g.forEach((g, i) => {
        const lead = i ? st.g[i - 1] : st.w, tx = lead[0] + REST[0][0] * (1 - st.k), ty = lead[1] + REST[0][1] * (1 - st.k), r = Math.min(1, dt * (9 - i * 2));
        g[0] += (tx - g[0]) * r; g[1] += (ty - g[1]) * r;
      });
      paint();
      if (!st.live && st.k <= 0 && Math.hypot(st.w[0] - tw[0], st.w[1] - tw[1]) < 0.05 && st.g.every((g, i) => Math.hypot(g[0] - REST[i][0], g[1] - REST[i][1]) < 0.1)) { st.last = 0; lp.stop(); }
    });
    paint();
    const aimS = p => [clamp((p[0] - 74) * 0.4, -12, 12), clamp((p[1] - 58) * 0.4, -10, 10)];
    hook('shadyos', { enter(p) { st.live = true; if (p) st.t = aimS(p); lp.start(); }, move(p) { if (p) st.t = aimS(p); }, leave() { st.live = false; lp.start(); } }, { period: 3.2, at: a => [74 + 28 * Math.cos(a), 58 + 20 * Math.sin(a)] });
  }
  return toys["shadyos"];
}
