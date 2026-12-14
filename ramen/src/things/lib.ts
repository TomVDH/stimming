// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Helpers the thing models share: shapes along an axis, and a material that cooks.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, LatheGeometry, MeshPhysicalNodeMaterial, SRGBColorSpace, Vector2, Vector3 } from 'three/webgpu';
import { float, mix, uniform, positionLocal, vec3, mx_noise_float } from 'three/tsl';
import { oklchRgb } from '../../../shared/stim.js';

// OKLCH, as lch() in index.html, to a three colour.
export const lch = (L: number, C: number, h: number) => new Color().setRGB(...(oklchRgb(L, C, h) as [number, number, number]), SRGBColorSpace);
export const col3 = (c: Color) => vec3(c.r, c.g, c.b);

// A solid of revolution round the x axis: r(x) from x0 to x1.
export function latheX(r: (x: number) => number, x0: number, x1: number, rings = 48, sides = 32): BufferGeometry {
  const pts: Vector2[] = [];
  for (let i = 0; i <= rings; i++) { const x = x0 + (x1 - x0) * i / rings; pts.push(new Vector2(Math.max(r(x), 1e-4), x)); }
  const g = new LatheGeometry(pts, sides);
  // Lathe runs round y; turn it to run round x.
  g.rotateZ(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

// A tube along a path with a radius that changes along it; t runs 0 to 1.
export function tube(path: (t: number) => Vector3, radius: (t: number) => number, segs = 48, sides = 16, caps = true): BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = path(t), q = path(Math.min(1, t + 1e-3)), q0 = path(Math.max(0, t - 1e-3));
    const tan = q.clone().sub(q0).normalize();
    const a = Math.abs(tan.dot(up)) > 0.95 ? new Vector3(1, 0, 0) : up;
    const n = new Vector3().crossVectors(tan, a).normalize(), b = new Vector3().crossVectors(tan, n).normalize();
    const r = radius(t);
    for (let j = 0; j < sides; j++) {
      const ang = j / sides * Math.PI * 2;
      const v = p.clone().addScaledVector(n, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    // Wound so the faces point out.
    idx.push(a, b, c, b, d, c);
  }
  if (caps) for (const [i, flip] of [[0, true], [segs, false]] as const) {
    const c = path(i / segs), k = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      if (flip) idx.push(k, b, a); else idx.push(k, a, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A material that goes from raw to cooked: colour, roughness, and an optional fine noise in the colour.
// Returns the material and a setter for t, 0 to 1.
export function cookMat(o: { raw: Color; cooked?: Color; rough?: number; roughCooked?: number; noise?: number; noiseScale?: number; transmission?: number; emissive?: Color; side?: 'double' }) {
  const t = uniform(0);
  const m = new MeshPhysicalNodeMaterial({ roughness: o.rough ?? 0.5, metalness: 0, transmission: o.transmission ?? 0, side: o.side === 'double' ? DoubleSide : undefined });
  const base = mix(col3(o.raw), col3(o.cooked ?? o.raw), t);
  const n = o.noise ? float(1).add(mx_noise_float(positionLocal.mul(o.noiseScale ?? 40)).mul(o.noise)) : float(1);
  m.colorNode = base.mul(n);
  m.roughnessNode = mix(float(o.rough ?? 0.5), float(o.roughCooked ?? o.rough ?? 0.5), t);
  if (o.emissive) m.emissiveNode = col3(o.emissive);
  return { mat: m, t, set: (v: number) => { t.value = v; } };
}
