// Menu icon: starchart. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 9 110 110"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'starchart');
  // Star Chart: blazing golden-white star with solar corona, magnetic prominence loops,
  // crisp centered anamorphic flare, and pointer-reactive optical lens ghosts (30 fps).
  {
    const { f, clamp, lg, rg, light, clock, hook } = kit;
    const svg = $('starchart').querySelector('svg'), u = 'sc-';
    const { sin, cos, PI } = Math;
    const C = 64, R = 31;
    // Symmetrical tapered lens streak centered on y = 64.
    const streak = (rx, ry) => `M${f(C - rx)} ${C}Q${C} ${f(C - ry)} ${f(C + rx)} ${C}Q${C} ${f(C + ry)} ${f(C - rx)} ${C}Z`;
    const vSpike = (ry, rx) => `M${C} ${f(C - ry)}Q${f(C + rx)} ${C} ${C} ${f(C + ry)}Q${f(C - rx)} ${C} ${C} ${f(C - ry)}Z`;
    svg.innerHTML = `<defs>
      ${light(u)}
      ${rg(`${u}corona`, [[0, 'oklch(0.94 0.03 85)', 0.78], [0.34, 'oklch(0.8 0.05 72)', 0.42], [0.68, 'oklch(0.55 0.04 65)', 0.14], [1, 'oklch(0.4 0.03 60)', 0]])}
      ${rg(`${u}star`, [[0, '#fff'], [0.38, 'oklch(0.97 0.025 85)'], [0.74, 'oklch(0.84 0.05 72)'], [0.92, 'oklch(0.68 0.06 62)'], [1, 'oklch(0.58 0.055 58)']], 'cx="0.38" cy="0.34" r="0.72"')}
      ${lg(`${u}sw`, [[0, 'oklch(0.75 0.05 70)', 0], [0.15, 'oklch(0.82 0.05 72)', 0.6], [0.4, 'oklch(0.95 0.03 82)', 0.98], [0.5, '#fff', 1], [0.6, 'oklch(0.95 0.03 82)', 0.98], [0.85, 'oklch(0.82 0.05 72)', 0.6], [1, 'oklch(0.75 0.05 70)', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
      ${lg(`${u}vspk`, [[0, 'oklch(0.82 0.045 74)', 0], [0.3, 'oklch(0.95 0.03 82)', 0.65], [0.5, '#fff', 0.95], [0.7, 'oklch(0.95 0.03 82)', 0.65], [1, 'oklch(0.82 0.045 74)', 0]], 'x1="0" y1="0" x2="0" y2="1"')}
      ${lg(`${u}prom`, [[0, 'oklch(0.97 0.025 85)', 0.9], [0.55, 'oklch(0.84 0.05 72)', 0.72], [1, 'oklch(0.66 0.055 62)', 0.18]], 'x1="0" y1="0" x2="1" y2="1"')}
      ${rg(`${u}flare`, [[0, '#fff', 1], [0.35, 'oklch(0.96 0.025 85)', 0.75], [1, 'oklch(0.82 0.045 72)', 0]])}
      ${rg(`${u}gh1`, [[0, 'oklch(0.9 0.035 225)', 0.28], [0.6, 'oklch(0.8 0.04 235)', 0.12], [1, 'oklch(0.7 0.03 240)', 0]])}
      ${rg(`${u}gh2`, [[0, 'oklch(0.94 0.03 82)', 0.36], [0.65, 'oklch(0.82 0.045 72)', 0.12], [1, 'oklch(0.68 0.04 64)', 0]])}
      <clipPath id="${u}clip"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>
    </defs>
    <ellipse class="sc-corona" cx="${C}" cy="${C}" rx="56" ry="52" fill="url(#${u}corona)"/>
    <g class="sc-proms" fill="none" stroke-linecap="round">
      <path class="sc-p1" d="M84 41C103 27 112 46 93 61" stroke="url(#${u}prom)" stroke-width="5.2" opacity="0.5"/>
      <path class="sc-p1i" d="M84 41C101 29 109 46 93 61" stroke="oklch(0.99 0.015 88)" stroke-width="1.8" opacity="0.82"/>
      <path class="sc-p2" d="M44 87C27 101 19 84 35 70" stroke="url(#${u}prom)" stroke-width="4.2" opacity="0.44"/>
      <path class="sc-p2i" d="M44 87C29 98 22 83 35 70" stroke="oklch(0.95 0.03 82)" stroke-width="1.5" opacity="0.72"/>
    </g>
    <g class="sc-core">
      <circle cx="${C}" cy="${C}" r="${R}" fill="url(#${u}star)"/>
      <g class="sc-surf" clip-path="url(#${u}clip)" opacity="0.28">
        <ellipse cx="52" cy="54" rx="14" ry="10" fill="#fff"/>
        <ellipse cx="77" cy="73" rx="11" ry="8" fill="oklch(0.72 0.055 64)"/>
        <ellipse cx="48" cy="76" rx="9" ry="6" fill="oklch(0.76 0.05 68)"/>
        <ellipse cx="74" cy="49" rx="8" ry="5.5" fill="oklch(0.96 0.025 85)"/>
      </g>
      <circle cx="${C}" cy="${C}" r="${R}" fill="url(#${u}lit)"/>
      <circle cx="${C}" cy="${C}" r="${R - 0.5}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
    </g>
    <g class="sc-sweep">
      <path d="${streak(58, 9.2)}" fill="url(#${u}sw)" opacity="0.48"/>
      <path d="${streak(55, 3.4)}" fill="url(#${u}sw)" opacity="0.95"/>
    </g>
    <g class="sc-vspk">
      <path d="${vSpike(46, 4.2)}" fill="url(#${u}vspk)" opacity="0.58"/>
      <path d="${vSpike(38, 1.8)}" fill="url(#${u}vspk)" opacity="0.9"/>
    </g>
    <circle class="sc-flare" cx="53" cy="53" r="14" fill="url(#${u}flare)" opacity="0.62"/>
    <circle class="sc-gh1" cx="92" cy="86" r="10.5" fill="url(#${u}gh1)" opacity="0.7"/>
    <circle class="sc-gh2" cx="35" cy="41" r="6.5" fill="url(#${u}gh2)" opacity="0.55"/>`;

    const corona = svg.querySelector('.sc-corona');
    const proms = svg.querySelector('.sc-proms');
    const p1 = svg.querySelector('.sc-p1'), p1i = svg.querySelector('.sc-p1i');
    const p2 = svg.querySelector('.sc-p2'), p2i = svg.querySelector('.sc-p2i');
    const surf = svg.querySelector('.sc-surf');
    const sweep = svg.querySelector('.sc-sweep');
    const vspk = svg.querySelector('.sc-vspk');
    const flare = svg.querySelector('.sc-flare');
    const gh1 = svg.querySelector('.sc-gh1'), gh2 = svg.querySelector('.sc-gh2');

    const st = { live: false, k: 0, px: 0, py: 0, pxTo: 0, pyTo: 0, ph: 0, last: 0 };
    const draw = () => {
      const k = st.k, ph = st.ph;
      const b1 = sin(ph * 1.9), b2 = sin(ph * 3.1 + 0.9);
      const sx = 1 + k * (0.11 + 0.055 * b1), sy = 1 + k * (0.14 + 0.06 * b2);
      const cs = 1 + k * (0.065 + 0.03 * b1);
      corona.setAttribute('transform', `translate(${C} ${C}) scale(${f(cs)}) translate(${-C} ${-C})`);
      corona.setAttribute('opacity', f(0.86 + k * (0.14 + 0.08 * b1)));
      sweep.setAttribute('transform', `translate(${C} ${C}) scale(${f(sx)} ${f(1 + k * 0.16 * (0.5 + 0.5 * b2))}) translate(${-C} ${-C})`);
      vspk.setAttribute('transform', `translate(${C} ${C}) scale(${f(1 + k * 0.12)} ${f(sy)}) translate(${-C} ${-C})`);
      // Prominence arches lift and sway gently while hovered.
      const lift1 = k * (4.5 + 2.6 * sin(ph * 2.2)), lift2 = k * (3.6 + 2.2 * sin(ph * 2.5 + 2.1));
      const d1 = `M84 41C${f(103 + lift1)} ${f(27 - lift1)} ${f(112 + lift1 * 0.7)} ${f(46 - lift1 * 0.2)} 93 61`;
      const d1i = `M84 41C${f(101 + lift1 * 0.9)} ${f(29 - lift1 * 0.9)} ${f(109 + lift1 * 0.6)} ${f(46 - lift1 * 0.2)} 93 61`;
      const d2 = `M44 87C${f(27 - lift2)} ${f(101 + lift2)} ${f(19 - lift2 * 0.6)} ${f(84 + lift2 * 0.2)} 35 70`;
      const d2i = `M44 87C${f(29 - lift2 * 0.9)} ${f(98 + lift2 * 0.9)} ${f(22 - lift2 * 0.5)} ${f(83 + lift2 * 0.2)} 35 70`;
      p1.setAttribute('d', d1); p1i.setAttribute('d', d1i);
      p2.setAttribute('d', d2); p2i.setAttribute('d', d2i);
      proms.setAttribute('transform', `rotate(${f(st.px * 4.5)} ${C} ${C})`);
      // Convective surface drifts slowly across the solar disc.
      surf.setAttribute('transform', `translate(${f(sin(ph * 0.7) * 5.5 * k)} ${f(cos(ph * 0.55) * 3.5 * k)})`);
      // Active flare pulses and shifts subtly with the pointer.
      flare.setAttribute('cx', f(53 + st.px * 5));
      flare.setAttribute('cy', f(53 + st.py * 5));
      flare.setAttribute('r', f(14 + k * (4.5 + 2.2 * b2)));
      flare.setAttribute('opacity', f(0.62 + k * (0.28 + 0.1 * b2)));
      // Optical ghosts counter-track the pointer like an anamorphic lens.
      gh1.setAttribute('cx', f(92 - st.px * 16));
      gh1.setAttribute('cy', f(86 - st.py * 14));
      gh1.setAttribute('opacity', f(0.7 + k * 0.22));
      gh2.setAttribute('cx', f(35 + st.px * 11));
      gh2.setAttribute('cy', f(41 + st.py * 10));
      gh2.setAttribute('opacity', f(0.55 + k * 0.25));
    };
    const lp = clock(time => {
      const dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k += ((st.live ? 1 : 0) - st.k) * Math.min(1, dt * (st.live ? 4.5 : 3.2));
      st.px += (st.pxTo - st.px) * Math.min(1, dt * 6);
      st.py += (st.pyTo - st.py) * Math.min(1, dt * 6);
      st.ph += dt * (0.4 + 1.15 * st.k);
      draw();
      if (!st.live && st.k < 0.004 && Math.abs(st.px) + Math.abs(st.py) < 0.004) {
        st.k = 0; st.px = 0; st.py = 0; st.last = 0; draw(); lp.stop();
      }
    });
    draw();
    const aim = p => {
      if (!p) return;
      st.pxTo = clamp((p[0] - C) / 48, -1, 1);
      st.pyTo = clamp((p[1] - C) / 48, -1, 1);
    };
    hook('starchart', {
      enter(p) { st.live = true; if (p) aim(p); lp.start(); },
      move: aim,
      leave() { st.live = false; st.pxTo = 0; st.pyTo = 0; lp.start(); },
    }, { period: 4.4, at: a => [C + 28 * cos(a), C + 20 * sin(a)] });
  }
  return toys["starchart"];
}
