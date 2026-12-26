// Trees, bushes and undergrowth for a diorama: a trunk with limbs, dark cores, and many small sprays of leaves round them.
// Plain geometry for parts.ts, in metres. The surface comes from the tones bark, leaf and spray (skin.ts).
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Quaternion, Vector3 } from 'three';
import type { Parts } from './parts.js';

/** round is a maple or a linden, column a narrow street tree, spread a cherry, cone a cedar, and bush has no trunk. */
export type Shape = 'round' | 'column' | 'spread' | 'cone' | 'bush';
/** One tree. foot is the ground's height. tint colours its leaves. wide is the crown's width; each shape has its own for a height.
 * lush is how many sprays it has: 1 for a close look, less for a tree far away. */
export interface Tree { x: number; z: number; foot: number; high: number; shape: Shape; wide?: number; tint?: Color; lush?: number }
type Clump = [x: number, y: number, z: number, r: number, tall: number];
const WIDE: Record<Shape, number> = { round: 0.72, column: 0.34, spread: 0.95, cone: 0.42, bush: 1.3 };
const UP = new Vector3(0, 1, 0);

/** A small closed blade of leaves: four faces, so it never shows a back. p is its middle, n the way out, and s its size. */
function spray(at: number[], normals: number[], p: Vector3, n: Vector3, s: number, next: () => number) {
  // The blade lies askew to the crown, so the edge of the crown looks ragged.
  const lean = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(1.7).add(n).normalize(), side = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).cross(lean).normalize(), fore = new Vector3().crossVectors(lean, side);
  const turn = next() * 6.28, c = [0, 1, 2].map(i => { const a = turn + i * 2.094, r = s * (0.7 + 0.6 * next()); return p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(fore, Math.sin(a) * r * 0.62); }), top = p.clone().addScaledVector(lean, 0.3 * s);
  const shade = n.clone().multiplyScalar(1.6).add(lean).normalize();
  for (const [a, b, d] of [[c[0], c[1], top], [c[1], c[2], top], [c[2], c[0], top], [c[0], c[2], c[1]]]) for (const v of [a, b, d]) { at.push(v.x, v.y, v.z); normals.push(shade.x, shade.y, shade.z); }
}
function mesh(at: number[], normals: number[]) {
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3)).setAttribute('normal', new Float32BufferAttribute(normals, 3));
}

/** Makes the gardener. It puts what it grows in parts. The same seed grows the same garden. */
export function makeTrees({ add }: Pick<Parts, 'add'>, { seed = 17 } = {}) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, about = (v: number, by: number) => v * (1 - by + 2 * by * next());
  /** Grows the leaves of a crown from its clumps. low and high are the crown's foot and top, for its shade. */
  function crown(clumps: Clump[], low: number, high: number, lush: number, tint?: Color) {
    const lit = (y: number) => 0.58 + 0.5 * Math.min(1, Math.max(0, (y - low) / Math.max(0.1, high - low)));
    const at: number[] = [], normals: number[] = [], shades: number[] = [], p = new Vector3(), n = new Vector3();
    for (const [i, [x, y, z, r, tall]] of clumps.entries()) {
      const g = new IcosahedronGeometry(r * 0.86, 1), q = g.attributes.position, dark: number[] = [];
      for (let k = 0; k < q.count; k++) {
        const [a, b, c] = [q.getX(k), q.getY(k), q.getZ(k)], w = 1 + 0.2 * Math.sin(a * 4.6 / r + i) * Math.sin(b * 4.1 / r + x) * Math.sin(c * 4.9 / r + z);
        q.setXYZ(k, a * w + x, b * w * tall + y, c * w + z);
        dark.push(0.84 * lit(q.getY(k)));
      }
      g.computeVertexNormals();
      // Rounder normals, so the core shows no flat faces between the sprays.
      const out = g.attributes.normal;
      for (let k = 0; k < q.count; k++) { n.set(q.getX(k) - x, (q.getY(k) - y) / (tall * tall), q.getZ(k) - z).normalize().addScaledVector(p.fromBufferAttribute(out, k), 0.35).normalize(); out.setXYZ(k, n.x, n.y, n.z); }
      add(g, 'leaf', dark, tint);
      const s = 0.09 + 0.075 * r, count = Math.round(lush * 3.6 * (r / s) ** 2 * 0.5 * (1 + tall));
      for (let k = 0; k < count; k++) {
        // Even steps round a ball.
        const u = 1 - 2 * (k + next()) / count, a = k * 2.39996 + next(), w = Math.sqrt(1 - u * u);
        n.set(w * Math.cos(a), u / tall, w * Math.sin(a)).normalize();
        p.set(x + w * Math.cos(a) * r, y + u * r * tall, z + w * Math.sin(a) * r);
        // A spray inside another clump never shows.
        if (clumps.some(([bx, by, bz, br, bt], j) => j !== i && Math.hypot(p.x - bx, (p.y - by) / bt, p.z - bz) < br * 0.82)) continue;
        spray(at, normals, p, n, about(s, 0.3), next);
        const shade = lit(p.y) * about(1, 0.17);
        for (let v = 0; v < 12; v++) shades.push(shade);
      }
    }
    add(mesh(at, normals), 'spray', shades, tint);
  }
  const limb = (a: Vector3, b: Vector3, r0: number, r1: number) => {
    const way = b.clone().sub(a), long = way.length();
    add(new CylinderGeometry(r1, r0, long, 6, 1).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), 'bark');
  };
  /** Plants one tree or bush. */
  function tree({ x, z, foot, high, shape, wide = high * WIDE[shape], tint, lush = 1 }: Tree) {
    const clumps: Clump[] = [], half = wide / 2, turn = next() * 6.28, put = (a: number, out: number, y: number, r: number, tall = 1) => clumps.push([x + Math.cos(a) * out, foot + y, z + Math.sin(a) * out, r, tall]);
    let low = 0.3 * high;
    if (shape === 'round') {
      put(0, 0, 0.66 * high, 0.58 * half, 0.32 * high / (0.58 * half));
      for (let i = 0; i < 6; i++) put(turn + i * 1.047, 0.5 * half, high * about(i % 2 ? 0.48 : 0.62, 0.08), about(0.52, 0.1) * half, about(1.05, 0.1));
      put(turn, 0.18 * half, 0.84 * high, 0.42 * half);
    } else if (shape === 'column') {
      low = 0.2 * high;
      for (let i = 0; i < 4; i++) put(turn + i * 2.2, 0.14 * half, high * (0.33 + 0.18 * i), half * [0.82, 0.95, 0.85, 0.55][i], 0.15 * high / (half * [0.82, 0.95, 0.85, 0.55][i]));
    } else if (shape === 'spread') {
      put(0, 0, 0.7 * high, 0.5 * half, 0.8);
      for (let i = 0; i < 6; i++) put(turn + i * 1.047, 0.58 * half, high * about(0.62, 0.1), about(0.42, 0.12) * half, 0.78);
    } else if (shape === 'cone') {
      low = 0.08 * high;
      for (let i = 0; i < 6; i++) { const r = half * (1 - i * 0.155); put(turn + i * 2.4, 0.08 * half, high * (0.17 + 0.143 * i), r, 0.13 * high / r); }
    } else {
      low = 0;
      for (let i = 0; i < 3; i++) put(turn + i * 2.1, 0.42 * half, 0.42 * high, about(0.55, 0.15) * half, 0.55 * high / (0.55 * half));
    }
    if (shape !== 'bush') {
      const r = 0.035 + 0.014 * high, fork = new Vector3(x, foot + low * 1.15, z);
      limb(new Vector3(x, foot - 0.15, z), fork, r * 1.35, r);
      if (shape === 'cone' || shape === 'column') limb(fork, new Vector3(x, foot + 0.8 * high, z), r, r * 0.4);
      else for (const [cx, cy, cz] of clumps.slice(1, 6)) limb(fork, new Vector3(cx, cy, cz), r * 0.62, r * 0.25);
    }
    crown(clumps, foot + low, foot + high, lush, tint);
  }
  /** Lays undergrowth: a few sprays at each place. n is the way out of the ground there, and size a spray's own. */
  function cover(spots: Iterable<{ x: number; y: number; z: number; n: Vector3; size: number }>, tint?: Color) {
    const at: number[] = [], normals: number[] = [], shades: number[] = [], p = new Vector3();
    for (const { x, y, z, n, size } of spots) for (let i = 0; i < 3; i++) {
      const s = about(size, 0.35), shade = about(0.88, 0.28);
      p.set(x + (next() - 0.5) * 1.6 * size, y, z + (next() - 0.5) * 1.6 * size).addScaledVector(n, 0.25 * s);
      spray(at, normals, p, n, s, next);
      for (let v = 0; v < 12; v++) shades.push(shade);
    }
    if (at.length) add(mesh(at, normals), 'spray', shades, tint);
  }
  return { tree, cover, next };
}
export type Trees = ReturnType<typeof makeTrees>;
