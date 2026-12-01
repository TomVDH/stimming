// Menu icon: benelux. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"4 20 120 94"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'benelux');
  // Border Run: a yellow double-deck coach; polder and a gantry pass its windows.
  {
    const { f, clamp, lg, blur, light, body, clock, hook } = kit;
    const svg = $('benelux').querySelector('svg'), u = 'br-';
    const YEL = [[0, 'oklch(0.9 0.15 96)'], [1, 'oklch(0.72 0.16 78)']];
    const GLASS = [[0, 'oklch(0.32 0.02 250)'], [1, 'oklch(0.16 0.02 255)']];
    const SKY = [[0, 'oklch(0.72 0.08 240)'], [1, 'oklch(0.93 0.03 225)']];
    const BLUE = 'oklch(0.42 0.15 262)', DARK = 'oklch(0.2 0.02 262)', FAR = 'oklch(0.56 0.08 150)';
    const FIELD = 'oklch(0.68 0.13 135)', WATER = 'oklch(0.62 0.09 232)', STEEL = 'oklch(0.88 0.01 250)';
    const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    // The far edge: flat land with low farms, one 64-wide tile.
    const far = k => `<path d="M${k} 47H${k + 64}V50H${k}Z" fill="${FAR}"/><path d="M${k + 10} 47v-3h6l3 -3l3 3v3ZM${k + 40} 47v-2h9v2Z" fill="oklch(0.5 0.05 40)"/>`;
    // The near fields: a canal and two ditches.
    const near = k => `<path d="M${k + 6} 57h14M${k + 34} 82h16" stroke="oklch(0.82 0.06 220)" stroke-width="1.6" stroke-linecap="round"/><path d="M${k + 22} 68.6h12" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>`;
    // A Dutch gantry: an X at each end and a truss over the road.
    const xend = x => `M${x - 5} 86L${x - 0.6} 52L${x - 4} 36H${x + 4}L${x + 0.6} 52L${x + 5} 86H${x + 2}L${x} 60L${x - 2} 86Z`;
    const BODY = 'M12 24H116Q122 24 122 30V90Q122 96 116 96H12Q6 96 6 90V30Q6 24 12 24Z';
    const WINS = [36, 60].flatMap(y => [[12, y, 24, 15], [42, y, 24, 15], [72, y, 24, 15]]);
    const WIN_D = WINS.map(w => rr(...w, 4)).join('') + rr(104, 36, 10, 18, 3);
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}
      ${lg(`${u}yel`, YEL)}${lg(`${u}glass`, GLASS)}${lg(`${u}sky`, SKY)}
      ${lg(`${u}steel`, [[0, 'oklch(0.45 0.01 260)'], [1, 'oklch(0.22 0.01 260)']])}
      <clipPath id="${u}w"><path d="${WIN_D}"/></clipPath><clipPath id="${u}c"><path d="${BODY}"/></clipPath></defs>
      <path d="M2 112H126" stroke="oklch(0.62 0.01 260)" stroke-width="3.6" stroke-linecap="round"/>
      <ellipse cx="64" cy="114" rx="58" ry="3" fill="oklch(0.05 0.01 260)" opacity="0.5" filter="url(#${u}b)"/>
      <g class="car">
        ${[[12, 40], [88, 116]].map(([a, b]) => `<path d="${rr(a, 94, b - a, 9, 3)}" fill="${DARK}"/>${[a + 6, b - 6].map(x => `<circle cx="${x}" cy="105" r="5.4" fill="url(#${u}steel)"/><circle cx="${x}" cy="105" r="1.8" fill="oklch(0.7 0.01 260)"/>`).join('')}`).join('')}
        ${body(BODY, u, 'yel')}
        <g clip-path="url(#${u}c)"><path d="M0 20H128V31H0Z" fill="${BLUE}"/></g>
        <path d="${rr(8, 33, 92, 21, 6)}${rr(8, 57, 92, 21, 6)}" fill="${DARK}"/>
        <path d="${rr(101, 33, 16, 58, 3)}" fill="none" stroke="oklch(0.6 0.13 75)" stroke-width="1.6"/>
        <path d="${WIN_D}" fill="url(#${u}glass)"/>
        <g clip-path="url(#${u}w)">
          <rect x="0" y="20" width="128" height="28" fill="url(#${u}sky)"/>
          <rect x="0" y="49" width="128" height="50" fill="${FIELD}"/>
          <rect x="0" y="66" width="128" height="4" fill="${WATER}"/>
          <g class="far">${[-64, 0, 64, 128, 192].map(far).join('')}</g>
          <g class="near">${[-64, 0, 64, 128, 192].map(near).join('')}</g>
          <g class="gantry"><path d="M0 37H34V42H0Z" fill="${STEEL}"/><path d="${xend(0)}${xend(34)}" fill="${STEEL}"/></g>
        </g>
        <path d="${WIN_D}" fill="url(#${u}lit)" opacity="0.8"/>
        <path d="${WIN_D}" fill="none" stroke="${DARK}" stroke-width="2"/>
      </g>`;
    const farG = svg.querySelector('.far'), nearG = svg.querySelector('.near'), gantry = svg.querySelector('.gantry'), car = svg.querySelector('.car');
    const st = { live: false, v: 0, tv: 0, x: 0, m: 0, last: 0 };
    // The gantry rests in the middle windows; it wraps off the left edge, back in at the right.
    const place = () => gantry.setAttribute('transform', `translate(${f((((120 - st.m) % 200) + 200) % 200 - 70)} 0)`);
    place();
    const step = time => {
      const dt = Math.min(0.05, time - (st.last || time));
      st.last = time;
      st.v += ((st.live ? st.tv : 0) - st.v) * Math.min(1, dt * 2.5);
      st.x = (st.x + st.v * dt) % 128;
      st.m = (st.m + st.v * dt * 1.8) % 200;
      farG.setAttribute('transform', `translate(${f(-(st.x * 0.5) % 64)} 0)`);
      nearG.setAttribute('transform', `translate(${f(-st.x % 64)} 0)`);
      place();
      const k = st.v / 60;
      car.setAttribute('transform', `translate(0 ${f(Math.sin(time * 11) * 0.5 * k)})`);
      if (!st.live && st.v < 0.2) { st.v = 0; car.removeAttribute('transform'); st.last = 0; clk.stop(); }
    };
    const clk = clock(step);
    const aim = p => { st.tv = p ? 30 + 70 * clamp((p[0] - 10) / 108) : 60; };
    hook('benelux', {
      enter(p) { st.live = true; aim(p); clk.start(); },
      move(p) { if (p) aim(p); },
      leave() { st.live = false; clk.start(); },
    });
  }
  return toys["benelux"];
}
