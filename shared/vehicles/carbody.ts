// The curved body of a shared car: one skin over a plan outline and a side profile. Units are metres.
// x runs forward, y up, z across. Nominal x is a place on the outline before the nose and tail lean.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

type Point = readonly number[];
/** A wheel arch: its centre in x and y, and its radius. */
export interface Arch { x: number; y: number; r: number }
export interface Skin {
  /** Half the width. */
  half: number;
  /** The front and the rear end, as x and y from the foot up. */
  nose: Point[]; tail: Point[];
  /** The top line, as x and y from front to rear. Two points with one x make a step. */
  deck: Point[];
  /** The height of the lower edge at an x. */
  foot: (x: number, top: number) => number;
  arches?: Arch[];
  /** An open bed from the x where one part of the deck starts: its floor's height, and the width of its rail at the narrowest place. shut: a cover hides it, so only its rail has faces. */
  bed?: { from: number; floor: number; rail: number; shut?: boolean };
  /** The faces under the arches go to the lining, so the wells are dark. */
  wells?: boolean;
  /** The skin stands on another part, so its lower edge does not turn in. */
  stands?: boolean;
  /** How far the lean of the front and the rear end runs along the side. */
  reach?: [front: number, rear: number];
  /** The corners seen from above, front and rear: radius, then how far the middle stands out. */
  corner: [front: Point, rear: Point];
  /** The radius of the edge between side and top, and the rise of the top's middle. */
  shoulder: number; crown: number;
  /** How far the side leans in at a height, and how far it draws in at each end. */
  lean: (y: number) => number; draw: number;
  /** Parts along each run: the end, a corner, an arch, the side between; then rows of side, shoulder and top. */
  cuts: { end: number; corner: number; arch: number; side: number; rows: number; edge: number; top: number };
}

const A = new Vector3(), B = new Vector3(), C = new Vector3();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth line through points, sorted by their first number. It never overshoots a point. */
export function through(points: Point[]): (x: number) => number {
  const p = [...points].sort((a, b) => a[0] - b[0]), n = p.length;
  if (n === 1) return () => p[0][1];
  const d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return x => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    const i = p.findIndex((q, j) => j > 0 && x <= q[0]) - 1, h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t;
    return p[i][1] * u * u * (1 + 2 * t) + m[i] * h * t * u * u + p[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

/** Builds the skin, and the functions that lay other parts on it. */
export function makeSkin(s: Skin) {
  const { half, arches = [], corner: [[fr, fb], [rr, rb]], shoulder, crown, lean, draw, cuts } = s;
  const xs = [...s.nose, ...s.tail].map(p => p[0]), F = Math.max(...xs), R = Math.min(...xs);
  const nose = through(s.nose.map(([x, y]) => [y, x])), tail = through(s.tail.map(([x, y]) => [y, x]));
  // The ends lean and draw in only past the arches.
  const ends = arches.length ? [Math.max(...arches.map(a => a.x + a.r)), Math.min(...arches.map(a => a.x - a.r))] : [F - (s.reach?.[0] ?? fr + fb), R + (s.reach?.[1] ?? rr + rb)];

  // The top line in parts, one for each side of a step.
  const parts: { from: number; to: number; at: (x: number) => number; open: boolean }[] = [];
  for (let i = 0, first = 0; i < s.deck.length; i++) {
    if (i < s.deck.length - 1 && s.deck[i][0] !== s.deck[i + 1][0]) continue;
    const run = s.deck.slice(first, i + 1);
    parts.push({ from: run[0][0], to: run[run.length - 1][0], at: through(run), open: s.bed?.from === run[0][0] });
    first = i + 1;
  }
  const partAt = (x: number) => parts.find(p => x > p.to) ?? parts[parts.length - 1];

  // Half the outline seen from above, from the middle of the front to the middle of the rear.
  interface Column { x: number; z: number; nx: number; nz: number; part: typeof parts[number]; foot?: number }
  const columns: Column[] = [];
  const add = (x: number, z: number, nx: number, nz: number, more: Partial<Column> = {}) => { const l = Math.hypot(nx, nz); columns.push({ x, z, nx: nx / l, nz: nz / l, part: partAt(x), ...more }); };
  const bend = (r: number, b: number, z: number) => b * (z / half) ** 2;
  function end(front: boolean) {
    const [r, b] = front ? [fr, fb] : [rr, rb], tip = front ? F : R, way = front ? 1 : -1, list: number[][] = [];
    for (let i = 0; i < cuts.end; i++) { const z = (half - r) * i / cuts.end; list.push([z, 0, 0]); }
    for (let i = 0; i <= cuts.corner; i++) { const a = i / cuts.corner * Math.PI / 2; list.push([half - r + r * Math.sin(a), r * (1 - Math.cos(a)), a]); }
    if (!front) list.reverse();
    for (const [z, back, a] of list) add(tip - way * (back + bend(r, b, z)), z, way * Math.cos(a), Math.sin(a) + 2 * b * z / half ** 2 * Math.cos(a));
  }
  end(true);
  // The side: stops at each arch, at each step, and at even distances between.
  const steps = parts.slice(1).map(p => p.from), stops: number[] = [F - fr - fb, R + rr + rb];
  for (const a of arches) stops.push(a.x + a.r, a.x - a.r);
  stops.push(...steps);
  stops.sort((a, b) => b - a);
  for (let i = 0; i < stops.length; i++) {
    const x = stops[i], next = stops[i + 1], arch = arches.find(a => Math.abs(a.x + a.r - x) < 1e-9), past = arches.find(a => Math.abs(a.x - a.r - x) < 1e-9);
    if (arch) {
      add(x, half, 0, 1);
      for (let j = 0; j <= cuts.arch; j++) { const w = j / cuts.arch * Math.PI; add(arch.x + arch.r * Math.cos(w), half, 0, 1, { foot: arch.y + arch.r * Math.sin(w) }); }
      continue;
    }
    if (steps.includes(x)) { const k = parts.findIndex(p => p.from === x); add(x, half, 0, 1, { part: parts[k - 1] }); add(x, half, 0, 1, { part: parts[k] }); } else if (past || i > 0 && i < stops.length - 1) add(x, half, 0, 1);
    if (next === undefined) break;
    const n = Math.max(1, Math.round((x - next) / 1.98 * cuts.side));
    for (let j = 1; j < n; j++) add(x + (next - x) * j / n, half, 0, 1);
  }
  end(false);

  /** Leans and draws a point of the outline in at its height. */
  function settle(x: number, y: number, z: number): [number, number, number] {
    const f = smooth(ends[0], F, x), r = smooth(ends[1], R, x);
    let out = 0;
    for (const a of arches) out += 0.014 * Math.exp(-(((Math.hypot(x - a.x, y - a.y) - a.r) / 0.06) ** 2)) * smooth(a.y - 0.15, a.y + 0.1, y);
    return [x + f * (nose(y) - F) + r * (tail(y) - R), y, z * (1 + (out - lean(y) - draw * (f + r)) / half)];
  }

  type Vertex = { at: number[]; n: number[] };
  const topOf = (c: Column) => c.part.at(c.x - c.nx * shoulder), lowOf = (c: Column) => c.foot ?? s.foot(c.x, topOf(c));
  /** A point of the wall: y under the shoulder, or the angle a over it. slip moves it along the outline. */
  function wall(c: Column, y: number, a: number, slip = 0) {
    const x = c.x - c.nz * slip, z = c.z + c.nx * slip, d = shoulder * (1 - Math.cos(a));
    return a > 0 ? settle(x - c.nx * d, c.part.at(x - c.nx * shoulder) - shoulder * (1 - Math.sin(a)), z - c.nz * d) : settle(x, y, z);
  }
  const E = 1e-3;
  /** The wall's point with its normal, from the slopes of the skin. So few cuts still shade smooth. */
  function onWall(c: Column, y: number, a = 0): Vertex {
    const at = wall(c, y, a), along = A.fromArray(wall(c, y, a, E)).sub(B.fromArray(wall(c, y, a, -E)));
    const up = C.fromArray(a > 0 ? wall(c, y, a + E) : wall(c, y + E, 0)).sub(B.fromArray(a > 0 ? wall(c, y, a - E) : wall(c, y - E, 0)));
    // The middle of an end stands on the mirror line.
    return { at: [at[0], at[1], Math.max(0, at[2])], n: up.cross(along).normalize().toArray() };
  }

  // A bed takes three parts across the top.
  const across = Math.max(cuts.top, s.bed ? 3 : 0), isOpen = (c: Column) => c.part.open;
  // The bed's walls are straight, so one face is as long as the bed.
  const inner = Math.min(...columns.filter(isOpen).map(c => wall(c, 0, Math.PI / 2)[2])) - (s.bed?.rail ?? 0);
  // Each column: its points from the lower edge up, over the shoulder, to the middle of the top.
  const grid = columns.map(c => {
    const xi = c.x - c.nx * shoulder, top = topOf(c), low = lowOf(c), list: Vertex[] = [];
    // The lower edge turns in, so no gap shows over a wheel.
    list.push({ at: settle(c.foot === undefined ? c.x - c.nx * 0.12 : c.x, low, Math.max(0, c.z - (c.foot === undefined ? c.nz * 0.12 : 0.17))), n: [0, -1, 0] });
    for (let i = 0; i <= cuts.rows; i++) list.push(onWall(c, low + (top - shoulder - low) * i / cuts.rows));
    for (let i = 1; i <= cuts.edge; i++) list.push(onWall(c, 0, i / cuts.edge * Math.PI / 2));
    const [ex, , ez] = list[list.length - 1].at, slope = (c.part.at(xi + E) - c.part.at(xi - E)) / (2 * E), rise = crown * Math.min(1, ez / half);
    if (c.part.open) {
      // The rail, the wall inside it, then the floor. Each face is flat, so a point needs no normal.
      const floor = s.bed!.floor, flat = [0, 1, 0];
      list.push({ at: [ex, top, inner], n: flat }, { at: [ex, floor, inner], n: flat });
      for (let i = 3; i <= across; i++) list.push({ at: [ex, floor, 0], n: flat });
      return list;
    }
    for (let i = 1; i <= cuts.top; i++) {
      const u = 1 - i / cuts.top, n = A.set(-slope, 1, ez > E ? 2 * rise * u / ez : 0).normalize();
      list.push({ at: [ex, top + rise * (1 - u * u), ez * u], n: n.toArray() });
    }
    // All columns keep the same count of points.
    for (let i = cuts.top; i < across; i++) list.push(list[list.length - 1]);
    return list;
  });

  const mesh = () => ({ pos: [] as number[], normals: [] as number[] }), shell = mesh(), lining = mesh();
  function tri(a: Vertex, b: Vertex, c: Vertex, flat: boolean, { pos, normals } = shell) {
    const face = A.fromArray(b.at).sub(C.fromArray(a.at)).cross(B.fromArray(c.at).sub(C));
    if (face.length() < 1e-7) return;
    const f = face.normalize().toArray(), [na, nb, nc] = [a, b, c].map(v => (flat ? f : v.n));
    pos.push(...a.at, ...b.at, ...c.at);
    normals.push(...na, ...nb, ...nc);
    for (const [v, n] of [[a, na], [c, nc], [b, nb]] as const) { pos.push(v.at[0], v.at[1], -v.at[2]); normals.push(n[0], n[1], -n[2]); }
  }
  /** The strip between two columns, from row j to the next. */
  function strip(i: number, k: number, j: number) {
    const a = grid[i][j], b = grid[i][j + 1], c = grid[k][j + 1], d = grid[k][j], p = columns[i].part, q = columns[k].part;
    // The rail keeps the paint. The rest of the bed has a lining.
    const over = j - rail, open = p.open || q.open;
    if (s.bed?.shut && open && (over > 0 || over === 0 && p !== q)) return;
    const into = open && (p !== q || over > 0) || s.wells && j === 0 && (columns[i].foot ?? columns[k].foot) !== undefined ? lining : shell, flat = j === 0 || p !== q || open && over >= 0;
    tri(a, b, c, flat, into);
    tri(a, c, d, flat, into);
  }
  const rail = cuts.rows + cuts.edge + 1, first = columns.findIndex(isOpen), last = columns.findLastIndex(isOpen);
  for (let i = 0; i < grid.length - 1; i++) for (let j = s.stands ? 1 : 0; j < grid[i].length - 1; j++) if (j <= rail || !(isOpen(columns[i]) && isOpen(columns[i + 1]))) strip(i, i + 1, j);
  if (s.bed) for (let j = rail + 1; j < rail + across; j++) strip(first, last, j);
  function made({ pos, normals }: typeof shell) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    return g;
  }

  /** Where one column stands at a height: x, and half the width. */
  function placeAt(list: Vertex[], y: number) {
    const wallTop = cuts.rows + cuts.edge + 1;
    let k = 2;
    while (k < wallTop && list[k].at[1] < y) k++;
    const [xa, ya, za] = list[k - 1].at, [xb, yb, zb] = list[k].at, t = Math.min(1, Math.max(0, (y - ya) / (yb - ya)));
    return [xa + (xb - xa) * t, za + (zb - za) * t];
  }
  const front = columns.slice(0, cuts.end + cuts.corner + 1), rear = columns.slice(-(cuts.end + cuts.corner + 1)).reverse(), pull = 1 - draw / half;
  return {
    geometry: made(shell),
    /** The inside of the bed and of the wheel wells, when they are not painted. */
    lining: s.bed && !s.bed.shut || s.wells ? made(lining) : null,
    /** The height where the side ends and the round shoulder starts. */
    rim: (x: number) => partAt(x).at(x) - shoulder,
    /** Half the width of the skin at a place on its side. Past the rear end it keeps the last width. */
    side(x: number, y: number) {
      const past = grid.findIndex(l => placeAt(l, y)[0] < x), k = past < 0 ? grid.length - 1 : Math.max(1, past), [xa, za] = placeAt(grid[k - 1], y), [xb, zb] = placeAt(grid[k], y);
      return za + (zb - za) * (past < 0 ? 1 : (xa - x) / (xa - xb));
    },
    /** A strip that lies on the skin, on both sides. It runs round the front or the rear end between two heights, this far off.
     * from and to are places on the half outline: under 1 a distance from the middle, over 1 a distance along x. */
    band(atFront: boolean, low: number, high: number, from: number, to: number, off: number) {
      const line = atFront ? columns.map((_, i) => i) : columns.map((_, i) => columns.length - 1 - i), way = atFront ? 1 : -1, mid = (low + high) / 2;
      /** A place on the outline as a column and a part of the way to the next. */
      const find = (v: number) => {
        const at = line.map(i => { const [x, z] = placeAt(grid[i], mid); return v < 1 ? z - v : v - way * x; }), k = Math.max(1, at.findIndex(d => d >= 0));
        return k - 1 + Math.min(1, Math.max(0, -at[k - 1] / (at[k] - at[k - 1] || 1)));
      };
      const a = find(from), b = find(to), cols = [a, ...line.map((_, i) => i).filter(i => i > a + 0.05 && i < b - 0.05), b];
      const rows = high - low > 0.05 ? [low, mid, high] : [low, high], pos: number[] = [], index: number[] = [];
      for (const s of [1, -1]) for (const u of cols) for (const y of rows) {
        const i = Math.min(line.length - 2, Math.floor(u)), t = u - i, [p, q] = [line[i], line[i + 1]], [xa, za] = placeAt(grid[p], y), [xb, zb] = placeAt(grid[q], y);
        const nx = columns[p].nx + (columns[q].nx - columns[p].nx) * t, nz = columns[p].nz + (columns[q].nz - columns[p].nz) * t;
        pos.push(xa + (xb - xa) * t + nx * off, y, s * (za + (zb - za) * t + (za + zb > 0 ? nz * off : 0)));
      }
      const n = rows.length, half = cols.length * n;
      for (const s of [0, 1]) for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < n - 1; j++) {
        const p = s * half + i * n + j, [q, r, o] = [p + n, p + n + 1, p + 1];
        // Each face looks out, on both sides and at both ends.
        index.push(...(s === 0) === atFront ? [p, o, r, p, r, q] : [p, r, o, p, q, r]);
      }
      const g = new BufferGeometry().setIndex(index);
      g.setAttribute('position', new Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
      g.computeVertexNormals();
      return g;
    },
    /** Bends a part that stands across the front or the rear, so it follows the skin. */
    wrap(g: BufferGeometry, atFront: boolean) {
      const p = g.attributes.position, line = atFront ? front : rear, tip = atFront ? F : R;
      for (let i = 0; i < p.count; i++) {
        const z = Math.abs(p.getZ(i)), k = Math.min(line.length - 1, Math.max(1, line.findIndex(c => c.z >= z) + (z > half ? line.length : 0)));
        const a = line[k - 1], b = line[k], t = Math.min(1, (z - a.z) / (b.z - a.z));
        p.setX(i, p.getX(i) + a.x + (b.x - a.x) * t - tip);
        p.setZ(i, p.getZ(i) * pull);
      }
      g.computeVertexNormals();
      return g;
    },
  };
}
