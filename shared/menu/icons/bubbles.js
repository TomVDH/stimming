// Menu icon: bubbles. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"8 8 112 112"};

export const markup = '';

export function draw(svg) {
  const { gsap, TAU, d, $, toys, kit } = context(svg, 'bubbles');
  // Bubble wand: a glossy wand blows a chain of film bubbles (icon spike 12, A).
  {
    const { f, clamp, lerp, lg, rg, light, hook } = kit;
    const svg = $('bubbles').querySelector('svg'), u = 'bub-';
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const onChain = (S, s) => {
      const i = Math.min(Math.floor(s), S.length - 2), t = smooth(0, 1, s - i), a = S[i], b = S[i + 1];
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
    };
    const BUBBLE = `<circle r="1" fill="url(#${u}body)"/><circle r="0.955" fill="none" stroke="url(#${u}irid)" stroke-width="0.1"/>
      <path d="M-0.66 0.42A0.78 0.78 0 0 0 0.44 0.64" fill="none" stroke="url(#${u}irid2)" stroke-width="0.07" stroke-linecap="round" opacity="0.8"/>
      <path d="M0.5 -0.6A0.78 0.78 0 0 1 0.76 -0.1" fill="none" stroke="url(#${u}irid2)" stroke-width="0.05" stroke-linecap="round" opacity="0.6"/>
      <circle r="1" fill="url(#${u}lit)" opacity="0.35"/>
      <g fill="#fff" transform="rotate(-22)"><rect x="-0.5" y="-0.78" width="0.17" height="0.3" rx="0.04" fill-opacity="0.92"/><rect x="-0.29" y="-0.78" width="0.17" height="0.3" rx="0.04" fill-opacity="0.92"/><rect x="0.34" y="0.5" width="0.11" height="0.19" rx="0.03" fill-opacity="0.45"/></g>`;
    const RING = [38, 88, 15], S = [[38, 88, 0, 1], [60, 70, 10, 1], [64, 38, 22, 1], [100, 22, 12, 1], [120, 6, 5, 0]], STRAY = [100, 62, 7], N = S.length - 1;
    const [x, y, r] = RING;
    svg.innerHTML = `<defs>${light(u)}
        ${lg(`${u}plastic`, [[0, 'oklch(0.88 0.09 355)'], [1, 'oklch(0.64 0.17 350)']], 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}irid`, [[0, 'oklch(0.78 0.17 330)'], [0.35, 'oklch(0.92 0.13 88)'], [0.65, 'oklch(0.84 0.12 195)'], [1, 'oklch(0.7 0.17 290)']], 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}irid2`, [[0, 'oklch(0.84 0.12 195)'], [0.5, 'oklch(0.78 0.17 330)'], [1, 'oklch(0.92 0.13 88)']], 'x1="1" y1="0" x2="0" y2="1"')}
        ${rg(`${u}body`, [[0, 'oklch(0.8 0.08 280)', 0], [0.76, 'oklch(0.8 0.08 280)', 0.03], [0.92, 'oklch(0.78 0.16 320)', 0.3], [1, 'oklch(0.92 0.1 200)', 0.7]])}</defs>
      <line x1="27.4" y1="98.6" x2="14" y2="114" stroke="url(#${u}plastic)" stroke-width="6.5" stroke-linecap="round"/>
      <line x1="27.4" y1="98.6" x2="14" y2="114" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-1.6 -1.4)"/>
      <circle cx="${x}" cy="${y}" r="${r - 2.4}" fill="url(#${u}body)" opacity="0.85"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#${u}plastic)" stroke-width="6"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#${u}lit)" stroke-width="6"/>
      <path d="M${f(x - r * 0.87)} ${f(y - r * 0.5)}A${r} ${r} 0 0 1 ${f(x + r * 0.17)} ${f(y - r * 0.98)}" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="1.6" stroke-linecap="round"/>
      <g class="s">${BUBBLE}</g>${Array.from({ length: N }, () => `<g class="b">${BUBBLE}</g>`).join('')}`;
    const B = [...svg.querySelectorAll('.b')], SG = svg.querySelector('.s'), st = { t: 0 };
    const draw = () => {
      B.forEach((g, k) => {
        const [bx, by, br, bo] = onChain(S, k + st.t), w = 0.05 * Math.sin(TAU * 2 * (k + st.t));
        g.setAttribute('transform', `translate(${f(bx)} ${f(by)}) scale(${f(Math.max(0.001, br * (1 + w)))} ${f(Math.max(0.001, br * (1 - w)))})`);
        g.setAttribute('opacity', f(bo));
      });
      SG.setAttribute('transform', `translate(${STRAY[0]} ${f(STRAY[1] - 3 * Math.sin(TAU * st.t))}) scale(${STRAY[2]})`);
    };
    draw();
    let tl = null;
    hook('bubbles', {
      enter() { if (!tl) tl = gsap.timeline({ repeat: -1 }).fromTo(st, { t: 0 }, { t: 1, duration: 1.6, ease: 'none', onUpdate: draw }); },
      move() {},
      leave() { tl?.kill(); tl = null; gsap.to(st, { t: st.t < 0.5 ? 0 : 1, duration: 0.6, ease: 'power2.out', onUpdate: draw, onComplete() { st.t = 0; draw(); } }); },
    });
  }
  return toys["bubbles"];
}
