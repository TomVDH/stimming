// Kind icon: a star with a belt or rings. One wide dusty ring tilts round the star.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, clamp, parse, tone, light, sphere, haze, rg, lg, mover, still } from './parts.js';

export const kind = 'ringed';

const C = [64, 64];
// An elliptic ring: outer edge ro, inner edge ri, squashed by k.
const ell = (r, k) => `M${C[0] - r} ${C[1]}A${r} ${f(r * k)} 0 1 0 ${C[0] + r} ${C[1]}A${r} ${f(r * k)} 0 1 0 ${C[0] - r} ${C[1]}Z`;

// o.ring: [inner, outer] radius of the ring. o.r: the star's radius.
export function icon(o) {
  const c = parse(o.colour), u = `k${o.id}-`, [RI, RO] = o.ring, R = o.r;
  const attrs = { viewBox: '0 0 128 128', 'data-box': `${C[0] - RO} 34 ${2 * RO} 60` };
  const dust = [tone(c, 0.12, 0.5), tone(c, -0.05, 0.7, -12), tone(c, -0.3, 0.6, -20)];
  const half = side => `<g class="tilt"><g clip-path="url(#${u}${side})">
      <g mask="url(#${u}fade)"><path class="ring" fill="url(#${u}dust)" fill-rule="evenodd"/><path class="ring" fill="url(#${u}lit)" fill-rule="evenodd"/></g>
      <path class="edge" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
    </g></g>`;
  const markup = `<defs>${light(u, 0.3)}${sphere(`${u}body`, c)}${haze(`${u}haze`, c, 0.5)}
    ${lg(`${u}dust`, [[0, dust[0]], [0.45, dust[1]], [1, dust[2]]], 'x1="0" y1="0" x2="1" y2="0"')}
    ${rg(`${u}fall`, [[0.74, '#fff'], [1, '#000']])}
    <mask id="${u}fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${u}fall)"/></mask>
    <clipPath id="${u}back"><rect x="-20" y="-20" width="168" height="84"/></clipPath>
    <clipPath id="${u}front"><rect x="-20" y="64" width="168" height="84"/></clipPath></defs>
  <circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${R * 2.4}" fill="url(#${u}haze)"/>
  ${half('back')}
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}body)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}lit)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
  ${half('front')}`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const tilts = [...svg.querySelectorAll('.tilt')], rings = [...svg.querySelectorAll('.ring')];
    const edges = [...svg.querySelectorAll('.edge')], halo = svg.querySelector('.halo');
    // tilt: the ring's lean. k: how open it is. glow: the halo.
    const REST = { tilt: -12, k: 0.24, glow: 0 };
    const st = { ...REST };
    const paint = () => {
      tilts.forEach(g => g.setAttribute('transform', `rotate(${f(st.tilt)} ${C[0]} ${C[1]})`));
      const d = ell(RO, st.k) + ell(RI, st.k), e = ell(RI, st.k);
      rings.forEach(p => p.setAttribute('d', d));
      // The rim runs on the ring's inner edge, where the star lights it.
      edges.forEach(p => p.setAttribute('d', e));
      halo.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The pointer leans and opens the ring.
    const aim = p => p && tw({ tilt: REST.tilt + clamp((p[0] - C[0]) * 0.25, -12, 12), k: clamp(REST.k - (p[1] - C[1]) * 0.004, 0.1, 0.4) }, 1.8);
    return {
      enter(p) { tw({ glow: 1 }, 2.2, 'power1.inOut'); aim(p || [44, 40]); },
      move: aim,
      leave() { tw({ ...REST }, 2, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
