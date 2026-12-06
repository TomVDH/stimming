// Kind icon: a main-sequence star. One self-lit sphere in its own corona.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, clamp, parse, tone, light, sphere, haze, soft, rg, mover, still } from './parts.js';

export const kind = 'main';

const C = [64, 64], R = 38;

export function icon(o) {
  const c = parse(o.colour), u = `k${o.id}-`;
  const attrs = { viewBox: '0 0 128 128', 'data-box': '14 14 100 100' };
  const markup = `<defs>${light(u, 0.22)}${sphere(`${u}body`, c)}${haze(`${u}haze`, c, 0.8)}${soft(`${u}soft`, 5)}
    ${rg(`${u}face`, [[0, tone(c, 0.3, 0.25), 0.85], [1, tone(c, 0.2, 0.5), 0]], 'class="face" gradientUnits="userSpaceOnUse" cx="50" cy="48" r="30"')}</defs>
  <circle class="corona" cx="${C[0]}" cy="${C[1]}" r="${R + 22}" fill="url(#${u}haze)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R + 7}" fill="${tone(c, 0.15, 0.6)}" opacity="0.7" filter="url(#${u}soft)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}body)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}face)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}lit)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const face = svg.querySelector('.face'), corona = svg.querySelector('.corona');
    // x, y: the hot face. glow: the corona's reach.
    const REST = { x: 48, y: 46, glow: 0 };
    const st = { ...REST };
    const paint = () => {
      face.setAttribute('cx', f(st.x)); face.setAttribute('cy', f(st.y));
      corona.setAttribute('r', f(R + 22 + 8 * st.glow));
      corona.setAttribute('opacity', f(0.75 + 0.25 * st.glow));
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The hot face turns to the pointer, inside the disc.
    const aim = p => {
      if (!p) return;
      const dx = p[0] - C[0], dy = p[1] - C[1], d = Math.hypot(dx, dy) || 1, k = clamp(d, 0, R * 0.55) / d;
      tw({ x: C[0] + dx * k, y: C[1] + dy * k }, 1.8);
    };
    return {
      enter(p) { tw({ glow: 1 }, 2.2, 'power1.inOut'); aim(p); },
      move: aim,
      leave() { tw({ ...REST }, 2, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
