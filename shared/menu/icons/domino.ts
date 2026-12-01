import type { Point, GradientStop, IconInstance } from '../types.js';
type Vec3 = [number, number, number];
type Quaternion = number[];
type Support = { c: number; f?: never } | { f: number; c?: never };
interface Push { k: number; t: number; }
interface ChainTile { c: Point; d: Point; hue: number; thin: number; a: number; }
interface LooseTile {
  kind: string; P0: Vec3; ext: Vec3; hue: number; sup: Support[]; thin: number;
}
interface FallingTile extends LooseTile { q1: Quaternion; P1: Vec3; D: number; }
interface PosedTile { t: Pick<ChainTile, 'hue' | 'thin'>; corners: Vec3[]; }
interface View { e: Vec3; proj(p: Vec3): Point; box: number[]; }

// Menu icon: domino. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg: SVGSVGElement): IconInstance {
  const { gsap, d, $, toys, kit } = context(svg, 'domino');
  // Domino Day: a pyramid fed by a warm run (icon spike domino-1, A).
  {
    const { f, clamp, lerp, poly, blur, light, hash, hook } = kit;
    const svg = $('domino').querySelector('svg')!, u = 'dom-';
    const { sin, cos, PI, sqrt, hypot } = Math;
    const add = (a: readonly number[], b: readonly number[]): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const sub = (a: readonly number[], b: readonly number[]): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const mul = (a: readonly number[], s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
    const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a: readonly number[], b: readonly number[]): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a: readonly number[]) => mul(a, 1 / hypot(...a));
    const Q0: Quaternion = [1, 0, 0, 0];
    const qAxis = (ax: Vec3, t: number): Quaternion => [cos(t / 2), ...mul(ax, sin(t / 2))];
    const qMul = (a: Quaternion, b: Quaternion): Quaternion => [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
    const qRot = (q: Quaternion, v: number[]) => { const qu: Vec3 = [q[1], q[2], q[3]], t = mul(cross(qu, v), 2); return add(add(v, mul(t, q[0])), cross(qu, t)); };
    const qSlerp = (a: Quaternion, b: Quaternion, t: number): Quaternion => {
      let dd = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
      if (dd < 0) { b = b.map(v => -v); dd = -dd; }
      if (dd > 0.9995) { const r = a.map((v, i) => v + (b[i] - v) * t), l = hypot(...r); return r.map(v => v / l); }
      const th = Math.acos(dd), s = sin(th);
      return a.map((v, i) => (v * sin((1 - t) * th) + b[i] * sin(t * th)) / s);
    };
    const H = 22, W = 11, TK = 5.5, STOREY = H + TK, V = 125, DUR = 0.36, G = 650;
    const LIGHT = unit([-0.5, 0.85, 0.55]);
    const BITS = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
    const FACES = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]];
    const FACE_AXIS = [0, 0, 1, 1, 2, 2];
    const apart = (A: Point[], B: Point[]) => {
      for (const Q of [A, B]) for (let i = 0; i < 4; i++) {
        const p = Q[i], q = Q[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0];
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const v of A) { const dd = v[0] * nx + v[1] * ny; a0 = Math.min(a0, dd); a1 = Math.max(a1, dd); }
        for (const v of B) { const dd = v[0] * nx + v[1] * ny; b0 = Math.min(b0, dd); b1 = Math.max(b1, dd); }
        if (a1 <= b0 + 1e-6 || b1 <= a0 + 1e-6) return true;
      }
      return false;
    };
    const scene = (runPts: Point[]) => {
      const BASE = [-33, -11, 11, 33].map((x): Point => [x, 0]);
      const pts = [...runPts, ...BASE], nRun = runPts.length;
      const chain = pts.map((c, k): ChainTile => {
        const nx = pts[Math.min(pts.length - 1, k + 1)], pv = pts[Math.max(0, k - 1)];
        const dd = k >= nRun - 1 ? [1, 0] : [nx[0] - pv[0], nx[1] - pv[1]], l = hypot(...dd);
        return { c, d: [dd[0] / l, dd[1] / l], hue: k < nRun ? 26 + (k / Math.max(1, nRun - 1)) * 70 : 148, thin: 0, a: 0 };
      });
      for (let k = 1; k < chain.length; k++) chain[k].a = chain[k - 1].a + hypot(chain[k].c[0] - chain[k - 1].c[0], chain[k].c[1] - chain[k - 1].c[1]);
      const tip = (t: ChainTile, th: number, a: number, y: number): Point => { const pa = t.a + TK / 2, cs = cos(th), sn = sin(th); return [pa + (a - pa) * cs + y * sn, y * cs - (a - pa) * sn]; };
      const quad = (t: ChainTile, th: number) => [[t.a - TK / 2, 0], [t.a + TK / 2, 0], [t.a + TK / 2, H], [t.a - TK / 2, H]].map(([a, y]) => tip(t, th, a, y));
      const chainCorners = (t: ChainTile, th: number) => BITS.map(([bx, by, bz]): Vec3 => {
        const [ta, ty] = tip(t, th, t.a + (bx ? TK / 2 : -TK / 2), by ? H : 0), da = ta - t.a, b = bz ? W / 2 : -W / 2;
        return [t.c[0] + t.d[0] * da - t.d[1] * b, ty, t.c[1] + t.d[1] * da + t.d[0] * b];
      });
      const looseTiles: LooseTile[] = [];
      const loose = (kind: string, P0: Vec3, ext: Vec3, hue: number, sup: Support[]) => { looseTiles.push({ kind, P0, ext, hue, sup, thin: ext.indexOf(Math.min(...ext)) }); return looseTiles.length - 1; };
      let posts: Support[] = BASE.map((_, j) => ({ c: nRun + j }));
      for (let s = 0; s < 3; s++) {
        const lin = [];
        for (let j = 0; j < 3 - s; j++) lin.push(loose('lintel', [-22 + 11 * s + 22 * j, s * STOREY + H + TK / 2, 0], [H / 2, TK / 2, W / 2], 172 + s * 52, [posts[j], posts[j + 1]]));
        if (s === 2) { loose('crown', [0, 3 * STOREY + H / 2, 0], [W / 2, H / 2, TK / 2], 312, [{ f: lin[0] }]); break; }
        posts = lin.map((l, j) => ({ f: loose('upright', [-22 + 11 * s + 22 * j, (s + 1) * STOREY + H / 2, 0], [TK / 2, H / 2, W / 2], 198 + s * 52, [{ f: l }]) }));
      }
      const landed: { x: number; z: number; top: number }[] = [];
      const fall: FallingTile[] = looseTiles.map((F, i) => {
        const h1 = hash(i + 1), h2 = hash(i + 31), h3 = hash(i + 61);
        const yaw = qAxis([0, 1, 0], (h1 - 0.5) * 1.1), tilt = (h2 - 0.5) * 0.4;
        const q1 = F.kind === 'lintel' ? qMul(yaw, qAxis([1, 0, 0], tilt))
          : F.kind === 'upright' ? qMul(yaw, qMul(qAxis([1, 0, 0], tilt), qAxis([0, 0, 1], -PI / 2)))
          : qMul(yaw, qAxis([1, 0, 0], PI / 2));
        const x = F.P0[0] + 0.1 * F.P0[1] + h3 * 6, z = (h2 - 0.5) * 16 + (F.kind === 'crown' ? 14 : 0);
        let base = Math.abs(x) < 46 && Math.abs(z) < 9 ? 6 : 0;
        for (const L of landed) if (hypot(L.x - x, L.z - z) < 11) base = Math.max(base, L.top);
        const y = base + TK / 2 + 2;
        landed.push({ x, z, top: y + TK / 2 });
        const P1: Vec3 = [x, y, z];
        const D = sqrt((2 * Math.max(1, F.P0[1] - y)) / G) + 0.08;
        return { ...F, q1, P1, D };
      });
      const maxD = Math.max(...fall.map(F => F.D));
      const startOf = (k: number, pushes: Push[]) => { let s = Infinity; for (const p of pushes) if (k >= p.k) s = Math.min(s, p.t + (chain[k].a - chain[p.k].a) / V); return s; };
      const end = (pushes: Push[]) => Math.max(0, ...pushes.map(p => p.t + (chain[chain.length - 1].a - chain[p.k].a) / V)) + DUR + 0.15 + maxD + 0.1;
      const pose = (T: number, pushes: Push[]) => {
        const st = chain.map((_, k) => startOf(k, pushes));
        const th = st.map(s => { const x = clamp((T - s) / DUR); return x * x * (PI / 2); });
        for (let k = chain.length - 2; k >= 0; k--) {
          const nb = quad(chain[k + 1], th[k + 1]);
          if (apart(quad(chain[k], th[k]), nb)) continue;
          let lo = 0, hi = th[k];
          for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (apart(quad(chain[k], m), nb)) lo = m; else hi = m; }
          th[k] = lo;
        }
        const fs: number[] = [];
        fall.forEach(F => { let s = Infinity; for (const q of F.sup) s = Math.min(s, q.c !== undefined ? st[q.c] + 0.1 : fs[q.f] + 0.03); fs.push(s); });
        const out: PosedTile[] = chain.map((t, k) => ({ t, corners: chainCorners(t, th[k]) }));
        fall.forEach((F, i) => {
          const s = clamp((T - fs[i]) / F.D);
          const P: Vec3 = [lerp(F.P0[0], F.P1[0], s), F.P0[1] + (F.P1[1] - F.P0[1]) * s * s, lerp(F.P0[2], F.P1[2], s)];
          const q = s > 0 ? qSlerp(Q0, F.q1, s) : Q0;
          out.push({ t: F, corners: BITS.map(b => add(P, qRot(q, b.map((v, ax) => (v ? 1 : -1) * F.ext[ax])))) });
        });
        return out;
      };
      return { chain, fall, startOf, end, pose };
    };
    const view = (eye: Vec3, pts: Vec3[], heap = pts): View => {
      const e = unit(eye), r = unit(cross([0, 1, 0], e)), up = cross(e, r);
      const raw = (p: Vec3): Point => [dot(p, r), -dot(p, up)];
      const xs = pts.map(raw), x0 = Math.min(...xs.map(p => p[0])), x1 = Math.max(...xs.map(p => p[0])), y0 = Math.min(...xs.map(p => p[1])), y1 = Math.max(...xs.map(p => p[1]));
      const hs = [...xs, ...heap.map(raw)], hx = (Math.min(...hs.map(p => p[0])) + Math.max(...hs.map(p => p[0]))) / 2;
      const k = 110 / Math.max(x1 - x0, y1 - y0), cx = 64 - k * ((x0 + x1) / 2 + hx) / 2, cy = 64 - k * (y0 + y1) / 2;
      return { e, proj: p => { const q = raw(p); return [cx + k * q[0], cy + k * q[1]]; }, box: [f(64 - k * (x1 - x0) / 2), f(64 - k * (y1 - y0) / 2), f(k * (x1 - x0)), f(k * (y1 - y0))] };
    };
    const groove = (w: Vec3[], proj: View['proj']) => {
      const bl = (uu: number, vv: number) => add(add(mul(w[0], (1 - uu) * (1 - vv)), mul(w[1], uu * (1 - vv))), add(mul(w[2], uu * vv), mul(w[3], (1 - uu) * vv)));
      const e1 = hypot(...sub(w[1], w[0])), e3 = hypot(...sub(w[3], w[0])), g = 1.1;
      const uv = e1 > e3 ? [[0.5 - g / e1, 0.2], [0.5 + g / e1, 0.2], [0.5 + g / e1, 0.8], [0.5 - g / e1, 0.8]] : [[0.2, 0.5 - g / e3], [0.8, 0.5 - g / e3], [0.8, 0.5 + g / e3], [0.2, 0.5 + g / e3]];
      return poly(uv.map(([uu, vv]) => proj(bl(uu, vv))));
    };
    const drawTiles = (tiles: PosedTile[], Vw: View) => tiles
      .map(o => ({ ...o, ctr: mul(o.corners.reduce(add), 1 / 8) }))
      .sort((a, b) => dot(a.ctr, Vw.e) - dot(b.ctr, Vw.e))
      .map(o => FACES.map((fc, i) => {
        const w = fc.map(j => o.corners[j]);
        let n = unit(cross(sub(w[1], w[0]), sub(w[3], w[0])));
        if (dot(n, sub(mul(w.reduce(add), 0.25), o.ctr)) < 0) n = mul(n, -1);
        if (dot(n, Vw.e) < 0.03) return '';
        const L = Math.max(0, dot(n, LIGHT)), h = f(o.t.hue), dp = poly(w.map(Vw.proj));
        const gv = FACE_AXIS[i] === o.t.thin ? groove(w, Vw.proj) : '';
        return `<path d="${dp}" fill="oklch(${f(0.46 + 0.36 * L)} ${f(0.16 + 0.03 * L)} ${h})"/>`
          + `<path d="${dp}" fill="url(#${u}lit)" opacity="${f(0.1 + 0.55 * L)}"/>`
          + (gv ? `<path d="${gv}" fill="oklch(${f(0.3 + 0.18 * L)} 0.1 ${h})"/>` : '')
          + (L > 0.5 ? `<path d="${dp}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>` : '');
      }).join('')).join('');
    const AS = scene([[-75, 8], [-61.5, 2.5], [-47, 0]]);
    const AV = view([-0.75, 0.62, 1], AS.pose(0, []).flatMap(o => o.corners), AS.pose(99, [{ k: 0, t: 0 }]).flatMap(o => o.corners));
    svg.dataset.box = AV.box.join(' ');
    const floor = [[-80, -14], [56, -14], [56, 30], [-80, 30]].map(([x, z]) => AV.proj([x, 0, z]));
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 4)}</defs>
      <path d="${poly(floor)}" fill="oklch(0.05 0.01 275)" opacity="0.55" filter="url(#${u}b)"/>
      <g class="run"></g>`;
    const g = svg.querySelector('.run')!, st = { T: 0 };
    let pushes: Push[] = [];
    const draw = () => { g.innerHTML = drawTiles(AS.pose(st.T, pushes), AV); };
    const mids = AS.chain.map(t => AV.proj([t.c[0], H * 0.55, t.c[1]]));
    const go = () => { const e = AS.end(pushes); gsap.to(st, { T: e, duration: Math.max(0.05, e - st.T), ease: 'none', overwrite: true, onUpdate: draw }); };
    const push = (k: number) => { if (AS.startOf(k, pushes) <= st.T + 0.001) return; pushes.push({ k, t: st.T }); go(); };
    draw();
    hook('domino', {
      enter() { pushes = pushes.filter(q => q.t <= st.T); push(0); },
      move(p) { if (p) mids.forEach((m, k) => { if (hypot(m[0] - p[0], m[1] - p[1]) < 7) push(k); }); },
      leave() { gsap.to(st, { T: 0, duration: st.T / 2.2, ease: 'none', overwrite: true, onUpdate: draw, onComplete: () => { pushes = []; } }); },
    });
  }
  return toys["domino"];
}
