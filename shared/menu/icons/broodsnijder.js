// Menu icon: broodsnijder. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'broodsnijder');
  // Bread Machine: a tin loaf under five steel wires (icon spike broodsnijder-1, A).
  // Near the pointer the wires run down through the loaf and it opens into slices.
  // The pointer's side leans the slices, each a little after the one in front.
  {
    const { f, clamp, lg, blur, light, clock, hook } = kit;
    const svg = $('broodsnijder').querySelector('svg'), u = 'bsn-';
    const CRUST = [[0, 'oklch(0.76 0.14 72)'], [0.55, 'oklch(0.62 0.14 58)'], [1, 'oklch(0.44 0.11 46)']];
    const SIDE = [[0, 'oklch(0.7 0.14 68)'], [0.5, 'oklch(0.54 0.13 54)'], [1, 'oklch(0.36 0.09 44)']];
    const CRUMB = [[0, 'oklch(0.97 0.035 92)'], [1, 'oklch(0.87 0.07 82)']];
    const STEEL = [[0, 'oklch(0.95 0.008 250)'], [0.5, 'oklch(0.78 0.012 250)'], [1, 'oklch(0.6 0.016 250)']];
    // One slice, face on: a square body with a domed, wider top.
    const FACE = 'M-20 20V-4C-26 -6 -26 -20 -15 -20H15C26 -20 26 -6 20 -4V20Z';
    const INNER = 'M-16 17V-2C-21 -5 -20 -16 -13 -16H13C20 -16 21 -5 16 -2V17Z';
    // The face stands in the plane of the right-going axis, at 30 degrees.
    const SKEW = 'matrix(0.866 0.5 0 1 0 0)';
    // One slice of depth runs up and right on the page: DEP. Inside the skewed face that is (8, -8).
    const N = 6, DEP = [6.93, -4], OX = 42, OY = 88;
    // One wire per cut: it stands above the loaf, then runs down through it.
    const WIRE = [-68, -24], DROP = 40;
    const thick = (d, n, fill) => Array.from({ length: n }, (_, k) => `<path d="${d}" transform="translate(${f(8 - (8 * k) / (n - 1))} ${f(-8 + (8 * k) / (n - 1))})" fill="${fill}"/>`).join('');
    svg.dataset.box = '19.5 4 86.5 110';
    let art = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${lg(`${u}crust`, CRUST)}${lg(`${u}side`, SIDE)}${lg(`${u}crumb`, CRUMB)}${lg(`${u}steel`, STEEL, `gradientUnits="userSpaceOnUse" x1="0" y1="${WIRE[0]}" x2="0" y2="${WIRE[1]}"`)}</defs>
      <path d="M24 112L62 134L104 110L66 88Z" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#${u}b)" transform="translate(4 -14)"/>`;
    // Back to front: a slice, then the wire in front of it.
    for (let i = N - 1; i >= 0; i--) {
      art += `<g class="bsn-sl"><g transform="${SKEW}">${thick(FACE, 17, `url(#${u}side)`)}
        <path d="${FACE}" fill="url(#${u}crust)"/><path d="${INNER}" fill="url(#${u}crumb)"/>
        ${i === 0 ? `<path d="${FACE}" fill="url(#${u}lit)"/><path d="${FACE}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>` : ''}</g></g>`;
      if (i > 0) art += `<g class="bsn-wire"><path d="M0 ${WIRE[0]}V${WIRE[1]}" stroke="url(#${u}steel)" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>`;
    }
    svg.innerHTML = art;
    const sl = [...svg.querySelectorAll('.bsn-sl')].reverse(), wires = [...svg.querySelectorAll('.bsn-wire')].reverse();
    // c: how far the wires are down; sp: how far the loaf is open.
    const st = { sp: 0, spV: 0, c: 0, lean: 0, leanTo: 0, live: false };
    const a = sl.map(() => ({ t: 0, v: 0 }));
    const draw = () => {
      // The wires shake on the way down.
      const e = st.c * st.c * (3 - 2 * st.c), buzz = Math.sin(st.c * 50) * 1.4 * Math.sin(Math.PI * st.c);
      sl.forEach((g, i) => {
        const d = i * (1 + 0.5 * st.sp) - (N - 1) * 0.25 * st.sp;
        g.setAttribute('transform', `translate(${f(OX + d * DEP[0])} ${f(OY + d * DEP[1])}) rotate(${f(a[i].t)} 0 20)`);
      });
      // Each wire stays in its gap as the slices open.
      wires.forEach((g, i) => {
        const d = (i + 0.5) * (1 + 0.5 * st.sp) - (N - 1) * 0.25 * st.sp;
        g.setAttribute('transform', `translate(${f(OX + d * DEP[0] + (i % 2 ? buzz : -buzz))} ${f(OY + d * DEP[1] + e * DROP)})`);
      });
    };
    const lp = clock(() => {
      st.c = clamp(st.c + (st.live ? 1 : -1) / 14);
      // The slices open only when the wires are most of the way through.
      const want = st.live && st.c > 0.7 ? 1 : st.live ? st.sp : 0;
      st.spV = (st.spV + (want - st.sp) * 0.14) * 0.74;
      st.sp += st.spV;
      st.lean += (st.leanTo - st.lean) * 0.2;
      let busy = (st.live ? st.c < 1 : st.c > 0) || Math.abs(st.spV) > 0.003 || Math.abs(want - st.sp) > 0.005;
      a.forEach((s, i) => {
        const to = st.lean * st.sp * (1 + i * 0.12);
        s.v = (s.v + (to - s.t) * (0.16 - i * 0.012)) * 0.8;
        s.t += s.v;
        if (Math.abs(s.v) > 0.02 || Math.abs(to - s.t) > 0.05) busy = true;
      });
      draw();
      if (!busy) lp.stop();
    });
    draw();
    const lean = p => { st.leanTo = clamp((p[0] - 64) / 40, -1, 1) * 9; lp.start(); };
    hook('broodsnijder', {
      enter(p) { st.live = true; lp.start(); if (p) lean(p); },
      move(p) { if (p) lean(p); },
      leave() { st.live = false; st.leanTo = 0; lp.start(); },
    }, { period: 3.2, at: t => [64 + 30 * Math.sin(t), 60] });
  }
  return toys["broodsnijder"];
}
