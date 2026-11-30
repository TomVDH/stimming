// Instanced tubes and boxes: one draw call for each kind.
// Ported from tarpwrap/models.js; this copy adds a colour for each instance.
import { BoxGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import type { Material } from 'three';

export type P3 = [number, number, number];

const UP = new Vector3(0, 1, 0);
// All rigs share these two unit shapes.
const tube = new CylinderGeometry(1, 1, 1, 8, 1, false);
const cube = new BoxGeometry(1, 1, 1);
export function disposeShapes() { tube.dispose(); cube.dispose(); }

export interface Struts {
  add(a: P3, b: P3, r: number, color?: number): void;
  // A chord in straight pieces through a row of points.
  run(pts: P3[], r: number, color?: number): void;
  mesh(mat: Material): InstancedMesh;
  readonly count: number;
}

// thick scales each radius; floor is the smallest radius, for the far rig.
export function struts(base: number, thick = 1, floor = 0): Struts {
  const list: [P3, P3, number, number][] = [];
  const add = (a: P3, b: P3, r: number, color = base) => { list.push([a, b, Math.max(r * thick, floor), color]); };
  const run = (pts: P3[], r: number, color = base) => { for (let i = 0; i < pts.length - 1; i++) add(pts[i], pts[i + 1], r, color); };
  function mesh(mat: Material) {
    const im = new InstancedMesh(tube, mat, list.length);
    const M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3(), D = new Vector3(), S = new Vector3(), C = new Color();
    list.forEach(([a, b, r, color], i) => {
      A.fromArray(a); B.fromArray(b);
      D.subVectors(B, A);
      const len = D.length();
      Q.setFromUnitVectors(UP, D.normalize());
      M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(r, len, r));
      im.setMatrixAt(i, M);
      im.setColorAt(i, C.setHex(color));
    });
    // The instances reach far past the unit shape's bounds.
    im.frustumCulled = false;
    return im;
  }
  return { add, run, mesh, get count() { return list.length; } };
}

export interface Boxes {
  // A box about its centre, square to the axes.
  add(x: number, y: number, z: number, w: number, h: number, d: number, color?: number): void;
  // A beam from a to b; h is its depth, w its width.
  beam(a: P3, b: P3, h: number, w: number, color?: number): void;
  mesh(mat: Material): InstancedMesh;
  readonly count: number;
}

export function boxes(base: number): Boxes {
  const list: { m: Matrix4; color: number }[] = [];
  const Q = new Quaternion(), P = new Vector3(), S = new Vector3();
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3();
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, color = base) => {
    list.push({ m: new Matrix4().compose(P.set(x, y, z), Q.identity(), S.set(w, h, d)), color });
  };
  const beam = (a: P3, b: P3, h: number, w: number, color = base) => {
    X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = X.length();
    X.normalize();
    // The beam's width stays level, so a sloped beam does not roll.
    Z.crossVectors(X, UP);
    if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1);
    Z.normalize();
    Y.crossVectors(Z, X);
    const m = new Matrix4().makeBasis(X, Y, Z).scale(S.set(len, h, w));
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    list.push({ m, color });
  };
  function mesh(mat: Material) {
    const im = new InstancedMesh(cube, mat, list.length), C = new Color();
    list.forEach(({ m, color }, i) => { im.setMatrixAt(i, m); im.setColorAt(i, C.setHex(color)); });
    im.frustumCulled = false;
    return im;
  }
  return { add, beam, mesh, get count() { return list.length; } };
}

// A seeded generator keeps a rig the same on each load.
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
