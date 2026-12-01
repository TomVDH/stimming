// Menu icon: dijkstra. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"14 14 106 106"};

export const markup = '';

export function draw(svg) {
  const { gsap, el, d, $, toys, kit } = context(svg, 'dijkstra');
  // Dijkstra (a@dijkstra-2): neat street grid on a night tile; wave flows out, path draws to pointer.
  {
    const { f, clamp, lerp, hook } = kit;
    const svg = $('dijkstra').querySelector('svg'), u = 'dij-';
    const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
    const N0 = 7, S0 = 13, O0 = 25, AVE = 2;
    const MERGED = [[1, 3, 3, 5], [4, 1, 6, 3]];
    const city = (() => {
      const X = [], Y = [], E = [];
      for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) { X.push(O0 + i * S0); Y.push(O0 + j * S0); }
      const id = (i, j) => j * N0 + i;
      const cut = (i0, j0, i1, j1) => MERGED.some(([a, b, c, d]) => {
        const mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
        return mi > a && mi < c && mj > b && mj < d;
      });
      for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) {
        if (i < N0 - 1 && !cut(i, j, i + 1, j)) E.push([id(i, j), id(i + 1, j), j === AVE ? 0.5 : 1]);
        if (j < N0 - 1 && !cut(i, j, i, j + 1)) E.push([id(i, j), id(i, j + 1), 1]);
      }
      const w = E.map(([a, b, m]) => Math.hypot(X[a] - X[b], Y[a] - Y[b]) * m);
      return { X, Y, E, w, N: X.length };
    })();
    const run = s => {
      const { N, E, w } = city, d = new Array(N).fill(Infinity), par = new Array(N).fill(-1), done = new Array(N).fill(false);
      d[s] = 0;
      for (;;) {
        let cur = -1;
        for (let i = 0; i < N; i++) if (!done[i] && d[i] < Infinity && (cur < 0 || d[i] < d[cur])) cur = i;
        if (cur < 0) break;
        done[cur] = true;
        E.forEach(([a, b], k) => { const v = a === cur ? b : b === cur ? a : -1; if (v >= 0 && d[cur] + w[k] < d[v]) { d[v] = d[cur] + w[k]; par[v] = cur; } });
      }
      return { d, par, max: Math.max(...d.filter(Number.isFinite)) };
    };
    const SRC = 42, TGT = 13;
    const near = (p, skip) => {
      let best = 0, bd = Infinity;
      city.X.forEach((x, i) => { const dist = Math.hypot(x - p[0], city.Y[i] - p[1]); if (i !== skip && dist < bd) { bd = dist; best = i; } });
      return best;
    };
    const pathOf = (g, t) => { const a = []; for (let v = t; v >= 0; v = g.par[v]) a.unshift(v); return a; };
    const heat = t => `oklch(${f(0.86 - 0.3 * t)} ${f(0.13 + 0.03 * t)} ${f(84 - 46 * t)})`;
    const defs = el('defs', {}, svg);
    const flt = el('filter', { id: `${u}g`, x: -0.5, y: -0.5, width: 2, height: 2 }, defs);
    el('feGaussianBlur', { stdDeviation: 1.1, result: 'b' }, flt);
    const mg = el('feMerge', {}, flt);
    el('feMergeNode', { in: 'b' }, mg);
    el('feMergeNode', { in: 'SourceGraphic' }, mg);
    el('rect', { x: 20, y: 20, width: 100, height: 100, rx: 6, fill: 'oklch(0.07 0.01 265)' }, svg);
    el('rect', { x: 14, y: 14, width: 100, height: 100, rx: 6, fill: 'oklch(0.13 0.018 275)' }, svg);
    const lg = el('g', { filter: `url(#${u}g)` }, svg);
    const P = i => [city.X[i], city.Y[i]];
    const gc = el('g', {}, lg), gl = el('g', {}, lg), gt = el('g', {}, lg), gp = el('g', {}, lg), gn = el('g', {}, lg);
    city.E.forEach(([a, b]) => { const A = P(a), B = P(b); el('line', { x1: f(A[0]), y1: f(A[1]), x2: f(B[0]), y2: f(B[1]), stroke: 'oklch(0.27 0.02 270)', 'stroke-width': 1.4, 'stroke-linecap': 'square' }, gc); });
    const litL = city.E.map(() => el('line', { 'stroke-width': 1.8, 'stroke-linecap': 'round' }, gl));
    const tips = city.E.map(() => el('circle', { r: 1.6, fill: 'oklch(0.98 0.04 90)' }, gt));
    const pl = el('polyline', { fill: 'none', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1 }, gp);
    const sRect = el('rect', { width: 6.4, height: 6.4, fill: '#fff' }, gn);
    const tRect = el('rect', { width: 9.2, height: 9.2, fill: 'none', 'stroke-width': 1.5 }, gn);
    const sM = p => set(sRect, { x: f(p[0] - 3.2), y: f(p[1] - 3.2) });
    const tM = (p, lit) => set(tRect, { x: f(p[0] - 4.6), y: f(p[1] - 4.6), stroke: lit ? '#fff' : 'oklch(0.62 0.02 270)' });
    let g = run(SRC), s = SRC, t = TGT;
    const st = { W: 0, dim: 0, draw: 1 };
    const draw = () => {
      const W = st.W;
      city.E.forEach(([a, b], k) => {
        const [n0, n1] = g.d[a] <= g.d[b] ? [a, b] : [b, a];
        const fr = clamp((W - g.d[n0]) / city.w[k], 0, 1), L = litL[k], T = tips[k];
        if (!(fr > 0)) { L.setAttribute('display', 'none'); T.setAttribute('display', 'none'); return; }
        const A = P(n0), B = P(n1), q = [lerp(A[0], B[0], fr), lerp(A[1], B[1], fr)];
        set(L, { display: '', x1: f(A[0]), y1: f(A[1]), x2: f(q[0]), y2: f(q[1]), stroke: heat(g.d[n0] / g.max) });
        if (fr < 1) set(T, { display: '', cx: f(q[0]), cy: f(q[1]), opacity: f(0.5 + 0.5 * Math.sin(fr * Math.PI)) });
        else T.setAttribute('display', 'none');
      });
      gl.setAttribute('opacity', f(1 - 0.78 * st.dim));
      const locked = W >= g.d[t];
      pl.setAttribute('display', locked ? '' : 'none');
      if (locked) set(pl, { points: pathOf(g, t).map(i => P(i).map(f).join(',')).join(' '), 'stroke-dashoffset': f(1 - st.draw) });
      sM(P(s)); tM(P(t), locked);
    };
    let tl = null, demo = null;
    const play = () => {
      tl?.kill();
      st.W = 0; st.dim = 0; st.draw = 0;
      const lockAt = (g.d[t] / (g.max * 1.05)) * 1.3;
      tl = gsap.timeline({ onUpdate: draw })
        .to(st, { W: g.max * 1.05, duration: 1.3, ease: 'none' }, 0)
        .to(st, { draw: 1, duration: 0.3, ease: 'power2.out' }, lockAt)
        .to(st, { dim: 1, duration: 0.9, ease: 'sine.inOut' }, lockAt + 0.35);
    };
    const rest = () => { tl?.kill(); g = run(SRC); s = SRC; t = TGT; gsap.to(st, { W: g.max * 1.05, dim: 0, draw: 1, duration: 0.6, ease: 'power2.out', onUpdate: draw }); };
    st.W = g.max * 1.05; draw();
    hook('dijkstra', {
      enter(p) {
        if (!p) { demo?.kill(); play(); demo = gsap.timeline({ repeat: -1, repeatDelay: 2.6 }).call(() => { t = Math.floor(Math.random() * city.N); if (t === s || !Number.isFinite(g.d[t])) t = TGT; play(); }); return; }
        t = near(p, s); play();
      },
      move(p) { if (!p) return; const n = near(p, s); if (n === t || !Number.isFinite(g.d[n])) return; t = n; if (st.W >= g.d[t]) gsap.fromTo(st, { draw: 0 }, { draw: 1, duration: 0.22, ease: 'power2.out', onUpdate: draw }); draw(); },
      leave() { demo?.kill(); demo = null; rest(); },
    });
  }
  return toys["dijkstra"];
}
