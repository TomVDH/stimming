// Icon candidate: Star Chart, Twin. A blue star and a gold star circle each other; their light mixes.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], TILT = -16 * Math.PI / 180;
const f = n => +n.toFixed(2);
// The pair: reach from the shared centre, size, colours. The heavier blue star swings less.
const PAIR = [
  { id: 'b', a: 14, r: 1.3, glow: 'oklch(0.93 0.06 235)', haze: 'oklch(0.6 0.1 245)' },
  { id: 'g', a: 26, r: 1, glow: 'oklch(0.92 0.09 80)', haze: 'oklch(0.6 0.1 60)' },
];
const star = s => `<g class="star" data-who="${s.id}">
  <circle r="${f(34 * s.r)}" fill="url(#sc6t-g${s.id})" opacity="0.45"/>
  <circle r="${f(17 * s.r)}" fill="url(#sc6t-g${s.id})"/>
  <ellipse rx="${f(30 * s.r)}" ry="${f(2.2 * s.r)}" fill="url(#sc6t-g${s.id})"/>
  <circle r="${f(4.6 * s.r)}" fill="#fff"/>
</g>`;

export const markup = `<defs>
  ${PAIR.map(s => `<radialGradient id="sc6t-h${s.id}" class="hz" data-who="${s.id}" gradientUnits="userSpaceOnUse" r="56"><stop offset="0" style="stop-color: ${s.haze}; stop-opacity: 0.6"/><stop offset="0.45" style="stop-color: ${s.haze}; stop-opacity: 0.2"/><stop offset="1" style="stop-color: ${s.haze}; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6t-g${s.id}"><stop offset="0" style="stop-color: #fff"/><stop offset="0.22" style="stop-color: ${s.glow}; stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: ${s.glow}; stop-opacity: 0.2"/><stop offset="1" style="stop-color: ${s.glow}; stop-opacity: 0"/></radialGradient>`).join('')}
</defs>
<!-- Each star lights the space round it; where the two meet, the colours mix. -->
${PAIR.map(s => `<rect x="0" y="0" width="128" height="128" fill="url(#sc6t-h${s.id})" style="mix-blend-mode: screen"/>`).join('')}
<g class="pair">${PAIR.map(star).join('')}</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pair = svg.querySelector('.pair'), stars = [...svg.querySelectorAll('.star')], hz = [...svg.querySelectorAll('.hz')];
  // run: the orbit, in turns. k: how open we see it. b: the light.
  const REST = { k: 0.42, b: 0 };
  const st = { ...REST, run: 0.08 };
  let front = null;
  const paint = () => {
    const ph = 2 * Math.PI * st.run;
    const pos = {}, depth = {};
    PAIR.forEach((s, i) => {
      const sg = i ? -1 : 1, x = sg * s.a * Math.cos(ph), y = sg * s.a * Math.sin(ph) * st.k;
      pos[s.id] = [C[0] + x * Math.cos(TILT) - y * Math.sin(TILT), C[1] + x * Math.sin(TILT) + y * Math.cos(TILT)];
      depth[s.id] = sg * Math.sin(ph);
    });
    stars.forEach(e => {
      const id = e.dataset.who, p = pos[id], s = 1 + 0.1 * depth[id] * (1 - st.k) + 0.15 * st.b;
      e.setAttribute('transform', `translate(${f(p[0])} ${f(p[1])}) scale(${f(s)})`);
    });
    hz.forEach(e => { const p = pos[e.dataset.who]; e.setAttribute('cx', f(p[0])); e.setAttribute('cy', f(p[1])); e.setAttribute('r', f(56 + 10 * st.b)); });
    // The nearer star passes in front.
    const near = depth.b > 0 ? 'b' : 'g';
    if (near !== front) { front = near; pair.appendChild(stars.find(e => e.dataset.who === near)); }
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low tips the orbit open or edge on.
  const aim = p => p && tw({ k: clamp(0.15 + Math.abs(p[1] - C[1]) / 70, 0.15, 0.8) }, 2.6, 'power2.inOut');
  let orbit = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      // One slow turn every nine seconds; each loop is a whole turn.
      orbit ??= gsap.to(st, { run: '+=1', duration: 9, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      orbit?.kill(); orbit = null;
      // The pair coasts on to its rest place as the light settles.
      tw({ ...REST, run: Math.ceil(st.run - 0.08) + 0.08 }, 3.2, 'power2.out');
    },
  };
}
