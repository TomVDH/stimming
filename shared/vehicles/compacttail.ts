// The tail lamp of the compact sedan, behind its smooth covers. The covers are pieces of the body's skin.
// u runs along the lamp from the seam of the boot lid, over 0 to the plate, under 0 round the corner. v is the height. w is the depth. All are millimetres.
import { add, cross, dot, plate, rail, sheet, trace } from './meshwork.js';
import type { P, Tri } from './meshwork.js';

/** Where the red cover ends and the clear one begins. */
export const RED = 786;
/** The lamp's outline, measured on four photos through their cameras. */
export const tailRim = (): number[][] => trace([[282, 868], [256, 866.5], [230, 870], [200, 881.5], [158, 898], [122, 911], [88, 918], [50, 921], [0, 920], [-72, 918.5], [-130, 913], [-172, 903.5], [-210, 890], [-239, 874.5], [-264, 854], [-285, 830], [-302, 803], [-318, 772], [-329, 750], [-333, 737], [-328, 725.5], [-312, 718.5], [-276, 716], null, [-276, 716], [0, 714.5], null, [0, 714.5], [288, 714], null, [288, 714], [281, 786], [282, 868]], 3);
/** Keeps the part of an outline on one side of a line that runs along an axis. */
export const clip = (o: P[], axis: 0 | 1, at: number, side: 1 | -1): P[] => o.flatMap((a, i) => {
  const b = o[(i + 1) % o.length], da = (a[axis] - at) * side, db = (b[axis] - at) * side, out: P[] = da >= 0 ? [a] : [];
  if (da > 0 && db < 0 || da < 0 && db > 0) out.push([0, 1].map(k => a[k] + (b[k] - a[k]) * da / (da - db)));
  return out;
});
/** Moves an outline in by a distance. A step past a corner does not cross itself. */
const inner = (o: P[], d: number): P[] => {
  const area = o.reduce((s, a, i) => { const b = o[(i + 1) % o.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), turn = area > 0 ? 1 : -1, way = (a: P, b: P) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * turn, (b[0] - a[0]) / l * turn]; };
  return o.map((q, i) => { const m = way(o[(i - 1 + o.length) % o.length], q), n = way(q, o[(i + 1) % o.length]), k = d / Math.max(0.35, 1 + m[0] * n[0] + m[1] * n[1]); return [q[0] + (m[0] + n[0]) * k, q[1] + (m[1] + n[1]) * k]; });
};
const bump = (a: number, b: number, soft: number, x: number) => 1 / (1 + Math.exp((a - x) / soft)) / (1 + Math.exp((x - b) / soft));
/** The wall of the chamber on the body, from the seam round the corner to the top, as the photos show it. */
const WALL = trace([[-13, 785.9], [-13, 736], null, [-13, 736], [-16, 730], [-24, 728.5], [-60, 728], [-120, 730.5], [-185, 734.5], [-240, 735.5], [-286, 738.5], [-306, 744], [-311, 754], [-304, 770], [-289, 793], [-268, 825], [-239, 857], [-205, 884], [-163, 903], [-124, 912]], 3);
/** The wall of the chamber on the boot lid. It shows in the clear part only. */
const WALL_LID = trace([[9, 785.9], [9, 729], null, [9, 729], [12, 725.5], [20, 725], [279, 722]], 3);
/** 1 inside the chamber on the body, 0 in the border round it. */
const inChamber = (u: number, v: number) => { let odd = false; for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) { const [a, b] = [WALL[i], WALL[j]]; if (a[1] > v !== b[1] > v && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd; } return odd || (u > -130 && v > 786); };
/** How bright the red back is at a place. The numbers come from the photos: a flat upper part, a bright block beside the seam, and a dark socket in the bowl. */
export function tailShade(u: number, v: number): number {
  const roof = 1 / (1 + Math.exp((874 - v) / 1.2)), side = 1 - 0.42 * Math.exp(-(((Math.abs(u) - 1) / 9) ** 2)), foot3 = 1 - 0.16 * bump(780, 799, 1.5, v);
  if (u > 0) return (0.9 + 0.22 * roof) * side * (1 - 0.14 * bump(272, 300, 3, u));
  if (!inChamber(u, v)) return 0.7;
  return ((0.8 + 0.46 * bump(-71, -13, 1.4, u) + 0.16 * bump(-165, -78, 3, u) - 0.4 * bump(-126, -98, 3, u) * bump(820, 856, 3, v)) * (1 - roof) + 0.6 * roof) * side * foot3;
}
/** How bright the clear back is at a place. A bulb behind each half leaves a grey shadow in its ribs. */
export const prismShade = (u: number, v: number): number => (1 - (u < 0 ? 0.2 * bump(-139, -97, 2.5, u) : 0.24 * bump(63, 106, 2, u)) * bump(742, 781, 2, v)) * (1 - 0.22 * Math.exp(-(((Math.abs(u) - 1) / 7) ** 2)));

/** Takes the small steps of the skin's faces out of a line in space. */
const calm = <T extends { p: number[] }>(l: T[]): T[] => { for (let k = 0; k < 3; k++) l = l.map((q, i) => (i && i < l.length - 1 ? { ...q, p: q.p.map((v, j) => v / 2 + (l[i - 1].p[j] + l[i + 1].p[j]) / 4) } : q)); return l; };
/** The parts behind the covers. outline: the edge of the lamp. at: a place in space. out3: the way out of the skin there. */
export function taillamp(outline: P[], at: (u: number, v: number, w: number) => number[], out3: (u: number, v: number) => number[]): Tri[] {
  const out: Tri[] = [], eye = out3;
  /** A sheet that follows the skin, with the skin's own smooth slope. */
  const lay = (o: P[], cell: P, w: number, m: Tri['m'], look: P) => out.push(...plate(o, cell, (u, v) => at(u, v, w), m, look).map((t): Tri => {
    const v = t.v.map(q => ({ ...q, n: out3(q.u[0], q.u[1]) })) as Tri['v'], f = cross(add(v[1].p, v[0].p, -1), add(v[2].p, v[0].p, -1));
    // Each face looks out, also where the skin bends away.
    return { ...t, v: dot(f, v[0].n) < 0 ? [v[2], v[1], v[0]] : v };
  }));
  for (const [side, far] of [[-1, -120], [1, 130]] as const) {
    // Two lamps meet at the seam: one on the body, one on the boot lid.
    const own = clip(outline, 0, 1.6 * side, side), look = eye(far, 800);
    lay(clip(own, 1, RED, 1), [7, 7], 9, 'tail', look); lay(clip(own, 1, RED, -1), [9, 9], 9, 'prism', look);
    // The wall of the chamber shows as a thin, soft line.
    for (const wall of [side < 0 ? WALL : WALL_LID]) for (const [test, tone] of [[(v: number) => v >= RED - 0.01, 0x5e0a14], [(v: number) => v <= RED + 0.01, 0x8d918c]] as const) {
      const run = wall.flatMap((a, i): P[] => { const b = wall[i + 1]; return b && (a[1] - RED) * (b[1] - RED) < 0 ? [a, [a[0] + (b[0] - a[0]) * (RED - a[1]) / (b[1] - a[1]), RED]] : [a]; }).filter(q => test(q[1]));
      if (run.length > 1) out.push(...rail(calm(run.flatMap((a, i) => { const b = run[i + 1], m = b ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)) : 1; return Array.from({ length: m }, (_, j) => { const [u, v] = b ? [0, 1].map(k => a[k] + (b[k] - a[k]) * j / m) : a; return { p: at(u, v, 7.4), n: eye(u, v) }; }); })), [[-0.0008, 0], [0, 0.0004], [0.0008, 0]], tone));
    }
    // The covers are thick: their edges roll in, and light runs along them.
    const whole = own.flatMap((a, i): P[] => { const b = own[(i + 1) % own.length]; return (a[1] - RED) * (b[1] - RED) < 0 ? [a, [a[0] + (b[0] - a[0]) * (RED - a[1]) / (b[1] - a[1]), RED]] : [a]; });
    const edge = whole.flatMap((a, i) => { const b = whole[(i + 1) % whole.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 24)); return Array.from({ length: m }, (_, j) => [0, 1].map(k => a[k] + (b[k] - a[k]) * j / m)); });
    const tight = inner(edge, 2.6), heart = at(far, 800, 6), roll = (i: number) => { const [u, v] = edge[i % edge.length], [x, y] = tight[i % edge.length]; return [at(u, v, 11), at(u, v, 1), at(u + (x - u) * 0.12, v + (y - v) * 0.12, -1.4), at(u + (x - u) * 0.45, v + (y - v) * 0.45, -2.7), at(x, y, -3.05)]; };
    for (const [top, m] of [[true, 0xb8162a], [false, 0xe9eae4]] as const) {
      let run: number[] = [];
      const close = () => {
        // The same wall seen from inside the lamp.
        if (run.length > 1) out.push(...sheet(run.map(roll), m, i => add(roll(run[i])[2], heart, -1)), ...sheet(run.map(i => roll(i).slice(0, 2)), m, i => add(heart, roll(run[i])[1], -1)));
        run = [];
      };
      for (let i = 0; i <= edge.length; i++) { const over = edge[i % edge.length][1] - RED; if (Math.abs(over) < 0.01 || over > 0 === top) run.push(i); else close(); }
      close();
    }
  }
  return out;
}
