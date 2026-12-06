// Kind icon: a white dwarf. A tiny hard star inside the ghost of the giant it was.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, clamp, DEG, parse, tone, light, sphere, haze, soft, rg, mover, near, still } from './parts.js';

export const kind = 'dwarf';

const C = [64, 64], R = 52, RD = 10;

// A crescent on the ghost's edge, faced to angle a; k is its inner edge.
const crescent = (a, k) => {
  const r = a * DEG, p = s => [C[0] + R * Math.cos(r + s * 90 * DEG), C[1] + R * Math.sin(r + s * 90 * DEG)];
  const [p1, p2] = [p(-1), p(1)];
  return `M${f(p1[0])} ${f(p1[1])}A${R} ${R} 0 0 1 ${f(p2[0])} ${f(p2[1])}A${f(R * k)} ${R} ${f(a)} 0 0 ${f(p1[0])} ${f(p1[1])}Z`;
};

export function icon(o) {
  const c = parse(o.colour), u = `k${o.id}-`;
  const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };
  const markup = `<defs>${light(u)}${sphere(`${u}body`, c)}${haze(`${u}haze`, c, 0.7)}${soft(`${u}soft`, 3)}
    ${rg(`${u}ghost`, [[0, tone(c, -0.3, 0.5), 0.05], [0.8, tone(c, -0.35, 0.5), 0.14], [1, tone(c, -0.2, 0.6), 0.3]])}
    ${rg(`${u}edge`, [[0, tone(c, 0.1, 0.6)], [1, tone(c, -0.2), 0]], 'class="edge" gradientUnits="userSpaceOnUse" cx="30" cy="30" r="70"')}</defs>
  <circle class="ghost" cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}ghost)"/>
  <g class="lune"><path class="cres" fill="url(#${u}edge)" filter="url(#${u}soft)" opacity="0.6"/><path class="cres" fill="url(#${u}edge)" opacity="0.75"/></g>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#${u}rim)" stroke-width="2" opacity="0.6"/>
  <circle class="glow" cx="${C[0]}" cy="${C[1]}" r="${RD * 2.6}" fill="url(#${u}haze)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${RD}" fill="url(#${u}body)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${RD}" fill="url(#${u}lit)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${RD}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const cres = [...svg.querySelectorAll('.cres')], edge = svg.querySelector('.edge');
    const ghost = svg.querySelector('.ghost'), glow = svg.querySelector('.glow');
    // a: the lit side of the ghost. k: the crescent's inner edge. up: the dwarf's flare.
    const REST = { a: -130, k: 0.9, up: 0 };
    const st = { ...REST };
    const paint = () => {
      const d = crescent(st.a, st.k);
      cres.forEach(p => p.setAttribute('d', d));
      edge.setAttribute('cx', f(C[0] + R * Math.cos(st.a * DEG)));
      edge.setAttribute('cy', f(C[1] + R * Math.sin(st.a * DEG)));
      ghost.setAttribute('opacity', f(0.7 + 0.3 * st.up));
      glow.setAttribute('r', f(RD * (2.6 + 0.8 * st.up)));
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The ghost's lit edge turns to the pointer by the shorter way.
    const aim = p => p && tw({ a: near(Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG, st.a) }, 1.8);
    return {
      enter(p) { tw({ k: 0.8, up: 1 }, 2.2, 'power1.inOut'); aim(p); },
      move: aim,
      leave() { tw({ ...REST, a: near(REST.a, st.a) }, 2, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
