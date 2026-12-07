// Menu icon: Lathe, a beech spindle between the centres, half raw blank, half turned.
// Hover runs the lathe up; the grain slides round, then smears into rings.
// The gouge follows the pointer along the work; up cuts deeper and throws curls.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '3 26 122 98' };

const f = n => +n.toFixed(2);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

// The work: its ends, its axis height, the blank radius, the stations.
const A = { x0: 14, x1: 114, cy: 50, R: 22, n: 56 };
const AX = Array.from({ length: A.n }, (_, i) => A.x0 + ((A.x1 - A.x0) * i) / (A.n - 1));
// The rest profile: raw blank on the left; a bead, a cove and a bead on the right.
const REST = AX.map(x => {
  const t = (x - A.x0) / (A.x1 - A.x0), turned = smooth(0.4, 0.47, t);
  const g = (c, w) => Math.exp(-(((t - c) / w) ** 2));
  return A.R - turned * (4 - 3.2 * g(0.6, 0.045) + 4.5 * g(0.76, 0.055) - 2.6 * g(0.9, 0.03));
});
// The gouge leans in from below and to the right; it rests here along the work.
const DIR = [0.42, 0.91];
const TOOL = lerp(A.x0, A.x1, 0.47);
// Five grain bands round the work; the rings that show at speed.
const BANDS = 5, RINGS = [24, 33, 41, 58, 69, 83, 96, 105];
const CURLS = 12;
const GRAIN = 'oklch(0.38 0.07 48)';
const CURL = 'oklch(0.88 0.06 80)';

const outline = r => {
  let d = '';
  for (let i = 0; i < A.n; i++) d += `${i ? 'L' : 'M'}${f(AX[i])} ${f(A.cy - r[i])}`;
  for (let i = A.n - 1; i >= 0; i--) d += `L${f(AX[i])} ${f(A.cy + r[i])}`;
  return d + 'Z';
};
const radiusAt = (r, x) => {
  const k = clamp((x - A.x0) / (A.x1 - A.x0)) * (A.n - 1), i = Math.min(A.n - 2, Math.floor(k));
  return lerp(r[i], r[i + 1], k - i);
};
// The gouge from its tip along DIR: steel, a brass ferrule, a walnut handle.
const gouge = (tx, ty) => {
  const at = k => `${f(tx + DIR[0] * k)} ${f(ty + DIR[1] * k)}`;
  return `<path d="M${at(0)}L${at(22)}" stroke="oklch(0.62 0.012 250)" stroke-width="8"/>`
    + `<path d="M${at(1)}L${at(21)}" stroke="oklch(0.88 0.01 250)" stroke-width="3" transform="translate(-1.4 -0.6)"/>`
    + `<path d="M${at(22)}L${at(26)}" stroke="oklch(0.78 0.12 85)" stroke-width="11"/>`
    + `<path d="M${at(29)}L${at(50)}" stroke="oklch(0.42 0.07 45)" stroke-width="12" stroke-linecap="round"/>`
    + `<path d="M${at(30)}L${at(48)}" stroke="oklch(0.6 0.08 50)" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round" transform="translate(-2 -1)"/>`;
};

const stops = s => s.map(([o, c]) => `<stop offset="${o}" style="stop-color: ${c}"/>`).join('');
const XY = `gradientUnits="userSpaceOnUse" x1="0" y1="${A.cy - A.R}" x2="0" y2="${A.cy + A.R}"`;
const D0 = outline(REST);

export const markup = `<defs>
  <linearGradient id="lathe-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="lathe-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="lathe-steel" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'oklch(0.86 0.01 250)'], [1, 'oklch(0.5 0.015 250)']])}</linearGradient>
  <linearGradient id="lathe-skin" ${XY}>${stops([[0, 'oklch(0.5 0.075 52)'], [0.3, 'oklch(0.62 0.085 58)'], [1, 'oklch(0.3 0.05 44)']])}</linearGradient>
  <linearGradient id="lathe-fresh" ${XY}>${stops([[0, 'oklch(0.8 0.07 76)'], [0.3, 'oklch(0.91 0.055 82)'], [1, 'oklch(0.54 0.07 62)']])}</linearGradient>
  <linearGradient id="lathe-fm" gradientUnits="userSpaceOnUse" x1="${A.x0}" y1="0" x2="${A.x1}" y2="0">${REST.map((r, i) => `<stop class="fs" offset="${f(i / (A.n - 1))}" style="stop-color: #fff; stop-opacity: ${f(clamp((A.R - 0.4 - r) / 2.5))}"/>`).join('')}</linearGradient>
  <mask id="lathe-m" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#lathe-fm)"/></mask>
  <clipPath id="lathe-c"><path class="bd" d="${D0}"/></clipPath>
  <filter id="lathe-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs>
<ellipse cx="64" cy="${A.cy + A.R + 8}" rx="54" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#lathe-blur)"/>
<path d="M4 ${A.cy - 8}L14 ${A.cy - 6}L14 ${A.cy + 6}L4 ${A.cy + 8}Z" fill="url(#lathe-steel)"/>
<path d="M114 ${A.cy - 7}L124 ${A.cy - 3}L124 ${A.cy + 3}L114 ${A.cy + 7}Z" fill="url(#lathe-steel)"/>
<path class="bd" d="${D0}" fill="url(#lathe-skin)"/>
<path class="bd" d="${D0}" fill="url(#lathe-fresh)" mask="url(#lathe-m)"/>
<g clip-path="url(#lathe-c)">
  ${Array.from({ length: BANDS }, () => `<path class="gb" fill="none" stroke="${GRAIN}" stroke-linecap="round" opacity="0"/>`).join('')}
  ${RINGS.map(() => `<path class="rg" stroke="${GRAIN}" stroke-width="2.4" opacity="0"/>`).join('')}
</g>
<path class="bd" d="${D0}" fill="url(#lathe-lit)"/>
<path class="bd" d="${D0}" fill="none" stroke="url(#lathe-rim)" stroke-width="2" stroke-linejoin="round"/>
<g class="tool">${gouge(TOOL, A.cy + radiusAt(REST, TOOL) + 3)}</g>
${Array.from({ length: CURLS }, () => `<path class="sv" d="M3 0A3 3 0 1 1 0 -3" fill="none" stroke="${CURL}" stroke-width="3" stroke-linecap="round" opacity="0"/>`).join('')}`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'lathe');
  const all = s => [...svg.querySelectorAll(s)];
  const shape = all('.bd'), fresh = all('.fs'), bands = all('.gb'), rings = all('.rg'), curls = all('.sv');
  const tool = svg.querySelector('.tool');
  const r = REST.slice();
  const st = { e: 0, to: 0, ph: 0, live: false, on: false, last: 0, gx: TOOL, tx: TOOL, depth: 0, gap: 3, acc: 0 };
  const cs = curls.map(() => ({ on: false }));

  const paint = () => {
    const d = outline(r);
    shape.forEach(p => p.setAttribute('d', d));
    // Cut wood shows pale; the old skin stays dark.
    fresh.forEach((s, i) => { s.style.stopOpacity = f(clamp((A.R - 0.4 - r[i]) / 2.5)); });
    // The grain slides round with the spin and smears out at speed.
    const smear = smooth(0.45, 1, st.e);
    bands.forEach((b, k) => {
      const th = st.ph + (k * Math.PI * 2) / BANDS, s = Math.sin(th), c = Math.cos(th);
      if (c <= 0.05) { b.setAttribute('opacity', 0); return; }
      let p = '';
      for (let i = 0; i < A.n; i += 3) p += `${i ? 'L' : 'M'}${f(AX[i])} ${f(A.cy + r[i] * s * 0.9 + 1.6 * Math.sin(AX[i] * 0.11 + k * 1.7))}`;
      b.setAttribute('d', p);
      b.setAttribute('stroke-width', f(2 + 2 * c));
      b.setAttribute('opacity', f(0.34 * c * (1 - smear)));
    });
    rings.forEach((g, j) => {
      const x = RINGS[j], h = radiusAt(r, x);
      g.setAttribute('d', `M${x} ${f(A.cy - h)}L${x} ${f(A.cy + h)}`);
      g.setAttribute('opacity', f(0.24 * smear));
    });
    tool.innerHTML = gouge(st.gx, A.cy + radiusAt(r, st.gx) + st.gap);
    curls.forEach((el, i) => {
      const p = cs[i];
      if (!p.on) { el.setAttribute('opacity', 0); return; }
      el.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.a)}) scale(${f(p.s)})`);
      el.setAttribute('opacity', f(clamp(1.4 - p.t * 1.6)));
    });
  };
  const spawn = (x, y) => {
    const p = cs.find(q => !q.on);
    if (p) Object.assign(p, { on: true, x, y, vx: 10 + Math.random() * 60, vy: -70 + Math.random() * 60, a: Math.random() * 360, va: (Math.random() - 0.5) * 900, t: 0, s: 1 + Math.random() * 0.6 });
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = st.last ? Math.min(0.05, now - st.last) : 0;
    st.last = now;
    st.e = ease(st.e, st.to, st.live ? 1.8 : 1.1, dt);
    st.ph += dt * 9 * st.e;
    st.gx = ease(st.gx, st.tx, 12, dt);
    // The gouge bites only into turning wood.
    const cutting = st.live && st.e > 0.35;
    st.gap = ease(st.gap, cutting ? 0 : 3, 8, dt);
    let vol = 0;
    if (cutting) {
      for (let i = 0; i < A.n; i++) {
        const dx = (AX[i] - st.gx) / 6;
        if (Math.abs(dx) >= 1) continue;
        const goal = Math.max(7, A.R - 2 - st.depth * (1 - dx * dx));
        if (r[i] <= goal) continue;
        const cut = (r[i] - goal) * Math.min(1, dt * 6 * st.e);
        r[i] -= cut;
        vol += cut;
      }
    }
    // Wood removed throws curls out of the cut.
    st.acc += vol * 0.5;
    const ty = A.cy + radiusAt(r, st.gx);
    while (st.acc > 1) { st.acc -= 1; spawn(st.gx + 3, ty + 2); }
    let flying = false;
    cs.forEach(p => {
      if (!p.on) return;
      flying = true;
      p.t += dt; p.vy += 150 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.t > 0.9) p.on = false;
    });
    // A fresh blank comes back once the spin has stopped.
    let off = 1;
    if (!st.live && st.e < 0.15) {
      off = 0;
      r.forEach((v, i) => { r[i] = ease(v, REST[i], 1.6, dt); off = Math.max(off, Math.abs(r[i] - REST[i])); });
    }
    paint();
    // The clock stops once the work is at rest and whole again.
    if (!st.live && st.e < 0.01 && off < 0.05 && !flying && Math.abs(st.gx - st.tx) < 0.1) {
      st.e = 0; st.gx = st.tx; st.gap = 3;
      r.forEach((_, i) => { r[i] = REST[i]; });
      paint();
      gsap.ticker.remove(tick);
      st.on = false;
    }
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const aim = p => {
    if (!p) { st.depth = 5; return; }
    st.tx = clamp(p[0], A.x0 + 5, A.x1 - 5);
    // Up cuts deeper, as in the toy.
    st.depth = clamp((A.cy + 42 - p[1]) / 60) * 13;
  };
  return {
    enter(p) {
      st.live = true;
      st.to = 1;
      aim(p);
      if (st.on) return;
      st.on = true;
      st.last = 0;
      gsap.ticker.add(tick);
    },
    move: aim,
    leave() {
      st.live = false;
      st.to = 0;
      st.tx = TOOL;
      if (st.on) return;
      st.on = true;
      st.last = 0;
      gsap.ticker.add(tick);
    },
  };
}
