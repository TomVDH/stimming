// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Onion: a squat bulb with a twisted neck, two dry flaps, a root plate and wiry roots.
// It follows sdOnion and the k == 1 look in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { atan, attribute, float, mix, mx_noise_float, positionLocal, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

// Value noise, as noise3 in index.html.
const fract = (v: number) => v - Math.floor(v);
function hash13(x: number, y: number, z: number) {
  const px = fract(x * 0.1031), py = fract(y * 0.1031), pz = fract(z * 0.1031);
  const d = px * (pz + 31.32) + py * (py + 31.32) + pz * (px + 31.32);
  return fract((px + py + 2 * d) * (pz + d));
}
function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (i: number, j: number, k: number) => hash13(ix + i, iy + j, iz + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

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
// lib.tube winds its faces inward; this turns them out.
function outward(g: BufferGeometry) {
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; }
  g.computeVertexNormals();
  return g;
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

const X0 = -0.162, X1 = 0.236, RINGS = 110, SIDES = 48;

// The bulb, neck and root plate as one surface at swell s; pn is the raw peel noise.
function bulb(s: number) {
  const pn: number[] = [];
  const { pos, idx } = sweep(RINGS, SIDES, (i, j) => {
    const x = X0 + (X1 - X0) * (i + 0.5) / (RINGS + 1), a = j / SIDES * Math.PI * 2 - Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a);
    // The squat bulb draws to a point at the neck.
    const tx = Math.min(Math.max(x / 0.16, -1), 1), rr = 1 - 0.2 * Math.max(tx, 0) ** 2;
    const ex = 0.155 + s, k = 1 - (x / ex) ** 2;
    const rE = k > 0 ? Math.sqrt(k) / Math.hypot(ca / ((0.135 + s) * rr), sa / ((0.14 + s) * rr)) : 0;
    // The neck: a tapering cone with round ends.
    const u = (x - 0.1) / 0.125;
    const rN = u < 0 ? Math.sqrt(Math.max(0.05 ** 2 - (x - 0.1) ** 2, 0)) : u > 1 ? Math.sqrt(Math.max(0.011 ** 2 - (x - 0.225) ** 2, 0)) : 0.05 - 0.039 * u;
    // The root plate, a low disc at the base.
    const rP = 0.042 * Math.sqrt(Math.max(1 - ((x + 0.148) / 0.014) ** 2, 0));
    let r = smax(smax(rE, rN, 0.045), rP, 0.02);
    const w = Math.min(Math.max(0.5 + (rN - rE) / 0.09, 0), 1), uc = Math.min(Math.max(u, 0), 1);
    const cy = 0.012 * uc * w, cz = 0.004 * uc * w;
    // Soft ridges run pole to pole; flaked skin sits a little below the rest.
    r += 0.0028 * Math.cos(a * 7 + x * 6) * Math.min(r / 0.02, 1);
    const y = cy + r * ca, z = cz + r * sa;
    const n = noise3(x * 9 + 3, y * 15 + 3, z * 15 + 3);
    r -= 0.0033 * sstep(0.6, 0.66, n) * sstep(0.11, 0.02, x) * sstep(-0.14, -0.07, x);
    pn.push(n);
    return [x, cy + r * ca, cz + r * sa];
  }, [X0, 0, 0], [X1, 0.012, 0.004]);
  pn.push(0, 0);
  orient(pos, idx);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('pn', new Float32BufferAttribute(pn, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'onion',
  build() {
    const t = uniform(0);
    const group = new Group();
    const cooked = smoothstep(0.25, 0.9, t);

    // Papery copper skin with dark streaks; where it has flaked, pale glossy flesh.
    const skin = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const p = positionLocal, x = p.x, a = atan(p.y, p.z);
      const st = sin(a.mul(26).add(n01(p.mul(40)).mul(3)).add(x.mul(8))).mul(0.5).add(0.5);
      let c = mix(C(0.64, 0.13, 68), C(0.48, 0.12, 50), smoothstep(0.55, 1, st).mul(0.75));
      c = c.mul(float(0.9).add(n01(p.mul(vec3(5, 30, 30))).mul(0.18)));
      // The neck and the root plate are drier and browner.
      c = mix(c, C(0.5, 0.08, 62), smoothstep(0.1, 0.2, x).mul(0.7));
      c = mix(c, C(0.42, 0.06, 60), ss(-0.13, -0.155, x).mul(0.8));
      const pl = smoothstep(0.6, 0.66, attribute('pn', 'float')).mul(ss(0.11, 0.02, x)).mul(smoothstep(-0.14, -0.07, x));
      const flesh = C(0.88, 0.06, 98).mul(float(0.95).add(sin(a.mul(7)).mul(0.08)));
      c = mix(c, flesh, pl);
      // The torn edge of the skin is a thin, dark line.
      c = c.mul(float(1).sub(pl.mul(float(1).sub(pl)).mul(1.6)));
      c = mix(c, C(0.86, 0.04, 95), cooked);
      skin.colorNode = deepen(c, t);
      skin.roughnessNode = mix(mix(float(0.42), float(0.18), pl), float(0.14), t).mul(mix(float(1), float(0.7), t));
    }

    // Roots: dry, grey-tan wire.
    const wire = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const c = mix(C(0.6, 0.04, 78).mul(float(0.85).add(n01(positionLocal.mul(40)).mul(0.2))), C(0.86, 0.04, 95), cooked);
      wire.colorNode = deepen(c, t);
      wire.roughnessNode = mix(float(0.7), float(0.14), t).mul(mix(float(1), float(0.7), t));
    }

    const body = bulb(0), done = bulb(0.012);
    const grow = cooker(body, done);
    done.dispose();
    group.add(new Mesh(body, skin));
    const geoms: BufferGeometry[] = [body];

    // Two dry flaps split at the neck's end.
    for (const [o, r] of [[[0, 0, 0.008], [0.028, 0.004, 0.011]], [[0.004, -0.004, -0.009], [0.024, 0.004, 0.01]]]) {
      const f = new SphereGeometry(1, 12, 8);
      f.scale(r[0], r[1], r[2]);
      f.translate(o[0], o[1], o[2]);
      f.rotateZ(0.3);
      f.translate(0.24, 0.016, 0);
      f.setAttribute('pn', new Float32BufferAttribute(new Float32Array(f.attributes.position.count), 1));
      group.add(new Mesh(f, skin));
      geoms.push(f);
    }

    // A tuft of short, wiry roots.
    for (let i = 0; i < 6; i++) {
      const ang = i * 1.047 + 0.4 * Math.sin(i * 2.3);
      const o = new Vector3(-0.158, 0.018 * Math.cos(ang), 0.018 * Math.sin(ang));
      const e = o.clone().add(new Vector3(-0.03 - 0.008 * Math.sin(i * 4.1), 0.022 * Math.cos(ang + 0.5), 0.022 * Math.sin(ang + 0.5)));
      const g = outward(tube((u) => o.clone().lerp(e, u), () => 0.0045, 4, 6));
      group.add(new Mesh(g, wire));
      geoms.push(g);
    }

    let last = -1;
    return {
      root: group,
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() {
        for (const g of geoms) g.dispose();
        skin.dispose(); wire.dispose();
      },
    };
  },
};
