// The blocks behind the shop: Mile End's real houses, from their footprints. Only a high camera sees them.
// Plain brick, flat roofs under snow, few lit windows.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2, type Material } from 'three/webgpu';
import { ROAD_Y } from '../measures.ts';
import { BLOCKS } from './blocks-data.ts';
import { BRICK, layBrick } from './brick.ts';
import { M } from './kit.ts';
import type { Flue } from './flues.ts';

type P = readonly [number, number];
/** Metres to the roof for one, two and three floors. All stay under the shop's roof, so the city stands clear. */
const ROOF = [3.1, 5.4, 6.4];
const WALLS = [BRICK.red, BRICK.tan, BRICK.brown, BRICK.red, BRICK.brown];
/** The parapet: its thickness and its height over the roof. */
const LIP = .22, RAIL = .28;

/** The corners of the ground, past the haze on each side. */
const GROUND: readonly P[] = [[-110, -110], [60, -110], [60, 0], [-110, 0]];

/** The same houses each time. */
const dice = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;

export const RINGS: readonly { floors: number; ring: P[] }[] = BLOCKS.map(([floors, ...flat]) => {
  const ring: P[] = [];
  for (let i = 0; i < flat.length; i += 2) ring.push([flat[i] / 10, flat[i + 1] / 10]);
  return { floors, ring };
});

export const inside = ([x, z]: P, ring: readonly P[]) => {
  let odd = false;
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) odd = !odd;
  });
  return odd;
};

/** One wall: its length, its direction and the way out. */
const wallOf = (p: P, q: P) => {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return { long, d, out: [d[1], -d[0]] as P };
};
/** The ring moved in by the same distance on each wall. */
export const inset = (ring: readonly P[], by: number): P[] => ring.map((p, i) => {
  const a = wallOf(ring[(i + ring.length - 1) % ring.length], p).out, b = wallOf(p, ring[(i + 1) % ring.length]).out;
  // A sharp corner takes no more than twice the distance.
  const k = by / Math.max(.5, 1 + a[0] * b[0] + a[1] * b[1]);
  return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
});

/** flues: the mouth of every chimney. */
export function backs(): { group: Group; flues: Flue[] } {
  const flues: Flue[] = [];
  const rnd = dice(417), sets = new Map<Material, { at: number[]; n: number[] }>();
  const tri = (mat: Material, n: [number, number, number], ...pts: [number, number, number][]) => {
    const set = sets.get(mat) ?? { at: [], n: [] };
    sets.set(mat, set);
    for (const p of pts) { set.at.push(...p); set.n.push(...n); }
  };
  /** A standing face from p to q. It faces the way out of the ring. */
  const face = (mat: Material, p: P, q: P, y0: number, y1: number) => {
    const { out } = wallOf(p, q), a: [number, number, number] = [q[0], y0, q[1]], c: [number, number, number] = [p[0], y1, p[1]];
    tri(mat, [out[0], 0, out[1]], a, [p[0], y0, p[1]], c, a, c, [q[0], y1, q[1]]);
  };
  const sides = (mat: Material, ring: readonly P[], y0: number, y1: number) => ring.forEach((p, i) => face(mat, p, ring[(i + 1) % ring.length], y0, y1));
  /** A flat top. holes: the ring's inner edge. */
  const top = (mat: Material, ring: readonly P[], y: number, hole?: readonly P[]) => {
    const all = [...ring, ...(hole ?? [])], to = (r: readonly P[]) => r.map(p => new Vector2(...p));
    for (const [i, j, k] of ShapeUtils.triangulateShape(to(ring), hole ? [to(hole)] : [])) {
      const [a, b, c] = [all[i], all[j], all[k]], up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      const [e, f] = up ? [b, c] : [c, b];
      tri(mat, [0, 1, 0], [a[0], y, a[1]], [e[0], y, e[1]], [f[0], y, f[1]]);
    }
  };
  /** A block that lies along a wall: from u0 to u1 along it, from o0 to o1 out of it. */
  const slab = (p: P, d: P, out: P, u0: number, u1: number, o0: number, o1: number): P[] =>
    ([[u0, o0], [u0, o1], [u1, o1], [u1, o0]] as P[]).map(([u, o]) => [p[0] + d[0] * u + out[0] * o, p[1] + d[1] * u + out[1] * o] as P).reverse();
  const block = (mat: Material, lid: Material, ring: readonly P[], y0: number, y1: number) => { sides(mat, ring, y0, y1); top(lid, ring, y1); };

  for (const [k, { floors, ring }] of RINGS.entries()) {
    const wall = WALLS[Math.floor(rnd() * WALLS.length)], h = ROOF[Math.min(3, floors) - 1] + .4 * rnd(), inner = inset(ring, LIP), back = [...inner].reverse();
    sides(wall, ring, 0, h + RAIL);
    sides(wall, back, h, h + RAIL);
    // Snow lies on the roof and on the parapet.
    top(M.snow, inner, h + .06);
    sides(M.snow, ring, h + RAIL, h + RAIL + .1);
    sides(M.snow, back, h + RAIL, h + RAIL + .1);
    top(M.snow, ring, h + RAIL + .1, inner);
    let longest = 0, at = 0;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], { long, d, out } = wallOf(p, q);
      if (long > longest) { longest = long; at = i; }
      const n = Math.floor(long / 2.4);
      for (let j = 0; j < n; j++) {
        const u = (j + .5) * long / n, spot: P = [p[0] + d[0] * u + out[0] * .8, p[1] + d[1] * u + out[1] * .8];
        // A wall that two houses share has no windows.
        if (RINGS.some((o, m) => m !== k && inside(spot, o.ring))) continue;
        for (let f = 0; f < Math.min(2, floors); f++) {
          const y = .95 + 2.6 * f, luck = rnd(), pane = luck < .08 ? M.warm : luck < .2 ? M.dim : M.dark;
          const on = slab(p, d, out, u - .45, u + .45, 0, .03);
          sides(pane, on, y, y + 1.25);
          block(M.snow, M.snow, slab(p, d, out, u - .53, u + .53, 0, .12), y - .1, y);
        }
      }
    });
    // Chimneys stand on the longest wall.
    const p = ring[at], { long, d, out } = wallOf(p, ring[(at + 1) % ring.length]);
    for (let u = 1.5 + 3 * rnd(); u < long - 1.5; u += 6 + 6 * rnd()) {
      const stack = slab(p, d, out, u, u + .75, -.85, -.3), y = h + .75 + .35 * rnd();
      block(wall, wall, stack, h, y);
      block(M.snow, M.snow, inset(stack, -.05), y, y + .1);
      flues.push({ x: (stack[0][0] + stack[2][0]) / 2, y: y + .1, z: (stack[0][1] + stack[2][1]) / 2 });
    }
  }
  // Snow under all of it, past the toy's own ground: the yards and avenue du Parc.
  top(M.snow, GROUND, ROAD_Y - .06);
  const g = new Group();
  for (const [mat, { at, n }] of sets) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(at, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(n, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
    // No light throws a shadow this far. With the flag, these parts use the street's shaders.
    const far = new Mesh(geo, mat);
    far.receiveShadow = true;
    g.add(far);
  }
  layBrick(g);
  return { group: g, flues };
}
