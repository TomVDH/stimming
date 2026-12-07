// Icon candidate: Galaxy, Fling. A flung cluster of stars whips round a heavy well.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '12 12 104 104' };

const N = 44, M = 240;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The throw: closest pass q, eccentricity e, the open half-angle of the visible run.
const Q = 16, E = 1.3, PH = 111;
// Stars: lane offset, size, colour.
const STARS = Array.from({ length: N }, (_, i) => [f((hash(i + 5) - 0.5) * 2), f(2.2 + 2 * hash(i + 9)), i % 3 ? 'v' : 'c']);
// The path round a well at W, its pass at bearing t0, sampled at equal times.
const path = (W, t0) => {
  const pts = [], tt = [0];
  for (let i = 0; i <= M; i++) {
    // The run goes from lower left, round the well, out to the top right.
    const p = (PH - 2 * PH * i / M) * DEG, r = Q * (1 + E) / (1 + E * Math.cos(p));
    pts.push([W[0] + r * Math.cos(p + t0 * DEG), W[1] + r * Math.sin(p + t0 * DEG), r]);
    // Kepler: time runs with r squared per angle step.
    if (i) tt.push(tt[i - 1] + r * r);
  }
  const T = tt[M];
  return u => {
    const want = u * T;
    let lo = 0, hi = M;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tt[mid] < want) lo = mid; else hi = mid; }
    const s = (want - tt[lo]) / Math.max(1e-6, tt[hi] - tt[lo]), a = pts[lo], b = pts[hi];
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, b[0] - a[0], b[1] - a[1]];
  };
};
const band = (W, t0) => {
  const at = path(W, t0), out = [];
  for (let i = 0; i <= 40; i++) { const p = at(i / 40); out.push(`${f(p[0])} ${f(p[1])}`); }
  return `M${out.join('L')}`;
};

export const markup = `<defs>
  <radialGradient id="gx2f-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.45 0.09 290); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.3 0.06 270); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <linearGradient id="gx2f-band" class="bg" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.7 0.16 305); stop-opacity: 0"/><stop offset="0.45" style="stop-color: oklch(0.8 0.14 290); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.85 0.12 200); stop-opacity: 0"/></linearGradient>
  <radialGradient id="gx2f-v"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.82 0.14 305); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.16 305); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2f-c"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.88 0.11 200); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.78 0.12 200); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2f-well"><stop offset="0" style="stop-color: #fff"/><stop offset="0.18" style="stop-color: oklch(0.9 0.1 220); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.7 0.15 290); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.55 0.15 300); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#gx2f-haze)"/>
<path class="band" fill="none" stroke="url(#gx2f-band)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity="0.35"/>
<circle class="wg" r="26" fill="url(#gx2f-well)"/>
<g>${STARS.map(([, s, c], i) => `<circle class="st" data-i="${i}" r="${s}" fill="url(#gx2f-${c})"/>`).join('')}</g>
<circle class="wc" r="6.5" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'galaxy');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), bandEl = q('.band'), bg = q('.bg'), wg = q('.wg'), wc = q('.wc');
  const stars = [...svg.querySelectorAll('.st')];
  // wx, wy: the well. t0: the bearing of the pass. b: the light. run: the flow, in loops.
  const REST = { wx: 80, wy: 80, t0: 45, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const W = [st.wx, st.wy], at = path(W, st.t0), p0 = at(0), p1 = at(1);
    bandEl.setAttribute('d', band(W, st.t0));
    bg.setAttribute('x1', f(p0[0])); bg.setAttribute('y1', f(p0[1])); bg.setAttribute('x2', f(p1[0])); bg.setAttribute('y2', f(p1[1]));
    bandEl.setAttribute('opacity', f(0.35 + 0.25 * st.b));
    wg.setAttribute('cx', f(st.wx)); wg.setAttribute('cy', f(st.wy)); wg.setAttribute('r', f(26 + 5 * st.b));
    wc.setAttribute('cx', f(st.wx)); wc.setAttribute('cy', f(st.wy));
    stars.forEach(e => {
      const i = +e.dataset.i, [lane] = STARS[i], u = (st.run + i / N) % 1, p = at(u);
      // The cluster spreads after its pass, as the well pulls it apart.
      const len = Math.hypot(p[2], p[3]) || 1, w = lane * (2 + 8 * u);
      e.setAttribute('cx', f(p[0] - p[3] / len * w)); e.setAttribute('cy', f(p[1] + p[2] / len * w));
      e.setAttribute('opacity', f(Math.pow(Math.sin(Math.PI * u), 0.6) * (0.55 + 0.45 * st.b)));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer drags the well a little; the throw bends round it.
  const aim = p => p && tw({ wx: clamp(80 + (p[0] - 80) * 0.2, 72, 88), wy: clamp(80 + (p[1] - 80) * 0.2, 72, 88), t0: clamp(45 + (p[0] - 64) * 0.2, 33, 57) }, 2.4, 'power2.inOut');
  let flow = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      flow ??= gsap.to(st, { run: '+=1', duration: 9, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      // The stars step on to their rest places as the light falls.
      tw({ ...REST, run: Math.ceil(st.run * N) / N }, 2.6, 'power2.inOut');
    },
  };
}
