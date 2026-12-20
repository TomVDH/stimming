// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Duck: a yellow vinyl bath duck with wings, a curl on its head, two eyes and a bill.
// It follows sdDuck and the k == 4 look in index.html.
// The body is a surface-nets mesh of the same signed distance; the small parts are primitives.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, TorusGeometry } from 'three/webgpu';
import { abs, exp, float, length, max, mix, positionLocal, smoothstep, step, vec2, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Signed distances, as in index.html.
type V = [number, number, number];
function sdEll(x: number, y: number, z: number, r: V) {
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
function sdRCone(px: number, py: number, pz: number, a: V, b: V, r1: number, r2: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const ax = px - a[0], ay = py - a[1], az = pz - a[2];
  const y = ax * bx + ay * by + az * bz, z = y - l2;
  const wx = ax * l2 - bx * y, wy = ay * l2 - by * y, wz = az * l2 - bz * y;
  const x2 = wx * wx + wy * wy + wz * wz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// The wing: a flat ellipsoid on each flank, tipped back.
const W0 = Math.cos(-0.25), W1 = Math.sin(-0.25);
function wing(x: number, y: number, z: number) {
  const wx = x + 0.035, wy = y - 0.035;
  return sdEll(W0 * wx - W1 * wy, W1 * wx + W0 * wy, Math.abs(z) - 0.098, [0.085, 0.045, 0.028]);
}
// The body: a round hull cut flat below, a tail, a chest, the wings and the head.
function body(x: number, y: number, z: number) {
  let d = Math.max(sdEll(x + 0.01, y, z, [0.16, 0.1, 0.122]), -y - 0.062);
  d = smin(d, sdRCone(x, y, z, [-0.11, 0.035, 0], [-0.2, 0.115, 0], 0.05, 0.012), 0.05);
  d = smin(d, sdEll(x - 0.09, y - 0.025, z, [0.07, 0.08, 0.09]), 0.04);
  d = smin(d, wing(x, y, z), 0.012);
  return smin(d, Math.hypot(x - 0.075, y - 0.165, z) - 0.088, 0.055);
}

// Surface nets: a vertex in each cell the surface crosses, a quad across each crossed edge.
function nets(f: (x: number, y: number, z: number) => number, lo: V, hi: V, h: number) {
  const n = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / h) + 1);
  const [nx, ny, nz] = n, at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const edges: number[][] = [];
  for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a & (1 << b))) edges.push([a, a | (1 << b)]);
  const c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let b = 0; b < 8; b++) { c[b] = v[at(i + (b & 1), j + ((b >> 1) & 1), k + ((b >> 2) & 1))]; if (c[b] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of edges) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
      m++;
    }
    cell[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / m) * h, lo[1] + (j + sy / m) * h, lo[2] + (k + sz / m) * h);
  }
  // Each vertex moves onto the surface, and takes the gradient as its normal.
  const e = h * 0.05, nor: number[] = [];
  const grad = (x: number, y: number, z: number) => {
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l];
  };
  for (let p = 0; p < pos.length; p += 3) {
    const [gx, gy, gz] = grad(pos[p], pos[p + 1], pos[p + 2]), d = f(pos[p], pos[p + 1], pos[p + 2]);
    pos[p] -= gx * d; pos[p + 1] -= gy * d; pos[p + 2] -= gz * d;
    nor.push(...grad(pos[p], pos[p + 1], pos[p + 2]));
  }
  // The quads, turned to face along the normals.
  const idx: number[] = [];
  const quad = (q: number[]) => {
    if (q.some((x) => x < 0)) return;
    const [a, b, cc, d] = q;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const wx = pos[cc * 3] - pos[a * 3], wy = pos[cc * 3 + 1] - pos[a * 3 + 1], wz = pos[cc * 3 + 2] - pos[a * 3 + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    const s = fx * (nor[a * 3] + nor[cc * 3]) + fy * (nor[a * 3 + 1] + nor[cc * 3 + 1]) + fz * (nor[a * 3 + 2] + nor[cc * 3 + 2]);
    if (s >= 0) idx.push(a, b, cc, a, cc, d); else idx.push(a, cc, b, a, d, cc);
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const s0 = v[at(i, j, k)] < 0;
    if (i < nx - 1 && j > 0 && k > 0 && j < ny - 1 && k < nz - 1 && s0 !== (v[at(i + 1, j, k)] < 0))
      quad([cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)]]);
    if (j < ny - 1 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1 && s0 !== (v[at(i, j + 1, k)] < 0))
      quad([cell[at(i - 1, j, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i - 1, j, k)]]);
    if (k < nz - 1 && i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && s0 !== (v[at(i, j, k + 1)] < 0))
      quad([cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)]]);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
}

// The hull is the same for every duck: it is meshed once.
let hull: ReturnType<typeof nets> | null = null;

// TSL helpers: an OKLCH colour, a signed distance to an ellipsoid, a smoothstep that runs either way.
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const sdEllN = (p, r: V) => {
  const k0 = length(p.div(vec3(...r))), k1 = length(p.div(vec3(r[0] * r[0], r[1] * r[1], r[2] * r[2])));
  return k0.mul(k0.sub(1)).div(max(k1, 1e-6));
};

export const thing: ThingModule = {
  id: 'duck',
  build() {
    hull ??= nets(body, [-0.22, -0.07, -0.14], [0.175, 0.265, 0.14], 0.0075);
    const group = new Group();
    const p = positionLocal;

    // Yellow vinyl, warmer on the cheeks, a moulded line round each wing and a faint seam.
    const vinyl = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.22 });
    {
      let c = C(0.88, 0.17, 96);
      const ch = vec2(p.x.sub(0.13), abs(p.z).sub(0.06));
      c = mix(c, C(0.8, 0.17, 72), exp(ch.dot(ch).div(-0.0008)).mul(step(0.12, p.y)).mul(0.35));
      const wx = p.x.add(0.035), wy = p.y.sub(0.035);
      const w = sdEllN(vec3(wx.mul(W0).sub(wy.mul(W1)), wx.mul(W1).add(wy.mul(W0)), abs(p.z).sub(0.098)), [0.085, 0.045, 0.028]);
      c = c.mul(float(1).sub(exp(abs(w).mul(-900)).mul(0.18)));
      c = c.mul(float(1).sub(exp(abs(p.z).mul(-600)).mul(step(0, p.y)).mul(0.1)));
      vinyl.colorNode = c;
    }

    // The eyes: black domes with a white catchlight.
    const eyeMat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.22 });
    {
      const e = vec3(p.x.sub(0.13), p.y.sub(0.19), abs(p.z).sub(0.055));
      eyeMat.colorNode = mix(vec3(0.004, 0.004, 0.004), vec3(0.95, 0.95, 0.95), ss(0.006, 0.003, length(e.sub(vec3(0.006, 0.01, 0.012)))));
    }

    // The bill: orange, a darker seam between its parts, two nostril dots.
    const billMat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.25 });
    {
      let c = C(0.7, 0.18, 48);
      const sy = p.y.sub(0.139).div(0.003);
      c = c.mul(float(1).sub(exp(sy.mul(sy).negate()).mul(0.4)));
      const nos = length(vec2(p.x.sub(0.2), abs(p.z).sub(0.014))).add(abs(p.y.sub(0.168)).mul(2));
      billMat.colorNode = mix(c, C(0.45, 0.13, 42), ss(0.006, 0.003, nos));
    }

    const hullG = new BufferGeometry();
    hullG.setAttribute('position', new Float32BufferAttribute(hull.pos.slice(), 3));
    hullG.setAttribute('normal', new Float32BufferAttribute(hull.nor.slice(), 3));
    hullG.setIndex(new BufferAttribute(hull.idx.slice(), 1));
    group.add(new Mesh(hullG, vinyl));
    const geoms: BufferGeometry[] = [hullG];

    // A little curl stands on top of the head.
    const curl = new TorusGeometry(0.014, 0.0065, 8, 20);
    curl.rotateZ(-0.4);
    curl.translate(0.055, 0.255, 0);
    group.add(new Mesh(curl, vinyl));
    geoms.push(curl);

    // Two domed eyes.
    for (const sz of [1, -1]) {
      const g = new SphereGeometry(0.019, 16, 12);
      g.translate(0.13, 0.19, sz * 0.055);
      group.add(new Mesh(g, eyeMat));
      geoms.push(g);
    }

    // The bill: a broad upper part over a smaller lower one.
    for (const [o, r] of [[[0.182, 0.152, 0], [0.066, 0.017, 0.053]], [[0.168, 0.129, 0], [0.05, 0.012, 0.04]]]) {
      const g = new SphereGeometry(1, 28, 14);
      g.scale(r[0], r[1], r[2]);
      g.translate(o[0], o[1], o[2]);
      group.add(new Mesh(g, billMat));
      geoms.push(g);
    }

    return {
      root: group,
      animate(b, dt, w) {
        const squeeze = w.reduced ? 0 : Math.min(0.18, Math.abs(b.vy) * 0.13);
        group.scale.set(1 + squeeze * 0.5, 1 - squeeze, 1 + squeeze * 0.5);
      },
      // The duck is vinyl: it never cooks.
      cook() {},
      dispose() {
        for (const g of geoms) g.dispose();
        vinyl.dispose(); eyeMat.dispose(); billMat.dispose();
      },
    };
  },
};
