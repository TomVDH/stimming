// Icon candidate: Star Chart, Zeta Ophiuchi. A runaway star drives a vast red bow shock ahead of it.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 10 108 108' };

const C = [64, 64], BACK = 20, RS = 8, TMAX = 100;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// Wilkin's bow shock: the distance at angle t from the apex, for stand-off r0.
const wilkin = (t, r0) => {
  const a = Math.abs(t) * DEG;
  return a < 1e-3 ? r0 : r0 * Math.sqrt(3 * (1 - a / Math.tan(a))) / Math.sin(a);
};
// One shell of the shock round the star, heading +x. lo and hi set its inner and outer edge.
// ph moves the ripple along the shell.
const shell = (r0, lo, hi, ripple = 0, k = 6, ph = 0) => {
  const out = [], back = [];
  for (let i = 0; i <= 40; i++) {
    const t = -TMAX + i * 2 * TMAX / 40, w = 1 - (t / TMAX) ** 2;
    const r = wilkin(t, r0) * (1 + ripple * Math.sin(t * DEG * k + ph)), a = t * DEG;
    const p = s => `${f(-BACK + r * s * Math.cos(a))} ${f(r * s * Math.sin(a))}`;
    out.push(p(1 + hi * w)); back.unshift(p(1 - lo * w));
  }
  return `M${out.join('L')}L${back.join('L')}Z`;
};

export const markup = `<defs>
  <linearGradient id="scz-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scz-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.4"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-body" cx="0.42" cy="0.4" r="0.65"><stop offset="0" style="stop-color: #fff"/><stop offset="0.45" style="stop-color: oklch(0.86 0.08 270)"/><stop offset="1" style="stop-color: oklch(0.52 0.16 280)"/></radialGradient>
  <radialGradient id="scz-halo"><stop offset="0.2" style="stop-color: oklch(0.85 0.1 275); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.5 0.12 280); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-arc" class="arcg" gradientUnits="userSpaceOnUse" cy="0" r="66"><stop offset="0" style="stop-color: oklch(0.82 0.16 45)"/><stop offset="0.35" style="stop-color: oklch(0.62 0.2 30); stop-opacity: 0.85"/><stop offset="0.75" style="stop-color: oklch(0.45 0.16 25); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.35 0.12 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-fil" class="filg" gradientUnits="userSpaceOnUse" cy="0" r="70"><stop offset="0" style="stop-color: oklch(0.9 0.1 60); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.7 0.16 40); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.5 0.14 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-swept" class="sweptg" gradientUnits="userSpaceOnUse" cy="0" r="46"><stop offset="0" style="stop-color: oklch(0.55 0.15 30); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.3 0.08 28); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-haze"><stop offset="0" style="stop-color: oklch(0.42 0.1 28); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.26 0.05 30); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 270); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="${C[0]}" cy="${C[1]}" rx="62" ry="58" fill="url(#scz-haze)"/>
<g class="head">
  <path class="swept" fill="url(#scz-swept)"/>
  <path class="outer" fill="url(#scz-arc)" opacity="0.3"/>
  <path class="arc" fill="url(#scz-arc)"/>
  <path class="inner" fill="url(#scz-fil)"/>
  <circle class="halo" cx="${-BACK}" r="${RS * 3}" fill="url(#scz-halo)"/>
  <g class="spin">
    <ellipse cx="${-BACK}" rx="${RS * 1.08}" ry="${RS * 0.94}" fill="url(#scz-body)"/>
    <ellipse cx="${-BACK}" rx="${RS * 1.08}" ry="${RS * 0.94}" fill="url(#scz-lit)"/>
    <ellipse cx="${-BACK}" rx="${RS * 1.08}" ry="${RS * 0.94}" fill="none" stroke="url(#scz-rim)" stroke-width="2"/>
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const head = svg.querySelector('.head'), spin = svg.querySelector('.spin'), halo = svg.querySelector('.halo');
  const arc = svg.querySelector('.arc'), inner = svg.querySelector('.inner'), outer = svg.querySelector('.outer'), swept = svg.querySelector('.swept');
  const grads = [...svg.querySelectorAll('.arcg, .filg, .sweptg')];
  // a: heading in degrees. r0: the shock's stand-off. heat: its glow. ripple: the filaments' wave.
  // ph and breath belong to the loop while the pointer stays.
  const REST = { a: -135, r0: 25, heat: 0, ripple: 0.03, ph: 0, breath: 0 };
  const st = { ...REST };
  const paint = () => {
    head.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a)})`);
    // The star stays upright while its heading turns.
    spin.setAttribute('transform', `rotate(${f(-st.a)} ${-BACK} 0)`);
    const r0 = st.r0 + st.breath;
    arc.setAttribute('d', shell(r0, 0.3, 0.34));
    inner.setAttribute('d', shell(r0 * 0.98, 0.1, 0.08, st.ripple, 6, st.ph));
    outer.setAttribute('d', shell(r0 * 1.3, 0.12, 0.3, -st.ripple, 5, -st.ph * 0.7));
    swept.setAttribute('d', shell(r0, 1, -0.2));
    // Every glow centres on the apex, so the wings fade behind.
    const apex = f(-BACK + r0);
    grads.forEach(g => g.setAttribute('cx', apex));
    arc.setAttribute('opacity', f(0.8 + 0.2 * st.heat));
    inner.setAttribute('opacity', f(0.55 + 0.45 * st.heat));
    halo.setAttribute('opacity', f(0.7 + 0.3 * st.heat));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const near = (t, from) => {
    while (t - from > 180) t -= 360;
    while (t - from < -180) t += 360;
    return t;
  };
  // The star turns its heading to the pointer; the shock swings ahead of it.
  // A near pointer packs the shock closer, as if the star runs harder.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1], d = Math.hypot(dx, dy);
    if (d < 10) return;
    tw({ a: near(Math.atan2(dy, dx) / DEG, st.a), r0: clamp(17 + d * 0.09, 19, 23) }, 2.2, 'power2.inOut');
  };
  let run = null;
  return {
    enter(p) {
      tw({ r0: 21, heat: 1, ripple: clamp(REST.ripple * 1.6, 0, 0.06) }, 2.4, 'power1.inOut');
      aim(p);
      // While the pointer stays, waves run along the shock and it breathes.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .to(st, { ph: `+=${2 * Math.PI}`, duration: 7, ease: 'none' }, 0)
        .to(st, { breath: 1.2, duration: 3.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      tw({ ...REST, a: near(REST.a, st.a), ph: st.ph + 0.3 }, 2.4, 'power2.inOut');
    },
  };
}
