// Icon candidate: Star Chart, Eta Carinae. A brilliant star at the waist of two vast dust lobes.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 10 108 108' };

const C = [64, 64], AXIS = -135, L = 60;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// One lobe, out along +x from the star: a bulb with a narrow neck.
const LOBE = `M0 0C6 -4 12 -19 30 -22C48 -25 ${L} -15 ${L} 0C${L} 15 48 25 30 22C12 19 6 4 0 0Z`;
// Dust knots on a lobe's face: never a regular pattern.
const knots = k => Array.from({ length: 12 }, (_, i) => {
  const x = 14 + 42 * hash(i + k), y = (hash(i + k + 9) - 0.5) * 32 * Math.min(1, x / 28);
  const g = i % 3 ? 'knot' : 'lane';
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(5 + 6 * hash(i + k + 3))}" ry="${f(2.5 + 3.5 * hash(i + k + 5))}" transform="rotate(${f(hash(i + k + 7) * 180)} ${f(x)} ${f(y)})" fill="url(#scq-${g})" opacity="${f(0.45 + 0.5 * hash(i + k + 2))}"/>`;
}).join('');
const lobe = (side, k) => `<g class="lobe ${side}">
  <path d="${LOBE}" fill="url(#scq-${side})"/>
  <g clip-path="url(#scq-clip)">${knots(k)}</g>
  <path d="${LOBE}" fill="url(#scq-lit-${side})"/>
  <path d="${LOBE}" fill="none" stroke="url(#scq-rim-${side})" stroke-width="2" stroke-linejoin="round"/>
  <!-- A hard edge line, then a faint outline just outside it. -->
  <path d="${LOBE}" fill="none" stroke="oklch(0.8 0.08 60)" stroke-width="0.8" stroke-linejoin="round" opacity="${side === 'near' ? 0.4 : 0.25}"/>
  <path d="${LOBE}" fill="none" stroke="oklch(0.7 0.08 50)" stroke-width="0.8" stroke-linejoin="round" opacity="0.15" transform="translate(${L / 2} 0) scale(1.08) translate(${-L / 2} 0)"/>
</g>`;

export const markup = `<defs>
  <!-- The shared light stays top left on screen, so each lobe turns it back. -->
${[['near', -AXIS], ['far', -AXIS - 180]].map(([k, r]) => `<linearGradient id="scq-rim-${k}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${r} 0.5 0.5)"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scq-lit-${k}" cx="0.32" cy="0.26" r="0.7" gradientTransform="rotate(${r} 0.5 0.5)"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.14"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>`).join('')}
  <radialGradient id="scq-near" cx="0.12" cy="0.5" r="0.95"><stop offset="0" style="stop-color: oklch(0.86 0.08 70)"/><stop offset="0.35" style="stop-color: oklch(0.6 0.11 48)"/><stop offset="0.75" style="stop-color: oklch(0.4 0.09 38)"/><stop offset="1" style="stop-color: oklch(0.27 0.06 32)"/></radialGradient>
  <radialGradient id="scq-far" cx="0.12" cy="0.5" r="0.95"><stop offset="0" style="stop-color: oklch(0.7 0.08 62)"/><stop offset="0.35" style="stop-color: oklch(0.46 0.09 42)"/><stop offset="0.75" style="stop-color: oklch(0.3 0.07 34)"/><stop offset="1" style="stop-color: oklch(0.2 0.05 30)"/></radialGradient>
  <radialGradient id="scq-knot"><stop offset="0" style="stop-color: oklch(0.88 0.07 66); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.8 0.08 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-lane"><stop offset="0" style="stop-color: oklch(0.16 0.03 30); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.16 0.03 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-skirt"><stop offset="0" style="stop-color: oklch(0.9 0.06 80); stop-opacity: 0.7"/><stop offset="0.5" style="stop-color: oklch(0.6 0.1 50); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.08 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.96 0.04 240)"/><stop offset="0.5" style="stop-color: oklch(0.85 0.08 245); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.7 0.1 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-ring"><stop offset="0.6" style="stop-color: oklch(0.95 0.05 240); stop-opacity: 0"/><stop offset="0.72" style="stop-color: oklch(0.96 0.04 238); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.8 0.08 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-haze"><stop offset="0" style="stop-color: oklch(0.45 0.08 40); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.28 0.05 35); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.2 0.02 270); stop-opacity: 0"/></radialGradient>
  <clipPath id="scq-clip"><path d="${LOBE}"/></clipPath>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#scq-haze)"/>
<g class="axis">
  <g class="far"><g transform="rotate(180)">${lobe('far', 20)}</g></g>
  <ellipse class="skirt" rx="5" ry="30" fill="url(#scq-skirt)"/>
  <g class="near">${lobe('near', 0)}</g>
  <!-- The waist's hot band is two strokes, not a blur: a moving blur flickers. -->
  <ellipse rx="3.2" ry="13" fill="none" stroke="oklch(0.95 0.05 80)" stroke-width="3" opacity="0.1"/>
  <ellipse class="hot" rx="3.2" ry="13" fill="none" stroke="oklch(0.97 0.04 85)" stroke-width="0.8" opacity="0.28"/>
  <circle class="star" r="18" fill="url(#scq-star)"/>
  <circle class="ring" r="9" fill="url(#scq-ring)" opacity="0.6"/>
  <circle r="2.8" fill="#fff"/>
  <circle r="3.6" fill="none" stroke="oklch(0.97 0.03 240)" stroke-width="0.7" opacity="0.5"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const axis = svg.querySelector('.axis'), near = svg.querySelector('.near'), far = svg.querySelector('.far');
  const star = svg.querySelector('.star'), skirt = svg.querySelector('.skirt'), hot = svg.querySelector('.hot'), ring = svg.querySelector('.ring');
  // a: the axis turn from rest. tip: how far the near lobe leans out. s: the lobes' swell. flare: the star.
  // pre and pulse belong to the loop while the pointer stays.
  const REST = { a: 0, tip: 0, s: 1, flare: 0 };
  const st = { ...REST, pre: 0, pulse: 0 };
  const paint = () => {
    // The axis precesses slowly, only while the star is flaring.
    const wob = Math.sin(st.pre * 2 * Math.PI) * st.flare, s = st.s * (1 + 0.025 * st.pulse * st.flare);
    axis.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(AXIS + st.a + 5 * wob)})`);
    // Leaning the axis toward the eye grows the near lobe and shrinks the far one.
    const tip = st.tip + 0.25 * Math.cos(st.pre * 2 * Math.PI) * st.flare - 0.25 * st.flare;
    near.setAttribute('transform', `scale(${f(s * (1 + 0.08 * tip))} ${f(s)})`);
    far.setAttribute('transform', `scale(${f(s * (1 - 0.1 * tip))} ${f(s)})`);
    star.setAttribute('r', f(18 + 10 * st.flare + 5 * st.pulse * st.flare));
    star.setAttribute('opacity', f(0.85 + 0.15 * st.flare));
    skirt.setAttribute('ry', f(30 + 6 * st.flare));
    hot.setAttribute('opacity', f(0.28 + 0.17 * st.flare));
    ring.setAttribute('opacity', f(0.6 + 0.4 * st.flare * (0.8 + 0.2 * st.pulse)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the axis; the lobe it points at leans toward the eye.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1];
    tw({ a: clamp((dx - dy) * 0.18, -16, 16), tip: clamp(-(dx + dy) / 60, -1, 1) }, 2.2, 'power2.inOut');
  };
  let run = null, live = false;
  return {
    enter(p) {
      live = true;
      // The star brightens as in its great eruption; the lobes swell a little.
      tw({ flare: 1, s: 1.04 }, 2.4, 'power1.inOut');
      aim(p);
      // While the pointer stays, the axis precesses and the star throbs.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .fromTo(st, { pre: 0 }, { pre: 1, duration: 14, ease: 'none' }, 0)
        .to(st, { pulse: 1, duration: 3.5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
    },
    move: aim,
    leave() {
      live = false;
      // The loop fades with the flare, then stops.
      gsap.to(st, { ...REST, duration: 2.4, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { if (!live) { run?.kill(); run = null; } } });
    },
  };
}
