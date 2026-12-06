// Icon candidate: Star Chart, Detonation. A white dwarf feeds on its companion until it blows apart.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const W = [52, 72], D = 32, RC = 13;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const comp = a => [W[0] + D * Math.cos(a * DEG), W[1] + D * Math.sin(a * DEG)];
// The gas it steals: a soft band, wide at the companion, thin at the dwarf.
const bridge = c => {
  const dx = W[0] - c[0], dy = W[1] - c[1], l = Math.hypot(dx, dy), n = [-dy / l, dx / l], s = [c[0] + dx / l * (RC - 2), c[1] + dy / l * (RC - 2)];
  const q = (p, w) => `${f(p[0] + n[0] * w)} ${f(p[1] + n[1] * w)}`;
  return `M${q(s, -4)}Q${q([(s[0] + W[0]) / 2, (s[1] + W[1]) / 2], -1.6)} ${q(W, -0.6)}L${q(W, 0.6)}Q${q([(s[0] + W[0]) / 2, (s[1] + W[1]) / 2], 2.4)} ${q(s, 4)}Z`;
};

export const markup = `<defs>
  <radialGradient id="sc5d-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc5d-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc5d-x)"/></mask>
  <radialGradient id="sc5d-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="66"><stop offset="0" style="stop-color: oklch(0.45 0.06 50); stop-opacity: 0.35"/><stop offset="0.5" style="stop-color: oklch(0.28 0.04 40); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5d-body" class="side" r="0.8"><stop offset="0" style="stop-color: oklch(0.93 0.07 80)"/><stop offset="0.4" style="stop-color: oklch(0.7 0.13 52)"/><stop offset="0.85" style="stop-color: oklch(0.45 0.12 38)"/><stop offset="1" style="stop-color: oklch(0.4 0.12 36); stop-opacity: 0.6"/></radialGradient>
  <radialGradient id="sc5d-glow"><stop offset="0.4" style="stop-color: oklch(0.72 0.14 52); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.5 0.12 40); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc5d-gas" class="gas" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.8 0.12 60); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.95 0.05 220); stop-opacity: 0.9"/></linearGradient>
  <radialGradient id="sc5d-shell"><stop offset="0" style="stop-color: oklch(0.9 0.05 220); stop-opacity: 0.1"/><stop offset="0.6" style="stop-color: oklch(0.88 0.06 220); stop-opacity: 0.16"/><stop offset="0.88" style="stop-color: oklch(0.93 0.05 210); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.9 0.05 220); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5d-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 225); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
</defs>
<g mask="url(#sc5d-fade)">
  <circle cx="64" cy="64" r="66" fill="url(#sc5d-haze)"/>
  <circle class="flash" cx="${W[0]}" cy="${W[1]}" r="70" fill="url(#sc5d-core)" opacity="0"/>
</g>
<!-- The companion: a swollen orange star, its near side pulled toward the dwarf. -->
<g class="comp">
  <circle r="${RC * 2.4}" fill="url(#sc5d-glow)"/>
  <circle r="${RC}" fill="url(#sc5d-body)"/>
</g>
<path class="bridge" fill="url(#sc5d-gas)"/>
<ellipse class="disk" cx="${W[0]}" cy="${W[1]}" rx="7" ry="2.2" fill="url(#sc5d-core)" opacity="0.6" transform="rotate(-18 ${W[0]} ${W[1]})"/>
<!-- The blast: one shell of light, bright at its edge. -->
<g mask="url(#sc5d-fade)"><circle class="shell" cx="${W[0]}" cy="${W[1]}" r="1" fill="url(#sc5d-shell)" opacity="0"/></g>
<circle class="glow" cx="${W[0]}" cy="${W[1]}" r="6" fill="url(#sc5d-core)"/>
<ellipse class="streak" cx="${W[0]}" cy="${W[1]}" rx="12" ry="0.6" fill="url(#sc5d-core)"/>
<circle class="dot" cx="${W[0]}" cy="${W[1]}" r="1.3" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s);
  const compG = q('.comp'), side = q('.side'), gas = q('.gas'), br = q('.bridge'), disk = q('.disk');
  const shell = q('.shell'), flash = q('.flash'), glow = q('.glow'), streak = q('.streak'), dot = q('.dot');
  // a: the companion's place round the dwarf. r, s: the shell's reach and light. b: the flash. gone: the dwarf is spent. run: the shell's boil, in loops.
  const REST = { a: -38, r: 1, s: 0, b: 0, gone: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const c = comp(st.a);
    compG.setAttribute('transform', `translate(${f(c[0])} ${f(c[1])})`);
    // The companion is lit from the dwarf's side.
    const t = Math.atan2(W[1] - c[1], W[0] - c[0]);
    side.setAttribute('cx', f(0.5 + 0.28 * Math.cos(t))); side.setAttribute('cy', f(0.5 + 0.28 * Math.sin(t)));
    gas.setAttribute('x1', f(c[0])); gas.setAttribute('y1', f(c[1])); gas.setAttribute('x2', W[0]); gas.setAttribute('y2', W[1]);
    br.setAttribute('d', bridge(c));
    br.setAttribute('opacity', f(1 - st.gone));
    disk.setAttribute('opacity', f(0.6 * (1 - st.gone)));
    // The shell's gas boils slowly; the boil scales with gone.
    const T = 2 * Math.PI * st.run, g = st.gone;
    shell.setAttribute('r', f(st.r * (1 + 0.04 * g * Math.sin(2 * T)))); shell.setAttribute('opacity', f(st.s * (1 + 0.2 * g * Math.sin(3 * T + 1))));
    flash.setAttribute('opacity', f(0.9 * st.b));
    glow.setAttribute('r', f(6 + 16 * st.b));
    streak.setAttribute('rx', f(12 + 30 * st.b));
    dot.setAttribute('opacity', f(1 - 0.8 * st.gone));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer moves the companion round its orbit.
  const aim = p => p && tw({ a: clamp(Math.atan2(p[1] - W[1], p[0] - W[0]) / DEG, -80, 20) }, 3, 'power2.inOut');
  let blast = null, loop = null;
  return {
    enter(p) {
      blast?.kill();
      // It blows apart in one flash; the shell runs out and thins.
      blast = gsap.timeline({ onUpdate: paint })
        .set(st, { r: 2, s: 1 })
        .to(st, { b: 1, gone: 1, duration: 0.3, ease: 'power2.out' })
        .to(st, { b: 0.1, duration: 2.6, ease: 'power2.inOut' })
        .to(st, { r: 46, duration: 4, ease: 'power3.out' }, 0)
        .to(st, { s: 0.45, duration: 3, ease: 'power1.in' }, 1);
      loop ??= gsap.to(st, { run: '+=1', duration: 18, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      blast?.kill(); blast = null;
      loop?.kill(); loop = null;
      tw({ ...REST, r: st.r }, 2.8, 'power2.inOut');
    },
  };
}
