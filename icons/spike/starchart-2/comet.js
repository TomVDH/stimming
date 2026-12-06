// Icon candidate: Star Chart, Comet. A heavy comet head; two long tails stream away from the sun.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 10 108 108' };

const C = [64, 64], RH = 11, BACK = 30;
// Each tail runs along +x from the head; the group turns it.
const DUST = 'M0 -10Q40 -24 88 -34L88 34Q40 24 0 10Z';
const DUSTW = 'M0 -14Q44 -34 92 -46L92 46Q44 34 0 14Z';
const ION = 'M0 -4.5L94 -10L94 10L0 4.5Z';
const IONW = 'M0 -7L94 -17L94 17L0 7Z';

export const markup = `<defs>
  <linearGradient id="scc-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scc-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-coma" cx="0.28" cy="0.5" r="0.85"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.95 0.04 210)"/><stop offset="1" style="stop-color: oklch(0.66 0.09 230)"/></radialGradient>
  <linearGradient id="scc-dust" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.97 0.04 88)"/><stop offset="0.45" style="stop-color: oklch(0.86 0.07 78); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.6 0.08 60); stop-opacity: 0"/></linearGradient>
  <linearGradient id="scc-ion" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.97 0.04 220)"/><stop offset="0.55" style="stop-color: oklch(0.8 0.1 230); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.6 0.12 245); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scc-fog"><stop offset="0" style="stop-color: oklch(0.58 0.04 230); stop-opacity: 0.45"/><stop offset="0.6" style="stop-color: oklch(0.34 0.03 240); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-plume" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(92 40)"><stop offset="0" style="stop-color: oklch(0.97 0.04 88); stop-opacity: 0.85"/><stop offset="0.45" style="stop-color: oklch(0.86 0.07 78); stop-opacity: 0.42"/><stop offset="1" style="stop-color: oklch(0.6 0.08 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-ionw" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(98 15)"><stop offset="0" style="stop-color: oklch(0.95 0.05 220); stop-opacity: 0.6"/><stop offset="0.5" style="stop-color: oklch(0.8 0.1 230); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.6 0.12 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-halo"><stop offset="0.35" style="stop-color: oklch(0.92 0.05 215)"/><stop offset="1" style="stop-color: oklch(0.7 0.06 225); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse class="fog" cx="${C[0]}" cy="${C[1]}" rx="60" ry="54" fill="url(#scc-fog)"/>
<g class="dust"><g class="reach">
  <path d="${DUSTW}" fill="url(#scc-plume)"/>
  <path d="${DUST}" fill="url(#scc-dust)" opacity="0.45" transform="scale(1 0.5)"/>
</g></g>
<g class="ion"><g class="reach">
  <path d="${IONW}" fill="url(#scc-ionw)"/>
  <path class="hard" d="${ION}" fill="url(#scc-ion)"/>
</g></g>
<g class="head">
  <circle class="halo" r="${RH * 2.6}" fill="url(#scc-halo)" opacity="0.35"/>
  <g class="face"><circle r="${RH}" fill="url(#scc-coma)"/></g>
  <circle r="${RH}" fill="url(#scc-lit)"/>
  <circle r="${RH}" fill="none" stroke="url(#scc-rim)" stroke-width="2"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const DEG = Math.PI / 180;
  const dust = svg.querySelector('.dust'), ion = svg.querySelector('.ion'), reach = [...svg.querySelectorAll('.reach')];
  const head = svg.querySelector('.head'), face = svg.querySelector('.face'), halo = svg.querySelector('.halo');
  const fog = svg.querySelector('.fog'), hard = svg.querySelector('.hard');
  // a: the ion tail, straight away from the sun. b: the dust tail, which lags. len: tail reach. glow: the sun's heat.
  // w and puff belong to the loop while the pointer stays.
  const REST = { a: 38, b: 50, len: 0.86, glow: 0 };
  const st = { ...REST, w: 0, puff: 0 };
  const paint = () => {
    const r = st.a * DEG, hx = C[0] - BACK * Math.cos(r), hy = C[1] - BACK * Math.sin(r);
    head.setAttribute('transform', `translate(${f(hx)} ${f(hy)})`);
    face.setAttribute('transform', `rotate(${f(st.a)})`);
    // The solar wind flicks the ion tail fast; the heavy dust tail sways slowly.
    const wv = 2 * Math.PI * st.w;
    ion.setAttribute('transform', `translate(${f(hx)} ${f(hy)}) rotate(${f(st.a + 3 * Math.sin(wv * 3) * st.glow)})`);
    dust.setAttribute('transform', `translate(${f(hx)} ${f(hy)}) rotate(${f(st.b + 2.5 * Math.sin(wv) * st.glow)})`);
    reach[0].setAttribute('transform', `scale(${f(st.len)} 1)`);
    reach[1].setAttribute('transform', `scale(${f(st.len * (1 + 0.07 * st.puff * st.glow))} 1)`);
    halo.setAttribute('opacity', f(0.45 + 0.4 * st.glow + 0.15 * st.puff * st.glow));
    hard.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
    fog.setAttribute('opacity', f(0.65 + 0.35 * st.glow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // An angle near the current one, so a turn takes the shorter way.
  const near = (t, from) => {
    while (t - from > 180) t -= 360;
    while (t - from < -180) t += 360;
    return t;
  };
  // The pointer is the sun: the head turns to it, the tails stream away.
  const aim = p => {
    if (!p) return;
    const dx = C[0] - p[0], dy = C[1] - p[1];
    if (dx * dx + dy * dy < 64) return;
    const t = Math.atan2(dy, dx) / DEG;
    // A nearer sun drives longer tails.
    tw({ len: Math.max(0.9, Math.min(1.15, 1.25 - Math.hypot(dx, dy) / 120)) }, 2.2, 'power1.inOut');
    gsap.to(st, { a: near(t, st.a), duration: 1.6, ease: 'power2.out', overwrite: 'auto', onUpdate: paint });
    gsap.to(st, { b: near(t, st.b), duration: 2.5, ease: 'power2.out', overwrite: 'auto', onUpdate: paint });
  };
  let run = null;
  return {
    enter(p) {
      tw({ len: 1, glow: 1 }, 2.2, 'power1.inOut');
      aim(p);
      // While the pointer stays, the tails stir and the coma puffs.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .fromTo(st, { w: 0 }, { w: 1, duration: 9, ease: 'none' }, 0)
        .to(st, { puff: 1, duration: 2.25, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      gsap.killTweensOf(st);
      gsap.to(st, { ...REST, a: near(REST.a, st.a), b: near(REST.b, st.b), duration: 2.2, ease: 'power2.inOut', onUpdate: paint });
    },
  };
}
