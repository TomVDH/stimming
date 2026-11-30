// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Beetroot: a globe that draws into a taproot, with three stalks and three broad leaves.
// It follows sdBeet and the k == 3 look in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, atan, attribute, float, mix, mx_noise_float, positionLocal, sin, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

// Value noise, as noise2 and noise3 in index.html.
const fract = (v: number) => v - Math.floor(v);
function hash12(x: number, y: number) {
  const qx = fract(x * 0.1031), qy = fract(y * 0.1031), qz = qx;
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  return fract((qx + qy + 2 * d) * (qz + d));
}
function hash13(x: number, y: number, z: number) {
  const px = fract(x * 0.1031), py = fract(y * 0.1031), pz = fract(z * 0.1031);
  const d = px * (pz + 31.32) + py * (py + 31.32) + pz * (px + 31.32);
  return fract((px + py + 2 * d) * (pz + d));
}
const fade = (f: number) => f * f * (3 - 2 * f);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function noise2(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = fade(x - ix), fy = fade(y - iy);
  return lerp(lerp(hash12(ix, iy), hash12(ix + 1, iy), fx), lerp(hash12(ix, iy + 1), hash12(ix + 1, iy + 1), fx), fy);
}
function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
  const h = (i: number, j: number, k: number) => hash13(ix + i, iy + j, iz + k);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), fx), lerp(h(0, 1, 0), h(1, 1, 0), fx), fy), lerp(lerp(h(0, 0, 1), h(1, 0, 1), fx), lerp(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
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

const X0 = -0.313, X1 = 0.115, RINGS = 110, SIDES = 44;

// The root at swell s: the globe, cut flat at the crown, and the taproot.
function globe(s: number) {
  const { pos, idx } = sweep(RINGS, SIDES, (i, j) => {
    const x = X0 + (X1 - X0) * (i + 0.5) / (RINGS + 0.5), a = j / SIDES * Math.PI * 2 - Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a);
    const k = 1 - ((x - 0.01) / (0.125 + s)) ** 2;
    const rE = k > 0 ? Math.sqrt(k) / Math.hypot(ca / (0.12 + s), sa / (0.128 + s)) : 0;
    // The taproot: a cone that bends a little as it thins.
    const u = (-0.06 - x) / 0.25;
    const rC = u < 0 ? Math.sqrt(Math.max(0.06 ** 2 - (x + 0.06) ** 2, 0)) : u > 1 ? Math.sqrt(Math.max(0.003 ** 2 - (x + 0.31) ** 2, 0)) : 0.06 - 0.057 * u;
    const uc = Math.min(Math.max(u, 0), 1), w = Math.min(Math.max(0.5 + (rC - rE) / 0.1, 0), 1);
    const cy = -0.01 * uc * w, cz = 0.035 * uc * w;
    let r = smax(rE, rC, 0.05);
    const y = cy + r * ca, z = cz + r * sa;
    // Faint growth rings and small bumps on the skin.
    r -= 0.0018 * Math.sin(x * 160 + 3 * noise2(y * 20, z * 20)) * sstep(0, -0.12, x);
    r -= 0.004 * (noise3(x * 14, y * 14, z * 14) - 0.5) * Math.min(r / 0.01, 1);
    r = Math.max(r, 0.0005);
    return [x, cy + r * ca, cz + r * sa];
  }, [X0, -0.01, 0.035], [X1, 0, 0]);
  orient(pos, idx);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'beet',
  build() {
    const t = uniform(0);
    const group = new Group();
    const p = positionLocal, x = p.x;
    const wob = n01(p.mul(40));
    const rough = (r) => mix(r, float(0.2), t).mul(mix(float(1), float(0.7), t));

    // Skin: deep purple-red with a dusty bloom, browner toward the root.
    const skin = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      let c = C(0.33, 0.15, 358).mul(float(0.9).add(wob.mul(0.15)));
      const ring = sin(x.mul(160).add(n01(vec2(p.y, p.z).mul(20)).mul(3))).mul(0.5).add(0.5);
      c = c.mul(float(1).sub(ring.mul(0.18).mul(ss(0, -0.12, x))));
      c = mix(c, C(0.42, 0.07, 30), ss(-0.14, -0.28, x).mul(0.7));
      // A rough, woody scar at the crown.
      c = mix(c, C(0.38, 0.06, 40), smoothstep(0.085, 0.112, x).mul(float(0.6).add(n01(p.mul(60)).mul(0.4))));
      skin.colorNode = deepen(c, t);
      skin.roughnessNode = rough(mix(float(0.32), float(0.55), smoothstep(0.6, 0.8, n01(p.mul(9)))));
    }

    // Stalks: magenta with fine lengthwise lines.
    const stalkMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    stalkMat.colorNode = deepen(C(0.46, 0.18, 8).mul(float(0.9).add(sin(atan(p.y, p.z).mul(30).add(x.mul(200))).mul(0.12))), t);
    stalkMat.roughnessNode = rough(float(0.3));

    // Leaves: dark, crinkled green with a red midrib and red veins.
    const leafMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      const l = attribute('leaf', 'vec2');
      let c = C(0.38, 0.11, 140).mul(float(0.85).add(wob.mul(0.3)));
      c = c.mul(float(0.92).add(sin(l.x.mul(55).add(l.y.mul(40))).mul(0.05).add(0.05)).add(n01(l.mul(40)).mul(0.1)));
      const vein = smoothstep(0.93, 0.99, sin(l.x.mul(70).add(abs(l.y).mul(90)).add(n01(l.mul(25)).mul(2))));
      c = mix(c, C(0.42, 0.15, 10), vein.mul(0.35));
      c = mix(c, C(0.45, 0.17, 10), ss(0.006, 0.002, abs(l.y)));
      leafMat.colorNode = deepen(c, t);
      leafMat.roughnessNode = rough(float(0.45));
    }

    const body = globe(0), done = globe(0.012);
    const grow = cooker(body, done);
    done.dispose();
    group.add(new Mesh(body, skin));
    const geoms: BufferGeometry[] = [body];

    // Two fine rootlets off the taproot.
    for (const [a, b, r] of [[[-0.16, -0.012, 0.03], [-0.2, -0.03, 0.08], 0.0035], [[-0.22, -0.01, 0.025], [-0.25, -0.02, -0.03], 0.003]]) {
      const va = new Vector3(...a), vb = new Vector3(...b);
      const g = outward(tube((u) => va.clone().lerp(vb, u), () => r, 4, 6));
      group.add(new Mesh(g, skin));
      geoms.push(g);
    }

    // Three stalks fan from the crown, each in two tapering parts, and three leaves.
    const q = new Vector3(0.105, 0, 0);
    for (let i = 0; i < 3; i++) {
      const fi = i - 1, ang = fi * 0.55 + 0.08;
      const a0 = q.clone().add(new Vector3(0, 0.01, 0));
      const a1 = q.clone().add(new Vector3(0.08 * Math.cos(ang * 0.7), 0.035, 0.08 * Math.sin(ang * 0.7)));
      const a2 = q.clone().add(new Vector3(0.17 * Math.cos(ang), 0.055 - 0.01 * Math.abs(fi), 0.17 * Math.sin(ang)));
      const stalk = outward(tube((u) => (u < 0.45 ? a0.clone().lerp(a1, u / 0.45) : a1.clone().lerp(a2, (u - 0.45) / 0.55)), (u) => (u < 0.45 ? 0.016 - 0.004 * u / 0.45 : 0.012 - 0.005 * (u - 0.45) / 0.55), 12, 10));
      // The leaf lies in its own frame, turned by ang, crinkled and cupped.
      const leaf = new SphereGeometry(1, 40, 12);
      leaf.scale(0.11, 0.007, 0.06);
      const lp = leaf.attributes.position, uv: number[] = [];
      for (let v = 0; v < lp.count; v++) {
        const lx = lp.getX(v), lz = lp.getZ(v);
        lp.setY(v, lp.getY(v) + 0.008 * Math.sin(lx * 55 + lz * 40) * sstep(0, 0.05, Math.abs(lz)) - 0.01 * Math.abs(lz) / 0.065);
        uv.push(lx, lz);
      }
      leaf.setAttribute('leaf', new Float32BufferAttribute(uv, 2));
      leaf.rotateY(ang);
      leaf.translate(q.x + 0.27 * Math.cos(ang), 0.06 - 0.01 * Math.abs(fi), 0.27 * Math.sin(ang));
      leaf.computeVertexNormals();
      group.add(new Mesh(stalk, stalkMat), new Mesh(leaf, leafMat));
      geoms.push(stalk, leaf);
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
        skin.dispose(); stalkMat.dispose(); leafMat.dispose();
      },
    };
  },
};
