// Icon candidate: Star Chart, VFTS 352. Two hot blue stars in contact, joined by a narrow waist.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 36 116 56' };

// R: each star's radius. H: half the spacing side on, 2.43 radii apart. N: the waist's half width.
const C = [64, 64], R = 26, H = R * 1.215, N = R * 0.56;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The pair's outline, centres at -h and h along x.
const outline = h => {
  const ht = Math.sqrt(R * R - N * N);
  if (h < 0.5) return `M${-R} 0A${R} ${R} 0 1 0 ${R} 0A${R} ${R} 0 1 0 ${-R} 0Z`;
  if (h <= ht) {
    // Overlapping discs: two arcs that meet at the waist.
    const y = Math.sqrt(R * R - h * h);
    return `M0 ${f(-y)}A${R} ${R} 0 1 0 0 ${f(y)}A${R} ${R} 0 1 0 0 ${f(-y)}Z`;
  }
  // Apart: each disc joins a smooth neck through the waist.
  const a = (40 + 25 * (h - ht) / (H - ht)) * DEG, cx = R * Math.cos(a), cy = R * Math.sin(a), k = (h - cx) * 0.55;
  return `M${f(-h + cx)} ${f(-cy)}A${R} ${R} 0 1 0 ${f(-h + cx)} ${f(cy)}C${f(-h + cx + k)} ${f(cy - k * 0.5)} ${f(-k)} ${f(N)} 0 ${f(N)}C${f(k)} ${f(N)} ${f(h - cx - k)} ${f(cy - k * 0.5)} ${f(h - cx)} ${f(cy)}A${R} ${R} 0 1 0 ${f(h - cx)} ${f(-cy)}C${f(h - cx - k)} ${f(-cy + k * 0.5)} ${f(k)} ${f(-N)} 0 ${f(-N)}C${f(-k)} ${f(-N)} ${f(-h + cx + k)} ${f(-cy + k * 0.5)} ${f(-h + cx)} ${f(-cy)}Z`;
};

export const markup = `<defs>
  <linearGradient id="scv-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scv-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.32"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="scv-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.05 240)"/><stop offset="0.45" style="stop-color: oklch(0.76 0.1 250)"/><stop offset="0.85" style="stop-color: oklch(0.52 0.14 262)"/><stop offset="1" style="stop-color: oklch(0.42 0.13 268)"/></linearGradient>
  <radialGradient id="scv-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.45" style="stop-color: oklch(0.96 0.03 235); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.08 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-neck"><stop offset="0" style="stop-color: #fff"/><stop offset="1" style="stop-color: oklch(0.85 0.07 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-halo"><stop offset="0.35" style="stop-color: oklch(0.78 0.1 250); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.4 0.08 265); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-cell"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.95 0.04 235); stop-opacity: 0"/></radialGradient>
  <clipPath id="scv-clip"><path class="clip"/></clipPath>
</defs>
<ellipse class="halo" cx="${C[0]}" cy="${C[1]}" rx="66" ry="40" fill="url(#scv-halo)"/>
<g class="pair">
  <path class="shape" fill="url(#scv-body)"/>
  <g clip-path="url(#scv-clip)">
    <circle class="core back" cy="-3" r="${R * 0.9}" fill="url(#scv-core)"/>
    <circle class="core front" cy="-3" r="${R * 0.9}" fill="url(#scv-core)"/>
    <ellipse class="neck" rx="${N * 0.9}" ry="${N * 1.1}" fill="url(#scv-neck)"/>
    <g class="cells">${[[-9, -10, 9], [6, 4, 7], [-4, 11, 6], [12, -12, 5]].map(([x, y, r]) => `<circle class="cell" data-x="${x}" cy="${y}" r="${r}" fill="url(#scv-cell)"/>`).join('')}${[[-8, -9, 8], [7, 6, 7], [-2, 12, 5], [11, -11, 6]].map(([x, y, r]) => `<circle class="cell b" data-x="${x}" cy="${y}" r="${r}" fill="url(#scv-cell)"/>`).join('')}</g>
  </g>
  <path class="shape" fill="url(#scv-lit)"/>
  <path class="shape" fill="none" stroke="url(#scv-rim)" stroke-width="2" stroke-linejoin="round"/>
  <!-- A hard edge line, then a faint outline just outside it. -->
  <path class="shape" fill="none" stroke="oklch(0.95 0.04 238)" stroke-width="0.9" stroke-linejoin="round" opacity="0.4"/>
  <path class="shape" fill="none" stroke="oklch(0.88 0.06 245)" stroke-width="0.8" stroke-linejoin="round" opacity="0.1" transform="scale(1.1 1.14)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pair = svg.querySelector('.pair'), shapes = [...svg.querySelectorAll('.shape')], clip = svg.querySelector('.clip');
  const cells = [...svg.querySelectorAll('.cell')];
  const back = svg.querySelector('.back'), front = svg.querySelector('.front'), neck = svg.querySelector('.neck'), halo = svg.querySelector('.halo');
  // ph: the orbit's phase, 0 is side on. tilt: the pair's lean. heat: their glow.
  // orb: the pair's own orbit while the pointer stays, in turns.
  const REST = { ph: 0, tilt: -10, heat: 0 };
  const st = { ...REST, orb: 0 };
  const paint = () => {
    const a = (st.ph + st.orb * 360) * DEG, c = Math.cos(a), z = Math.sin(a), h = H * Math.abs(c);
    const d = outline(h);
    shapes.forEach(p => p.setAttribute('d', d));
    clip.setAttribute('d', d);
    pair.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.tilt)})`);
    // The star nearer the eye shines a little more and covers its partner.
    const xn = h * Math.sign(c || 1) * (z >= 0 ? 1 : -1);
    front.setAttribute('cx', f(xn)); back.setAttribute('cx', f(-xn));
    front.setAttribute('opacity', f(0.8 + 0.2 * st.heat));
    back.setAttribute('opacity', f((0.55 + 0.2 * st.heat) * (0.4 + 0.6 * Math.min(1, h / R))));
    neck.setAttribute('opacity', f((0.5 + 0.5 * st.heat) * Math.min(1, h / H)));
    halo.setAttribute('opacity', f(0.7 + 0.3 * st.heat));
    // Each star's cells ride with it and drift a little as they heat.
    cells.forEach(c => {
      const own = c.classList.contains('b') ? -xn : xn;
      c.setAttribute('cx', f(own + +c.dataset.x + 2 * st.heat));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leads the pair on their orbit and tilts it.
  const aim = p => p && tw({ ph: clamp((p[0] - C[0]) * 0.7, -40, 40), tilt: REST.tilt + clamp((p[1] - C[1]) * 0.2, -10, 10) }, 2.4, 'power2.inOut');
  let run = null;
  return {
    enter(p) {
      tw({ heat: 1 }, 1.8, 'power1.inOut');
      aim(p);
      // While the pointer stays, the pair turn slowly round each other.
      if (!run) {
        run = gsap.to(st, { orb: '+=1', duration: 12, ease: 'none', repeat: -1, onUpdate: paint });
        // The orbit gathers speed slowly, never with a jolt.
        gsap.fromTo(run, { timeScale: 0 }, { timeScale: 1, duration: 2.5, ease: 'power1.in' });
      }
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      // Each half turn looks alike, so the pair settle side on at the nearest.
      tw({ ...REST, orb: Math.round(st.orb * 2) / 2 }, 2.4, 'power2.inOut');
    },
  };
}
