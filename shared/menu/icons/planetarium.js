// Menu icon: Planetarium, Limb from the Star Chart icon round (Tom, 2026-12-06).
// A vast dark planet; its star rises at the edge.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 12 108 104' };

const C = [68, 70], R = 46;

export const markup = `<defs>
  <linearGradient id="plm-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="plm-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.16"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="plm-body" cx="0.3" cy="0.28" r="0.85"><stop offset="0" style="stop-color: oklch(0.34 0.03 250)"/><stop offset="0.45" style="stop-color: oklch(0.17 0.02 260)"/><stop offset="1" style="stop-color: oklch(0.08 0.01 265)"/></radialGradient>
  <radialGradient id="plm-haze"><stop offset="0" style="stop-color: oklch(0.86 0.1 75); stop-opacity: 0.7"/><stop offset="0.4" style="stop-color: oklch(0.62 0.12 55); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.08 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="plm-dawn" class="dawn" gradientUnits="userSpaceOnUse" r="70"><stop offset="0" style="stop-color: oklch(0.99 0.03 90)"/><stop offset="0.45" style="stop-color: oklch(0.86 0.12 75)"/><stop offset="1" style="stop-color: oklch(0.55 0.14 45); stop-opacity: 0"/></radialGradient>
  <radialGradient id="plm-sun"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.85 0.12 75); stop-opacity: 0"/></radialGradient>
</defs>
<g class="haze"><ellipse cx="34" cy="34" rx="40" ry="34" fill="url(#plm-haze)"/></g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#plm-body)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#plm-lit)"/>
<!-- The air glow is two wider crescents, not a blur: a moving blur flickers. -->
<g><path class="air" data-w="5" fill="url(#plm-dawn)" opacity="0.18"/><path class="air" data-w="2.5" fill="url(#plm-dawn)" opacity="0.3"/><path class="cres" fill="url(#plm-dawn)"/></g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#plm-rim)" stroke-width="2"/>
<g class="sun">
  <ellipse class="glow" rx="16" ry="16" fill="url(#plm-sun)"/>
  <ellipse class="flare" rx="30" ry="1.6" fill="url(#plm-sun)"/>
  <circle r="3.2" fill="#fff"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce, $ } = context(svg, 'planetarium');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;
  const cres = [...svg.querySelectorAll('.cres')], air = [...svg.querySelectorAll('.air')], dawn = svg.querySelector('.dawn');
  const sun = svg.querySelector('.sun'), glow = svg.querySelector('.glow'), flare = svg.querySelector('.flare');
  const haze = svg.querySelector('.haze');
  // a: dawn angle in degrees. k: crescent inner edge, 1 is a hairline. up: the sun's rise.
  const REST = { a: -128, k: 0.9, up: 0.35 };
  const st = { ...REST };
  // A crescent on the limb, faced to angle a.
  // rr is the outer radius; the air glow sits a little outside the limb.
  const crescent = (a, k, rr = R) => {
    const r = a * DEG, p = s => [C[0] + rr * Math.cos(r + s * 90 * DEG), C[1] + rr * Math.sin(r + s * 90 * DEG)];
    const [p1, p2] = [p(-1), p(1)];
    return `M${f(p1[0])} ${f(p1[1])}A${f(rr)} ${f(rr)} 0 0 1 ${f(p2[0])} ${f(p2[1])}A${f(rr * k)} ${f(rr)} ${f(a)} 0 0 ${f(p1[0])} ${f(p1[1])}Z`;
  };
  const paint = () => {
    const d = crescent(st.a, st.k);
    cres.forEach(c => c.setAttribute('d', d));
    // Each air crescent is w wider outside and 2w thicker in the middle.
    air.forEach(c => {
      const w = +c.dataset.w, rr = R + w;
      c.setAttribute('d', crescent(st.a, 1 - (R * (1 - st.k) + 2 * w) / rr, rr));
    });
    const r = st.a * DEG, lift = 1.5 + 3 * st.up;
    const x = C[0] + (R + lift) * Math.cos(r), y = C[1] + (R + lift) * Math.sin(r);
    // The dawn light fades along the limb away from the sun.
    dawn.setAttribute('cx', f(x)); dawn.setAttribute('cy', f(y));
    dawn.setAttribute('r', f(50 + 40 * st.up));
    // The flare stays horizontal wherever the sun sits (Tom).
    sun.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    glow.setAttribute('opacity', f(0.45 + 0.55 * st.up));
    flare.setAttribute('rx', f(16 + 22 * st.up));
    haze.setAttribute('opacity', f(0.5 + 0.5 * st.up));
    haze.setAttribute('transform', `rotate(${f(st.a - REST.a)} ${C[0]} ${C[1]})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer slides the dawn along the upper limb.
  const aim = p => p && tw({ a: clamp(Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG, -175, -15) }, 1.6);
  const rise = () => tw({ up: 1, k: 0.72 }, 2.2, 'power1.inOut');
  const settle = () => tw({ ...REST }, 2, 'power2.inOut');
  // The Lab calls play and rest and passes no pointer.
  // The tile's own listeners feed the pointer while the icon plays.
  const tile = $('planetarium');
  let live = false, at = null;
  const local = e => {
    const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
    return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
  };
  // This runs before the Lab's own enter, so play finds the point.
  tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
  tile.addEventListener('pointermove', e => { if (live && e.pointerType !== 'touch') aim(local(e)); });
  return {
    enter(p) {
      rise();
      aim(p);
    },
    move: aim,
    leave: settle,
    play() {
      live = true;
      rise();
      aim(at);
      return { kill() {} };
    },
    rest() {
      live = false;
      at = null;
      settle();
    },
  };
}
