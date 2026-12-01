// Menu icon: trainride. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"2 8 124 102"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'trainride');
  // Train Ride (a@trainride-3): red regional railcar under its wire with lake in windows.
  {
    const { f, clamp, lg, blur, light, body, clock, hook } = kit;
    const svg = $('trainride').querySelector('svg'), u = 'tr-';
    const RED = [[0, 'oklch(0.6 0.2 27)'], [1, 'oklch(0.42 0.17 25)']];
    const GLASS = [[0, 'oklch(0.32 0.02 250)'], [1, 'oklch(0.16 0.02 255)']];
    const SKY = [[0, 'oklch(0.74 0.09 240)'], [1, 'oklch(0.92 0.03 230)']];
    const SHORE = 'oklch(0.62 0.08 145)', LAKE = 'oklch(0.6 0.09 232)', NEAR = 'oklch(0.66 0.14 135)';
    const DARK = 'oklch(0.2 0.01 260)';
    const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    const view = (y0, x0, x1) => {
      const tile = k => `<path d="M${k} ${y0}Q${k + 10} ${y0 - 5} ${k + 22} ${y0 - 2}T${k + 44} ${y0 - 3}T${k + 64} ${y0}V${y0 + 4}H${k}Z" fill="${SHORE}"/>
        <path d="M${k + 14} ${y0 - 2.6}h3v2.4h-3ZM${k + 19} ${y0 - 3}h2.6v2.8h-2.6ZM${k + 46} ${y0 - 2.4}h3v2.2h-3Z" fill="oklch(0.97 0.005 90)"/>
        <path d="M${k + 8} ${y0 + 7}h8M${k + 38} ${y0 + 9}h10" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`;
      return `<rect x="${x0}" y="${y0 - 30}" width="${x1 - x0}" height="30" fill="url(#${u}sky)"/>
        <rect x="${x0}" y="${y0 + 2}" width="${x1 - x0}" height="14" fill="${LAKE}"/>
        <g class="scroll">${[-64, 0, 64, 128, 192].map(k => tile(x0 + k)).join('')}</g>
        <rect x="${x0}" y="${y0 + 14}" width="${x1 - x0}" height="12" fill="${NEAR}"/>
        <g class="mast"><path d="M${x0 + 40} ${y0 - 30}h4v60h-4Z" fill="${DARK}"/></g>`;
    };
    const BODY = 'M11 40H94Q110 40 117 56L121 79Q122 92 111 92H11Q6 92 6 87V45Q6 40 11 40Z';
    const WINS = [[13, 48, 22, 18], [40, 48, 22, 18], [67, 48, 22, 18]];
    const WIN_D = WINS.map(w => rr(...w, 4)).join('');
    const NOSE = 'M96 47H105Q112 48 115 60L116.4 66H96Z';
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${blur(`${u}sp`, 1.4)}
      ${lg(`${u}red`, RED)}${lg(`${u}glass`, GLASS)}${lg(`${u}sky`, SKY)}
      ${lg(`${u}steel`, [[0, 'oklch(0.45 0.01 260)'], [1, 'oklch(0.22 0.01 260)']])}
      <clipPath id="${u}w"><path d="${WIN_D}${NOSE}"/></clipPath></defs>
      <path d="M4 10H124" stroke="oklch(0.6 0.01 260)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M2 106H126" stroke="oklch(0.62 0.01 260)" stroke-width="3.6" stroke-linecap="round"/>
      <ellipse cx="64" cy="109" rx="58" ry="3" fill="oklch(0.05 0.01 260)" opacity="0.5" filter="url(#${u}b)"/>
      <g class="car">
        <path d="M36 39L44 25L36 11H54" fill="none" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M30 36H50V40H30Z" fill="${DARK}"/>
        <circle class="spark" cx="50" cy="10" r="3.6" fill="oklch(0.95 0.08 290)" opacity="0" filter="url(#${u}sp)"/>
        ${[[14, 36], [82, 104]].map(([a, b]) => `<path d="${rr(a, 90, b - a, 8, 3)}" fill="${DARK}"/>${[a + 6, b - 6].map(x => `<circle cx="${x}" cy="100" r="5.4" fill="url(#${u}steel)"/><circle cx="${x}" cy="100" r="1.8" fill="oklch(0.7 0.01 260)"/>`).join('')}`).join('')}
        ${body(BODY, u, 'red')}
        <path d="M6 74H121.5V79H6Z" fill="oklch(0.97 0.005 90)"/>
        <path d="${WIN_D}${NOSE}" fill="url(#${u}glass)"/>
        <g clip-path="url(#${u}w)">${view(60, 0, 128)}</g>
        <path d="${WIN_D}${NOSE}" fill="url(#${u}lit)" opacity="0.8"/>
        <path d="${WIN_D}${NOSE}" fill="none" stroke="${DARK}" stroke-width="2"/>
        <circle cx="116.6" cy="86" r="2.4" fill="oklch(0.97 0.05 95)"/>
      </g>`;
    const scrolls = [...svg.querySelectorAll('.scroll')], masts = [...svg.querySelectorAll('.mast')], car = svg.querySelector('.car'), spark = svg.querySelector('.spark');
    const st = { live: false, v: 0, tv: 0, x: 0, m: 0, last: 0 };
    const step = time => {
      const dt = Math.min(0.05, time - (st.last || time));
      st.last = time;
      st.v += ((st.live ? st.tv : 0) - st.v) * Math.min(1, dt * 2.5);
      st.x = (st.x + st.v * dt) % 64;
      st.m = (st.m + st.v * dt * 1.8) % 160;
      scrolls.forEach(s => s.setAttribute('transform', `translate(${f(-st.x)} 0)`));
      masts.forEach(m => m.setAttribute('transform', `translate(${f(60 - st.m)} 0)`));
      const k = st.v / 60;
      car.setAttribute('transform', `translate(0 ${f(Math.sin(time * 11) * 0.5 * k)})`);
      spark.setAttribute('opacity', f(k > 0.3 && Math.sin(time * 23) > 0.85 ? 1 : 0));
      if (!st.live && st.v < 0.2) { st.v = 0; spark.setAttribute('opacity', '0'); car.removeAttribute('transform'); st.last = 0; clk.stop(); }
    };
    const clk = clock(step);
    const aim = p => { st.tv = p ? 30 + 70 * clamp((p[0] - 10) / 108) : 60; };
    hook('trainride', {
      enter(p) { st.live = true; aim(p); clk.start(); },
      move(p) { if (p) aim(p); },
      leave() { st.live = false; clk.start(); },
    });
  }
  return toys["trainride"];
}
