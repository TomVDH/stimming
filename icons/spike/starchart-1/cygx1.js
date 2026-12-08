// Icon candidate: Star Chart, Cygnus X-1. A vast blue supergiant feeds a small black hole.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 12 108 104' };

const S = [45, 52], R = 33, D = 64;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The star, pulled into a teardrop toward the hole at angle p.
const tear = (p, rr = R) => {
  const pts = Array.from({ length: 60 }, (_, i) => {
    const t = i / 60 * Math.PI * 2, c = Math.cos(t - p * DEG);
    const r = rr * (1 + 0.13 * Math.max(0, c) ** 3);
    return [S[0] + r * Math.cos(t), S[1] + r * Math.sin(t)];
  });
  return 'M' + pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L') + 'Z';
};
// The small disk: one half of a thin ring, seen nearly edge on.
const half = side => `<g clip-path="url(#scx-${side})"><path class="disk" d="M-21 0A21 5.4 0 1 0 21 0A21 5.4 0 1 0 -21 0ZM-6 0A6 1.6 0 1 0 6 0A6 1.6 0 1 0 -6 0Z" fill="url(#scx-disk)" fill-rule="evenodd"/>
  <ellipse rx="15" ry="3.85" fill="none" stroke="oklch(0.35 0.08 40)" stroke-width="1.6" opacity="0.4"/>
  <ellipse rx="9" ry="2.3" fill="none" stroke="oklch(0.99 0.04 92)" stroke-width="2.6" opacity="0.25"/>
  <ellipse rx="9" ry="2.3" fill="none" stroke="oklch(0.99 0.04 92)" stroke-width="1" opacity="0.7"/></g>`;

export const markup = `<defs>
  <linearGradient id="scx-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scx-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.32"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scx-body" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.97 0.03 240)"/><stop offset="0.5" style="stop-color: oklch(0.8 0.1 245)"/><stop offset="0.85" style="stop-color: oklch(0.58 0.13 255)"/><stop offset="1" style="stop-color: oklch(0.42 0.12 262)"/></radialGradient>
  <radialGradient id="scx-haze"><stop offset="0" style="stop-color: oklch(0.75 0.1 245); stop-opacity: 0.5"/><stop offset="0.55" style="stop-color: oklch(0.45 0.08 250); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.3 0.05 255); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scx-stream" class="flow" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.9 0.07 240); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.97 0.06 85)"/></linearGradient>
  <linearGradient id="scx-disk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.99 0.04 90)"/><stop offset="0.5" style="stop-color: oklch(0.86 0.12 72)"/><stop offset="1" style="stop-color: oklch(0.6 0.14 50)"/></linearGradient>
  <radialGradient id="scx-glow"><stop offset="0" style="stop-color: oklch(0.95 0.07 85); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.8 0.12 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scx-cell"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.95 0.04 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scx-cool"><stop offset="0" style="stop-color: oklch(0.38 0.13 262); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.45 0.12 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scx-tip"><stop offset="0" style="stop-color: oklch(0.99 0.03 90); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.95 0.06 85); stop-opacity: 0"/></radialGradient>
  <clipPath id="scx-clip"><path class="star"/></clipPath>
  <clipPath id="scx-back"><rect x="-30" y="-30" width="60" height="30"/></clipPath>
  <clipPath id="scx-front"><rect x="-30" y="0" width="60" height="30"/></clipPath>
</defs>
<circle cx="${S[0]}" cy="${S[1]}" r="${R + 24}" fill="url(#scx-haze)"/>
<!-- A faint shell of the star's own wind. -->
<path class="shell" fill="none" stroke="oklch(0.85 0.07 240)" stroke-width="1" opacity="0.08"/>
<path class="star" fill="url(#scx-body)"/>
<g clip-path="url(#scx-clip)">
  <g class="cells">
    <circle cx="${S[0] - 10}" cy="${S[1] - 9}" r="13" fill="url(#scx-cell)"/>
    <circle cx="${S[0] + 8}" cy="${S[1] + 6}" r="10" fill="url(#scx-cell)" opacity="0.6"/>
    <ellipse cx="${S[0] - 4}" cy="${S[1] + 24}" rx="30" ry="12" fill="url(#scx-cool)"/>
    <ellipse cx="${S[0] + 16}" cy="${S[1] - 14}" rx="12" ry="9" fill="url(#scx-cool)" opacity="0.7"/>
  </g>
  <!-- Gas heats where the hole pulls the star out. -->
  <circle class="tip" r="11" fill="url(#scx-tip)"/>
</g>
<path class="star" fill="url(#scx-lit)"/>
<path class="star" fill="none" stroke="url(#scx-rim)" stroke-width="2" stroke-linejoin="round"/>
<path class="stream" fill="none" stroke="url(#scx-stream)" stroke-width="6" stroke-linecap="round" opacity="0.25"/>
<path class="stream" fill="none" stroke="url(#scx-stream)" stroke-width="2.4" stroke-linecap="round"/>
<path class="stream" fill="none" stroke="oklch(0.99 0.02 90)" stroke-width="0.8" stroke-linecap="round" opacity="0.6"/>
<path class="clump" fill="none" stroke="oklch(0.99 0.03 90)" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="9 91" opacity="0"/>
<g class="hole">
  <circle class="glow" r="16" fill="url(#scx-glow)"/>
  <g transform="rotate(-14)">
    ${half('back')}
    <circle r="5.2" fill="oklch(0.05 0.006 270)"/>
    <circle r="5.8" fill="none" stroke="oklch(0.97 0.05 88)" stroke-width="1"/>
    <circle class="ring2" r="7.6" fill="none" stroke="oklch(0.9 0.08 80)" stroke-width="0.7" opacity="0.3"/>
    ${half('front')}
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const stars = [...svg.querySelectorAll('.star')], streams = [...svg.querySelectorAll('.stream')];
  const clump = svg.querySelector('.clump'), hole = svg.querySelector('.hole'), flow = svg.querySelector('.flow');
  const glow = svg.querySelector('.glow'), shell = svg.querySelector('.shell');
  const tipe = svg.querySelector('.tip'), cells = svg.querySelector('.cells'), ring2 = svg.querySelector('.ring2');
  // p: where the hole sits on its orbit, in degrees. feed: the stream's glow. run: the clump.
  const REST = { p: 36, feed: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const r = st.p * DEG, cs = Math.cos(r), sn = Math.sin(r);
    const H = [S[0] + D * cs, S[1] + D * sn];
    const tip = [S[0] + R * 1.08 * cs, S[1] + R * 1.08 * sn];
    // The gas lags the orbit, so the stream bows back.
    const mid = [(tip[0] + H[0]) / 2 + 7 * sn, (tip[1] + H[1]) / 2 - 7 * cs];
    const d = `M${f(tip[0])} ${f(tip[1])}Q${f(mid[0])} ${f(mid[1])} ${f(H[0] - 6 * cs)} ${f(H[1] - 6 * sn)}`;
    const t = tear(st.p);
    stars.forEach(e => e.setAttribute('d', t));
    streams.forEach(e => e.setAttribute('d', d));
    clump.setAttribute('d', d);
    clump.setAttribute('stroke-dashoffset', f(100 - 100 * st.run));
    clump.setAttribute('opacity', f(0.9 * st.feed));
    flow.setAttribute('x1', f(tip[0])); flow.setAttribute('y1', f(tip[1]));
    flow.setAttribute('x2', f(H[0])); flow.setAttribute('y2', f(H[1]));
    hole.setAttribute('transform', `translate(${f(H[0])} ${f(H[1])})`);
    glow.setAttribute('r', f(14 + 8 * st.feed));
    shell.setAttribute('d', tear(st.p, R + 5));
    shell.setAttribute('opacity', f(0.08 + 0.1 * st.feed));
    tipe.setAttribute('cx', f(tip[0] - 3 * cs)); tipe.setAttribute('cy', f(tip[1] - 3 * sn));
    tipe.setAttribute('opacity', f(0.6 + 0.4 * st.feed));
    cells.setAttribute('transform', `translate(${f(2 * st.feed * cs)} ${f(2 * st.feed * sn)})`);
    ring2.setAttribute('opacity', f(0.25 + 0.4 * st.feed));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer moves the hole along its orbit, within the lower right.
  const aim = p => p && tw({ p: Math.max(-10, Math.min(80, Math.atan2(p[1] - S[1], p[0] - S[0]) / DEG)) }, 2.2);
  let run = null;
  return {
    enter(p) {
      tw({ feed: 1 }, 2, 'power1.inOut');
      // One bright clump of gas falls to the hole while the pointer stays.
      run ??= gsap.fromTo(st, { run: 0 }, { run: 1, duration: 3.2, ease: 'power1.in', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      gsap.to(st, { ...REST, duration: 2.2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { run?.kill(); run = null; } });
    },
  };
}
