// Menu icon: lichtenberg. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"14 12 92 106"};

export const markup = '';

export function draw(svg) {
  const { gsap, TAU, el, d, $, toys, kit } = context(svg, 'lichtenberg');
  // Lichtenberg burn (a@lichtenberg-2): turned painted panel with birch edge; violet spark crawls toward pointer.
  {
    const { f, clamp, lerp, poly, lg, blur, light, clock, hook } = kit;
    const svg = $('lichtenberg').querySelector('svg'), u = 'lb-', TAU = Math.PI * 2;
    const PAINT = ['oklch(0.62 0.085 196)', 'oklch(0.46 0.075 210)'];
    const BIRCH = { top: 'oklch(0.8 0.05 80)', mid: 'oklch(0.62 0.06 70)', dark: 'oklch(0.42 0.05 60)' };
    const LAYERS = [
      { k: 'blister', c: 'oklch(0.78 0.05 185)', w: w => w + 4.4, o: 0.3 },
      { k: 'scorch', c: 'oklch(0.4 0.07 52)', w: w => w + 2.2 },
      { k: 'smoulder', c: 'oklch(0.72 0.19 50)', w: w => w + 2.6, glow: 1 },
      { k: 'char', c: 'oklch(0.15 0.02 40)', w: w => w },
      { k: 'ember', c: 'oklch(0.75 0.18 52)', w: w => w + 1.6, glow: 1 },
      { k: 'spark', c: 'oklch(0.64 0.27 305)', w: w => w + 4, glow: 2 },
      { k: 'core', c: 'oklch(0.97 0.04 320)', w: w => w * 0.45 + 0.6 },
    ];
    const MINW = 1.9;
    const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
    const growTree = (seed, root, arms = 5) => {
      const rnd = seeded(seed), segs = [];
      const grow = (p, ang, w, depth, d, arm, steps) => {
        for (let i = 0; i < steps; i++) {
          ang += (rnd() - 0.5) * 0.8;
          const L = (depth === 0 ? 8.6 : depth === 1 ? 6.4 : 5) * (0.8 + rnd() * 0.4);
          const q = [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L];
          segs.push({ a: p, b: q, w, d0: d, d1: d + L, arm });
          d += L; p = q; w = Math.max(MINW, w * 0.86);
          if (depth < 2 && i < steps - 1 && rnd() < (depth ? 0.5 : 0.75)) {
            const side = rnd() < 0.5 ? -1 : 1;
            grow(p, ang + side * (0.55 + rnd() * 0.4), Math.max(MINW, w * 0.72), depth + 1, d, arm, depth ? 2 : 3);
            ang -= side * 0.22;
          }
        }
      };
      const a0 = rnd() * TAU;
      for (let k = 0; k < arms; k++) {
        const ang = a0 + (k / arms) * TAU + (rnd() - 0.5) * 0.5;
        grow(root, ang, 5.2, 0, 0, ang, 4);
      }
      return segs;
    };
    const A_FACE = [[24, 14], [104, 22], [104, 102], [24, 112]];
    const A_SIDE = [[16, 18], [24, 14], [24, 112], [16, 107]];
    const A_ROOT = [48, 50], A_SEED = 23;
    const aMap = ([bu, bv]) => {
      const s = bu / 100, t = bv / 100, [p0, p1, p2, p3] = A_FACE;
      const top = [lerp(p0[0], p1[0], s), lerp(p0[1], p1[1], s)], bot = [lerp(p3[0], p2[0], s), lerp(p3[1], p2[1], s)];
      return [lerp(top[0], bot[0], t), lerp(top[1], bot[1], t)];
    };
    const aScale = ([bu]) => lerp(0.92, 0.8, clamp(bu / 100));
    const A_TREE = growTree(A_SEED, A_ROOT);
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.4)}${blur(`${u}g1`, 1)}${blur(`${u}g2`, 1.8)}
        ${lg(`${u}paint`, [[0, PAINT[0]], [1, PAINT[1]]], 'x1="0" y1="0" x2="0.7" y2="1"')}
        ${lg(`${u}side`, [[0, BIRCH.mid], [1, BIRCH.dark]], 'x1="0" y1="0" x2="0" y2="1"')}
        <clipPath id="${u}face"><path d="${poly(A_FACE)}"/></clipPath></defs>
      <ellipse cx="62" cy="113" rx="46" ry="3.6" fill="oklch(0.05 0.01 260)" opacity="0.55" filter="url(#${u}b)"/>
      <path d="${poly(A_SIDE)}" fill="url(#${u}side)"/>
      <path d="M${A_SIDE[0][0] + 1} ${A_SIDE[0][1] + 1.6}L${A_SIDE[1][0] - 0.6} ${A_SIDE[1][1] + 0.8}" stroke="${BIRCH.top}" stroke-width="2" stroke-linecap="round"/>
      <path d="${poly(A_FACE)}" fill="url(#${u}paint)"/>
      <g clip-path="url(#${u}face)"><g class="burn"></g><path class="flash" d="${poly(A_FACE)}" fill="oklch(0.7 0.2 305)" opacity="0"/><g class="fly"></g></g>
      <path d="${poly(A_FACE)}" fill="url(#${u}lit)" opacity="0.7"/>
      <path d="${poly(A_FACE)}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
    const burnG = svg.querySelector('.burn');
    const groups = LAYERS.map(L => el('g', {
      fill: 'none', stroke: L.c, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      ...(L.o ? { opacity: L.o } : {}), ...(L.glow ? { filter: `url(#${u}g${L.glow})` } : {}),
    }, burnG));
    const buckets = LAYERS.map(() => new Map());
    const rootDot = el('circle', { r: 3.4, fill: 'oklch(0.15 0.02 40)' }, burnG);
    const rootHot = el('circle', { r: 4.5, fill: 'oklch(0.9 0.12 320)', filter: `url(#${u}g2)`, opacity: 0 }, burnG);
    const segs = A_TREE.map(s => {
      const A = aMap(s.a), B = aMap(s.b), w = s.w * aScale(s.a);
      return { ...s, A, B, keys: LAYERS.map(L => Math.round(L.w(w) * 2) / 2), burn: 1, k: 1 };
    });
    const rootPt = aMap(A_ROOT);
    rootDot.setAttribute('cx', f(rootPt[0])); rootDot.setAttribute('cy', f(rootPt[1]));
    rootHot.setAttribute('cx', f(rootPt[0])); rootHot.setAttribute('cy', f(rootPt[1]));
    const drawBurn = ({ F, H = 16, V = 9, heat = 1, smoulder = 0, fresh = false }) => {
      const acc = LAYERS.map(() => new Map());
      const add = (li, key, d) => acc[li].set(key, (acc[li].get(key) || '') + d);
      const seg = (s, t0, t1) => {
        const p = [lerp(s.A[0], s.B[0], t0), lerp(s.A[1], s.B[1], t0)], q = [lerp(s.A[0], s.B[0], t1), lerp(s.A[1], s.B[1], t1)];
        return `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
      };
      for (const s of segs) {
        const e0 = s.d0 * s.k, e1 = s.d1 * s.k, span = e1 - e0;
        if (fresh) s.burn = 0;
        s.burn = Math.max(s.burn, clamp((F - e0) / span));
        if (s.burn > 0) for (const li of [0, 1, 3]) add(li, s.keys[li], seg(s, 0, s.burn));
        const band = (li, lo, hi) => {
          const t0 = clamp((lo - e0) / span), t1 = clamp((hi - e0) / span);
          if (t1 > t0) add(li, s.keys[li], seg(s, t0, t1));
        };
        if (smoulder > 0 && s.burn > 0) add(2, s.keys[2], seg(s, 0, s.burn));
        band(4, F - H, F);
        band(5, F - V, F);
        band(6, F - V * 0.7, F);
      }
      LAYERS.forEach((L, li) => {
        for (const [key, p] of buckets[li]) if (!acc[li].has(key)) p.setAttribute('d', '');
        for (const [key, d] of acc[li]) {
          let p = buckets[li].get(key);
          if (!p) { p = el('path', { 'stroke-width': key }, groups[li]); buckets[li].set(key, p); }
          p.setAttribute('d', d);
        }
      });
      groups[2].setAttribute('opacity', f(smoulder));
      for (const li of [4, 5, 6]) groups[li].setAttribute('opacity', f(heat));
      rootHot.setAttribute('opacity', f(heat * clamp(1 - F / 60)));
    };
    const endOf = () => segs.reduce((m, s) => Math.max(m, s.d1 * s.k), 0);
    const sparkLines = Array.from({ length: 4 }, () => el('line', { stroke: 'oklch(0.97 0.04 320)', 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: 0 }, svg.querySelector('.fly')));
    const spit = (x, y, dir) => sparkLines.forEach(l => {
      const a = dir + (Math.random() - 0.5) * 1.5, v = 9 + Math.random() * 10, s = { t: 0 };
      gsap.to(s, { t: 1, duration: 0.3 + Math.random() * 0.25, ease: 'power2.out', onUpdate() {
        const d = v * s.t, x1 = x + Math.cos(a) * d, y1 = y + Math.sin(a) * d, tl = 3.4 * (1 - s.t);
        gsap.set(l, { attr: { x1: x1 - Math.cos(a) * tl, y1: y1 - Math.sin(a) * tl, x2: x1, y2: y1 }, opacity: 1 - s.t });
      } });
    });
    const nearTip = p => segs.reduce((m, s) => { const d = Math.hypot(s.B[0] - p[0], s.B[1] - p[1]); return d < m.d ? { d, s } : m; }, { d: Infinity, s: null }).s;
    const flash = svg.querySelector('.flash');
    const st = { F: 999, heat: 0, smoulder: 0, fresh: false, live: false, ax: 0, ay: 0, tx: 0, ty: 0, alpha: 1 };
    let ptr = null, tl = null;
    const draw = () => {
      st.ax += (st.tx - st.ax) * 0.18; st.ay += (st.ty - st.ay) * 0.18;
      for (const s of segs) s.k = 1 - 0.34 * (Math.cos(s.arm) * st.ax + Math.sin(s.arm) * st.ay);
      drawBurn(st);
      st.fresh = false;
      burnG.setAttribute('opacity', f(st.alpha));
    };
    const clk = clock(draw);
    const cycle = () => {
      st.fresh = true; st.F = 0; st.heat = 1; st.smoulder = 0; st.alpha = 1;
      const end = endOf() + 18;
      tl = gsap.timeline({ onComplete: cycle })
        .to(st, { F: end, duration: 1.7, ease: 'power1.in' })
        .call(() => {
          gsap.fromTo(flash, { attr: { opacity: 0.4 } }, { attr: { opacity: 0 }, duration: 0.5, ease: 'power2.out' });
          const s = nearTip(ptr || rootPt);
          if (s) spit(s.B[0], s.B[1], Math.atan2(s.B[1] - s.A[1], s.B[0] - s.A[0]));
        }, null, 1.55)
        .to(st, { heat: 0, duration: 0.5 }, 1.7)
        .fromTo(st, { smoulder: 0.9 }, { smoulder: 0.25, duration: 1.3, ease: 'power2.out' }, 1.7)
        .to(st, { alpha: 0, smoulder: 0, duration: 0.3, ease: 'power1.in' }, 3.2);
    };
    draw();
    const aimAt = p => {
      ptr = p;
      const dx = p[0] - rootPt[0], dy = p[1] - rootPt[1], m = Math.hypot(dx, dy) || 1;
      st.tx = dx / m; st.ty = dy / m;
    };
    hook('lichtenberg', {
      enter(p) { if (p) aimAt(p); st.live = true; clk.start(); tl?.kill(); cycle(); },
      move(p) { if (p) aimAt(p); },
      leave() {
        ptr = null; st.live = false; tl?.kill(); tl = null; st.tx = 0; st.ty = 0;
        gsap.to(st, { F: endOf() + 40, heat: 0, smoulder: 0, alpha: 1, duration: 0.5, ease: 'power2.out', overwrite: true,
          onComplete: () => gsap.delayedCall(0.4, () => { if (!st.live) { draw(); clk.stop(); } }) });
      },
    });
  }
  return toys["lichtenberg"];
}
