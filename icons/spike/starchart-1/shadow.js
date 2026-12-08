// Icon candidate: Star Chart, Shadow. A vast, quiet black hole with one hard ring of light.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 38;
const half = (y0, h) => `<rect x="-20" y="${y0}" width="168" height="${h}"/>`;
const disk = cls => `<ellipse class="disk ${cls}" cx="${C[0]}" cy="${C[1]}" rx="58" fill="url(#scs-disk)"/>`;

export const markup = `<defs>
  <linearGradient id="scs-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scs-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.1"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scs-body" cx="0.38" cy="0.34" r="0.75"><stop offset="0" style="stop-color: oklch(0.16 0.012 270)"/><stop offset="1" style="stop-color: oklch(0.04 0.004 270)"/></radialGradient>
  <radialGradient id="scs-haze"><stop offset="0.45" style="stop-color: oklch(0.72 0.13 62); stop-opacity: 0.55"/><stop offset="0.7" style="stop-color: oklch(0.5 0.12 45); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.3 0.08 35); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scs-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.6 0.13 48)"/><stop offset="0.6" style="stop-color: oklch(0.88 0.1 78)"/><stop offset="1" style="stop-color: oklch(0.99 0.03 92)"/></linearGradient>
  <linearGradient id="scs-disk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.55 0.13 45); stop-opacity: 0"/><stop offset="0.3" style="stop-color: oklch(0.8 0.12 70)"/><stop offset="0.75" style="stop-color: oklch(0.97 0.05 88)"/><stop offset="1" style="stop-color: oklch(0.9 0.1 80); stop-opacity: 0"/></linearGradient>
  <clipPath id="scs-back">${half(-20, 84)}</clipPath>
  <clipPath id="scs-front">${half(64, 84)}</clipPath>
  <filter id="scs-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<circle class="haze" cx="${C[0]}" cy="${C[1]}" r="62" fill="url(#scs-haze)"/>
<g class="tilt"><g clip-path="url(#scs-back)">${disk('back')}</g></g>
<g class="spin">
  <circle class="bloom" cx="${C[0]}" cy="${C[1]}" r="${R + 4}" fill="none" stroke="url(#scs-ring)" stroke-width="8" opacity="0.5" filter="url(#scs-soft)"/>
  <circle class="ring" cx="${C[0]}" cy="${C[1]}" r="${R + 2.4}" fill="none" stroke="url(#scs-ring)" stroke-width="2.6"/>
</g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scs-body)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scs-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#scs-rim)" stroke-width="2"/>
<g class="tilt"><g clip-path="url(#scs-front)">${disk('front')}</g></g>
<circle cx="20" cy="108" r="5" fill="oklch(0.95 0.03 90)" opacity="0.3" filter="url(#scs-soft)"/>
<circle cx="20" cy="108" r="1.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const spin = svg.querySelector('.spin'), ring = svg.querySelector('.ring'), bloom = svg.querySelector('.bloom');
  const tilts = [...svg.querySelectorAll('.tilt')], disks = [...svg.querySelectorAll('.disk')], haze = svg.querySelector('.haze');
  // a: the bright side of the ring. band: the disk's half height. tilt: the disk's lean.
  const REST = { a: -30, band: 2.2, tilt: -6, glow: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The ring's hot side wanders slowly while hovered.
    spin.setAttribute('transform', `rotate(${f(st.a + 6 * Math.sin(2 * Math.PI * st.run) * st.glow)} ${C[0]} ${C[1]})`);
    ring.setAttribute('stroke-width', f(2.6 + 1.2 * st.glow));
    bloom.setAttribute('opacity', f(0.45 + 0.45 * st.glow));
    tilts.forEach(t => t.setAttribute('transform', `rotate(${f(st.tilt)} ${C[0]} ${C[1]})`));
    disks.forEach(d => d.setAttribute('ry', f(st.band)));
    haze.setAttribute('opacity', f(0.65 + 0.35 * st.glow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The ring's bright side turns to the pointer; the disk leans with its height.
  const aim = p => {
    if (!p) return;
    let t = Math.atan2(p[1] - C[1], p[0] - C[0]) * 180 / Math.PI;
    while (t - st.a > 180) t -= 360;
    while (t - st.a < -180) t += 360;
    tw({ a: t, tilt: clamp(-(p[1] - C[1]) * 0.2, -12, 12) }, 1.8);
  };
  let loop = null;
  return {
    enter(p) {
      tw({ band: 4.4, glow: 1 }, 2.4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 16, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      let a = REST.a;
      while (a - st.a > 180) a -= 360;
      while (a - st.a < -180) a += 360;
      tw({ ...REST, a }, 2.2, 'power2.inOut');
    },
  };
}
