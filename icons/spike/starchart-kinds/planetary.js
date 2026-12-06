// Kind icon: a planetary nebula. A thick glowing shell round a tiny white dwarf.
import { context } from '../../../shared/menu/icons/kit.js';
import { f, clamp, parse, tone, light, rg, soft, mover, still } from './parts.js';

export const kind = 'planetary';

const C = [64, 64], RO = 52, RI = 22;

// o.outer: the shell's outer colour, where the gas runs cooler.
export function icon(o) {
  const c = parse(o.colour), x = parse(o.outer ?? o.colour), u = `k${o.id}-`;
  const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };
  const ring = `M${C[0] - RO} ${C[1]}a${RO} ${RO} 0 1 0 ${2 * RO} 0a${RO} ${RO} 0 1 0 ${-2 * RO} 0ZM${C[0] - RI} ${C[1]}a${RI} ${RI} 0 1 0 ${2 * RI} 0a${RI} ${RI} 0 1 0 ${-2 * RI} 0Z`;
  const markup = `<defs>${light(u, 0.3)}${soft(`${u}soft`, 3)}
    ${rg(`${u}shell`, [[0.4, tone(c, 0.15, 0.6)], [0.6, tone(c)], [0.85, tone(x, -0.05)], [1, tone(x, -0.25), 0.2]])}
    ${rg(`${u}hole`, [[0, tone(c, -0.1, 0.5), 0.55], [1, tone(c, -0.3, 0.6), 0.2]])}
    ${rg(`${u}spark`, [[0, '#fff'], [0.3, tone(c, 0.25, 0.3), 0.7], [1, tone(c, 0.1), 0]])}</defs>
  <g class="shell">
    <circle cx="${C[0]}" cy="${C[1]}" r="${RO + 6}" fill="${tone(x, -0.2)}" opacity="0.35" filter="url(#${u}soft)"/>
    <circle class="inner" cx="${C[0]}" cy="${C[1]}" r="${RI}" fill="url(#${u}hole)"/>
    <path d="${ring}" fill="url(#${u}shell)" fill-rule="evenodd"/>
    <path d="${ring}" fill="url(#${u}lit)" fill-rule="evenodd"/>
    <circle cx="${C[0]}" cy="${C[1]}" r="${RO}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
  </g>
  <circle class="spark" cx="${C[0]}" cy="${C[1]}" r="9" fill="url(#${u}spark)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="2.4" fill="#fff"/>`;
  const draw = svg => {
    const { gsap, reduce } = context(svg, 'starchart');
    const shell = svg.querySelector('.shell'), inner = svg.querySelector('.inner'), spark = svg.querySelector('.spark');
    // tilt, k: the shell's lean and squash. s: its slow growth. glow: the core.
    const REST = { tilt: 20, k: 0.86, s: 1, glow: 0 };
    const st = { ...REST };
    const paint = () => {
      shell.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.tilt)}) scale(${f(st.s)} ${f(st.s * st.k)}) translate(${-C[0]} ${-C[1]})`);
      inner.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
      spark.setAttribute('r', f(9 + 5 * st.glow));
    };
    paint();
    if (reduce) return still;
    const tw = mover(gsap, st, paint);
    // The pointer turns the shell and tips it toward or away.
    const aim = p => p && tw({ tilt: REST.tilt + clamp((p[0] - C[0]) * 0.4, -24, 24), k: clamp(REST.k - Math.abs(p[1] - C[1]) * 0.006, 0.6, 0.96) }, 2);
    return {
      enter(p) { tw({ s: 1.05, glow: 1 }, 2.6, 'power1.inOut'); aim(p); },
      move: aim,
      leave() { tw({ ...REST }, 2.2, 'power2.inOut'); },
    };
  };
  return { attrs, markup, draw };
}
