// Icon candidate: Star Chart, Crab Nebula. A tiny pulsar at the heart of a vast remnant.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 16 110 96' };

const C = [64, 64], TILT = -28;
const f = n => +n.toFixed(2);
// The remnant's ragged outline: an oval with a few slow lobes.
const OUT = (() => {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    const r = 1 + 0.07 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a + 2.3) + 0.035 * Math.sin(8 * a + 0.4);
    pts.push(`${f(C[0] + 54 * r * Math.cos(a))} ${f(C[1] + 40 * r * Math.sin(a))}`);
  }
  return `M${pts.join('L')}Z`;
})();
// Filament knots: torn patches that crowd the shell, never a regular pattern.
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const KNOTS = Array.from({ length: 15 }, (_, i) => {
  const a = i / 15 * Math.PI * 2 + (hash(i) - 0.5) * 0.5, r = 0.62 + 0.3 * hash(i + 40);
  return { x: f(C[0] + 54 * r * Math.cos(a)), y: f(C[1] + 40 * r * Math.sin(a)), rx: f(8 + 9 * hash(i + 7)), ry: f(3 + 3.5 * hash(i + 19)), t: f(a * 180 / Math.PI + 90 + (hash(i + 3) - 0.5) * 70), o: f(0.45 + 0.5 * hash(i + 11)) };
});

// Dark dust lanes cross the glow.
const LANES = Array.from({ length: 6 }, (_, i) => {
  const a = i * 1.1 + hash(i + 60) * 0.6, r = 14 + 22 * hash(i + 70);
  return { x: f(C[0] + r * Math.cos(a)), y: f(C[1] + r * 0.75 * Math.sin(a)), rx: f(10 + 8 * hash(i + 80)), ry: f(1.6 + 1.6 * hash(i + 90)), t: f(a * 180 / Math.PI + 70 + 40 * hash(i + 99)) };
});

export const markup = `<defs>
  <linearGradient id="scn-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scn-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.16"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-body" cx="0.5" cy="0.5" r="0.55"><stop offset="0" style="stop-color: oklch(0.7 0.1 245)"/><stop offset="0.3" style="stop-color: oklch(0.4 0.12 275)"/><stop offset="0.62" style="stop-color: oklch(0.26 0.09 300)"/><stop offset="0.86" style="stop-color: oklch(0.32 0.12 22)"/><stop offset="1" style="stop-color: oklch(0.24 0.09 28)"/></radialGradient>
  <radialGradient id="scn-glow" class="glowg" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.04 230)"/><stop offset="0.4" style="stop-color: oklch(0.8 0.1 245); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.6 0.12 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-fil"><stop offset="0" style="stop-color: oklch(0.8 0.15 50)"/><stop offset="0.5" style="stop-color: oklch(0.62 0.19 32); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.5 0.17 28); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-wisp"><stop offset="0.55" style="stop-color: oklch(0.92 0.06 230); stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.92 0.06 230); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.92 0.06 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-halo"><stop offset="0.5" style="stop-color: oklch(0.42 0.12 28); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.3 0.08 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.95 0.04 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scn-lane"><stop offset="0" style="stop-color: oklch(0.12 0.04 300); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.12 0.04 300); stop-opacity: 0"/></radialGradient>
  <clipPath id="scn-clip"><path d="${OUT}"/></clipPath>
</defs>
<ellipse cx="${C[0]}" cy="${C[1]}" rx="66" ry="52" fill="url(#scn-halo)" transform="rotate(${TILT} ${C[0]} ${C[1]})"/>
<g class="turn"><g transform="rotate(${TILT} ${C[0]} ${C[1]})">
  <path d="${OUT}" fill="url(#scn-body)"/>
  <g clip-path="url(#scn-clip)">
    <g class="fils" opacity="0.7">${KNOTS.map(k => `<ellipse cx="${k.x}" cy="${k.y}" rx="${k.rx}" ry="${k.ry}" transform="rotate(${k.t} ${k.x} ${k.y})" fill="url(#scn-fil)" opacity="${k.o}"/>`).join('')}</g>
    <ellipse class="glow" cx="${C[0]}" cy="${C[1]}" rx="30" ry="22" fill="url(#scn-glow)"/>
    <g class="lanes">${LANES.map(k => `<ellipse cx="${k.x}" cy="${k.y}" rx="${k.rx}" ry="${k.ry}" transform="rotate(${k.t} ${k.x} ${k.y})" fill="url(#scn-lane)"/>`).join('')}</g>
    <ellipse class="wisp" cx="${C[0]}" cy="${C[1]}" rx="20" ry="13" fill="url(#scn-wisp)" opacity="0"/>
    <ellipse class="wisp" cx="${C[0]}" cy="${C[1]}" rx="20" ry="13" fill="url(#scn-wisp)" opacity="0"/>
  </g>
  <path d="${OUT}" fill="url(#scn-lit)"/>
  <path d="${OUT}" fill="none" stroke="url(#scn-rim)" stroke-width="2" stroke-linejoin="round"/>
  <!-- A hard edge line, then a faint outline just outside it. -->
  <path d="${OUT}" fill="none" stroke="oklch(0.8 0.12 35)" stroke-width="0.9" stroke-linejoin="round" opacity="0.4"/>
  <path class="ring2" d="${OUT}" fill="none" stroke="oklch(0.7 0.13 30)" stroke-width="0.8" stroke-linejoin="round" opacity="0.2" transform="translate(${C[0]} ${C[1]}) scale(1.07) translate(${-C[0]} ${-C[1]})"/>
  <!-- The pulsar's inner ring is two strokes, not a blur: a moving blur flickers. -->
  <ellipse cx="${C[0]}" cy="${C[1]}" rx="10" ry="3.6" fill="none" stroke="oklch(0.95 0.05 230)" stroke-width="3.5" opacity="0.12" transform="rotate(${-TILT - 8} ${C[0]} ${C[1]})"/>
  <ellipse class="torus" cx="${C[0]}" cy="${C[1]}" rx="10" ry="3.6" fill="none" stroke="oklch(0.97 0.04 230)" stroke-width="0.9" opacity="0.35" transform="rotate(${-TILT - 8} ${C[0]} ${C[1]})"/>
</g></g>
<circle class="star" cx="${C[0]}" cy="${C[1]}" r="7" fill="url(#scn-star)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="1.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const turn = svg.querySelector('.turn'), glow = svg.querySelector('.glow'), fils = svg.querySelector('.fils');
  const wisps = [...svg.querySelectorAll('.wisp')], star = svg.querySelector('.star');
  const torus = svg.querySelector('.torus'), lanes = svg.querySelector('.lanes');
  // a: the nebula's turn. sx: its depth squash. lit: the heart's light. g: its growth.
  // px, py: the pointer's parallax. w0, w1, beat: the loop while the pointer stays.
  const REST = { a: 0, sx: 1, lit: 0, g: 1, px: 0, py: 0 };
  const st = { ...REST, w0: 0, w1: 0, beat: 0 };
  const wisp = (e, t) => {
    const s = 0.5 + 1.6 * t;
    e.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(s)}) translate(${-C[0]} ${-C[1]})`);
    e.setAttribute('opacity', f(st.lit * Math.sin(Math.PI * t) * 0.9));
  };
  const paint = () => {
    turn.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a)}) scale(${f(st.sx * st.g)} ${f(st.g)}) translate(${-C[0]} ${-C[1]})`);
    glow.setAttribute('opacity', f(0.75 + 0.25 * st.lit));
    // The deep glow and the near filaments part a little, for depth.
    glow.setAttribute('transform', `translate(${f(st.px * 3)} ${f(st.py * 3)})`);
    fils.setAttribute('transform', `translate(${f(-st.px * 1.5)} ${f(-st.py * 1.5)})`);
    fils.setAttribute('opacity', f(0.75 + 0.25 * st.lit));
    lanes.setAttribute('transform', `translate(${f(-st.px * 2.2)} ${f(-st.py * 2.2)})`);
    torus.setAttribute('opacity', f(0.3 + 0.2 * st.lit + 0.1 * st.beat * st.lit));
    star.setAttribute('r', f(6 + 3 * st.lit + 2.5 * st.beat * st.lit));
    wisp(wisps[0], st.w0); wisp(wisps[1], st.w1);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the remnant a little, as if the eye moved round it.
  const aim = p => p && tw({
    a: clamp((p[0] - C[0]) * 0.25, -12, 12), sx: 1 - clamp(Math.abs(p[1] - C[1]) * 0.003, 0, 0.12),
    px: clamp((p[0] - C[0]) / 50, -1, 1), py: clamp((p[1] - C[1]) / 50, -1, 1),
  }, 2);
  let run = null, live = false;
  return {
    enter(p) {
      live = true;
      tw({ lit: 1, g: 1.04 }, 2.4, 'power1.inOut');
      // Wisps leave the pulsar one after another while the pointer stays.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .fromTo(st, { w0: 0 }, { w0: 1, duration: 3, ease: 'power1.out' }, 0)
        .fromTo(st, { w1: 0 }, { w1: 1, duration: 3, ease: 'power1.out' }, 1.5)
        // The pulsar beats softly, once per wisp.
        .to(st, { beat: 1, duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 0);
      aim(p);
    },
    move: aim,
    leave() {
      live = false;
      // The wisps stop once the heart has dimmed, unless the pointer came back.
      gsap.to(st, { ...REST, duration: 2.2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { if (!live) { run?.kill(); run = null; st.beat = 0; paint(); } } });
    },
  };
}
