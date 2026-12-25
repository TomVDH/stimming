// The wheel of the compact sedan: an alloy with five round spokes, its brake and its tyre. Units are metres.
// It stands round its own middle, its axle along z and its face to +z.
// Each part is one closed shell: every edge has two faces. Each face has its place on a flat sheet.
import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Shape, Vector2 } from 'three';
import { add, cross, dot, mix, pack, smooth, solid, trace } from './meshwork.js';
import type { Coat, P, Tri, V } from './meshwork.js';

// The spokes wear silver paint. Only the lip is bare metal.
const SILVER = 0xbcc1c4;
type Spot = { p: P; u: P };
/** One wheel. r: the radius of its tyre. */
export function compactWheel(r = 0.298): [Coat, BufferGeometry][] {
  const q = r * 0.69, w = 0.0975, out: Tri[] = [], TAU = 2 * Math.PI, at = (rad: number, a: number) => [rad * q * Math.cos(a), rad * q * Math.sin(a)], vec = (p: P) => new Vector2(p[0], p[1]);
  /** Two faces for each gap of a net of points. All nets turn the same way. */
  const net = (list: Tri[], grid: Spot[][], m: Coat | ((j: number) => Coat), g = 9) => {
    for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < grid[i].length - 1; j++) {
      const c = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      for (const k of [[0, 1, 2], [0, 2, 3]]) {
        const v = k.map((h): V => ({ p: [...c[h].p], n: [0, 0, 1], u: [...c[h].u] })) as Tri['v'], n = cross(add(v[1].p, v[0].p, -1), add(v[2].p, v[0].p, -1));
        // A net that closes at a point has empty faces there.
        if (Math.hypot(...n) > 1e-12) list.push({ v, m: typeof m === 'function' ? m(j) : m, g });
      }
    }
  };
  /** Turns a line of radius and z round the axle. u is the way round, v the way along the line in millimetres. */
  const spin = (list: Tri[], line: P[], m: Coat | ((j: number) => Coat), n: number, from = 0, g = 9) => {
    const run = line.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + 1000 * Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0], []);
    net(list, Array.from({ length: n + 1 }, (_, i) => { const a = (i % n) / n * TAU + from; return line.map(([rad, z], j) => ({ p: [rad * Math.cos(a), rad * Math.sin(a), z], u: [i / n, run[j]] })); }), m, g);
  };
  /** Turns the faces of a closed shell outward, smooths them and adds them. */
  const shell = (list: Tri[], cos = 0.45) => {
    const inside = list.reduce((s, { v: [a, b, c] }) => s + dot(a.p, cross(b.p, c.p)), 0) < 0;
    if (inside) for (const t of list) t.v = [t.v[2], t.v[1], t.v[0]];
    smooth(list, cos);
    out.push(...list);
  };
  /** A closed ring or disc. The line comes back to its start, or runs from the axle to the axle. */
  const ring = (line: P[], m: Coat, n: number, cos?: number) => { const l: Tri[] = []; spin(l, line, m, n); shell(l, cos); };

  // The alloy. Five equal parts lie round the hub, each with one window. Each part joins its window to its own edge.
  const SPOKES = 5, IN = 0.338, OUT = 0.95, ALONG = [8, 10, 16, 10], face = w - 0.014, back = w - 0.056, wide = TAU / SPOKES;
  const crest = (rad: number) => face - 0.02 * (1 - Math.min(1, rad / q) ** 1.5), sheetAt = (p: P) => [0.5 + p[0] / q / 2.2, 0.5 + p[1] / q / 2.2];
  const half = (rad: number) => wide / 2 - Math.asin((rad < 0.62 ? 0.118 + 0.05 * ((0.62 - rad) / 0.25) ** 2 : 0.118 + 0.05 * ((rad - 0.62) / 0.28) ** 1.6) / rad);
  const sides = [0.47, 0.54, 0.62, 0.71, 0.8, 0.86];
  // The window's outline, from the inner end round to the outer end. NODES marks where each of its four sides starts.
  const pane: P[] = [...sides.slice().reverse().map(a => [a, -half(a)]).slice(-1), [0.428, -0.13], [0.415, 0], [0.428, 0.13], ...sides.map(a => [a, half(a)]), [0.893, half(0.86) * 0.84], [0.905, half(0.86) * 0.45], [0.907, 0], [0.905, -half(0.86) * 0.45], [0.893, -half(0.86) * 0.84], ...sides.slice(1).reverse().map(a => [a, -half(a)])], NODES = [0, 4, 9, 15, pane.length];
  const loop = pane.map(([rad, b]) => at(rad, b)), curve = (t: number) => {
    const n = loop.length, i = Math.floor(t), f = t - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => loop[(i + k + n) % n]);
    return [0, 1].map(k => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k]))));
  };
  /** Even steps along one side of the window. */
  const evenly = (from: number, to: number, n: number) => {
    const p = Array.from({ length: 161 }, (_, i) => curve(from + (to - from) * i / 160)), run = p.reduce<number[]>((l, c, i) => [...l, i ? l[i - 1] + Math.hypot(c[0] - p[i - 1][0], c[1] - p[i - 1][1]) : 0], []);
    return Array.from({ length: n }, (_, k) => { const s = run[160] * k / n, i = Math.max(1, run.findIndex(v => v >= s)); return mix(p[i - 1], p[i], (s - run[i - 1]) / (run[i] - run[i - 1])); });
  };
  const hole = ALONG.flatMap((n, i) => evenly(NODES[i], NODES[i + 1], n)), edge = ALONG.flatMap((n, i) => Array.from({ length: n }, (_, k): P => { const t = k / n; return i === 0 ? [IN, wide * (t - 0.5)] : i === 1 ? [IN + (OUT - IN) * t, wide / 2] : i === 2 ? [OUT, wide * (0.5 - t)] : [OUT + (IN - OUT) * t, -wide / 2]; }));
  const alloy: Tri[] = [], ROWS = [0, 0.05, 0.14, 0.28, 0.48, 0.73, 1], DROP = 0.0175;
  for (let s = 0; s < SPOKES; s++) {
    const mid = (s + 0.5) * wide + Math.PI / 2, spun = ([x, y]: P) => [x * Math.cos(mid) - y * Math.sin(mid), x * Math.sin(mid) + y * Math.cos(mid)];
    let gone = 0;
    const lines = [...hole, hole[0]].map((h, k) => {
      const [er, ea] = edge[k % edge.length], a = spun(h), b = at(er, ea + mid), last = k ? hole[k - 1] : h;
      gone += 1000 * Math.hypot(h[0] - last[0], h[1] - last[1]);
      // The front is round: it falls away towards the window. On the edge of the part it is level.
      const front = ROWS.map(t => { const p = mix(a, b, t), x = Math.min(1, t / 0.94), z = crest(Math.hypot(p[0], p[1])) - DROP * (1 - (1 - (1 - x) ** 2.3) ** (1 / 2.3)); return { p: [p[0], p[1], z], u: sheetAt(p) }; });
      const wall = [front[0].p[2], (front[0].p[2] + back) / 2, back + 0.004].map((z, i) => ({ p: [a[0], a[1], z], u: [gone, i * 10] }));
      const rear = [0, 0.09, 1].map((t, i) => { const p = mix(a, b, t); return { p: [p[0], p[1], back + (i ? 0 : 0.004)], u: [1.2 + sheetAt(p)[0], sheetAt(p)[1]] }; });
      return { front: front.reverse(), wall, rear };
    });
    for (const part of ['front', 'wall', 'rear'] as const) net(alloy, lines.map(l => l[part]), SILVER, part === 'rear' ? 2 : 1);
  }
  // The hub closes the parts in the middle, and the rim closes them outside.
  const first = Math.PI / 2, N = SPOKES * ALONG[2], hubLine = [0, 0.1, 0.2, 0.265, IN].map(a => [a * q, crest(a * q)]);
  spin(alloy, hubLine, SILVER, SPOKES * ALONG[0], first, 1);
  spin(alloy, [[IN * q, back], [0, back]], SILVER, SPOKES * ALONG[0], first, 2);
  const lip = [[OUT, crest(OUT * q)], [0.958, w - 0.0105], [0.97, w - 0.0035], [0.99, w - 0.0002], [1.008, w - 0.0006], [1.02, w - 0.004], [1.024, w - 0.014], [0.99, w - 0.024], [0.972, w - 0.05], [0.972, 0.04 - w], [1.02, 0.014 - w], [1.012, 0.003 - w], [0.985, 0.004 - w], [0.945, 0.03 - w], [0.94, back - 0.03], [OUT, back]].map(([a, z]) => [a * q, z]);
  spin(alloy, lip, j => (j < 6 ? 'alloy' : SILVER), N, first, 3);
  // The front, the back and the rim meet in sharp lines. Inside each of them all is smooth.
  shell(alloy, -1);

  // Behind the spokes: a dark plate, the steel disc of the brake and its caliper.
  ring([[0, w - 0.128], [q * 0.928, w - 0.128], [q * 0.928, w - 0.134], [0, w - 0.134]], 'dark', 64);
  ring([[0, w - 0.066], [q * 0.35, w - 0.066], [q * 0.36, w - 0.08], [q * 0.65, w - 0.08], [q * 0.66, w - 0.082], [q * 0.66, w - 0.1], [0, w - 0.1]], 'steel', 64);
  const caliper = new Shape(trace([...Array.from({ length: 7 }, (_, i) => at(0.76, 0.35 + i * 0.13)), null, ...Array.from({ length: 7 }, (_, i) => at(0.45, 1.13 - i * 0.13))], 1).map(vec));
  out.push(...solid(new ExtrudeGeometry(caliper, { depth: 0.035, bevelEnabled: false }).translate(0, 0, w - 0.098), 0x3a3d40));

  // Four nuts in dark wells, and a plain round cap. A well follows the slope of the hub.
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(0.265, i / 2 * Math.PI), well: Tri[] = [], up = (a: number, rad: number, off: number): Spot => { const p = [x + rad * Math.cos(a), y + rad * Math.sin(a)]; return { p: [...p, crest(Math.hypot(p[0], p[1])) + off], u: [rad * Math.cos(a), rad * Math.sin(a)] }; };
    net(well, Array.from({ length: 25 }, (_, k) => { const a = (k % 24) / 24 * TAU; return [up(0, 0, 0.0008), up(a, 0.0135, 0.0008), up(a, 0.0135, -0.004), up(0, 0, -0.004)]; }), 'dark');
    shell(well);
    out.push(...solid(new CylinderGeometry(0.0075, 0.009, 0.007, 6).rotateX(Math.PI / 2).translate(x, y, crest(0.265 * q) + 0.0036), 'steel'));
  }
  ring([[0, w - 0.0215], [0.01, w - 0.0218], [0.02, w - 0.0227], [0.028, w - 0.0242], [0.0325, w - 0.026], [0.034, w - 0.029], [0.034, w - 0.04], [0, w - 0.04]], 'bright', 40);

  // The tyre: 195 mm wide, with a wall that bulges past the rim. car.ts draws its tread and rings.
  const wall = [[q * 1.0, w - 0.024], [q * 1.012, w - 0.012], [q * 1.03, w - 0.004], [q * 1.045, w - 0.0012], [q * 1.075, w + 0.002], [r - 0.062, w + 0.0055], [r - 0.05, w + 0.007], [r - 0.038, w + 0.006], [r - 0.027, w + 0.002], [r - 0.0185, w - 0.004], [r - 0.0115, w - 0.0115], [r - 0.006, w - 0.02], [r - 0.0025, w - 0.03], [r - 0.0008, w - 0.042], [r, w - 0.066], [r, 0]];
  const line = [...wall, [r, 0.066 - w], [r - 0.0025, 0.03 - w], [r - 0.0115, 0.0115 - w], [r - 0.027, -w - 0.002], [r - 0.05, -w - 0.006], [q * 1.03, 0.004 - w], [q * 1.0, 0.024 - w], wall[0]], tyre: Tri[] = [];
  spin(tyre, line, 'tyre', 80);
  // The shader wants v as 0 in the middle of the tread, and more towards the face of the wheel.
  const middle = wall.slice(1).reduce((s, p, i) => s + 1000 * Math.hypot(p[0] - wall[i][0], p[1] - wall[i][1]), 0);
  for (const t of tyre) for (const v of t.v) v.u = [v.u[0], middle - v.u[1]];
  shell(tyre);

  // The size stands on the wall in raised letters, twice. Each letter is a set of strokes on a grid of 4 by 6.
  const GLYPH: Record<string, P[][]> = {
    1: [[[1, 5], [2.2, 6], [2.2, 0]]], 9: [[[4, 3], [0, 3], [0, 6], [4, 6], [4, 0], [0.4, 0]]], 5: [[[4, 6], [0, 6], [0, 3.4], [4, 3.4], [4, 0], [0, 0]]], '/': [[[0.4, 0], [3.6, 6]]], R: [[[0, 0], [0, 6], [4, 6], [4, 3], [0, 3]], [[1.6, 3], [4, 0]]],
  };
  const TALL = 0.0085, foot = r - 0.0465, wallZ = (rad: number) => { const i = wall.findIndex(p => p[0] >= rad), [a, b] = [wall[i - 1], wall[i]]; return a[1] + (b[1] - a[1]) * (rad - a[0]) / (b[0] - a[0]); };
  for (const turnTo of [0.25, 0.75]) [...'195/55R15'].forEach((c, n) => {
    const spot = ([x, y]: P, up: number) => { const rad = foot + y / 6 * TALL, a = 2 * Math.PI * turnTo - ((n - 4) * 0.0088 + (x - 2) / 6 * TALL) / foot; return [rad * Math.cos(a), rad * Math.sin(a), wallZ(rad) + up]; };
    for (const path of GLYPH[c]) for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), side = [-(b[1] - a[1]) / l * 0.62, (b[0] - a[0]) / l * 0.62];
      // Three sides and two ends close each stroke.
      const stroke: Tri[] = [], [e0, e1] = [a, b].map(p => [spot([p[0] + side[0], p[1] + side[1]], -0.0004), spot(p, 0.0009), spot([p[0] - side[0], p[1] - side[1]], -0.0004)].map((v, h): Spot => ({ p: v, u: [(p[0] + 5 * n) / 1000, 990 + p[1] + 0.2 * h] }))), tip = (s: Spot[]) => { const c: Spot = { p: [0, 1, 2].map(k => (s[0].p[k] + s[1].p[k] + s[2].p[k]) / 3), u: [s[1].u[0] + 0.0002, s[1].u[1] + 0.3] }; return [c, c, c, c]; };
      net(stroke, [tip(e0), [...e0, e0[0]], [...e1, e1[0]], tip(e1)], 'tyre');
      shell(stroke, 0.9);
    }
  });
  return pack(out);
}
