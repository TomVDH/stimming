// Icon candidate: Star Chart, Collapse. A star dies in one flash; its light echoes off the dust.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [60, 64];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// A fixed scatter in 0..1, so every draw shows the same dust.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The dust lies in thin swirled strands round the star.
const STRANDS = Array.from({ length: 30 }, (_, i) => {
  const r0 = 16 + i * 1.5 + hash(i) * 3, a0 = hash(i + 20) * 360, span = 50 + hash(i + 40) * 120, s = hash(i + 60) * 6;
  const pts = Array.from({ length: 24 }, (_, j) => {
    const t = (a0 + span * j / 23) * DEG, r = r0 + 2.2 * Math.sin(2 * t + s) + 0.8 * Math.sin(5 * t - s);
    return `${f(C[0] + r * Math.cos(t))} ${f(C[1] + r * Math.sin(t))}`;
  });
  return [`M${pts.join('L')}`, 0.35 + hash(i + 80) * 0.9, 0.35 + 0.65 * hash(i + 90)];
});
const dust = () => STRANDS.map(([d, w, o]) => `<path d="${d}" stroke-width="${f(w)}" opacity="${f(o)}"/>`).join('');

export const markup = `<defs>
  <radialGradient id="scz-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.75" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="scz-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scz-x)"/></mask>
  <!-- The echo lights only the dust its ring of light has reached. -->
  <mask id="scz-echo" maskUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168">
    <circle class="echo" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="#fff" stroke-width="16" opacity="0.35"/>
    <circle class="echo" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="#fff" stroke-width="6"/>
  </mask>
  <radialGradient id="scz-dust" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="66"><stop offset="0.2" style="stop-color: oklch(0.9 0.05 70)"/><stop offset="0.6" style="stop-color: oklch(0.72 0.08 50)"/><stop offset="1" style="stop-color: oklch(0.5 0.08 35); stop-opacity: 0.2"/></radialGradient>
  <linearGradient id="scz-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.04 230)"/><stop offset="0.6" style="stop-color: oklch(0.9 0.05 235); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.85 0.05 240); stop-opacity: 0.12"/></linearGradient>
  <radialGradient id="scz-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.55 0.06 240); stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: oklch(0.3 0.04 250); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-flash" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="72"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.96 0.03 230); stop-opacity: 0.6"/><stop offset="0.6" style="stop-color: oklch(0.8 0.05 240); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.6 0.05 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-shell"><stop offset="0.6" style="stop-color: oklch(0.85 0.06 230); stop-opacity: 0"/><stop offset="0.92" style="stop-color: oklch(0.88 0.06 230); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.9 0.05 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 235); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.75 0.1 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scz-world" class="shade" r="0.75"><stop offset="0" style="stop-color: oklch(0.8 0.03 230)"/><stop offset="0.4" style="stop-color: oklch(0.35 0.03 240)"/><stop offset="1" style="stop-color: oklch(0.08 0.01 250)"/></radialGradient>
</defs>
<g mask="url(#scz-fade)">
  <circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#scz-haze)"/>
  <!-- The dust, dim, then the part of it the echo lights. -->
  <g fill="none" stroke="url(#scz-dust)" stroke-linecap="round">
    <g opacity="0.14">${dust()}</g>
    <g class="lit" mask="url(#scz-echo)">${dust()}</g>
  </g>
  <circle class="flash" cx="${C[0]}" cy="${C[1]}" r="72" fill="url(#scz-flash)" opacity="0"/>
  <!-- The shock: a hot shell, a soft band and a thin hard line. -->
  <g class="shock" opacity="0">
    <circle class="ring" data-k="1.06" cx="${C[0]}" cy="${C[1]}" fill="url(#scz-shell)"/>
    <circle class="ring" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="url(#scz-edge)" stroke-width="4" opacity="0.14"/>
    <circle class="ring" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="url(#scz-edge)" stroke-width="0.7" opacity="0.6"/>
    <circle class="ring" data-k="1.12" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="oklch(0.9 0.05 230)" stroke-width="0.4" opacity="0.25"/>
  </g>
</g>
<!-- One small world near the star, lit on its near side. -->
<circle cx="92" cy="76" r="2.4" fill="url(#scz-world)"/>
<g class="star">
  <circle class="glow" cx="${C[0]}" cy="${C[1]}" r="11" fill="url(#scz-star)"/>
  <ellipse class="flare" cx="${C[0]}" cy="${C[1]}" rx="22" ry="1" fill="url(#scz-star)"/>
  <circle class="core" cx="${C[0]}" cy="${C[1]}" r="2.6" fill="#fff"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rings = [...svg.querySelectorAll('.ring')], echoes = [...svg.querySelectorAll('.echo')];
  const shock = svg.querySelector('.shock'), flash = svg.querySelector('.flash'), lit = svg.querySelector('.lit');
  const glow = svg.querySelector('.glow'), flare = svg.querySelector('.flare'), core = svg.querySelector('.core');
  const shade = svg.querySelector('.shade'), dust = lit.parentNode;
  // flash: the blast of light. ring, shock: the shell's size and light. er, echo: the echo's reach and light. dead: the star is gone. run: the dust's drift, in loops.
  const REST = { flash: 0, shock: 0, echo: 0.35, er: 36, dead: 0 };
  const st = { ...REST, ring: 4, run: 0 };
  const paint = () => {
    // The dust drifts slowly round the dead star; the drift scales with dead.
    dust.setAttribute('transform', `rotate(${f(4 * st.dead * Math.sin(2 * Math.PI * st.run))} ${C[0]} ${C[1]})`);
    flash.setAttribute('opacity', f(st.flash));
    shock.setAttribute('opacity', f(st.shock));
    rings.forEach(e => e.setAttribute('r', f(st.ring * +(e.dataset.k || 1))));
    echoes.forEach(e => e.setAttribute('r', f(st.er)));
    lit.setAttribute('opacity', f(st.echo));
    // The star blazes, then only a small hot core stays.
    const b = st.flash, d = st.dead;
    glow.setAttribute('r', f((11 - 5 * d) * (1 + 1.6 * b)));
    flare.setAttribute('rx', f((22 - 8 * d) * (1 + 2 * b)));
    flare.setAttribute('ry', f(1 + 0.8 * b));
    core.setAttribute('r', f(2.6 - 1.2 * d + 1.4 * b));
    shade.setAttribute('cx', f(0.2 - 0.1 * b));
    shade.setAttribute('cy', f(0.3));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer sets how far the echo has run through the dust.
  const aim = p => p && tw({ er: clamp(Math.hypot(p[0] - C[0], p[1] - C[1]), 22, 56) }, 2.4, 'power2.inOut');
  let blast = null, loop = null;
  return {
    enter(p) {
      blast?.kill();
      // One flash: the light peaks fast, the shell runs out, the echo follows.
      blast = gsap.timeline({ onUpdate: paint })
        .set(st, { ring: 4, shock: 1 })
        .to(st, { flash: 1, dead: 1, duration: 0.35, ease: 'power2.out' })
        .to(st, { flash: 0.12, duration: 2.8, ease: 'power2.inOut' })
        .to(st, { ring: 34, duration: 4.2, ease: 'power3.out' }, 0)
        .to(st, { shock: 0.4, duration: 3, ease: 'power1.in' }, 1.2)
        .to(st, { echo: 1, duration: 2.4, ease: 'power1.inOut' }, 0.6);
      loop ??= gsap.to(st, { run: '+=1', duration: 24, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      blast?.kill(); blast = null;
      loop?.kill(); loop = null;
      // The shell fades out where it is; a new star steps back in.
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
