// Icon candidate: Deep Field, Mice. Two galaxies in a slow collision, each pulling out a long tail of stars.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [62, 56];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The pair: place from the shared centre (angle, reach), tail bearing, tail bend, tail length, body tilt.
const PAIR = [
  { id: 'a', a: 200, d: 15, t: 115, bend: 40, L: 62, tilt: -50, s: 1 },
  { id: 'b', a: 20, d: 15, t: 75, bend: -25, L: 44, tilt: 30, s: 0.85 },
];
// A tail: a soft band that bends as it runs out, widest midway.
const tail = (p, a0, bend, L, w0) => {
  const N = 14, l = [], r = [];
  let x = p[0], y = p[1];
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = (a0 + bend * s) * DEG, w = w0 * (0.35 + 1.1 * s * (1 - 0.55 * s));
    l.push(`${f(x - Math.sin(a) * w)} ${f(y + Math.cos(a) * w)}`); r.unshift(`${f(x + Math.sin(a) * w)} ${f(y - Math.cos(a) * w)}`);
    x += Math.cos(a) * L / N; y += Math.sin(a) * L / N;
  }
  return { d: `M${l.join('L')}L${r.join('L')}Z`, end: [x, y] };
};

export const markup = `<defs>
  <radialGradient id="sc7i-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1] + 8}" r="66"><stop offset="0" style="stop-color: oklch(0.42 0.06 250); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  ${PAIR.map(g => `<linearGradient id="sc7i-t${g.id}" class="tg" data-who="${g.id}" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.88 0.06 240); stop-opacity: 0.85"/><stop offset="0.6" style="stop-color: oklch(0.72 0.08 245); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.6 0.08 250); stop-opacity: 0"/></linearGradient>`).join('')}
  <radialGradient id="sc7i-body"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.93 0.06 80); stop-opacity: 0.95"/><stop offset="0.5" style="stop-color: oklch(0.8 0.07 240); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.65 0.08 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7i-burst"><stop offset="0" style="stop-color: oklch(0.85 0.12 350); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.7 0.14 350); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1] + 8}" r="66" fill="url(#sc7i-haze)"/>
${PAIR.map(g => `<path class="tl wide" data-who="${g.id}" fill="url(#sc7i-t${g.id})" opacity="0.5"/><path class="tl thin" data-who="${g.id}" fill="url(#sc7i-t${g.id})"/>`).join('')}
<!-- New stars light where the two meet. -->
<circle class="burst" r="16" fill="url(#sc7i-burst)" opacity="0.4"/>
${PAIR.map(g => `<ellipse class="gx" data-who="${g.id}" rx="${f(24 * g.s)}" ry="${f(13 * g.s)}" fill="url(#sc7i-body)"/>`).join('')}`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const by = (sel, id) => svg.querySelector(`${sel}[data-who="${id}"]`);
  const tails = [...svg.querySelectorAll('.tl')], burst = svg.querySelector('.burst');
  // k: how far the collision has run. a: the pair's turn round each other. b: the light.
  // run: the tails' sway, in loops.
  const REST = { k: 0, a: 0, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const pos = {};
    PAIR.forEach((g, i) => {
      const ang = (g.a + st.a + 22 * st.k) * DEG, d = g.d * (1 - 0.25 * st.k);
      const p = [C[0] + Math.cos(ang) * d, C[1] + Math.sin(ang) * d];
      pos[g.id] = p;
      by('.gx', g.id).setAttribute('transform', `translate(${f(p[0])} ${f(p[1])}) rotate(${f(g.tilt + st.a + 22 * st.k)})`);
      // Each tail sways a few degrees on its own beat; the sway scales with the light.
      const bend = g.bend * (1 + 0.3 * st.k) + 5 * st.b * Math.sin(2 * Math.PI * st.run + i * 2.2);
      const L = g.L * (1 + 0.3 * st.k), t = tail(p, g.t + st.a, bend, L, 5 * g.s);
      tails.filter(e => e.dataset.who === g.id).forEach(e => e.setAttribute('d', e.classList.contains('wide') ? tail(p, g.t + st.a, bend, L, 11 * g.s).d : t.d));
      const tg = by('.tg', g.id);
      tg.setAttribute('x1', f(p[0])); tg.setAttribute('y1', f(p[1])); tg.setAttribute('x2', f(t.end[0])); tg.setAttribute('y2', f(t.end[1]));
    });
    burst.setAttribute('cx', f((pos.a[0] + pos.b[0]) / 2)); burst.setAttribute('cy', f((pos.a[1] + pos.b[1]) / 2));
    burst.setAttribute('opacity', f(0.4 + 0.6 * st.k * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the pair a little round each other.
  const aim = p => p && tw({ a: clamp((p[0] - C[0]) * 0.15, -10, 10) }, 2.6, 'power2.inOut');
  let loop = null;
  return {
    // The two close in, their tails pull out, new stars light.
    enter(p) {
      tw({ b: 1, k: 1 }, 4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 3.2, 'power2.inOut');
    },
  };
}
