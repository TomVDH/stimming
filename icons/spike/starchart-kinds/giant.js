// Kind icon: a giant or supergiant. A swollen sphere that boils and breathes.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, clamp, parse, tone, light, sphere, haze, soft, rg, lg, mover, still } from './parts.js';

export const kind = 'giant';

const C = [64, 64], R = 54;

export function icon(o) {
  const c = parse(o.colour), u = `k${o.id}-`;
  const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };
  const markup = `<defs>${light(u, 0.3)}${sphere(`${u}body`, c)}${haze(`${u}haze`, c, 0.45)}${soft(`${u}soft`, 2.4)}
    ${rg(`${u}cell`, [[0, tone(c, 0.24, 0.6), 0.85], [0.5, tone(c, 0.12), 0.4], [1, tone(c, 0.05), 0]])}
    ${rg(`${u}pit`, [[0, tone(c, -0.3, 0.9), 0.5], [1, tone(c, -0.2), 0]])}
    ${lg(`${u}band`, [[0, tone(c, -0.5, 0.3), 0], [0.5, tone(c, -0.5, 0.3), 0.45], [1, tone(c, -0.5, 0.3), 0]], 'x1="0" y1="0" x2="1" y2="0"')}
    <clipPath id="${u}clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath></defs>
  <circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${R + 12}" fill="url(#${u}haze)"/>
  <g class="body">
    <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}body)"/>
    <g clip-path="url(#${u}clip)">
      <g class="cells"><circle cx="74" cy="44" r="14" fill="url(#${u}pit)"/><circle cx="38" cy="76" r="12" fill="url(#${u}pit)"/><circle cx="46" cy="50" r="21" fill="url(#${u}cell)"/><circle cx="82" cy="78" r="17" fill="url(#${u}cell)" opacity="0.7"/><circle cx="56" cy="88" r="11" fill="url(#${u}cell)" opacity="0.6"/></g>
      <g class="smoke" filter="url(#${u}soft)"><rect x="-10" y="90" width="148" height="9" fill="url(#${u}band)"/></g>
    </g>
    <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}lit)"/>
    <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
  </g>`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const body = svg.querySelector('.body'), halo = svg.querySelector('.halo');
    const cells = svg.querySelector('.cells'), smoke = svg.querySelector('.smoke');
    // cx, cy: the cells' drift. s: the breath. glow: the halo.
    const REST = { cx: 0, cy: 0, s: 1, glow: 0 };
    const st = { ...REST };
    const paint = () => {
      body.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(st.s)}) translate(${-C[0]} ${-C[1]})`);
      halo.setAttribute('r', f((R + 12) * st.s + 6 * st.glow));
      halo.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
      cells.setAttribute('transform', `translate(${f(st.cx)} ${f(st.cy)})`);
      smoke.setAttribute('transform', `translate(${f(-st.cx * 1.4)} 0)`);
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The surface drifts toward the pointer, a few units at a heavy pace.
    const aim = p => p && tw({ cx: clamp((p[0] - C[0]) * 0.12, -7, 7), cy: clamp((p[1] - C[1]) * 0.12, -7, 7) }, 2);
    let breath = null;
    return {
      enter(p) {
        tw({ glow: 1 }, 2.2, 'power1.inOut');
        // The giant breathes slowly while the pointer stays.
        breath ??= gsap.fromTo(st, { s: 1 }, { s: 1.035, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: paint });
        aim(p);
      },
      move: aim,
      leave() { breath?.kill(); breath = null; tw({ ...REST }, 2.2, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
