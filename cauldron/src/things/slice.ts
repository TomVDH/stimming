// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mushroom slice, as sliceShape made solid along y: a slab 0.024 thick.
// The outline is the cap dome over a stem that flares under the cap.
// Its edges are rounded by 0.008.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, ShapeUtils, Vector2 } from 'three/webgpu';
import { abs, clamp, float, length, max, min, mix, mx_noise_float, positionLocal, sin, step, uniform, vec2, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ssj = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// The outline's distance in the xz plane, as sliceShape in index.html.
function shape(x: number, z: number): number {
  const cap = Math.max((Math.hypot(x / 0.12, z / 0.075) - 1) * 0.07, -(z + 0.014));
  const w = 0.029 + 0.01 * ssj(-0.03, 0, z) + 0.005 * ssj(-0.1, -0.128, z);
  const stem = Math.max(Math.abs(x) - w, Math.abs(z + 0.065) - 0.065);
  const h = Math.max(0.008 - Math.abs(cap - stem), 0) / 0.008;
  return Math.min(cap, stem) - h * h * 0.008 * 0.25;
}
// The same distance as a shader node.
function shapeNode(q) {
  const cap = max(length(q.div(vec2(0.12, 0.075))).sub(1).mul(0.07), q.y.add(0.014).negate());
  const w = ss(-0.03, 0, q.y).mul(0.01).add(ss(-0.1, -0.128, q.y).mul(0.005)).add(0.029);
  const stem = max(abs(q.x).sub(w), abs(q.y.add(0.065)).sub(0.065));
  const h = max(float(0.008).sub(abs(cap.sub(stem))), 0).div(0.008);
  return min(cap, stem).sub(h.mul(h).mul(0.002));
}
const grad = (x: number, z: number) => {
  const e = 1e-5, gx = (shape(x + e, z) - shape(x - e, z)) / (2 * e), gz = (shape(x, z + e) - shape(x, z - e)) / (2 * e);
  return [gx, gz];
};

// The outline, d = 0, as N points spaced evenly along it.
// Sharp corners keep a point of their own.
function outline(N: number): [number, number][] {
  // The shape is star-shaped round the origin: one crossing per ray.
  const dense: [number, number][] = [];
  for (let i = 0; i < 2400; i++) {
    const a = i / 2400 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let lo = 0, hi = 0;
    while (shape(hi * dx, hi * dz) < 0) { lo = hi; hi += 0.002; }
    for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (shape(m * dx, m * dz) < 0) lo = m; else hi = m; }
    dense.push([lo * dx, lo * dz]);
  }
  const D = dense.length, at = (i: number) => dense[(i + D) % D];
  // A corner turns more than 40 degrees within a few points.
  const corners: number[] = [];
  for (let i = 0; i < D; i++) {
    const a = at(i - 4), b = at(i), c = at(i + 4);
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const ang = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    if (ang > 0.7) corners.push(i);
  }
  // Keep one point per corner run: the sharpest.
  const keep: number[] = [];
  for (const i of corners) if (!keep.length || i - keep[keep.length - 1] > 8) keep.push(i); else keep[keep.length - 1] = Math.round((keep[keep.length - 1] + i) / 2);
  if (!keep.length) keep.push(0);
  // The arc length along the dense loop.
  const cum = [0];
  for (let i = 1; i <= D; i++) cum.push(cum[i - 1] + Math.hypot(at(i)[0] - at(i - 1)[0], at(i)[1] - at(i - 1)[1]));
  const total = cum[D], out: [number, number][] = [];
  const sample = (s: number) => {
    s = ((s % total) + total) % total;
    let i = 0;
    while (cum[i + 1] < s) i++;
    const f = (s - cum[i]) / (cum[i + 1] - cum[i] || 1), a = at(i), b = at(i + 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as [number, number];
  };
  // Each span between corners gets points by its share of the length.
  for (let k = 0; k < keep.length; k++) {
    const s0 = cum[keep[k]], s1 = k + 1 < keep.length ? cum[keep[k + 1]] : cum[keep[0]] + total;
    const n = Math.max(2, Math.round(N * (s1 - s0) / total));
    for (let j = 0; j < n; j++) out.push(sample(s0 + (s1 - s0) * j / n));
  }
  return out;
}

// Moves a point onto the level d = l, along the gradient.
function toLevel(x: number, z: number, l: number): [number, number] {
  for (let k = 0; k < 6; k++) {
    const [gx, gz] = grad(x, z), g2 = gx * gx + gz * gz || 1, d = shape(x, z) - l;
    x -= d * gx / g2; z -= d * gz / g2;
  }
  return [x, z];
}

export const thing: ThingModule = {
  id: 'slice',
  build() {
    const H = 0.012, R = 0.008, ARC = 5;
    const ring = outline(128), N = ring.length;
    // The round edge: a quarter arc on top and one below.
    // At angle f the outline is the level -R + R sin f, at height (H - R) + R cos f.
    const levels: [number, number][] = [];
    for (let k = 0; k < ARC; k++) { const f = k / (ARC - 1) * Math.PI / 2; levels.push([-R + R * Math.sin(f), H - R + R * Math.cos(f)]); }
    for (let k = 0; k < ARC; k++) { const f = Math.PI / 2 + k / (ARC - 1) * Math.PI / 2; levels.push([-R + R * Math.sin(f), -(H - R) + R * Math.cos(f)]); }
    const pos: number[] = [], idx: number[] = [];
    const rings: [number, number][][] = levels.map(([l]) => ring.map(([x, z]) => {
      const [gx, gz] = grad(x, z), gl = Math.hypot(gx, gz) || 1;
      return toLevel(x + gx / gl * l, z + gz / gl * l, l);
    }));
    levels.forEach(([, y], k) => { for (const [x, z] of rings[k]) pos.push(x, y, z); });
    const side: number[] = [];
    for (let k = 0; k + 1 < levels.length; k++) for (let i = 0; i < N; i++) {
      const a = k * N + i, b = k * N + (i + 1) % N, c = a + N, d = b + N;
      side.push(a, c, b, b, c, d);
    }
    // Turn the side outward if the outline runs the other way.
    const sgn = ring.reduce((s, [x, z], i) => { const [x2, z2] = ring[(i + 1) % N]; return s + x * z2 - x2 * z; }, 0);
    if (sgn > 0) for (let t = 0; t < side.length; t += 3) { const k = side[t + 1]; side[t + 1] = side[t + 2]; side[t + 2] = k; }
    idx.push(...side);
    // The flat faces, on the inset outline.
    const flat = rings[0], tris = ShapeUtils.triangulateShape(flat.map(([x, z]) => new Vector2(x, z)), []);
    for (const [y, up] of [[H, true], [-H, false]] as const) {
      const b = pos.length / 3;
      for (const [x, z] of flat) pos.push(x, y, z);
      for (const [a, c, d] of tris) {
        // In xz, a counter-clockwise triangle faces down.
        const ccw = (flat[c][0] - flat[a][0]) * (flat[d][1] - flat[a][1]) - (flat[c][1] - flat[a][1]) * (flat[d][0] - flat[a][0]) > 0;
        if (ccw !== up) idx.push(b + a, b + c, b + d); else idx.push(b + a, b + d, b + c);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const ck = uniform(0);
    const p = positionLocal;
    // Cream flesh with fibres along the stem.
    let c = C(0.86, 0.03, 80).mul(float(0.95).add(sin(p.x.mul(400).add(n3(p.mul(30)).mul(3))).mul(0.05)));
    // A dark band of gills under the cap.
    const gill = ss(0.036, 0.044, abs(p.x)).mul(ss(0.02, 0.012, p.z));
    c = mix(c, C(0.32, 0.04, 55).mul(float(0.7).add(abs(sin(p.x.mul(320))).mul(0.4))), gill);
    // A thin brown skin round the cap's outline.
    c = mix(c, C(0.5, 0.07, 60), ss(-0.008, -0.003, shapeNode(p.xz)).mul(step(-0.014, p.z)));
    // Cooked, it darkens to tan and turns glossy.
    c = mix(c, c.mul(vec3(0.78, 0.68, 0.55)), ck.mul(0.7));

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    mat.roughnessNode = mix(float(0.32), float(0.12), ck);

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      cook(t: number) { ck.value = t; },
      animate(b) {
        root.scale.set(1 - 0.12 * b.cook, 1 + 0.33 * b.cook, 1 - 0.08 * b.cook);
        root.position.y = -0.017 * b.cook;
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
