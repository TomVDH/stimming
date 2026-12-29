// Small tools that build close-up car parts, face by face. Units are metres.
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';

export type P = readonly number[];
/** What a face is made of: a material of the car, a kind of lens or metal, or a colour of its own. */
export type Coat = 'paint' | 'dark' | 'glass' | 'chrome' | 'beam' | 'tail' | 'prism' | 'glow' | 'face' | 'hide' | 'plate' | 'plateS' | 'plateL' | 'tyre' | 'grip' | keyof typeof WORN | keyof typeof LENS | keyof typeof METAL | keyof typeof WHEEL | number;
/** Clear covers: a colour and how solid it is. They share one see-through material. */
export const LENS = { clear: [0xe8e9e2, 0.42], ruby: [0xc83038, 0.2], frost: [0xe2e6e4, 0.2], amber: [0xff6a04, 0.4], frit: [0x050607, 0.95], smoke: [0x24230f, 0.8], roof: [0x0a0f10, 0.72] } as const;
/** Bare metals. They share one shiny material. */
export const METAL = { bright: 0xe4e8ea, alloy: 0xbdc1c4, steel: 0x6a6e72 } as const;
/** The parts below the car, each with a coat of its own: undercoat, exhaust, castings, bolts and rubber. [colour, roughness, metalness]. */
export const WORN = { under: [0x232426, 0.8, 0], pipe: [0x4a372b, 0.85, 0.15], cast: [0xa9acae, 0.6, 0.6], bolt: [0x9a9da0, 0.55, 0.75], gum: [0x1a1a1b, 0.78, 0] } as const;
/** The parts of a wheel: colour, and how much brake dust lies on it. */
export const WHEEL = { rim: [0xc9c5bb, 1], cap: [0xcfccc4, 0.4], well: [0x0d0d0d, 0], nut: [0x1b1b1c, 0], rust: [0x4a372b, 0], caliper: [0x2c2d2e, 0] } as const;
export interface V { p: number[]; n: number[]; u: number[] }
/** One face. g is its group: 7 stands on both sides already, 9 has no part in the skin. */
export interface Tri { v: [V, V, V]; m: Coat; g: number }

export const add = (a: P, b: P, s = 1) => a.map((v, i) => v + b[i] * s);
export const mix = (a: P, b: P, t: number) => a.map((v, i) => v + (b[i] - v) * t);
export const cross = (a: P, b: P) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The value of a list at a place between two of its entries. */
export const between = (list: P, j: number) => { const i = Math.min(list.length - 2, Math.floor(j)); return list[i] + (list[i + 1] - list[i]) * (j - i); };

/** A smooth line through points, n parts for each step. null starts a corner. */
export function trace(points: (P | null)[], n = 4): number[][] {
  const runs: P[][] = [[]], out: number[][] = [];
  for (const p of points) if (p) runs[runs.length - 1].push(p); else runs.push([]);
  for (const r of runs.filter(q => q.length)) r.forEach((q, i) => {
    if (!i) { const last = out[out.length - 1]; if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) out.push([...q]); return; }
    const a = r[Math.max(0, i - 2)], b = r[i - 1], e = r[Math.min(r.length - 1, i + 1)], m = r.length === 2 ? 1 : n;
    for (let j = 1; j <= m; j++) {
      const t = j / m, s = 1 - t;
      out.push(q.map((v, k) => s ** 3 * b[k] + 3 * s * s * t * (b[k] + (v - a[k]) / 6) + 3 * s * t * t * (v - (e[k] - b[k]) / 6) + t ** 3 * v));
    }
  });
  const [f, l] = [out[0], out[out.length - 1]];
  if (out.length > 2 && Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) out.pop();
  return out;
}

/** The smoothest surface w(u, v) of a few terms through many points. Each term is a pair of powers of u and v. */
export function fair(points: P[], terms: P[]): (u: number, v: number) => number {
  const row = (u: number, v: number) => terms.map(([i, j]) => u ** i * v ** j), n = terms.length, m = terms.map(() => new Array<number>(n + 1).fill(0));
  for (const [u, v, w] of points) { const r = [...row(u, v), w]; for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) m[i][j] += r[i] * r[j]; }
  for (let i = 0; i < n; i++) {
    let top = i;
    for (let k = i; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[top][i])) top = k;
    [m[i], m[top]] = [m[top], m[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j]; }
  }
  return (u, v) => row(u, v).reduce((sum, q, i) => sum + q * m[i][n] / m[i][i], 0);
}

const area = (a: P, b: P, c: P) => cross(add(b, a, -1), add(c, a, -1));
/** A smooth net of points as faces. toward: the way that it looks, at least on the whole. */
export function sheet(grid: number[][][], m: Coat, toward: P | ((i: number, j: number) => P), { shut = false, g = 9 } = {}): Tri[] {
  const I = grid.length, J = grid[0].length, at = (i: number, j: number) => grid[shut ? (i + I) % I : Math.min(I - 1, Math.max(0, i))][Math.min(J - 1, Math.max(0, j))];
  const n = grid.map((r, i) => r.map((_, j) => cross(add(at(i + 1, j), at(i - 1, j), -1), add(at(i, j + 1), at(i, j - 1), -1))));
  // A point where a net closes up has no slope of its own, so it takes its neighbour's.
  const own = n.map((r, i) => r.map((q, j) => (Math.hypot(...q) > 1e-12 ? unit(q) : unit([n[i][j + 1] ?? [0, 0, 0], n[i][j - 1] ?? [0, 0, 0]].reduce((a, b) => add(a, b), [0, 0, 0])))));
  let vote = 0;
  own.forEach((r, i) => r.forEach((q, j) => { vote += dot(q, typeof toward === 'function' ? toward(i, j) : toward); }));
  const s = vote < 0 ? -1 : 1, v = (i: number, j: number): V => ({ p: at(i, j), n: own[shut ? i % I : i][j].map(q => q * s), u: [0, 0] }), out: Tri[] = [];
  for (let i = 0; i < (shut ? I : I - 1); i++) for (let j = 0; j < J - 1; j++) {
    const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)];
    for (const [a, b, c] of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
      const f = area(a.p, b.p, c.p);
      if (Math.hypot(...f) < 1e-10) continue;
      out.push({ v: dot(f, add(add(a.n, b.n), c.n)) > 0 ? [a, b, c] : [c, b, a], m, g });
    }
  }
  return out;
}
/** A bar along a path. profile: pairs of across and out. size: the scale of both at each point. */
export function rail(path: { p: P; n: P }[], profile: P[], m: Coat, { shut = false, g = 9, size = () => 1 }: { shut?: boolean; g?: number; size?: (i: number) => number } = {}): Tri[] {
  const L = path.length, at = (i: number) => path[shut ? (i + L) % L : Math.min(L - 1, Math.max(0, i))];
  const way = path.map((_, i) => unit(add(at(i + 1).p, at(i - 1).p, -1)));
  const grid = path.map((q, i) => { const a = unit(cross(q.n, way[i])); return profile.map(([x, y]) => add(add(q.p, a, x * size(i)), q.n, y * size(i))); });
  const out = sheet(grid, m, i => path[i].n, { shut, g });
  if (!shut) for (const [i, s] of [[0, -1], [L - 1, 1]]) {
    const n = way[i].map(v => v * s), r = grid[i], v = (p: number[]): V => ({ p, n, u: [0, 0] });
    for (let k = 1; k < r.length - 1; k++) { const f = area(r[0], r[k], r[k + 1]); if (Math.hypot(...f) > 1e-10) out.push({ v: dot(f, n) > 0 ? [v(r[0]), v(r[k]), v(r[k + 1])] : [v(r[k + 1]), v(r[k]), v(r[0])], m, g }); }
  }
  return out;
}
/** Half a round bar: w wide, h high, in n parts. */
export const round = (w: number, h: number, n = 6): number[][] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [-w / 2 * Math.cos(a), h * Math.sin(a)]; });

/** Cuts a face in a flat view into bands of one width along an axis. */
function bands<T>(face: T[], at: (v: T) => number, wide: number, lerp: (a: T, b: T, t: number) => T): { k: number; f: T[] }[] {
  const h = face.map(at), out: { k: number; f: T[] }[] = [];
  for (let k = Math.floor(Math.min(...h) / wide + 1e-6); k * wide < Math.max(...h) - 1e-9; k++) {
    let f = face;
    for (const [edge, s] of [[k * wide, 1], [(k + 1) * wide, -1]]) {
      const next: T[] = [];
      f.forEach((a, i) => { const b = f[(i + 1) % f.length], da = (at(a) - edge) * s, db = (at(b) - edge) * s; if (da >= 0) next.push(a); if (da > 0 && db < 0 || da < 0 && db > 0) next.push(lerp(a, b, da / (da - db))); });
      f = next;
    }
    if (f.length > 2) out.push({ k, f });
  }
  return out;
}
/** Ribs in a lens: bands of faces whose normals lean to one side and to the other in turn. */
export function flutes(list: Tri[], at: (v: V) => number, wide: number, lean: number, across: (n: P) => P): Tri[] {
  const lerp = (a: V, b: V, t: number): V => ({ p: mix(a.p, b.p, t), n: unit(mix(a.n, b.n, t)), u: mix(a.u, b.u, t) });
  return list.flatMap(t => bands(t.v as V[], at, wide, lerp).flatMap(({ k, f }) => {
    const q = f.map(v => ({ ...v, n: unit(add(v.n, across(v.n), k % 2 ? lean : -lean)) }));
    return Array.from({ length: q.length - 2 }, (_, i): Tri => ({ ...t, v: [q[0], q[i + 1], q[i + 2]] }));
  }));
}
/** A flat outline laid on a curved surface. put: from the outline's plane to space. ribs: bands along u that lean in turn. */
export function plate(outline: P[], cell: P, put: (u: number, v: number) => number[], m: Coat, toward: P, ribs = 0): Tri[] {
  const pts = outline.map(q => new Vector2(q[0], q[1])), lerp = (a: P, b: P, t: number): P => mix(a, b, t), e = 0.4, out: Tri[] = [];
  const vert = ([u, v]: P, lean: number): V => {
    const a = unit(add(put(u + e, v), put(u - e, v), -1)), n = unit(cross(a, add(put(u, v + e), put(u, v - e), -1))), s = dot(n, toward) < 0 ? -1 : 1;
    return { p: put(u, v), n: unit(add(n.map(q => q * s), a, lean)), u: [u, v] };
  };
  for (const t of ShapeUtils.triangulateShape(pts, [])) for (const a of bands<P>(t.map(i => outline[i]), q => q[0], cell[0], lerp)) for (const { f } of bands<P>(a.f, q => q[1], cell[1], lerp)) {
    const q = f.map(p => vert(p, a.k % 2 ? ribs : -ribs));
    for (let i = 1; i < q.length - 1; i++) { const w = area(q[0].p, q[i].p, q[i + 1].p); if (Math.hypot(...w) > 1e-11) out.push({ v: dot(w, q[0].n) > 0 ? [q[0], q[i], q[i + 1]] : [q[i + 1], q[i], q[0]], m, g: 9 }); }
  }
  return out;
}

/** Smooth normals: a corner takes the faces of its group that turn less than the angle of this cosine. join: places where all groups flow into each other. */
export function smooth(list: Tri[], cos = 0.45, seam = false, join: (p: P) => boolean = () => false) {
  const key = (p: P) => p.map(v => Math.round(v * 1e4)).join(), near = new Map<string, { n: number[]; a: number[]; g: number }[]>();
  for (const t of list) { const f = area(t.v[0].p, t.v[1].p, t.v[2].p), n = unit(f); for (const { p } of t.v) { const k = key(p); (near.get(k) ?? near.set(k, []).get(k)!).push({ n, a: f, g: t.g }); } }
  for (const t of list) {
    const n = unit(area(t.v[0].p, t.v[1].p, t.v[2].p));
    t.v = t.v.map(v => {
      const all = join(v.p);
      let s = [0, 0, 0];
      for (const q of near.get(key(v.p))!) if ((all || q.g === t.g) && dot(q.n, n) > cos) s = add(s, q.a);
      // The other half of the car starts at z = 0.
      if (seam && v.p[2] < 1e-5) s[2] = 0;
      return { ...v, n: unit(s) };
    }) as [V, V, V];
  }
  return list;
}
/** A ready geometry as faces. whole: it stands on both sides already. */
export function solid(g: BufferGeometry, m: Coat, whole = false): Tri[] {
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, out: Tri[] = [];
  for (let i = 0; i < p.count; i += 3) out.push({ v: [0, 1, 2].map(k => ({ p: [p.getX(i + k), p.getY(i + k), p.getZ(i + k)], n: [n.getX(i + k), n.getY(i + k), n.getZ(i + k)], u: [0, 0] })) as [V, V, V], m, g: whole ? 7 : 9 });
  return out;
}
/** One geometry for each coat, not indexed. */
export function pack(all: Tri[]): [Coat, BufferGeometry][] {
  const lists = new Map<Coat, Tri[]>();
  for (const t of all) (lists.get(t.m) ?? lists.set(t.m, []).get(t.m)!).push(t);
  return [...lists].map(([m, list]) => {
    const g = new BufferGeometry(), f = (k: 'p' | 'n') => new Float32BufferAttribute(list.flatMap(t => t.v.flatMap(v => v[k])), 3);
    g.setAttribute('position', f('p'));
    g.setAttribute('normal', f('n'));
    // The ribs of a lamp and the tread of a tyre need to know their place on it.
    g.setAttribute('uv', new Float32BufferAttribute(list.flatMap(t => t.v.flatMap(v => [v.u[0], v.u[1]])), 2));
    return [m, g];
  });
}
