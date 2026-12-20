// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Carrot: a bent, tapering root with scars, a root tail and five leafy tops.
// It follows sdCarrot and the k == 0 look in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, atan, attribute, cos, exp, float, mix, mx_noise_float, positionLocal, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

// Value noise, as noise2 in index.html.
const fract = (v: number) => v - Math.floor(v);
function hash12(x: number, y: number) {
  const qx = fract(x * 0.1031), qy = fract(y * 0.1031), qz = qx;
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  return fract((qx + qy + 2 * d) * (qz + d));
}
function noise2(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash12(ix, iy), b = hash12(ix + 1, iy), c = hash12(ix, iy + 1), d = hash12(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// TSL helpers: an OKLCH colour, a 0 to 1 noise, a smoothstep that runs either way.
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
// Cooking deepens every thing a little toward brown, as shadeThing does.
const deepen = (c, t) => c.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));

// Rings of points round the x axis, joined into one surface; end points close it.
function sweep(rings: number, sides: number, at: (i: number, j: number) => number[], start?: number[], end?: number[]) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < sides; j++) pos.push(...at(i, j));
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    idx.push(a, b, a + sides, b, b + sides, a + sides);
  }
  if (start) { const k = pos.length / 3; pos.push(...start); for (let j = 0; j < sides; j++) idx.push(k, (j + 1) % sides, j); }
  if (end) { const k = pos.length / 3, o = rings * sides; pos.push(...end); for (let j = 0; j < sides; j++) idx.push(k, o + j, o + (j + 1) % sides); }
  return { pos, idx };
}
// Turns the triangles to face out: the signed volume round the centre is positive.
function orient(pos: number[], idx: number[]) {
  let cx = 0, cy = 0, cz = 0; const n = pos.length / 3;
  for (let i = 0; i < n; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; }
  cx /= n; cy /= n; cz /= n;
  let vol = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = pos[a] - cx, ay = pos[a + 1] - cy, az = pos[a + 2] - cz;
    const bx = pos[b] - cx, by = pos[b + 1] - cy, bz = pos[b + 2] - cz;
    const qx = pos[c] - cx, qy = pos[c + 1] - cy, qz = pos[c + 2] - cz;
    vol += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
  }
  if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
}
// Moves a geometry between its raw and cooked shapes.
function cooker(g: BufferGeometry, done: BufferGeometry) {
  const pa = g.attributes.position, na = g.attributes.normal;
  const p0 = Float32Array.from(pa.array), p1 = done.attributes.position.array;
  const n0 = Float32Array.from(na.array), n1 = done.attributes.normal.array;
  done.computeBoundingSphere();
  g.boundingSphere = done.boundingSphere;
  return (t: number) => {
    for (let i = 0; i < p0.length; i++) { pa.array[i] = p0[i] + (p1[i] - p0[i]) * t; na.array[i] = n0[i] + (n1[i] - n0[i]) * t; }
    pa.needsUpdate = true; na.needsUpdate = true;
  };
}

// The ring positions along x: a domed shoulder at the crown, then even steps to the tip.
const XS: number[] = [];
for (let k = 1; k < 8; k++) XS.push(-0.245 - 0.045 * Math.cos(k / 8 * Math.PI / 2));
for (let k = 0; k <= 130; k++) XS.push(-0.245 + 0.555 * k / 130);
const SIDES = 36;
const bend = (x: number) => { const t = Math.min(Math.max((x + 0.29) / 0.6, 0), 1); return [0.012 * t * t, 0.035 * t * t]; };

// The root at swell s: positions, the straight pose for patterns, and the scar terms.
function root(s: number) {
  const rest: number[] = [], gx: number[] = [], gw: number[] = [];
  const { pos, idx } = sweep(XS.length - 1, SIDES, (i, j) => {
    const x = XS[i], a = j / SIDES * Math.PI * 2 - Math.PI;
    const t = Math.min(Math.max((x + 0.29) / 0.6, 0), 1), u = Math.min(Math.max((-0.245 - x) / 0.045, 0), 1);
    let r = (0.104 * Math.pow(1 - t, 0.72) + 0.006 + s * (1 - 0.5 * t)) * Math.sqrt(1 - u * u);
    r *= 1 + 0.035 * Math.sin(3 * a + t * 4) + 0.02 * noise2(a * 2, x * 18);
    // The scars cut into the skin.
    const X = x * 58 + 6 * noise2(x * 9, 3.1);
    const wrap = sstep(0.45, 0.7, noise2(Math.floor(X / 6.2832 + 0.25) * 1.7, a * 1.6)) * sstep(-0.27, -0.23, x) * sstep(0.3, 0.24, x);
    const g = sstep(0.9, 0.99, Math.sin(X + 0.7 * Math.sin(a * 2 + x * 23))) * wrap;
    r -= 0.0035 * g;
    const y = r * Math.cos(a), z = r * Math.sin(a), [by, bz] = bend(x);
    rest.push(x, y, z); gx.push(6 * noise2(x * 9, 3.1)); gw.push(wrap);
    return [x, y + by, z + bz];
  }, [-0.29, 0, 0], [0.31, ...bend(0.31)]);
  // The end points take the patterns of their neighbours.
  rest.push(-0.29, 0, 0, 0.31, 0, 0); gx.push(0, 0); gw.push(0, 0);
  orient(pos, idx);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('rest', new Float32BufferAttribute(rest, 3));
  g.setAttribute('gx', new Float32BufferAttribute(gx, 1));
  g.setAttribute('gw', new Float32BufferAttribute(gw, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'carrot',
  build() {
    const t = uniform(0);
    const root3 = new Group();

    // Skin: orange with fine lengthwise streaks, scars, a green-bronze shoulder and a pale tip.
    const skin = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const p = attribute('rest', 'vec3'), x = p.x;
      const wob = n01(p.mul(40));
      let c = C(0.66, 0.17, 48).mul(float(0.92).add(n01(p.mul(vec3(6, 44, 44))).mul(0.1)).add(wob.mul(0.05)));
      const a = atan(p.z, p.y);
      const g = smoothstep(0.9, 0.99, sin(x.mul(58).add(attribute('gx', 'float')).add(sin(a.mul(2).add(x.mul(23))).mul(0.7)))).mul(attribute('gw', 'float'));
      c = mix(c, C(0.5, 0.13, 46), g.mul(0.45));
      c = mix(c, C(0.78, 0.09, 60), g.mul(smoothstep(0.75, 0.95, n01(p.mul(90)))).mul(0.6));
      c = mix(c, C(0.5, 0.1, 100), ss(-0.235, -0.285, x).mul(0.8));
      c = mix(c, C(0.72, 0.1, 62), smoothstep(0.24, 0.33, x).mul(0.6));
      if (spikes.cook) {
        const fibre = n01(p.mul(vec3(14, 390, 390)));
        c = mix(c, C(0.82, 0.13, 68), smoothstep(0.59, 0.78, fibre).mul(0.32));
      }
      skin.colorNode = deepen(c, t);
      skin.roughnessNode = mix(mix(float(0.34), float(0.5), g), float(0.15), t).mul(mix(float(1), float(0.7), t));
    }

    // Tops: deep green with a paler midrib; the stalks paler still.
    const leafMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const p = positionLocal;
      const rib = exp(abs(p.z.mul(cos(p.x.mul(3)))).mul(-60));
      let c = mix(C(0.48, 0.15, 138), C(0.62, 0.14, 128), rib.mul(0.5).add(n01(p.mul(40)).mul(0.2)));
      c = mix(c, C(0.66, 0.12, 120), ss(-0.36, -0.3, p.x).mul(0.6));
      leafMat.colorNode = deepen(c, t);
      leafMat.roughnessNode = mix(float(0.55), float(0.385), t);
    }

    const body = root(0), done = root(0.012);
    const grow = cooker(body, done);
    done.dispose();
    root3.add(new Mesh(body, skin));

    // A thin root tail past the tip.
    const tail = (tube((u) => new Vector3(0.28 + 0.09 * u, 0.0108 + 0.0052 * u, 0.0316 + 0.0134 * u), () => 0.0035, 4, 6));
    const n = tail.attributes.position.count;
    tail.setAttribute('rest', tail.attributes.position.clone());
    tail.setAttribute('gx', new Float32BufferAttribute(new Float32Array(n), 1));
    tail.setAttribute('gw', new Float32BufferAttribute(new Float32Array(n), 1));
    root3.add(new Mesh(tail, skin));

    // Five tapered stalks fanned from the crown, each with a flat, lobed leaf past its end.
    const c0 = new Vector3(-0.285, 0, 0);
    const tops: Group[] = [];
    const geoms: BufferGeometry[] = [body, tail];
    for (let i = 0; i < 5; i++) {
      const fi = i - 2, ang = fi * 0.34 + 0.05 * Math.sin(fi * 3.7), len = 0.15 - 0.018 * Math.abs(fi);
      const dir = new Vector3(-Math.cos(ang), 0.16 + 0.04 * Math.abs(fi), Math.sin(ang)).normalize();
      const tip = c0.clone().addScaledVector(dir, len);
      const stalk = (tube((u) => c0.clone().lerp(tip, u), (u) => 0.011 - 0.006 * u, 6, 8));
      const leaf = new SphereGeometry(1, 24, 10);
      leaf.scale(0.06, 0.009, 0.034);
      const lp = leaf.attributes.position;
      for (let v = 0; v < lp.count; v++) {
        const x = lp.getX(v), z = lp.getZ(v), th = Math.atan2(z, x);
        const re = 1 / Math.hypot(Math.cos(th) / 0.06, Math.sin(th) / 0.034);
        const k = Math.max(0.2, 1 - 0.006 * Math.sin(th * 9 + fi) / re);
        lp.setX(v, x * k); lp.setZ(v, z * k);
      }
      leaf.rotateY(ang);
      const lc = tip.clone().addScaledVector(dir, 0.045);
      leaf.translate(lc.x, lc.y, lc.z);
      leaf.computeVertexNormals();
      const pivot = new Group();
      pivot.position.copy(c0);
      const stem = new Mesh(stalk, leafMat), blade = new Mesh(leaf, leafMat);
      stem.position.copy(c0).negate();
      blade.position.copy(stem.position);
      pivot.add(stem, blade);
      tops.push(pivot);
      root3.add(pivot);
      geoms.push(stalk, leaf);
    }

    let last = -1;
    return {
      root: root3,
      cook(v: number) {
        t.value = v;
        if (spikes.cook) {
          const soft = v * v;
          root3.scale.set(1 + soft * 0.04, 1 - soft * 0.34, 1 + soft * 0.13);
          tops.forEach((top, i) => {
            top.rotation.z = soft * (0.38 + 0.14 * Math.sin(i * 4));
            top.rotation.y = soft * (i - 2) * 0.14;
          });
        }
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() {
        for (const g of geoms) g.dispose();
        skin.dispose(); leafMat.dispose();
      },
    };
  },
};
