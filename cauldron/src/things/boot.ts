// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Boot: an old leather boot on its side, laced through brass eyelets, on a thick rubber sole.
// It follows sdBoot and the k == 6 look in index.html.
// The boot lies on its side: +z is up the shaft, +y across the boot, +x to the toe.
// The upper is a surface-nets mesh of the same signed distance; the sole is extruded outlines.
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, Shape, TorusGeometry, Vector2, Vector3 } from 'three/webgpu';
import { abs, exp, float, fract, length, max, min, mix, mx_noise_float, positionLocal, sin, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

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
function sdRBox(x: number, y: number, z: number, b: V, r: number) {
  const qx = Math.abs(x) - b[0] + r, qy = Math.abs(y) - b[1] + r, qz = Math.abs(z) - b[2] + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// The toe springs up a little at the front.
const spring = (x: number) => 0.028 * sstep(0.1, 0.3, x) ** 2;

// The upper at swell s: heel, shaft, foot and toe, the hollow opening, collar, tongue and creases.
const T0 = Math.cos(-0.3), T1 = Math.sin(-0.3);
function upper(x: number, y: number, z: number, s: number) {
  z -= spring(x);
  const qy = y * 1.12;
  const heel = sdEll(x + 0.085, y, z + 0.085, [0.085, 0.064 + s, 0.075]);
  const shaft = sdRCone(x, qy, z, [-0.072, 0, -0.04], [-0.055, 0, 0.205], 0.07 + s, 0.08 + s) * 0.89;
  const foot = sdRCone(x, qy, z, [-0.03, 0, -0.085], [0.16, 0, -0.1], 0.066 + s, 0.05 + s) * 0.89;
  const toe = sdEll(x - 0.2, y, z + 0.1, [0.085, 0.062 + s, 0.046]);
  let d = smin(smin(heel, shaft, 0.05), smin(foot, toe, 0.05), 0.06);
  d = Math.max(d, -(z + 0.134));
  d = Math.max(d, -sdEll(x + 0.055, y, z - 0.245, [0.052, 0.044, 0.065]));
  // A padded collar round the opening, and the tongue standing up in front.
  d = smin(d, Math.hypot((Math.hypot((x + 0.055) / 0.08, y / 0.07) - 1) * 0.07, z - 0.2) - 0.015, 0.01);
  const tz = z - 0.2;
  d = smin(d, sdRBox(T0 * x - T1 * tz, y, T1 * x + T0 * tz, [0.012, 0.036, 0.04], 0.01), 0.012);
  // Creases where the ankle bends.
  return d + 0.0022 * Math.sin((x - z) * 90) * Math.exp(-((x - 0.03) ** 2 + (z + 0.035) ** 2) / 0.0025);
}

// Surface nets: a vertex in each cell the surface crosses, a quad across each crossed edge.
function nets(f: (x: number, y: number, z: number) => number, lo: V, hi: V, h: number) {
  const [nx, ny, nz] = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / h) + 1);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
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
  const nor = project(f, pos, h, 1);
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
// Moves each point onto the surface of f in place, and returns the normals there.
function project(f: (x: number, y: number, z: number) => number, pos: number[] | Float32Array, h: number, steps: number) {
  const e = h * 0.05;
  const grad = (x: number, y: number, z: number) => {
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l];
  };
  const nor: number[] = [];
  for (let p = 0; p < pos.length; p += 3) {
    for (let it = 0; it < steps; it++) {
      const [gx, gy, gz] = grad(pos[p], pos[p + 1], pos[p + 2]), d = f(pos[p], pos[p + 1], pos[p + 2]);
      pos[p] -= gx * d; pos[p + 1] -= gy * d; pos[p + 2] -= gz * d;
    }
    nor.push(...grad(pos[p], pos[p + 1], pos[p + 2]));
  }
  return nor;
}

// The upper is the same for every boot: it is meshed once, raw and cooked.
let mesh: { pos: Float32Array; nor: Float32Array; idx: Uint32Array; pos1: Float32Array; nor1: Float32Array } | null = null;
function meshUpper() {
  const raw = nets((x, y, z) => upper(x, y, z, 0), [-0.185, -0.1, -0.145], [0.3, 0.1, 0.3], 0.0085);
  // Cooked, the leather swells: the same vertices move onto the swollen surface.
  const pos1 = raw.pos.slice();
  const nor1 = new Float32Array(project((x, y, z) => upper(x, y, z, 0.012), pos1, 0.0085, 2));
  return { ...raw, pos1, nor1 };
}

// The sole's outline: two ellipses blended, as bootSole2.
function sole2(x: number, y: number) {
  const h = (Math.hypot((x + 0.1) / 0.08, y / 0.058) - 1) * 0.058;
  const f = (Math.hypot((x - 0.13) / 0.155, y / 0.07) - 1) * 0.07;
  return smin(h, f, 0.05);
}
// An extruded slab whose outline is f = level, rounded at its edges by r.
// It runs from z0 - h to z0 + h, as extrude() in index.html.
function slab(f: (x: number, y: number) => number, cx: number, z0: number, h: number, r: number) {
  const lvl = -r;
  const edge = (dir: number) => {
    let lo = 0, hi = 0.4;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (f(cx + dir * m, 0) < lvl) lo = m; else hi = m; }
    return cx + dir * lo;
  };
  const x0 = edge(-1), x1 = edge(1), xm = (x0 + x1) / 2, hw = (x1 - x0) / 2;
  const top: Vector2[] = [];
  const N = 48;
  for (let k = 0; k <= N; k++) {
    const x = xm + hw * Math.cos(k / N * Math.PI);
    let lo = 0, hi = 0.12;
    if (f(x, 0) >= lvl) hi = 0;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (f(x, m) < lvl) lo = m; else hi = m; }
    top.push(new Vector2(x, lo));
  }
  const pts = [...top, ...top.slice(1, -1).reverse().map((p) => new Vector2(p.x, -p.y))];
  const g = new ExtrudeGeometry(new Shape(pts), { depth: 2 * h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: 0, bevelSegments: 2, steps: 1, curveSegments: 1 });
  g.translate(0, 0, z0 - (h - r));
  // The sole follows the toe spring.
  const p = g.attributes.position;
  for (let v = 0; v < p.count; v++) p.setZ(v, p.getZ(v) + spring(p.getX(v)));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

// TSL helpers: an OKLCH colour, a 0 to 1 noise, a smoothstep that runs either way.
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
const sdEllN = (p, r: V) => {
  const k0 = length(p.div(vec3(...r))), k1 = length(p.div(vec3(r[0] * r[0], r[1] * r[1], r[2] * r[2])));
  return k0.mul(k0.sub(1)).div(max(k1, 1e-6));
};
// Cooking darkens the boot, then deepens it as shadeThing does.
const cooked = (c, t) => c.mul(mix(float(1), float(0.6), t)).mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));
const glossy = (r: number, t) => float(r).mul(mix(float(1), float(0.65), t)).mul(mix(float(1), float(0.7), t));


export const thing: ThingModule = {
  id: 'boot',
  build() {
    mesh ??= meshUpper();
    const t = uniform(0);
    const group = new Group();
    const p = positionLocal;
    const q = vec3(p.x, p.y, p.z.sub(ss(0.1, 0.3, p.x).pow(2).mul(0.028)));

    // Oiled brown leather, mottled, scuffed pale at the toe and the heel.
    const leather = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      let c = C(0.38, 0.07, 52).mul(float(0.86).add(n01(q.mul(18)).mul(0.2)));
      const scuff = smoothstep(0.55, 0.75, n01(q.mul(30))).mul(smoothstep(0.2, 0.27, q.x).add(ss(-0.13, -0.17, q.x)));
      c = mix(c, C(0.58, 0.05, 65), min(scuff, 1).mul(0.6));
      // Stitched seams: the toe cap, the heel counter and the quarter.
      const stitch = step(0.5, fract(q.x.add(q.z).mul(160))).mul(0.4).add(0.6);
      const cap = abs(length(vec2(q.x.sub(0.27), q.z.add(0.1)).div(vec2(0.11, 0.08))).sub(1)).mul(0.08);
      const ctr = abs(length(vec2(q.x.add(0.17), q.z.add(0.12)).div(vec2(0.13, 0.15))).sub(1)).mul(0.13);
      const qtr = abs(q.x.add(0.02).add(q.z.add(0.05).mul(0.15))).add(step(q.z, -0.06).mul(9)).add(step(0.17, q.z).mul(9));
      c = c.mul(float(1).sub(exp(min(min(cap, ctr), qtr).mul(-600)).mul(0.35).mul(stitch)));
      // The collar is a darker, softer leather.
      c = mix(c, C(0.28, 0.05, 50), smoothstep(0.185, 0.195, q.z));
      // Creases where the ankle bends.
      const cr = vec2(q.x.sub(0.03), q.z.add(0.035));
      c = c.mul(float(1).sub(smoothstep(0.5, 1, sin(q.x.sub(q.z).mul(90))).mul(exp(cr.dot(cr).div(-0.0025))).mul(0.25)));
      // Inside the opening it is dark.
      c = c.mul(mix(float(1), float(0.12), step(sdEllN(q.sub(vec3(-0.055, 0, 0.245)), [0.052, 0.044, 0.065]), 0.004)));
      leather.colorNode = cooked(c, t);
      if (spikes.cook) {
        const wet = smoothstep(0, 0.045, t.mul(0.26).sub(p.y).sub(0.08).add(n01(p.mul(32)).mul(0.02)));
        leather.colorNode = leather.colorNode.mul(float(1).sub(wet.mul(0.41)));
      }
      leather.roughnessNode = glossy(0.5, t);
    }

    // Black rubber, worn grey at the tread; a tan welt with stitch dots.
    const rubber = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      let c = mix(C(0.18, 0.01, 50), C(0.34, 0.01, 60), ss(-0.165, -0.175, q.z).mul(0.6));
      const h = length(vec2(p.x.add(0.1), p.y).div(vec2(0.08, 0.058))).sub(1).mul(0.058);
      const f = length(vec2(p.x.sub(0.13), p.y).div(vec2(0.155, 0.07))).sub(1).mul(0.07);
      const k = max(float(0.05).sub(abs(h.sub(f))), 0).div(0.05);
      const o2 = min(h, f).sub(k.mul(k).mul(0.0125));
      const st = step(0.5, fract(p.x.mul(90))).mul(exp(abs(o2.add(0.005)).mul(-400)));
      c = mix(c, C(0.45, 0.06, 62).mul(float(1).sub(st.mul(0.35))), step(-0.137, q.z));
      rubber.colorNode = cooked(c, t);
      rubber.roughnessNode = glossy(0.7, t);
    }

    // Eyelets: dull brass. Laces: pale tan cord with a twist.
    const brass = new MeshPhysicalNodeMaterial({ metalness: 0 });
    brass.colorNode = cooked(C(0.62, 0.09, 80), t);
    brass.roughnessNode = glossy(0.28, t);
    const cord = new MeshPhysicalNodeMaterial({ metalness: 0 });
    cord.colorNode = cooked(C(0.68, 0.05, 75).mul(float(0.85).add(sin(p.x.add(p.y).add(p.z).mul(400)).mul(0.15))), t);
    cord.roughnessNode = glossy(0.75, t);

    // The upper, which swells as it cooks.
    const up = new BufferGeometry();
    up.setAttribute('position', new Float32BufferAttribute(mesh.pos.slice(), 3));
    up.setAttribute('normal', new Float32BufferAttribute(mesh.nor.slice(), 3));
    up.setIndex(new BufferAttribute(mesh.idx.slice(), 1));
    {
      const done = new BufferGeometry();
      done.setAttribute('position', new Float32BufferAttribute(mesh.pos1, 3));
      done.computeBoundingSphere();
      up.boundingSphere = done.boundingSphere;
    }
    group.add(new Mesh(up, leather));
    const geoms: BufferGeometry[] = [up];
    const add = (g: BufferGeometry, m: MeshPhysicalNodeMaterial) => { group.add(new Mesh(g, m)); geoms.push(g); };

    // A pull loop at the back of the collar.
    const loop = new TorusGeometry(0.022, 0.0055, 6, 16);
    loop.rotateX(Math.PI / 2);
    loop.translate(-0.14, 0, 0.2);
    add(loop, leather);

    // The sole: a thick rubber slab, a stacked heel block below it, a welt above it.
    add(slab(sole2, 0.03, -0.152, 0.018, 0.006), rubber);
    add(slab((x, y) => Math.max(sole2(x, y) + 0.008, x + 0.02), -0.1, -0.18, 0.012, 0.004), rubber);
    add(slab((x, y) => sole2(x, y) - 0.005, 0.03, -0.131, 0.005, 0.003), rubber);

    // Four pairs of brass eyelets up the front, laced across, and a loose lace end.
    const lace = (a: V, b: V) => {
      const va = new Vector3(...a), vb = new Vector3(...b);
      add((tube((u) => va.clone().lerp(vb, u), () => 0.0045, 6, 6)), cord);
    };
    for (let i = 0; i < 4; i++) {
      const z = -0.02 + i * 0.055, x = 0.022 - 0.01 * i;
      for (const sy of [1, -1]) {
        const e = new TorusGeometry(0.008, 0.0032, 6, 12);
        e.rotateY(Math.PI / 2);
        e.translate(x, sy * 0.04, z);
        add(e, brass);
      }
      if (i < 3) {
        const x2 = x - 0.01;
        lace([x + 0.004, 0.04, z], [x2 + 0.004, -0.04, z + 0.055]);
        lace([x + 0.004, -0.04, z], [x2 + 0.004, 0.04, z + 0.055]);
      }
    }
    const loose = group.children.length;
    lace([-0.004, 0.04, 0.145], [0.04, 0.07, 0.17]);
    lace([0.04, 0.07, 0.17], [0.085, 0.075, 0.125]);

    const pa = up.attributes.position, na = up.attributes.normal;
    let last = -1;
    return {
      root: group,
      animate(b, dt, w) {
        const drag = w.reduced ? 0 : Math.min(1, Math.hypot(b.vx, b.vz));
        const a = drag * 0.74 * Math.sin(b.age * 6) - 0.36 * b.cook;
        for (let i = loose; i < group.children.length; i++) {
          const lace = group.children[i];
          lace.rotation.z = a;
          lace.position.set(-0.004 * (1 - Math.cos(a)) + 0.04 * Math.sin(a),
            0.04 * (1 - Math.cos(a)) + 0.004 * Math.sin(a), 0);
        }
      },
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) <= 0.002) return;
        last = v;
        for (let i = 0; i < mesh.pos.length; i++) {
          pa.array[i] = mesh.pos[i] + (mesh.pos1[i] - mesh.pos[i]) * v;
          na.array[i] = mesh.nor[i] + (mesh.nor1[i] - mesh.nor[i]) * v;
        }
        pa.needsUpdate = true; na.needsUpdate = true;
      },
      dispose() {
        for (const g of geoms) g.dispose();
        leather.dispose(); rubber.dispose(); brass.dispose(); cord.dispose();
      },
    };
  },
};
