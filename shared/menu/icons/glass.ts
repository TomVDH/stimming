import type { Point, GradientStop, IconInstance } from '../types.js';
interface Shard { k: number; S: Point[]; d: string; side: string; c: Point; }
interface LiveShard extends Shard {
  sg: SVGPathElement; fg: SVGGElement; out: Point;
  x: number; y: number; r: number; vx: number; vy: number; vr: number;
  sc: number; sy: number; mode: number; wait: number; dz: number;
}

// Menu icon: glass. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"21 12 86.2 103.8"};

export const markup = '';

export function draw(svg: SVGSVGElement): IconInstance {
  const { el, d, $, toys, kit } = context(svg, 'glass');
  // Glass: a thick sheet of float glass with a spider-web fracture (icon spike glass-1, A).
  {
    const { f, clamp, poly, lg, rg, blur, light, clock, hash, hook } = kit;
    const svg = $('glass').querySelector('svg')!, u = 'gls-';
    const { sin, cos, PI, hypot } = Math;
    const FACE: GradientStop[] = [[0, 'oklch(0.95 0.035 188)'], [0.45, 'oklch(0.79 0.075 198)'], [1, 'oklch(0.5 0.09 222)']];
    const EDGE: GradientStop[] = [[0, 'oklch(0.86 0.15 160)'], [0.55, 'oklch(0.66 0.14 165)'], [1, 'oklch(0.46 0.1 175)']];
    const CRUSH = 'oklch(0.97 0.012 200)';
    const area = (P: Point[]) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
    const centroid = (P: Point[]): Point => { let x = 0, y = 0; P.forEach(p => { x += p[0]; y += p[1]; }); return [x / P.length, y / P.length]; };
    const inside = (P: Point[], q: Point) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < ((P[j][0] - P[i][0]) * (q[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
      return c;
    };
    const clipRect = (P: Point[], W: number, H: number) => {
      const sides: [((p: Point) => boolean), ((a: Point, b: Point) => number)][] = [[p => p[0] >= 0, (a, b) => a[0] / (a[0] - b[0])], [p => p[0] <= W, (a, b) => (a[0] - W) / (a[0] - b[0])], [p => p[1] >= 0, (a, b) => a[1] / (a[1] - b[1])], [p => p[1] <= H, (a, b) => (a[1] - H) / (a[1] - b[1])]];
      for (const [ok, t] of sides) {
        const out: Point[] = [];
        for (let i = 0; i < P.length; i++) {
          const a = P[i], b = P[(i + 1) % P.length], ia = ok(a), ib = ok(b);
          if (ia) out.push(a);
          if (ia !== ib) { const k = t(a, b); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
        }
        P = out; if (!P.length) break;
      }
      return P;
    };
    const inset = (S: Point[], keep: boolean[], dist: number): Point[] => {
      const m = S.length, sg = Math.sign(area(S)) || 1, C = centroid(S);
      const L = S.map((p, i) => { const q = S[(i + 1) % m], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy) || 1, o = keep[i] ? 0 : dist; return [p[0] - (sg * dy / len) * o, p[1] + (sg * dx / len) * o, dx, dy]; });
      return S.map((p, i): Point => {
        const A = L[(i - 1 + m) % m], B = L[i], den = A[2] * B[3] - A[3] * B[2];
        if (Math.abs(den) < 1e-3 * hypot(A[2], A[3]) * hypot(B[2], B[3])) return [B[0], B[1]];
        const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / den, x: Point = [A[0] + A[2] * t, A[1] + A[3] * t];
        if (hypot(x[0] - p[0], x[1] - p[1]) > 3 * dist) { const v = [C[0] - p[0], C[1] - p[1]], l = hypot(...v) || 1; return [p[0] + (v[0] / l) * dist, p[1] + (v[1] / l) * dist]; }
        return x;
      });
    };
    const AX = 21, AY = 12, AW = 88, AH = 84, ASL = 0.2;
    const g: { W: number; H: number; c: Point; n: number; R: number[]; s: number; gap: number; e: Point; map(u: number, v: number): Point; sheen: Point; ground(x: number): number; dz: Point; xr: Point } = { W: AW, H: AH, c: [AW * 0.44, AH * 0.42], n: 7, R: [9, 17, 31], s: 3, gap: 1.35, e: [2.6, 2.2], map: (pu: number, pv: number): Point => [AX + pu * 0.95, AY + pu * ASL + pv], sheen: [70, 92], ground: (x: number) => AY + AH + ((x - AX) / 0.95) * ASL, dz: [3, 9], xr: [AX + 4, AX + AW * 0.95 - 2] };
    const ang = Array.from({ length: g.n }, (_, i) => -PI / 2 + ((i + (hash(g.s + i) - 0.5) * 0.55) / g.n) * 2 * PI);
    const at = (i: number, r: number, j: number): Point => { const a = ang[i % g.n] + (hash(g.s + 40 + i * 7 + j) - 0.5) * 0.18; return [g.c[0] + cos(a) * r, g.c[1] + sin(a) * r]; };
    const P = ang.map((_, i) => g.R.map((r, k) => at(i, r * (0.84 + 0.32 * hash(g.s + 90 + i * 5 + k)), k)));
    const mid = (i: number, k: number): Point => { const a = P[i][k], b = P[(i + 1) % g.n][k], q = 0.1 + 0.1 * hash(g.s + 200 + i * 3 + k), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [m[0] + (g.c[0] - m[0]) * q, m[1] + (g.c[1] - m[1]) * q]; };
    const far = (i: number) => at(i, 4 * Math.max(g.W, g.H), 9), cells: { k: number; P: Point[] }[] = [], last = g.R.length - 1;
    for (let i = 0; i < g.n; i++) {
      const j = (i + 1) % g.n;
      cells.push({ k: 0, P: [g.c, P[i][0], mid(i, 0), P[j][0]] });
      for (let k = 1; k <= last; k++) cells.push({ k, P: [P[i][k - 1], P[i][k], mid(i, k), P[j][k], P[j][k - 1], mid(i, k - 1)] });
      cells.push({ k: g.R.length, P: [P[i][last], far(i), far(j), P[j][last], mid(i, last)] });
    }
    const on = (a: Point, b: Point) => (Math.abs(a[0]) < 0.01 && Math.abs(b[0]) < 0.01) || (Math.abs(a[0] - g.W) < 0.01 && Math.abs(b[0] - g.W) < 0.01) || (Math.abs(a[1]) < 0.01 && Math.abs(b[1]) < 0.01) || (Math.abs(a[1] - g.H) < 0.01 && Math.abs(b[1] - g.H) < 0.01);
    const shards: Shard[] = [];
    for (const cl of cells.map(c => ({ ...c, P: clipRect(c.P, g.W, g.H) })).filter(c => c.P.length > 2 && Math.abs(area(c.P)) > 1)) {
      const keep = cl.P.map((p, i) => on(p, cl.P[(i + 1) % cl.P.length])), raw = cl.P.map(p => g.map(p[0], p[1])), S = inset(raw, keep, cl.k ? g.gap : g.gap * 0.4);
      if (Math.sign(area(S)) !== Math.sign(area(raw)) || Math.abs(area(S)) < 2.5) continue;
      const side = S.map((p, i) => { const q = S[(i + 1) % S.length], Q: Point[] = [p, q, [q[0] + g.e[0], q[1] + g.e[1]], [p[0] + g.e[0], p[1] + g.e[1]]]; return poly(area(Q) < 0 ? Q.reverse() : Q); }).join('');
      shards.push({ k: cl.k, S, d: poly(S), side, c: centroid(S) });
    }
    const [x0, y0] = g.map(0, 0), [x1, y1] = g.map(g.W, g.H), box = `x="${f(Math.min(x0, x1))}" y="${f(y0)}" width="${f(Math.abs(x1 - x0) + 1)}" height="${f(y1 - y0 + 1)}"`;
    const band = (a: number, w: number) => poly([[a, -40], [a + w, -40], [a + w - 260, 220], [a - 260, 220]]);
    const userTL = `gradientUnits="userSpaceOnUse" x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"`;
    const aFoot = [g.map(0, AH), g.map(AW, AH)], fmid = [(aFoot[0][0] + aFoot[1][0]) / 2, (aFoot[0][1] + aFoot[1][1]) / 2];
    svg.innerHTML = `<defs>${light(u)}${lg(`${u}face`, FACE, userTL)}${lg(`${u}prim`, [[0, '#fff', 0.7], [0.5, '#fff', 0]], userTL)}
        ${lg(`${u}edge`, EDGE, 'x1="0" y1="0" x2="1" y2="1"')}${rg(`${u}cau`, [[0, 'oklch(0.85 0.1 190)', 0.4], [1, 'oklch(0.85 0.1 190)', 0]])}${blur(`${u}hb`, 2.4)}
        <pattern id="${u}pic" patternUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="url(#${u}face)"/><path d="${band(g.sheen[0], 15)}" fill="#fff" opacity="0.34"/><path d="${band(g.sheen[1], 6)}" fill="#fff" opacity="0.22"/><rect ${box} fill="url(#${u}lit)"/></pattern>
        <pattern id="${u}crush" patternUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="${CRUSH}"/><rect ${box} fill="url(#${u}lit)"/></pattern></defs>
      <ellipse cx="${f(fmid[0])}" cy="${f(fmid[1] + 5)}" rx="48" ry="8" fill="url(#${u}cau)" filter="url(#${u}hb)" transform="rotate(${f((Math.atan(ASL / 0.95) * 180) / PI)} ${f(fmid[0])} ${f(fmid[1] + 5)})"/>
      <g class="sides"></g><g class="faces"></g><g class="fly"></g>`;
    const sideL = svg.querySelector('.sides')!, faceL = svg.querySelector('.faces')!, flyL = svg.querySelector('.fly')!, hit = g.map(g.c[0], g.c[1]);
    const S: LiveShard[] = shards.map(sh => {
      const sg = el('path', { d: sh.k ? sh.side : 'M0 0', fill: `url(#${u}edge)` }, sideL), fg = el('g', {}, faceL);
      el('path', { d: sh.d, fill: `url(#${u}${sh.k === 0 ? 'crush' : 'pic'})` }, fg);
      el('path', { d: sh.d, fill: 'none', stroke: `url(#${u}prim)`, 'stroke-width': 2, 'stroke-linejoin': 'round' }, fg);
      const dx = sh.c[0] - hit[0], dy = sh.c[1] - hit[1], l = hypot(dx, dy) || 1;
      return { ...sh, sg, fg, out: [dx / l, dy / l], x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, sc: 1, sy: 1, mode: 0, wait: 0, dz: 0 };
    });
    const st: { live: boolean; q: number; t: number; last: number; order: LiveShard[] } = { live: false, q: 0, t: 0, last: -9, order: [] };
    const put = (s: LiveShard) => {
      const cx = s.c[0], cy = s.c[1], qx = s.mode ? 0 : s.out[0] * st.q * 1.6, qy = s.mode ? 0 : s.out[1] * st.q * 1.6;
      const tr = `translate(${f(cx + s.x + qx)} ${f(cy + s.y + qy)}) scale(${f(s.sc)} ${f(s.sc * s.sy)}) rotate(${f(s.r)}) translate(${f(-cx)} ${f(-cy)})`;
      s.sg.setAttribute('transform', tr); s.fg.setAttribute('transform', tr);
    };
    const knock = (s: LiveShard, from: Point) => {
      if (s.mode) return;
      const dx = s.c[0] - from[0], dy = s.c[1] - from[1], l = hypot(dx, dy) || 1;
      Object.assign(s, { mode: 1, vx: (dx / l) * (26 + 30 * Math.random()), vy: -40 - 50 * Math.random() + (dy / l) * 20, vr: (Math.random() - 0.5) * 520, sc: 1.18, dz: g.dz[0] + Math.random() * (g.dz[1] - g.dz[0]) });
      flyL.append(s.sg, s.fg); st.order.push(s); st.q = Math.max(st.q, 0.7);
    };
    const lp = clock(time => {
      const dt = Math.min(0.1, time - (st.t || time)); st.t = time; st.q *= 0.8;
      let busy = st.q > 0.01;
      for (const s of S) {
        if (s.mode === 1) {
          s.vy += 460 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; s.sc += (1 - s.sc) * 0.12;
          const X = s.c[0] + s.x; if (X < g.xr[0] || X > g.xr[1]) { s.x = clamp(X, g.xr[0], g.xr[1]) - s.c[0]; s.vx *= -0.3; }
          const floor = g.ground(s.c[0] + s.x) + s.dz - s.c[1];
          if (s.y >= floor) { s.y = floor; if (s.vy > 80) { s.vy *= -0.3; s.vx *= 0.5; s.vr *= 0.5; } else s.mode = 2; }
          busy = true;
        } else if (s.mode === 2) {
          s.sy += (0.42 - s.sy) * 0.3; s.x += s.vx * dt; s.vx *= 0.75; s.r += s.vr * dt; s.vr *= 0.7; s.sc += (1 - s.sc) * 0.3;
          if (Math.abs(s.sy - 0.42) > 0.01 || Math.abs(s.vx) > 1) busy = true;
        } else if (s.mode === 3) {
          busy = true; if ((s.wait -= dt) > 0) continue;
          s.x *= 0.72; s.y *= 0.72; s.r *= 0.72; s.sy += (1 - s.sy) * 0.3; s.sc = 1 + 0.12 * Math.min(1, hypot(s.x, s.y) / 30);
          if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.r) < 0.2) { Object.assign(s, { mode: 0, x: 0, y: 0, r: 0, sy: 1, sc: 1 }); sideL.append(s.sg); faceL.append(s.fg); }
        }
        put(s);
      }
      if (!busy) lp.stop();
    });
    S.forEach(put);
    const moveG = (p: Point | null, now: boolean) => {
      if (!p || !st.live) return;
      if (!now && st.t - st.last < 0.09) return;
      const s = S.find(q => !q.mode && inside(q.S, p));
      if (s) { knock(s, p); st.last = st.t; lp.start(); }
    };
    hook('glass', {
      enter(p) { st.live = true; st.q = 1; S.filter(s => s.k === 0).forEach(s => knock(s, hit)); if (p) moveG(p, true); lp.start(); },
      move: p => moveG(p, false),
      leave() { st.live = false; st.order.reverse().forEach((s, i) => { if (s.mode) Object.assign(s, { mode: 3, wait: Math.min(0.6, i * 0.04) }); }); st.order = []; lp.start(); },
    });
  }
  return toys["glass"];
}
