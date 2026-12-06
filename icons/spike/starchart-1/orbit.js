// Icon candidate: Star Chart, Orbit. One small world on a vast, stretched orbit round a lone star.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const F = [40, 84], A = 58, E = 0.75, M = -40, AREA = 150;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const B = A * Math.sqrt(1 - E * E), P = A * (1 - E * E), PERI = M + 180;
// The world's distance from the star at true anomaly v, in degrees.
const rad = v => P / (1 + E * Math.cos(v * DEG));
const at = v => { const r = rad(v), t = (PERI + v) * DEG; return [F[0] + r * Math.cos(t), F[1] + r * Math.sin(t)]; };
// The sweep: the star-to-orbit wedge the world crosses in one fixed time.
const sweep = (v, k) => {
  const dv = 2 * AREA * k / rad(v) ** 2 / DEG;
  const pts = Array.from({ length: 16 }, (_, i) => at(v - dv * (1 - i / 15)));
  return `M${F[0]} ${F[1]}L` + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
};
// Beads at equal steps of time: sparse near the star, crowded far out.
const NB = 28;
// The bead at time step u: its place and its distance.
const bead = u => {
  const m = u / NB * Math.PI * 2;
  let e = m;
  for (let n = 0; n < 8; n++) e = m + E * Math.sin(e);
  const v = 2 * Math.atan(Math.sqrt((1 + E) / (1 - E)) * Math.tan(e / 2)) / DEG;
  return [at(v), rad(v)];
};
const BEADS = Array.from({ length: NB }, (_, i) => bead(i));
const CEN = [F[0] + A * E * Math.cos(M * DEG), F[1] + A * E * Math.sin(M * DEG)];

export const markup = `<defs>
  <radialGradient id="scq-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="62"><stop offset="0.72" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="scq-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scq-x)"/></mask>
  <radialGradient id="scq-haze" gradientUnits="userSpaceOnUse" cx="${F[0]}" cy="${F[1]}" r="60"><stop offset="0" style="stop-color: oklch(0.7 0.1 75); stop-opacity: 0.45"/><stop offset="0.45" style="stop-color: oklch(0.4 0.06 60); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.25 0.03 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-line" gradientUnits="userSpaceOnUse" cx="${F[0]}" cy="${F[1]}" r="90"><stop offset="0" style="stop-color: oklch(0.95 0.06 85); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.85 0.05 80); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.8 0.04 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-sweep" gradientUnits="userSpaceOnUse" cx="${F[0]}" cy="${F[1]}" r="50"><stop offset="0" style="stop-color: oklch(0.95 0.08 85); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.85 0.08 75); stop-opacity: 0.06"/></radialGradient>
  <radialGradient id="scq-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.88 0.1 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scq-world" class="shade" r="0.75"><stop offset="0" style="stop-color: oklch(0.85 0.05 230)"/><stop offset="0.45" style="stop-color: oklch(0.45 0.06 240)"/><stop offset="1" style="stop-color: oklch(0.1 0.01 250)"/></radialGradient>
</defs>
<g mask="url(#scq-fade)">
  <circle cx="${F[0]}" cy="${F[1]}" r="60" fill="url(#scq-haze)"/>
  <path class="sweep" fill="url(#scq-sweep)" opacity="0"/>
  <!-- The orbit is a soft band and a thin line; it fades out far from the star. -->
  <ellipse cx="${f(CEN[0])}" cy="${f(CEN[1])}" rx="${A}" ry="${f(B)}" transform="rotate(${M} ${f(CEN[0])} ${f(CEN[1])})" fill="none" stroke="url(#scq-line)" stroke-width="3" opacity="0.18"/>
  <ellipse cx="${f(CEN[0])}" cy="${f(CEN[1])}" rx="${A}" ry="${f(B)}" transform="rotate(${M} ${f(CEN[0])} ${f(CEN[1])})" fill="none" stroke="url(#scq-line)" stroke-width="0.8" opacity="0.8"/>
  <!-- Equal steps of time along the orbit. -->
  <g class="beads">${BEADS.map(([p, r]) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(0.9 - r / 300)}" fill="oklch(0.95 0.05 85)" opacity="${f(Math.max(0.12, 0.75 - r / 140))}"/>`).join('')}</g>
</g>
<circle class="glow" cx="${F[0]}" cy="${F[1]}" r="13" fill="url(#scq-star)"/>
<ellipse cx="${F[0]}" cy="${F[1]}" rx="22" ry="1" fill="url(#scq-star)"/>
<circle cx="${F[0]}" cy="${F[1]}" r="2.4" fill="#fff"/>
<!-- The small world, lit on the side that faces the star. -->
<g class="world">
  <circle r="6" fill="url(#scq-star)" opacity="0.18"/>
  <circle r="3.4" fill="url(#scq-world)"/>
  <circle r="3.4" fill="none" stroke="oklch(0.9 0.04 230)" stroke-width="0.4" opacity="0.5"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const world = svg.querySelector('.world'), shade = svg.querySelector('.shade');
  const sw = svg.querySelector('.sweep'), glow = svg.querySelector('.glow'), beads = svg.querySelector('.beads');
  const dots = [...beads.children];
  // v: the world's place on its orbit. k: the sweep's reach. run: the beads' flow, in bead steps.
  const REST = { v: 105, k: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const p = at(st.v);
    world.setAttribute('transform', `translate(${f(p[0])} ${f(p[1])})`);
    // The lit side turns to face the star.
    const t = Math.atan2(F[1] - p[1], F[0] - p[0]);
    shade.setAttribute('cx', f(0.5 + 0.3 * Math.cos(t))); shade.setAttribute('cy', f(0.5 + 0.3 * Math.sin(t)));
    sw.setAttribute('d', sweep(st.v, Math.max(st.k, 0.01)));
    sw.setAttribute('opacity', f(st.k));
    glow.setAttribute('r', f(13 + 4 * st.k));
    beads.setAttribute('opacity', f(0.6 + 0.4 * st.k));
    // The time beads flow along the orbit at the world's own pace.
    dots.forEach((e, i) => {
      const [q, r] = bead(i + st.run);
      e.setAttribute('cx', f(q[0])); e.setAttribute('cy', f(q[1]));
      e.setAttribute('r', f(0.9 - r / 300)); e.setAttribute('opacity', f(Math.max(0.12, 0.75 - r / 140)));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leads the world round the star, within the part of the orbit in view.
  const aim = p => {
    if (!p) return;
    let v = Math.atan2(p[1] - F[1], p[0] - F[0]) / DEG - PERI;
    while (v > 180) v -= 360;
    while (v < -180) v += 360;
    tw({ v: clamp(v, -128, 128) }, 2.6, 'power2.inOut');
  };
  let flow = null;
  return {
    enter(p) {
      tw({ k: 1 }, 2.2, 'power1.inOut');
      // One bead step per loop, so each loop joins the next.
      flow ??= gsap.to(st, { run: '+=1', duration: 10, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      // The beads step on to their rest places as the light falls.
      tw({ ...REST, run: Math.ceil(st.run) }, 2.8, 'power2.inOut');
    },
  };
}
