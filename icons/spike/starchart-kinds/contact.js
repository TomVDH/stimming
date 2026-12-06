// Kind icon: a contact binary. Two stars touch and share one skin.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, DEG, parse, tone, light, sphere, haze, soft, rg, mover, near, still } from './parts.js';

export const kind = 'binary';

const C = [64, 64], D = 21, R = 25;

// The pair's outline at axis angle a: two circles joined by a pinched neck.
const peanut = a => {
  const r = a * DEG, cs = Math.cos(r), sn = Math.sin(r);
  const at = (x, y) => `${f(C[0] + x * cs - y * sn)} ${f(C[1] + x * sn + y * cs)}`;
  const nx = -D + R * Math.cos(-62 * DEG), ny = R * Math.sin(-62 * DEG);
  return `M${at(nx, ny)}Q${at(0, ny * 0.72)} ${at(-nx, ny)}A${R} ${R} 0 1 1 ${at(-nx, -ny)}Q${at(0, -ny * 0.72)} ${at(nx, -ny)}A${R} ${R} 0 1 1 ${at(nx, ny)}Z`;
};

export function icon(o) {
  const c = parse(o.colour), u = `k${o.id}-`;
  const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };
  const markup = `<defs>${light(u, 0.32)}${sphere(`${u}body`, c)}${haze(`${u}haze`, c, 0.5)}${soft(`${u}soft`, 3)}
    ${rg(`${u}neck`, [[0, tone(c, 0.3, 0.3)], [1, tone(c, 0.2, 0.6), 0]])}</defs>
  <ellipse class="halo" cx="${C[0]}" cy="${C[1]}" rx="64" ry="56" fill="url(#${u}haze)"/>
  <path class="skin" fill="url(#${u}body)"/>
  <ellipse class="neck" rx="13" ry="22" fill="url(#${u}neck)" filter="url(#${u}soft)"/>
  <path class="skin" fill="url(#${u}lit)"/>
  <path class="skin" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const skins = [...svg.querySelectorAll('.skin')], neck = svg.querySelector('.neck'), halo = svg.querySelector('.halo');
    // a: the pair's axis. hot: the shared neck's glow.
    const REST = { a: -22, hot: 0.35 };
    const st = { ...REST };
    const paint = () => {
      const d = peanut(st.a);
      skins.forEach(p => p.setAttribute('d', d));
      neck.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a)})`);
      neck.setAttribute('opacity', f(st.hot));
      halo.setAttribute('opacity', f(0.6 + 0.4 * st.hot));
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The axis turns to the pointer; both ends are alike, so half turns do.
    const aim = p => p && tw({ a: near(Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG, st.a, 180) }, 2.2);
    return {
      enter(p) { tw({ hot: 1 }, 2.2, 'power1.inOut'); aim(p); },
      move: aim,
      leave() { tw({ ...REST, a: near(REST.a, st.a, 180) }, 2.4, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
