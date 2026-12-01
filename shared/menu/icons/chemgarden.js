// Menu icon: chemgarden. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"5.82 6.82 116.36 116.36"};

export const markup = `<defs><linearGradient id="chemgarden-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient><radialGradient id="chemgarden-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient><filter id="chemgarden-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="chemgarden-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
          <radialGradient id="chemgarden-lamp" cx="0.52" cy="0.42" r="0.62"><stop offset="0" style="stop-color: oklch(0.72 0.035 88); stop-opacity: 1"/><stop offset="0.55" style="stop-color: oklch(0.46 0.03 85); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.24 0.02 250); stop-opacity: 1"/></radialGradient><linearGradient id="chemgarden-bed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.012 85); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.36 0.012 80); stop-opacity: 1"/></linearGradient><radialGradient id="chemgarden-pf0" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.86 0.12 75); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.62 0.15 50); stop-opacity: 0"/></radialGradient><radialGradient id="chemgarden-pf1" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.9 0.07 210); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.7 0.13 228); stop-opacity: 0"/></radialGradient><radialGradient id="chemgarden-pf2" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.82 0.1 330); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.58 0.18 305); stop-opacity: 0"/></radialGradient><radialGradient id="chemgarden-pf3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.94 0.08 135); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.14 148); stop-opacity: 0"/></radialGradient>
          <linearGradient id="chemgarden-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.13"/><stop offset="0.35" style="stop-color: #fff; stop-opacity: 0"/><stop offset="0.7" style="stop-color: #fff; stop-opacity: 0"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0.07"/></linearGradient>
          <clipPath id="chemgarden-clip"><path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z"/></clipPath></defs>
        <ellipse cx="64" cy="112" rx="46" ry="4" fill="oklch(0.05 0.01 250)" opacity="0.6" filter="url(#chemgarden-b)"/>
        <ellipse cx="64" cy="62" rx="50" ry="42" fill="oklch(0.62 0.045 85)" opacity="0.42" filter="url(#chemgarden-g)"/>
        <path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z" fill="url(#chemgarden-lamp)"/><path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z" fill="url(#chemgarden-lit)"/><path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z" fill="none" stroke="url(#chemgarden-rim)" stroke-width="2" stroke-linejoin="round"/>
        <g clip-path="url(#chemgarden-clip)">
          <path d="M22 22H106Q112 22 112 28V34H16V28Q16 22 22 22Z" fill="oklch(0.2 0.015 250)" opacity="0.75"/>
          <rect x="16" y="33.2" width="96" height="2.4" fill="oklch(0.96 0.02 90)" opacity="0.95"/>
          <rect x="16" y="35.6" width="96" height="4" fill="oklch(0.96 0.02 90)" opacity="0.18"/>
          <path d="M16 98H112V102Q112 108 106 108H22Q16 108 16 102Z" fill="url(#chemgarden-bed)"/>
          <g class="tw" data-i="0" fill="none" stroke-linecap="round"><g class="pt" data-k="0"><path class="w" d="M30 99C29.83 97.67 28.67 93.5 29 91C29.33 88.5 32 86.5 32 84C32 81.5 29.5 77.33 29 76" pathLength="100" stroke="oklch(0.36 0.1 40)" stroke-width="7" stroke-dasharray="100 200"/><path class="w" d="M30 99C29.83 97.67 28.67 93.5 29 91C29.33 88.5 32 86.5 32 84C32 81.5 29.5 77.33 29 76" pathLength="100" stroke="oklch(0.62 0.15 50)" stroke-width="4.2" stroke-dasharray="100 200"/><path class="w" d="M30 99C29.83 97.67 28.67 93.5 29 91C29.33 88.5 32 86.5 32 84C32 81.5 29.5 77.33 29 76" pathLength="100" stroke="oklch(0.86 0.12 75)" stroke-width="1.54" transform="translate(-1.12 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="3.15" fill="oklch(0.62 0.15 50)" cx="29" cy="76"/><circle class="puff" r="105" fill="url(#chemgarden-pf0)" opacity="0" cx="29" cy="22"/></g><g class="pt" data-k="1"><path class="w" d="M30 92C31 91 34.5 88 36 86C37.5 84 38.5 81 39 80" pathLength="100" stroke="oklch(0.36 0.1 40)" stroke-width="4.6" stroke-dasharray="100 200"/><path class="w" d="M30 92C31 91 34.5 88 36 86C37.5 84 38.5 81 39 80" pathLength="100" stroke="oklch(0.62 0.15 50)" stroke-width="2.76" stroke-dasharray="100 200"/><path class="w" d="M30 92C31 91 34.5 88 36 86C37.5 84 38.5 81 39 80" pathLength="100" stroke="oklch(0.86 0.12 75)" stroke-width="1.01" transform="translate(-0.74 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="2.07" fill="oklch(0.62 0.15 50)" cx="39" cy="80"/><circle class="puff" r="69" fill="url(#chemgarden-pf0)" opacity="0" cx="39" cy="26"/></g><g class="pt" data-k="2"><path class="w" d="M31 86C30 85.17 26.33 83 25 81C23.67 79 23.33 75.17 23 74" pathLength="100" stroke="oklch(0.36 0.1 40)" stroke-width="3.8" stroke-dasharray="100 200"/><path class="w" d="M31 86C30 85.17 26.33 83 25 81C23.67 79 23.33 75.17 23 74" pathLength="100" stroke="oklch(0.62 0.15 50)" stroke-width="2.28" stroke-dasharray="100 200"/><path class="w" d="M31 86C30 85.17 26.33 83 25 81C23.67 79 23.33 75.17 23 74" pathLength="100" stroke="oklch(0.86 0.12 75)" stroke-width="0.84" transform="translate(-0.61 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="1.71" fill="oklch(0.62 0.15 50)" cx="23" cy="74"/><circle class="puff" r="57" fill="url(#chemgarden-pf0)" opacity="0" cx="23" cy="20"/></g></g><g class="tw" data-i="1" fill="none" stroke-linecap="round"><g class="pt" data-k="0"><path class="w" d="M48 99C47.67 97.17 45.83 91.83 46 88C46.17 84.17 49.17 80 49 76C48.83 72 45.17 68 45 64C44.83 60 48 55.67 48 52C48 48.33 45.17 44.5 45 42C44.83 39.5 46.67 37.83 47 37" pathLength="100" stroke="oklch(0.44 0.13 248)" stroke-width="5.6" stroke-dasharray="100 200"/><path class="w" d="M48 99C47.67 97.17 45.83 91.83 46 88C46.17 84.17 49.17 80 49 76C48.83 72 45.17 68 45 64C44.83 60 48 55.67 48 52C48 48.33 45.17 44.5 45 42C44.83 39.5 46.67 37.83 47 37" pathLength="100" stroke="oklch(0.7 0.13 228)" stroke-width="3.36" stroke-dasharray="100 200"/><path class="w" d="M48 99C47.67 97.17 45.83 91.83 46 88C46.17 84.17 49.17 80 49 76C48.83 72 45.17 68 45 64C44.83 60 48 55.67 48 52C48 48.33 45.17 44.5 45 42C44.83 39.5 46.67 37.83 47 37" pathLength="100" stroke="oklch(0.9 0.07 210)" stroke-width="1.23" transform="translate(-0.9 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="2.52" fill="oklch(0.7 0.13 228)" cx="47" cy="37"/><circle class="puff" r="84" fill="url(#chemgarden-pf1)" opacity="0" cx="47" cy="-17"/></g></g><g class="tw" data-i="2" fill="none" stroke-linecap="round"><g class="pt" data-k="0"><path class="w" d="M70 99C70.33 97.33 72.33 92.33 72 89C71.67 85.67 68 82.33 68 79C68 75.67 71.83 72.5 72 69C72.17 65.5 68.83 61.5 69 58C69.17 54.5 72.83 51.33 73 48C73.17 44.67 70.5 39.67 70 38" pathLength="100" stroke="oklch(0.36 0.14 295)" stroke-width="4.6" stroke-dasharray="100 200"/><path class="w" d="M70 99C70.33 97.33 72.33 92.33 72 89C71.67 85.67 68 82.33 68 79C68 75.67 71.83 72.5 72 69C72.17 65.5 68.83 61.5 69 58C69.17 54.5 72.83 51.33 73 48C73.17 44.67 70.5 39.67 70 38" pathLength="100" stroke="oklch(0.58 0.18 305)" stroke-width="2.76" stroke-dasharray="100 200"/><path class="w" d="M70 99C70.33 97.33 72.33 92.33 72 89C71.67 85.67 68 82.33 68 79C68 75.67 71.83 72.5 72 69C72.17 65.5 68.83 61.5 69 58C69.17 54.5 72.83 51.33 73 48C73.17 44.67 70.5 39.67 70 38" pathLength="100" stroke="oklch(0.82 0.1 330)" stroke-width="1.01" transform="translate(-0.74 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="2.07" fill="oklch(0.58 0.18 305)" cx="70" cy="38"/><circle class="puff" r="69" fill="url(#chemgarden-pf2)" opacity="0" cx="70" cy="-16"/></g><g class="pt" data-k="1"><path class="w" d="M71 72C72.17 70.67 76.5 66.83 78 64C79.5 61.17 78.67 58 80 55C81.33 52 85 47.5 86 46" pathLength="100" stroke="oklch(0.36 0.14 295)" stroke-width="3.4" stroke-dasharray="100 200"/><path class="w" d="M71 72C72.17 70.67 76.5 66.83 78 64C79.5 61.17 78.67 58 80 55C81.33 52 85 47.5 86 46" pathLength="100" stroke="oklch(0.58 0.18 305)" stroke-width="2.04" stroke-dasharray="100 200"/><path class="w" d="M71 72C72.17 70.67 76.5 66.83 78 64C79.5 61.17 78.67 58 80 55C81.33 52 85 47.5 86 46" pathLength="100" stroke="oklch(0.82 0.1 330)" stroke-width="0.75" transform="translate(-0.54 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="1.53" fill="oklch(0.58 0.18 305)" cx="86" cy="46"/><circle class="puff" r="51" fill="url(#chemgarden-pf2)" opacity="0" cx="86" cy="-8"/></g></g><g class="tw" data-i="3" fill="none" stroke-linecap="round"><g class="pt" data-k="0"><path class="w" d="M96 99C96.17 97 97.33 91 97 87C96.67 83 93.83 79.17 94 75C94.17 70.83 97.83 66.17 98 62C98.17 57.83 95 54 95 50C95 46 97.5 40 98 38" pathLength="100" stroke="oklch(0.52 0.12 155)" stroke-width="3.8" stroke-dasharray="100 200"/><path class="w" d="M96 99C96.17 97 97.33 91 97 87C96.67 83 93.83 79.17 94 75C94.17 70.83 97.83 66.17 98 62C98.17 57.83 95 54 95 50C95 46 97.5 40 98 38" pathLength="100" stroke="oklch(0.8 0.14 148)" stroke-width="2.28" stroke-dasharray="100 200"/><path class="w" d="M96 99C96.17 97 97.33 91 97 87C96.67 83 93.83 79.17 94 75C94.17 70.83 97.83 66.17 98 62C98.17 57.83 95 54 95 50C95 46 97.5 40 98 38" pathLength="100" stroke="oklch(0.94 0.08 135)" stroke-width="0.84" transform="translate(-0.61 0)" opacity="0.85" stroke-dasharray="100 200"/><circle class="bead" r="1.71" fill="oklch(0.8 0.14 148)" cx="98" cy="38"/><circle class="puff" r="57" fill="url(#chemgarden-pf3)" opacity="0" cx="98" cy="-16"/></g></g>
          <path d="M26.6 100L28.64 96.94L32.04 97.62L33.4 100L30.68 101.7Z" fill="oklch(0.36 0.1 40)"/><path d="M28.64 96.94L32.04 97.62L30.34 99.66Z" fill="oklch(0.86 0.12 75)" opacity="0.8"/><path d="M44.6 100L46.64 96.94L50.04 97.62L51.4 100L48.68 101.7Z" fill="oklch(0.44 0.13 248)"/><path d="M46.64 96.94L50.04 97.62L48.34 99.66Z" fill="oklch(0.9 0.07 210)" opacity="0.8"/><path d="M66.6 100L68.64 96.94L72.04 97.62L73.4 100L70.68 101.7Z" fill="oklch(0.36 0.14 295)"/><path d="M68.64 96.94L72.04 97.62L70.34 99.66Z" fill="oklch(0.82 0.1 330)" opacity="0.8"/><path d="M92.6 100L94.64 96.94L98.04 97.62L99.4 100L96.68 101.7Z" fill="oklch(0.52 0.12 155)"/><path d="M94.64 96.94L98.04 97.62L96.34 99.66Z" fill="oklch(0.94 0.08 135)" opacity="0.8"/>
          <path d="M28 22L22 108H34L40 22Z" fill="#fff" opacity="0.06"/>
        </g>
        <path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z" fill="url(#chemgarden-glass)"/>
        <path d="M22 22H106Q112 22 112 28V102Q112 108 106 108H22Q16 108 16 102V28Q16 22 22 22Z" fill="none" stroke="url(#chemgarden-rim)" stroke-width="2" stroke-linejoin="round"/>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'chemgarden');
  // Chemical garden: four towers in a lit tank (icon spike chemgarden-1, A).
  // Play sinks the towers and grows them again in pulses; each tip swells a bead that pops.
  // The tower under the pointer grows fastest. Rest lets them finish and stop.
  {
    const tile = $('chemgarden'), svg = tile.querySelector('svg');
    // Where each branch leaves its trunk, as a share of the trunk.
    const FROM = [[0, 0.35, 0.6], [0], [0, 0.4], [0]];
    const tw = [...svg.querySelectorAll('.tw')].map((g, i) => [...g.querySelectorAll('.pt')].map((p, k) => {
      const w = [...p.querySelectorAll('.w')];
      return { w, bead: p.querySelector('.bead'), puff: p.querySelector('.puff'), len: w[0].getTotalLength(), bw: +w[0].getAttribute('stroke-width'), from: FROM[i][k] };
    }));
    const st = tw.map((parts, i) => ({ g: 1, ph: i * 0.37, pa: 9, focus: 0, x: parts[0].w[0].getPointAtLength(0).x }));
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const r2 = n => +n.toFixed(2);
    let live = false, at = null, sink = 0, last = 0, ticking = false;
    const draw = () => tw.forEach((parts, i) => {
      const s = st[i];
      parts.forEach((p, k) => {
        const g = k ? clamp((s.g - p.from) / (1 - p.from)) : s.g;
        p.w.forEach(w => w.setAttribute('stroke-dasharray', `${r2(g * 100)} 200`));
        const tip = p.w[0].getPointAtLength(p.len * Math.max(0.001, g));
        const swell = live && g > 0.02 && g < 1 ? clamp((s.ph % 1) / 0.7) ** 2 : 0;
        p.bead.setAttribute('cx', r2(tip.x)); p.bead.setAttribute('cy', r2(tip.y));
        p.bead.setAttribute('r', r2(g > 0.02 ? p.bw * (0.45 + 0.55 * swell) : 0));
        p.puff.setAttribute('cx', r2(tip.x)); p.puff.setAttribute('cy', r2(tip.y - s.pa * 6));
        p.puff.setAttribute('r', r2(p.bw * (0.6 + s.pa * 1.6)));
        p.puff.setAttribute('opacity', r2(clamp(1 - s.pa) ** 1.5 * 0.55));
      });
    });
    const tick = () => {
      const time = gsap.ticker.time, dt = last ? Math.min(0.1, time - last) : 1 / 30;
      last = time;
      let busy = false;
      st.forEach((s, i) => {
        s.focus += ((at == null ? 0 : Math.exp(-((s.x - at) ** 2) / 180)) - s.focus) * 0.15;
        if (live && sink > 0) s.g += (0.18 - s.g) * 0.3;
        else if (live) {
          const before = s.ph % 1;
          s.ph += dt * (1.1 + 1.4 * s.focus) * (0.8 + 0.2 * Math.sin(i * 3.1));
          const now = s.ph % 1;
          // The bead pops at 0.7 of each pulse; the tube then surges up.
          if (before < 0.7 && now >= 0.7 && s.g < 1) s.pa = 0;
          s.g = Math.min(1, s.g + dt * (now > 0.7 ? 0.42 : 0.035) * (1 + s.focus));
          busy = true;
        } else {
          s.g += (1 - s.g) * 0.12;
          if (s.g < 0.999) busy = true; else s.g = 1;
        }
        if (s.pa < 1) { s.pa += dt * 1.6; busy = true; }
      });
      sink = Math.max(0, sink - dt);
      draw();
      // The clock stops once every tower has finished.
      if (!live && !busy) { gsap.ticker.remove(tick); ticking = false; last = 0; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return v.x + ((e.clientX - r.left) / r.width) * v.width;
    };
    toys.chemgarden = {
      play() { live = true; sink = 0.35; go(); return { kill() {} }; },
      rest() { live = false; at = null; go(); },
    };
    // A touch never steers the growth.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
    tile.addEventListener('pointermove', e => { if (live && e.pointerType !== 'touch') at = local(e); });
  }
  return toys["chemgarden"];
}
