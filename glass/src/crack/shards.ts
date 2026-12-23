/* ---------- shards from faces ---------- */
import { type Vec2 } from '../types.ts';
import { game } from '../state.ts';
import { CAPS } from '../render/rendering.ts';
import { layers } from '../main.ts';
import { polyArea } from './faces.ts';
import { FH, T } from './cracks.ts';
export function buildShards(polys: number[][], cap = CAPS) {
  game.bodies = [];
  const P: number[] = [], Nn: number[] = [], U: number[] = [], SID: number[] = [], SIDE: number[] = [], I: number[] = [];
  polys.sort((a, b) => polyArea(b) - polyArea(a));
  for (let layer=0;layer<layers;layer++) for (const poly of polys.slice(0,cap)) {
    const area = polyArea(poly), n0 = poly.length / 2;
    let gx = 0, gy = 0;
    for (let i = 0; i < n0; i++) {
      const j = (i + 1) % n0, c = poly[2 * i] * poly[2 * j + 1] - poly[2 * j] * poly[2 * i + 1];
      gx += (poly[2 * i] + poly[2 * j]) * c;
      gy += (poly[2 * i + 1] + poly[2 * j + 1]) * c;
    }
    gx /= 6 * area;
    gy /= 6 * area;
    // Points on a straight run add nothing; drop them.
    const pts: Vec2[] = [];
    for (let i = 0; i < n0; i++) {
      const a = (i - 1 + n0) % n0, b = (i + 1) % n0;
      const ax = poly[2 * i] - poly[2 * a], ay = poly[2 * i + 1] - poly[2 * a + 1], bx = poly[2 * b] - poly[2 * i], by = poly[2 * b + 1] - poly[2 * i + 1];
      if (Math.abs(ax * by - ay * bx) > 1e-10) pts.push([poly[2 * i] - gx, poly[2 * i + 1] - gy]);
    }
    if (pts.length < 3) continue;
    const tris = game.THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new game.THREE.Vector2(x, y)), []);
    if (!tris.length) continue;
    const id = game.bodies.length, n = pts.length, vb = P.length / 3;
    const puv = (x: number, y: number) => U.push((x + gx) / game.PW + 0.5, (y + gy) / game.PH + 0.5);
    for (const z of [T / 2, -T / 2]) for (const [x, y] of pts) {
      P.push(x, y, z); Nn.push(0, 0, Math.sign(z)); puv(x, y); SID.push(id); SIDE.push(0);
    }
    let sxx = 0, syy = 0;
    for (const t of tris) {
      const [A, B, C] = t.map(i => pts[i]), cr = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      const [i0, i1, i2] = cr > 0 ? t : [t[0], t[2], t[1]], ta = Math.abs(cr) / 2;
      I.push(vb + i0, vb + i1, vb + i2, vb + n + i0, vb + n + i2, vb + n + i1);
      sxx += (ta / 6) * (A[0] ** 2 + B[0] ** 2 + C[0] ** 2 + A[0] * B[0] + B[0] * C[0] + C[0] * A[0]);
      syy += (ta / 6) * (A[1] ** 2 + B[1] ** 2 + C[1] ** 2 + A[1] * B[1] + B[1] * C[1] + C[1] * A[1]);
    }
    // Side walls face outward from the counter-clockwise outline.
    for (let k = 0; k < n; k++) {
      const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % n], l = Math.hypot(bx - ax, by - ay) || 1, sb = P.length / 3;
      for (const [x, y, z] of [[ax, ay, T / 2], [bx, by, T / 2], [bx, by, -T / 2], [ax, ay, -T / 2]]) {
        P.push(x, y, z); Nn.push((by - ay) / l, -(bx - ax) / l, 0); puv(x, y); SID.push(id); SIDE.push(1);
      }
      I.push(sb, sb + 2, sb + 1, sb, sb + 3, sb + 2);
    }
    const m = area * T, step = Math.max(1, Math.ceil(n / 10)), cp: number[] = [];
    for (let k = 0; k < n; k += step) cp.push(pts[k][0], pts[k][1], T / 2, pts[k][0], pts[k][1], -T / 2);
    const edge = pts.some(([x, y]) => Math.abs(x + gx) > game.PW / 2 - 1e-4 || Math.abs(y + gy) > game.PH / 2 - 1e-4);
    game.bodies.push({
      layer, p: [gx, FH / 2 + gy, -layer*.16], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], im: 1 / m,
      ii: [1 / (m * (syy / area + T * T / 12)), 1 / (m * (sxx / area + T * T / 12)), 1 / (m * ((sxx + syy) / area))],
      cp: new Float32Array(cp), poly: pts.flat(), size: Math.sqrt(area), cx: gx, cy: gy, edge,
      iw: new Float64Array(9), rel: 0, hit: -1, still: 0, lain: 0, sleep: false,
    });
  }
  const g = new game.THREE.BufferGeometry();
  g.setAttribute('position', new game.THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new game.THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('aPuv', new game.THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aSid', new game.THREE.Float32BufferAttribute(SID, 1));
  g.setAttribute('aSide', new game.THREE.Float32BufferAttribute(SIDE, 1));
  g.setIndex(I);
  game.shardMesh.geometry.dispose();
  game.shardMesh.geometry = g;
  return game.bodies.length > 0;
}
export function upload(fade = 1) {
  const d = game.xfTex.image.data as unknown as Float32Array;
  game.bodies.forEach((b, i) => {
    d[i * 8] = b.p[0]; d[i * 8 + 1] = b.p[1]; d[i * 8 + 2] = b.p[2]; d[i * 8 + 3] = fade;
    d[i * 8 + 4] = b.q[0]; d[i * 8 + 5] = b.q[1]; d[i * 8 + 6] = b.q[2]; d[i * 8 + 7] = b.q[3];
  });
  game.xfTex.needsUpdate = true;
}
