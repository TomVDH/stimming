// Icon candidate: Star Chart, Epsilon Aurigae. A supergiant mid-eclipse behind a vast dark dust disc.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 14 116 100' };

const S = [78, 50], R = 34;
// The disc: its centre, half width, half height and lean. It is near edge on.
const D = [44, 78], RX = 58, RY = 14, LEAN = -8;

export const markup = `<defs>
  <linearGradient id="sce-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sce-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.3"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-body" cx="0.44" cy="0.42" r="0.6"><stop offset="0" style="stop-color: #fff"/><stop offset="0.45" style="stop-color: oklch(0.97 0.05 95)"/><stop offset="0.8" style="stop-color: oklch(0.86 0.1 82)"/><stop offset="1" style="stop-color: oklch(0.66 0.13 62)"/></radialGradient>
  <radialGradient id="sce-cell"><stop offset="0" style="stop-color: oklch(0.99 0.03 95); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.95 0.06 90); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-halo"><stop offset="0.55" style="stop-color: oklch(0.92 0.09 88); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.5 0.08 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-dust"><stop offset="0" style="stop-color: oklch(0.24 0.03 230); stop-opacity: 0.55"/><stop offset="0.3" style="stop-color: oklch(0.15 0.02 60); stop-opacity: 0.97"/><stop offset="0.86" style="stop-color: oklch(0.1 0.02 45)"/><stop offset="1" style="stop-color: oklch(0.1 0.015 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-cav"><stop offset="0" style="stop-color: oklch(0.9 0.06 230); stop-opacity: 0.8"/><stop offset="0.4" style="stop-color: oklch(0.62 0.08 240); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.4 0.06 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-edge" class="edgeg" gradientUnits="userSpaceOnUse" cx="${S[0]}" cy="${S[1]}" r="62"><stop offset="0" style="stop-color: oklch(0.97 0.06 88)"/><stop offset="0.5" style="stop-color: oklch(0.82 0.1 72); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.6 0.1 55); stop-opacity: 0"/></radialGradient>
  <clipPath id="sce-star"><circle cx="${S[0]}" cy="${S[1]}" r="${R}"/></clipPath>
  <clipPath id="sce-disc"><ellipse rx="${RX}" ry="${RY}"/></clipPath>
  <radialGradient id="sce-limb"><stop offset="0.6" style="stop-color: oklch(0.45 0.1 60); stop-opacity: 0"/><stop offset="0.9" style="stop-color: oklch(0.45 0.1 60); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.38 0.1 55); stop-opacity: 0.45"/></radialGradient>
  <radialGradient id="sce-core" cx="0.44" cy="0.42" r="0.45"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.6"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-glow"><stop offset="0.68" style="stop-color: oklch(0.95 0.07 90); stop-opacity: 0"/><stop offset="0.76" style="stop-color: oklch(0.96 0.06 90); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.8 0.1 75); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-pip"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.92 0.06 235); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.1 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-shade"><stop offset="0.6" style="stop-color: oklch(0.07 0.01 40); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.07 0.01 40); stop-opacity: 0"/></radialGradient>
</defs>
<circle class="halo" cx="${S[0]}" cy="${S[1]}" r="${R + 18}" fill="url(#sce-halo)"/>
<circle class="glow" cx="${S[0]}" cy="${S[1]}" r="${R / 0.76}" fill="url(#sce-glow)" opacity="0.6"/>
<g class="star">
  <circle cx="${S[0]}" cy="${S[1]}" r="${R}" fill="url(#sce-body)"/>
  <g clip-path="url(#sce-star)"><g class="cells">
    <circle cx="62" cy="40" r="15" fill="url(#sce-cell)"/>
    <circle cx="90" cy="50" r="12" fill="url(#sce-cell)" opacity="0.8"/>
    <circle cx="72" cy="66" r="13" fill="url(#sce-cell)" opacity="0.7"/>
    <circle cx="96" cy="34" r="9" fill="url(#sce-cell)" opacity="0.6"/>
    <circle cx="56" cy="58" r="8" fill="url(#sce-cell)" opacity="0.5"/>
  </g></g>
  <circle cx="${S[0]}" cy="${S[1]}" r="${R}" fill="url(#sce-limb)"/>
  <circle class="core" cx="${S[0]}" cy="${S[1]}" r="${R}" fill="url(#sce-core)" opacity="0.8"/>
  <circle cx="${S[0]}" cy="${S[1]}" r="${R}" fill="url(#sce-lit)"/>
  <circle cx="${S[0]}" cy="${S[1]}" r="${R}" fill="none" stroke="url(#sce-rim)" stroke-width="2"/>
  <!-- A hard edge line, then a faint ring just outside it. -->
  <circle cx="${S[0]}" cy="${S[1]}" r="${R + 0.8}" fill="none" stroke="oklch(0.97 0.05 92)" stroke-width="1" opacity="0.4"/>
  <circle class="ring2" cx="${S[0]}" cy="${S[1]}" r="${R + 3.6}" fill="none" stroke="oklch(0.92 0.07 85)" stroke-width="1" opacity="0.2"/>
</g>
<g class="disc">
  <ellipse rx="${RX + 6}" ry="${RY + 6}" fill="url(#sce-shade)"/>
  <ellipse rx="${RX}" ry="${RY}" fill="url(#sce-dust)"/>
  <g clip-path="url(#sce-disc)">
    <g class="billow" fill="none" stroke-linecap="round">
      <ellipse rx="44" ry="10.6" stroke="oklch(0.05 0.01 40)" stroke-width="5" stroke-dasharray="40 16 60 24" opacity="0.3"/>
      <ellipse rx="30" ry="7.2" stroke="oklch(0.36 0.05 60)" stroke-width="4" stroke-dasharray="30 22 18 30" opacity="0.16"/>
      <ellipse rx="52" ry="12.5" stroke="oklch(0.3 0.04 55)" stroke-width="4" stroke-dasharray="26 30 44 20" opacity="0.14"/>
    </g>
    <ellipse class="cav" rx="15" ry="5.5" fill="url(#sce-cav)"/>
    <ellipse class="edge" rx="${RX}" ry="${RY}" fill="url(#sce-edge)" opacity="0.3"/>
  </g>
  <!-- The lit rim is two strokes, not a blur: a moving blur flickers. -->
  <path d="M${-RX} 0A${RX} ${RY} 0 0 1 ${RX} 0" fill="none" stroke="url(#sce-edge)" stroke-width="5" opacity="0.2"/>
  <path class="hot" d="M${-RX} 0A${RX} ${RY} 0 0 1 ${RX} 0" fill="none" stroke="url(#sce-edge)" stroke-width="1.4" opacity="0.6"/>
  <!-- The hidden partner: a tiny hot star in the disc's heart. -->
  <circle class="pip" r="5" fill="url(#sce-pip)" opacity="0.7"/>
  <circle r="1.1" fill="#fff" opacity="0.85"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;
  const disc = svg.querySelector('.disc'), billow = svg.querySelector('.billow'), cav = svg.querySelector('.cav');
  const edgeg = svg.querySelector('.edgeg'), halo = svg.querySelector('.halo'), cells = svg.querySelector('.cells');
  const glow = svg.querySelector('.glow'), core = svg.querySelector('.core'), hot = svg.querySelector('.hot'), pip = svg.querySelector('.pip');
  // t: the disc's slide along its orbit. lift: its height. glow: the star's light. turn: the billows' drift.
  // spin and pulse belong to the loop while the pointer stays.
  const REST = { t: 0, lift: 0, glow: 0, turn: 0, spin: 0, pulse: 0 };
  const st = { ...REST };
  const paint = () => {
    const x = D[0] + st.t * Math.cos(LEAN * DEG), y = D[1] + st.t * Math.sin(LEAN * DEG) + st.lift;
    disc.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${LEAN})`);
    billow.setAttribute('transform', `scale(1 ${f(RY / RX)}) rotate(${f(st.turn * 40 + st.spin * 360)}) scale(1 ${f(RX / RY)})`);
    // The edge light comes from the star, so it brightens on the near side.
    const lx = S[0] - x, ly = S[1] - y, c = Math.cos(-LEAN * DEG), s = Math.sin(-LEAN * DEG);
    edgeg.setAttribute('cx', f(lx * c - ly * s)); edgeg.setAttribute('cy', f(lx * s + ly * c));
    edgeg.setAttribute('r', f(44 + 12 * st.glow + 5 * st.pulse));
    cav.setAttribute('opacity', f(0.7 + 0.3 * st.glow - 0.15 * st.pulse));
    halo.setAttribute('opacity', f(0.75 + 0.25 * st.glow - 0.12 * st.pulse));
    glow.setAttribute('opacity', f(0.6 + 0.4 * st.glow - 0.1 * st.pulse));
    core.setAttribute('opacity', f(0.8 + 0.2 * st.glow));
    hot.setAttribute('opacity', f(0.6 + 0.3 * st.glow));
    pip.setAttribute('r', f(5 + 1.5 * st.glow));
    cells.setAttribute('transform', `translate(${f(-st.turn * 3 + 2 * Math.sin(st.spin * 6.283))} ${f(st.turn + Math.cos(st.spin * 6.283))})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer slides the disc along its orbit and lifts it a little.
  const aim = p => p && tw({ t: clamp((p[0] - 64) * 0.7, -26, 30), lift: clamp((p[1] - 64) * 0.12, -6, 6) }, 2.2, 'power2.inOut');
  let run = null;
  return {
    enter(p) {
      tw({ glow: 1, turn: 1 }, 2.5, 'power1.inOut');
      aim(p);
      // While the pointer stays, the billows turn and the star breathes.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .to(st, { spin: '+=1', duration: 16, ease: 'none' }, 0)
        .to(st, { pulse: 1, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      // The billows glide to a stop where they are.
      tw({ ...REST, spin: st.spin + 0.03 }, 2.4, 'power2.out');
    },
  };
}
