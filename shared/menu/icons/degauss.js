// Menu icon: degauss. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { $, toys, kit } = context(svg, 'degauss');
  // Degauss: a small CRT set with colour bars and a rainbow stain.
  // Enter degausses: the picture wobbles in rainbow and comes clean.
  // The pointer is a magnet; it drags a rainbow stain over the glass.
  {
    const { f, clamp, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('degauss').querySelector('svg'), u = 'degauss-';
    const CAB = [[0, 'oklch(0.5 0.03 300)'], [0.5, 'oklch(0.3 0.025 295)'], [1, 'oklch(0.18 0.02 290)']];
    const GLASS = [[0, 'oklch(0.2 0.02 270)'], [1, 'oklch(0.07 0.01 270)']];
    const KNOB = [[0, 'oklch(0.86 0.02 80)'], [1, 'oklch(0.48 0.03 60)']];
    const BARS = ['oklch(0.92 0.02 100)', 'oklch(0.88 0.17 100)', 'oklch(0.82 0.13 200)', 'oklch(0.78 0.2 145)', 'oklch(0.66 0.25 330)', 'oklch(0.6 0.24 25)', 'oklch(0.5 0.2 265)'];
    const STAIN = ['oklch(0.7 0.28 25)', 'oklch(0.8 0.25 145)', 'oklch(0.6 0.27 285)'];
    // The cabinet, the screen and its glass, in icon units.
    const CAB_D = 'M23 20H105Q119 20 119 34V96Q119 108 107 108H21Q9 108 9 96V34Q9 20 23 20Z';
    const SCR = { x: 18, y: 30, w: 74, h: 66 };
    const SCR_D = `M${SCR.x + 10} ${SCR.y}H${SCR.x + SCR.w - 10}Q${SCR.x + SCR.w} ${SCR.y} ${SCR.x + SCR.w} ${SCR.y + 10}V${SCR.y + SCR.h - 10}Q${SCR.x + SCR.w} ${SCR.y + SCR.h} ${SCR.x + SCR.w - 10} ${SCR.y + SCR.h}H${SCR.x + 10}Q${SCR.x} ${SCR.y + SCR.h} ${SCR.x} ${SCR.y + SCR.h - 10}V${SCR.y + 10}Q${SCR.x} ${SCR.y} ${SCR.x + 10} ${SCR.y}Z`;
    const bw = SCR.w / BARS.length;
    const bars = BARS.map((c, i) => `<rect x="${f(SCR.x - 4 + i * bw)}" y="${SCR.y - 4}" width="${f(bw + 8.6)}" height="${SCR.h + 8}" fill="${c}"/>`).join('');
    const stain = STAIN.map((c, i) => `<circle class="s${i}" r="13" fill="${c}"/>`).join('');
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 5)}${blur(`${u}s`, 3)}${blur(`${u}r`, 1.6)}
        ${lg(`${u}cab`, CAB)}${rg(`${u}glass`, GLASS, 'cx="0.4" cy="0.35" r="0.8"')}${lg(`${u}knob`, KNOB)}
        ${rg(`${u}vig`, [[0.55, '#000', 0], [1, '#000', 0.55]])}
        <clipPath id="${u}scr"><path d="${SCR_D}"/></clipPath></defs>
      <ellipse cx="64" cy="64" rx="52" ry="40" fill="oklch(0.7 0.16 320)" opacity="0.22" filter="url(#${u}b)"/>
      ${body(CAB_D, u, 'cab')}
      <path d="${SCR_D}" transform="translate(0 0)" fill="oklch(0.1 0.01 280)" stroke="oklch(0.12 0.01 280)" stroke-width="5" stroke-linejoin="round"/>
      <path d="${SCR_D}" fill="url(#${u}glass)"/>
      <g clip-path="url(#${u}scr)">
        <g class="pic" opacity="0.9">${bars}</g>
        <g class="st" filter="url(#${u}s)">${stain}</g>
        <circle class="ring" cx="55" cy="63" fill="none" stroke-width="5" filter="url(#${u}r)"/>
        <path d="${SCR_D}" fill="url(#${u}vig)"/>
        <path d="M24 38Q40 31 62 33Q44 38 30 50Z" fill="#fff" opacity="0.22"/>
      </g>
      <path d="${SCR_D}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="105.5" cy="42" r="7.5" fill="url(#${u}knob)"/><circle cx="105.5" cy="42" r="7.5" fill="url(#${u}lit)"/>
      <path class="ptr" d="M105.5 42V36" stroke="oklch(0.25 0.02 60)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="105.5" cy="61" r="6" fill="url(#${u}knob)"/><circle cx="105.5" cy="61" r="6" fill="url(#${u}lit)"/>
      <g fill="oklch(0.14 0.015 290)">${[74, 80, 86, 92].map(y => `<rect x="99" y="${y}" width="13" height="3" rx="1.5"/>`).join('')}</g>`;
    const pic = svg.querySelector('.pic'), st = svg.querySelector('.st'), ring = svg.querySelector('.ring'), ptr = svg.querySelector('.ptr');
    const dots = STAIN.map((_, i) => svg.querySelector(`.s${i}`));
    // The stain rests low on the left, where the set was magnetised.
    const HOME = [36, 78];
    const s = { live: false, x: HOME[0], y: HOME[1], tx: HOME[0], ty: HOME[1], m: 0.7, tm: 0.7, k: 0, r: 0, t0: 0 };
    const paint = (t) => {
      const w = s.k * Math.sin(t * 24);
      pic.setAttribute('transform', `translate(${f(w * 5)} 0) skewX(${f(w * 7)})`);
      // The three guns land apart; the gap grows with the field.
      dots.forEach((e, i) => {
        const a = t * 1.6 + i * 2.094, g = 9 * s.m + 4 * s.k;
        e.setAttribute('cx', f(s.x + Math.cos(a) * g));
        e.setAttribute('cy', f(s.y + Math.sin(a) * g));
        e.setAttribute('r', f(5 + 7 * s.m + 6 * s.k));
      });
      st.setAttribute('opacity', f(clamp(s.m * 1.3 + s.k) * 0.92));
      ring.setAttribute('r', f(s.r));
      ring.setAttribute('stroke', `oklch(0.8 0.25 ${f((t * 400) % 360)})`);
      ring.setAttribute('opacity', f(clamp(s.k * 1.4) * 0.8));
      ptr.setAttribute('transform', `rotate(${f(s.k * 40)} 105.5 42)`);
    };
    const tick = clock((t) => {
      s.x += (s.tx - s.x) * 0.16;
      s.y += (s.ty - s.y) * 0.16;
      s.m += (s.tm - s.m) * (s.live ? 0.1 : 0.03);
      s.k *= 0.955;
      s.r += (60 - s.r) * 0.05;
      paint(t);
      // A settled set stops its tick: an idle menu does no work.
      if (!s.live && s.k < 0.01 && Math.abs(s.m - s.tm) < 0.01 && Math.hypot(s.x - s.tx, s.y - s.ty) < 0.2) { s.k = 0; paint(t); tick.stop(); }
    });
    paint(0);
    const aim = (p) => { s.tx = clamp(p[0], SCR.x, SCR.x + SCR.w); s.ty = clamp(p[1], SCR.y, SCR.y + SCR.h); };
    const c = {
      // Enter degausses: the old stain clears and the picture wobbles.
      enter(p) { s.live = true; s.k = 1; s.r = 4; s.m = 0; s.tm = 0.9; if (p) { aim(p); s.x = s.tx; s.y = s.ty; } tick.start(); },
      move(p) { if (p) aim(p); },
      leave() { s.live = false; s.tx = HOME[0]; s.ty = HOME[1]; s.tm = 0.7; tick.start(); },
    };
    // The demo sweeps the magnet across the glass.
    hook('degauss', c, { period: 3.4, at: a => [55 + 26 * Math.sin(a), 63 + 16 * Math.sin(a * 2)] });
  }
  return toys["degauss"];
}
